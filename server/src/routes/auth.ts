import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { db } from '../db.js';
import { env } from '../env.js';
import { ah, HttpError } from '../lib/http.js';
import { clearSessionCookie, requireAuth, setSessionCookie } from '../lib/auth.js';

export const authRouter = Router();
const googleClient = new OAuth2Client();

const registerInput = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(72),
  name: z.string().trim().min(1).max(80).optional(),
});
const loginInput = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(72),
});

const publicUser = (user: { id: string; email: string; name: string | null }) => ({
  id: user.id, email: user.email, name: user.name,
});

async function createGoogleUser(email: string, name: string | undefined, googleId: string) {
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.googleId && existing.googleId !== googleId) {
      throw new HttpError(409, 'This email is already linked to another Google account.');
    }
    const user = await db.user.update({
      where: { id: existing.id },
      data: { googleId, name: existing.name ?? name ?? null },
      select: { id: true, email: true, name: true },
    });
    return user;
  }

  return db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { email, name: name ?? null, googleId },
      select: { id: true, email: true, name: true },
    });
    await tx.project.updateMany({ where: { userId: null }, data: { userId: user.id } });
    const count = await tx.project.count({ where: { userId: user.id } });
    if (count === 0) await tx.project.create({ data: { name: 'My first project', userId: user.id } });
    return user;
  });
}

authRouter.post('/register', ah(async (req, res) => {
  const input = registerInput.parse(req.body);
  const email = input.email.toLowerCase();
  if (await db.user.findUnique({ where: { email } })) throw new HttpError(409, 'An account with this email already exists.');
  const passwordHash = await bcrypt.hash(input.password, 12);

  const user = await db.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: { email, name: input.name ?? null, passwordHash },
      select: { id: true, email: true, name: true },
    });
    await tx.project.updateMany({ where: { userId: null }, data: { userId: created.id } });
    const count = await tx.project.count({ where: { userId: created.id } });
    if (count === 0) await tx.project.create({ data: { name: 'My first project', userId: created.id } });
    return created;
  });

  setSessionCookie(res, user.id);
  res.status(201).json({ user });
}));

authRouter.post('/login', ah(async (req, res) => {
  const input = loginInput.parse(req.body);
  const user = await db.user.findUnique({ where: { email: input.email.toLowerCase() } });
  if (!user?.passwordHash || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw new HttpError(401, 'Email or password is incorrect.');
  }
  setSessionCookie(res, user.id);
  res.json({ user: publicUser(user) });
}));

authRouter.post('/google', ah(async (req, res) => {
  if (!env.googleClientId) throw new HttpError(503, 'Google sign-in is not configured yet.');
  const credential = z.object({ credential: z.string().min(20) }).parse(req.body).credential;
  const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: env.googleClientId });
  const payload = ticket.getPayload();
  if (!payload?.sub || !payload.email || payload.email_verified !== true) {
    throw new HttpError(401, 'Google could not verify this account.');
  }
  const user = await createGoogleUser(payload.email.toLowerCase(), payload.name, payload.sub);
  setSessionCookie(res, user.id);
  res.json({ user });
}));

authRouter.get('/me', requireAuth, ah(async (req, res) => {
  const userId = req.user!.id;
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true },
  });
  if (!user) throw new HttpError(401, 'Account not found.');
  res.json({ user });
}));

authRouter.post('/logout', (_req, res) => {
  clearSessionCookie(res);
  res.status(204).end();
});
