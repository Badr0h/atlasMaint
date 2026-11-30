-- Historique fictif mai -> novembre 2026 pour alimenter MTBF / MTTR / disponibilité et les tableaux de bord.
-- Graine fixe : deux bases recréées produisent exactement le même historique.

DO $$
DECLARE
    win_start  TIMESTAMPTZ := TIMESTAMPTZ '2026-05-01 08:00:00+00';
    win_end    TIMESTAMPTZ := TIMESTAMPTZ '2026-11-25 18:00:00+00';
    rate       NUMERIC := 250;
    seq        INT := 0;
    techs      BIGINT[];
    manager    BIGINT;
    pool       BIGINT[];
    pick       BIGINT;
    fc_code    TEXT;
    p          RECORD;
    e          RECORD;
    part_id    BIGINT;
    d          DATE;
    t0         TIMESTAMPTZ;
    t1         TIMESTAMPTZ;
    hours      NUMERIC;
    parts      NUMERIC;
    wo_id      BIGINT;
    fc_id      BIGINT;
    codes      TEXT[];
    installed  INT;
    verdict    TEXT;
    i          INT;
BEGIN
    PERFORM setseed(0.42);

    SELECT array_agg(u.id ORDER BY u.id) INTO techs
    FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id
    WHERE r.code = 'TECHNICIAN';
    SELECT id INTO manager FROM users WHERE email = 'responsable@atlasmaint.local';

    -- 1. Préventif : une exécution par échéance passée de chaque plan
    FOR p IN
        SELECT mp.*, m.category FROM maintenance_plans mp
        JOIN equipments eq ON eq.id = mp.equipment_id
        JOIN equipment_models m ON m.id = eq.model_id
    LOOP
        d := p.next_due_date - p.periodicity_days;
        WHILE d >= win_start::date LOOP
            seq := seq + 1;
            t0 := d + TIME '08:30' + (floor(random() * 4) || ' hours')::interval;
            hours := CASE p.category WHEN 'CRAH' THEN 0.75 WHEN 'UPS' THEN 2 WHEN 'GENSET' THEN 1 ELSE 3 END;
            t1 := t0 + (hours || ' hours')::interval;
            parts := CASE WHEN p.category = 'CRAH' THEN 4 * 450 ELSE 0 END;

            INSERT INTO work_orders (reference, equipment_id, type, priority, status, title, requires_outage,
                                     assignee_id, created_by_id, plan_id, planned_start, planned_end, guard_verdict,
                                     created_at, started_at, closed_at)
            VALUES ('OT-2026-H' || lpad(seq::text, 3, '0'), p.equipment_id, 'PREVENTIVE', 'MEDIUM', 'DONE', p.title,
                    p.requires_outage, techs[1 + (seq % array_length(techs, 1))], manager, p.id, t0, t1,
                    CASE WHEN p.requires_outage THEN 'ORANGE' ELSE 'VERT' END, t0 - INTERVAL '3 days', t0, t1)
            RETURNING id INTO wo_id;

            INSERT INTO interventions (work_order_id, technician_id, started_at, ended_at, labor_hours, labor_cost,
                                       parts_cost, report)
            VALUES (wo_id, techs[1 + (seq % array_length(techs, 1))], t0, t1, hours, hours * rate, parts,
                    p.title || ' réalisé selon la gamme, aucune anomalie bloquante.');

            IF p.category = 'CRAH' THEN
                INSERT INTO stock_movements (part_id, work_order_id, direction, quantity, unit_cost, user_id, created_at)
                SELECT sp.id, wo_id, 'OUT', 4, sp.unit_cost, techs[1], t1 FROM spare_parts sp
                WHERE sp.reference = 'FIL-CRV-G4';
            END IF;

            d := d - p.periodicity_days;
        END LOOP;
    END LOOP;

    -- 2. Correctif : 45 pannes, CRAH-12 et GE-02 sur-représentés (équipements « à problèmes » de la démo)
    SELECT array_agg(id) INTO pool FROM equipments;
    pool := pool || ARRAY(SELECT id FROM equipments WHERE code IN ('CRAH-12', 'CRAH-12', 'GE-02', 'UPS-A1'))
                 || ARRAY(SELECT id FROM equipments WHERE code IN ('CRAH-12', 'GE-02'));

    FOR i IN 1..45 LOOP
        -- index tiré hors du WHERE : random() y serait réévalué pour chaque ligne
        pick := pool[1 + floor(random() * array_length(pool, 1))::int];
        SELECT eq.*, m.category, m.id AS mid INTO e
        FROM equipments eq JOIN equipment_models m ON m.id = eq.model_id
        WHERE eq.id = pick;

        codes := CASE e.category
            WHEN 'CRAH'    THEN ARRAY['CLIM-FILTRE', 'CLIM-VENTIL', 'CLIM-VENTIL', 'CLIM-SONDE', 'CLIM-VANNE', 'CLIM-FUITE']
            WHEN 'CHILLER' THEN ARRAY['FROID-HP', 'FROID-HP', 'CLIM-FUITE']
            WHEN 'UPS'     THEN ARRAY['UPS-BATT', 'UPS-BYPASS', 'UPS-MODULE', 'ELEC-DISJ']
            ELSE                ARRAY['GE-DEMAR', 'GE-DEMAR', 'GE-CARBU', 'ELEC-DISJ'] END;
        fc_code := codes[1 + floor(random() * array_length(codes, 1))::int];
        SELECT id INTO fc_id FROM failure_codes WHERE code = fc_code;

        t0 := win_start + random() * (win_end - win_start);
        hours := round((CASE e.category WHEN 'CRAH' THEN 1 + random() * 3 WHEN 'UPS' THEN 2 + random() * 4
                        WHEN 'GENSET' THEN 2 + random() * 6 ELSE 3 + random() * 7 END)::numeric, 2);
        t1 := t0 + INTERVAL '30 minutes' + (hours || ' hours')::interval;
        parts := 0;
        part_id := NULL;
        IF random() < 0.5 THEN
            SELECT id, unit_cost INTO part_id, parts FROM spare_parts WHERE model_id = e.mid ORDER BY random() LIMIT 1;
            parts := coalesce(parts, 0);
        END IF;

        SELECT count(*) INTO installed FROM equipments WHERE redundancy_group_id = e.redundancy_group_id;
        SELECT CASE WHEN installed - 1 > g.required_count THEN 'VERT'
                    WHEN installed - 1 = g.required_count THEN 'ORANGE' ELSE 'ROUGE' END
        INTO verdict FROM redundancy_groups g WHERE g.id = e.redundancy_group_id;

        seq := seq + 1;
        INSERT INTO work_orders (reference, equipment_id, type, priority, status, title, requires_outage, assignee_id,
                                 created_by_id, guard_verdict, created_at, started_at, closed_at)
        VALUES ('OT-2026-H' || lpad(seq::text, 3, '0'), e.id, 'CORRECTIVE',
                (ARRAY['MEDIUM', 'HIGH', 'HIGH', 'CRITICAL'])[1 + floor(random() * 4)::int], 'DONE',
                'Panne ' || e.code || ' - ' || (SELECT label FROM failure_codes WHERE id = fc_id), TRUE,
                techs[1 + (seq % array_length(techs, 1))], manager, verdict, t0, t0 + INTERVAL '30 minutes', t1)
        RETURNING id INTO wo_id;

        INSERT INTO interventions (work_order_id, technician_id, failure_code_id, started_at, ended_at, labor_hours,
                                   labor_cost, parts_cost, report)
        VALUES (wo_id, techs[1 + (seq % array_length(techs, 1))], fc_id, t0 + INTERVAL '30 minutes', t1, hours,
                hours * rate, parts, 'Diagnostic et remise en service de ' || e.code || '.');

        IF part_id IS NOT NULL THEN
            INSERT INTO stock_movements (part_id, work_order_id, direction, quantity, unit_cost, user_id, created_at)
            VALUES (part_id, wo_id, 'OUT', 1, parts, techs[1], t1);
        END IF;

        IF verdict IN ('ORANGE', 'ROUGE') THEN
            INSERT INTO redundancy_periods (group_id, state, started_at, ended_at)
            VALUES (e.redundancy_group_id, verdict, t0, t1);
        END IF;
    END LOOP;

    -- 3. Périodes ORANGE issues des préventifs avec arrêt
    INSERT INTO redundancy_periods (group_id, state, started_at, ended_at)
    SELECT eq.redundancy_group_id, 'ORANGE', wo.started_at, wo.closed_at
    FROM work_orders wo JOIN equipments eq ON eq.id = wo.equipment_id
    WHERE wo.reference LIKE 'OT-2026-H%' AND wo.type = 'PREVENTIVE' AND wo.requires_outage;
END $$;

-- 4. Trois dérogations ROUGE accordées par le responsable (pannes concomitantes)
WITH scenario(ref, code, at, hours, fc, justification) AS (VALUES
    ('OT-2026-H901', 'CRAH-13', TIMESTAMPTZ '2026-06-18 14:10:00+00', 3.5, 'CLIM-VENTIL',
     'CRAH-12 déjà en panne, CRAH-13 en défaut ventilateur : charge SI2 réduite, intervention immédiate validée.'),
    ('OT-2026-H902', 'GE-03',   TIMESTAMPTZ '2026-08-04 09:00:00+00', 5.0, 'GE-CARBU',
     'GE-02 indisponible, réparation GE-03 urgente avant période orageuse, réseau stable confirmé.'),
    ('OT-2026-H903', 'CHL-02',  TIMESTAMPTZ '2026-09-22 16:30:00+00', 6.0, 'FROID-HP',
     'CHL-01 en maintenance, CHL-02 en haute pression : délestage salle SI1 coordonné avec l''exploitation.')
), wo AS (
    INSERT INTO work_orders (reference, equipment_id, type, priority, status, title, requires_outage, assignee_id,
                             created_by_id, guard_verdict, created_at, started_at, closed_at)
    SELECT s.ref, e.id, 'CORRECTIVE', 'CRITICAL', 'DONE', 'Panne critique ' || s.code, TRUE,
           (SELECT id FROM users WHERE email = 'technicien@atlasmaint.local'),
           (SELECT id FROM users WHERE email = 'responsable@atlasmaint.local'), 'ROUGE',
           s.at, s.at + INTERVAL '20 minutes', s.at + INTERVAL '20 minutes' + s.hours * INTERVAL '1 hour'
    FROM scenario s JOIN equipments e ON e.code = s.code
    RETURNING id, reference, equipment_id, started_at, closed_at
)
INSERT INTO interventions (work_order_id, technician_id, failure_code_id, started_at, ended_at, labor_hours, labor_cost,
                           parts_cost, report)
SELECT wo.id, (SELECT id FROM users WHERE email = 'technicien@atlasmaint.local'), fc.id, wo.started_at, wo.closed_at,
       s.hours, s.hours * 250, 0, 'Intervention sous dérogation de redondance.'
FROM wo JOIN scenario s ON s.ref = wo.reference JOIN failure_codes fc ON fc.code = s.fc;

INSERT INTO redundancy_overrides (work_order_id, manager_id, justification, verdict, created_at)
SELECT wo.id, (SELECT id FROM users WHERE email = 'responsable@atlasmaint.local'),
       CASE wo.reference
           WHEN 'OT-2026-H901' THEN 'CRAH-12 déjà en panne, CRAH-13 en défaut ventilateur : charge SI2 réduite, intervention immédiate validée.'
           WHEN 'OT-2026-H902' THEN 'GE-02 indisponible, réparation GE-03 urgente avant période orageuse, réseau stable confirmé.'
           ELSE 'CHL-01 en maintenance, CHL-02 en haute pression : délestage salle SI1 coordonné avec l''exploitation.' END,
       'ROUGE', wo.started_at
FROM work_orders wo WHERE wo.reference IN ('OT-2026-H901', 'OT-2026-H902', 'OT-2026-H903');

INSERT INTO redundancy_periods (group_id, state, started_at, ended_at)
SELECT e.redundancy_group_id, 'ROUGE', wo.started_at, wo.closed_at
FROM work_orders wo JOIN equipments e ON e.id = wo.equipment_id
WHERE wo.reference IN ('OT-2026-H901', 'OT-2026-H902', 'OT-2026-H903');

INSERT INTO audit_logs (at, actor_email, action, entity_type, entity_id, details)
SELECT wo.started_at, 'responsable@atlasmaint.local', 'REDUNDANCY_OVERRIDE', 'WorkOrder', wo.id,
       'Dérogation ROUGE (historique) sur ' || wo.reference
FROM work_orders wo WHERE wo.reference IN ('OT-2026-H901', 'OT-2026-H902', 'OT-2026-H903');
