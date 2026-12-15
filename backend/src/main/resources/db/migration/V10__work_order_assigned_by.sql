ALTER TABLE work_orders ADD COLUMN assigned_by_id BIGINT REFERENCES users(id);
