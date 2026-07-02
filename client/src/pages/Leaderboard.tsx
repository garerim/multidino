import { useEffect, useState } from 'react';
import type { LeaderboardEntry } from '@shared/types';
import { api } from '../lib/api';

const MEDALS = ['🥇', '🥈', '🥉'];

export function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .leaderboard()
      .then(setEntries)
      .catch((e) => setError((e as Error).message));
  }, []);

  return (
    <div className="container" style={{ maxWidth: 720 }}>
      <div className="center" style={{ marginBottom: 24 }}>
        <h1>🏆 Classement global</h1>
        <p className="muted">Les meilleurs dinosaures, classés par victoires.</p>
      </div>

      <div className="card">
        {error && <div className="error">{error}</div>}
        {!entries && !error && <div className="loading">Chargement…</div>}
        {entries && entries.length === 0 && (
          <p className="muted center" style={{ padding: 24 }}>
            Aucune victoire enregistrée pour l'instant.
            <br />
            Sois le premier à inscrire ton nom ici ! 🦖
          </p>
        )}
        {entries && entries.length > 0 && (
          <table>
            <thead>
              <tr>
                <th style={{ width: 60 }}>Rang</th>
                <th>Joueur</th>
                <th style={{ textAlign: 'right' }}>Victoires</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e, i) => (
                <tr key={e.userId} className={i < 3 ? `top-${i + 1}` : ''}>
                  <td>
                    <span className="rank-chip">{MEDALS[i] ?? i + 1}</span>
                  </td>
                  <td>
                    <div className="row" style={{ alignItems: 'center' }}>
                      <div className="avatar">{e.pseudo[0]?.toUpperCase()}</div>
                      <span style={{ fontWeight: 700 }}>{e.pseudo}</span>
                    </div>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <span className="victory-count">{e.victoires}</span>
                    <span className="muted" style={{ fontSize: 12 }}> 🏆</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
