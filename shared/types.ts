// ============================================================
// MultiDino — Types partagés client / serveur
// Contrat unique pour le REST et le protocole Socket.io.
// ============================================================

// ---------- Domaine ----------

/** Utilisateur tel qu'exposé au client (jamais le mot de passe). */
export interface PublicUser {
  id: number;
  pseudo: string;
  email: string;
  avatarUrl: string | null;
}

export type RoomStatus = 'en_attente' | 'en_cours' | 'terminee';

/** Un joueur dans une room (état lobby). */
export interface RoomPlayer {
  userId: number;
  pseudo: string;
  avatarUrl: string | null;
  ready: boolean;
  isHost: boolean;
  connected: boolean;
}

/** État complet d'une room diffusé au lobby. */
export interface RoomState {
  code: string;
  status: RoomStatus;
  maxPlayers: number;
  hostId: number;
  players: RoomPlayer[];
}

// ---------- REST : Auth ----------

export interface RegisterBody {
  email: string;
  password: string;
  pseudo: string;
}

export interface LoginBody {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
}

// ---------- REST : Stats / Leaderboard ----------

export interface LeaderboardEntry {
  userId: number;
  pseudo: string;
  avatarUrl: string | null;
  victoires: number;
}

export interface PlayerStats {
  pseudo: string;
  partiesJouees: number;
  victoires: number;
  winrate: number; // pourcentage 0-100
  meilleurTempsSurvieMs: number;
}

// ---------- Jeu : modèle temps réel ----------

export type ObstacleType = 'cactus' | 'oiseau';

/** Obstacle partagé (même flux pour tous les joueurs). */
export interface Obstacle {
  id: number;
  /** Position horizontale dans le monde (px), décroît avec le défilement. */
  x: number;
  type: ObstacleType;
  width: number;
  height: number;
  /** Hauteur du bas de l'obstacle par rapport au sol (0 = au sol). */
  y: number;
}

export type PlayerMotion = 'course' | 'saut' | 'baisse';

/** État d'un joueur pendant la partie. */
export interface PlayerGameState {
  userId: number;
  pseudo: string;
  /** Hauteur du dino au-dessus du sol (px). */
  y: number;
  motion: PlayerMotion;
  alive: boolean;
  /** Temps de survie courant (ms). Figé à l'élimination. */
  survivalMs: number;
}

/** Instantané d'état diffusé à chaque tick. */
export interface GameSnapshot {
  tick: number;
  /** Vitesse de défilement courante (px/s). */
  speed: number;
  /** Palier de difficulté courant (1..N). */
  speedLevel: number;
  obstacles: Obstacle[];
  players: PlayerGameState[];
}

export type GameInput = 'jump' | 'duck' | 'release';

/** Résultat d'un joueur en fin de partie. */
export interface PlayerResult {
  userId: number;
  pseudo: string;
  rank: number;
  survivalMs: number;
  isWinner: boolean;
}

export interface GameResults {
  partieId: number | null;
  results: PlayerResult[];
}

// ---------- Chat & Commentateur ----------

export interface ChatMessage {
  id: string;
  userId: number;
  pseudo: string;
  content: string;
  sentAt: number; // epoch ms
}

export interface Commentary {
  id: string;
  text: string;
  at: number; // epoch ms
  /** true si le serveur va envoyer l'audio TTS de ce commentaire. */
  hasAudio?: boolean;
}

// ---------- Constantes de dimensions du jeu (partagées rendu/physique) ----------

export const GAME = {
  /** Largeur logique d'une piste. */
  TRACK_WIDTH: 800,
  /** Hauteur logique d'une piste. */
  TRACK_HEIGHT: 200,
  /** Position X fixe du dino dans sa piste. */
  DINO_X: 80,
  DINO_WIDTH: 44,
  DINO_HEIGHT: 48,
  /** Hauteur du dino accroupi. */
  DINO_DUCK_HEIGHT: 26,
  GROUND_Y: 0,
} as const;

// ---------- Protocole Socket.io ----------

/** Données d'authentification passées au handshake Socket.io. */
export interface SocketAuth {
  token: string;
}

/** Événements émis par le serveur vers le client. */
export interface ServerToClientEvents {
  'room:state': (state: RoomState) => void;
  'room:error': (payload: { message: string }) => void;
  'room:left': () => void;

  'game:countdown': (payload: { seconds: number }) => void;
  'game:started': () => void;
  'game:state': (snapshot: GameSnapshot) => void;
  'game:eliminated': (payload: { userId: number }) => void;
  'game:over': (results: GameResults) => void;

  'chat:message': (message: ChatMessage) => void;
  'commentary': (commentary: Commentary) => void;
  /** Audio MP3 du commentaire (TTS serveur), envoyé après le texte. */
  'commentary:audio': (payload: { id: string; audio: ArrayBuffer }) => void;
}

/** Événements émis par le client vers le serveur. */
export interface ClientToServerEvents {
  'room:join': (payload: { code: string }) => void;
  'room:create': (payload: Record<string, never>, ack: (res: AckResult<{ code: string }>) => void) => void;
  'room:leave': () => void;
  'room:ready': (payload: { ready: boolean }) => void;
  'game:start': () => void;
  'game:rematch': () => void;
  'game:input': (payload: { input: GameInput }) => void;
  'chat:send': (payload: { content: string }) => void;
}

/** Résultat générique d'un ack Socket.io. */
export type AckResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };
