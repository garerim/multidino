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
| IA | Commentateur en direct (anglais) via LM Studio + voix locale Kokoro-82M |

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
- (Optionnel) [LM Studio](https://lmstudio.ai) pour le commentateur IA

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

Le backend appelle une **API compatible OpenAI** (`LLM_URL`, `LLM_MODEL` dans
`.env`) — LM Studio par défaut :

1. Dans LM Studio, télécharge le modèle (ex : `google/gemma-4-e2b`).
2. Onglet **Developer** → **Start Server** (port 1234 par défaut).
3. Vérifie que `LLM_MODEL` correspond à l'identifiant API affiché par LM Studio.

Si le LLM est indisponible ou trop lent (timeout `AI_TIMEOUT_MS`), des phrases
pré-écrites prennent le relais : la fonctionnalité ne casse jamais. Pour la
désactiver : `AI_ENABLED=false`. (Ollama fonctionne aussi :
`LLM_URL=http://localhost:11434/v1`.)

**Voix du commentateur** : le serveur génère l'audio **en local** avec le modèle
**Kokoro-82M** (`kokoro-js`, voix `af_heart` configurable via `TTS_VOICE`) et le
diffuse à tous les joueurs par WebSocket. ⚠️ Kokoro-js ne supporte que
l'anglais : **les commentaires sont générés en anglais**. Le modèle (~90 Mo) se
télécharge au premier démarrage du serveur ; la génération prend ~7-8 s par
phrase sur CPU (cadence des commentaires adaptée en conséquence). En cas
d'indisponibilité, le navigateur bascule sur sa Web Speech API locale.
Activation : case « Commentateur vocal » dans le **Profil**, ou bouton 🔇/🔊 en jeu.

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
