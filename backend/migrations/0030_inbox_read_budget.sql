-- 0030: WA-READS (2026-12-06): the account ran out of D1's free daily row reads (5 million) because every open
-- WhatsApp page re-read the whole conversation list every 4 seconds (~11,500 rows each time). Now:
--  * inbox_ver holds one change counter per tenant; triggers bump it on every write to the inbox tables, so a poll
--    that finds no change reads 1 row;
--  * inbox_conversations.ver = the counter value of the conversation's last change, so a poll after a change reads
--    only the conversations that changed (index below);
--  * a partial index lets the media retry read only the rows whose media is not stored yet.
-- Additive only: no data is changed; rows written before this keep ver NULL (the page loads them with the full list).
CREATE TABLE IF NOT EXISTS inbox_ver (
  tenant_id TEXT PRIMARY KEY,
  v INTEGER NOT NULL DEFAULT 0
);
ALTER TABLE inbox_conversations ADD COLUMN ver INTEGER;
CREATE INDEX IF NOT EXISTS idx_inbox_conversations_ver ON inbox_conversations (tenant_id, ver);
CREATE INDEX IF NOT EXISTS idx_inbox_messages_media_todo ON inbox_messages (tenant_id) WHERE media_id IS NOT NULL AND media_cached IS NOT 1;

CREATE TRIGGER IF NOT EXISTS trg_inbox_messages_ver_ins AFTER INSERT ON inbox_messages
BEGIN
  INSERT OR IGNORE INTO inbox_ver (tenant_id, v) VALUES (NEW.tenant_id, 0);
  UPDATE inbox_ver SET v = v + 1 WHERE tenant_id = NEW.tenant_id;
  UPDATE inbox_conversations SET ver = (SELECT v FROM inbox_ver WHERE tenant_id = NEW.tenant_id) WHERE tenant_id = NEW.tenant_id AND id = NEW.conversation_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_inbox_messages_ver_upd AFTER UPDATE ON inbox_messages
BEGIN
  INSERT OR IGNORE INTO inbox_ver (tenant_id, v) VALUES (NEW.tenant_id, 0);
  UPDATE inbox_ver SET v = v + 1 WHERE tenant_id = NEW.tenant_id;
  UPDATE inbox_conversations SET ver = (SELECT v FROM inbox_ver WHERE tenant_id = NEW.tenant_id) WHERE tenant_id = NEW.tenant_id AND id IN (NEW.conversation_id, OLD.conversation_id);
END;

CREATE TRIGGER IF NOT EXISTS trg_inbox_messages_ver_del AFTER DELETE ON inbox_messages
BEGIN
  INSERT OR IGNORE INTO inbox_ver (tenant_id, v) VALUES (OLD.tenant_id, 0);
  UPDATE inbox_ver SET v = v + 1 WHERE tenant_id = OLD.tenant_id;
  UPDATE inbox_conversations SET ver = (SELECT v FROM inbox_ver WHERE tenant_id = OLD.tenant_id) WHERE tenant_id = OLD.tenant_id AND id = OLD.conversation_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_inbox_conversations_ver_ins AFTER INSERT ON inbox_conversations
BEGIN
  INSERT OR IGNORE INTO inbox_ver (tenant_id, v) VALUES (NEW.tenant_id, 0);
  UPDATE inbox_ver SET v = v + 1 WHERE tenant_id = NEW.tenant_id;
  UPDATE inbox_conversations SET ver = (SELECT v FROM inbox_ver WHERE tenant_id = NEW.tenant_id) WHERE tenant_id = NEW.tenant_id AND id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_inbox_conversations_ver_upd AFTER UPDATE OF customer, updated_at ON inbox_conversations
BEGIN
  INSERT OR IGNORE INTO inbox_ver (tenant_id, v) VALUES (NEW.tenant_id, 0);
  UPDATE inbox_ver SET v = v + 1 WHERE tenant_id = NEW.tenant_id;
  UPDATE inbox_conversations SET ver = (SELECT v FROM inbox_ver WHERE tenant_id = NEW.tenant_id) WHERE tenant_id = NEW.tenant_id AND id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_inbox_conversations_ver_del AFTER DELETE ON inbox_conversations
BEGIN
  INSERT OR IGNORE INTO inbox_ver (tenant_id, v) VALUES (OLD.tenant_id, 0);
  UPDATE inbox_ver SET v = v + 1 WHERE tenant_id = OLD.tenant_id;
END;
