import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <nav className="app-nav">
      <NavLink to={user ? '/lobby' : '/'} className="brand">
        Multi<span>Dino</span>
      </NavLink>
      <div className="links">
        {user ? (
          <>
            <NavLink to="/lobby">Lobby</NavLink>
            <NavLink to="/leaderboard">Classement</NavLink>
            <NavLink to="/profile">{user.pseudo}</NavLink>
            <button
              className="secondary"
              onClick={() => {
                logout();
                navigate('/');
              }}
            >
              Déconnexion
            </button>
          </>
        ) : (
          <>
            <NavLink to="/leaderboard">Classement</NavLink>
            <NavLink to="/login">Connexion</NavLink>
            <NavLink to="/register">Inscription</NavLink>
          </>
        )}
      </div>
    </nav>
  );
}
