// WA-META-DIRECT (owner 2026-12-06: «انا مش عايز البوت اصلا … بس عايز الرسايل تبقى تتخزن عشان التقييم بعدين»):
// Meta's WhatsApp webhook writes straight into the NOVA inbox tables (inbox_conversations / inbox_messages,
// tenant = historyTenant), with no pharmacy bot and no Google Apps Script in the path. Nothing is ever sent to a customer.
//  - field "messages": customer messages            -> wa_<wamid>, dir in
//  - field "smb_message_echoes": replies the team typed in the WhatsApp Business app on the phone (coexistence)
//                                                    -> we_<wamid>, dir out, kind 'pharm' (counts as a staff reply)
//  - statuses and every other field are ignored.
// Media bytes are downloaded from the Graph API after the webhook has answered (waitUntil) and kept in KV with NO expiry
// (owner chose option B: no R2). The scheduled hook retries, once, a download that was interrupted.
// Flag NOVA_WA_META_DIRECT === '1' (default OFF). Secrets by NAME only: WA_APP_SECRET (signature, checked by the route),
// WA_TOKEN (media download). The token is only ever sent to graph.facebook.com and Meta's media host.
import { ingestDirect } from './whatsapp-bridge.js';
import { historyTenant } from './inbox-history.js';
import { isMediaType, putMediaBytes, saveDims, saveAvMeta } from './inbox-media.js';

export const MAX_MEDIA_DOWNLOAD = 20 * 1024 * 1024; // KV allows 25 MiB per value
export const RETRY_LIMIT = 5;          // media rows retried per scheduled run
export const RETRY_MIN_AGE_MS = 2 * 60 * 1000;
export const RETRY_MAX_AGE_MS = 2 * 24 * 3600 * 1000;
// WA-BIGMEDIA: files the old bot skipped at 5 MB can still come from Graph while Meta keeps them (~30 days).
export const BIG_RETRY_MAX_AGE_MS = 29 * 24 * 3600 * 1000;
export const BIG_RETRY_LIMIT = 2;      // big files per scheduled run (each up to 20 MB)

export function waMetaDirectEnabled(env) { return !!env && env.NOVA_WA_META_DIRECT === '1'; }

const s = (v, n = 4000) => (typeof v === 'string' && v.trim() ? v.slice(0, n) : null);
const join = (a) => a.filter(Boolean).join(' ');

// One Meta message object -> the content part of an ingestDirect item ({ type, text, media_* }), or null to skip.
export function contentOf(m) {
  if (!m || typeof m !== 'object') return null;
  const t = m.type;
  if (t === 'text') return s(m.text && m.text.body) ? { type: 'text', text: s(m.text.body) } : null;
  if (isMediaType(t)) {
    const o = m[t] && typeof m[t] === 'object' ? m[t] : {};
    return { type: t, text: s(o.caption, 3000), media_id: s(o.id, 200), mime_type: s(o.mime_type, 120), filename: s(o.filename, 200) };
  }
  let text = null;
  if (t === 'location') {
    const l = m.location || {};
    const pos = Number.isFinite(Number(l.latitude)) && Number.isFinite(Number(l.longitude)) ? '(' + Number(l.latitude) + ', ' + Number(l.longitude) + ')' : null;
    text = join(['[موقع]', s(l.name, 200), s(l.address, 300), pos]);
  } else if (t === 'contacts') {
    const cs = Array.isArray(m.contacts) ? m.contacts : [];
    text = join(['[جهة اتصال]', ...cs.slice(0, 5).map((c) => join([s(c && c.name && c.name.formatted_name, 100), ...((c && Array.isArray(c.phones) ? c.phones : []).slice(0, 3).map((p) => s(p && p.phone, 40)))]))]);
  } else if (t === 'reaction') {
    const e = s(m.reaction && m.reaction.emoji, 20);
    if (!e) return null; // reaction removed
    text = '[تفاعل] ' + e;
  } else if (t === 'button') {
    text = s(m.button && m.button.text, 500);
  } else if (t === 'interactive') {
    const i = m.interactive || {};
    text = s(i.button_reply && i.button_reply.title, 500) || s(i.list_reply && i.list_reply.title, 500);
  } else if (t === 'order') {
    text = '[طلب من الكتالوج]';
  } else {
    text = '[رسالة غير مدعومة]';
  }
  return text ? { type: 'text', text } : null;
}

// Meta webhook payload -> ingestDirect items. Pure, no network.
export function metaToItems(payload) {
  const items = [];
  for (const entry of (payload && Array.isArray(payload.entry) ? payload.entry : [])) {
    for (const ch of (entry && Array.isArray(entry.changes) ? entry.changes : [])) {
      const v = ch && ch.value;
      if (!v || typeof v !== 'object') continue;
      const pid = s(v.metadata && v.metadata.phone_number_id, 64);
      if (ch.field === 'messages') {
        const names = {};
        for (const c of Array.isArray(v.contacts) ? v.contacts : []) if (c && s(c.wa_id, 40)) names[c.wa_id] = s(c.profile && c.profile.name, 120);
        for (const m of Array.isArray(v.messages) ? v.messages : []) {
          const id = s(m && m.id, 200), from = s(m && m.from, 40), c = contentOf(m);
          if (!id || !from || !c) continue;
          items.push({ id, from, timestamp: s(m.timestamp, 20), name: names[from] || null, phone_number_id: pid, direction: 'in', ...c });
        }
      } else if (ch.field === 'smb_message_echoes') {
        for (const m of Array.isArray(v.message_echoes) ? v.message_echoes : []) {
          const id = s(m && m.id, 200), to = s(m && m.to, 40), c = contentOf(m);
          if (!id || !to || !c) continue;
          items.push({ id, from: to, timestamp: s(m.timestamp, 20), phone_number_id: pid, direction: 'out', echo: true, ...c });
        }
      }
    }
  }
  return items;
}

export const messageIdOf = (it) => (it.direction === 'out' ? (it.echo ? 'we_' : 'wb_') : 'wa_') + it.id;

// The media URL Graph returns must be Meta's own https host: the token is never sent anywhere else.
export function metaMediaHostOk(u) {
  try { const x = new URL(u); return x.protocol === 'https:' && (/(^|\.)fbsbx\.com$/.test(x.hostname) || /(^|\.)facebook\.com$/.test(x.hostname) || /(^|\.)whatsapp\.net$/.test(x.hostname)); }
  catch { return false; }
}

// Download one media file from Meta. Returns { bytes, mime, size } or { skipped: 'too_large'|'no_token'|'fetch_failed' }.
export async function downloadMetaMedia(env, mediaId, f = (env && env.NOVA_FETCH) || globalThis.fetch) {
  const tok = env && env.WA_TOKEN;
  if (typeof tok !== 'string' || !tok) return { skipped: 'no_token' };
  if (typeof mediaId !== 'string' || !/^[A-Za-z0-9_.:-]{1,200}$/.test(mediaId)) return { skipped: 'fetch_failed' };
  const ver = /^v\d{1,3}\.\d$/.test(String(env.WA_GRAPH_VERSION || '')) ? env.WA_GRAPH_VERSION : 'v21.0';
  const auth = { Authorization: 'Bearer ' + tok };
  try {
    const r1 = await f('https://graph.facebook.com/' + ver + '/' + encodeURIComponent(mediaId), { headers: auth });
    if (!r1 || !r1.ok) return { skipped: 'fetch_failed' };
    const j = await r1.json();
    if (!j || typeof j.url !== 'string' || !metaMediaHostOk(j.url)) return { skipped: 'fetch_failed' };
    if (Number(j.file_size) > MAX_MEDIA_DOWNLOAD) return { skipped: 'too_large', size: Number(j.file_size) };
    const r2 = await f(j.url, { headers: auth });
    if (!r2 || !r2.ok) return { skipped: 'fetch_failed' };
    const bytes = new Uint8Array(await r2.arrayBuffer());
    if (!bytes.length) return { skipped: 'fetch_failed' };
    if (bytes.length > MAX_MEDIA_DOWNLOAD) return { skipped: 'too_large', size: bytes.length };
    return { bytes, mime: s(j.mime_type, 120), size: bytes.length };
  } catch { return { skipped: 'fetch_failed' }; }
}

// Download + store one message's media; updates the row. Never throws.
export async function fetchAndStore(env, tenant, mid, mediaId, f) {
  try {
    const r = await downloadMetaMedia(env, mediaId, f);
    if (r.bytes && await putMediaBytes(env.KV, tenant, mid, r.bytes)) {
      await env.DB.prepare('UPDATE inbox_messages SET media_cached = 1, media_skipped = NULL, media_size = ?, media_mime = COALESCE(media_mime, ?) WHERE tenant_id = ? AND id = ?')
        .bind(r.size, r.mime, tenant, mid).run();
      const mk = /^video\//i.test(r.mime || '') ? 'video' : /^audio\//i.test(r.mime || '') ? 'audio' : '';
      if (mk) await saveAvMeta(env.DB, tenant, mid, r.bytes, mk); // WA-VIEW: video box + «0:31» before it loads
      else await saveDims(env.DB, tenant, mid, r.bytes); // WA-DIMS: the chat reserves the photo's real box
      return true;
    }
    // A too_large answer records the real size, so the big-file retry never picks the same file again.
    const size = r.skipped === 'too_large' && Number(r.size) > 0 ? Number(r.size) : null;
    await env.DB.prepare('UPDATE inbox_messages SET media_skipped = ?, media_size = COALESCE(?, media_size) WHERE tenant_id = ? AND id = ?')
      .bind(r.skipped || 'fetch_failed', size, tenant, mid).run();
  } catch { /* the message row itself is already stored */ }
  return false;
}

// Webhook handler body (the route has already checked the flag, the size and the signature). Returns the JSON body.
export async function handleMetaDirect(env, payload, waitUntil = null, now = Date.now()) {
  const tenant = historyTenant(env), items = metaToItems(payload), fresh = [];
  const r = await ingestDirect(env.DB, tenant, items, now, null, fresh);
  const media = items.filter((it) => isMediaType(it.type) && it.media_id).map((it) => [messageIdOf(it), it.media_id]);
  if (media.length && env.KV) {
    const job = (async () => { for (const [mid, id] of media) await fetchAndStore(env, tenant, mid, id); })();
    if (typeof waitUntil === 'function') { try { waitUntil(job); } catch { await job; } } else await job;
  }
  return { ...r, media: media.length, fresh };
}

// Scheduled: one more try for media whose background download never finished (row still not cached, never marked).
// WA-READS: run every RETRY_EVERY_MIN minutes (the cron fires every minute); both queries match the partial index
// idx_inbox_messages_media_todo (media_id IS NOT NULL AND media_cached IS NOT 1), so they read only rows still to fetch.
export const RETRY_EVERY_MIN = 10;
export const retryDue = (scheduledTime) => new Date(Number(scheduledTime) || Date.now()).getUTCMinutes() % RETRY_EVERY_MIN === 0;
const MS_AT = "(CASE WHEN at > 0 AND at < 1000000000000 THEN at * 1000 ELSE at END)";
const MEDIA_TODO = "SELECT id, media_id FROM inbox_messages WHERE tenant_id = ? AND (id LIKE 'wa\\_%' ESCAPE '\\' OR id LIKE 'we\\_%' ESCAPE '\\') AND media_id IS NOT NULL AND media_cached IS NOT 1 AND ";
export const RETRY_SQL = MEDIA_TODO + 'media_skipped IS NULL AND ' + MS_AT + ' BETWEEN ? AND ? ORDER BY ' + MS_AT + ' DESC LIMIT ?';
// WA-BIGMEDIA: skipped as too large under the old 5 MB limit, but known to fit today's limit. One try each:
// success clears media_skipped; a failure becomes fetch_failed (or too_large with the real size) and is not picked again.
export const BIG_RETRY_SQL = MEDIA_TODO + "media_skipped = 'too_large' AND media_size > 0 AND media_size <= ? AND " + MS_AT + ' BETWEEN ? AND ? ORDER BY ' + MS_AT + ' DESC LIMIT ?';
export async function scheduledMetaMediaRetry(env, now = Date.now()) {
  if (!waMetaDirectEnabled(env) || !env.DB || !env.KV) return null;
  const tenant = historyTenant(env);
  const { results } = await env.DB.prepare(RETRY_SQL).bind(tenant, now - RETRY_MAX_AGE_MS, now - RETRY_MIN_AGE_MS, RETRY_LIMIT).all();
  const big = await env.DB.prepare(BIG_RETRY_SQL).bind(tenant, MAX_MEDIA_DOWNLOAD, now - BIG_RETRY_MAX_AGE_MS, now - RETRY_MIN_AGE_MS, BIG_RETRY_LIMIT).all();
  const rows = (results || []).concat(big.results || []);
  let ok = 0;
  for (const row of rows) if (await fetchAndStore(env, tenant, row.id, row.media_id)) ok++;
  return { tried: rows.length, ok };
}
