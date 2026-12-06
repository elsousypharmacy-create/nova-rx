-- 0029: WA-VIEW (owner 2026-12-06 «انا عايز نفس تجربه التطبيق الحقيقي»): length in seconds of a cached video or voice
-- note, read from the file when it is stored (or the first time it is served), so the chat shows «0:31» on the video
-- and the voice note before anything is downloaded, like WhatsApp. 0 = read, length unknown. Additive only.
ALTER TABLE inbox_messages ADD COLUMN media_dur REAL;
