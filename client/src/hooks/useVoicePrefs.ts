import { useSyncExternalStore } from 'react';
import {
  getPreferredVoiceURI,
  isVoiceEnabled,
  setPreferredVoiceURI,
  setVoiceEnabled,
  subscribeVoicePrefs,
} from '../lib/tts';

/**
 * Préférences vocales du commentateur, synchronisées entre toutes les pages
 * (Profil ⇄ partie) et entre onglets. Source unique : localStorage + store.
 */
export function useVoicePrefs() {
  const enabled = useSyncExternalStore(subscribeVoicePrefs, isVoiceEnabled);
  const voiceURI = useSyncExternalStore(subscribeVoicePrefs, getPreferredVoiceURI);
  return {
    enabled,
    voiceURI,
    setEnabled: setVoiceEnabled,
    setVoiceURI: setPreferredVoiceURI,
  };
}
