import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { AuthRequest } from './auth';

const AUTH_WINDOW_MS = Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS || 10 * 60 * 1000);
const LOGIN_RATE_LIMIT_MAX = Number(process.env.LOGIN_RATE_LIMIT_MAX || 25);
const REGISTER_RATE_LIMIT_MAX = Number(process.env.REGISTER_RATE_LIMIT_MAX || 20);
const GOOGLE_RATE_LIMIT_MAX = Number(process.env.GOOGLE_RATE_LIMIT_MAX || 60);

function normalizeIdentifier(value: unknown) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function getClientKey(req: AuthRequest) {
  return ipKeyGenerator(req.ip || req.socket.remoteAddress || 'anonymous');
}

function buildScopedKey(scope: string, req: AuthRequest, identifier?: string) {
  const clientKey = getClientKey(req);
  const normalizedIdentifier = normalizeIdentifier(identifier);

  return normalizedIdentifier
    ? `${scope}:${normalizedIdentifier}:${clientKey}`
    : `${scope}:ip:${clientKey}`;
}

function createAuthLimiter(options: {
  scope: string;
  max: number;
  message: string;
  getIdentifier?: (req: AuthRequest) => string;
}) {
  return rateLimit({
    windowMs: AUTH_WINDOW_MS,
    max: options.max,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        code: 'RATE_LIMITED',
        message: options.message,
        status: 429,
      },
    },
    keyGenerator: (req: AuthRequest) => buildScopedKey(options.scope, req, options.getIdentifier?.(req)),
  });
}

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100,
  message: {
    error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.', status: 429 }
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: AuthRequest) => {
    return req.user?.id || ipKeyGenerator(req.ip || req.socket.remoteAddress || 'anonymous');
  },
});

export const adminLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 1000,
  message: {
    error: { code: 'RATE_LIMITED', message: 'Too many requests.', status: 429 }
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const loginLimiter = createAuthLimiter({
  scope: 'login',
  max: LOGIN_RATE_LIMIT_MAX,
  message: 'Too many sign-in attempts for this account. Please wait 10 minutes and try again.',
  getIdentifier: (req) => normalizeIdentifier(req.body?.email),
});

export const registerLimiter = createAuthLimiter({
  scope: 'register',
  max: REGISTER_RATE_LIMIT_MAX,
  message: 'Too many registration attempts. Please wait a few minutes and try again.',
  getIdentifier: (req) =>
    normalizeIdentifier(req.body?.email) || normalizeIdentifier(req.body?.phone),
});

export const googleLimiter = createAuthLimiter({
  scope: 'google',
  max: GOOGLE_RATE_LIMIT_MAX,
  message: 'Too many Google sign-in attempts. Please wait a few minutes and try again.',
  getIdentifier: (req) => normalizeIdentifier(req.body?.profile?.email),
});
