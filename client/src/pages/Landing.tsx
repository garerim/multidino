import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Landing() {
  const { user } = useAuth();
  return (
    <>
      <div className="hero">
        <span className="dino-float">🦖</span>
        <div>
          <span className="pill">⚡ Multijoueur temps réel</span>
        </div>
        <h1>
          Multi<span>Dino</span>
        </h1>
        <p>
          Le jeu du dino de Chrome, version multijoueur. Jusqu'à 4 joueurs, une
          seule règle : être le dernier dinosaure debout. Aucune installation,
          juste un code de room.
        </p>
        <div className="row" style={{ justifyContent: 'center' }}>
          {user ? (
            <Link to="/lobby">
              <button style={{ fontSize: 16, padding: '14px 28px' }}>
                🎮 Jouer maintenant
              </button>
            </Link>
          ) : (
            <>
              <Link to="/register">
                <button style={{ fontSize: 16, padding: '14px 28px' }}>
                  🎮 Créer un compte
                </button>
              </Link>
              <Link to="/login">
                <button className="secondary" style={{ fontSize: 16, padding: '14px 28px' }}>
                  Se connecter
                </button>
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="feature-grid">
        <div className="card hoverable feature-card">
          <span className="icon">⚡</span>
          <h3>Temps réel</h3>
          <p>
            Obstacles générés par le serveur, synchronisés à la milliseconde
            pour tous les joueurs. Aucune triche possible.
          </p>
        </div>
        <div className="card hoverable feature-card">
          <span className="icon">👥</span>
          <h3>Jusqu'à 4 joueurs</h3>
          <p>
            Crée une room, partage le code à tes amis et affrontez-vous sur
            4 pistes en écran splitté.
          </p>
        </div>
        <div className="card hoverable feature-card">
          <span className="icon">🎙️</span>
          <h3>Commentateur IA</h3>
          <p>
            Une IA commente la partie en direct comme un caster e-sport :
            éliminations, esquives, duels finaux.
          </p>
        </div>
      </div>
    </>
  );
}
