import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  GAME,
  type Commentary,
  type GameResults,
  type GameSnapshot,
} from '@shared/types';
import { useSocket } from '../hooks/useSocket';
import { useAuth } from '../context/AuthContext';
import { drawTrack, GROUND_Y, PLAYER_COLORS, TrackFX } from '../game/render';
import { Chat } from '../components/Chat';
import { getCommentaryVoices, shortVoiceName, speak, stopSpeaking } from '../lib/tts';
import { useVoicePrefs } from '../hooks/useVoicePrefs';

/** Retard de rendu (ms) : on affiche ~1,5 tick en arrière pour interpoler. */
const INTERP_DELAY_MS = 50;

interface Slot {
  userId: number;
  pseudo: string;
}

interface TimedSnap {
  snap: GameSnapshot;
  time: number;
}

export function Game() {
  const { code = '' } = useParams();
  const socket = useSocket();
  const { user } = useAuth();
  const navigate = useNavigate();

  const lastRef = useRef<TimedSnap | null>(null);
  const prevRef = useRef<TimedSnap | null>(null);
  const scrollRef = useRef(0);
  const frameRef = useRef(0);
  const canvasMap = useRef(new Map<number, HTMLCanvasElement>());
  const fxMap = useRef(new Map<number, TrackFX>());
  const orderRef = useRef<Slot[]>([]);

  const [order, setOrder] = useState<Slot[]>([]);
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [commentary, setCommentary] = useState<Commentary | null>(null);
  const [results, setResults] = useState<GameResults | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [shake, setShake] = useState(false);
  const { enabled: voiceOn, voiceURI, setEnabled: setVoiceOn, setVoiceURI } = useVoicePrefs();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const voiceOnRef = useRef(voiceOn);
  voiceOnRef.current = voiceOn;
  const voiceURIRef = useRef(voiceURI);
  voiceURIRef.current = voiceURI;

  // Lecture de l'audio TTS envoyé par le serveur (MP3).
  const latestCommentaryIdRef = useRef<string | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const speechFallbackTimerRef = useRef<number | null>(null);

  const stopAudio = useCallback(() => {
    audioElRef.current?.pause();
    audioElRef.current = null;
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (speechFallbackTimerRef.current !== null) {
      window.clearTimeout(speechFallbackTimerRef.current);
      speechFallbackTimerRef.current = null;
    }
  }, []);

  const playAudio = useCallback(
    (buffer: ArrayBuffer) => {
      stopAudio();
      stopSpeaking();
      const url = URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
      audioUrlRef.current = url;
      const el = new Audio(url);
      audioElRef.current = el;
      void el.play().catch(() => undefined);
    },
    [stopAudio],
  );

  // Charge la liste des voix de secours (arrive parfois en différé).
  useEffect(() => {
    const load = () => setVoices(getCommentaryVoices());
    load();
    window.speechSynthesis?.addEventListener('voiceschanged', load);
    return () => window.speechSynthesis?.removeEventListener('voiceschanged', load);
  }, []);

  const applyOrder = useCallback(
    (slots: Slot[]) => {
      orderRef.current = slots;
      setOrder(slots);
    },
    [],
  );

  // --- Réception de l'état temps réel ---
  useEffect(() => {
    const onState = (snap: GameSnapshot) => {
      prevRef.current = lastRef.current;
      lastRef.current = { snap, time: performance.now() };
      setSnapshot(snap);
      if (orderRef.current.length === 0) {
        // Ma piste en premier pour la lisibilité.
        const slots = snap.players.map((p) => ({ userId: p.userId, pseudo: p.pseudo }));
        slots.sort(
          (a, b) =>
            (a.userId === user?.id ? -1 : 0) - (b.userId === user?.id ? -1 : 0),
        );
        applyOrder(slots);
      }
    };

    const onCommentary = (c: Commentary) => {
      setCommentary(c);
      latestCommentaryIdRef.current = c.id;
      if (!voiceOnRef.current) return;
      if (c.hasAudio) {
        // L'audio serveur suit (~7-8 s de génération Kokoro) ; Web Speech en
        // secours seulement s'il n'arrive vraiment pas.
        if (speechFallbackTimerRef.current !== null) {
          window.clearTimeout(speechFallbackTimerRef.current);
        }
        speechFallbackTimerRef.current = window.setTimeout(() => {
          if (voiceOnRef.current && latestCommentaryIdRef.current === c.id) {
            speak(c.text, voiceURIRef.current);
          }
        }, 13000);
      } else {
        speak(c.text, voiceURIRef.current);
      }
    };
    const onCommentaryAudio = ({ id, audio }: { id: string; audio: ArrayBuffer }) => {
      if (id !== latestCommentaryIdRef.current) return; // commentaire dépassé
      if (speechFallbackTimerRef.current !== null) {
        window.clearTimeout(speechFallbackTimerRef.current);
        speechFallbackTimerRef.current = null;
      }
      if (voiceOnRef.current) playAudio(audio);
    };
    const onOver = (r: GameResults) => setResults(r);
    const onCountdown = (p: { seconds: number }) => {
      setCountdown(p.seconds);
      setResults(null);
    };
    const onStarted = () => {
      // (Re)départ : purge de l'état visuel puis flash « GO ! ».
      prevRef.current = null;
      lastRef.current = null;
      scrollRef.current = 0;
      fxMap.current.clear();
      applyOrder([]);
      setSnapshot(null);
      setResults(null);
      setCountdown(0);
      window.setTimeout(() => setCountdown((c) => (c === 0 ? null : c)), 700);
    };
    const onEliminated = ({ userId }: { userId: number }) => {
      const p = lastRef.current?.snap.players.find((pl) => pl.userId === userId);
      const idx = orderRef.current.findIndex((s) => s.userId === userId);
      let fx = fxMap.current.get(userId);
      if (!fx) {
        fx = new TrackFX();
        fxMap.current.set(userId, fx);
      }
      fx.explode(
        GAME.DINO_X + GAME.DINO_WIDTH / 2,
        GROUND_Y - (p?.y ?? 0) - GAME.DINO_HEIGHT / 2,
        PLAYER_COLORS[(idx >= 0 ? idx : 0) % PLAYER_COLORS.length],
      );
      if (userId === user?.id) {
        setShake(true);
        window.setTimeout(() => setShake(false), 500);
      }
    };

    socket.on('game:state', onState);
    socket.on('commentary', onCommentary);
    socket.on('commentary:audio', onCommentaryAudio);
    socket.on('game:over', onOver);
    socket.on('game:countdown', onCountdown);
    socket.on('game:started', onStarted);
    socket.on('game:eliminated', onEliminated);
    return () => {
      socket.off('game:state', onState);
      socket.off('commentary', onCommentary);
      socket.off('commentary:audio', onCommentaryAudio);
      socket.off('game:over', onOver);
      socket.off('game:countdown', onCountdown);
      socket.off('game:started', onStarted);
      socket.off('game:eliminated', onEliminated);
    };
  }, [socket, user, applyOrder, playAudio]);

  // Coupe la voix quand on quitte la page de jeu.
  useEffect(() => {
    return () => {
      stopSpeaking();
      stopAudio();
    };
  }, [stopAudio]);

  // --- Contrôles clavier (sans auto-répétition) ---
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Space' || e.key === 'ArrowUp') {
        e.preventDefault();
        socket.emit('game:input', { input: 'jump' });
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        socket.emit('game:input', { input: 'duck' });
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') socket.emit('game:input', { input: 'release' });
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [socket]);

  // --- Boucle de rendu : interpolation entre les 2 derniers snapshots ---
  useEffect(() => {
    let raf = 0;
    const loop = (now: number) => {
      const last = lastRef.current;
      if (last) {
        const dtFrame = frameRef.current
          ? Math.min(0.05, (now - frameRef.current) / 1000)
          : 0;
        scrollRef.current += last.snap.speed * dtFrame;

        const renderTime = now - INTERP_DELAY_MS;
        const prev = prevRef.current;
        // Décalage temporel entre l'instant rendu et le dernier snapshot.
        const dtBeyond = (renderTime - last.time) / 1000;

        orderRef.current.forEach((slot, i) => {
          const cv = canvasMap.current.get(slot.userId);
          const lp = last.snap.players.find((p) => p.userId === slot.userId);
          if (!cv || !lp) return;
          const ctx = cv.getContext('2d');
          if (!ctx) return;

          // Position verticale lissée entre les 2 snapshots.
          let y = lp.y;
          const pp = prev?.snap.players.find((p) => p.userId === slot.userId);
          if (prev && pp) {
            const span = last.time - prev.time;
            if (span > 0) {
              const t = Math.max(0, Math.min(1.3, (renderTime - prev.time) / span));
              y = pp.y + (lp.y - pp.y) * t;
            }
          }

          // Obstacles projetés au même instant de rendu (mouvement linéaire connu).
          const obstacles = last.snap.obstacles.map((o) => ({
            ...o,
            x: o.x - last.snap.speed * dtBeyond,
          }));

          let fx = fxMap.current.get(slot.userId);
          if (!fx) {
            fx = new TrackFX();
            fxMap.current.set(slot.userId, fx);
          }
          fx.step(dtFrame);

          drawTrack(
            ctx,
            {
              player: { y, motion: lp.motion, alive: lp.alive },
              obstacles,
              scroll: scrollRef.current,
              timeMs: now,
              trackIndex: i,
              speedLevel: last.snap.speedLevel,
            },
            PLAYER_COLORS[i % PLAYER_COLORS.length],
            fx,
          );
        });
      }
      frameRef.current = now;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const setCanvas = useCallback(
    (userId: number) => (el: HTMLCanvasElement | null) => {
      if (el) canvasMap.current.set(userId, el);
      else canvasMap.current.delete(userId);
    },
    [],
  );

  const livePlayers = snapshot?.players ?? [];
  const me = livePlayers.find((p) => p.userId === user?.id);
  const isSpectator = !!me && !me.alive && !results;
  const level = snapshot?.speedLevel ?? 1;

  return (
    <div className="game-layout">
      {countdown !== null && <div className="countdown">{countdown || 'GO !'}</div>}

      <div className={`game-main${shake ? ' shake' : ''}`}>
        <div className="commentary-bar">
          <span className="mic">🎙️</span>
          <span key={commentary?.id ?? 'idle'} className="commentary-text">
            {commentary?.text ?? 'Le commentateur chauffe sa voix…'}
          </span>
          <span className="spacer" />
          {voiceOn && voices.length > 0 && (
            <select
              className="voice-select"
              value={voiceURI ?? voices[0]?.voiceURI}
              onChange={(e) => {
                const uri = e.target.value;
                setVoiceURI(uri);
                speak('Mic check, one two! What an incredible dodge!', uri);
              }}
              title="Choisir la voix du commentateur"
            >
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {shortVoiceName(v)}
                </option>
              ))}
            </select>
          )}
          <button
            className="voice-toggle"
            title={voiceOn ? 'Couper la voix' : 'Activer la voix du commentateur'}
            onClick={() => {
              const next = !voiceOn;
              setVoiceOn(next);
              if (!next) {
                stopSpeaking();
                stopAudio();
              }
            }}
          >
            {voiceOn ? '🔊' : '🔇'}
          </button>
        </div>

        <div className="hud-row">
          <div className="speed-meter">
            <span className="muted" style={{ fontSize: 13 }}>Vitesse</span>
            <div className="speed-track">
              <div className="speed-fill" style={{ width: `${level * 10}%` }} />
            </div>
            <span key={level} className="level-flash">P{level}</span>
          </div>
          <span className="muted" style={{ fontSize: 13 }}>
            Espace / ↑ / clic : sauter — ↓ : se baisser
          </span>
        </div>

        {isSpectator && (
          <div className="spectator-banner">
            👻 Éliminé ! Tu es spectateur — profite du spectacle…
          </div>
        )}

        <div
          className="game-wrap"
          onPointerDown={() => socket.emit('game:input', { input: 'jump' })}
        >
          {order.map((slot, i) => {
            const live = livePlayers.find((p) => p.userId === slot.userId);
            const isMe = slot.userId === user?.id;
            return (
              <div
                key={slot.userId}
                className={`track-card${live && !live.alive ? ' dead' : ''}${isMe ? ' me' : ''}`}
              >
                <div className="track-head" style={{ color: PLAYER_COLORS[i % 4] }}>
                  <span>
                    {slot.pseudo}
                    {isMe && ' (toi)'}
                  </span>
                  <span className="muted">
                    {((live?.survivalMs ?? 0) / 1000).toFixed(1)} s
                  </span>
                </div>
                <canvas
                  ref={setCanvas(slot.userId)}
                  width={GAME.TRACK_WIDTH}
                  height={GAME.TRACK_HEIGHT}
                />
              </div>
            );
          })}
        </div>

        {/* Contrôles tactiles */}
        <div className="row" style={{ justifyContent: 'center', gap: 16 }}>
          <button onPointerDown={() => socket.emit('game:input', { input: 'jump' })}>
            ⬆ Sauter
          </button>
          <button
            className="secondary"
            onPointerDown={(e) => {
              e.stopPropagation();
              socket.emit('game:input', { input: 'duck' });
            }}
            onPointerUp={() => socket.emit('game:input', { input: 'release' })}
            onPointerLeave={() => socket.emit('game:input', { input: 'release' })}
          >
            ⬇ Se baisser
          </button>
        </div>
      </div>

      <aside className="game-chat-side">
        <Chat fill />
      </aside>

      {results && (
        <ResultsOverlay
          results={results}
          commentary={commentary}
          onReplay={() => socket.emit('game:rematch')}
          onBack={() => navigate(`/room/${code}`)}
        />
      )}
    </div>
  );
}

function ResultsOverlay({
  results,
  commentary,
  onReplay,
  onBack,
}: {
  results: GameResults;
  commentary: Commentary | null;
  onReplay: () => void;
  onBack: () => void;
}) {
  const [waiting, setWaiting] = useState(false);
  const medals = ['🥇', '🥈', '🥉'];
  return (
    <div className="countdown" style={{ fontSize: 'initial' }}>
      <div className="card" style={{ width: 480, maxWidth: '90vw' }}>
        <h1 className="center">Fin de partie</h1>
        <table style={{ marginBottom: 16 }}>
          <tbody>
            {results.results.map((r) => (
              <tr key={r.userId}>
                <td style={{ fontSize: 20 }}>{medals[r.rank - 1] ?? r.rank}</td>
                <td style={{ fontWeight: 700 }}>{r.pseudo}</td>
                <td className="muted">{(r.survivalMs / 1000).toFixed(1)} s</td>
              </tr>
            ))}
          </tbody>
        </table>
        {commentary && (
          <div className="commentary-bar" style={{ marginBottom: 16 }}>
            <span className="mic">🎙️</span>
            <span>{commentary.text}</span>
          </div>
        )}
        <div className="row">
          <button
            style={{ flex: 1 }}
            disabled={waiting}
            onClick={() => {
              setWaiting(true);
              onReplay();
            }}
          >
            {waiting ? 'En attente des joueurs…' : '🔁 Rejouer'}
          </button>
          <button className="secondary" style={{ flex: 1 }} onClick={onBack}>
            Retour au salon
          </button>
        </div>
      </div>
    </div>
  );
}
