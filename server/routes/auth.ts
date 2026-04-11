import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User, { IUser } from '../models/User';
import { isDatabaseAvailable } from '../config/db';
import { AuthRequest, authenticate } from '../middleware/auth';
import { googleLimiter, loginLimiter, registerLimiter } from '../middleware/rateLimiter';
import {
  ensureConfiguredAdminUser,
  findUserByEmail,
  findUserById,
  findUserByPhone,
  setRefreshToken as setDevStoreRefreshToken,
  StoredUser,
  upsertGoogleUser as upsertDevStoreGoogleUser,
  createLocalUser as createDevStoreLocalUser,
} from '../services/devStore';
import { exchangeGoogleCodeForProfile, type GoogleProfile } from '../services/googleAuthService';
import { ensureAdminUserRole } from '../utils/admin';
import {
  createAccessToken,
  createRefreshToken,
  getRefreshCookieOptions,
  serializeUser,
  setRefreshTokenCookie,
} from '../utils/auth';

const router = Router();

type AuthUserRecord = IUser | StoredUser;

function getDefaultFrontendOrigin() {
  return (process.env.FRONTEND_URL || process.env.CORS_ORIGIN || 'http://localhost:3001')
    .split(',')[0]
    .trim()
    .replace(/\/$/, '');
}

function getDefaultSuccessRedirect() {
  return `${getDefaultFrontendOrigin()}/dashboard`;
}

function getDefaultErrorRedirect() {
  return `${getDefaultFrontendOrigin()}/login`;
}

function getAllowedFrontendOrigins() {
  const configuredOrigins = [process.env.FRONTEND_URL, process.env.CORS_ORIGIN]
    .filter(Boolean)
    .join(',');

  return new Set(
    (configuredOrigins || getDefaultFrontendOrigin())
      .split(',')
      .map((origin) => origin.trim().replace(/\/$/, ''))
      .filter(Boolean),
  );
}

function getGoogleRedirectUri() {
  return (process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5000/api/v1/auth/callback/google')
    .trim()
    .replace(/\/$/, '');
}

function normalizeFrontendRedirectTarget(value: unknown, fallback: string) {
  if (typeof value !== 'string') {
    return fallback;
  }

  try {
    const url = new URL(value);
    if (!getAllowedFrontendOrigins().has(url.origin.replace(/\/$/, ''))) {
      return fallback;
    }

    return url.toString();
  } catch {
    return fallback;
  }
}

function encodeGoogleState(state: { successRedirectTo: string; errorRedirectTo: string }) {
  return Buffer.from(JSON.stringify(state)).toString('base64url');
}

function decodeGoogleState(value: unknown) {
  if (typeof value !== 'string') {
    return {
      successRedirectTo: getDefaultSuccessRedirect(),
      errorRedirectTo: getDefaultErrorRedirect(),
    };
  }

  try {
    const parsed = JSON.parse(Buffer.from(value, 'base64url').toString('utf8')) as {
      successRedirectTo?: string;
      errorRedirectTo?: string;
    };

    return {
      successRedirectTo: normalizeFrontendRedirectTarget(parsed.successRedirectTo, getDefaultSuccessRedirect()),
      errorRedirectTo: normalizeFrontendRedirectTarget(parsed.errorRedirectTo, getDefaultErrorRedirect()),
    };
  } catch {
    return {
      successRedirectTo: getDefaultSuccessRedirect(),
      errorRedirectTo: getDefaultErrorRedirect(),
    };
  }
}

function appendAuthError(redirectTo: string, message: string) {
  const url = new URL(redirectTo);
  url.searchParams.set('authError', message);
  return url.toString();
}

function buildGoogleAuthUrl(successRedirectTo: string, errorRedirectTo: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new Error('Google sign-in is not configured on the server.');
  }

  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', getGoogleRedirectUri());
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('access_type', 'offline');
  url.searchParams.set('include_granted_scopes', 'true');
  url.searchParams.set('prompt', 'select_account');
  url.searchParams.set('state', encodeGoogleState({ successRedirectTo, errorRedirectTo }));
  return url.toString();
}

function getSafeAuthErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : 'Authentication failed';

  if (/ssl|tls|fetch failed|network|socket|econnreset|alert internal error/i.test(message)) {
    return 'Google sign-in is temporarily unavailable. Please use email and password or try again in a few minutes.';
  }

  return message;
}

function isGoogleProfilePayload(value: unknown): value is GoogleProfile {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return typeof candidate.googleId === 'string'
    && typeof candidate.email === 'string'
    && typeof candidate.firstName === 'string'
    && typeof candidate.lastName === 'string';
}

async function persistRefreshToken(userId: unknown, refreshToken: string | null) {
  if (isDatabaseAvailable()) {
    await User.findByIdAndUpdate(userId, { refreshToken });
    return;
  }

  await setDevStoreRefreshToken(String(userId), refreshToken);
}

async function getPrivilegedUser(user: AuthUserRecord): Promise<AuthUserRecord> {
  if (isDatabaseAvailable()) {
    return ensureAdminUserRole(user as IUser);
  }

  return ensureConfiguredAdminUser(user as StoredUser);
}

async function createAuthSession(res: Response, user: AuthUserRecord) {
  const privilegedUser = await getPrivilegedUser(user);
  const accessToken = createAccessToken(privilegedUser);
  const refreshToken = createRefreshToken(privilegedUser._id);

  await persistRefreshToken(privilegedUser._id, refreshToken);
  setRefreshTokenCookie(res, refreshToken);

  return {
    accessToken,
    user: serializeUser(privilegedUser),
  };
}

async function upsertGoogleUser(googleProfile: GoogleProfile) {
  if (!isDatabaseAvailable()) {
    return upsertDevStoreGoogleUser(googleProfile);
  }

  let user = await User.findOne({
    $or: [{ googleId: googleProfile.googleId }, { email: googleProfile.email }],
  });

  if (!user) {
    user = await User.create({
      email: googleProfile.email,
      firstName: googleProfile.firstName,
      lastName: googleProfile.lastName,
      avatar: googleProfile.avatar,
      googleId: googleProfile.googleId,
      authProvider: 'google',
    });
    return user;
  }

  const updates: Record<string, unknown> = {};

  if (!user.googleId) {
    updates.googleId = googleProfile.googleId;
  }
  if (!user.avatar && googleProfile.avatar) {
    updates.avatar = googleProfile.avatar;
  }
  if (!user.firstName && googleProfile.firstName) {
    updates.firstName = googleProfile.firstName;
  }
  if (!user.lastName && googleProfile.lastName) {
    updates.lastName = googleProfile.lastName;
  }

  if (Object.keys(updates).length > 0) {
    user = await User.findByIdAndUpdate(user._id, updates, { new: true }) || user;
  }

  return user;
}

async function findUserForRegistration(email: string, phone: string) {
  if (isDatabaseAvailable()) {
    return User.findOne({
      $or: [{ email }, { phone }],
    });
  }

  const [existingEmailUser, existingPhoneUser] = await Promise.all([
    findUserByEmail(email),
    findUserByPhone(phone),
  ]);

  return existingEmailUser || existingPhoneUser;
}

async function createRegisteredUser(input: {
  email: string;
  phone: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
}) {
  if (!isDatabaseAvailable()) {
    return createDevStoreLocalUser(input);
  }

  return User.create({
    email: input.email,
    phone: input.phone,
    password: input.passwordHash,
    firstName: input.firstName,
    lastName: input.lastName,
    authProvider: 'local',
  });
}

async function findUserForLogin(email: string) {
  if (isDatabaseAvailable()) {
    return User.findOne({ email }).select('+password');
  }

  return findUserByEmail(email);
}

async function findRefreshUserById(id: string) {
  if (isDatabaseAvailable()) {
    return User.findById(id).select('+refreshToken');
  }

  return findUserById(id);
}

// GET /api/v1/auth/google
router.get('/google', (req: AuthRequest, res: Response): void => {
  const successRedirectTo = normalizeFrontendRedirectTarget(req.query.successRedirectTo, getDefaultSuccessRedirect());
  const errorRedirectTo = normalizeFrontendRedirectTarget(req.query.errorRedirectTo, getDefaultErrorRedirect());

  try {
    res.redirect(buildGoogleAuthUrl(successRedirectTo, errorRedirectTo));
  } catch (error) {
    const message = getSafeAuthErrorMessage(error);
    res.redirect(appendAuthError(errorRedirectTo, message));
  }
});

// GET /api/v1/auth/callback/google
router.get('/callback/google', async (req: AuthRequest, res: Response): Promise<void> => {
  const { successRedirectTo, errorRedirectTo } = decodeGoogleState(req.query.state);

  if (typeof req.query.error === 'string') {
    const message = typeof req.query.error_description === 'string'
      ? req.query.error_description
      : 'Google sign-in was cancelled or denied.';
    res.redirect(appendAuthError(errorRedirectTo, message));
    return;
  }

  const code = typeof req.query.code === 'string' ? req.query.code : '';
  if (!code) {
    res.redirect(appendAuthError(errorRedirectTo, 'Google authorization code was not returned.'));
    return;
  }

  try {
    const googleProfile = await exchangeGoogleCodeForProfile(code, getGoogleRedirectUri());
    const user = await upsertGoogleUser(googleProfile);
    await createAuthSession(res, user);
    res.redirect(successRedirectTo);
  } catch (error) {
    const message = getSafeAuthErrorMessage(error);
    res.redirect(appendAuthError(errorRedirectTo, message));
  }
});

// POST /api/v1/auth/register
router.post('/register', registerLimiter, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, phone, password, firstName, lastName } = req.body;
    const normalizedEmail = email?.trim().toLowerCase();
    const normalizedPhone = phone?.trim();
    const normalizedFirstName = firstName?.trim();
    const normalizedLastName = lastName?.trim();

    if (!normalizedEmail || !normalizedPhone || !password || !normalizedFirstName || !normalizedLastName) {
      res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'All fields are required', status: 400 } });
      return;
    }

    const existingUser = await findUserForRegistration(normalizedEmail, normalizedPhone);
    if (existingUser) {
      res.status(409).json({ error: { code: 'USER_EXISTS', message: 'Email or phone already registered', status: 409 } });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await createRegisteredUser({
      email: normalizedEmail,
      phone: normalizedPhone,
      passwordHash: hashedPassword,
      firstName: normalizedFirstName,
      lastName: normalizedLastName,
    });

    res.status(201).json(await createAuthSession(res, user));
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Registration failed', status: 500 } });
  }
});

// POST /api/v1/auth/login
router.post('/login', loginLimiter, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email?.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Email and password are required', status: 400 } });
      return;
    }

    const user = await findUserForLogin(normalizedEmail);
    if (!user) {
      res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password', status: 401 } });
      return;
    }

    if (!user.password) {
      res.status(400).json({
        error: {
          code: 'PASSWORD_LOGIN_UNAVAILABLE',
          message: 'This account uses Google sign-in. Continue with Google instead.',
          status: 400,
        },
      });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password', status: 401 } });
      return;
    }

    res.json(await createAuthSession(res, user));
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Login failed', status: 500 } });
  }
});

// POST /api/v1/auth/google
router.post('/google', googleLimiter, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { code, profile } = req.body;

    if (isGoogleProfilePayload(profile)) {
      const user = await upsertGoogleUser({
        googleId: profile.googleId.trim(),
        email: profile.email.trim().toLowerCase(),
        firstName: profile.firstName.trim(),
        lastName: profile.lastName.trim(),
        avatar: typeof profile.avatar === 'string' ? profile.avatar : undefined,
      });
      res.json(await createAuthSession(res, user));
      return;
    }

    if (!code || typeof code !== 'string') {
      res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Google authorization code is required', status: 400 } });
      return;
    }

    const googleProfile = await exchangeGoogleCodeForProfile(code, getGoogleRedirectUri());
    const user = await upsertGoogleUser(googleProfile);
    res.json(await createAuthSession(res, user));
  } catch (error) {
    console.error('Google auth error:', error);
    const message = getSafeAuthErrorMessage(error);
    res.status(400).json({ error: { code: 'GOOGLE_AUTH_FAILED', message, status: 400 } });
  }
});

// POST /api/v1/auth/refresh
router.post('/refresh', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      res.status(401).json({ error: { code: 'NO_REFRESH_TOKEN', message: 'Refresh token required', status: 401 } });
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET || '') as { id: string };
    const user = await findRefreshUserById(decoded.id);

    if (!user || user.refreshToken !== token) {
      res.status(401).json({ error: { code: 'INVALID_REFRESH_TOKEN', message: 'Invalid refresh token', status: 401 } });
      return;
    }

    const privilegedUser = await getPrivilegedUser(user);
    const accessToken = createAccessToken(privilegedUser);
    const newRefreshToken = createRefreshToken(privilegedUser._id);

    await persistRefreshToken(privilegedUser._id, newRefreshToken);
    setRefreshTokenCookie(res, newRefreshToken);

    res.json({ accessToken });
  } catch (_error) {
    res.status(401).json({ error: { code: 'INVALID_REFRESH_TOKEN', message: 'Invalid or expired refresh token', status: 401 } });
  }
});

// POST /api/v1/auth/logout
router.post('/logout', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await persistRefreshToken(req.user!.id, null);
    res.clearCookie('refreshToken', getRefreshCookieOptions());
    res.json({ message: 'Logged out successfully' });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Logout failed', status: 500 } });
  }
});

export default router;
