import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { RoomState } from '@shared/types';
import { useSocket } from '../hooks/useSocket';
import { useAuth } from '../context/AuthContext';
import { Chat } from '../components/Chat';

export function Room() {
  const { code = '' } = useParams();
  const socket = useSocket();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [room, setRoom] = useState<RoomState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);

  useEffect(() => {
    socket.emit('room:join', { code });

    const onState = (state: RoomState) => {
      setRoom(state);
      setError(null);
    };
    const onError = (p: { message: string }) => setError(p.message);
    const onCountdown = (p: { seconds: number }) => setCountdown(p.seconds);
    const onStarted = () => navigate(`/game/${code}`);

    socket.on('room:state', onState);
    socket.on('room:error', onError);
    socket.on('game:countdown', onCountdown);
    socket.on('game:started', onStarted);

    return () => {
      socket.off('room:state', onState);
      socket.off('room:error', onError);
      socket.off('game:countdown', onCountdown);
      socket.off('game:started', onStarted);
    };
  }, [socket, code, navigate]);

  function leave() {
    socket.emit('room:leave');
    navigate('/lobby');
  }

  const me = room?.players.find((p) => p.userId === user?.id);
  const isHost = room?.hostId === user?.id;
  const isSolo = (room?.players.length ?? 0) === 1;
  const canStart =
    isHost &&
    room !== null &&
    room.players.length >= 1 &&
    room.players.every((p) => p.ready);

  return (
    <div className="container">
      {countdown !== null && <div className="countdown">{countdown || 'GO !'}</div>}

      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Salon d'attente</h1>
        <button className="secondary" onClick={leave}>
          Quitter
        </button>
      </div>

      <div className="center" style={{ margin: '12px 0 24px' }}>
        <span className="muted">Code de la room : </span>
        <span className="code-chip">{code}</span>
      </div>

      {error && <div className="error" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="game-wrap" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="card">
          <h2>
            Joueurs ({room?.players.length ?? 0}/{room?.maxPlayers ?? 4})
          </h2>
          <div className="player-list">
            {room?.players.map((p) => (
              <div className="player-row" key={p.userId}>
                <div className="avatar">{p.pseudo[0]?.toUpperCase()}</div>
                <span style={{ fontWeight: 600 }}>{p.pseudo}</span>
                {p.isHost && <span className="badge host">Hôte</span>}
                <div className="spacer" />
                <span className={`badge ${p.ready ? 'ready' : 'wait'}`}>
                  {p.ready ? 'Prêt' : 'En attente'}
                </span>
              </div>
            ))}
          </div>

          <div className="stack" style={{ marginTop: 20 }}>
            <button
              className={me?.ready ? 'secondary' : ''}
              onClick={() => socket.emit('room:ready', { ready: !me?.ready })}
            >
              {me?.ready ? 'Annuler « prêt »' : 'Je suis prêt'}
            </button>
            {isHost && (
              <button onClick={() => socket.emit('game:start')} disabled={!canStart}>
                {isSolo ? 'Lancer en solo (test)' : 'Lancer la partie'}
              </button>
            )}
            {isHost && !canStart && (
              <p className="muted center" style={{ fontSize: 13 }}>
                Mets-toi « prêt » pour lancer.
              </p>
            )}
            {isHost && isSolo && (
              <p className="muted center" style={{ fontSize: 13 }}>
                Mode solo : entraîne-toi seul (ne compte pas comme une victoire).
              </p>
            )}
          </div>
        </div>

        <Chat />
      </div>
    </div>
  );
}
