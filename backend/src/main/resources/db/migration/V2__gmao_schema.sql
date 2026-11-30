-- Module A : patrimoine, redondance, maintenance, stock, audit, notifications

CREATE TABLE sites (
    id      BIGSERIAL PRIMARY KEY,
    code    VARCHAR(32)  NOT NULL UNIQUE,
    name    VARCHAR(160) NOT NULL,
    city    VARCHAR(120)
);

CREATE TABLE zones (
    id      BIGSERIAL PRIMARY KEY,
    site_id BIGINT       NOT NULL REFERENCES sites(id),
    code    VARCHAR(32)  NOT NULL UNIQUE,
    name    VARCHAR(160) NOT NULL,
    kind    VARCHAR(32)  NOT NULL
);

CREATE TABLE equipment_models (
    id           BIGSERIAL PRIMARY KEY,
    manufacturer VARCHAR(120) NOT NULL,
    reference    VARCHAR(120) NOT NULL,
    category     VARCHAR(32)  NOT NULL,
    UNIQUE (manufacturer, reference)
);

CREATE TABLE redundancy_groups (
    id             BIGSERIAL PRIMARY KEY,
    code           VARCHAR(32)  NOT NULL UNIQUE,
    name           VARCHAR(160) NOT NULL,
    mode           VARCHAR(16)  NOT NULL,
    required_count INT          NOT NULL CHECK (required_count >= 1),
    zone_id        BIGINT REFERENCES zones(id),
    description    TEXT
);

CREATE TABLE equipments (
    id                    BIGSERIAL PRIMARY KEY,
    code                  VARCHAR(32)  NOT NULL UNIQUE,
    name                  VARCHAR(160) NOT NULL,
    zone_id               BIGINT       NOT NULL REFERENCES zones(id),
    model_id              BIGINT       NOT NULL REFERENCES equipment_models(id),
    parent_id             BIGINT REFERENCES equipments(id),
    redundancy_group_id   BIGINT REFERENCES redundancy_groups(id),
    status                VARCHAR(24)  NOT NULL DEFAULT 'OPERATIONAL',
    criticality           VARCHAR(16)  NOT NULL DEFAULT 'MEDIUM',
    serial_number         VARCHAR(80),
    commissioned_on       DATE
);
CREATE INDEX idx_equipments_group ON equipments(redundancy_group_id);

CREATE TABLE failure_codes (
    id          BIGSERIAL PRIMARY KEY,
    code        VARCHAR(32)  NOT NULL UNIQUE,
    label       VARCHAR(160) NOT NULL,
    category    VARCHAR(32)  NOT NULL
);

CREATE TABLE maintenance_plans (
    id               BIGSERIAL PRIMARY KEY,
    equipment_id     BIGINT       NOT NULL REFERENCES equipments(id),
    title            VARCHAR(200) NOT NULL,
    periodicity_days INT          NOT NULL CHECK (periodicity_days > 0),
    next_due_date    DATE         NOT NULL,
    requires_outage  BOOLEAN      NOT NULL DEFAULT FALSE,
    active           BOOLEAN      NOT NULL DEFAULT TRUE
);

CREATE TABLE work_orders (
    id               BIGSERIAL PRIMARY KEY,
    reference        VARCHAR(32)  NOT NULL UNIQUE,
    equipment_id     BIGINT       NOT NULL REFERENCES equipments(id),
    type             VARCHAR(16)  NOT NULL,
    priority         VARCHAR(16)  NOT NULL,
    status           VARCHAR(16)  NOT NULL DEFAULT 'CREATED',
    title            VARCHAR(200) NOT NULL,
    description      TEXT,
    requires_outage  BOOLEAN      NOT NULL DEFAULT FALSE,
    assignee_id      BIGINT REFERENCES users(id),
    created_by_id    BIGINT REFERENCES users(id),
    plan_id          BIGINT REFERENCES maintenance_plans(id),
    planned_start    TIMESTAMPTZ,
    planned_end      TIMESTAMPTZ,
    guard_verdict    VARCHAR(8),
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    started_at       TIMESTAMPTZ,
    closed_at        TIMESTAMPTZ
);
CREATE INDEX idx_work_orders_equipment ON work_orders(equipment_id);
CREATE INDEX idx_work_orders_status ON work_orders(status);

CREATE TABLE interventions (
    id               BIGSERIAL PRIMARY KEY,
    work_order_id    BIGINT       NOT NULL UNIQUE REFERENCES work_orders(id),
    technician_id    BIGINT REFERENCES users(id),
    failure_code_id  BIGINT REFERENCES failure_codes(id),
    started_at       TIMESTAMPTZ  NOT NULL,
    ended_at         TIMESTAMPTZ  NOT NULL,
    labor_hours      NUMERIC(8,2) NOT NULL,
    labor_cost       NUMERIC(12,2) NOT NULL,
    parts_cost       NUMERIC(12,2) NOT NULL DEFAULT 0,
    report           TEXT         NOT NULL
);

CREATE TABLE redundancy_overrides (
    id             BIGSERIAL PRIMARY KEY,
    work_order_id  BIGINT       NOT NULL UNIQUE REFERENCES work_orders(id),
    manager_id     BIGINT       NOT NULL REFERENCES users(id),
    justification  TEXT         NOT NULL,
    verdict        VARCHAR(8)   NOT NULL,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Périodes d'état d'un groupe (VERT / ORANGE / ROUGE) : base du KPI heures de redondance dégradée
CREATE TABLE redundancy_periods (
    id          BIGSERIAL PRIMARY KEY,
    group_id    BIGINT      NOT NULL REFERENCES redundancy_groups(id),
    state       VARCHAR(8)  NOT NULL,
    started_at  TIMESTAMPTZ NOT NULL,
    ended_at    TIMESTAMPTZ
);
CREATE INDEX idx_redundancy_periods_group ON redundancy_periods(group_id, ended_at);

CREATE TABLE spare_parts (
    id               BIGSERIAL PRIMARY KEY,
    reference        VARCHAR(64)   NOT NULL UNIQUE,
    name             VARCHAR(160)  NOT NULL,
    model_id         BIGINT REFERENCES equipment_models(id),
    unit_cost        NUMERIC(12,2) NOT NULL,
    quantity_on_hand INT           NOT NULL DEFAULT 0 CHECK (quantity_on_hand >= 0),
    min_quantity     INT           NOT NULL DEFAULT 0
);

CREATE TABLE stock_movements (
    id             BIGSERIAL PRIMARY KEY,
    part_id        BIGINT       NOT NULL REFERENCES spare_parts(id),
    work_order_id  BIGINT REFERENCES work_orders(id),
    direction      VARCHAR(8)   NOT NULL,
    quantity       INT          NOT NULL CHECK (quantity > 0),
    unit_cost      NUMERIC(12,2) NOT NULL,
    user_id        BIGINT REFERENCES users(id),
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
    id           BIGSERIAL PRIMARY KEY,
    at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    actor_email  VARCHAR(180) NOT NULL,
    action       VARCHAR(64)  NOT NULL,
    entity_type  VARCHAR(64)  NOT NULL,
    entity_id    BIGINT,
    details      TEXT
);

CREATE TABLE notifications (
    id           BIGSERIAL PRIMARY KEY,
    user_id      BIGINT REFERENCES users(id),
    role_code    VARCHAR(64),
    kind         VARCHAR(32)  NOT NULL,
    message      TEXT         NOT NULL,
    read_flag    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Journal en ajout seul
CREATE FUNCTION audit_logs_append_only() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'audit_logs est en ajout seul';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_logs_append_only
    BEFORE UPDATE OR DELETE ON audit_logs
    FOR EACH ROW EXECUTE FUNCTION audit_logs_append_only();
