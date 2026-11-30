-- 0028: NOVA Delivery Web Push subscriptions (one row per driver device). Additive only.
CREATE TABLE IF NOT EXISTS dlv_push (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  driver_id TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (tenant_id, id)
);
CREATE INDEX IF NOT EXISTS idx_dlv_push_driver ON dlv_push (tenant_id, driver_id);
-- settlement / ledger reads
CREATE INDEX IF NOT EXISTS idx_dlv_cash_kind ON dlv_cash (tenant_id, kind, at);
