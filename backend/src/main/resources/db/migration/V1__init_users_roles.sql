CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE roles (
    id          BIGSERIAL PRIMARY KEY,
    code        VARCHAR(64)  NOT NULL UNIQUE,
    label       VARCHAR(128) NOT NULL
);

CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    email           VARCHAR(180) NOT NULL UNIQUE,
    password_hash   VARCHAR(100) NOT NULL,
    full_name       VARCHAR(180) NOT NULL,
    active          BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE user_roles (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

INSERT INTO roles (code, label) VALUES
    ('TECHNICIAN', 'Technicien'),
    ('MAINTENANCE_MANAGER', 'Responsable maintenance'),
    ('ADMIN', 'Administrateur'),
    ('DIRECTION', 'Direction');

-- Mot de passe commun : AtlasMaint2026!
-- BCrypt $2a$10$...
INSERT INTO users (email, password_hash, full_name, active) VALUES
    ('admin@atlasmaint.local', '$2a$10$S0ZL6wpbI7yYGIkjwgPcO.RYNBN5ZeyVZItSdI8bkPW/S85xyE8a6', 'Administrateur Atlas', TRUE),
    ('responsable@atlasmaint.local', '$2a$10$S0ZL6wpbI7yYGIkjwgPcO.RYNBN5ZeyVZItSdI8bkPW/S85xyE8a6', 'Responsable Maintenance', TRUE),
    ('technicien@atlasmaint.local', '$2a$10$S0ZL6wpbI7yYGIkjwgPcO.RYNBN5ZeyVZItSdI8bkPW/S85xyE8a6', 'Technicien Terrain', TRUE),
    ('direction@atlasmaint.local', '$2a$10$S0ZL6wpbI7yYGIkjwgPcO.RYNBN5ZeyVZItSdI8bkPW/S85xyE8a6', 'Membre Direction', TRUE);

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u, roles r
WHERE u.email = 'admin@atlasmaint.local' AND r.code = 'ADMIN';

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u, roles r
WHERE u.email = 'responsable@atlasmaint.local' AND r.code = 'MAINTENANCE_MANAGER';

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u, roles r
WHERE u.email = 'technicien@atlasmaint.local' AND r.code = 'TECHNICIAN';

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u, roles r
WHERE u.email = 'direction@atlasmaint.local' AND r.code = 'DIRECTION';
