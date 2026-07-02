# MultiDino - Choix de la Stack Technique

## Frontend

| Technologie | Rôle |
|---|---|
| **React** | Framework UI, gestion des vues (lobby, jeu, leaderboard) |
| **HTML Canvas** | Rendu du jeu (pistes, dinosaures, obstacles) |
| **Socket.io-client** | Communication temps réel avec le serveur |
| **React Router** | Navigation entre les pages |

### Justification

- React permet de structurer l'interface (lobby, profil, leaderboard) en composants réutilisables.
- Le Canvas HTML5 est adapté au rendu 2D performant du jeu (sprites, animations, obstacles).
- Socket.io-client s'intègre facilement dans un composant React pour la communication temps réel.

## Backend

| Technologie | Rôle |
|---|---|
| **Node.js + Express** | API REST (auth, rooms, stats, leaderboard) |
| **Socket.io** | Serveur WebSocket (logique de jeu temps réel) |
| **bcrypt** | Hashage des mots de passe |
| **jsonwebtoken (JWT)** | Authentification par token |
| **mysql2** | Driver MySQL pour Node.js |

### Justification

- Express est léger et adapté à une API REST simple.
- Socket.io gère la communication bidirectionnelle temps réel avec reconnexion automatique.
- JWT permet une authentification stateless adaptée aux WebSockets.

## Base de données

| Technologie | Rôle |
|---|---|
| **MySQL** | Stockage des données persistantes (utilisateurs, parties, scores) |

### Justification

- Données relationnelles bien structurées (utilisateurs, parties, participations).
- MySQL est robuste et bien supporté par l'écosystème Node.js.

## Architecture générale

```
┌──────────────┐       WebSocket (Socket.io)       ┌──────────────┐
│              │ ◄──────────────────────────────── │              │
│   Client     │                                    │   Serveur    │
│   React      │ ────────────────────────────────► │   Express    │
│   + Canvas   │       REST API (HTTP)              │   + Socket.io│
│              │                                    │              │
└──────────────┘                                    └──────┬───────┘
                                                           │
                                                           │ mysql2
                                                           ▼
                                                    ┌──────────────┐
                                                    │    MySQL      │
                                                    └──────────────┘
```

## Outils & Infrastructure

| Élément | Choix | Justification |
|---|---|---|
| Versioning | Git + GitHub | Suivi de version distribué, collaboration via pull requests, visibilité du projet pour le rendu |
| Déploiement frontend | Vercel | Déploiement automatique à chaque push, optimisé pour les apps React (build + CDN intégrés), plan gratuit suffisant |
| Déploiement backend | Railway | Hébergement Node.js simple avec support WebSocket, déploiement depuis GitHub, base MySQL intégrée disponible |
| Base de données | Railway MySQL | Hébergée sur la même plateforme que le backend, réduit la latence et simplifie la configuration réseau |
| Gestion de projet | Notion | Organisation des tâches, documentation partagée, suivi de l'avancement en équipe |

## Résumé

| Couche | Choix |
|---|---|
| Frontend | React + Canvas + Socket.io-client |
| Backend | Express + Socket.io + JWT |
| Base de données | MySQL |
| Communication | REST (CRUD) + WebSocket (jeu temps réel) |
| Hébergement | Vercel (front) + Railway (back + BDD) |
| Versioning | Git + GitHub |
| Gestion de projet | Notion |
