import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../db';
import type { PublicUser } from '@shared/types';

interface UserRow extends RowDataPacket {
  id: number;
  email: string;
  mot_de_passe: string;
  pseudo: string;
  avatar_url: string | null;
}

function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    email: row.email,
    pseudo: row.pseudo,
    avatarUrl: row.avatar_url,
  };
}

export async function findById(id: number): Promise<PublicUser | null> {
  const [rows] = await pool.query<UserRow[]>(
    'SELECT id, email, mot_de_passe, pseudo, avatar_url FROM utilisateur WHERE id = ?',
    [id],
  );
  return rows[0] ? toPublicUser(rows[0]) : null;
}

export async function findByEmailWithHash(
  email: string,
): Promise<{ user: PublicUser; hash: string } | null> {
  const [rows] = await pool.query<UserRow[]>(
    'SELECT id, email, mot_de_passe, pseudo, avatar_url FROM utilisateur WHERE email = ?',
    [email],
  );
  const row = rows[0];
  if (!row) return null;
  return { user: toPublicUser(row), hash: row.mot_de_passe };
}

export async function emailExists(email: string): Promise<boolean> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT 1 FROM utilisateur WHERE email = ? LIMIT 1',
    [email],
  );
  return rows.length > 0;
}

export async function pseudoExists(pseudo: string): Promise<boolean> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT 1 FROM utilisateur WHERE pseudo = ? LIMIT 1',
    [pseudo],
  );
  return rows.length > 0;
}

export async function createUser(input: {
  email: string;
  passwordHash: string;
  pseudo: string;
}): Promise<PublicUser> {
  const [result] = await pool.query<ResultSetHeader>(
    'INSERT INTO utilisateur (email, mot_de_passe, pseudo) VALUES (?, ?, ?)',
    [input.email, input.passwordHash, input.pseudo],
  );
  return {
    id: result.insertId,
    email: input.email,
    pseudo: input.pseudo,
    avatarUrl: null,
  };
}

export async function updateProfile(
  id: number,
  input: { pseudo: string; avatarUrl: string | null },
): Promise<PublicUser | null> {
  await pool.query(
    'UPDATE utilisateur SET pseudo = ?, avatar_url = ? WHERE id = ?',
    [input.pseudo, input.avatarUrl, id],
  );
  return findById(id);
}
