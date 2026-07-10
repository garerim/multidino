import dotenv from 'dotenv';

dotenv.config();

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Variable d'environnement manquante : ${name}`);
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  clientOrigin: required('CLIENT_ORIGIN', 'http://localhost:5173'),

  db: {
    host: required('DB_HOST', 'localhost'),
    port: Number(process.env.DB_PORT ?? 3306),
    user: required('DB_USER', 'multidino'),
    password: required('DB_PASSWORD', 'multidino'),
    database: required('DB_NAME', 'multidino'),
  },

  jwt: {
    secret: required('JWT_SECRET', 'dev-secret-multidino-change-me'),
    expiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  },

  ai: {
    enabled: (process.env.AI_ENABLED ?? 'true') === 'true',
    lmStudioUrl: process.env.LMSTUDIO_URL ?? 'http://localhost:1234',
    model: process.env.LMSTUDIO_MODEL ?? 'google/gemma-4-e2b',
    timeoutMs: Number(process.env.AI_TIMEOUT_MS ?? 1500),
  },
} as const;
