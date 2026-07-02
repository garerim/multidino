# MultiDino - Modèle Logique de Données (MLD)

## Règles de passage MCD → MLD

1. Chaque entité devient une table avec sa clé primaire.
2. Association (1,1) → la clé étrangère est placée du côté (1,1).
3. Association (n,n) → une table associative est créée.

## Tables

### utilisateur
- **id** (PK)
- email
- mot_de_passe
- pseudo
- avatar_url
- date_creation
- date_modification

### room
- **id** (PK)
- code
- statut
- nb_joueurs_max
- date_creation
- hote_id (FK → utilisateur.id)

> CREER (0,n)-(1,1) : la FK est du côté room (1,1).

### partie
- **id** (PK)
- date_debut
- date_fin
- vitesse_finale
- room_id (FK → room.id)
- gagnant_id (FK → utilisateur.id, nullable)

> LANCER (0,n)-(1,1) : la FK est du côté partie (1,1).
> gagnant_id est déduit de la participation avec est_gagnant = true.

### participation (table associative)
- **utilisateur_id** (PK, FK → utilisateur.id)
- **partie_id** (PK, FK → partie.id)
- temps_survie
- classement
- est_gagnant

> PARTICIPER (n,n) : table associative avec clé primaire composite.

### room_joueur (table associative)
- **utilisateur_id** (PK, FK → utilisateur.id)
- **room_id** (PK, FK → room.id)
- date_join

> REJOINDRE (n,n) : table associative avec clé primaire composite.

### message
- **id** (PK)
- contenu
- date_envoi
- utilisateur_id (FK → utilisateur.id)
- room_id (FK → room.id)

> ENVOYER (1,1)-(0,n) : un message est envoyé par 1 utilisateur dans 1 room. Les deux FK sont du côté message.

## Schéma MLD

```
utilisateur (id, email, mot_de_passe, pseudo, avatar_url, date_creation, date_modification)

room (id, code, statut, nb_joueurs_max, date_creation, #hote_id)

partie (id, date_debut, date_fin, vitesse_finale, #room_id, #gagnant_id)

participation (#utilisateur_id, #partie_id, temps_survie, classement, est_gagnant)

room_joueur (#utilisateur_id, #room_id, date_join)

message (id, contenu, date_envoi, #utilisateur_id, #room_id)
```