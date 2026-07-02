import { GAME, type GameSnapshot, type PlayerGameState } from '@shared/types';

const GROUND_PADDING = 18;
const GROUND_Y = GAME.TRACK_HEIGHT - GROUND_PADDING;

export const PLAYER_COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444'];

interface DrawOptions {
  snapshot: GameSnapshot;
  player: PlayerGameState;
  color: string;
  /** Décalage horizontal d'extrapolation (px) pour lisser le rendu. */
  extrapolation: number;
}

/** Dessine une piste (sol, dino, obstacles) pour un joueur donné. */
export function drawTrack(ctx: CanvasRenderingContext2D, opts: DrawOptions): void {
  const { snapshot, player, color, extrapolation } = opts;
  const W = GAME.TRACK_WIDTH;
  const H = GAME.TRACK_HEIGHT;

  ctx.clearRect(0, 0, W, H);

  // Sol
  ctx.strokeStyle = '#3f3f46';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(W, GROUND_Y);
  ctx.stroke();

  // Obstacles
  for (const obs of snapshot.obstacles) {
    const x = obs.x - extrapolation;
    if (x + obs.width < 0 || x > W) continue;
    const top = GROUND_Y - obs.y - obs.height;
    if (obs.type === 'cactus') {
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(x, top, obs.width, obs.height);
    } else {
      ctx.fillStyle = '#fbbf24';
      // Oiseau stylisé (corps + ailes)
      ctx.fillRect(x, top, obs.width, obs.height);
      ctx.beginPath();
      ctx.moveTo(x, top + obs.height / 2);
      ctx.lineTo(x - 8, top - 4);
      ctx.lineTo(x + 6, top + 4);
      ctx.fill();
    }
  }

  // Dino
  const ducking = player.motion === 'baisse';
  const dinoH = ducking ? GAME.DINO_DUCK_HEIGHT : GAME.DINO_HEIGHT;
  const dinoW = ducking ? GAME.DINO_WIDTH + 14 : GAME.DINO_WIDTH;
  const bottom = GROUND_Y - player.y;
  const top = bottom - dinoH;

  ctx.fillStyle = player.alive ? color : '#52525b';
  roundRect(ctx, GAME.DINO_X, top, dinoW, dinoH, 6);
  ctx.fill();

  // Œil
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(GAME.DINO_X + dinoW - 10, top + 10, 3, 0, Math.PI * 2);
  ctx.fill();

  if (!player.alive) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e4e4e7';
    ctx.font = 'bold 28px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('ÉLIMINÉ', W / 2, H / 2);
    ctx.textAlign = 'left';
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export { GAME };
