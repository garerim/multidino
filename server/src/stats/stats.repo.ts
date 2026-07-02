import { RowDataPacket } from 'mysql2';
import { pool } from '../db';
import type { LeaderboardEntry, PlayerStats } from '@shared/types';

interface LeaderboardRow extends RowDataPacket {
  userId: number;
  pseudo: string;
  avatar_url: string | null;
  victoires: number;
}

export async function getLeaderboard(limit = 10): Promise<LeaderboardEntry[]> {
  const [rows] = await pool.query<LeaderboardRow[]>(
    `SELECT u.id AS userId, u.pseudo, u.avatar_url, COUNT(p.partie_id) AS victoires
     FROM utilisateur u
     JOIN participation p ON u.id = p.utilisateur_id
     WHERE p.est_gagnant = 1
     GROUP BY u.id
     ORDER BY victoires DESC
     LIMIT ?`,
    [limit],
  );
  return rows.map((r) => ({
    userId: r.userId,
    pseudo: r.pseudo,
    avatarUrl: r.avatar_url,
    victoires: Number(r.victoires),
  }));
}

interface StatsRow extends RowDataPacket {
  pseudo: string;
  parties_jouees: number;
  victoires: number | null;
  meilleur_temps: number | null;
}

export async function getPlayerStats(userId: number): Promise<PlayerStats | null> {
  const [rows] = await pool.query<StatsRow[]>(
    `SELECT u.pseudo,
            COUNT(p.partie_id) AS parties_jouees,
            SUM(p.est_gagnant) AS victoires,
            MAX(p.temps_survie) AS meilleur_temps
     FROM utilisateur u
     LEFT JOIN participation p ON u.id = p.utilisateur_id
     WHERE u.id = ?
     GROUP BY u.id`,
    [userId],
  );
  const row = rows[0];
  if (!row) return null;

  const partiesJouees = Number(row.parties_jouees) || 0;
  const victoires = Number(row.victoires) || 0;
  const winrate =
    partiesJouees > 0 ? Math.round((victoires / partiesJouees) * 1000) / 10 : 0;

  return {
    pseudo: row.pseudo,
    partiesJouees,
    victoires,
    winrate,
    meilleurTempsSurvieMs: Number(row.meilleur_temps) || 0,
  };
}
