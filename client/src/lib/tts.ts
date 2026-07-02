// Synthèse vocale de secours du commentateur (Web Speech API).
// La voix principale est générée côté serveur (Kokoro, anglais) ; celle-ci ne
// sert que si l'audio serveur n'arrive pas. Les commentaires étant en anglais,
// on filtre les voix anglaises. Les voix "Natural" / "Online" (Edge) et
// "Google" (Chrome) sont bien meilleures que les vieilles voix SAPI locales.

const VOICE_KEY = 'multidino_voice';
const VOICE_ON_KEY = 'multidino_voice_on';

// ---------- Préférences (persistées + réactives) ----------
// Store minimaliste : chaque écriture notifie les abonnés (useSyncExternalStore),
// pour que Profil et partie restent synchronisés en direct.

const listeners = new Set<() => void>();

function notifyPrefsChange(): void {
  for (const listener of listeners) listener();
}

export function subscribeVoicePrefs(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getPreferredVoiceURI(): string | null {
  return localStorage.getItem(VOICE_KEY);
}

export function setPreferredVoiceURI(uri: string): void {
  localStorage.setItem(VOICE_KEY, uri);
  notifyPrefsChange();
}

export function isVoiceEnabled(): boolean {
  return localStorage.getItem(VOICE_ON_KEY) === '1';
}

export function setVoiceEnabled(on: boolean): void {
  localStorage.setItem(VOICE_ON_KEY, on ? '1' : '0');
  notifyPrefsChange();
}

// Synchronisation entre onglets (l'événement storage ne vise que les autres onglets).
window.addEventListener('storage', (e) => {
  if (e.key === VOICE_KEY || e.key === VOICE_ON_KEY) notifyPrefsChange();
});

// ---------- Voix ----------

const QUALITY_HINTS = ['natural', 'online', 'neural', 'premium', 'enhanced', 'google'];

function voiceScore(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase();
  let score = 0;
  QUALITY_HINTS.forEach((hint, i) => {
    if (name.includes(hint)) score += 20 - i;
  });
  // Les voix distantes (cloud) sont généralement plus naturelles.
  if (!v.localService) score += 3;
  return score;
}

/** Voix anglaises disponibles, triées de la meilleure à la moins bonne. */
export function getCommentaryVoices(): SpeechSynthesisVoice[] {
  if (!('speechSynthesis' in window)) return [];
  return window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith('en'))
    .sort((a, b) => voiceScore(b) - voiceScore(a));
}

/** Nom court et lisible pour l'affichage dans le sélecteur. */
export function shortVoiceName(v: SpeechSynthesisVoice): string {
  return v.name
    .replace(/^(Microsoft|Google)\s+/i, '')
    .replace(/\s*-\s*English.*$/i, '')
    .replace(/\s*\(.*(United States|United Kingdom|Australia|India|Ireland).*\)\s*$/i, '')
    .trim();
}

/** Lit un texte à voix haute avec la voix demandée (ou la meilleure dispo). */
export function speak(text: string, voiceURI?: string | null): void {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel(); // un nouveau commentaire coupe le précédent

  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'en-US';
  utter.rate = 1.08;
  utter.pitch = 1.03;

  const voices = getCommentaryVoices();
  const chosen = voiceURI
    ? voices.find((v) => v.voiceURI === voiceURI) ?? voices[0]
    : voices[0];
  if (chosen) utter.voice = chosen;

  window.speechSynthesis.speak(utter);
}

export function stopSpeaking(): void {
  window.speechSynthesis?.cancel();
}
