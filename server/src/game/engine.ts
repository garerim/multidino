import type {
  GameInput,
  GameSnapshot,
  Obstacle,
  PlayerGameState,
  PlayerResult,
} from '@shared/types';
import {
  BASE_SPEED,
  BIRD,
  CACTUS,
  GAME,
  GRAVITY,
  JUMP_VELOCITY,
  LEVEL_DURATION_MS,
  MAX_LEVEL,
  SPAWN_GAP_FLOOR,
  SPAWN_GAP_MAX,
  SPAWN_GAP_MIN,
  SPAWN_GAP_PER_LEVEL,
  SPEED_PER_LEVEL,
  TICK_MS,
} from './constants';

/** Événement de jeu transmis au commentateur IA. */
export interface CommentaryEvent {
  type: 'start' | 'elimination' | 'duel' | 'levelup' | 'dodge' | 'over';
  level: number;
  survivors: string[];
  subject?: string;
  detail?: string;
}

export interface EngineCallbacks {
  onState: (snapshot: GameSnapshot) => void;
  onEliminated: (userId: number) => void;
  onEvent: (event: CommentaryEvent) => void;
  onOver: (results: PlayerResult[]) => void;
}

interface InternalPlayer {
  userId: number;
  pseudo: string;
  y: number;
  vy: number;
  ducking: boolean;
  alive: boolean;
  survivalMs: number;
}

interface InternalObstacle extends Obstacle {
  passed: boolean;
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Moteur de jeu serveur, faisant autorité.
 * Une seule liste d'obstacles partagée → flux identique pour tous les joueurs.
 */
export class GameEngine {
  private players: InternalPlayer[];
  private obstacles: InternalObstacle[] = [];
  private tick = 0;
  private elapsedMs = 0;
  private scroll = 0;
  private nextSpawnAt = randRange(SPAWN_GAP_MIN, SPAWN_GAP_MAX);
  private nextObstacleId = 1;
  private level = 1;
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(
    players: Array<{ userId: number; pseudo: string }>,
    private cb: EngineCallbacks,
  ) {
    this.players = players.map((p) => ({
      userId: p.userId,
      pseudo: p.pseudo,
      y: GAME.GROUND_Y,
      vy: 0,
      ducking: false,
      alive: true,
      survivalMs: 0,
    }));
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.cb.onEvent({ type: 'start', level: this.level, survivors: this.aliveNames() });
    this.timer = setInterval(() => this.step(), TICK_MS);
  }

  stop(): void {
    this.running = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  handleInput(userId: number, input: GameInput): void {
    const p = this.players.find((pl) => pl.userId === userId);
    if (!p || !p.alive) return;

    const onGround = p.y <= GAME.GROUND_Y + 0.001;
    if (input === 'jump') {
      if (onGround) {
        p.vy = JUMP_VELOCITY;
        p.ducking = false;
      }
    } else if (input === 'duck') {
      p.ducking = true;
      if (!onGround && p.vy > 0) p.vy = 0; // descente accélérée
    } else if (input === 'release') {
      p.ducking = false;
    }
  }

  /** Marque un joueur déconnecté comme éliminé immédiatement. */
  forfeit(userId: number): void {
    const p = this.players.find((pl) => pl.userId === userId);
    if (p && p.alive) {
      p.alive = false;
      this.cb.onEliminated(p.userId);
      this.checkEnd();
    }
  }

  private aliveNames(): string[] {
    return this.players.filter((p) => p.alive).map((p) => p.pseudo);
  }

  private dinoHeight(p: InternalPlayer): number {
    const onGround = p.y <= GAME.GROUND_Y + 0.001;
    return p.ducking && onGround ? GAME.DINO_DUCK_HEIGHT : GAME.DINO_HEIGHT;
  }

  private step(): void {
    const dt = TICK_MS / 1000;
    this.tick += 1;
    this.elapsedMs += TICK_MS;

    // Palier de difficulté
    const newLevel = Math.min(MAX_LEVEL, Math.floor(this.elapsedMs / LEVEL_DURATION_MS) + 1);
    if (newLevel > this.level) {
      this.level = newLevel;
      this.cb.onEvent({ type: 'levelup', level: this.level, survivors: this.aliveNames() });
    }
    const speed = BASE_SPEED + (this.level - 1) * SPEED_PER_LEVEL;

    // Défilement + génération d'obstacles
    this.scroll += speed * dt;
    if (this.scroll >= this.nextSpawnAt) {
      this.spawnObstacle();
      const gap = Math.max(
        SPAWN_GAP_FLOOR,
        randRange(SPAWN_GAP_MIN, SPAWN_GAP_MAX) - (this.level - 1) * SPAWN_GAP_PER_LEVEL,
      );
      this.nextSpawnAt = this.scroll + gap;
    }

    // Déplacement des obstacles
    for (const obs of this.obstacles) {
      obs.x -= speed * dt;
    }
    this.obstacles = this.obstacles.filter((o) => o.x + o.width > -20);

    // Physique des joueurs + survie
    for (const p of this.players) {
      if (!p.alive) continue;
      p.survivalMs += TICK_MS;

      p.vy -= GRAVITY * dt;
      p.y += p.vy * dt;
      if (p.y <= GAME.GROUND_Y) {
        p.y = GAME.GROUND_Y;
        p.vy = 0;
      }
    }

    // Collisions + esquives
    this.resolveCollisions();

    // Diffusion de l'état
    this.cb.onState(this.snapshot(speed));

    this.checkEnd();
  }

  private spawnObstacle(): void {
    const isBird = Math.random() < 0.3;
    const base = {
      id: this.nextObstacleId++,
      x: GAME.TRACK_WIDTH + 10,
      passed: false,
    };
    if (isBird) {
      this.obstacles.push({
        ...base,
        type: 'oiseau',
        width: BIRD.w,
        height: BIRD.h,
        y: BIRD.y,
      });
    } else {
      this.obstacles.push({
        ...base,
        type: 'cactus',
        width: Math.round(randRange(CACTUS.wMin, CACTUS.wMax)),
        height: Math.round(randRange(CACTUS.hMin, CACTUS.hMax)),
        y: CACTUS.y,
      });
    }
  }

  private resolveCollisions(): void {
    const dinoLeft = GAME.DINO_X;
    const dinoRight = GAME.DINO_X + GAME.DINO_WIDTH;

    for (const obs of this.obstacles) {
      const obsLeft = obs.x;
      const obsRight = obs.x + obs.width;
      const horizontallyOver = obsLeft < dinoRight && obsRight > dinoLeft;

      for (const p of this.players) {
        if (!p.alive) continue;
        const h = this.dinoHeight(p);
        const dinoBottom = p.y;
        const dinoTop = p.y + h;
        const verticallyOver = obs.y < dinoTop && obs.y + obs.height > dinoBottom;

        if (horizontallyOver && verticallyOver) {
          p.alive = false;
          this.cb.onEliminated(p.userId);
          const survivors = this.aliveNames();
          if (survivors.length >= 2) {
            this.cb.onEvent({
              type: survivors.length === 2 ? 'duel' : 'elimination',
              level: this.level,
              survivors,
              subject: p.pseudo,
            });
          } else {
            this.cb.onEvent({
              type: 'elimination',
              level: this.level,
              survivors,
              subject: p.pseudo,
            });
          }
        }
      }

      // Esquive : l'obstacle vient de dépasser le dino sans collision
      if (!obs.passed && obsRight < dinoLeft) {
        obs.passed = true;
        if (Math.random() < 0.12) {
          const alive = this.players.filter((p) => p.alive);
          const lucky = alive[Math.floor(Math.random() * alive.length)];
          if (lucky) {
            this.cb.onEvent({
              type: 'dodge',
              level: this.level,
              survivors: this.aliveNames(),
              subject: lucky.pseudo,
            });
          }
        }
      }
    }
  }

  private snapshot(speed: number): GameSnapshot {
    const players: PlayerGameState[] = this.players.map((p) => ({
      userId: p.userId,
      pseudo: p.pseudo,
      y: Math.round(p.y),
      motion: !p.alive
        ? 'course'
        : p.y > GAME.GROUND_Y + 0.001
          ? 'saut'
          : p.ducking
            ? 'baisse'
            : 'course',
      alive: p.alive,
      survivalMs: p.survivalMs,
    }));

    const obstacles: Obstacle[] = this.obstacles.map((o) => ({
      id: o.id,
      x: Math.round(o.x),
      type: o.type,
      width: o.width,
      height: o.height,
      y: o.y,
    }));

    return { tick: this.tick, speed, speedLevel: this.level, obstacles, players };
  }

  private checkEnd(): void {
    if (!this.running) return;
    const alive = this.players.filter((p) => p.alive);
    // Solo (1 joueur) : la partie se termine quand il meurt.
    // Multi : quand il ne reste qu'un survivant.
    const endThreshold = this.players.length === 1 ? 0 : 1;
    if (alive.length > endThreshold) return;

    this.stop();

    const isMulti = this.players.length > 1;
    const ranked = [...this.players].sort((a, b) => b.survivalMs - a.survivalMs);
    const results: PlayerResult[] = ranked.map((p, i) => ({
      userId: p.userId,
      pseudo: p.pseudo,
      rank: i + 1,
      survivalMs: p.survivalMs,
      isWinner: isMulti && i === 0,
    }));

    this.cb.onEvent({
      type: 'over',
      level: this.level,
      survivors: alive.map((p) => p.pseudo),
      subject: results[0]?.pseudo,
    });
    this.cb.onOver(results);
  }
}
