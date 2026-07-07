import { ResultSetHeader } from 'mysql2';
import { pool } from '../db';
import type { PlayerResult } from '@shared/types';

/** Insère une room en base et renvoie son id. */
export async function insertRoom(code: string, hostId: number): Promise<number> {
  const [res] = await pool.query<ResultSetHeader>(
    'INSERT INTO room (code, statut, nb_joueurs_max, hote_id) VALUES (?, ?, ?, ?)',
    [code, 'en_attente', 4, hostId],
  );
  return res.insertId;
}

export async function setRoomStatus(
  roomId: number,
  status: 'en_attente' | 'en_cours' | 'terminee',
): Promise<void> {
  await pool.query('UPDATE room SET statut = ? WHERE id = ?', [status, roomId]);
}

/**
 * Persiste une partie terminée et les participations (pour stats/leaderboard).
 * Renvoie l'id de la partie créée.
 */
export async function saveGame(input: {
  roomId: number;
  finalSpeed: number;
  results: PlayerResult[];
}): Promise<number> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const winner = input.results.find((r) => r.isWinner);
    const [partieRes] = await conn.query<ResultSetHeader>(
      `INSERT INTO partie (date_fin, vitesse_finale, room_id, gagnant_id)
       VALUES (NOW(), ?, ?, ?)`,
      [input.finalSpeed.toFixed(2), input.roomId, winner?.userId ?? null],
    );
    const partieId = partieRes.insertId;

    // Insertion groupée : une seule requête quel que soit le nombre de joueurs.
    if (input.results.length > 0) {
      await conn.query(
        `INSERT INTO participation
           (utilisateur_id, partie_id, temps_survie, classement, est_gagnant)
         VALUES ?`,
        [
          input.results.map((r) => [
            r.userId,
            partieId,
            Math.round(r.survivalMs),
            r.rank,
            r.isWinner ? 1 : 0,
          ]),
        ],
      );
    }

    await conn.query('UPDATE room SET statut = ? WHERE id = ?', ['terminee', input.roomId]);
    await conn.commit();
    return partieId;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
