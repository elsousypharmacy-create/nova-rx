-- 0026: DLV-02 delivery trips (owner 2026-11-30 «NOVA Delivery»). Additive only: new tables next to 0012 (kept as is).
-- One delivery job per invoice; a trip groups the jobs a driver carries; every change is an append-only event;
-- cash the driver collects and the cash the pharmacy receives back are separate ledgers (money in piasters, integers).
CREATE TABLE IF NOT EXISTS dlv_drivers (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  pin_hash TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  last_lat REAL, last_lng REAL, last_acc REAL, last_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (tenant_id, id)
);
CREATE TABLE IF NOT EXISTS dlv_jobs (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  invoice_id TEXT NOT NULL,
  invoice_no TEXT NOT NULL DEFAULT '',
  customer_id TEXT NOT NULL DEFAULT '',
  customer TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  area TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  total_p INTEGER NOT NULL DEFAULT 0,
  collect_p INTEGER NOT NULL DEFAULT 0,
  collected_p INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'preparing',
  driver_id TEXT,
  trip_id TEXT,
  fail_reason TEXT,
  dlv_lat REAL, dlv_lng REAL, dlv_acc REAL, dlv_dist REAL, dlv_flag TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT 0,
  ready_at INTEGER, picked_at INTEGER, done_at INTEGER,
  updated_at INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (tenant_id, id)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_dlv_jobs_invoice ON dlv_jobs (tenant_id, invoice_id);
CREATE INDEX IF NOT EXISTS idx_dlv_jobs_status ON dlv_jobs (tenant_id, status, updated_at);
CREATE INDEX IF NOT EXISTS idx_dlv_jobs_driver ON dlv_jobs (tenant_id, driver_id, status);
CREATE TABLE IF NOT EXISTS dlv_trips (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  driver_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  started_at INTEGER NOT NULL DEFAULT 0,
  ended_at INTEGER,
  PRIMARY KEY (tenant_id, id)
);
CREATE INDEX IF NOT EXISTS idx_dlv_trips_driver ON dlv_trips (tenant_id, driver_id, status);
CREATE TABLE IF NOT EXISTS dlv_events (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  job_id TEXT,
  action TEXT NOT NULL,
  actor TEXT,
  from_status TEXT,
  to_status TEXT,
  detail TEXT,
  at INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (tenant_id, id)
);
CREATE INDEX IF NOT EXISTS idx_dlv_events_job ON dlv_events (tenant_id, job_id, at);
-- kind: collect (driver took cash from a customer, +) | settle (pharmacy received cash from the driver, -) | adjust
CREATE TABLE IF NOT EXISTS dlv_cash (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  driver_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('collect','settle','adjust')),
  amount_p INTEGER NOT NULL,
  job_id TEXT,
  actor TEXT,
  note TEXT,
  at INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (tenant_id, id)
);
CREATE INDEX IF NOT EXISTS idx_dlv_cash_driver ON dlv_cash (tenant_id, driver_id, at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_dlv_cash_collect ON dlv_cash (tenant_id, job_id) WHERE kind = 'collect';
CREATE TABLE IF NOT EXISTS dlv_locations (
  tenant_id TEXT NOT NULL,
  customer_key TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  acc REAL,
  source TEXT NOT NULL DEFAULT 'first_delivery',
  updated_at INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (tenant_id, customer_key)
);
CREATE TABLE IF NOT EXISTS dlv_location_requests (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  customer_key TEXT NOT NULL,
  job_id TEXT,
  old_lat REAL, old_lng REAL,
  new_lat REAL NOT NULL, new_lng REAL NOT NULL, new_acc REAL,
  reason TEXT NOT NULL DEFAULT '',
  driver_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  decided_by TEXT,
  created_at INTEGER NOT NULL DEFAULT 0,
  decided_at INTEGER,
  PRIMARY KEY (tenant_id, id)
);
-- idempotency: the first answer to a key is stored and returned again for retries / double taps
CREATE TABLE IF NOT EXISTS dlv_idem (
  tenant_id TEXT NOT NULL,
  key TEXT NOT NULL,
  response TEXT NOT NULL,
  at INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (tenant_id, key)
);
