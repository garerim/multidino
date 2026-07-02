import { createServer } from 'http';
import { Server } from 'socket.io';
import { config } from './config';
import { createApp } from './app';
import { assertDbConnection } from './db';
import { registerSocketHandlers } from './socket';
import { initTts } from './ai/tts';
import type { AppServer } from './socket/types';

async function main() {
  try {
    await assertDbConnection();
    console.log('✓ Connexion MySQL établie');
  } catch (err) {
    console.error('✗ Impossible de joindre MySQL :', (err as Error).message);
    console.error('  Vérifie que le conteneur Docker MySQL est démarré.');
    process.exit(1);
  }

  // Précharge le modèle TTS en arrière-plan (n'empêche pas le démarrage).
  initTts();

  const app = createApp();
  const httpServer = createServer(app);

  const io: AppServer = new Server(httpServer, {
    cors: { origin: config.clientOrigin },
  });
  registerSocketHandlers(io);

  httpServer.listen(config.port, () => {
    console.log(`✓ Serveur MultiDino sur http://localhost:${config.port}`);
  });
}

main();
