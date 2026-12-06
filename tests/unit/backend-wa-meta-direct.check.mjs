// WA-META-DIRECT: Meta webhook -> NOVA inbox with no bot. Customer messages, team replies from the phone app (echoes),
// media downloaded from Graph into KV with no expiry. No real network, no real customer, nothing is sent to anyone.
// Run: node tests/unit/backend-wa-meta-direct.check.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createHmac } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { applyMigrations, loadMigrationsFromDir } from '../../backend/src/db/migrate.js';
import { handle } from '../../backend/src/index.js';
import { metaToItems, contentOf, metaMediaHostOk, scheduledMetaMediaRetry, waMetaDirectEnabled } from '../../backend/src/wa-meta-direct.js';
import { mediaKey } from '../../backend/src/inbox-media.js';

const db = new DatabaseSync(':memory:');
await applyMigrations(db, await loadMigrationsFromDir(fileURLToPath(new URL('../../backend/migrations', import.meta.url))));
const D1 = { prepare: (sql) => ({ bind: (...a) => ({
  async run() { const r = db.prepare(sql).run(...a); return { meta: { changes: Number(r.changes) } }; },
  async all() { return { results: db.prepare(sql).all(...a) }; },
  async first() { return db.prepare(sql).get(...a) ?? null; } }) }) };
const kvm = new Map(), puts = [];
const KV = { async get(k, type) { if (!kvm.has(k)) return null; const v = kvm.get(k); return type === 'arrayBuffer' ? v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength) : v; },
  async put(k, v, o) { puts.push([k, o]); kvm.set(k, v); }, async delete(k) { kvm.delete(k); } };

const SECRET = 'app-secret-test', PIN = 'pin-123456789012', JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const fetches = [];
const NOVA_FETCH = async (u, o = {}) => {
  fetches.push([String(u), o.headers && o.headers.Authorization]);
  const url = new URL(u);
  if (url.hostname === 'graph.facebook.com') {
    const id = decodeURIComponent(url.pathname.split('/').pop());
    if (id === 'MEDIA_EVIL') return { ok: true, async json() { return { url: 'https://evil.test/x.jpg', mime_type: 'image/jpeg' }; } };
    if (id === 'MEDIA_HUGE') return { ok: true, async json() { return { url: 'https://lookaside.fbsbx.com/h', mime_type: 'video/mp4', file_size: 50 * 1024 * 1024 }; } };
    if (id === 'MEDIA_GONE') return { ok: false, status: 404, async json() { return {}; } };
    return { ok: true, async json() { return { url: 'https://lookaside.fbsbx.com/whatsapp_business/attachments/?mid=' + id, mime_type: 'image/jpeg', file_size: JPG.length }; } };
  }
  if (url.hostname === 'lookaside.fbsbx.com') return { ok: true, async arrayBuffer() { return JPG.buffer.slice(0); } };
  throw new Error('unexpected host ' + url.hostname);
};
const env = { NOVA_WA_META_DIRECT: '1', WA_APP_SECRET: SECRET, WA_TOKEN: 'wa-token-test', DB: D1, KV, NOVA_API_PIN: PIN, NOVA_FETCH };
const sign = (raw, secret = SECRET) => 'sha256=' + createHmac('sha256', secret).update(raw).digest('hex');
const post = async (payload, e = env, sig) => {
  const raw = JSON.stringify(payload);
  const r = await handle(new Request('https://x.test/api/v1/webhooks/whatsapp', { method: 'POST', body: raw, headers: { 'Content-Type': 'application/json', 'X-Hub-Signature-256': sig || sign(raw) } }), e);
  return [r.status, await r.json().catch(() => null)];
};
let ip = 0;
const api = async (path) => { const r = await handle(new Request('https://x.test' + path, { headers: { 'X-Nova-Pin': PIN, 'CF-Connecting-IP': '10.2.0.' + (++ip) } }), env); return [r.status, r.headers.get('Content-Type') || '', r]; };
const now = Math.floor(Date.now() / 1000);
const wrap = (field, value) => ({ object: 'whatsapp_business_account', entry: [{ id: 'WABA', changes: [{ field, value: { messaging_product: 'whatsapp', metadata: { display_phone_number: '20100', phone_number_id: 'P1' }, ...value } }] }] });
const inbound = (msgs, contacts = [{ wa_id: '201001', profile: { name: 'منى' } }]) => wrap('messages', { contacts, messages: msgs });
const echo = (msgs) => wrap('smb_message_echoes', { message_echoes: msgs });
const row = (id) => db.prepare('SELECT * FROM inbox_messages WHERE id = ?').get(id);

// 0) flag OFF by default: the route stays closed
assert.equal(waMetaDirectEnabled({}), false);
{ const [s] = await post(inbound([]), { ...env, NOVA_WA_META_DIRECT: undefined }); assert.equal(s, 404); }
// 1) bad signature is refused, nothing stored
{ const [s] = await post(inbound([{ id: 'wamid.X', from: '201001', timestamp: String(now), type: 'text', text: { body: 'x' } }]), env, sign('other')); assert.equal(s, 401); }
assert.equal(db.prepare('SELECT COUNT(*) n FROM inbox_messages').get().n, 0);

// 2) customer text + photo + location are stored at once, with the WhatsApp profile name
let [s, j] = await post(inbound([
  { id: 'wamid.T1', from: '201001', timestamp: String(now - 60), type: 'text', text: { body: 'عندكم بنادول؟' } },
  { id: 'wamid.I1', from: '201001', timestamp: String(now - 50), type: 'image', image: { id: 'MEDIA_1', mime_type: 'image/jpeg', caption: 'الروشتة' } },
  { id: 'wamid.L1', from: '201001', timestamp: String(now - 40), type: 'location', location: { latitude: 30.1, longitude: 31.2, name: 'البيت' } },
]));
assert.deepEqual([s, j.ok, j.direct, j.added, j.media], [200, true, true, 3, 1]);
assert.equal(row('wa_wamid.T1').dir, 'in');
assert.equal(row('wa_wamid.L1').text, '[موقع] البيت (30.1, 31.2)');
assert.equal(db.prepare("SELECT customer FROM inbox_conversations WHERE id = 'wa_201001'").get().customer, 'منى');
// photo downloaded from Meta and kept with NO expiry
assert.deepEqual([row('wa_wamid.I1').media_cached, row('wa_wamid.I1').media_size, row('wa_wamid.I1').media_skipped], [1, JPG.length, null]);
assert.deepEqual([...kvm.get(mediaKey('default', 'wa_wamid.I1'))], [...JPG]);
assert.ok(puts.every(([, o]) => !(o && o.expirationTtl)));
{ const [st, ct, r] = await api('/api/v1/inbox/history/media?id=wa_wamid.I1'); assert.equal(st, 200); assert.equal(ct, 'image/jpeg'); assert.deepEqual([...new Uint8Array(await r.arrayBuffer())], [...JPG]); }

// 3) a reply the team typed in the WhatsApp app on the phone (echo) shows as a staff reply on the right side
[s, j] = await post(echo([{ from: '20100', to: '201001', id: 'wamid.E1', timestamp: String(now - 30), type: 'text', text: { body: 'أيوه متوفر' } }]));
assert.deepEqual([s, j.added], [200, 1]);
assert.deepEqual([row('we_wamid.E1').dir, row('we_wamid.E1').status], ['out', 'sent']);
{ const [, , r] = await api('/api/v1/inbox/history/conversation?id=wa_201001'); const c = (await r.json()).conversation;
  assert.deepEqual(c.messages.map((m) => [m.dir, m.kind]), [['in', 'in'], ['in', 'in'], ['in', 'in'], ['out', 'pharm']]); }
// the echo never renames the customer
assert.equal(db.prepare("SELECT customer FROM inbox_conversations WHERE id = 'wa_201001'").get().customer, 'منى');
// a photo the team sent from the phone is downloaded too
[s, j] = await post(echo([{ from: '20100', to: '201001', id: 'wamid.E2', timestamp: String(now - 20), type: 'image', image: { id: 'MEDIA_2', mime_type: 'image/jpeg' } }]));
assert.equal(row('we_wamid.E2').media_cached, 1);

// 4) Meta repeats a webhook: stored once
[s, j] = await post(echo([{ from: '20100', to: '201001', id: 'wamid.E1', timestamp: String(now - 30), type: 'text', text: { body: 'أيوه متوفر' } }]));
assert.deepEqual([j.added, j.duplicates], [0, 1]);
// 5) delivery statuses are ignored
[s, j] = await post(wrap('messages', { statuses: [{ id: 'wamid.E1', status: 'read', recipient_id: '201001' }] }));
assert.deepEqual([s, j.added], [200, 0]);

// 6) the token never leaves Meta's hosts; a too-large file and a vanished file are marked, not stored
fetches.length = 0;
[s, j] = await post(inbound([
  { id: 'wamid.EV', from: '201001', timestamp: String(now - 10), type: 'image', image: { id: 'MEDIA_EVIL' } },
  { id: 'wamid.HG', from: '201001', timestamp: String(now - 9), type: 'video', video: { id: 'MEDIA_HUGE' } },
  { id: 'wamid.GN', from: '201001', timestamp: String(now - 8), type: 'audio', audio: { id: 'MEDIA_GONE' } },
]));
assert.ok(fetches.every(([u]) => metaMediaHostOk(u)), 'token only sent to Meta');
assert.deepEqual(['wa_wamid.EV', 'wa_wamid.HG', 'wa_wamid.GN'].map((id) => [row(id).media_cached, row(id).media_skipped]), [[0, 'fetch_failed'], [0, 'too_large'], [0, 'fetch_failed']]);
assert.equal(metaMediaHostOk('https://lookaside.fbsbx.com/a'), true);
assert.equal(metaMediaHostOk('https://fbsbx.com.evil.test/a'), false);
assert.equal(metaMediaHostOk('http://lookaside.fbsbx.com/a'), false);

// 7) no WA_TOKEN: message kept, media marked no_token, no network call
fetches.length = 0;
await post(inbound([{ id: 'wamid.NT', from: '201001', timestamp: String(now - 7), type: 'image', image: { id: 'MEDIA_3' } }]), { ...env, WA_TOKEN: '' });
assert.deepEqual([row('wa_wamid.NT').media_skipped, fetches.length], ['no_token', 0]);

// 8) scheduled retry: an interrupted download (never marked) is tried once more; marked ones are left alone
db.prepare("INSERT INTO inbox_messages (tenant_id, id, conversation_id, dir, text, at, media_type, media_id, media_cached) VALUES ('default','wa_wamid.RT','wa_201001','in','[صورة]',?, 'image','MEDIA_4',0)").run(Date.now() - 5 * 60 * 1000);
fetches.length = 0;
const rr = await scheduledMetaMediaRetry(env);
assert.deepEqual(rr, { tried: 1, ok: 1 });
assert.equal(row('wa_wamid.RT').media_cached, 1);
assert.deepEqual(await scheduledMetaMediaRetry(env), { tried: 0, ok: 0 });
assert.equal(await scheduledMetaMediaRetry({ ...env, NOVA_WA_META_DIRECT: '0' }), null);

// 8b) WA-BIGMEDIA: files the old bot skipped at 5 MB are fetched again when their known size fits 20 MB and Meta still
// has them (< 29 days). One try each: a file Graph reports as still too big gets its real size and is never picked again.
assert.equal(row('wa_wamid.HG').media_size, 50 * 1024 * 1024, 'too_large records the real size');
const big = (id, mediaId, size, ageDays) => db.prepare("INSERT INTO inbox_messages (tenant_id, id, conversation_id, dir, text, at, media_type, media_id, media_cached, media_skipped, media_size) VALUES ('default',?,'wa_201001','in','[فيديو]',?, 'video',?,0,'too_large',?)").run(id, Date.now() - ageDays * 86400000, mediaId, size);
big('wa_wamid.B6', 'MEDIA_B6', 6368433, 4);           // 6.4 MB, 4 days: fetched now
big('wa_wamid.BH', 'MEDIA_HUGE', 6000000, 5);         // row says 6 MB, Graph says 50 MB: tried once, size corrected
big('wa_wamid.B30', 'MEDIA_B30', 30 * 1024 * 1024, 3); // known to be over 20 MB: never tried
big('wa_wamid.BOLD', 'MEDIA_BOLD', 6000000, 31);      // older than Meta keeps files: never tried
big('wa_wamid.BNS', 'MEDIA_BNS', null, 3);            // size unknown: never tried
fetches.length = 0;
assert.deepEqual(await scheduledMetaMediaRetry(env), { tried: 2, ok: 1 });
assert.deepEqual([row('wa_wamid.B6').media_cached, row('wa_wamid.B6').media_skipped, row('wa_wamid.B6').media_size], [1, null, JPG.length]);
assert.ok(kvm.has(mediaKey('default', 'wa_wamid.B6')));
assert.deepEqual([row('wa_wamid.BH').media_skipped, row('wa_wamid.BH').media_size], ['too_large', 50 * 1024 * 1024]);
assert.ok(!fetches.some(([u]) => /MEDIA_B30|MEDIA_BOLD|MEDIA_BNS/.test(u)));
assert.deepEqual(await scheduledMetaMediaRetry(env), { tried: 0, ok: 0 }, 'nothing is retried twice');

// 9) other message kinds become readable text; removed reactions are skipped
assert.deepEqual(contentOf({ type: 'reaction', reaction: { emoji: '' } }), null);
assert.equal(contentOf({ type: 'interactive', interactive: { button_reply: { title: 'نعم' } } }).text, 'نعم');
assert.equal(contentOf({ type: 'contacts', contacts: [{ name: { formatted_name: 'سامي' }, phones: [{ phone: '+20111' }] }] }).text, '[جهة اتصال] سامي +20111');
assert.equal(contentOf({ type: 'unsupported' }).text, '[رسالة غير مدعومة]');
assert.equal(metaToItems({ entry: [{ changes: [{ field: 'account_update', value: {} }] }] }).length, 0);

// 10) staff-reply metrics see the phone reply
{ const [, , r] = await api('/api/v1/inbox/history/metrics'); const d = (await r.json()).data; assert.ok(d.events.some((e) => e.c === 'wa_201001' && e.k === 'pharm')); }

console.log('backend-wa-meta-direct check OK');
