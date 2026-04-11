import { Response } from 'express';
import jwt from 'jsonwebtoken';

export interface AppUserLike {
  _id: unknown;
  email: string;
  phone?: string;
  firstName: string;
  lastName: string;
  role: 'member' | 'trainer' | 'admin';
  avatar?: string;
  authProvider: 'local' | 'google';
}

export function serializeUser(user: AppUserLike) {
  return {
    id: String(user._id),
    email: user.email,
    phone: user.phone,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    avatar: user.avatar,
    authProvider: user.authProvider,
  };
}

export function createAccessToken(user: Pick<AppUserLike, 'email' | 'role'> & { _id: unknown }) {
  const expiresIn = (process.env.JWT_ACCESS_EXPIRY || '15m') as jwt.SignOptions['expiresIn'];

  return jwt.sign(
    { id: String(user._id), email: user.email, role: user.role },
    process.env.JWT_SECRET || '',
    { expiresIn },
  );
}

export function createRefreshToken(userId: unknown) {
  const expiresIn = (process.env.JWT_REFRESH_EXPIRY || '30d') as jwt.SignOptions['expiresIn'];

  return jwt.sign(
    { id: String(userId) },
    process.env.JWT_REFRESH_SECRET || '',
    { expiresIn },
  );
}

export function getRefreshCookieOptions() {
  const configuredSameSite = process.env.COOKIE_SAME_SITE
    ?.trim()
    .toLowerCase();
  const sameSite: "strict" | "lax" | "none" =
    configuredSameSite === "strict" ||
    configuredSameSite === "lax" ||
    configuredSameSite === "none"
      ? configuredSameSite
      : process.env.NODE_ENV === "production"
        ? "none"
        : "lax";
  const configuredSecure = process.env.COOKIE_SECURE?.trim().toLowerCase();
  const secure =
    configuredSecure === "true"
      ? true
      : configuredSecure === "false"
        ? false
        : process.env.NODE_ENV === "production" || sameSite === "none";

  return {
    httpOnly: true,
    secure,
    sameSite,
    maxAge: 30 * 24 * 60 * 60 * 1000,
  };
}

export function setRefreshTokenCookie(res: Response, refreshToken: string) {
  res.cookie('refreshToken', refreshToken, getRefreshCookieOptions());
}
