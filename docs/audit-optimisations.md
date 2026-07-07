# 11 — Audit technique et optimisations

Mini rapport d'audit (activité 8) : problèmes détectés, actions d'optimisation
menées, gains mesurés.

## 1. Audit du projet

### API (temps de réponse, volume échangé)

- Les endpoints REST sont simples et bornés : le classement est limité en SQL
  (`LIMIT 10`), les stats joueur tiennent en une requête agrégée. Payloads JSON
  de quelques centaines d'octets — pas de liste longue non paginée à ce stade.
- ⚠️ **Problème détecté** : `saveGame()` (persistance d'une partie terminée)
  exécutait **un `INSERT` par joueur dans une boucle** — le classique « N+1 » :
  jusqu'à 4 requêtes séquentielles là où une seule suffit.
- 📝 Observé (non corrigé, faible impact) : le snapshot temps réel (30 ticks/s)
  rediffuse le `pseudo` de chaque joueur à chaque tick alors qu'il est statique.

### Front (web vitals, poids, découpage du code)

- ⚠️ **Problème détecté (impact fort)** : **aucun découpage de code**. Les
  8 pages étaient importées statiquement dans `App.tsx` → un visiteur anonyme
  sur la page de login téléchargeait aussi la page de jeu et son moteur de
  rendu canvas (`game/render.ts`, ~500 lignes après la refonte visuelle).
- Mesure de référence (`vite build`) : **1 seul bundle JS de 235,81 kB
  (75,36 kB gzip)** pour toute l'application.

### Architecture (organisation, redondances, code inutile)

- ✅ Bonne séparation en couches (voir [09-gestion-etats.md](09-gestion-etats.md)) :
  `lib/` (accès API), `context/`, `hooks/`, `pages/` côté client ; un dossier par
  entité avec `routes` / `repo` côté serveur ; types partagés dans `shared/types.ts`.
- Pas de code mort identifié ; pas de duplication significative (le wrapper
  `request()` et le pattern `busy/error` factorisent déjà les usages).

### BDD (migrations, index)

- ✅ Les index utiles existent dès le schéma (`server/db/schema.sql`) :
  `participation(est_gagnant)` pour le leaderboard, `participation(utilisateur_id)`
  pour les stats, `room(code)`, `message(room_id, date_envoi)`.
- ✅ La persistance d'une partie est **transactionnelle** (commit/rollback).
- 📝 Observé : pas encore d'outil de migrations (le schéma est importé au premier
  démarrage Docker) — acceptable à ce stade, piste d'évolution notée.

## 2. Optimisations réalisées

### Opti 1 — Chargement différé des pages (code splitting)

**Fichier : `client/src/App.tsx`** — chaque page est désormais chargée à la
demande via `React.lazy()` + `<Suspense>` (fallback « Chargement… » réutilisant
l'état de chargement standard de l'app). Vite génère un chunk par page,
téléchargé uniquement à la première navigation vers la route.

**Gains mesurés** (`vite build`, avant → après) :

| Mesure | Avant | Après | Gain |
|---|---|---|---|
| Bundle initial (gzip) | 75,36 kB | **69,31 kB** | **−8 %** |
| Nombre de chunks JS | 1 | 11 (1 initial + 10 à la demande) | — |
| Code de jeu (Game + rendu canvas) | dans le bundle initial | chunk séparé de 10,65 kB, chargé seulement en partie | 100 % différé |

Au-delà du gain immédiat, c'est structurel : le code du jeu peut continuer de
grossir sans jamais alourdir le chargement des pages publiques (landing, login,
classement).

### Opti 2 — Insertion groupée des participations (refactorisation N+1)

**Fichier : `server/src/rooms/rooms.repo.ts`** — la boucle de `INSERT` unitaires
est remplacée par **un seul `INSERT ... VALUES ?` multi-lignes** (bulk insert
mysql2), toujours dans la transaction existante.

**Gains** :

| Mesure | Avant | Après |
|---|---|---|
| Requêtes SQL pour persister une partie à 4 joueurs | 6 (1 partie + 4 participations + 1 update room) | **3** (1 partie + 1 batch + 1 update room) |
| Allers-retours BDD dans la boucle critique de fin de partie | N (proportionnel aux joueurs) | **1 (constant)** |

La fin de partie est un moment sensible (tous les clients attendent l'écran de
résultats) : réduire les allers-retours BDD y raccourcit la transaction et la
tenue des verrous.

## 3. Validation

- `npm run build` (client) : ✅ compile, chunks générés comme attendu (sortie
  ci-dessus, mesures avant/après issues du même poste).
- `npx tsc --noEmit` (serveur) : ✅ aucun type cassé par la refactorisation.
- Parcours fonctionnel inchangé : mêmes routes, mêmes données persistées
  (l'insert groupé écrit exactement les mêmes lignes, dans la même transaction).

## 4. Leviers identifiés pour la suite (priorisés)

1. Alléger le snapshot temps réel (retirer `pseudo`, statique, du payload 30 Hz).
2. Sortir `socket.io-client` du bundle initial (il y reste car `AuthContext`
   connecte le socket dès la restauration de session).
3. Déconnexion automatique sur 401 en cours de session (aujourd'hui gérée au
   chargement de l'app).
4. Outil de migrations BDD (ex. `db-migrate`, Knex) quand le schéma évoluera.
