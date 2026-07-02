import type { NextFunction, Request, Response } from 'express';

/** Erreur HTTP avec code de statut, levée dans les routes. */
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'HttpError';
  }
}

/** Enrobe un handler async pour router les rejets vers le middleware d'erreur. */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

/** Middleware global de gestion des erreurs (à monter en dernier). */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  console.error('Erreur non gérée :', err);
  res.status(500).json({ error: 'Erreur serveur interne' });
}
