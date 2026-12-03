import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../env.js';
import { HttpError } from './http.js';

export const SESSION_COOKIE = 'veriq_session';
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

export type SessionClaims = { sub: string };

declare global {
  namespace Express {
    interface Request {
      user?: { id: string };
    }
  }
}

export function setSessionCookie(res: Response, userId: string) {
  const token = jwt.sign({}, env.jwtSecret, { subject: userId, expiresIn: SESSION_TTL_SECONDS });
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS * 1000,
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/',
  });
}


export function requireTrustedOrigin(req: Request, _res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  const allowedOrigins = env.corsOrigin.split(',').map((value) => value.trim()).filter(Boolean);
  if (!origin || !allowedOrigins.includes(origin)) {
    return next(new HttpError(403, 'Request origin is not allowed.'));
  }
  next();
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[SESSION_COOKIE] as string | undefined;
  if (!token) return next(new HttpError(401, 'Please sign in to continue.'));
  try {
    const claims = jwt.verify(token, env.jwtSecret) as SessionClaims;
    if (!claims.sub) throw new Error('Missing subject');
    req.user = { id: claims.sub };
    next();
  } catch {
    next(new HttpError(401, 'Your session has expired. Please sign in again.'));
  }
}
