# 08 — Authentification & sécurisation de l'API

Ce document explique comment l'objectif « Authentification et sécurisation » est rempli
dans MultiDino, point par point, avec les fichiers concernés.

## Vue d'ensemble

L'authentification repose sur des **JWT signés côté serveur** (bibliothèque `jsonwebtoken`)
et des **mots de passe hachés avec bcrypt** (`bcryptjs`, 10 rounds de salage — jamais
stockés en clair). Le flux complet :

```
Register/Login ──> le serveur vérifie les identifiants
                └─> signe un JWT { userId, pseudo } (expiration : 7 jours)
                └─> le client le stocke dans localStorage
Appels suivants ──> header Authorization: Bearer <token>
                └─> middleware requireAuth vérifie la signature + l'expiration
```

---

## 1. Auth côté back

### POST /api/auth/register — `server/src/auth/auth.routes.ts`

- Validation du body avec **Zod** (email valide, mot de passe ≥ 6 caractères, pseudo 2–50).
- Vérification d'unicité de l'email **et** du pseudo (`409 Conflict` sinon).
- Hachage du mot de passe via `hashPassword()` (bcrypt) avant insertion en base.
- Réponse `201` avec `{ token, user }` : l'utilisateur est connecté dès l'inscription.

### POST /api/auth/login — `server/src/auth/auth.routes.ts`

- Recherche de l'utilisateur par email, puis comparaison du mot de passe avec
  `verifyPassword()` (bcrypt.compare).
- En cas d'échec, réponse `401` avec un message **volontairement vague**
  (« Email ou mot de passe incorrect ») pour ne pas révéler si l'email existe.
- En cas de succès, signature d'un JWT et réponse `{ token, user }`.

### Signature et vérification du JWT — `server/src/auth/tokens.ts`

```ts
signToken({ userId, pseudo })   // jwt.sign(payload, secret, { expiresIn: '7d' })
verifyToken(token)              // jwt.verify — lève une erreur si invalide/expiré
```

Le secret et la durée de vie viennent de la configuration (`server/src/config.ts`) :
`JWT_SECRET` et `JWT_EXPIRES_IN` (défaut `7d`) sont lus depuis les variables
d'environnement. Le payload ne contient **aucune donnée sensible** (pas d'email,
pas de hash) : uniquement `userId` et `pseudo`.

## 2. Routes API sécurisées

### Middleware `requireAuth` — `server/src/auth/auth.middleware.ts`

1. Lit l'en-tête `Authorization` et exige le format `Bearer <token>`
   (`401 Token manquant` sinon).
2. Vérifie la signature et l'expiration via `verifyToken()`
   (`401 Token invalide ou expiré` sinon).
3. Attache le payload décodé à `req.auth` (typé via une extension de
   `Express.Request`), ce qui permet aux handlers d'identifier l'utilisateur
   **depuis le token** et jamais depuis le body — impossible d'usurper un autre compte.

### Routes protégées

| Route | Protection | Rôle |
|---|---|---|
| `GET /api/auth/me` | `requireAuth` | Profil de l'utilisateur connecté |
| `PUT /api/auth/me` | `requireAuth` | Mise à jour du profil |
| `GET /api/me/stats` | `requireAuth` | Statistiques personnelles |
| `GET /api/leaderboard` | publique | Classement (lecture seule, non sensible) |
| `POST /api/auth/register`, `/login` | publiques | Par nature |

### Bonus : les WebSockets sont aussi authentifiés — `server/src/socket/index.ts`

Le jeu temps réel passe par Socket.IO. Un middleware `io.use(...)` vérifie le JWT
**au handshake** : sans token valide, la connexion WebSocket est refusée. L'identité
(`userId`, `pseudo`) est stockée dans `socket.data`, donc là aussi elle provient du
token, pas du client.

## 3. Adaptation du frontend

### Formulaires — `client/src/pages/Login.tsx`, `client/src/pages/Register.tsx`

Formulaires de connexion et d'inscription qui appellent `login()` / `register()`
du contexte d'auth et affichent les erreurs renvoyées par l'API.

### Stockage du token — `client/src/context/AuthContext.tsx`

- À la connexion, le token est stocké dans `localStorage` (clé `multidino_token`)
  pour survivre au rechargement de la page.
- Au chargement de l'app, la session est **restaurée** : si un token existe, un appel
  `GET /api/auth/me` valide qu'il est encore accepté par le serveur avant de
  considérer l'utilisateur connecté.

### Transmission du token — `client/src/lib/api.ts`

Toutes les requêtes passent par un wrapper `request()` unique qui ajoute
automatiquement `Authorization: Bearer <token>` quand un token est présent.
Aucun appel n'a à gérer l'en-tête manuellement. Le même token est passé à
Socket.IO via `handshake.auth.token` (`client/src/lib/socket.ts`).

### Protection des pages — `client/src/components/ProtectedRoute.tsx`

Les pages sensibles (lobby, salle de jeu, profil) sont enveloppées dans
`<ProtectedRoute>` : si l'utilisateur n'est pas connecté, redirection vers `/login`.

## 4. Expiration et déconnexion

### Détection de l'expiration

- **Côté serveur** : `jwt.verify()` rejette tout token expiré → `401 Token invalide
  ou expiré` sur les routes protégées, et refus du handshake WebSocket.
- **Côté client** : à la restauration de session, si `GET /api/auth/me` échoue
  (token expiré ou invalide), `logout()` est appelé automatiquement — le token
  périmé est purgé et l'utilisateur revient à l'état déconnecté.

### Bouton de déconnexion — `client/src/components/NavBar.tsx`

Le bouton « Déconnexion » appelle `logout()` (`AuthContext`), qui nettoie
**proprement** toute la session :

1. suppression du token du `localStorage` ;
2. suppression du token du client API en mémoire ;
3. remise à zéro de l'état React (`user`, `token`) ;
4. déconnexion du socket temps réel ;
5. redirection vers l'accueil.

## Tester avec un client API (Postman / Bruno / curl)

```bash
# 1. S'inscrire
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"dino@test.fr","password":"secret123","pseudo":"Dino"}'

# 2. Se connecter → récupérer le token de la réponse
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"dino@test.fr","password":"secret123"}'

# 3. Route protégée sans token → 401
curl http://localhost:4000/api/auth/me

# 4. Route protégée avec token → 200
curl http://localhost:4000/api/auth/me \
  -H "Authorization: Bearer <TOKEN>"
```

## Récapitulatif des points d'attention

| Point d'attention | Statut | Où |
|---|---|---|
| Auth côté back en place | ✅ | `server/src/auth/` (routes, middleware, tokens) |
| Stockage et transmission du token côté front | ✅ | `AuthContext.tsx`, `lib/api.ts`, `lib/socket.ts` |
| Routes API sécurisées | ✅ | `requireAuth` sur `/me`, `/me/stats` + handshake Socket.IO |
| Expiration et déconnexion gérées | ✅ | `expiresIn: 7d`, purge auto du token invalide, bouton Déconnexion |
| Documentation mise à jour | ✅ | Ce document |
