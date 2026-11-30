-- Données de démonstration AtlasDC (site fictif, Casablanca)

CREATE SEQUENCE work_order_ref_seq START 200;

INSERT INTO users (email, password_hash, full_name, active) VALUES
    ('technicien2@atlasmaint.local', '$2a$10$S0ZL6wpbI7yYGIkjwgPcO.RYNBN5ZeyVZItSdI8bkPW/S85xyE8a6', 'Youssef Technicien', TRUE);
INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u, roles r
WHERE u.email = 'technicien2@atlasmaint.local' AND r.code = 'TECHNICIAN';

UPDATE users SET full_name = 'Karim Technicien' WHERE email = 'technicien@atlasmaint.local';
UPDATE users SET full_name = 'Sara Responsable' WHERE email = 'responsable@atlasmaint.local';
UPDATE users SET full_name = 'Nadia Direction' WHERE email = 'direction@atlasmaint.local';

INSERT INTO sites (code, name, city) VALUES ('ATLASDC', 'AtlasDC - Data center Tier III', 'Casablanca');

INSERT INTO zones (site_id, code, name, kind)
SELECT s.id, z.code, z.name, z.kind FROM sites s,
(VALUES
    ('SI1',  'Salle informatique 1', 'IT_ROOM'),
    ('SI2',  'Salle informatique 2', 'IT_ROOM'),
    ('ELEC', 'Local électrique',     'ELECTRICAL'),
    ('GE',   'Zone groupes électrogènes', 'POWER_GENERATION'),
    ('TOIT', 'Toiture technique',    'COOLING')
) AS z(code, name, kind)
WHERE s.code = 'ATLASDC';

INSERT INTO equipment_models (manufacturer, reference, category) VALUES
    ('Vertiv', 'Liebert CRV', 'CRAH'),
    ('APC', 'Symmetra PX', 'UPS'),
    ('Caterpillar', 'C32', 'GENSET'),
    ('Carrier', 'AquaForce 30XA', 'CHILLER');

INSERT INTO redundancy_groups (code, name, mode, required_count, zone_id, description)
SELECT g.code, g.name, g.mode, g.req, z.id, g.descr FROM
(VALUES
    ('CRAH-SI2', 'Climatisation salle info 2', 'N_PLUS_1', 5, 'SI2',  'Six CRAH installés, cinq nécessaires pour la charge thermique'),
    ('CRAH-SI1', 'Climatisation salle info 1', 'N_PLUS_1', 3, 'SI1',  'Quatre CRAH installés, trois nécessaires'),
    ('UPS-2N',   'Onduleurs chaînes A/B',      'TWO_N',    1, 'ELEC', 'Deux chaînes indépendantes, une seule suffit à porter la charge'),
    ('GE-N1',    'Groupes électrogènes',       'N_PLUS_1', 2, 'GE',   'Trois groupes, deux nécessaires en cas de coupure réseau'),
    ('CHL-N1',   'Groupes froids',             'N_PLUS_1', 2, 'TOIT', 'Trois groupes froids, deux nécessaires')
) AS g(code, name, mode, req, zone, descr)
JOIN zones z ON z.code = g.zone;

INSERT INTO equipments (code, name, zone_id, model_id, redundancy_group_id, status, criticality, serial_number, commissioned_on)
SELECT e.code, e.name, z.id, m.id, g.id, e.status, e.crit, e.serial, e.since::date FROM
(VALUES
    ('CRAH-11', 'CRAH salle info 2 #11', 'SI2', 'Liebert CRV', 'CRAH-SI2', 'OPERATIONAL', 'HIGH', 'LCRV-21011', '2021-03-15'),
    ('CRAH-12', 'CRAH salle info 2 #12', 'SI2', 'Liebert CRV', 'CRAH-SI2', 'OPERATIONAL', 'HIGH', 'LCRV-21012', '2021-03-15'),
    ('CRAH-13', 'CRAH salle info 2 #13', 'SI2', 'Liebert CRV', 'CRAH-SI2', 'OPERATIONAL', 'HIGH', 'LCRV-21013', '2021-03-15'),
    ('CRAH-14', 'CRAH salle info 2 #14', 'SI2', 'Liebert CRV', 'CRAH-SI2', 'OPERATIONAL', 'HIGH', 'LCRV-21014', '2021-03-15'),
    ('CRAH-15', 'CRAH salle info 2 #15', 'SI2', 'Liebert CRV', 'CRAH-SI2', 'OPERATIONAL', 'HIGH', 'LCRV-21015', '2021-03-15'),
    ('CRAH-16', 'CRAH salle info 2 #16', 'SI2', 'Liebert CRV', 'CRAH-SI2', 'OPERATIONAL', 'HIGH', 'LCRV-21016', '2022-01-10'),
    ('CRAH-01', 'CRAH salle info 1 #01', 'SI1', 'Liebert CRV', 'CRAH-SI1', 'OPERATIONAL', 'HIGH', 'LCRV-19001', '2019-06-01'),
    ('CRAH-02', 'CRAH salle info 1 #02', 'SI1', 'Liebert CRV', 'CRAH-SI1', 'OPERATIONAL', 'HIGH', 'LCRV-19002', '2019-06-01'),
    ('CRAH-03', 'CRAH salle info 1 #03', 'SI1', 'Liebert CRV', 'CRAH-SI1', 'OPERATIONAL', 'HIGH', 'LCRV-19003', '2019-06-01'),
    ('CRAH-04', 'CRAH salle info 1 #04', 'SI1', 'Liebert CRV', 'CRAH-SI1', 'OUT_OF_SERVICE', 'HIGH', 'LCRV-19004', '2019-06-01'),
    ('UPS-A1',  'Onduleur chaîne A',     'ELEC', 'Symmetra PX', 'UPS-2N', 'OPERATIONAL', 'CRITICAL', 'SYPX-A1-2020', '2020-02-20'),
    ('UPS-B1',  'Onduleur chaîne B',     'ELEC', 'Symmetra PX', 'UPS-2N', 'OPERATIONAL', 'CRITICAL', 'SYPX-B1-2020', '2020-02-20'),
    ('GE-01',   'Groupe électrogène 1',  'GE',   'C32',         'GE-N1',  'OPERATIONAL', 'CRITICAL', 'CAT32-0001', '2019-01-12'),
    ('GE-02',   'Groupe électrogène 2',  'GE',   'C32',         'GE-N1',  'OPERATIONAL', 'CRITICAL', 'CAT32-0002', '2019-01-12'),
    ('GE-03',   'Groupe électrogène 3',  'GE',   'C32',         'GE-N1',  'OPERATIONAL', 'CRITICAL', 'CAT32-0003', '2019-01-12'),
    ('CHL-01',  'Groupe froid 1',        'TOIT', 'AquaForce 30XA', 'CHL-N1', 'OPERATIONAL', 'HIGH', 'AQF-30XA-01', '2019-05-05'),
    ('CHL-02',  'Groupe froid 2',        'TOIT', 'AquaForce 30XA', 'CHL-N1', 'OPERATIONAL', 'HIGH', 'AQF-30XA-02', '2019-05-05'),
    ('CHL-03',  'Groupe froid 3',        'TOIT', 'AquaForce 30XA', 'CHL-N1', 'OPERATIONAL', 'HIGH', 'AQF-30XA-03', '2019-05-05')
) AS e(code, name, zone, model, grp, status, crit, serial, since)
JOIN zones z ON z.code = e.zone
JOIN equipment_models m ON m.reference = e.model
JOIN redundancy_groups g ON g.code = e.grp;

INSERT INTO failure_codes (code, label, category) VALUES
    ('CLIM-FILTRE', 'Filtre encrassé / perte de charge',           'COOLING'),
    ('CLIM-VENTIL', 'Défaut ventilateur EC',                       'COOLING'),
    ('CLIM-SONDE',  'Dérive ou panne de sonde de température',     'COOLING'),
    ('CLIM-VANNE',  'Vanne eau glacée bloquée',                    'COOLING'),
    ('CLIM-FUITE',  'Fuite d''eau / détection fuite',               'COOLING'),
    ('FROID-HP',    'Haute pression circuit frigorifique',          'COOLING'),
    ('UPS-BATT',    'Batterie dégradée / autonomie insuffisante',   'POWER'),
    ('UPS-BYPASS',  'Basculement bypass intempestif',               'POWER'),
    ('UPS-MODULE',  'Module de puissance en défaut',                'POWER'),
    ('GE-DEMAR',    'Défaut de démarrage',                          'POWER'),
    ('GE-CARBU',    'Problème d''alimentation carburant',           'POWER'),
    ('ELEC-DISJ',   'Disjoncteur déclenché',                        'POWER'),
    ('AUTRE',       'Autre cause (préciser dans le rapport)',       'OTHER');

INSERT INTO spare_parts (reference, name, model_id, unit_cost, quantity_on_hand, min_quantity)
SELECT p.ref, p.name, m.id, p.cost, p.qty, p.min FROM
(VALUES
    ('FIL-CRV-G4',    'Filtre G4 Liebert CRV',          'Liebert CRV',    450.00, 12, 6),
    ('VENT-EC-CRV',   'Ventilateur EC Liebert CRV',     'Liebert CRV',   8900.00,  2, 1),
    ('SONDE-T-CRV',   'Sonde température reprise CRV',  'Liebert CRV',    650.00,  4, 2),
    ('BATT-SYPX',     'Module batterie Symmetra PX',    'Symmetra PX',   4200.00,  6, 4),
    ('MOD-PWR-SYPX',  'Module de puissance Symmetra PX','Symmetra PX',  15500.00,  1, 1),
    ('FILT-HUILE-C32','Filtre à huile CAT C32',         'C32',            320.00,  3, 4),
    ('BATT-DEM-C32',  'Batterie de démarrage 24 V',     'C32',           1900.00,  2, 2),
    ('COURROIE-30XA', 'Courroie ventilateur 30XA',      'AquaForce 30XA', 540.00,  5, 2)
) AS p(ref, name, model, cost, qty, min)
JOIN equipment_models m ON m.reference = p.model;

INSERT INTO maintenance_plans (equipment_id, title, periodicity_days, next_due_date, requires_outage)
SELECT e.id, p.title, p.days, CURRENT_DATE + p.offset_days, p.outage FROM
(VALUES
    ('CRAH-13', 'Remplacement filtres G4',              90,  -1, TRUE),
    ('CRAH-15', 'Remplacement filtres G4',              90,  12, TRUE),
    ('CRAH-01', 'Remplacement filtres G4',              90,  25, TRUE),
    ('UPS-A1',  'Contrôle batteries trimestriel',       90,  40, FALSE),
    ('UPS-B1',  'Contrôle batteries trimestriel',       90,  41, FALSE),
    ('GE-01',   'Essai mensuel en charge',              30,   0, FALSE),
    ('GE-02',   'Essai mensuel en charge',              30,   3, FALSE),
    ('GE-03',   'Essai mensuel en charge',              30,   5, FALSE),
    ('CHL-01',  'Maintenance semestrielle groupe froid',180, 60, TRUE)
) AS p(code, title, days, offset_days, outage)
JOIN equipments e ON e.code = p.code;

INSERT INTO work_orders (reference, equipment_id, type, priority, status, title, description, requires_outage, assignee_id, created_by_id, planned_start, planned_end, created_at)
SELECT w.ref, e.id, w.type, w.prio, w.status, w.title, w.descr, w.outage,
       (SELECT id FROM users WHERE email = w.assignee),
       (SELECT id FROM users WHERE email = 'responsable@atlasmaint.local'),
       NOW() + (w.start_h || ' hours')::interval, NOW() + (w.end_h || ' hours')::interval,
       NOW() - INTERVAL '2 hours'
FROM (VALUES
    ('OT-2026-0142', 'CRAH-12', 'CORRECTIVE', 'HIGH',     'ASSIGNED', 'Alarme température élevée', 'Alarme haute température de reprise, débit d''air insuffisant constaté en face avant.', TRUE,  'technicien@atlasmaint.local',  1, 4),
    ('OT-2026-0143', 'CRAH-14', 'PREVENTIVE', 'MEDIUM',   'ASSIGNED', 'Remplacement filtres G4', 'Remplacement préventif des filtres G4 (perte de charge élevée).', TRUE,  'technicien2@atlasmaint.local', 2, 5),
    ('OT-2026-0144', 'GE-02',   'CORRECTIVE', 'CRITICAL', 'CREATED',  'Défaut de démarrage', 'Échec de démarrage lors de l''essai mensuel, alarme batterie faible.', TRUE,  NULL, 24, 28),
    ('OT-2026-0145', 'CRAH-04', 'CORRECTIVE', 'HIGH',     'CREATED',  'Ventilateur EC hors service', 'CRAH-04 à l''arrêt, ventilateur EC en défaut.', TRUE, NULL, 6, 10)
) AS w(ref, code, type, prio, status, title, descr, outage, assignee, start_h, end_h)
JOIN equipments e ON e.code = w.code;
