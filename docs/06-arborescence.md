# MultiDino - Arborescence

## Structure de navigation

```
Accueil (Landing page)
│
├── Connexion
│
├── Inscription
│
├── Lobby (authentifié)
│   ├── Créer une room
│   └── Rejoindre une room (saisie du code)
│
├── Room (salon d'attente)
│   ├── Liste des joueurs (temps réel)
│   ├── Chat
│   ├── Lancer la partie (hôte uniquement)
│   └── Quitter la room
│
├── Partie (jeu en cours)
│   ├── Écran splitté 4 pistes (Canvas)
│   ├── Mode spectateur (après élimination)
│   └── Écran de résultats (fin de partie)
│       ├── Classement & temps de survie
│       └── Rejouer / Retour au lobby
│
├── Leaderboard
│   └── Classement global par victoires
│
├── Profil
│   ├── Statistiques personnelles
│   └── Modifier pseudo / avatar
│
└── Déconnexion
```

## Flux de navigation principal

```
Accueil → Connexion → Lobby → Room → Partie → Résultats → Room / Lobby
                                 ↑                              │
                                 └──────────────────────────────┘
```
