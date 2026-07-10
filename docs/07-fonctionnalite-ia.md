# MultiDino - Fonctionnalité IA

## Description de la fonctionnalité

### Commentateur en direct (IA caster)

Pendant la partie, une IA joue le rôle d'un **commentateur sportif e-sport** : elle décrit l'action en quasi temps réel, réagit aux moments forts et entretient le suspense. Les commentaires s'affichent dans un bandeau en haut de l'écran de jeu et sont diffusés à **tous les joueurs** de la room (en jeu comme en spectateur).

> *« Et c'est parti pour MultiDino ! »*
> *« DinoKing frôle la catastrophe sur ce cactus ! »*
> *« Élimination de Rex ! Plus que 2 survivants en piste ! »*
> *« La vitesse s'emballe, ça va faire mal… »*

### Quel problème résout-elle ?

1. **Le mode spectateur est ennuyeux.** Un joueur éliminé n'a plus rien à faire à part regarder. Le commentateur transforme ce temps mort en moment fun et social — on reste pour écouter la suite.
2. **Le temps réel est sous-exploité côté retour joueur.** Plutôt qu'une analyse jetable à la fin, l'IA vit la partie *avec* les joueurs et crée de l'ambiance, du suspense et des fous rires.

### À quel moment intervient-elle ?

| Phase | Rôle du commentateur |
|---|---|
| **Lancement de partie** | Phrase d'intro pour hyper les joueurs |
| **Pendant la partie** | Réactions aux événements clés (esquives, éliminations, dépassements, accélérations) |
| **Mode spectateur** | Les éliminés suivent la fin de partie commentée — c'est leur principal contenu |
| **Fin de partie** | Phrase de conclusion + couronnement du vainqueur |

## Événements déclencheurs

Le commentateur n'est **pas** appelé à chaque frame. Il réagit à des **événements de jeu** émis par la boucle serveur, classés par priorité. Quand plusieurs événements surviennent dans la même fenêtre, le plus prioritaire est retenu.

| Priorité | Événement | Exemple de commentaire |
|---|---|---|
| 🔴 Haute | Élimination d'un joueur | « Rex percute le mur, il est éliminé ! » |
| 🔴 Haute | Dernier duel (2 survivants) | « Plus que deux en piste, le titre se joue maintenant ! » |
| 🔴 Haute | Victoire (fin de partie) | « DinoKing remporte la partie, quelle survie ! » |
| 🟡 Moyenne | Esquive spectaculaire (near-miss) | « Ouhla, DinoKing est passé à un pixel du cactus ! » |
| 🟡 Moyenne | Changement de leader (temps de survie) | « Luna prend la tête de la course ! » |
| 🟢 Basse | Palier de vitesse atteint | « La vitesse grimpe d'un cran, accrochez-vous ! » |
| 🟢 Basse | Lancement / fin de partie | « C'est parti pour MultiDino ! » |

## Données envoyées au modèle

À chaque appel, le serveur construit un **instantané (snapshot)** de l'état de la partie, plus l'événement déclencheur :

| Donnée | Description |
|---|---|
| Événement déclencheur | Type + joueur(s) concerné(s) (ex : `elimination`, joueur = Rex) |
| Survivants restants | Pseudos des joueurs encore en vie |
| Temps de survie courant | Durée écoulée pour chaque joueur (en s) |
| Classement provisoire | Ordre actuel basé sur le temps de survie |
| Niveau de vitesse | Palier de difficulté courant |
| Derniers commentaires | Les 1-2 dernières phrases dites (pour éviter les répétitions) |

> Le snapshot reste **léger** : juste de quoi donner du contexte au modèle, pas tout l'état du jeu. Objectif : un prompt court = une réponse rapide.

## Architecture & flux

L'appel à l'IA est **asynchrone** et ne bloque jamais la boucle de jeu. Un léger retard du commentaire (1-2 s) est acceptable, voire naturel pour un commentateur.

```
Boucle de jeu (serveur, ~60 fps)
     │  détecte un événement clé
     ▼
File d'événements (event queue)
     │
     ▼
Worker throttlé (1 commentaire / 3-5 s max)
     │  sélectionne l'événement prioritaire
     ▼
Construction du prompt (snapshot + événement)
     │
     ▼
Appel API LM Studio (POST http://localhost:1234/v1/chat/completions)
     │
     ├─ réponse à temps ──► texte du commentaire
     │
     └─ trop lent / erreur ──► phrase pré-écrite (fallback)
     │
     ▼
Broadcast WebSocket « commentary » → tous les clients de la room
     │
     ▼
Affichage dans le bandeau commentateur (jeu + spectateur)
```

## Stratégie de performance

C'est le point critique d'une feature temps réel avec un LLM local. Quatre garde-fous :

| Mécanisme | Détail |
|---|---|
| **Throttling** | Au minimum 3 à 5 s entre deux commentaires, pour ne pas saturer le modèle ni spammer l'écran |
| **Debounce par priorité** | Si plusieurs événements arrivent dans la fenêtre, on ne commente que le plus important (une élimination prime sur un palier de vitesse) |
| **Prompt court + `max_tokens` bas** | Réponse limitée à 1-2 phrases (~60 tokens) pour réduire le temps de génération |
| **Fallback de secours** | Si LM Studio dépasse un timeout (ex : 1,5 s) ou échoue, on diffuse une phrase pré-écrite tirée d'une banque par type d'événement. La feature ne casse jamais. |

## Choix technique

### Modèle utilisé

**LM Studio** avec le modèle léger **`google/gemma-4-e2b`**, exécuté en local et exposé au backend via le serveur local de LM Studio (API compatible OpenAI, port 1234).

> ⚠️ **Latence** : sur une machine sans GPU, un modèle 7B+ serait trop lent (plusieurs secondes) pour du temps réel. On privilégie donc un **petit modèle** comme Gemma e2b et le **fallback** ci-dessus. Alternative si besoin de plus de réactivité : basculer les appels vers une API cloud rapide tout en gardant le même flux (le format OpenAI rend le changement trivial).

### Pourquoi LM Studio ?

| Avantage | Détail |
|---|---|
| Gratuit | Pas de coût par requête, contrairement aux API cloud |
| Local | Les données de partie restent sur le serveur |
| API compatible OpenAI | `/v1/chat/completions` standard : intégration Node.js triviale, et bascule cloud possible sans réécrire le flux |
| Interface graphique | Téléchargement, chargement et comparaison de modèles en quelques clics |

### Intégration

L'appel à LM Studio est fait **côté backend uniquement** (`server/src/ai/commentator.ts`). Le frontend ne fait qu'afficher le texte reçu via WebSocket dans le bandeau commentateur. Les commentaires sont **éphémères** (non stockés en base).

## Affichage côté client

- **En jeu** : bandeau discret en haut de l'écran splitté, le commentaire le plus récent apparaît avec une courte animation (fade-in) puis s'efface.
- **En spectateur** : le bandeau est mis en avant (plus grand), puisque c'est le contenu principal du joueur éliminé.
- Optionnel : un petit historique scrollable des derniers commentaires de la partie.

## Exemple de prompt envoyé à LM Studio

```
[system]
Tu es un commentateur sportif e-sport pour le jeu MultiDino (course de dinosaures
où il faut éviter des obstacles). Commente l'événement en 1 phrase courte, fun et
percutante. N'invente pas de faits hors du contexte fourni.

[user]
Événement : ÉLIMINATION
Joueur éliminé : Rex (a percuté un obstacle)

Contexte de la partie :
- Survivants restants : DinoKing, Luna
- Temps de survie : DinoKing 42 s, Luna 41 s, Rex 38 s (éliminé)
- Vitesse : palier 6 / 10 (rapide)
- Derniers commentaires : "Luna prend la tête de la course !"
```

## Exemple de réponses générées

> **(élimination)** « Et Rex s'écrase contre le cactus ! Il ne reste plus que DinoKing et Luna pour le titre ! »

> **(near-miss)** « Incroyable, DinoKing est passé à un cheveu de l'obstacle, le public retient son souffle ! »

> **(palier de vitesse)** « Ça accélère sec, les réflexes vont être mis à rude épreuve ! »

> **(victoire)** « DinoKing tient bon et décroche la victoire après 51 secondes de pur sang-froid ! »

## Évolutions possibles

- **Choix du ton** : commentateur calme, hystérique, sarcastique… sélectionnable dans la room.
- **Highlights de fin de partie** : conserver les 3 meilleurs commentaires pour les rejouer sur l'écran de résultats.
- **Voix de synthèse (TTS)** : lire les commentaires à voix haute pour une vraie ambiance de stade.
