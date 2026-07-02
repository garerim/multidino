# MultiDino - Modèle Physique de Données (MPD)

## SGBD : MySQL

## Script SQL

```sql
CREATE DATABASE IF NOT EXISTS multidino;
USE multidino;

-- ============================================
-- Table : utilisateur
-- ============================================
CREATE TABLE utilisateur (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    mot_de_passe VARCHAR(255) NOT NULL,
    pseudo VARCHAR(50) NOT NULL UNIQUE,
    avatar_url VARCHAR(500) DEFAULT NULL,
    date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_modification DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================
-- Table : room
-- ============================================
CREATE TABLE room (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(8) NOT NULL UNIQUE,
    statut ENUM('en_attente', 'en_cours', 'terminee') NOT NULL DEFAULT 'en_attente',
    nb_joueurs_max TINYINT NOT NULL DEFAULT 4,
    date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    hote_id INT NOT NULL,
    CONSTRAINT fk_room_hote FOREIGN KEY (hote_id) REFERENCES utilisateur(id)
) ENGINE=InnoDB;

-- ============================================
-- Table : room_joueur (association REJOINDRE)
-- ============================================
CREATE TABLE room_joueur (
    utilisateur_id INT NOT NULL,
    room_id INT NOT NULL,
    date_join DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (utilisateur_id, room_id),
    CONSTRAINT fk_rj_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateur(id),
    CONSTRAINT fk_rj_room FOREIGN KEY (room_id) REFERENCES room(id)
) ENGINE=InnoDB;

-- ============================================
-- Table : partie
-- ============================================
CREATE TABLE partie (
    id INT AUTO_INCREMENT PRIMARY KEY,
    date_debut DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_fin DATETIME DEFAULT NULL,
    vitesse_finale DECIMAL(5,2) DEFAULT NULL,
    room_id INT NOT NULL,
    gagnant_id INT DEFAULT NULL,
    CONSTRAINT fk_partie_room FOREIGN KEY (room_id) REFERENCES room(id),
    CONSTRAINT fk_partie_gagnant FOREIGN KEY (gagnant_id) REFERENCES utilisateur(id)
) ENGINE=InnoDB;

-- ============================================
-- Table : participation (association PARTICIPER)
-- ============================================
CREATE TABLE participation (
    utilisateur_id INT NOT NULL,
    partie_id INT NOT NULL,
    temps_survie INT NOT NULL DEFAULT 0 COMMENT 'en millisecondes',
    classement TINYINT NOT NULL,
    est_gagnant TINYINT(1) NOT NULL DEFAULT 0,
    PRIMARY KEY (utilisateur_id, partie_id),
    CONSTRAINT fk_participation_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateur(id),
    CONSTRAINT fk_participation_partie FOREIGN KEY (partie_id) REFERENCES partie(id)
) ENGINE=InnoDB;

-- ============================================
-- Table : message
-- ============================================
CREATE TABLE message (
    id INT AUTO_INCREMENT PRIMARY KEY,
    contenu VARCHAR(500) NOT NULL,
    date_envoi DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    utilisateur_id INT NOT NULL,
    room_id INT NOT NULL,
    CONSTRAINT fk_message_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateur(id),
    CONSTRAINT fk_message_room FOREIGN KEY (room_id) REFERENCES room(id)
) ENGINE=InnoDB;

-- ============================================
-- Index pour les requêtes fréquentes
-- ============================================

-- Leaderboard global (classement par victoires)
CREATE INDEX idx_participation_gagnant ON participation(est_gagnant);

-- Recherche de room par code
CREATE INDEX idx_room_code ON room(code);

-- Historique des parties d'un joueur
CREATE INDEX idx_participation_utilisateur ON participation(utilisateur_id);

-- Parties d'une room
CREATE INDEX idx_partie_room ON partie(room_id);

-- Messages d'une room (chat)
CREATE INDEX idx_message_room ON message(room_id, date_envoi);
```

## Requêtes utiles

### Leaderboard global (top 10 par victoires)

```sql
SELECT
    u.pseudo,
    u.avatar_url,
    COUNT(p.partie_id) AS victoires
FROM utilisateur u
JOIN participation p ON u.id = p.utilisateur_id
WHERE p.est_gagnant = 1
GROUP BY u.id
ORDER BY victoires DESC
LIMIT 10;
```

### Statistiques d'un joueur

```sql
SELECT
    u.pseudo,
    COUNT(p.partie_id) AS parties_jouees,
    SUM(p.est_gagnant) AS victoires,
    ROUND(SUM(p.est_gagnant) / COUNT(p.partie_id) * 100, 1) AS winrate,
    MAX(p.temps_survie) AS meilleur_temps_survie
FROM utilisateur u
JOIN participation p ON u.id = p.utilisateur_id
WHERE u.id = ?
GROUP BY u.id;
```
