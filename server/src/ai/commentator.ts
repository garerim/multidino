import { randomUUID } from 'crypto';
import { config } from '../config';
import type { Commentary } from '@shared/types';
import type { CommentaryEvent } from '../game/engine';
import { synthesize } from './tts';

const PRIORITY: Record<CommentaryEvent['type'], number> = {
  over: 5,
  elimination: 4,
  duel: 4,
  start: 3,
  dodge: 2,
  levelup: 1,
};

/** Délai minimal entre deux commentaires (anti-spam + soulage le LLM). */
const COOLDOWN_MS = 3500;
/** Cadence ralentie quand le TTS est actif : Kokoro met ~7-8 s par phrase sur CPU. */
const TTS_COOLDOWN_MS = 9000;

/** Phrases de secours si le LLM est lent / indisponible (anglais pour le TTS). */
const FALLBACK: Record<CommentaryEvent['type'], string[]> = {
  start: ['Here we go, may the best dino survive!', 'Dinos on the starting line, and it\'s on!'],
  elimination: ['And one dino bites the dust, the field is shrinking!', 'Brutal elimination, that jump came way too late!'],
  duel: ['Only two left on track, it\'s title time!', 'Final showdown, the tension is unbearable!'],
  levelup: ['Things are speeding up, hold on tight!', 'The pace just went up a notch, reflexes on deck!'],
  dodge: ['What a dodge, inches away from disaster!', 'Ice-cold nerves on that jump!'],
  over: ['And that\'s the game, we have our champion!', 'Game over, the last dino standing takes it all!'],
};

function pickFallback(event: CommentaryEvent): string {
  const bank = FALLBACK[event.type];
  const line = bank[Math.floor(Math.random() * bank.length)];
  if (event.subject && (event.type === 'elimination' || event.type === 'duel')) {
    return `${event.subject} is out! ${line}`;
  }
  if (event.subject && event.type === 'over') {
    return `${event.subject} wins the game! ${line}`;
  }
  if (event.subject && event.type === 'dodge') {
    return `${event.subject}: ${line}`;
  }
  return line;
}

const SYSTEM_PROMPT = [
  'You are an energetic e-sports commentator for MultiDino, a dinosaur running',
  'game where players dodge obstacles. React to the event with ONE short, fun,',
  'punchy sentence, in English. Do not invent facts beyond the provided context.',
  'Reply with the sentence only — no quotes, no preamble.',
].join(' ');

function buildUserPrompt(event: CommentaryEvent): string {
  const lines = [`Event: ${event.type.toUpperCase()}`];
  if (event.subject) lines.push(`Player involved: ${event.subject}`);
  lines.push(`Remaining survivors: ${event.survivors.join(', ') || 'none'}`);
  lines.push(`Speed level: ${event.level} / 10`);
  return lines.join('\n');
}

/** Appelle une API compatible OpenAI (LM Studio, Ollama en mode /v1, etc.). */
async function callLLM(event: CommentaryEvent): Promise<string | null> {
  if (!config.ai.enabled) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.ai.timeoutMs);
  try {
    const res = await fetch(`${config.ai.url}/chat/completions`, {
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
    const text = data.choices?.[0]?.message?.content
      ?.trim()
      .replace(/^["«\s]+|["»\s]+$/g, '');
    return text && text.length > 0 ? text : null;
  } catch {
    return null; // timeout ou LLM indisponible → fallback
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

  constructor(
    private broadcast: (c: Commentary) => void,
    private broadcastAudio?: (id: string, audio: ArrayBuffer) => void,
  ) {}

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

    this.cooldownUntil =
      Date.now() + (config.tts.enabled ? TTS_COOLDOWN_MS : COOLDOWN_MS);

    const text = (await callLLM(event)) ?? pickFallback(event);
    if (this.stopped) return;
    const id = randomUUID();
    const hasAudio = config.tts.enabled && !!this.broadcastAudio;
    this.broadcast({ id, text, at: Date.now(), hasAudio });

    // Audio TTS en arrière-plan : le texte part tout de suite, la voix suit.
    if (hasAudio) {
      void synthesize(text).then((buf) => {
        if (!buf || this.stopped) return;
        const audio = buf.buffer.slice(
          buf.byteOffset,
          buf.byteOffset + buf.byteLength,
        ) as ArrayBuffer;
        this.broadcastAudio!(id, audio);
      });
    }

    if (this.pending) this.scheduleFlush();
  }
}
