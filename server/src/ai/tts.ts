import { config } from '../config';

/**
 * Synthèse vocale des commentaires via Kokoro-82M (kokoro-js), 100 % local.
 * ⚠️ Le port JS de Kokoro ne supporte que l'anglais — les commentaires sont
 * donc générés en anglais. Génération ~7-8 s par phrase sur CPU : la cadence
 * du commentateur est ralentie en conséquence (voir commentator.ts).
 */

interface KokoroModel {
  generate(text: string, options: { voice: string }): Promise<{ toBlob(): Blob }>;
}

let modelPromise: Promise<KokoroModel | null> | null = null;

async function loadModel(): Promise<KokoroModel | null> {
  try {
    console.log('Chargement du modèle TTS Kokoro (téléchargé au premier lancement, ~90 Mo)…');
    const t0 = Date.now();
    const { KokoroTTS } = await import('kokoro-js');
    const tts = await KokoroTTS.from_pretrained(
      'onnx-community/Kokoro-82M-v1.0-ONNX',
      { dtype: 'q8' },
    );
    console.log(`✓ TTS Kokoro prêt (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    return tts as unknown as KokoroModel;
  } catch (err) {
    console.error('✗ TTS Kokoro indisponible :', (err as Error).message);
    return null;
  }
}

/** Précharge le modèle au démarrage du serveur (évite le délai à la 1re partie). */
export function initTts(): void {
  if (config.tts.enabled && !modelPromise) modelPromise = loadModel();
}

/** Génère un WAV pour le texte donné, ou null (désactivé / échec / timeout). */
export async function synthesize(text: string): Promise<Buffer | null> {
  if (!config.tts.enabled) return null;
  initTts();
  const model = await modelPromise;
  if (!model) return null;

  try {
    const generate = (async () => {
      const audio = await model.generate(text, { voice: config.tts.voice });
      return Buffer.from(await audio.toBlob().arrayBuffer());
    })();
    const timeout = new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), config.tts.timeoutMs),
    );
    const result = await Promise.race([generate, timeout]);
    return result && result.length > 0 ? result : null;
  } catch (err) {
    console.error('TTS échec :', (err as Error).message);
    return null;
  }
}
