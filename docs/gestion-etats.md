# 09 — Gestion des états d'application

Ce document explique comment l'objectif « Gestion propre des états d'application »
est rempli dans MultiDino : les flux de données implémentés, les états gérés pour
chacun (loading / success / error / empty), et l'organisation du code qui les porte.

## Vue d'ensemble

MultiDino a deux natures de flux, qui demandent deux stratégies d'état différentes :

| Nature | Transport | Pattern d'état |
|---|---|---|
| Données « classiques » (auth, stats, classement) | HTTP (fetch) | `data / error / busy` en `useState`, rendu conditionnel |
| Données « jeu » (rooms, partie, chat) | WebSocket (Socket.IO) | État piloté par événements serveur + acks typés `ok / error` |

Dans tous les cas, la règle est la même : **l'UI ne reste jamais muette** — chaque
flux a un état de chargement visible, un état de succès (y compris le cas « vide »),
et une erreur affichée à l'utilisateur.

## Modularisation : service et API séparés

Côté client, aucun composant ne fait de `fetch` ni ne crée de socket directement.
Les couches sont séparées :

```
client/src/
├── lib/          Couche d'accès : api.ts (HTTP), socket.ts (WebSocket)
├── context/      État global : AuthContext (session utilisateur)
├── hooks/        Logique réutilisable : useSocket
├── components/   UI réutilisable : Chat, NavBar, ProtectedRoute
├── pages/        Écrans : consomment les couches ci-dessus
└── game/         Rendu canvas du jeu (render.ts), isolé du React
```

- **`lib/api.ts`** : un wrapper `request()` unique centralise les headers, le token,
  le parsing JSON et la **normalisation des erreurs** (le message d'erreur de l'API
  est extrait et relancé en `Error` — les pages n'ont qu'à l'afficher).
- **`lib/socket.ts`** : connexion Socket.IO unique, typée par les interfaces
  partagées (`shared/types.ts`).

Côté serveur, chaque entité a son dossier avec la même découpe
(`routes` = API, `repo` = accès données, logique métier séparée) :

```
server/src/
├── auth/       auth.routes.ts / auth.middleware.ts / tokens.ts
├── users/      users.repo.ts
├── stats/      stats.routes.ts / stats.repo.ts
├── rooms/      roomManager.ts (état des salons en mémoire)
├── game/       boucle de jeu, physique
├── chat/  ai/  chat et commentateur IA
└── socket/     enregistrement des handlers temps réel
```

Les types sont **partagés entre front et back** via `shared/types.ts` : les payloads
d'événements et les réponses d'API sont donc cohérents par construction.

---

## Flux 1 — Classement (HTTP, lecture)

**Fichier : `client/src/pages/Leaderboard.tsx`** — le flux « école » avec ses 4 états :

| État | Condition | Rendu |
|---|---|---|
| loading | `!entries && !error` | « Chargement… » |
| error | `error` | Bandeau d'erreur rouge visible |
| success (vide) | `entries.length === 0` | Message d'invitation (« Sois le premier… ») |
| success (données) | `entries.length > 0` | Tableau dynamique construit depuis l'API |

```tsx
const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null);
const [error, setError] = useState<string | null>(null);

useEffect(() => {
  api.leaderboard().then(setEntries).catch((e) => setError(e.message));
}, []);
```

Les données affichées (rang, pseudo, victoires) viennent dynamiquement de
`GET /api/leaderboard`, jamais de données en dur.

## Flux 2 — Session utilisateur (état global)

**Fichier : `client/src/context/AuthContext.tsx`** — l'état de session est global
(Context React) car consommé partout (NavBar, ProtectedRoute, pages, socket).

- `loading` : à l'ouverture de l'app, tant que la session n'est pas restaurée
  (appel `GET /api/auth/me`), `ProtectedRoute` affiche « Chargement… » au lieu de
  rediriger à tort vers `/login`.
- `success` : `user` renseigné, socket connecté.
- `error` : token invalide/expiré → `logout()` automatique, retour à l'état déconnecté.

Les formulaires (`Login.tsx`, `Register.tsx`, `Profile.tsx`) suivent tous le même
pattern de mutation :

```tsx
const [error, setError] = useState<string | null>(null);
const [busy, setBusy] = useState(false);
// submit : setBusy(true) → bouton désactivé + libellé « Connexion… »
// catch  : setError(message API) → bandeau visible
// finally: setBusy(false)
```

Le bouton désactivé pendant `busy` empêche les doubles soumissions ; l'erreur de
l'API (« Email ou mot de passe incorrect », « Ce pseudo est déjà pris »…) est
affichée telle quelle à l'utilisateur.

## Flux 3 — Profil et statistiques (HTTP, lecture + mutation)

**Fichier : `client/src/pages/Profile.tsx`** — deux sous-flux sur la même page :

- **Lecture** (`GET /api/me/stats`) : `stats === null` → « Chargement… », puis
  grille de statistiques (parties, victoires, winrate, meilleur temps) alimentée
  dynamiquement.
- **Mutation** (`PUT /api/auth/me`) : états `busy` (bouton « Enregistrement… »),
  `error` (conflit de pseudo, validation) et **feedback de succès explicite**
  (« Profil mis à jour ✓ »). Le `user` global du contexte est mis à jour dans la
  foulée, donc la NavBar reflète immédiatement le nouveau pseudo.

## Flux 4 — Rooms et partie (temps réel, spécifique au jeu)

C'est ici que la gestion d'erreur est **adaptée au type de jeu** : dans un jeu
temps réel, l'état ne vient pas de requêtes ponctuelles mais d'un flux
d'événements serveur. Le serveur est l'unique source de vérité ; le client ne
fait qu'afficher le dernier état reçu.

### Acks typés : le `ok / error` du temps réel

Les actions client → serveur qui peuvent échouer utilisent un résultat
discriminé, défini dans `shared/types.ts` :

```ts
export type AckResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };
```

Exemple dans `Lobby.tsx` (création de room) : `busy` pendant l'attente de l'ack
(« Création… »), navigation si `ok`, bandeau d'erreur sinon. TypeScript **force**
à traiter la branche d'erreur : impossible d'accéder à `data` sans avoir vérifié `ok`.

### État de salon (`Room.tsx`)

- `room === null` → en attente du premier `room:state` du serveur.
- Chaque `room:state` reçu remplace l'état local (joueurs, prêt/pas prêt, hôte)
  et **efface l'erreur courante** — l'état d'erreur ne peut pas devenir obsolète.
- `room:error` (room pleine, code inexistant, partie en cours) → bandeau visible.
- Les transitions de phase sont pilotées par le serveur : `game:countdown` affiche
  le décompte, `game:started` déclenche la navigation vers la partie.

### État de partie (`Game.tsx`)

La partie enchaîne des états exclusifs, tous pilotés par les événements serveur :
`countdown` → snapshots temps réel (`game:state`, interpolés pour un rendu fluide)
→ `results` (écran de fin avec classement) → éventuel rematch (qui purge l'état
visuel et repart sur un décompte). Le commentateur IA (`Commentary`) est un état
optionnel : son absence ne bloque jamais le rendu du jeu.

---

## Récapitulatif des points d'attention

| Point d'attention | Statut | Preuve |
|---|---|---|
| Flux fonctionnels | ✅ | 4 flux couvrant toutes les entités (session, stats, classement, jeu) |
| États correctement gérés | ✅ | loading / success / empty / error sur chaque flux, `busy` sur chaque mutation, acks `ok/error` en temps réel |
| Erreurs visibles pour l'utilisateur | ✅ | Bandeaux `.error` systématiques, messages issus de l'API, adaptés au contexte jeu (`room:error`) |
| Code propre et organisé | ✅ | Couches séparées (lib / context / hooks / pages), dossiers par entité côté serveur, types partagés `shared/types.ts` |
| Comportements utilisateurs clairs | ✅ | Boutons désactivés pendant les actions, libellés d'attente, feedback de succès, redirections explicites |
