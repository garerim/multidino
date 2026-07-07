import type {
  AuthResponse,
  LeaderboardEntry,
  LoginBody,
  PlayerStats,
  PublicUser,
  RegisterBody,
} from '@shared/types';

const BASE = import.meta.env.VITE_API_URL;

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

/** Appelé quand l'API répond 401 alors qu'une session est active (token expiré). */
let onUnauthorized: (() => void) | null = null;

export function setOnUnauthorized(cb: (() => void) | null): void {
  onUnauthorized = cb;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  const data = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    // Session expirée en cours d'utilisation : on déclenche la déconnexion
    // propre (purge token + état) au lieu de laisser l'app dans un état bancal.
    if (res.status === 401 && authToken) {
      onUnauthorized?.();
    }
    const message = (data as { error?: string } | null)?.error ?? 'Erreur réseau';
    throw new Error(message);
  }
  return data as T;
}

export const api = {
  register: (body: RegisterBody) =>
    request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  login: (body: LoginBody) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  me: () => request<PublicUser>('/api/auth/me'),

  updateProfile: (body: { pseudo: string; avatarUrl: string | null }) =>
    request<PublicUser>('/api/auth/me', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  leaderboard: () => request<LeaderboardEntry[]>('/api/leaderboard'),

  myStats: () => request<PlayerStats>('/api/me/stats'),
};
