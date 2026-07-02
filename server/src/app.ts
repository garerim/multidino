import express from 'express';
import cors from 'cors';
import { config } from './config';
import { errorHandler } from './http';
import { authRouter } from './auth/auth.routes';
import { statsRouter } from './stats/stats.routes';

export function createApp() {
  const app = express();

  app.use(cors({ origin: config.clientOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api', statsRouter);

  app.use(errorHandler);

  return app;
}
