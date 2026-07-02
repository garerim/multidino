import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../hooks/useSocket';
import { useAuth } from '../context/AuthContext';

export function Lobby() {
  const socket = useSocket();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function createRoom() {
    setError(null);
    setBusy(true);
    socket.emit('room:create', {}, (res) => {
      setBusy(false);
      if (res.ok) navigate(`/room/${res.data.code}`);
      else setError(res.error);
    });
  }

  function joinRoom(e: FormEvent) {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (clean.length < 4) {
      setError('Code invalide');
      return;
    }
    navigate(`/room/${clean}`);
  }

  return (
    <div className="container" style={{ maxWidth: 760 }}>
      <div className="center" style={{ marginBottom: 8 }}>
        <h1>
          Salut, <span style={{ color: 'var(--accent-2)' }}>{user?.pseudo}</span> 👋
        </h1>
        <p className="muted">Prêt à courir ? Crée une room ou rejoins tes amis.</p>
      </div>

      {error && (
        <div className="error" style={{ margin: '16px auto', maxWidth: 460 }}>
          {error}
        </div>
      )}

      <div className="option-grid">
        <div className="card hoverable option-card center">
          <span className="icon">🎮</span>
          <h2>Créer une room</h2>
          <p className="muted" style={{ fontSize: 14, marginBottom: 18 }}>
            Obtiens un code et invite jusqu'à 3 amis à te rejoindre.
          </p>
          <button onClick={createRoom} disabled={busy} style={{ width: '100%' }}>
            {busy ? 'Création…' : '⚡ Nouvelle partie'}
          </button>
        </div>

        <div className="card hoverable option-card center">
          <span className="icon">🔑</span>
          <h2>Rejoindre une room</h2>
          <p className="muted" style={{ fontSize: 14, marginBottom: 18 }}>
            Entre le code partagé par l'hôte de la partie.
          </p>
          <form onSubmit={joinRoom} className="stack">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="CODE"
              maxLength={8}
              style={{
                textTransform: 'uppercase',
                letterSpacing: 6,
                textAlign: 'center',
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
              }}
            />
            <button type="submit">Rejoindre</button>
          </form>
        </div>
      </div>
    </div>
  );
}
