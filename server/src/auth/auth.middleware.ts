import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../http';
import { verifyToken, type JwtPayload } from './tokens';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: JwtPayload;
    }
  }
}

/** Exige un JWT valide dans l'en-tête Authorization: Bearer <token>. */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new HttpError(401, 'Token manquant');
  }
  const token = header.slice('Bearer '.length);
  try {
    req.auth = verifyToken(token);
    next();
  } catch {
    throw new HttpError(401, 'Token invalide ou expiré');
  }
}
