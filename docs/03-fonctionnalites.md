# MultiDino - Liste des Fonctionnalités

## Légende des priorités

- 🔴 **Must have** : fonctionnalités indispensables au MVP
- 🟡 **Should have** : importantes mais pas bloquantes
- 🟢 **Nice to have** : bonus si le temps le permet

## Fonctionnalités

| Priorité | Fonctionnalité | Description courte | Rôle concerné |
|----------|----------------|--------------------|---------------|
| 🔴 Must have | Inscription | Le joueur crée un compte avec email, mot de passe et pseudo | Tous |
| 🔴 Must have | Connexion / Déconnexion | Le joueur se connecte via email + mot de passe (authentification JWT) | Tous |
| 🔴 Must have | Création de room | Le joueur crée une room et obtient un code de partage | Joueur (hôte) |
| 🔴 Must have | Rejoindre une room | Le joueur rejoint une room existante en saisissant un code | Joueur |
| 🔴 Must have | Lobby d'attente | Affichage des joueurs présents dans la room en temps réel | Tous |
| 🔴 Must have | Lancement de partie | L'hôte lance la partie quand 2 à 4 joueurs sont prêts | Joueur (hôte) |
| 🔴 Must have | Gameplay — saut et baisse | Le joueur contrôle son dinosaure (saut, baisse) pour éviter les obstacles | Joueur |
| 🔴 Must have | Génération d'obstacles côté serveur | Le serveur génère et envoie les obstacles de manière identique pour tous | Serveur |
| 🔴 Must have | Synchronisation temps réel | L'état du jeu est synchronisé entre tous les joueurs via WebSocket | Tous |
| 🔴 Must have | Écran splitté 4 pistes | L'écran affiche les 4 pistes simultanément pour tous les joueurs | Tous |
| 🔴 Must have | Détection de collision | Le serveur détecte les collisions et élimine le joueur concerné | Serveur |
| 🔴 Must have | Élimination et spectateur | Un joueur éliminé passe en mode spectateur et regarde les survivants | Joueur éliminé |
| 🔴 Must have | Fin de partie | Le dernier survivant est déclaré vainqueur, affichage du classement | Tous |
| 🔴 Must have | Difficulté progressive | La vitesse et la fréquence des obstacles augmentent au fil du temps | Serveur |
| 🟡 Should have | Profil joueur | Le joueur peut modifier son pseudo et son avatar | Joueur |
| 🟡 Should have | Leaderboard global | Classement des joueurs par nombre de victoires | Tous |
| 🟡 Should have | Statistiques personnelles | Parties jouées, victoires, winrate, meilleur temps de survie | Joueur |
| 🟡 Should have | Écran de résultats | Affichage détaillé après la partie : classement, temps de survie de chaque joueur | Tous |
| 🟡 Should have | Rejouer | Possibilité de relancer une partie depuis la même room sans la recréer | Tous |
| 🟡 Should have | Chat dans la room | Envoi de messages texte entre joueurs dans le lobby et en spectateur | Tous |
| 🟢 Nice to have | Personnalisation du dinosaure | Choix de skin ou couleur pour son dinosaure | Joueur |
| 🟢 Nice to have | Animations et effets visuels | Effets de particules à l'élimination, transitions fluides | Tous |
| 🟢 Nice to have | Sons et musique | Effets sonores (saut, collision, victoire) et musique de fond | Tous |
| 🟢 Nice to have | Fonctionnalité IA | Intégration d'une fonctionnalité basée sur l'IA (voir section dédiée) | Tous |
| 🟢 Nice to have | Mode invité | Jouer sans créer de compte (pseudo temporaire) | Visiteur |
| 🟢 Nice to have | Responsive mobile | Contrôle tactile (tap pour sauter, swipe pour baisser) | Joueur mobile |
