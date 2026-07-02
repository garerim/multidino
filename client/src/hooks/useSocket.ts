import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { connectSocket, type AppClientSocket } from '../lib/socket';

/** Renvoie la connexion Socket.io (les pages l'utilisant sont protégées). */
export function useSocket(): AppClientSocket {
  const { token } = useAuth();
  return useMemo(() => connectSocket(token ?? ''), [token]);
}
