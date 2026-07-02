import { pool } from '../db';

/** Persiste un message de chat (best-effort, ne bloque pas le temps réel). */
export async function saveMessage(input: {
  content: string;
  userId: number;
  roomId: number;
}): Promise<void> {
  await pool.query(
    'INSERT INTO message (contenu, utilisateur_id, room_id) VALUES (?, ?, ?)',
    [input.content, input.userId, input.roomId],
  );
}
