# MultiDino 🦖

Jeu web multijoueur temps réel inspiré du Dino de Chrome. Jusqu'à 4 joueurs
s'affrontent en ligne, le dernier survivant gagne. Voir [`docs/`](docs) pour la
conception complète.

## Stack

| Couche | Techno |
|---|---|
| Frontend | React + Vite + TypeScript, Canvas, Socket.io-client, React Router |
| Backend | Node.js + Express + Socket.io + TypeScript, JWT, bcryptjs |
| Base de données | MySQL 8 |
| IA | Commentateur en direct via Ollama (modèle léger + fallback) |

## Structure

```
multidino/
├── shared/        Types TypeScript partagés client ⇄ serveur (protocole)
├── server/        API REST + serveur Socket.io + moteur de jeu
│   └── db/schema.sql   Schéma MySQL (à monter dans le conteneur)
├── client/        Application React (Vite)
└── docs/          Documentation de conception
```

## Prérequis

- Node.js 20+
- MySQL 8 (via Docker recommandé)
- (Optionnel) [Ollama](https://ollama.com) pour le commentateur IA

## Base de données

Identifiants attendus par le backend (configurables dans `server/.env`) :

| Variable | Valeur |
|---|---|
| Database | `multidino` |
| User | `multidino` |
| Password | `multidino` |
| Root password | `root` |
| Port | `3306` |

Dans ton `docker-compose.yml`, monte le schéma pour qu'il s'importe au premier
démarrage :

```yaml
volumes:
  - ./server/db/schema.sql:/docker-entrypoint-initdb.d/schema.sql:ro
```

(Le script est idempotent : `CREATE DATABASE/TABLE IF NOT EXISTS`.)

## Lancement

```bash
# 1. Base de données
docker compose up -d        # ou ton conteneur MySQL

# 2. Backend  (http://localhost:4000)
cd server
cp .env.example .env        # ajuste si besoin
npm install
npm run dev

# 3. Frontend (http://localhost:5173)
cd client
npm install
npm run dev
```

Ouvre http://localhost:5173, crée un compte, puis une room. Pour tester le
multijoueur en local, ouvre une 2ᵉ fenêtre en navigation privée (ou un autre
navigateur) et rejoins avec le code.

## Commentateur IA

Le backend appelle Ollama (`OLLAMA_URL`, `OLLAMA_MODEL` dans `.env`).

```bash
ollama pull llama3.2:1b
```

Si Ollama est indisponible ou trop lent (timeout `AI_TIMEOUT_MS`), des phrases
pré-écrites prennent le relais : la fonctionnalité ne casse jamais. Pour la
désactiver : `AI_ENABLED=false`.

## Contrôles

- **Espace / ↑** : sauter
- **↓** : se baisser
- Boutons tactiles disponibles sur mobile.

## Scripts utiles

| Commande | Effet |
|---|---|
| `npm run dev` (server) | API + Socket.io en watch |
| `npm run dev` (client) | Vite dev server |
| `npm run typecheck` | Vérification TypeScript (client & server) |
| `npm run build` (client) | Build de production |
