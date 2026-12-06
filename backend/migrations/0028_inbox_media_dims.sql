-- 0028: WA-DIMS (owner 2026-12-06 «الصور ليه مكانها مش بيبقي محجوز»): pixel size of a cached photo, read from the
-- image header when it is stored (or the first time it is served), so the chat reserves the photo's real box before
-- the bytes arrive, like WhatsApp. Additive only: older rows keep NULL and the page falls back to its 3:4 box.
ALTER TABLE inbox_messages ADD COLUMN media_w INTEGER;
ALTER TABLE inbox_messages ADD COLUMN media_h INTEGER;
