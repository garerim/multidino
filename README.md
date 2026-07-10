# MultiDino 🦖

Jeu web multijoueur temps réel inspiré du Dino de Chrome : jusqu'à 4 joueurs
s'affrontent sur la même piste d'obstacles, le dernier survivant gagne.
Commentateur IA en direct, chat de room, classement persisté.

> Conception détaillée dans [`docs/`](docs) · Support de présentation :
> [`MultiDino-presentation.pptx`](MultiDino-presentation.pptx)

---

## Sommaire

1. [Architecture](#architecture)
2. [Prérequis](#prérequis)
3. [Configuration (variables d'environnement)](#configuration--variables-denvironnement)
4. [Installation locale de A à Z](#installation-locale-de-a-à-z)
5. [Commentateur IA (optionnel)](#commentateur-ia-optionnel)
6. [Déploiement en production](#déploiement-en-production)
7. [Vérifier l'API](#vérifier-lapi)
8. [Scripts](#scripts)
9. [Dépannage](#dépannage)

---

## Architecture

```
            REST (JWT)  ┌──────────────────────┐   SQL    ┌─────────┐
┌─────────┐ ──────────► │       SERVEUR        │ ───────► │ MySQL 8 │
│ CLIENT  │             │ Node + Express       │          │ (Docker)│
│ React + │ ◄─────────► │ + Socket.IO          │          └─────────┘
│ Vite    │  WebSocket  │ moteur de jeu 30 t/s │   HTTP   ┌───────────┐
└─────────┘   (30 Hz)   └──────────────────────┘ ───────► │ LM Studio │
                                                (optionnel)└───────────┘
```

| Couche | Techno |
|---|---|
| Frontend | React 18 + Vite + TypeScript, Canvas, socket.io-client, React Router |
| Backend | Node.js + Express + Socket.IO + TypeScript, JWT (`jsonwebtoken`), bcryptjs, Zod |
| Base de données | MySQL 8 (conteneur Docker, schéma auto-importé) |
| IA (optionnel) | LM Studio en local (API compatible OpenAI) — modèle `google/gemma-4-e2b` + phrases de secours si indisponible |

```
multidino/
├── shared/            Types TypeScript partagés client ⇄ serveur (protocole)
├── server/            API REST + Socket.IO + moteur de jeu autoritaire
│   ├── db/schema.sql  Schéma MySQL (importé au 1er démarrage du conteneur)
│   └── .env.example   Modèle de configuration backend
├── client/            Application React (Vite)
│   └── .env.example   Modèle de configuration frontend
├── docs/              Documentation de conception et d'activités
└── docker-compose.yml MySQL 8 + import automatique du schéma
```

**Aucun service payant, aucune clé d'API tierce, aucun BaaS** : tout tourne en
local ou sur votre propre serveur. Le seul service externe est LM Studio
(gratuit, local) et il est **facultatif** — sans lui, le commentateur bascule
sur des phrases pré-écrites.

## Prérequis

| Outil | Version | Rôle |
|---|---|---|
| [Node.js](https://nodejs.org) | 20 ou + | Backend et build frontend |
| [Docker](https://www.docker.com/products/docker-desktop/) | récent | Conteneur MySQL (sinon MySQL 8 natif) |
| [LM Studio](https://lmstudio.ai) | — | *Optionnel* : commentateur IA |

## Configuration — variables d'environnement

### `server/.env` (copier depuis `server/.env.example`)

| Variable | Défaut | Description | À changer en prod ? |
|---|---|---|---|
| `PORT` | `4000` | Port de l'API + WebSocket | selon l'hébergeur |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Origine autorisée (CORS + Socket.IO) | ⚠️ **Oui** — URL exacte du front |
| `DB_HOST` | `localhost` | Hôte MySQL | oui |
| `DB_PORT` | `3306` | Port MySQL | si besoin |
| `DB_USER` | `multidino` | Utilisateur MySQL | oui |
| `DB_PASSWORD` | `multidino` | Mot de passe MySQL | ⚠️ **Oui** |
| `DB_NAME` | `multidino` | Nom de la base | — |
| `JWT_SECRET` | *(valeur de dev)* | Clé de signature des tokens | ⚠️ **Oui, impérativement** (voir ci-dessous) |
| `JWT_EXPIRES_IN` | `7d` | Durée de vie des tokens | à votre goût |
| `AI_ENABLED` | `true` | Active le commentateur IA | `false` si pas de LM Studio |
| `LMSTUDIO_URL` | `http://localhost:1234` | URL du serveur local LM Studio | si distant |
| `LMSTUDIO_MODEL` | `google/gemma-4-e2b` | Identifiant du modèle chargé | — |
| `AI_TIMEOUT_MS` | `1500` | Au-delà → phrase de secours | — |

Générer un `JWT_SECRET` fort :

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### `client/.env` (copier depuis `client/.env.example`)

| Variable | Exemple | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:4000` | URL du backend. **Obligatoire, aucun défaut dans le code.** |

> ⚠️ Les variables `VITE_*` sont **figées au moment du build** : en production,
> définissez `VITE_API_URL` avec l'URL publique de l'API **avant** de lancer
> `npm run build`, pas après.

### Identifiants MySQL du `docker-compose.yml`

Le compose fournit : base `multidino`, user `multidino` / `multidino`,
root `root`, port `3306`. Ils correspondent aux défauts du backend — rien à
faire en local. Le schéma `server/db/schema.sql` est importé automatiquement
au **premier** démarrage du volume.

## Installation locale de A à Z

```bash
git clone <url-du-repo> && cd multidino

# 1. Base de données — attendre l'état "healthy" (~20 s au 1er lancement)
docker compose up -d
docker inspect --format '{{.State.Health.Status}}' multidino-mysql

# 2. Backend — http://localhost:4000
cd server
cp .env.example .env
npm install
npm run dev
#   Attendu : "✓ Connexion MySQL établie" puis "✓ Serveur MultiDino sur http://localhost:4000"

# 3. Frontend — http://localhost:5173 (nouveau terminal)
cd client
cp .env.example .env
npm install
npm run dev
```

Ouvrez http://localhost:5173, créez un compte, puis une room.

**Tester le multijoueur en local** : ouvrez une 2ᵉ fenêtre en **navigation
privée** (ou un autre navigateur — les deux comptes ne peuvent pas partager le
même localStorage), créez un second compte et rejoignez avec le code de room.

**Contrôles** : `Espace`/`↑` sauter · `↓` se baisser · boutons tactiles sur mobile.

## Commentateur IA (optionnel)

1. Installer [LM Studio](https://lmstudio.ai) et télécharger le modèle
   **`google/gemma-4-e2b`** (onglet *Discover*).
2. Démarrer le serveur local (onglet *Developer* → **Start Server**, ou en
   CLI : `lms server start`) — il écoute sur `http://localhost:1234` et expose
   une API compatible OpenAI (`/v1/chat/completions`).
3. Charger le modèle dans LM Studio (il doit apparaître dans
   `GET http://localhost:1234/v1/models`).

Rien d'autre à configurer : le backend appelle LM Studio sur `LMSTUDIO_URL`.
Si le modèle est trop lent (> `AI_TIMEOUT_MS`) ou LM Studio absent, des phrases
pré-écrites prennent le relais — **le jeu ne dépend jamais de l'IA**. Pour
désactiver complètement : `AI_ENABLED=false` dans `server/.env`.

## Déploiement en production

### 1. Base de données

MySQL 8 (managé ou Docker). Créer la base et l'utilisateur, puis importer le
schéma **une fois** :

```bash
mysql -h <hôte> -u <user> -p < server/db/schema.sql
```

### 2. Backend (serveur Node)

```bash
cd server
npm ci
# .env de production : DB_*, CLIENT_ORIGIN=https://votre-front, JWT_SECRET fort
npm run start           # ou via un process manager : pm2 start "npm run start"
```

Derrière un reverse proxy (Nginx, Caddy…), **activez le support WebSocket**
(en-têtes `Upgrade`/`Connection` transmis vers le port du backend), sinon
Socket.IO retombera en polling dégradé.

### 3. Frontend (fichiers statiques)

```bash
cd client
echo "VITE_API_URL=https://api.votre-domaine.fr" > .env.production
npm ci && npm run build
# → client/dist/ à servir tel quel (Nginx, Netlify, Vercel, S3…)
```

Application monopage : configurez le fallback des routes vers `index.html`
(ex. Nginx : `try_files $uri /index.html;`).

### Checklist sécurité avant mise en ligne

- [ ] `JWT_SECRET` fort et unique (jamais la valeur de dev)
- [ ] `DB_PASSWORD` fort, utilisateur MySQL limité à la base `multidino`
- [ ] `CLIENT_ORIGIN` = URL exacte du front (le CORS et Socket.IO s'y fient)
- [ ] HTTPS sur le front **et** l'API (le token transite dans les en-têtes)
- [ ] Les `.env` ne sont pas commités (déjà couverts par `.gitignore`)

## Vérifier l'API

```bash
curl http://localhost:4000/api/health
# → {"status":"ok"}

curl http://localhost:4000/api/auth/me
# → 401 {"error":"Token manquant"}   (route protégée sans token : normal)

curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@test.fr","password":"secret123","pseudo":"Demo"}'
# → 201 {"token":"...","user":{...}}
```

Détails de l'authentification : [docs/authentification.md](docs/authentification.md).

## Scripts

| Où | Commande | Effet |
|---|---|---|
| `server/` | `npm run dev` | API + Socket.IO en watch (tsx) |
| `server/` | `npm run start` | Lancement production |
| `server/` | `npm run typecheck` | Vérification TypeScript |
| `client/` | `npm run dev` | Serveur de dev Vite |
| `client/` | `npm run build` | Typecheck + build de production (`dist/`) |
| `client/` | `npm run preview` | Sert le build localement |
| racine | `docker compose up -d` | MySQL + import du schéma |
| racine | `docker compose down -v` | ⚠️ Réinitialise la base (supprime les données) |

## Dépannage

| Symptôme | Cause probable | Solution |
|---|---|---|
| `✗ Impossible de joindre MySQL` au démarrage du serveur | Conteneur pas prêt ou arrêté | `docker compose up -d`, attendre le statut `healthy` |
| Le front affiche « Erreur réseau » partout | `VITE_API_URL` absent ou faux dans `client/.env` | Corriger puis **redémarrer** `npm run dev` (variables lues au démarrage) |
| Erreurs CORS dans la console navigateur | `CLIENT_ORIGIN` ≠ URL réelle du front | Aligner `CLIENT_ORIGIN` dans `server/.env` |
| Retour à `/login` inattendu | Token expiré (`JWT_EXPIRES_IN`) | Comportement normal : se reconnecter |
| Pas de commentaires IA | LM Studio absent/lent, ou modèle non chargé | Normal : phrases de secours ; voir [Commentateur IA](#commentateur-ia-optionnel) |
| Le schéma SQL ne s'importe pas | Le volume MySQL existe déjà | `docker compose down -v && docker compose up -d` |
| Port 3306 déjà utilisé | MySQL natif déjà installé | Changer le mapping dans `docker-compose.yml` + `DB_PORT` |

## Documentation

| Document | Contenu |
|---|---|
| [docs/01 → 07](docs) | Conception : principe, stack, fonctionnalités, MCD/MLD/MPD, arborescence, feature IA |
| [docs/authentification.md](docs/authentification.md) | Auth JWT : routes, middleware, stockage du token, expiration |
| [docs/gestion-etats.md](docs/gestion-etats.md) | Gestion d'états par flux (loading/success/error) |
| [docs/ameliorations-et-demo.md](docs/ameliorations-et-demo.md) | Backlog, améliorations, préparation de démo |
| [docs/audit-optimisations.md](docs/audit-optimisations.md) | Audit technique + optimisations mesurées |
| [docs/sprint-finalisation.md](docs/sprint-finalisation.md) | Sprint final, MoSCoW, protocole de test, playtest |
