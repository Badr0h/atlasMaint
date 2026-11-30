-- Schéma en étoile exposé à Power BI (lecture seule) et réutilisé par /api/kpis.

CREATE VIEW v_dim_equipment AS
SELECT e.id AS equipment_id, e.code, e.name, e.status, e.criticality, e.serial_number, e.commissioned_on,
       z.code AS zone_code, z.name AS zone_name, s.code AS site_code, s.name AS site_name,
       m.manufacturer, m.reference AS model_reference, m.category AS model_category,
       e.redundancy_group_id, g.code AS redundancy_group_code
FROM equipments e
JOIN zones z ON z.id = e.zone_id
JOIN sites s ON s.id = z.site_id
JOIN equipment_models m ON m.id = e.model_id
LEFT JOIN redundancy_groups g ON g.id = e.redundancy_group_id;

CREATE VIEW v_dim_date AS
SELECT d::date AS date_key,
       EXTRACT(YEAR FROM d)::int AS year,
       EXTRACT(QUARTER FROM d)::int AS quarter,
       EXTRACT(MONTH FROM d)::int AS month,
       (ARRAY['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre',
              'Novembre', 'Décembre'])[EXTRACT(MONTH FROM d)::int] AS month_name,
       to_char(d, 'YYYY-MM') AS year_month,
       EXTRACT(WEEK FROM d)::int AS iso_week,
       EXTRACT(ISODOW FROM d)::int AS day_of_week
FROM generate_series(DATE '2025-01-01', DATE '2027-12-31', INTERVAL '1 day') AS d;

CREATE VIEW v_dim_technician AS
SELECT u.id AS technician_id, u.full_name, u.email, u.active
FROM users u
WHERE EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id
              WHERE ur.user_id = u.id AND r.code = 'TECHNICIAN');

CREATE VIEW v_dim_failure_type AS
SELECT id AS failure_code_id, code, label, category FROM failure_codes;

CREATE VIEW v_dim_redundancy_group AS
SELECT g.id AS redundancy_group_id, g.code, g.name, g.mode, g.required_count,
       (SELECT count(*) FROM equipments e WHERE e.redundancy_group_id = g.id) AS installed_count,
       z.code AS zone_code, z.name AS zone_name
FROM redundancy_groups g LEFT JOIN zones z ON z.id = g.zone_id;

CREATE VIEW v_fact_interventions AS
SELECT i.id AS intervention_id, wo.id AS work_order_id, wo.reference, wo.equipment_id, wo.type, wo.priority,
       wo.requires_outage, wo.guard_verdict, i.technician_id, i.failure_code_id,
       i.started_at, i.ended_at, i.started_at::date AS date_key,
       round((EXTRACT(EPOCH FROM (i.ended_at - i.started_at)) / 3600)::numeric, 2) AS duration_hours,
       i.labor_hours, i.labor_cost, i.parts_cost, i.labor_cost + i.parts_cost AS total_cost
FROM interventions i JOIN work_orders wo ON wo.id = i.work_order_id
WHERE wo.status = 'DONE';

CREATE VIEW v_fact_failures AS
SELECT wo.id AS work_order_id, wo.reference, wo.equipment_id, i.failure_code_id,
       wo.created_at AS failure_at, wo.created_at::date AS date_key,
       round((EXTRACT(EPOCH FROM (wo.closed_at - wo.created_at)) / 3600)::numeric, 2) AS repair_hours
FROM work_orders wo JOIN interventions i ON i.work_order_id = wo.id
WHERE wo.type = 'CORRECTIVE' AND wo.status = 'DONE';

CREATE VIEW v_fact_parts_consumption AS
SELECT sm.id AS movement_id, sm.work_order_id, wo.equipment_id, sm.part_id, sp.reference AS part_reference,
       sp.name AS part_name, sm.quantity, sm.unit_cost, sm.quantity * sm.unit_cost AS amount,
       sm.created_at, sm.created_at::date AS date_key
FROM stock_movements sm
JOIN spare_parts sp ON sp.id = sm.part_id
LEFT JOIN work_orders wo ON wo.id = sm.work_order_id
WHERE sm.direction = 'OUT';

CREATE VIEW v_fact_degraded_redundancy AS
SELECT rp.id AS period_id, rp.group_id AS redundancy_group_id, rp.state, rp.started_at,
       COALESCE(rp.ended_at, NOW()) AS ended_at, rp.started_at::date AS date_key,
       round((EXTRACT(EPOCH FROM (COALESCE(rp.ended_at, NOW()) - rp.started_at)) / 3600)::numeric, 2) AS hours
FROM redundancy_periods rp
WHERE rp.state IN ('ORANGE', 'ROUGE');

CREATE VIEW v_fact_overrides AS
SELECT ro.id AS override_id, ro.work_order_id, wo.reference, wo.equipment_id, e.redundancy_group_id,
       ro.manager_id, u.full_name AS manager_name, ro.verdict, ro.justification,
       ro.created_at, ro.created_at::date AS date_key
FROM redundancy_overrides ro
JOIN work_orders wo ON wo.id = ro.work_order_id
JOIN equipments e ON e.id = wo.equipment_id
JOIN users u ON u.id = ro.manager_id;

-- Compte Power BI en lecture seule sur les vues (ignoré si l'utilisateur Flyway n'a pas CREATEROLE)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'atlas_bi') THEN
        CREATE ROLE atlas_bi LOGIN PASSWORD 'AtlasBI2026!';
    END IF;
    GRANT USAGE ON SCHEMA public TO atlas_bi;
    GRANT SELECT ON v_dim_equipment, v_dim_date, v_dim_technician, v_dim_failure_type, v_dim_redundancy_group,
        v_fact_interventions, v_fact_failures, v_fact_parts_consumption, v_fact_degraded_redundancy,
        v_fact_overrides TO atlas_bi;
EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'Rôle atlas_bi non créé : privilèges insuffisants';
END $$;
