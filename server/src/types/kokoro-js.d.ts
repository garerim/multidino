// kokoro-js expose ses types via "exports" (node16+), non résolus avec
// moduleResolution "node". On déclare le module et on type l'API utilisée
// dans src/ai/tts.ts (interface KokoroModel).
declare module 'kokoro-js' {
  export const KokoroTTS: {
    from_pretrained(
      modelId: string,
      options?: { dtype?: string; device?: string },
    ): Promise<unknown>;
  };
}
