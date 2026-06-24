-- Schema complet ft_matcha
-- Requetes SQL ecrites a la main (aucun ORM), conformement au sujet.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =========================================================
-- Utilisateurs
-- =========================================================
CREATE TABLE IF NOT EXISTS users (
    id                  SERIAL PRIMARY KEY,
    email               VARCHAR(255) UNIQUE NOT NULL,
    username            VARCHAR(50)  UNIQUE NOT NULL,
    last_name           VARCHAR(100) NOT NULL,
    first_name          VARCHAR(100) NOT NULL,
    password_hash       VARCHAR(255) NOT NULL,

    -- Profil
    gender              VARCHAR(20),                 -- male | female | non-binary | other
    sexual_preference   VARCHAR(20) DEFAULT 'both',  -- men | women | both | all
    biography           TEXT,
    birth_date          DATE,

    -- Localisation
    latitude            DOUBLE PRECISION,
    longitude           DOUBLE PRECISION,
    city                VARCHAR(120),
    neighborhood        VARCHAR(120),
    location_consent    BOOLEAN DEFAULT FALSE,       -- consentement GPS explicite (RGPD)

    -- Reputation / presence
    fame_rating         INTEGER DEFAULT 0,
    is_online           BOOLEAN DEFAULT FALSE,
    last_seen           TIMESTAMPTZ DEFAULT NOW(),

    -- Verification / securite
    is_verified         BOOLEAN DEFAULT FALSE,
    verification_token  VARCHAR(255),
    reset_token         VARCHAR(255),
    reset_token_expires TIMESTAMPTZ,

    profile_photo_id    INTEGER,                     -- FK ajoutee apres creation de photos

    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_location ON users (latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_users_fame ON users (fame_rating);

-- =========================================================
-- Photos (jusqu'a 5 par utilisateur)
-- =========================================================
CREATE TABLE IF NOT EXISTS photos (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    url         VARCHAR(255) NOT NULL,
    is_profile  BOOLEAN DEFAULT FALSE,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_photos_user ON photos (user_id);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'fk_users_profile_photo'
    ) THEN
        ALTER TABLE users
            ADD CONSTRAINT fk_users_profile_photo
            FOREIGN KEY (profile_photo_id) REFERENCES photos(id) ON DELETE SET NULL;
    END IF;
END$$;

-- =========================================================
-- Tags d'interet (reutilisables)
-- =========================================================
CREATE TABLE IF NOT EXISTS tags (
    id      SERIAL PRIMARY KEY,
    name    VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS user_tags (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tag_id  INTEGER NOT NULL REFERENCES tags(id)  ON DELETE CASCADE,
    PRIMARY KEY (user_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_user_tags_tag ON user_tags (tag_id);

-- =========================================================
-- Likes  (liker -> liked). Match = like reciproque.
-- =========================================================
CREATE TABLE IF NOT EXISTS likes (
    id          SERIAL PRIMARY KEY,
    liker_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    liked_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (liker_id, liked_id),
    CHECK (liker_id <> liked_id)
);

CREATE INDEX IF NOT EXISTS idx_likes_liked ON likes (liked_id);

-- =========================================================
-- Visites de profil (historique)
-- =========================================================
CREATE TABLE IF NOT EXISTS visits (
    id          SERIAL PRIMARY KEY,
    visitor_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    visited_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    CHECK (visitor_id <> visited_id)
);

CREATE INDEX IF NOT EXISTS idx_visits_visited ON visits (visited_id);

-- =========================================================
-- Blocages
-- =========================================================
CREATE TABLE IF NOT EXISTS blocks (
    id          SERIAL PRIMARY KEY,
    blocker_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    blocked_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (blocker_id, blocked_id),
    CHECK (blocker_id <> blocked_id)
);

-- =========================================================
-- Signalements (faux comptes)
-- =========================================================
CREATE TABLE IF NOT EXISTS reports (
    id           SERIAL PRIMARY KEY,
    reporter_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reported_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reason       VARCHAR(255),
    created_at   TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (reporter_id, reported_id),
    CHECK (reporter_id <> reported_id)
);

-- =========================================================
-- Messages (chat)
-- =========================================================
CREATE TABLE IF NOT EXISTS messages (
    id          SERIAL PRIMARY KEY,
    sender_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    receiver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content     TEXT NOT NULL,
    is_read     BOOLEAN DEFAULT FALSE,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_pair ON messages (sender_id, receiver_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages (receiver_id);

-- =========================================================
-- Notifications
-- type: like | view | message | match | unlike
-- =========================================================
CREATE TABLE IF NOT EXISTS notifications (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    from_user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    type        VARCHAR(20) NOT NULL,
    is_read     BOOLEAN DEFAULT FALSE,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications (user_id, is_read);
