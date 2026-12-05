-- Optional metadata only. Old jobs remain ASAP. One job per invoice is unchanged.
ALTER TABLE dlv_jobs ADD COLUMN delivery_window TEXT;
