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
import { drawTrack, PLAYER_COLORS } from '../game/render';
import { Chat } from '../components/Chat';

interface Slot {
  userId: number;
  pseudo: string;
}

export function Game() {
  const { code = '' } = useParams();
  const socket = useSocket();
  const { user } = useAuth();
  const navigate = useNavigate();

  const snapshotRef = useRef<GameSnapshot | null>(null);
  const snapTimeRef = useRef(0);
  const canvasMap = useRef(new Map<number, HTMLCanvasElement>());

  const [order, setOrder] = useState<Slot[]>([]);
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [commentary, setCommentary] = useState<Commentary | null>(null);
  const [results, setResults] = useState<GameResults | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);

  // --- Réception de l'état temps réel ---
  useEffect(() => {
    const onState = (snap: GameSnapshot) => {
      snapshotRef.current = snap;
      snapTimeRef.current = performance.now();
      setSnapshot(snap);
      setOrder((prev) =>
        prev.length ? prev : snap.players.map((p) => ({ userId: p.userId, pseudo: p.pseudo })),
      );
    };
    const onCommentary = (c: Commentary) => setCommentary(c);
    const onOver = (r: GameResults) => setResults(r);
    const onCountdown = (p: { seconds: number }) => {
      setCountdown(p.seconds);
      setResults(null);
    };
    const onStarted = () => {
      // Revanche : on repart de zéro.
      setCountdown(null);
      setResults(null);
      setOrder([]);
      snapshotRef.current = null;
      setSnapshot(null);
    };

    socket.on('game:state', onState);
    socket.on('commentary', onCommentary);
    socket.on('game:over', onOver);
    socket.on('game:countdown', onCountdown);
    socket.on('game:started', onStarted);
    return () => {
      socket.off('game:state', onState);
      socket.off('commentary', onCommentary);
      socket.off('game:over', onOver);
      socket.off('game:countdown', onCountdown);
      socket.off('game:started', onStarted);
    };
  }, [socket]);

  // --- Contrôles clavier ---
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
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

  // --- Boucle de rendu (extrapolation des obstacles pour la fluidité) ---
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const snap = snapshotRef.current;
      if (snap) {
        const extra = (snap.speed * (performance.now() - snapTimeRef.current)) / 1000;
        order.forEach((slot, i) => {
          const player = snap.players.find((p) => p.userId === slot.userId);
          const cv = canvasMap.current.get(slot.userId);
          if (player && cv) {
            const ctx = cv.getContext('2d');
            if (ctx) {
              drawTrack(ctx, {
                snapshot: snap,
                player,
                color: PLAYER_COLORS[i % PLAYER_COLORS.length],
                extrapolation: extra,
              });
            }
          }
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [order]);

  const setCanvas = useCallback(
    (userId: number) => (el: HTMLCanvasElement | null) => {
      if (el) canvasMap.current.set(userId, el);
      else canvasMap.current.delete(userId);
    },
    [],
  );

  const livePlayers = snapshot?.players ?? [];

  return (
    <div className="game-layout">
      {countdown !== null && <div className="countdown">{countdown || 'GO !'}</div>}
      <div className="game-main">
        <div className="commentary-bar">
          <span className="mic">🎙️</span>
          <span>{commentary?.text ?? 'Le commentateur chauffe sa voix…'}</span>
        </div>

        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="muted">
            Vitesse : palier {snapshot?.speedLevel ?? 1} / 10
          </span>
          <span className="muted">Espace / ↑ : sauter — ↓ : se baisser</span>
        </div>

        <div className="game-wrap">
        {order.map((slot, i) => {
          const live = livePlayers.find((p) => p.userId === slot.userId);
          const isMe = slot.userId === user?.id;
          return (
            <div
              key={slot.userId}
              className={`track-card${live && !live.alive ? ' dead' : ''}`}
              style={isMe ? { outline: `2px solid ${PLAYER_COLORS[i % 4]}` } : undefined}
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
            onPointerDown={() => socket.emit('game:input', { input: 'duck' })}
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
