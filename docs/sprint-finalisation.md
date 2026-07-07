# 12 — Sprint de finalisation et préparation du playtest

Ce document couvre l'activité 9 : état des lieux, priorisation MoSCoW,
corrections de stabilisation, protocole de test et préparation du playtest
de la séance 10 (avec support de présentation).

## 1. État des lieux

### Fonctionnalités majeures terminées ✅

| Fonctionnalité | Référence |
|---|---|
| Authentification complète (register/login JWT, routes protégées, expiration, logout) | [08-authentification.md](08-authentification.md) |
| Gestion d'états sur tous les flux (loading / success / empty / error) | [09-gestion-etats.md](09-gestion-etats.md) |
| Jeu temps réel : rooms, ready-check, partie multijoueur, serveur autoritaire 30 ticks/s | `server/src/game/`, `server/src/rooms/` |
| Classement global et statistiques joueur persistés | `server/src/stats/` |
| Chat de room, commentateur IA avec fallback, rematch, mode solo | `server/src/chat/`, `server/src/ai/` |
| Optimisations mesurées (code splitting, insert groupé) | [11-audit-optimisations.md](11-audit-optimisations.md) |

### À finaliser / corriger 🔧

- **Token expiré en cours de session** : détecté uniquement au chargement de
  l'app ; en pleine session, les appels échouaient en boucle sans déconnexion
  propre. → **Corrigé pendant ce sprint (voir §3).**
- Finition UI : quelques aspérités mineures (déjà largement traitées par la
  refonte visuelle du gameplay, commit `6830560`).

### Problèmes bloquants ❌

Aucun bloquant identifié : le parcours complet (inscription → room → partie →
résultats → stats) fonctionne de bout en bout. Les dépendances externes à
risque (Ollama) sont non bloquantes par construction (fallback + `AI_ENABLED=false`).

## 2. Priorisation MoSCoW (avant playtest séance 10)

| Priorité | Tâche | Statut |
|---|---|---|
| **Must** | Parcours complet stable sans crash (inscription → partie → résultats) | ✅ Vérifié |
| **Must** | Déconnexion propre sur token expiré en cours de session | ✅ Corrigé ce sprint |
| **Must** | Plan de playtest écrit (scénarios + grille d'observation) | ✅ §5 |
| **Should** | Support de présentation (slides architecture / choix techniques / concept) | ✅ `MultiDino-presentation.pptx` |
| **Should** | Protocole de test manuel structuré | ✅ §4 |
| **Could** | Alléger le snapshot temps réel (pseudo statique diffusé à 30 Hz) | ⏳ Reporté (non visible au playtest) |
| **Could** | Sortir `socket.io-client` du bundle initial | ⏳ Reporté |
| **Won't** (cette itération) | Migrations BDD outillées, TTS du commentateur, choix du ton IA | ✋ Hors périmètre du playtest |

Logique de priorisation : tout ce qui peut **casser une session de playtest**
(crash, état incohérent, session qui expire pendant qu'on joue) est Must ;
ce qui améliore la perception (slides, protocole) est Should ; les
optimisations invisibles pour un testeur sont Could.

## 3. Corrections et stabilisation réalisées

### Fix critique : déconnexion automatique sur 401 en cours de session

Le problème : le JWT expire (7 jours) ou devient invalide **pendant** une
session ouverte → chaque appel API échouait avec « Token invalide ou expiré »
sans jamais ramener l'utilisateur à un état sain.

La correction, volontairement minimale et centralisée :

- `client/src/lib/api.ts` : le wrapper `request()` détecte un **401 alors
  qu'une session est active** et déclenche un callback `onUnauthorized`
  (le 401 d'un login raté, sans token actif, ne déclenche rien).
- `client/src/context/AuthContext.tsx` : le contexte enregistre `logout` comme
  callback → purge du token, reset de l'état, déconnexion du socket, et
  `ProtectedRoute` redirige naturellement vers `/login`.

Un seul point de détection (le wrapper unique) : aucune page n'a dû être
modifiée — bénéfice direct de la modularisation mise en place en activité 6.

### Validation

- `npm run build` (tsc + vite) : ✅ sans erreur, chunks inchangés.
- Test manuel : altérer/supprimer `multidino_token` dans localStorage puis
  appeler une action → retour propre à `/login` sans erreur en boucle.

## 4. Stabilité : protocole de test manuel

Scénarios critiques rejoués avant le playtest (grille : cas → résultat attendu) :

| # | Scénario | Attendu |
|---|---|---|
| T1 | Inscription avec email déjà pris | 409 affiché, pas de compte créé |
| T2 | Login → refresh de la page | Session restaurée sans re-login |
| T3 | Token corrompu + action API | Déconnexion propre, retour `/login` |
| T4 | Room : 5e joueur tente de rejoindre | « Room complète » affiché |
| T5 | Code de room inexistant | `room:error` visible, pas de crash |
| T6 | Partie à 2 : un joueur ferme l'onglet en pleine partie | Forfait immédiat, la partie continue pour l'autre |
| T7 | Fin de partie | Résultats affichés partout, stats/classement mis à jour |
| T8 | Rematch | Nouvelle partie propre (état purgé) |
| T9 | Ollama coupé | Commentaires fallback, zéro impact gameplay |
| T10 | Solo : mort du joueur | Fin de partie immédiate, pas de victoire comptée |

## 5. Préparation du playtest (séance 10)

- **Setup** : 2 postes minimum (+ un smartphone en spectateur si possible),
  base pré-remplie avec 2 comptes de test, checklist de démarrage de
  [10-ameliorations-et-demo.md](10-ameliorations-et-demo.md).
- **Scénarios testeurs** : (a) créer un compte et rejoindre une room par code ;
  (b) enchaîner 2 parties avec rematch ; (c) jouer une partie à 3-4.
- **Objectifs mesurables** : zéro crash sur la session ; temps « arrivée →
  première partie » < 2 min pour un nouveau joueur ; 100 % des parties
  aboutissent à un écran de résultats.
- **Grille d'observation** : noter par testeur — points de friction UI,
  questions posées à voix haute (= UX non évidente), bugs avec étapes de
  reproduction, ressenti de latence en jeu.
- **Instrumentation** : logs serveur ouverts pendant la session (éliminations,
  fins de partie, erreurs) pour corréler les observations.

## 6. Support de présentation

Livrable : **`MultiDino-presentation.pptx`** (racine du repo) — concept du jeu,
architecture, choix techniques, démo et bilan du sprint. Plan d'entraînement :
une répétition chronométrée (5 min), en gardant la démo live pour la fin et
les plans de secours de [10-ameliorations-et-demo.md](10-ameliorations-et-demo.md)
sous la main.

## 7. Cohérence objectifs fixés / atteints (sprint report)

| Objectif du sprint | Atteint ? |
|---|---|
| Corriger les fonctionnalités critiques | ✅ Fix 401 livré et validé ; aucun bug bloquant restant |
| Stabiliser le code | ✅ Protocole de test T1–T10 rejoué ; builds/typechecks verts |
| Préparer le playtest | ✅ Plan §5 : scénarios, objectifs mesurables, grille d'observation |
| Support de présentation | ✅ Slides livrées dans le repo |

Les Could reportés (§2) sont assumés : ils n'apportaient rien au playtest et
restent tracés comme dette maîtrisée dans [11-audit-optimisations.md](11-audit-optimisations.md).
