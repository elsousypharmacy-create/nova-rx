// UX405: incoming WhatsApp media for the conversations screen. Bytes arrive base64-encoded from the pharmacy bot
// (contract v1: media_base64 / mime_type / media_size / media_skipped) and are cached in KV only (no R2, no D1 blobs).
// The Worker never fetches Graph and never needs WA_TOKEN. Download URLs are never stored or logged.
export const MEDIA_TYPES = Object.freeze(['image', 'sticker', 'audio', 'video', 'document']);
export const SKIP_REASONS = Object.freeze(['too_large', 'fetch_failed', 'no_url', 'no_token', 'bad_id']);
export const MAX_MEDIA_BYTES = 6 * 1024 * 1024; // GAS caps at 5 MB; small headroom, KV allows 25 MB per value
export const MEDIA_TTL_S = 30 * 24 * 3600;
export const PLACEHOLDER = Object.freeze({ image: '[صورة]', sticker: '[ملصق]', audio: '[رسالة صوتية]', video: '[فيديو]', document: '[مستند]' });

// Served content types: anything else is sent as application/octet-stream + attachment (never rendered as HTML/SVG).
const SAFE_MIME = /^(image\/(jpeg|png|webp|gif)|audio\/(ogg|mpeg|mp4|aac|amr|wav|webm)|video\/(mp4|3gpp|webm|quicktime)|application\/pdf)$/;
const INLINE = /^(image|audio|video)\//;

const str = (v, n) => (typeof v === 'string' && v ? v.slice(0, n) : null);
export const isMediaType = (t) => MEDIA_TYPES.includes(t);
export const cleanMime = (v) => { const m = /^([a-z0-9.+-]+\/[a-z0-9.+-]+)/i.exec(String(v || '')); return m ? m[1].toLowerCase() : null; };
export const mediaKey = (tenant, mid) => 'wamedia:' + tenant + ':' + mid;

// Contract item (or Meta message object part) -> normalized media meta; null for non-media.
export function mediaMeta(it) {
  const type = it && it.type;
  if (!isMediaType(type)) return null;
  const size = Number(it.media_size);
  return {
    type,
    id: str(it.media_id, 200),
    mime: cleanMime(it.mime_type),
    filename: str(it.filename, 200),
    size: Number.isFinite(size) && size >= 0 ? Math.round(size) : null,
    skipped: SKIP_REASONS.includes(it.media_skipped) ? it.media_skipped : null,
    caption: str(it.text, 3000),
  };
}

export function decodeBase64(b64) {
  if (typeof b64 !== 'string' || !b64) return null;
  const s = b64.replace(/\s+/g, '');
  if (s.length % 4 === 1 || !/^[A-Za-z0-9+/]*={0,2}$/.test(s) || (s.length * 3) / 4 > MAX_MEDIA_BYTES + 3) return null;
  let bin;
  try { bin = atob(s); } catch { return null; }
  if (bin.length > MAX_MEDIA_BYTES) return null;
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// Cache the bytes in KV. Returns true when cached. Failures never throw (the message is still stored).
export async function cacheMedia(kv, tenant, mid, b64) {
  const bytes = decodeBase64(b64);
  if (!bytes || !bytes.length) return false;
  return putMediaBytes(kv, tenant, mid, bytes);
}

// Owner 2026-12-06 (option B, no R2): media is kept for later review, so KV values no longer expire.
// MEDIA_TTL_S stays exported for older callers/tests but is not applied any more.
export async function putMediaBytes(kv, tenant, mid, bytes) {
  if (!kv || typeof kv.put !== 'function' || !bytes || !bytes.length) return false;
  try { await kv.put(mediaKey(tenant, mid), bytes); return true; } catch { return false; }
}

// WA-DIMS: pixel size from the image header (PNG, GIF, WebP, JPEG incl. EXIF rotation 5-8), or null. JPEG is walked
// segment by segment (phone photos can carry 250 KB+ of metadata before the size); never throws. Used so the chat can reserve the photo's real box before the bytes arrive.
export function imageDims(input) {
  try {
    const b = input instanceof Uint8Array ? input : new Uint8Array(input || []);
    const n = b.length;
    const u16 = (i, le) => (le ? b[i] | (b[i + 1] << 8) : (b[i] << 8) | b[i + 1]);
    const u32be = (i) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
    const ok = (w, h) => (w > 0 && h > 0 && w <= 30000 && h <= 30000 ? [w, h] : null);
    if (n >= 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return ok(u32be(16), u32be(20));
    if (n >= 10 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return ok(u16(6, true), u16(8, true));
    if (n >= 30 && b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) {
      const c = String.fromCharCode(b[12], b[13], b[14], b[15]);
      if (c === 'VP8 ') return ok(u16(26, true) & 0x3fff, u16(28, true) & 0x3fff);
      if (c === 'VP8L') { const v = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24); return ok((v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1); }
      if (c === 'VP8X') return ok(1 + (b[24] | (b[25] << 8) | (b[26] << 16)), 1 + (b[27] | (b[28] << 8) | (b[29] << 16)));
      return null;
    }
    if (n >= 4 && b[0] === 0xff && b[1] === 0xd8) {
      let i = 2, rot = false;
      while (i + 9 < n) {
        if (b[i] !== 0xff) return null;
        const m = b[i + 1];
        if (m === 0xff) { i++; continue; }
        if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
        if (m === 0xd9 || m === 0xda) return null;
        const len = u16(i + 2);
        if (m === 0xe1 && b[i + 4] === 0x45 && b[i + 5] === 0x78 && b[i + 6] === 0x69 && b[i + 7] === 0x66) { // Exif orientation
          const t = i + 10, le = b[t] === 0x49, rd16 = (k) => u16(t + k, le), rd32 = (k) => (le ? (b[t + k] | (b[t + k + 1] << 8) | (b[t + k + 2] << 16) | (b[t + k + 3] << 24)) >>> 0 : u32be(t + k));
          const ifd = rd32(4), cnt = t + ifd + 2 <= n ? rd16(ifd) : 0;
          for (let e = 0; e < cnt && t + ifd + 2 + e * 12 + 10 <= n; e++) { const o = ifd + 2 + e * 12; if (rd16(o) === 0x0112) { const v = rd16(o + 8); rot = v >= 5 && v <= 8; break; } }
        }
        if ((m >= 0xc0 && m <= 0xc3) || (m >= 0xc5 && m <= 0xc7) || (m >= 0xc9 && m <= 0xcb) || (m >= 0xcd && m <= 0xcf)) {
          const h = u16(i + 5), w = u16(i + 7);
          return rot ? ok(h, w) : ok(w, h);
        }
        i += 2 + len;
      }
    }
  } catch { /* unknown format */ }
  return null;
}

// WA-VIEW: MP4 / MOV / 3GP: picture size of the video track (rotation applied) and length in seconds, or null.
// Boxes are walked by size (the index can sit after the video data); never throws.
export function mp4Info(input) {
  try {
    const b = input instanceof Uint8Array ? input : new Uint8Array(input || []);
    const n = b.length;
    const u32 = (i) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
    const i32 = (i) => u32(i) | 0;
    const u64 = (i) => u32(i) * 4294967296 + u32(i + 4);
    const type = (i) => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
    const boxes = (start, end, fn) => {
      let i = start, guard = 0;
      while (i + 8 <= end && guard++ < 100000) {
        let size = u32(i), head = 8;
        if (size === 1) { if (i + 16 > end) return; size = u64(i + 8); head = 16; } else if (size === 0) size = end - i;
        if (size < head || i + size > end) { if (i + head <= end) fn(type(i + 4), i + head, end); return; }
        fn(type(i + 4), i + head, i + size);
        i += size;
      }
    };
    if (n < 12 || type(4) !== 'ftyp') return null;
    let dur = null, w = 0, h = 0;
    boxes(0, n, (t, s, e) => {
      if (t !== 'moov') return;
      boxes(s, e, (t2, s2, e2) => {
        if (t2 === 'mvhd' && s2 + 32 <= e2) {
          const v1 = b[s2] === 1, ts = v1 ? u32(s2 + 20) : u32(s2 + 12), d = v1 ? u64(s2 + 24) : u32(s2 + 16);
          if (ts > 0 && d > 0 && d < 0xffffffff) dur = d / ts;
        }
        if (t2 === 'trak' && !w) boxes(s2, e2, (t3, s3, e3) => {
          if (t3 !== 'tkhd') return;
          const v1 = b[s3] === 1, mx = s3 + (v1 ? 52 : 40), wi = s3 + (v1 ? 88 : 76);
          if (wi + 8 > e3) return;
          const tw = Math.round(u32(wi) / 65536), th = Math.round(u32(wi + 4) / 65536);
          if (tw > 0 && th > 0) { const a = i32(mx), c = i32(mx + 4); const turn = a === 0 && Math.abs(c) === 65536; w = turn ? th : tw; h = turn ? tw : th; }
        });
      });
    });
    const out = {};
    if (w > 0 && h > 0 && w <= 30000 && h <= 30000) { out.w = w; out.h = h; }
    if (dur > 0 && dur < 86400) out.dur = Math.round(dur * 10) / 10;
    return out.w || out.dur ? out : null;
  } catch { return null; }
}

// WA-VIEW: Ogg Opus voice note length in seconds (last page's granule position minus pre-skip, 48 kHz), or null.
export function oggDuration(input) {
  try {
    const b = input instanceof Uint8Array ? input : new Uint8Array(input || []);
    const n = b.length;
    if (n < 47 || b[0] !== 0x4f || b[1] !== 0x67 || b[2] !== 0x67 || b[3] !== 0x53) return null;
    let head = -1;
    for (let i = 0; i + 19 <= Math.min(n, 4096); i++) if (b[i] === 0x4f && b[i + 1] === 0x70 && b[i + 2] === 0x75 && b[i + 3] === 0x73 && b[i + 4] === 0x48 && b[i + 5] === 0x65 && b[i + 6] === 0x61 && b[i + 7] === 0x64) { head = i; break; }
    if (head < 0) return null; // only Opus (WhatsApp voice notes)
    const pre = b[head + 10] | (b[head + 11] << 8);
    for (let i = n - 27; i >= 0; i--) {
      if (b[i] === 0x4f && b[i + 1] === 0x67 && b[i + 2] === 0x67 && b[i + 3] === 0x53) {
        let g = 0; for (let k = 7; k >= 0; k--) g = g * 256 + b[i + 6 + k];
        const d = (g - pre) / 48000;
        return d > 0 && d < 86400 ? Math.round(d * 10) / 10 : null;
      }
    }
  } catch { /* unknown format */ }
  return null;
}

// WA-VIEW: video size + length, voice note length (best effort, never throws). 0 = read but unknown, so it is read once.
export async function saveAvMeta(db, tenant, mid, bytes, kind) {
  if (!db || (kind !== 'video' && kind !== 'audio')) return null;
  const v = mp4Info(bytes) || {};
  const dur = v.dur || (kind === 'audio' ? oggDuration(bytes) : null) || 0;
  const w = kind === 'video' && v.w ? v.w : null, h = kind === 'video' && v.h ? v.h : null;
  try { await db.prepare('UPDATE inbox_messages SET media_dur = ?, media_w = COALESCE(?, media_w), media_h = COALESCE(?, media_h) WHERE tenant_id = ? AND id = ?').bind(dur, w, h, tenant, mid).run(); } catch { return null; }
  return { w, h, dur };
}

// WA-DIMS: store the pixel size of a cached photo (best effort, never throws).
export async function saveDims(db, tenant, mid, bytes) {
  const d = imageDims(bytes);
  if (!d || !db) return null;
  try { await db.prepare('UPDATE inbox_messages SET media_w = ?, media_h = ? WHERE tenant_id = ? AND id = ?').bind(d[0], d[1], tenant, mid).run(); } catch { return null; }
  return d;
}

export function mediaOfRow(r) {
  if (!r || !isMediaType(r.media_type)) return null;
  return { type: r.media_type, mime: r.media_mime || null, filename: r.media_filename || null, size: r.media_size == null ? null : Number(r.media_size),
    skipped: r.media_skipped || null, caption: r.media_caption || null, cached: Number(r.media_cached) === 1,
    ...(Number(r.media_w) > 0 && Number(r.media_h) > 0 ? { w: Number(r.media_w), h: Number(r.media_h) } : {}),
    ...(Number(r.media_dur) > 0 ? { duration: Number(r.media_dur) } : {}) };
}

const MISSING = { too_large: 'الملف أكبر من 20 ميجا، ما اتحفظش هنا. افتحه من واتساب على الموبايل.', fetch_failed: 'تعذّر تحميل الملف من واتساب. افتحه من واتساب على الموبايل.' };
export const missingText = (reason) => MISSING[reason] || 'الملف مش متاح هنا. افتحه من واتساب على الموبايل.';

// GET /api/v1/inbox/history/media?id=<message id>. Same gate as the history routes (checkPin). SELECT + KV read only.
export async function mediaResponse(env, tenant, id, errorResponse, requestId) {
  const mid = typeof id === 'string' && id.length > 0 && id.length <= 120 ? id : null;
  if (!mid) return errorResponse('MEDIA_BAD_ID', 'معرّف الملف غير صالح.', 400, requestId);
  const r = await env.DB.prepare('SELECT media_type, media_mime, media_filename, media_skipped, media_cached, media_w, media_dur FROM inbox_messages WHERE tenant_id = ? AND id = ?').bind(tenant, mid).first();
  if (!r || !isMediaType(r.media_type)) return errorResponse('MEDIA_NOT_FOUND', 'الملف غير موجود.', 404, requestId);
  let bytes = null;
  if (env.KV && Number(r.media_cached) === 1) {
    try { bytes = await env.KV.get(mediaKey(tenant, mid), 'arrayBuffer'); } catch { bytes = null; }
  }
  if (!bytes) return errorResponse('MEDIA_UNAVAILABLE', missingText(r.media_skipped), 404, requestId);
  if ((r.media_type === 'image' || r.media_type === 'sticker') && r.media_w == null) await saveDims(env.DB, tenant, mid, bytes); // WA-DIMS: rows stored before 0028
  if ((r.media_type === 'video' || r.media_type === 'audio') && r.media_dur == null) await saveAvMeta(env.DB, tenant, mid, bytes, r.media_type); // WA-VIEW: rows stored before 0029
  const mime = SAFE_MIME.test(r.media_mime || '') ? r.media_mime : 'application/octet-stream';
  const fname = String(r.media_filename || (mid.replace(/[^\w.-]/g, '_') + '')).replace(/["\\\r\n]/g, '_');
  const disp = (INLINE.test(mime) || mime === 'application/pdf' ? 'inline' : 'attachment') + '; filename="' + fname.replace(/[^\x20-\x7e]/g, '_') + '"; filename*=UTF-8\'\'' + encodeURIComponent(fname);
  return new Response(bytes, { status: 200, headers: {
    'Content-Type': mime, 'Content-Disposition': disp, 'Cache-Control': 'private, max-age=86400',
    'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Cross-Origin-Resource-Policy': 'cross-origin', 'X-Request-Id': requestId,
  } });
}
