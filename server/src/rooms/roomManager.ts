import { randomUUID } from 'crypto';
import type {
  ChatMessage,
  GameInput,
  GameResults,
  RoomState,
  RoomStatus,
} from '@shared/types';
import type { AppServer } from '../socket/types';
import * as usersRepo from '../users/users.repo';
import * as roomsRepo from './rooms.repo';
import * as chatRepo from '../chat/chat.repo';
import { GameEngine } from '../game/engine';
import { Commentator } from '../ai/commentator';

interface PlayerEntry {
  userId: number;
  pseudo: string;
  avatarUrl: string | null;
  ready: boolean;
  connected: boolean;
}

interface Room {
  code: string;
  dbId: number;
  hostId: number;
  maxPlayers: number;
  status: RoomStatus;
  players: Map<number, PlayerEntry>;
  engine: GameEngine | null;
  commentator: Commentator | null;
  finalSpeed: number;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export class RoomManager {
  private rooms = new Map<string, Room>();

  constructor(private io: AppServer) {}

  // ---------- Helpers ----------

  private generateCode(): string {
    let code: string;
    do {
      code = Array.from(
        { length: 6 },
        () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)],
      ).join('');
    } while (this.rooms.has(code));
    return code;
  }

  getRoom(code: string): Room | undefined {
    return this.rooms.get(code);
  }

  getState(code: string): RoomState | null {
    const room = this.rooms.get(code);
    return room ? this.toState(room) : null;
  }

  private toState(room: Room): RoomState {
    return {
      code: room.code,
      status: room.status,
      maxPlayers: room.maxPlayers,
      hostId: room.hostId,
      players: [...room.players.values()].map((p) => ({
        userId: p.userId,
        pseudo: p.pseudo,
        avatarUrl: p.avatarUrl,
        ready: p.ready,
        isHost: p.userId === room.hostId,
        connected: p.connected,
      })),
    };
  }

  private broadcastState(room: Room): void {
    this.io.to(room.code).emit('room:state', this.toState(room));
  }

  private async loadPlayer(userId: number, pseudo: string): Promise<PlayerEntry> {
    const user = await usersRepo.findById(userId);
    return {
      userId,
      pseudo,
      avatarUrl: user?.avatarUrl ?? null,
      ready: false,
      connected: true,
    };
  }

  // ---------- Lobby ----------

  async createRoom(host: { userId: number; pseudo: string }): Promise<string> {
    const code = this.generateCode();
    const dbId = await roomsRepo.insertRoom(code, host.userId);
    const player = await this.loadPlayer(host.userId, host.pseudo);
    const room: Room = {
      code,
      dbId,
      hostId: host.userId,
      maxPlayers: 4,
      status: 'en_attente',
      players: new Map([[host.userId, player]]),
      engine: null,
      commentator: null,
      finalSpeed: 0,
    };
    this.rooms.set(code, room);
    return code;
  }

  async joinRoom(
    code: string,
    user: { userId: number; pseudo: string },
  ): Promise<Room> {
    const room = this.rooms.get(code);
    if (!room) throw new Error('Room introuvable');
    if (room.status !== 'en_attente') throw new Error('La partie a déjà commencé');
    if (!room.players.has(user.userId) && room.players.size >= room.maxPlayers) {
      throw new Error('Room complète');
    }

    if (!room.players.has(user.userId)) {
      room.players.set(user.userId, await this.loadPlayer(user.userId, user.pseudo));
    } else {
      room.players.get(user.userId)!.connected = true;
    }
    this.broadcastState(room);
    return room;
  }

  leaveRoom(code: string, userId: number): void {
    const room = this.rooms.get(code);
    if (!room) return;

    if (room.status === 'en_cours' && room.engine) {
      room.engine.forfeit(userId);
      const p = room.players.get(userId);
      if (p) p.connected = false;
      return;
    }

    room.players.delete(userId);

    if (room.players.size === 0) {
      this.disposeRoom(room);
      return;
    }

    // Réassigne l'hôte si besoin.
    if (room.hostId === userId) {
      room.hostId = [...room.players.keys()][0];
    }
    this.broadcastState(room);
  }

  setReady(code: string, userId: number, ready: boolean): void {
    const room = this.rooms.get(code);
    if (!room) return;
    const p = room.players.get(userId);
    if (!p) return;
    p.ready = ready;
    this.broadcastState(room);
  }

  setConnected(code: string, userId: number, connected: boolean): void {
    const room = this.rooms.get(code);
    const p = room?.players.get(userId);
    if (room && p) {
      p.connected = connected;
      this.broadcastState(room);
    }
  }

  // ---------- Partie ----------

  startGame(code: string, requesterId: number): void {
    const room = this.rooms.get(code);
    if (!room) throw new Error('Room introuvable');
    if (requesterId !== room.hostId) throw new Error('Seul l\'hôte peut lancer');
    if (room.status !== 'en_attente') throw new Error('Partie déjà en cours');

    const players = [...room.players.values()];
    if (players.length < 1) throw new Error('Aucun joueur dans la room');
    if (!players.every((p) => p.ready)) throw new Error('Tous les joueurs doivent être prêts');

    this.beginGame(room);
  }

  /** Revanche : le joueur se remet prêt ; la partie redémarre quand tous le sont. */
  rematch(code: string, userId: number): void {
    const room = this.rooms.get(code);
    if (!room || room.status !== 'en_attente') return;
    const p = room.players.get(userId);
    if (!p) return;
    p.ready = true;
    this.broadcastState(room);

    const players = [...room.players.values()];
    if (players.length >= 1 && players.every((pl) => pl.ready)) {
      this.beginGame(room);
    }
  }

  private beginGame(room: Room): void {
    room.status = 'en_cours';
    void roomsRepo.setRoomStatus(room.dbId, 'en_cours');

    room.commentator = new Commentator(
      (c) => this.io.to(room.code).emit('commentary', c),
      (id, audio) => this.io.to(room.code).emit('commentary:audio', { id, audio }),
    );
    room.engine = new GameEngine(
      [...room.players.values()].map((p) => ({ userId: p.userId, pseudo: p.pseudo })),
      {
        onState: (snap) => {
          room.finalSpeed = snap.speed;
          this.io.to(room.code).emit('game:state', snap);
        },
        onEliminated: (userId) =>
          this.io.to(room.code).emit('game:eliminated', { userId }),
        onEvent: (event) => room.commentator?.handle(event),
        onOver: (results) => void this.finishGame(room, results),
      },
    );

    // Compte à rebours puis démarrage.
    let count = 3;
    this.io.to(room.code).emit('game:countdown', { seconds: count });
    const interval = setInterval(() => {
      count -= 1;
      if (count > 0) {
        this.io.to(room.code).emit('game:countdown', { seconds: count });
      } else {
        clearInterval(interval);
        this.io.to(room.code).emit('game:started');
        room.engine?.start();
      }
    }, 1000);
  }

  input(code: string, userId: number, input: GameInput): void {
    this.rooms.get(code)?.engine?.handleInput(userId, input);
  }

  private async finishGame(
    room: Room,
    results: GameResults['results'],
  ): Promise<void> {
    room.commentator?.stop();
    let partieId: number | null = null;
    try {
      partieId = await roomsRepo.saveGame({
        roomId: room.dbId,
        finalSpeed: room.finalSpeed,
        results,
      });
    } catch (err) {
      console.error('Échec de sauvegarde de la partie :', err);
    }

    this.io.to(room.code).emit('game:over', { partieId, results });

    // Réinitialise la room pour permettre de rejouer.
    room.status = 'en_attente';
    room.engine = null;
    room.commentator = null;
    for (const p of room.players.values()) p.ready = false;
    // Retire les joueurs déconnectés pendant la partie.
    for (const [uid, p] of room.players) {
      if (!p.connected) room.players.delete(uid);
    }
    if (room.players.size === 0) {
      this.disposeRoom(room);
      return;
    }
    if (!room.players.has(room.hostId)) {
      room.hostId = [...room.players.keys()][0];
    }
    this.broadcastState(room);
  }

  // ---------- Chat ----------

  chat(code: string, user: { userId: number; pseudo: string }, content: string): void {
    const room = this.rooms.get(code);
    if (!room) return;
    const trimmed = content.trim().slice(0, 500);
    if (!trimmed) return;

    const message: ChatMessage = {
      id: randomUUID(),
      userId: user.userId,
      pseudo: user.pseudo,
      content: trimmed,
      sentAt: Date.now(),
    };
    this.io.to(room.code).emit('chat:message', message);
    void chatRepo
      .saveMessage({ content: trimmed, userId: user.userId, roomId: room.dbId })
      .catch((err) => console.error('Échec sauvegarde message :', err));
  }

  // ---------- Nettoyage ----------

  private disposeRoom(room: Room): void {
    room.engine?.stop();
    room.commentator?.stop();
    this.rooms.delete(room.code);
    void roomsRepo.setRoomStatus(room.dbId, 'terminee').catch(() => undefined);
  }
}
