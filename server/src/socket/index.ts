import { verifyToken } from '../auth/tokens';
import { RoomManager } from '../rooms/roomManager';
import type { AppServer, AppSocket } from './types';

/** Configure l'authentification et les handlers Socket.io. */
export function registerSocketHandlers(io: AppServer): void {
  const manager = new RoomManager(io);

  // --- Authentification au handshake ---
  io.use((socket: AppSocket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return next(new Error('Token manquant'));
    try {
      const payload = verifyToken(token);
      socket.data.userId = payload.userId;
      socket.data.pseudo = payload.pseudo;
      next();
    } catch {
      next(new Error('Token invalide'));
    }
  });

  io.on('connection', (socket: AppSocket) => {
    const user = { userId: socket.data.userId, pseudo: socket.data.pseudo };

    const fail = (message: string) => socket.emit('room:error', { message });

    socket.on('room:create', async (_payload, ack) => {
      try {
        const code = await manager.createRoom(user);
        await socket.join(code);
        socket.data.roomCode = code;
        await manager.joinRoom(code, user);
        ack({ ok: true, data: { code } });
      } catch (err) {
        ack({ ok: false, error: (err as Error).message });
      }
    });

    socket.on('room:join', async ({ code }) => {
      const upper = code.trim().toUpperCase();
      try {
        await manager.joinRoom(upper, user);
        await socket.join(upper);
        socket.data.roomCode = upper;
        // Le broadcast déclenché par joinRoom part avant que ce socket ne soit
        // membre de la room : on lui renvoie l'état directement, sinon le
        // nouvel arrivant ne voit rien tant que personne d'autre n'agit.
        const state = manager.getState(upper);
        if (state) socket.emit('room:state', state);
      } catch (err) {
        fail((err as Error).message);
      }
    });

    socket.on('room:leave', () => {
      const code = socket.data.roomCode;
      if (!code) return;
      manager.leaveRoom(code, user.userId);
      void socket.leave(code);
      socket.data.roomCode = undefined;
      socket.emit('room:left');
    });

    socket.on('room:ready', ({ ready }) => {
      if (socket.data.roomCode) manager.setReady(socket.data.roomCode, user.userId, ready);
    });

    socket.on('game:start', () => {
      if (!socket.data.roomCode) return;
      try {
        manager.startGame(socket.data.roomCode, user.userId);
      } catch (err) {
        fail((err as Error).message);
      }
    });

    socket.on('game:rematch', () => {
      if (socket.data.roomCode) manager.rematch(socket.data.roomCode, user.userId);
    });

    socket.on('game:input', ({ input }) => {
      if (socket.data.roomCode) manager.input(socket.data.roomCode, user.userId, input);
    });

    socket.on('chat:send', ({ content }) => {
      if (socket.data.roomCode) manager.chat(socket.data.roomCode, user, content);
    });

    socket.on('disconnect', () => {
      if (socket.data.roomCode) {
        manager.leaveRoom(socket.data.roomCode, user.userId);
      }
    });
  });
}
