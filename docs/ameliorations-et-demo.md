# 10 — Améliorations, backlog et préparation de la démo

Ce document explique comment l'objectif « Améliorations » (activité 7) est rempli :
état des lieux des fonctionnalités, mini backlog, développement réalisé, et
préparation d'une live-démo de 5 minutes stable.

## 1. État des lieux : fonctionnalités manquantes ?

Revue des trois questions de la fiche d'activité, au regard du code du repo :

| Question | Réponse | Détail |
|---|---|---|
| Auth terminée ? | ✅ Oui | Register/login JWT, bcrypt, middleware `requireAuth`, routes protégées, expiration et déconnexion gérées — voir [authentification.md](authentification.md) |
| Affichage des données dynamiques fonctionnel ? | ✅ Oui | Classement, statistiques joueur, profil : tout vient de l'API (aucune donnée en dur) — voir [gestion-etats.md](gestion-etats.md) |
| Gestion d'état fonctionnelle ? | ✅ Oui | loading / success / empty / error sur chaque flux HTTP, acks typés `ok/error` et état piloté par le serveur sur le temps réel — voir [gestion-etats.md](gestion-etats.md) |

Les fonctionnalités **critiques** étant en place, la priorité de la séance s'est
portée sur la **qualité de l'expérience de jeu** (le cœur du projet, et ce qui se
voit le plus en démo) et sur la préparation de la démo elle-même.

## 2. Mini backlog de la séance

Backlog personnel, priorisé du plus critique au bonus :

| # | Priorité | Tâche | Statut |
|---|---|---|---|
| 1 | 🔴 Critique | Vérifier le parcours complet : inscription → lobby → room → partie → résultats | ✅ Fait |
| 2 | 🔴 Critique | Refonte des visuels du gameplay (rendu canvas : dinos, obstacles, décor, effets) | ✅ Fait — commit `6830560` |
| 3 | 🟠 Important | Corriger le scroll parasite sur la vue de jeu | ✅ Fait — commit `38dcc36` |
| 4 | 🟡 Secondaire | Fiabiliser le commentateur IA (fallback si LM Studio indisponible) | ✅ Fait (timeout + phrases de secours) |
| 5 | 🟢 Bonus | Rematch en fin de partie sans repasser par le lobby | ✅ Fait (`game:rematch`) |
| 6 | 🟢 Bonus | Mode solo d'entraînement (démo/test sans 2e joueur) | ✅ Fait (« Lancer en solo ») |
| 7 | ⚪ Reporté | Déconnexion automatique sur 401 en cours de session (aujourd'hui gérée au chargement) | ➡️ Piste d'évolution |

## 3. Développement réalisé pendant la séance

### Corrections (fonctionnalités non terminées)

- **`fix game view scroll`** (commit `38dcc36`) : la page de jeu provoquait un
  défilement parasite qui décalait les pistes pendant la partie — corrigé dans
  `client/src/index.css`.

### Améliorations principales

- **`Amélioration des visuels du gameplay`** (commit `6830560`, ~500 lignes) :
  refonte du rendu canvas (`client/src/game/render.ts`) — décor, effets visuels
  (`TrackFX`), couleurs par joueur — et retravail de `Game.tsx`, notamment
  l'**interpolation du rendu** : le client affiche l'état avec ~50 ms de retard
  et interpole entre les deux derniers snapshots serveur, pour un mouvement
  fluide malgré un tick réseau discret.

### Fonctionnalités secondaires et bonus opérationnelles

- **Commentateur IA en direct** : un LLM local (LM Studio, `google/gemma-4-e2b`) commente la partie en
  temps réel via WebSocket (voir [07-fonctionnalite-ia.md](07-fonctionnalite-ia.md)).
- **Chat de room** : discussion en salon d'attente et pendant la partie.
- **Rematch** : relancer une partie depuis l'écran de résultats.
- **Mode solo** : l'hôte seul peut lancer une partie d'entraînement (ne compte
  pas comme victoire) — très utile pour tester et pour la démo.

## 4. Préparation de la live-démo (5 minutes)

### Avant la démo (checklist)

1. `docker compose up -d` → MySQL démarré.
2. Lancer le serveur (`npm run dev` dans `server/`) → vérifier le log
   « ✓ Connexion MySQL établie ».
3. Lancer le client (`npm run dev` dans `client/`).
4. **Deux comptes de test créés à l'avance** (pas de saisie de formulaire longue
   en live) + deux navigateurs ouverts (fenêtre normale + navigation privée).
5. Sanity check : `GET /api/health` répond `{ "status": "ok" }`.

### Déroulé minuté (priorisé : le critique d'abord)

| Minute | Séquence | Compétence démontrée |
|---|---|---|
| 0:00–1:00 | Login (compte A) ; montrer le 401 d'une route protégée sans token dans un client API, puis le 200 avec token | Communication sécurisée (JWT) |
| 1:00–2:00 | Création de room (compte A), rejoint par le compte B via le code ; états « prêt » synchronisés en direct entre les deux fenêtres | Interaction back/front temps réel |
| 2:00–3:30 | Partie à deux : gameplay, commentateur IA, élimination, écran de résultats | Cœur du jeu + WebSocket |
| 3:30–4:15 | Classement et statistiques mis à jour après la partie ; erreur visible (mauvais code de room) | Données dynamiques + gestion d'état |
| 4:15–5:00 | Déconnexion propre, code : arborescence client/serveur, `AckResult`, middleware | Organisation du code |

### Stabilité : mocks et plans de secours

Conformément à la consigne « mocker les données ou les comportements si besoin » :

| Risque en live | Parade prévue dans le code |
|---|---|
| LM Studio lent ou absent | Le commentateur bascule sur des **phrases pré-écrites** (timeout 1,5 s, `AI_ENABLED=false` possible) : la démo ne dépend jamais du LLM |
| Pas de deuxième joueur / deuxième machine | **Mode solo** : l'hôte lance seul une partie d'entraînement |
| Classement vide (base fraîche) | L'état « vide » est un état géré et présentable (« Sois le premier… ») ; sinon, une partie solo pré-démo alimente les stats |
| Panne réseau/API en live | Les erreurs sont **affichées proprement** (bandeaux) : même un échec reste montrable et illustre la gestion d'état |

## Récapitulatif des points d'attention

| Point d'attention | Statut | Preuve |
|---|---|---|
| Analyse du code conforme à la backlog | ✅ | Backlog §2 mappée sur les commits réels (`6830560`, `38dcc36`) et les fichiers du repo |
| Avancement significatif sur les fonctionnalités critiques | ✅ | Parcours complet jouable de bout en bout ; ~500 lignes d'amélioration du gameplay |
| Pertinence et stabilité de la live-démo | ✅ | Déroulé minuté priorisé + plans de secours (fallback IA, mode solo, états vides gérés) |
