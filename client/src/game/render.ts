import { GAME, type Obstacle, type PlayerMotion } from '@shared/types';

const GROUND_PADDING = 18;
export const GROUND_Y = GAME.TRACK_HEIGHT - GROUND_PADDING;

export const PLAYER_COLORS = ['#38bdf8', '#34d399', '#fbbf24', '#f87171'];

// ---------- Particules (explosion à l'élimination) ----------

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  color: string;
}

/** Effets visuels propres à une piste (particules). */
export class TrackFX {
  private particles: Particle[] = [];

  explode(x: number, y: number, color: string): void {
    for (let i = 0; i < 28; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 260;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 90,
        life: 0.6 + Math.random() * 0.6,
        size: 2 + Math.random() * 4,
        color: Math.random() < 0.65 ? color : '#e8eefc',
      });
    }
  }

  step(dt: number): void {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 520 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6));
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
}

// ---------- Vue interpolée d'une piste ----------

export interface TrackView {
  player: { y: number; motion: PlayerMotion; alive: boolean };
  obstacles: Obstacle[];
  /** Défilement cumulé (px) — pilote le décor et l'animation de course. */
  scroll: number;
  /** Horodatage (ms) pour les animations temporelles (ailes…). */
  timeMs: number;
  /** Index de la piste (graine du décor). */
  trackIndex: number;
  speedLevel: number;
}

// ---------- Rendu ----------

export function drawTrack(
  ctx: CanvasRenderingContext2D,
  view: TrackView,
  color: string,
  fx: TrackFX,
): void {
  const W = GAME.TRACK_WIDTH;
  const H = GAME.TRACK_HEIGHT;
  const { player, obstacles, scroll, timeMs, trackIndex, speedLevel } = view;

  ctx.clearRect(0, 0, W, H);

  // Fond : léger dégradé bleu nuit
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, 'rgba(56, 189, 248, 0.06)');
  bg.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Étoiles en parallaxe (positions pseudo-aléatoires stables par piste)
  ctx.fillStyle = 'rgba(232, 238, 252, 0.28)';
  for (let i = 0; i < 7; i++) {
    const baseX = ((i * 173 + trackIndex * 61) % W) + i * 7;
    const sx = ((baseX - scroll * 0.22) % (W + 40) + (W + 40)) % (W + 40) - 20;
    const sy = 14 + ((i * 97 + trackIndex * 31) % 70);
    const r = 1 + (i % 2);
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lignes de vitesse aux paliers élevés
  if (speedLevel >= 6) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.07)';
    for (let i = 0; i < 4; i++) {
      const lx = W - (((scroll * 2 + i * 211) % (W + 120)) + 0) + 60;
      const ly = 20 + ((i * 53) % (H - 60));
      ctx.fillRect(lx, ly, 60 + i * 14, 2);
    }
  }

  // Sol : ligne principale + pointillés défilants
  ctx.strokeStyle = '#33456e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(W, GROUND_Y);
  ctx.stroke();
  ctx.fillStyle = 'rgba(51, 69, 110, 0.65)';
  for (let dx = -(scroll % 28); dx < W; dx += 28) {
    ctx.fillRect(dx, GROUND_Y + 7, 10, 2);
  }

  // Obstacles
  for (const obs of obstacles) {
    if (obs.x + obs.width < -20 || obs.x > W + 20) continue;
    if (obs.type === 'cactus') drawCactus(ctx, obs);
    else drawBird(ctx, obs, timeMs);
  }

  // Dino
  drawDino(ctx, player, color, scroll);

  // Particules par-dessus
  fx.draw(ctx);

  // Voile "éliminé"
  if (!player.alive) {
    ctx.fillStyle = 'rgba(3, 6, 12, 0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e8eefc';
    ctx.font = "bold 26px 'Orbitron', system-ui";
    ctx.textAlign = 'center';
    ctx.fillText('💀 ÉLIMINÉ', W / 2, H / 2 + 8);
    ctx.textAlign = 'left';
  }
}

// ---------- Éléments ----------

function drawDino(
  ctx: CanvasRenderingContext2D,
  player: { y: number; motion: PlayerMotion; alive: boolean },
  color: string,
  scroll: number,
): void {
  const duck = player.motion === 'baisse';
  const h = duck ? GAME.DINO_DUCK_HEIGHT : GAME.DINO_HEIGHT;
  const w = duck ? GAME.DINO_WIDTH + 12 : GAME.DINO_WIDTH;
  const x = GAME.DINO_X;
  const bottom = GROUND_Y - player.y;
  const top = bottom - h;
  const onGround = player.y < 1;
  const dinoColor = player.alive ? color : '#4b5872';

  // Ombre au sol (rétrécit avec l'altitude)
  const airRatio = Math.min(1, player.y / 120);
  ctx.fillStyle = `rgba(3, 6, 12, ${0.35 * (1 - airRatio * 0.7)})`;
  ctx.beginPath();
  ctx.ellipse(
    x + w / 2,
    GROUND_Y + 6,
    (w / 2) * (1 - airRatio * 0.35),
    4,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  ctx.fillStyle = dinoColor;

  // Queue
  ctx.beginPath();
  ctx.moveTo(x + 6, top + h * 0.55);
  ctx.lineTo(x - 10, top + h * 0.18);
  ctx.lineTo(x + 8, top + h * 0.3);
  ctx.closePath();
  ctx.fill();

  if (duck) {
    // Posture accroupie : corps allongé, tête à l'avant
    roundRect(ctx, x, top, w * 0.8, h, 7);
    ctx.fill();
    roundRect(ctx, x + w * 0.55, top - 2, w * 0.45, h * 0.75, 6);
    ctx.fill();
  } else {
    // Corps
    roundRect(ctx, x, top + h * 0.28, w * 0.72, h * 0.52, 7);
    ctx.fill();
    // Tête
    roundRect(ctx, x + w * 0.4, top, w * 0.6, h * 0.42, 6);
    ctx.fill();
    // Pattes : animation de course au sol, repliées en l'air
    const legH = h * 0.24;
    const phase = Math.floor(scroll / 24) % 2 === 0;
    const raiseA = onGround && player.alive ? (phase ? 5 : 0) : 4;
    const raiseB = onGround && player.alive ? (phase ? 0 : 5) : 4;
    ctx.fillRect(x + w * 0.16, bottom - legH - raiseA, 7, legH + raiseA - (raiseA ? 4 : 0));
    ctx.fillRect(x + w * 0.46, bottom - legH - raiseB, 7, legH + raiseB - (raiseB ? 4 : 0));
    // Petit bras
    ctx.fillRect(x + w * 0.62, top + h * 0.42, 10, 4);
  }

  // Œil
  const eyeX = duck ? x + w * 0.85 : x + w * 0.8;
  const eyeY = duck ? top + h * 0.28 : top + h * 0.18;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#05080f';
  ctx.beginPath();
  ctx.arc(eyeX + 1, eyeY, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawCactus(ctx: CanvasRenderingContext2D, obs: Obstacle): void {
  const bottom = GROUND_Y - obs.y;
  const top = bottom - obs.height;
  const trunkW = Math.max(8, obs.width * 0.42);
  const trunkX = obs.x + (obs.width - trunkW) / 2;

  ctx.fillStyle = '#22c55e';
  // Tronc
  roundRect(ctx, trunkX, top, trunkW, obs.height, 4);
  ctx.fill();
  // Bras (si assez large)
  if (obs.width >= 22) {
    const armW = 6;
    const armH = obs.height * 0.38;
    // Bras gauche
    roundRect(ctx, obs.x, top + obs.height * 0.25, armW, armH, 3);
    ctx.fill();
    ctx.fillRect(obs.x, top + obs.height * 0.42, trunkX - obs.x, 5);
    // Bras droit
    roundRect(ctx, obs.x + obs.width - armW, top + obs.height * 0.15, armW, armH, 3);
    ctx.fill();
    ctx.fillRect(trunkX + trunkW, top + obs.height * 0.3, obs.x + obs.width - armW - trunkX - trunkW, 5);
  }
  // Reflet
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(trunkX + 2, top + 3, 2, obs.height - 8);
}

function drawBird(ctx: CanvasRenderingContext2D, obs: Obstacle, timeMs: number): void {
  const bottom = GROUND_Y - obs.y;
  const cy = bottom - obs.height / 2;
  const cx = obs.x + obs.width / 2;
  const flap = Math.sin(timeMs / 85) * (obs.height * 0.7);

  ctx.fillStyle = '#fbbf24';
  // Corps
  ctx.beginPath();
  ctx.ellipse(cx, cy, obs.width * 0.42, obs.height * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  // Aile battante
  ctx.beginPath();
  ctx.moveTo(cx - 4, cy);
  ctx.lineTo(cx + 10, cy);
  ctx.lineTo(cx + 3, cy - flap);
  ctx.closePath();
  ctx.fill();
  // Bec (face au dino, vers la gauche)
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.moveTo(obs.x, cy);
  ctx.lineTo(obs.x + 8, cy - 4);
  ctx.lineTo(obs.x + 8, cy + 4);
  ctx.closePath();
  ctx.fill();
  // Œil
  ctx.fillStyle = '#05080f';
  ctx.beginPath();
  ctx.arc(obs.x + 12, cy - 3, 1.8, 0, Math.PI * 2);
  ctx.fill();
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
