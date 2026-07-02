import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '@shared/types';

export type AppClientSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const URL = import.meta.env.VITE_SOCKET_URL;

let socket: AppClientSocket | null = null;

/** Récupère (ou crée) la connexion Socket.io authentifiée. */
export function connectSocket(token: string): AppClientSocket {
  if (socket) {
    socket.auth = { token };
    if (!socket.connected) socket.connect();
    return socket;
  }
  socket = io(URL, {
    auth: { token },
    autoConnect: true,
    transports: ['websocket'],
  });
  return socket;
}

export function getSocket(): AppClientSocket | null {
  return socket;
}

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
}
