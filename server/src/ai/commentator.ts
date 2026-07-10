import { randomUUID } from 'crypto';
import { config } from '../config';
import type { Commentary } from '@shared/types';
import type { CommentaryEvent } from '../game/engine';

const PRIORITY: Record<CommentaryEvent['type'], number> = {
  over: 5,
  elimination: 4,
  duel: 4,
  start: 3,
  dodge: 2,
  levelup: 1,
};

/** Délai minimal entre deux commentaires (anti-spam + soulage le modèle local). */
const COOLDOWN_MS = 3500;

/** Phrases de secours si LM Studio est lent / indisponible. */
const FALLBACK: Record<CommentaryEvent['type'], string[]> = {
  start: ['C\'est parti pour MultiDino, que le meilleur survive !', 'Les dinos sont sur la ligne, ça démarre fort !'],
  elimination: ['Et un dino de moins, la partie se resserre !', 'Élimination brutale, il fallait sauter !'],
  duel: ['Plus que deux en piste, le titre se joue maintenant !', 'Duel au sommet, le suspense est total !'],
  levelup: ['Ça accélère, accrochez-vous bien !', 'La vitesse grimpe d\'un cran, attention aux réflexes !'],
  dodge: ['Quelle esquive, passé à un cheveu de l\'obstacle !', 'Sang-froid impressionnant sur ce saut !'],
  over: ['Et voilà, on tient notre vainqueur, quelle partie !', 'Game over, le dernier dino debout l\'emporte !'],
};

function pickFallback(event: CommentaryEvent): string {
  const bank = FALLBACK[event.type];
  const line = bank[Math.floor(Math.random() * bank.length)];
  if (event.subject && (event.type === 'elimination' || event.type === 'duel')) {
    return `${event.subject} est éliminé ! ${line}`;
  }
  if (event.subject && event.type === 'over') {
    return `${event.subject} remporte la partie ! ${line}`;
  }
  if (event.subject && event.type === 'dodge') {
    return `${event.subject} : ${line}`;
  }
  return line;
}

const SYSTEM_PROMPT = [
  'Tu es un commentateur sportif e-sport pour MultiDino, une course de dinosaures',
  'où il faut éviter des obstacles. Commente l\'événement en UNE phrase courte,',
  'fun et percutante, en français. N\'invente pas de faits hors du contexte.',
].join('\n');

function buildUserPrompt(event: CommentaryEvent): string {
  const lines = [`Événement : ${event.type.toUpperCase()}`];
  if (event.subject) lines.push(`Joueur concerné : ${event.subject}`);
  lines.push(`Survivants restants : ${event.survivors.join(', ') || 'aucun'}`);
  lines.push(`Palier de vitesse : ${event.level} / 10`);
  return lines.join('\n');
}

/** Appelle LM Studio via son API compatible OpenAI (/v1/chat/completions). */
async function callLmStudio(event: CommentaryEvent): Promise<string | null> {
  if (!config.ai.enabled) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.ai.timeoutMs);
  try {
    const res = await fetch(`${config.ai.lmStudioUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: config.ai.model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: buildUserPrompt(event) },
        ],
        max_tokens: 60,
        temperature: 0.9,
        stream: false,
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    return text && text.length > 0 ? text : null;
  } catch {
    return null; // timeout ou LM Studio indisponible → fallback
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Commentateur d'une partie : reçoit les événements, applique throttling +
 * debounce par priorité, et diffuse un commentaire (IA ou fallback).
 */
export class Commentator {
  private pending: CommentaryEvent | null = null;
  private cooldownUntil = 0;
  private flushScheduled = false;
  private stopped = false;

  constructor(private broadcast: (c: Commentary) => void) {}

  handle(event: CommentaryEvent): void {
    if (this.stopped) return;
    if (!this.pending || PRIORITY[event.type] >= PRIORITY[this.pending.type]) {
      this.pending = event;
    }
    this.scheduleFlush();
  }

  stop(): void {
    this.stopped = true;
    this.pending = null;
  }

  private scheduleFlush(): void {
    if (this.flushScheduled || !this.pending) return;
    this.flushScheduled = true;
    const delay = Math.max(0, this.cooldownUntil - Date.now());
    setTimeout(() => void this.flush(), delay);
  }

  private async flush(): Promise<void> {
    this.flushScheduled = false;
    if (this.stopped) return;
    const event = this.pending;
    this.pending = null;
    if (!event) return;

    this.cooldownUntil = Date.now() + COOLDOWN_MS;

    const text = (await callLmStudio(event)) ?? pickFallback(event);
    if (this.stopped) return;
    this.broadcast({ id: randomUUID(), text, at: Date.now() });

    if (this.pending) this.scheduleFlush();
  }
}
