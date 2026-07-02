# MultiDino - Principe du Projet

## Présentation générale

- **Nom du projet** : MultiDino
- **Description courte** : MultiDino est un jeu web multijoueur inspiré du Dino Chrome (T-Rex Runner de Google). Jusqu'à 4 joueurs s'affrontent en ligne en temps réel, chacun sur sa propre piste, en évitant des obstacles générés par le serveur. Le dernier survivant remporte la partie.
- **Problème résolu** : Le jeu du dinosaure de Chrome est une expérience solo sans enjeu. MultiDino transforme ce concept familier en une expérience compétitive multijoueur accessible depuis un navigateur, sans installation, pour jouer entre amis en quelques secondes grâce à un simple code de room.
- **Public cible** : Joueurs casual (15-30 ans) qui cherchent un jeu rapide et fun à lancer entre amis, sans téléchargement ni configuration. Le format web et la simplicité des contrôles (sauter / se baisser) le rendent accessible à tous, même aux non-gamers.

## Règles du jeu

- **Joueurs** : 4 joueurs par partie.
- **Objectif** : Survivre le plus longtemps possible en évitant les obstacles.
- **Élimination** : Un joueur qui percute un obstacle est éliminé et passe spectateur.
- **Victoire** : Le dernier joueur en vie gagne la partie.
- **Difficulté** : La vitesse et la fréquence des obstacles augmentent de manière identique pour tous les joueurs.

## Parcours utilisateur

1. **Inscription / Connexion** : Le joueur crée un compte (email + mot de passe) et personnalise son pseudo et avatar.
2. **Lobby** : Le joueur crée une room ou rejoint une room existante via un code.
3. **Attente** : L'hôte de la room lance la partie quand 2 à 4 joueurs sont prêts.
4. **Partie** : L'écran est divisé en 4 pistes. Chaque joueur voit toutes les pistes en temps réel.
5. **Élimination** : Les joueurs éliminés regardent les survivants.
6. **Fin de partie** : Le dernier survivant est déclaré vainqueur. Les résultats s'affichent (classement, temps de survie).
7. **Stats & Leaderboard** : Les stats sont enregistrées. Le joueur peut consulter le leaderboard global et ses statistiques personnelles.

## Fonctionnalités principales

- Authentification (email / mot de passe)
- Profil joueur (pseudo, avatar)
- Création / rejoindre une room (code de room)
- Jeu en temps réel (synchronisation WebSocket)
- Écran splitté en 4 pistes
- Spectateur après élimination
- Leaderboard global (classement par victoires)
- Statistiques par joueur (parties jouées, victoires, winrate, meilleur temps de survie)
- Chat dans la room (envoi de messages entre joueurs)

## Communication temps réel

Le serveur fait autorité sur l'état du jeu :
- Il génère les obstacles et les envoie aux clients.
- Il gère la vitesse de jeu (identique pour tous).
- Les clients envoient leurs actions (saut, baisse) au serveur.
- Le serveur broadcast l'état de chaque joueur à tous les clients.
