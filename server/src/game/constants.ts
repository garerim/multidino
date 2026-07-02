import { GAME } from '@shared/types';

/** Pas de simulation serveur (ms). ~30 ticks/s. */
export const TICK_MS = 33;

// --- Physique du saut ---
export const GRAVITY = 2400; // px/s²
export const JUMP_VELOCITY = 640; // px/s

// --- Difficulté / vitesse ---
export const BASE_SPEED = 320; // px/s au niveau 1
export const SPEED_PER_LEVEL = 40; // +px/s par palier
export const MAX_LEVEL = 10;
export const LEVEL_DURATION_MS = 8000; // durée d'un palier

// --- Génération d'obstacles ---
/** Écart horizontal (px) entre deux obstacles au niveau 1. */
export const SPAWN_GAP_MIN = 320;
export const SPAWN_GAP_MAX = 560;
/** Réduction de l'écart par palier (rend le jeu plus dense). */
export const SPAWN_GAP_PER_LEVEL = 22;
/** Écart minimal absolu pour rester jouable. */
export const SPAWN_GAP_FLOOR = 200;

// --- Dimensions des obstacles ---
export const CACTUS = { wMin: 18, wMax: 32, hMin: 34, hMax: 50, y: 0 } as const;
export const BIRD = { w: 36, h: 24, y: 38 } as const;

// Ré-export pratique des dimensions partagées.
export { GAME };
