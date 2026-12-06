// WA-READS (2026-12-06): the account ran out of D1's free 5M row reads/day because every open WhatsApp page re-read the
// whole conversation list every 4 s. Checks: the change counter (migration 0030 triggers), «what changed since N» polls
// (1 row when nothing changed, only the changed chats otherwise), the one-scan full list (count + last message), the
// media retry reading only rows still to fetch (partial index) and running every 10 minutes. In-memory SQLite, no network.
// Run: node tests/unit/backend-wa-reads.check.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { applyMigrations, loadMigrationsFromDir } from '../../backend/src/db/migrate.js';
import { listHistory, listChanges, inboxVersion, DELTA_MAX } from '../../backend/src/inbox-history.js';
import { retryDue, RETRY_EVERY_MIN, RETRY_SQL, BIG_RETRY_SQL } from '../../backend/src/wa-meta-direct.js';

const db = new DatabaseSync(':memory:');
await applyMigrations(db, await loadMigrationsFromDir(fileURLToPath(new URL('../../backend/migrations', import.meta.url))));
const sqls = [];
const D1 = { prepare: (sql) => ({ bind: (...a) => ({
  async run() { sqls.push(sql); const r = db.prepare(sql).run(...a); return { meta: { changes: Number(r.changes) } }; },
  async all() { sqls.push(sql); return { results: db.prepare(sql).all(...a) }; },
  async first() { sqls.push(sql); return db.prepare(sql).get(...a) ?? null; } }) }) };
const T = 'default', NOW = 1796578644000;
const ver = () => db.prepare('SELECT v FROM inbox_ver WHERE tenant_id = ?').get(T)?.v ?? 0;
const insConv = db.prepare('INSERT INTO inbox_conversations (tenant_id, id, customer, updated_at) VALUES (?, ?, ?, ?)');
const insMsg = db.prepare('INSERT INTO inbox_messages (tenant_id, id, conversation_id, dir, text, at) VALUES (?, ?, ?, ?, ?, ?)');

// --- triggers: every write bumps the counter and stamps the conversation
assert.equal(ver(), 0);
insConv.run(T, 'wa_1', 'منى', NOW - 5000);
assert.equal(ver(), 1, 'new conversation bumps');
insMsg.run(T, 'wa_m1', 'wa_1', 'in', 'السلام عليكم', NOW - 5000);
const v1 = ver();
assert.ok(v1 > 1, 'new message bumps');
assert.equal(db.prepare("SELECT ver FROM inbox_conversations WHERE id = 'wa_1'").get().ver, v1, 'conversation stamped with the change');
db.prepare("UPDATE inbox_messages SET status = 'delivered' WHERE id = 'wa_m1'").run(); assert.ok(ver() > v1, 'status change bumps');
const v2 = ver(); db.prepare("UPDATE inbox_conversations SET updated_at = ? WHERE id = 'wa_1'").run(NOW); assert.ok(ver() > v2, 'conversation update bumps');
const v3 = ver(); db.prepare("UPDATE inbox_conversations SET ver = 999 WHERE id = 'wa_1'").run(); assert.equal(ver(), v3, 'stamping ver itself does not loop');
db.prepare("UPDATE inbox_conversations SET ver = ? WHERE id = 'wa_1'").run(v3);
db.prepare("DELETE FROM inbox_messages WHERE id = 'wa_m1'").run(); assert.ok(ver() > v3, 'delete bumps');
assert.equal(await inboxVersion(D1, 'other'), 0, 'another tenant starts at 0');

// --- a realistic inbox: 300 chats, ~2,200 messages (staging today), some at in seconds (old bot rows), equal times
for (let c = 2; c <= 300; c++) insConv.run(T, 'wa_' + c, 'عميل ' + c, NOW - c * 60000);
let k = 0;
for (let c = 1; c <= 300; c++) for (let i = 0; i < 7 + (c % 3); i++) { const at = NOW - c * 60000 - (10 - i) * 1000; insMsg.run(T, 'wa_x' + (++k), 'wa_' + c, i % 2 ? 'out' : 'in', 'رسالة ' + i, c % 5 === 0 ? Math.floor(at / 1000) : at); }
insMsg.run(T, 'wa_tie_a', 'wa_7', 'in', 'أولى', NOW - 7 * 60000); insMsg.run(T, 'wa_tie_b', 'wa_7', 'out', 'تانية بنفس الوقت', NOW - 7 * 60000);
const total = db.prepare('SELECT COUNT(*) n FROM inbox_messages').get().n;
assert.ok(total > 2000, 'realistic size ' + total);

// --- full list: same answer as the old per-conversation queries
sqls.length = 0;
const full = await listChanges(D1, T, null);
assert.equal(full.conversations.length, 300); assert.equal(full.v, ver());
assert.equal(sqls.length, 3, 'version + conversations + one scan of the messages (was a COUNT per chat + a window query)');
for (const c of full.conversations) {
  const n = db.prepare('SELECT COUNT(*) n FROM inbox_messages WHERE tenant_id = ? AND conversation_id = ?').get(T, c.id).n;
  const last = db.prepare("SELECT id FROM inbox_messages WHERE tenant_id = ? AND conversation_id = ? ORDER BY (CASE WHEN at > 0 AND at < 1000000000000 THEN at * 1000 ELSE at END) DESC, rowid DESC LIMIT 1").get(T, c.id);
  assert.equal(c.count, n, 'count ' + c.id); assert.equal(c.last && c.last.id, last && last.id, 'last message ' + c.id);
}
assert.equal(full.conversations.find((c) => c.id === 'wa_7').last.id, 'wa_tie_b', 'same time: the newer insert is the last message');
assert.equal(full.conversations.find((c) => c.id === 'wa_10').last.at > 1e12, true, 'times in seconds come back in ms');
assert.deepEqual((await listHistory(D1, T)).map((c) => c.id), full.conversations.map((c) => c.id), 'newest chat first');

// --- polls: nothing changed -> 1 row; a new message -> only that chat
sqls.length = 0;
assert.deepEqual(await listChanges(D1, T, String(full.v)), { unchanged: true, v: full.v });
assert.equal(sqls.length, 1, 'an idle poll is one 1-row query');
insMsg.run(T, 'wa_new', 'wa_250', 'in', 'عندكم بنادول؟', NOW + 1000); db.prepare("UPDATE inbox_conversations SET updated_at = ? WHERE id = 'wa_250'").run(NOW + 1000);
const d = await listChanges(D1, T, String(full.v));
assert.equal(d.delta, true); assert.deepEqual(d.conversations.map((c) => c.id), ['wa_250'], 'only the changed chat');
assert.equal(d.conversations[0].last.id, 'wa_new'); assert.equal(d.conversations[0].count, full.conversations.find((c) => c.id === 'wa_250').count + 1);
assert.equal(d.conversations[0].updatedAt, NOW + 1000); assert.ok(d.v > full.v);
assert.deepEqual(await listChanges(D1, T, String(d.v)), { unchanged: true, v: d.v });
// stale / bad / future versions -> the full list (never a wrong partial answer)
for (const bad of ['0', '-3', 'abc', '1.5', String(d.v + 100)]) { const r = await listChanges(D1, T, bad); assert.equal(r.conversations.length, 300, 'full list for since=' + bad); assert.ok(!r.delta && !r.unchanged); }
// many chats changed (e.g. a backfill) -> full list instead of 40+ queries
const vb = ver();
for (let c = 1; c <= DELTA_MAX + 1; c++) insMsg.run(T, 'wa_bulk' + c, 'wa_' + c, 'in', 'x', NOW + 2000);
const many = await listChanges(D1, T, String(vb));
assert.ok(!many.delta && many.conversations.length === 300, 'more than ' + DELTA_MAX + ' changed chats: one full list');

// --- query plans: indexed reads only
const plan = (sql, ...a) => db.prepare('EXPLAIN QUERY PLAN ' + sql).all(...a).map((r) => r.detail).join(' | ');
assert.match(plan('SELECT v FROM inbox_ver WHERE tenant_id = ?', T), /USING (INDEX|PRIMARY KEY)|sqlite_autoindex/, 'version row by key');
assert.match(plan('SELECT id, customer, updated_at FROM inbox_conversations WHERE tenant_id = ? AND ver > ? ORDER BY ver DESC LIMIT ?', T, 1, 41), /idx_inbox_conversations_ver/, 'changed chats by index');
assert.match(plan("SELECT COUNT(*) OVER () AS n_, * FROM inbox_messages WHERE tenant_id = ? AND conversation_id = ? ORDER BY at DESC LIMIT 1", T, 'wa_1'), /idx_inbox_messages_conv/, 'one chat by index');
for (const sql of [RETRY_SQL, BIG_RETRY_SQL]) assert.match(plan(sql, ...Array((sql.match(/\?/g) || []).length).fill(1)), /idx_inbox_messages_media_todo/, 'media retry reads only rows still to fetch: ' + sql.slice(-120));
assert.equal(RETRY_EVERY_MIN, 10);
assert.equal(retryDue(Date.UTC(2026, 11, 6, 17, 40)), true); assert.equal(retryDue(Date.UTC(2026, 11, 6, 17, 41)), false); assert.equal(retryDue(Date.UTC(2026, 11, 6, 18, 0)), true);
const perDay = 24 * 60 / RETRY_EVERY_MIN; assert.equal(perDay, 144, 'media retry runs 144 times a day instead of 1440');

console.log('backend-wa-reads check OK', JSON.stringify({ messages: total, version: ver() }));
