import { Router } from 'express';
import { asyncHandler, HttpError } from '../http';
import { requireAuth } from '../auth/auth.middleware';
import * as stats from './stats.repo';

export const statsRouter = Router();

statsRouter.get(
  '/leaderboard',
  asyncHandler(async (_req, res) => {
    res.json(await stats.getLeaderboard(10));
  }),
);

statsRouter.get(
  '/me/stats',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = await stats.getPlayerStats(req.auth!.userId);
    if (!data) throw new HttpError(404, 'Statistiques introuvables');
    res.json(data);
  }),
);
