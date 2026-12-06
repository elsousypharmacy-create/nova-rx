// WA-VIEW: the server reads a video's picture size + length and a voice note's length when it stores them (migration
// 0029), so the chat reserves the video's real box and shows «0:31» before anything downloads, like WhatsApp.
// Synthetic MP4 / Ogg Opus bytes only (checked against ffmpeg files and the real staging files), no network.
// Run: node tests/unit/backend-wa-avmeta.check.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { applyMigrations, loadMigrationsFromDir } from '../../backend/src/db/migrate.js';
import { mp4Info, oggDuration, saveAvMeta, mediaOfRow, mediaResponse, mediaKey } from '../../backend/src/inbox-media.js';
import { fetchAndStore } from '../../backend/src/wa-meta-direct.js';

// --- tiny MP4 writer: box(type, ...payload byte arrays)
const be32 = (v) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
const be64 = (v) => [...be32(Math.floor(v / 4294967296)), ...be32(v >>> 0)];
const ascii = (s) => [...s].map((c) => c.charCodeAt(0));
const box = (type, ...parts) => { const body = parts.flat(); return [...be32(8 + body.length), ...ascii(type), ...body]; };
const MATRIX = (a, b, c, d) => [...be32(a), ...be32(b), ...be32(0), ...be32(c), ...be32(d), ...be32(0), ...be32(0), ...be32(0), ...be32(0x40000000)];
const ID = MATRIX(65536, 0, 0, 65536), ROT90 = MATRIX(0, 65536, -65536 >>> 0, 0), ROT180 = MATRIX(-65536 >>> 0, 0, 0, -65536 >>> 0);
function mvhd(ts, dur, v1) {
  return v1 ? box('mvhd', [1, 0, 0, 0], be64(0), be64(0), be32(ts), be64(dur), new Array(80).fill(0))
    : box('mvhd', [0, 0, 0, 0], be32(0), be32(0), be32(ts), be32(dur), new Array(80).fill(0));
}
function tkhd(w, h, mx, v1) {
  const head = v1 ? [[1, 0, 0, 3], be64(0), be64(0), be32(1), be32(0), be64(0)] : [[0, 0, 0, 3], be32(0), be32(0), be32(1), be32(0), be32(0)];
  return box('tkhd', ...head, new Array(8).fill(0), [0, 0, 0, 0, 0, 0, 0, 0], mx, be32(w * 65536), be32(h * 65536));
}
const ftyp = box('ftyp', ascii('isom'), be32(512), ascii('isommp41'));
const mp4 = ({ w = 480, h = 854, ts = 1000, dur = 31750, mx = ID, v1 = false, moovLast = false, audioFirst = true } = {}) => {
  const tracks = [...(audioFirst ? [box('trak', tkhd(0, 0, ID, v1))] : []), box('trak', tkhd(w, h, mx, v1))];
  const moov = box('moov', mvhd(ts, dur, v1), ...tracks), mdat = box('mdat', new Array(64).fill(7));
  return new Uint8Array(moovLast ? [...ftyp, ...mdat, ...moov] : [...ftyp, ...moov, ...mdat]);
};

assert.deepEqual(mp4Info(mp4()), { w: 480, h: 854, dur: 31.8 }, 'portrait phone video, audio track first');
assert.deepEqual(mp4Info(mp4({ moovLast: true })), { w: 480, h: 854, dur: 31.8 }, 'index after the video data');
assert.deepEqual(mp4Info(mp4({ v1: true, dur: 61697, ts: 1000 })), { w: 480, h: 854, dur: 61.7 }, '64-bit header boxes');
assert.deepEqual(mp4Info(mp4({ w: 1920, h: 1080, mx: ROT90, ts: 600, dur: 1920 })), { w: 1080, h: 1920, dur: 3.2 }, 'rotated 90 degrees: shown upright');
assert.deepEqual(mp4Info(mp4({ w: 1920, h: 1080, mx: ROT180 })), { w: 1920, h: 1080, dur: 31.8 }, 'rotated 180: same box');
assert.equal(mp4Info(new Uint8Array([1, 2, 3, 4])), null, 'not an MP4');
assert.equal(mp4Info(mp4().slice(0, 30)), null, 'truncated before the index');
{ const b = mp4(); b[ftyp.length] = 0xff; b[ftyp.length + 1] = 0xff; const r = mp4Info(b); assert.ok(r === null || typeof r === 'object', 'corrupt box size: no crash'); }

// --- Ogg Opus: OpusHead page + last page with the granule position
function ogg(seconds, preskip = 312) {
  const page = (granule, payload) => [...ascii('OggS'), 0, 0, ...be64(0).map((_, k) => Math.floor(granule / 256 ** k) % 256), 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, payload.length, ...payload];
  const head = [...ascii('OpusHead'), 1, 1, preskip & 255, preskip >> 8, 0x80, 0xbb, 0, 0, 0, 0, 0];
  return new Uint8Array([...page(0, head), ...page(0, new Array(40).fill(3)), ...page(Math.round(seconds * 48000) + preskip, new Array(40).fill(5))]);
}
assert.equal(oggDuration(ogg(9.4)), 9.4, 'voice note length');
assert.equal(oggDuration(ogg(61.25)), 61.3);
assert.equal(oggDuration(new Uint8Array([...ascii('OggS'), ...new Array(60).fill(0)])), null, 'Ogg without Opus');
assert.equal(oggDuration(mp4()), null);

// --- storage + API shape
const db = new DatabaseSync(':memory:');
await applyMigrations(db, await loadMigrationsFromDir(fileURLToPath(new URL('../../backend/migrations', import.meta.url))));
const D1 = { prepare: (sql) => ({ bind: (...a) => ({
  async run() { const r = db.prepare(sql).run(...a); return { meta: { changes: Number(r.changes) } }; },
  async all() { return { results: db.prepare(sql).all(...a) }; },
  async first() { return db.prepare(sql).get(...a) ?? null; } }) }) };
const kvm = new Map();
const KV = { async get(k, type) { if (!kvm.has(k)) return null; const v = kvm.get(k); return type === 'arrayBuffer' ? v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength) : v; }, async put(k, v) { kvm.set(k, v); } };
const ins = db.prepare("INSERT INTO inbox_messages (tenant_id, id, conversation_id, dir, text, at, media_type, media_mime, media_cached) VALUES ('default', ?, 'wa_2010', 'in', '[فيديو]', 1, ?, ?, ?)");
ins.run('wa_v_old', 'video', 'video/mp4', 1); ins.run('wa_a_old', 'audio', 'audio/ogg', 1); ins.run('wa_v_new', 'video', 'video/mp4', 0); ins.run('wa_x', 'video', 'video/mp4', 1);
const row = (id) => db.prepare('SELECT * FROM inbox_messages WHERE id = ?').get(id);
assert.equal(mediaOfRow(row('wa_v_old')).duration, undefined, 'no length before it is known');

// rows stored before 0029: filled the first time the file is served, read once
const err = (code, msg, status) => new Response(JSON.stringify({ code }), { status });
kvm.set(mediaKey('default', 'wa_v_old'), mp4()); kvm.set(mediaKey('default', 'wa_a_old'), ogg(7.9)); kvm.set(mediaKey('default', 'wa_x'), new Uint8Array([9, 9, 9]));
for (const id of ['wa_v_old', 'wa_a_old', 'wa_x']) assert.equal((await mediaResponse({ DB: D1, KV }, 'default', id, err, 'r')).status, 200);
assert.deepEqual([row('wa_v_old').media_w, row('wa_v_old').media_h, row('wa_v_old').media_dur], [480, 854, 31.8]);
assert.deepEqual(mediaOfRow(row('wa_v_old')), { ...mediaOfRow(row('wa_v_old')), type: 'video', w: 480, h: 854, duration: 31.8 }, 'API returns w/h/duration');
assert.deepEqual([row('wa_a_old').media_w, row('wa_a_old').media_dur, mediaOfRow(row('wa_a_old')).duration], [null, 7.9, 7.9], 'voice note: length only');
assert.deepEqual([row('wa_x').media_w, row('wa_x').media_dur, mediaOfRow(row('wa_x')).duration], [null, 0, undefined], 'unreadable: marked read (0), no length shown');
let reads = 0; const D1c = { prepare: (sql) => { if (/media_dur = \?/.test(sql)) reads++; return D1.prepare(sql); } };
await mediaResponse({ DB: D1c, KV }, 'default', 'wa_x', err, 'r'); await mediaResponse({ DB: D1c, KV }, 'default', 'wa_v_old', err, 'r');
assert.equal(reads, 0, 'each file is read once');
assert.equal(await saveAvMeta(D1, 'default', 'wa_v_old', mp4(), 'image'), null, 'photos keep their own path (WA-DIMS)');

// Meta direct: size + length stored with the download
const f = async (u) => (String(u).includes('graph.facebook.com') ? { ok: true, async json() { return { url: 'https://lookaside.fbsbx.com/x', mime_type: 'video/mp4' }; } } : { ok: true, async arrayBuffer() { return mp4({ w: 576, h: 1004, ts: 600, dur: 1920 }).buffer; } });
assert.equal(await fetchAndStore({ DB: D1, KV, WA_TOKEN: 't' }, 'default', 'wa_v_new', 'MEDIA_V', f), true);
assert.deepEqual([row('wa_v_new').media_cached, row('wa_v_new').media_w, row('wa_v_new').media_h, row('wa_v_new').media_dur], [1, 576, 1004, 3.2], 'stored with the download');

console.log('backend-wa-avmeta check OK');
