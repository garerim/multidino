import type { Server, Socket } from 'socket.io';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from '@shared/types';

/** Données attachées à chaque socket authentifié. */
export interface SocketData {
  userId: number;
  pseudo: string;
  /** Code de la room courante, si le socket en a rejoint une. */
  roomCode?: string;
}

// Pas d'events inter-serveurs (mono-instance).
export type InterServerEvents = Record<string, never>;

export type AppServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

export type AppSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;
