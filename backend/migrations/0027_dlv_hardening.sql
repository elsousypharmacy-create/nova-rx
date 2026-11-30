-- 0027: DLV hardening. Additive only.
-- one active trip per driver (two simultaneous first pickups can no longer create two trips)
CREATE UNIQUE INDEX IF NOT EXISTS idx_dlv_trips_one_active ON dlv_trips (tenant_id, driver_id) WHERE status = 'active';
-- history / board reads
CREATE INDEX IF NOT EXISTS idx_dlv_jobs_done ON dlv_jobs (tenant_id, driver_id, done_at);
CREATE INDEX IF NOT EXISTS idx_dlv_jobs_trip ON dlv_jobs (tenant_id, trip_id);
