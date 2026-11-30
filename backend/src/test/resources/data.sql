CREATE SEQUENCE IF NOT EXISTS work_order_ref_seq START WITH 200;

INSERT INTO roles (code, label) VALUES
    ('TECHNICIAN', 'Technicien'),
    ('MAINTENANCE_MANAGER', 'Responsable maintenance'),
    ('ADMIN', 'Administrateur'),
    ('DIRECTION', 'Direction');

-- Mot de passe commun : AtlasMaint2026!
INSERT INTO users (email, password_hash, full_name, active, created_at) VALUES
    ('admin@atlasmaint.local', '$2a$10$S0ZL6wpbI7yYGIkjwgPcO.RYNBN5ZeyVZItSdI8bkPW/S85xyE8a6', 'Administrateur Atlas', TRUE, CURRENT_TIMESTAMP),
    ('responsable@atlasmaint.local', '$2a$10$S0ZL6wpbI7yYGIkjwgPcO.RYNBN5ZeyVZItSdI8bkPW/S85xyE8a6', 'Sara Responsable', TRUE, CURRENT_TIMESTAMP),
    ('technicien@atlasmaint.local', '$2a$10$S0ZL6wpbI7yYGIkjwgPcO.RYNBN5ZeyVZItSdI8bkPW/S85xyE8a6', 'Karim Technicien', TRUE, CURRENT_TIMESTAMP),
    ('direction@atlasmaint.local', '$2a$10$S0ZL6wpbI7yYGIkjwgPcO.RYNBN5ZeyVZItSdI8bkPW/S85xyE8a6', 'Nadia Direction', TRUE, CURRENT_TIMESTAMP);

INSERT INTO user_roles (user_id, role_id) SELECT u.id, r.id FROM users u, roles r WHERE u.email = 'admin@atlasmaint.local' AND r.code = 'ADMIN';
INSERT INTO user_roles (user_id, role_id) SELECT u.id, r.id FROM users u, roles r WHERE u.email = 'responsable@atlasmaint.local' AND r.code = 'MAINTENANCE_MANAGER';
INSERT INTO user_roles (user_id, role_id) SELECT u.id, r.id FROM users u, roles r WHERE u.email = 'technicien@atlasmaint.local' AND r.code = 'TECHNICIAN';
INSERT INTO user_roles (user_id, role_id) SELECT u.id, r.id FROM users u, roles r WHERE u.email = 'direction@atlasmaint.local' AND r.code = 'DIRECTION';

INSERT INTO sites (code, name, city) VALUES ('ATLASDC', 'AtlasDC', 'Casablanca');
INSERT INTO zones (site_id, code, name, kind) SELECT id, 'SI2', 'Salle informatique 2', 'IT_ROOM' FROM sites;
INSERT INTO equipment_models (manufacturer, reference, category) VALUES ('Vertiv', 'Liebert CRV', 'CRAH');
INSERT INTO redundancy_groups (code, name, mode, required_count, zone_id) SELECT 'CRAH-SI2', 'Climatisation SI2', 'N_PLUS_1', 2, id FROM zones;
INSERT INTO equipments (code, name, zone_id, model_id, redundancy_group_id, status, criticality)
SELECT c.code, c.code, z.id, m.id, g.id, 'OPERATIONAL', 'HIGH'
FROM (VALUES ('CRAH-11'), ('CRAH-12'), ('CRAH-13')) AS c(code), zones z, equipment_models m, redundancy_groups g;

INSERT INTO equipments (code, name, zone_id, model_id, status, criticality)
SELECT 'CRAH-90', 'CRAH hors groupe', z.id, m.id, 'OPERATIONAL', 'MEDIUM' FROM zones z, equipment_models m;
INSERT INTO failure_codes (code, label, category) VALUES ('CLIM-VENTIL', 'Défaut ventilateur EC', 'COOLING');
INSERT INTO spare_parts (reference, name, model_id, unit_cost, quantity_on_hand, min_quantity)
SELECT 'VENT-EC-CRV', 'Ventilateur EC', id, 8900.00, 2, 1 FROM equipment_models;
