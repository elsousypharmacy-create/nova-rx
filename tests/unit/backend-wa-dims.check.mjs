// WA-DIMS: the server reads each photo's pixel size from its header, stores it (migration 0028) and returns it with the
// message, so the chat reserves the photo's real box before the bytes arrive. Synthetic headers only, no network.
// Run: node tests/unit/backend-wa-dims.check.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { applyMigrations, loadMigrationsFromDir } from '../../backend/src/db/migrate.js';
import { imageDims, saveDims, mediaOfRow, mediaResponse, mediaKey } from '../../backend/src/inbox-media.js';
import { fetchAndStore } from '../../backend/src/wa-meta-direct.js';

// --- header parsing
function png(w, h) {
  const b = new Uint8Array(33); b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  const dv = new DataView(b.buffer); dv.setUint32(16, w); dv.setUint32(20, h); return b;
}
function jpeg(w, h, orientation) {
  const parts = [0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0];
  if (orientation) { // APP1 Exif, big-endian TIFF, one IFD entry 0x0112 = orientation
    const tiff = [0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0];
    const len = 2 + 6 + tiff.length;
    parts.push(0xff, 0xe1, len >> 8, len & 255, 0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff);
  }
  parts.push(0xff, 0xdb, 0, 4, 0, 0); // DQT stub
  parts.push(0xff, 0xc0, 0, 17, 8, h >> 8, h & 255, w >> 8, w & 255, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1);
  parts.push(0xff, 0xda, 0, 2, 0xff, 0xd9);
  return new Uint8Array(parts);
}
const gif = (w, h) => new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, w & 255, w >> 8, h & 255, h >> 8]);
function webpX(w, h) { const b = new Uint8Array(30); b.set([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x58]); const a = w - 1, c = h - 1; b.set([a & 255, (a >> 8) & 255, a >> 16, c & 255, (c >> 8) & 255, c >> 16], 24); return b; }

assert.deepEqual(imageDims(png(1254, 941)), [1254, 941], 'PNG');
assert.deepEqual(imageDims(jpeg(1200, 1600)), [1200, 1600], 'JPEG SOF0');
assert.deepEqual(imageDims(jpeg(1600, 1200, 6)), [1200, 1600], 'JPEG rotated by EXIF (6) is shown upright');
assert.deepEqual(imageDims(jpeg(1600, 1200, 1)), [1600, 1200], 'JPEG EXIF orientation 1 unchanged');
{ // phone photos: 4 x 64 KB APP segments before the size (found on staging: 9 photos)
  const j = jpeg(1600, 900), app = []; for (let k = 0; k < 4; k++) { app.push(0xff, 0xe5 + k, 0xff, 0x7e); for (let z = 0; z < 0xff7c; z++) app.push(0); }
  const big = new Uint8Array(j.length + app.length); big.set(j.slice(0, 20)); big.set(app, 20); big.set(j.slice(20), 20 + app.length);
  assert.deepEqual(imageDims(big), [1600, 900], 'JPEG with 256 KB of metadata before the size');
}
assert.deepEqual(imageDims(gif(320, 240)), [320, 240], 'GIF');
assert.deepEqual(imageDims(webpX(512, 512)), [512, 512], 'WebP VP8X (stickers)');
assert.equal(imageDims(new Uint8Array([1, 2, 3])), null, 'unknown bytes');
assert.equal(imageDims(new Uint8Array([0xff, 0xd8, 0xff])), null, 'truncated JPEG');
assert.equal(imageDims(null), null, 'nothing');
assert.equal(imageDims(png(0, 10)), null, 'zero size rejected');
assert.ok(deflateSync); // (no real image encoder needed)

// --- storage + API shape
const db = new DatabaseSync(':memory:');
await applyMigrations(db, await loadMigrationsFromDir(fileURLToPath(new URL('../../backend/migrations', import.meta.url))));
const D1 = { prepare: (sql) => ({ bind: (...a) => ({
  async run() { const r = db.prepare(sql).run(...a); return { meta: { changes: Number(r.changes) } }; },
  async all() { return { results: db.prepare(sql).all(...a) }; },
  async first() { return db.prepare(sql).get(...a) ?? null; } }) }) };
const kvm = new Map();
const KV = { async get(k, type) { if (!kvm.has(k)) return null; const v = kvm.get(k); return type === 'arrayBuffer' ? v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength) : v; }, async put(k, v) { kvm.set(k, v); } };
const ins = db.prepare("INSERT INTO inbox_messages (tenant_id, id, conversation_id, dir, text, at, media_type, media_mime, media_cached) VALUES ('default', ?, 'wa_2010', 'in', '[صورة]', 1, 'image', 'image/jpeg', ?)");
ins.run('wa_old', 1); ins.run('wa_new', 0); ins.run('wa_vid', 0);
db.prepare("UPDATE inbox_messages SET media_type = 'video', media_mime = 'video/mp4' WHERE id = 'wa_vid'").run();

assert.deepEqual(mediaOfRow(db.prepare("SELECT * FROM inbox_messages WHERE id = 'wa_old'").get()).w, undefined, 'no size before it is known');
assert.deepEqual(await saveDims(D1, 'default', 'wa_old', new Uint8Array([9, 9])), null, 'unknown format: nothing stored');

// rows stored before 0028: the size is filled the first time the photo is served
kvm.set(mediaKey('default', 'wa_old'), jpeg(900, 1200));
const err = (code, msg, status) => new Response(JSON.stringify({ code }), { status });
const res = await mediaResponse({ DB: D1, KV }, 'default', 'wa_old', err, 'r1');
assert.equal(res.status, 200);
const row = db.prepare("SELECT * FROM inbox_messages WHERE id = 'wa_old'").get();
assert.deepEqual([row.media_w, row.media_h], [900, 1200], 'size saved on first serve');
const md = mediaOfRow(row);
assert.deepEqual([md.w, md.h], [900, 1200], 'API returns w/h with the media');

// Meta direct: size stored when the photo is downloaded
const f = async (u) => (String(u).includes('graph.facebook.com') ? { ok: true, async json() { return { url: 'https://lookaside.fbsbx.com/x', mime_type: 'image/png' }; } } : { ok: true, async arrayBuffer() { return png(1254, 941).buffer; } });
assert.equal(await fetchAndStore({ DB: D1, KV, WA_TOKEN: 't' }, 'default', 'wa_new', 'MEDIA_1', f), true);
const r2 = db.prepare("SELECT media_cached, media_w, media_h FROM inbox_messages WHERE id = 'wa_new'").get();
assert.deepEqual([r2.media_cached, r2.media_w, r2.media_h], [1, 1254, 941], 'size stored with the download');

// a video never gets a size from its bytes
kvm.set(mediaKey('default', 'wa_vid'), png(10, 10)); db.prepare("UPDATE inbox_messages SET media_cached = 1 WHERE id = 'wa_vid'").run();
await mediaResponse({ DB: D1, KV }, 'default', 'wa_vid', err, 'r2');
assert.equal(db.prepare("SELECT media_w FROM inbox_messages WHERE id = 'wa_vid'").get().media_w, null, 'video left alone');

console.log('backend-wa-dims check OK');
