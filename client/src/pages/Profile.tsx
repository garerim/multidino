import { useEffect, useState, type FormEvent } from 'react';
import type { PlayerStats } from '@shared/types';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { getCommentaryVoices, shortVoiceName, speak, stopSpeaking } from '../lib/tts';
import { useVoicePrefs } from '../hooks/useVoicePrefs';

function formatMs(ms: number): string {
  if (ms <= 0) return '—';
  return `${(ms / 1000).toFixed(1)} s`;
}

export function Profile() {
  const { user, setUser } = useAuth();
  const [stats, setStats] = useState<PlayerStats | null>(null);
  const [pseudo, setPseudo] = useState(user?.pseudo ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? '');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.myStats().then(setStats).catch(() => undefined);
  }, []);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const updated = await api.updateProfile({
        pseudo,
        avatarUrl: avatarUrl.trim() || null,
      });
      setUser(updated);
      setMessage('Profil mis à jour ✓');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container" style={{ maxWidth: 760 }}>
      <div className="profile-head">
        <div className="avatar">{user?.pseudo[0]?.toUpperCase()}</div>
        <div>
          <h1 style={{ marginBottom: 2 }}>{user?.pseudo}</h1>
          <p className="muted" style={{ fontSize: 14 }}>
            {user?.email}
          </p>
        </div>
      </div>

      <div className="stack" style={{ gap: 20 }}>
        <div className="card">
          <h2>📊 Statistiques</h2>
          {!stats ? (
            <p className="muted">Chargement…</p>
          ) : (
            <div className="stat-grid">
              <div className="stat-card">
                <span className="icon">🎮</span>
                <div className="value">{stats.partiesJouees}</div>
                <div className="label">Parties jouées</div>
              </div>
              <div className="stat-card">
                <span className="icon">🏆</span>
                <div className="value">{stats.victoires}</div>
                <div className="label">Victoires</div>
              </div>
              <div className="stat-card">
                <span className="icon">🎯</span>
                <div className="value">{stats.winrate}%</div>
                <div className="label">Winrate</div>
              </div>
              <div className="stat-card">
                <span className="icon">⏱️</span>
                <div className="value">{formatMs(stats.meilleurTempsSurvieMs)}</div>
                <div className="label">Meilleur temps</div>
              </div>
            </div>
          )}
        </div>

        <VoiceSettings />

        <div className="card">
          <h2>⚙️ Modifier mon profil</h2>
          <form onSubmit={onSave} className="stack" style={{ maxWidth: 420 }}>
            {error && <div className="error">{error}</div>}
            {message && <div style={{ color: 'var(--green)' }}>{message}</div>}
            <div className="field">
              <label>Pseudo</label>
              <input value={pseudo} onChange={(e) => setPseudo(e.target.value)} required />
            </div>
            <div className="field">
              <label>URL de l'avatar (optionnel)</label>
              <input
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://…"
              />
            </div>
            <button type="submit" disabled={busy}>
              {busy ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function VoiceSettings() {
  const { enabled, voiceURI, setEnabled, setVoiceURI } = useVoicePrefs();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  // Charge la liste des voix de secours (arrive parfois en différé).
  useEffect(() => {
    const load = () => setVoices(getCommentaryVoices());
    load();
    window.speechSynthesis?.addEventListener('voiceschanged', load);
    return () => {
      window.speechSynthesis?.removeEventListener('voiceschanged', load);
      stopSpeaking();
    };
  }, []);

  const selected = voiceURI ?? voices[0]?.voiceURI ?? '';

  return (
    <div className="card">
      <h2>🎙️ Commentateur vocal</h2>
      <div className="stack" style={{ maxWidth: 460 }}>
        <label className="voice-switch">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => {
              setEnabled(e.target.checked);
              if (!e.target.checked) stopSpeaking();
            }}
          />
          <span>Lire les commentaires à voix haute pendant la partie</span>
        </label>

        <div className="field" style={{ marginBottom: 0 }}>
          <label>Voix de secours (navigateur, anglaise)</label>
          <div className="row">
            <select
              className="voice-select-form"
              value={selected}
              disabled={!enabled || voices.length === 0}
              onChange={(e) => setVoiceURI(e.target.value)}
            >
              {voices.length === 0 && <option>Aucune voix française trouvée</option>}
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {shortVoiceName(v)}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="secondary"
              disabled={!enabled || voices.length === 0}
              onClick={() =>
                speak('And DinoKing grazes the cactus, what an incredible dodge!', selected)
              }
            >
              ▶ Écouter
            </button>
          </div>
        </div>

        <p className="muted" style={{ fontSize: 13 }}>
          Le commentateur parle <strong>anglais</strong> : la voix principale est
          générée en local par le serveur (modèle Kokoro). La voix de secours du
          navigateur n'est utilisée que si l'audio serveur n'arrive pas. Réglage
          enregistré sur ce navigateur.
        </p>
      </div>
    </div>
  );
}
