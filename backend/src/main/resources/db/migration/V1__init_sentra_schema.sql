CREATE TABLE system_metrics_history (
    id BIGSERIAL PRIMARY KEY,
    cpu_usage DOUBLE PRECISION NOT NULL,
    ram_usage DOUBLE PRECISION NOT NULL,
    total_memory_mb DOUBLE PRECISION NOT NULL,
    used_memory_mb DOUBLE PRECISION NOT NULL,
    available_memory_mb DOUBLE PRECISION NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_metrics_history_recorded_at
    ON system_metrics_history (recorded_at DESC);

CREATE TABLE system_alerts (
    id BIGSERIAL PRIMARY KEY,
    resource_type VARCHAR(20) NOT NULL,
    severity VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL,
    metric_value DOUBLE PRECISION NOT NULL,
    threshold_value DOUBLE PRECISION NOT NULL,
    message VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    acknowledged_at TIMESTAMPTZ,
    recovered_at TIMESTAMPTZ
);

CREATE INDEX idx_system_alerts_status_created
    ON system_alerts (status, created_at DESC);