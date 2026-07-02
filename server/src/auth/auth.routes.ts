import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, HttpError } from '../http';
import { requireAuth } from './auth.middleware';
import { hashPassword, signToken, verifyPassword } from './tokens';
import * as users from '../users/users.repo';
import type { AuthResponse } from '@shared/types';

export const authRouter = Router();

const registerSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(6, 'Mot de passe trop court (min. 6 caractères)'),
  pseudo: z.string().min(2, 'Pseudo trop court').max(50, 'Pseudo trop long'),
});

const loginSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
});

const profileSchema = z.object({
  pseudo: z.string().min(2).max(50),
  avatarUrl: z.string().url().max(500).nullable().optional(),
});

function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new HttpError(400, result.error.issues[0]?.message ?? 'Requête invalide');
  }
  return result.data;
}

authRouter.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { email, password, pseudo } = parse(registerSchema, req.body);

    if (await users.emailExists(email)) {
      throw new HttpError(409, 'Cet email est déjà utilisé');
    }
    if (await users.pseudoExists(pseudo)) {
      throw new HttpError(409, 'Ce pseudo est déjà pris');
    }

    const passwordHash = await hashPassword(password);
    const user = await users.createUser({ email, passwordHash, pseudo });
    const token = signToken({ userId: user.id, pseudo: user.pseudo });

    const payload: AuthResponse = { token, user };
    res.status(201).json(payload);
  }),
);

authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = parse(loginSchema, req.body);

    const found = await users.findByEmailWithHash(email);
    if (!found || !(await verifyPassword(password, found.hash))) {
      throw new HttpError(401, 'Email ou mot de passe incorrect');
    }

    const token = signToken({ userId: found.user.id, pseudo: found.user.pseudo });
    const payload: AuthResponse = { token, user: found.user };
    res.json(payload);
  }),
);

authRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await users.findById(req.auth!.userId);
    if (!user) throw new HttpError(404, 'Utilisateur introuvable');
    res.json(user);
  }),
);

authRouter.put(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { pseudo, avatarUrl } = parse(profileSchema, req.body);

    if (await users.pseudoExists(pseudo)) {
      const current = await users.findById(req.auth!.userId);
      if (current && current.pseudo !== pseudo) {
        throw new HttpError(409, 'Ce pseudo est déjà pris');
      }
    }

    const updated = await users.updateProfile(req.auth!.userId, {
      pseudo,
      avatarUrl: avatarUrl ?? null,
    });
    if (!updated) throw new HttpError(404, 'Utilisateur introuvable');
    res.json(updated);
  }),
);
