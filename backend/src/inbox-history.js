// FIX46: read-only WhatsApp chat history for the in-app conversations screen. SELECT only: never writes, deletes or sends.
// SEC-01 / S1-07 (2026-11-19): every /inbox/history/* route (read, send, media, link-names, push) needs a signed-in STAFF
// session (Authorization: Bearer <access token> from POST /api/v1/auth/login, auth/auth.js) on EVERY NOVA_ENV, staging and
// preview included. The UX400 "pinless on staging/preview" opening is closed: a logged-out caller gets 401 and no chat data.
// Transition: until PIN_TRANSITION_UNTIL the old pharmacy PIN (X-Nova-Pin == env.NOVA_API_PIN, >= 12 chars) is still accepted
// so an already-open device keeps working while staff accounts are created; after that date only a staff session opens it.
// Failed PIN attempts are rate limited per client IP in KV (10 per 15 minutes).
import { sha256Hex, authenticate } from './auth/auth.js';
import { waIsHandoff, waTopics } from './wa-metrics.js';
import { mediaKind } from './wa-kpis.js';
import { mediaOfRow, mediaResponse } from './inbox-media.js';

const FAIL_MAX = 10;
const FAIL_WINDOW_S = 900;
const MS = (col) => `(CASE WHEN ${col} > 0 AND ${col} < 1000000000000 THEN ${col} * 1000 ELSE ${col} END)`;
const KIND = { u: 'in', b: 'bot', p: 'pharm', s: 'sys' };

export const historyTenant = (env) => String((env && env.WA_HISTORY_TENANT) || 'default');
export const atMs = (v) => { const n = Number(v) || 0; return n > 0 && n < 1e12 ? n * 1000 : n; };

// Backfilled ids are h_<u|b|p|s>_<hash>; live WhatsApp ids are wa_<wamid> (incoming) or m_<uuid>.
export function kindOf(id, dir) {
  const m = /^h_([ubps])_/.exec(String(id || ''));
  if (m) return KIND[m[1]];
  if (/^wb_/.test(String(id || ''))) return 'bot'; // FIX51: bot reply forwarded by the bridge
  if (/^ps_/.test(String(id || ''))) return 'pharm'; // WA-SEND: pharmacist reply sent from NOVA
  if (/^we_/.test(String(id || ''))) return 'pharm'; // WA-META-DIRECT: reply typed in the WhatsApp app on the phone (Meta echo)
  if (/^sf_/.test(String(id || ''))) return 'sys'; // WhatsApp accepted a message but failed to deliver it: a system line forwarded by the bot
  return dir === 'out' ? 'out' : 'in';
}
const toMsg = (r) => { const o = { id: r.id, dir: r.dir, kind: kindOf(r.id, r.dir), text: r.text, at: atMs(r.at), status: r.status || null }; const md = mediaOfRow(r); if (md) o.media = md; return o; };

async function safeEq(a, b) {
  const [x, y] = await Promise.all([sha256Hex(String(a)), sha256Hex(String(b))]);
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0 && x.length === y.length;
}

// SEC-01: the old pharmacy PIN is accepted only during this documented transition (UTC end of day). Afterwards: staff session only.
export const PIN_TRANSITION_UNTIL = '2026-12-31T23:59:59Z';
export const pinTransitionOpen = (nowMs = Date.now()) => nowMs <= Date.parse(PIN_TRANSITION_UNTIL);
const PINLESS_ENVS = Object.freeze(['staging', 'preview']);
export const historyPinless = (env) => !!env && String(env.NOVA_STAFF_GATE || '') !== '1' && PINLESS_ENVS.includes(String(env.NOVA_ENV || ''));
const hasBearer = (request) => /^Bearer\s+\S/.test(request.headers.get('Authorization') || '');

// Returns { session } (staff session, or null when the transition PIN opened it) or { bad: {status, code, message_ar} }.
export async function historyAccess(request, env, opts = {}) {
  if (!env || !env.DB) return { bad: { status: 503, code: 'HISTORY_NOT_CONFIGURED', message_ar: 'سجل المحادثات غير مفعّل.' } };
  // SEC-01c (owner Ahmed 2026-11-19 22:18 Riyadh): staff gate OFF by default on the STAGING/PREVIEW backend again (UX400 pinless),
  // so the team can use WhatsApp on the preview link. Set NOVA_STAFF_GATE='1' to require a staff session there again.
  // Every other NOVA_ENV (production, dev, unset, unknown) is unchanged: staff session or transition PIN.
  if (historyPinless(env) && !hasBearer(request)) return { session: null };
  if (hasBearer(request)) {
    if (!env.KV) return { bad: { status: 503, code: 'HISTORY_NOT_CONFIGURED', message_ar: 'سجل المحادثات غير مفعّل.' } };
    let a;
    try { a = await authenticate(request, env); } catch { a = { fail: { status: 401, code: 'AUTH_EXPIRED', message_ar: 'انتهت الجلسة. سجّل الدخول مرة أخرى.' } }; }
    if (a.fail) return { bad: { status: 401, code: a.fail.code, message_ar: a.fail.message_ar } };
    return { session: a.session };
  }
  const given = request.headers.get('X-Nova-Pin') || '';
  if (!given || !pinTransitionOpen(opts.now ? opts.now() : Date.now())) {
    return { bad: { status: 401, code: 'AUTH_REQUIRED', message_ar: 'سجّل الدخول بحساب الصيدلية لعرض المحادثات.' } };
  }
  const pin = env.NOVA_API_PIN;
  if (!pin || String(pin).length < 12) return { bad: { status: 503, code: 'HISTORY_NOT_CONFIGURED', message_ar: 'سجل المحادثات غير مفعّل.' } };
  const ip = request.headers.get('CF-Connecting-IP') || 'anon';
  const key = 'histfail:' + (await sha256Hex(ip)).slice(0, 32);
  let fails = 0;
  try { fails = Number(env.KV ? await env.KV.get(key) : 0) || 0; } catch { fails = 0; }
  if (fails >= FAIL_MAX) return { bad: { status: 429, code: 'RATE_LIMITED', message_ar: 'محاولات كثيرة. حاول بعد ربع ساعة.' } };
  if (!(await safeEq(given, pin))) {
    try { if (env.KV) await env.KV.put(key, String(fails + 1), { expirationTtl: FAIL_WINDOW_S }); } catch { /* fail open on KV errors */ }
    return { bad: { status: 401, code: 'PIN_INVALID', message_ar: 'رقم PIN غير صحيح.' } };
  }
  return { session: null };
}

// Kept for the routes that only need allow/deny: null when allowed, otherwise {status, code, message_ar}.
export async function checkPin(request, env, opts) {
  const r = await historyAccess(request, env, opts);
  return r.bad || null;
}

// WA-SPEED (owner 2026-12-06 «ليه بطء كدا»): the list used one query per conversation for its last message (106 D1 round trips).
// WA-READS (2026-12-06, the account hit D1's free 5M row reads/day): the list was re-read in full by every 4 s poll
// (~11,500 rows: a COUNT per conversation + a window query). Now the full list is ONE scan of the messages (count and
// last message per conversation via SQLite's max() bare-column rule) + the conversations, and polls ask
// «what changed since version N» (inbox_ver, migration 0030): 1 row when nothing changed, only the changed chats otherwise.
const CONV_SQL = 'SELECT id, customer, updated_at FROM inbox_conversations WHERE tenant_id = ? ORDER BY ' + MS('updated_at') + ' DESC, id ASC LIMIT 300';
// k_ orders by time, then rowid (newest insert wins a tie), like the chat itself; the bare columns (*) come from that row.
// ms * 4096 stays below 2^53 until 2039, so D1 returns k_ as an exact JS number.
const AGG_SQL = 'SELECT COUNT(*) AS n_, MAX(' + MS('at') + ' * 4096 + (rowid % 4096)) AS k_, * FROM inbox_messages WHERE tenant_id = ? GROUP BY conversation_id';
const ONE_SQL = 'SELECT COUNT(*) OVER () AS n_, * FROM inbox_messages WHERE tenant_id = ? AND conversation_id = ? ORDER BY ' + MS('at') + ' DESC, rowid DESC LIMIT 1';
export const DELTA_MAX = 40;
const convOut = (c, last, n) => ({ id: c.id, customer: c.customer || c.id, updatedAt: atMs(c.updated_at), count: Number(n) || 0, last: last ? toMsg(last) : null });
export async function listHistory(db, t) {
  const [{ results }, agg] = await Promise.all([db.prepare(CONV_SQL).bind(t).all(), db.prepare(AGG_SQL).bind(t).all()]);
  const lastOf = new Map();
  for (const r of (agg && agg.results) || []) lastOf.set(r.conversation_id, r);
  return (results || []).map((c) => { const l = lastOf.get(c.id); return convOut(c, l, l && l.n_); });
}
// The inbox change counter (migration 0030), or null before 0030 is applied.
export async function inboxVersion(db, t) {
  try { const r = await db.prepare('SELECT v FROM inbox_ver WHERE tenant_id = ?').bind(t).first(); return r ? Number(r.v) || 0 : 0; } catch { return null; }
}
// GET conversations[?since=N]: { conversations, v } | { unchanged: true, v } | { delta: true, conversations: <changed only>, v }.
export async function listChanges(db, t, since) {
  const v = await inboxVersion(db, t); // read first: a write after this is seen again by the next poll, never lost
  if (v === null) return { conversations: await listHistory(db, t) };
  const s = since == null || since === '' ? NaN : Number(since);
  if (Number.isSafeInteger(s) && s > 0 && s <= v) {
    if (s === v) return { unchanged: true, v };
    const { results } = await db.prepare('SELECT id, customer, updated_at FROM inbox_conversations WHERE tenant_id = ? AND ver > ? ORDER BY ver DESC LIMIT ?').bind(t, s, DELTA_MAX + 1).all();
    const ch = results || [];
    if (ch.length <= DELTA_MAX) {
      const lasts = await Promise.all(ch.map((c) => db.prepare(ONE_SQL).bind(t, c.id).first()));
      return { delta: true, v, conversations: ch.map((c, i) => convOut(c, lasts[i], lasts[i] && lasts[i].n_)) };
    }
  }
  return { v, conversations: await listHistory(db, t) };
}

// A reply sent from NOVA is stored as ps_<uuid> (kind 'pharm'); the bot forwards the same message back as wb_<wamid> (kind 'bot').
// When both exist (same text/caption, within 3 minutes) they are ONE message: hide the bot's copy. Read-time only, nothing is deleted,
// so it also cleans up chats that were already doubled. Two ps_ rows with the same text are two real sends and both stay.
export const ECHO_WINDOW_MS = 180000;
export function dropBotEchoes(msgs) {
  const pharm = msgs.filter((m) => m.dir === 'out' && m.kind === 'pharm');
  if (!pharm.length) return msgs;
  const taken = new Set();
  return msgs.filter((m) => {
    if (m.dir !== 'out' || m.kind !== 'bot') return true;
    const twin = pharm.find((p) => !taken.has(p.id) && (p.text || '') === (m.text || '') && !!p.media === !!m.media && Math.abs(p.at - m.at) <= ECHO_WINDOW_MS);
    if (!twin) return true;
    taken.add(twin.id); // one bot copy per sent message
    return false;
  });
}

export async function getHistory(db, t, id) {
  const cid = typeof id === 'string' && id.length > 0 && id.length <= 80 ? id : null;
  if (!cid) return null;
  const c = await db.prepare('SELECT id, customer, updated_at FROM inbox_conversations WHERE tenant_id = ? AND id = ?').bind(t, cid).first();
  if (!c) return null;
  const { results } = await db.prepare(
    'SELECT * FROM (SELECT rowid AS rid, ' + MS('at') + ' AS ams, * FROM inbox_messages WHERE tenant_id = ? AND conversation_id = ? ORDER BY ams DESC, rowid DESC LIMIT 1000) ORDER BY ams ASC, rid ASC',
  ).bind(t, cid).all();
  return { id: c.id, customer: c.customer || c.id, updatedAt: atMs(c.updated_at), messages: dropBotEchoes((results || []).map(toMsg)) };
}

// UX300: slim, text-free events for the response-time dashboard (SELECT only). Message text is read only to tag
// handoffs/topics server-side and is never returned.
export async function metricsData(db, t) {
  const cs = await db.prepare('SELECT id, customer, assignee FROM inbox_conversations WHERE tenant_id = ? LIMIT 5000').bind(t).all();
  const ms = await db.prepare('SELECT id, conversation_id AS c, dir, text, at FROM inbox_messages WHERE tenant_id = ? ORDER BY ' + MS('at') + ' ASC, rowid ASC LIMIT 60000').bind(t).all();
  // UX430: staff name for pharmacist replies sent from NOVA (wa_send_log.sent_by, matched by chat + time), else the chat's
  // assignee. SELECT only; an older DB without wa_send_log simply yields no names.
  let sends = [];
  try {
    const sl = await db.prepare("SELECT conversation_id AS c, sent_by AS by, finished_at AS f FROM wa_send_log WHERE tenant_id = ? AND status = 'sent' AND sent_by IS NOT NULL LIMIT 20000").bind(t).all();
    sends = sl.results || [];
  } catch { sends = []; }
  const sendsBy = {};
  for (const x of sends) (sendsBy[x.c] = sendsBy[x.c] || []).push(x);
  const assignee = {};
  for (const c of cs.results || []) if (c.assignee) assignee[c.id] = String(c.assignee).slice(0, 60);
  const staffOf = (c, at) => {
    let best = null, bd = 120001;
    for (const s of sendsBy[c] || []) { const d = Math.abs(atMs(s.f) - at); if (d < bd) { bd = d; best = s.by; } }
    return best ? String(best).slice(0, 60) : (assignee[c] || null);
  };
  const events = (ms.results || []).map((r) => {
    const k = kindOf(r.id, r.dir), e = { c: r.c, k, t: atMs(r.at) };
    if (k === 'sys' && waIsHandoff(r.text)) e.h = 1;
    if (k === 'in') { const tp = waTopics(r.text); if (tp.length) e.tp = tp; }
    if (k !== 'sys') { const m = mediaKind(r.text); if (m) e.m = m; }
    if (k === 'pharm' || k === 'out') { const s = staffOf(r.c, e.t); if (s) e.s = s; }
    return e;
  });
  return { customers: (cs.results || []).map((c) => ({ id: c.id, name: c.customer || c.id })), events };
}

export function registerInboxHistoryRoutes(route, { errorResponse }) {
  const guard = (handler) => async (ctx) => {
    const { env, requestId, request, url } = ctx;
    const bad = await checkPin(request, env);
    if (bad) return errorResponse(bad.code, bad.message_ar, bad.status, requestId);
    try {
      return { ok: true, ...(await handler({ db: env.DB, t: historyTenant(env), url })), requestId };
    } catch {
      return errorResponse('HISTORY_FAILED', 'تعذّر تحميل المحادثات. حاول مرة أخرى.', 503, requestId);
    }
  };
  route('GET', '/api/v1/inbox/history/conversations', guard(async ({ db, t, url }) => listChanges(db, t, url.searchParams.get('since'))));
  route('GET', '/api/v1/inbox/history/metrics', guard(async ({ db, t }) => ({ data: await metricsData(db, t) })));
  // UX405: cached media bytes (KV) for one message; same gate as the chat history. Arabic JSON fallback when absent.
  route('GET', '/api/v1/inbox/history/media', async (ctx) => {
    const { env, requestId, request, url } = ctx;
    const bad = await checkPin(request, env);
    if (bad) return errorResponse(bad.code, bad.message_ar, bad.status, requestId);
    try { return await mediaResponse(env, historyTenant(env), url.searchParams.get('id') || '', errorResponse, requestId); }
    catch { return errorResponse('MEDIA_FAILED', 'تعذّر تحميل الملف. حاول مرة أخرى.', 503, requestId); }
  });
  route('GET', '/api/v1/inbox/history/conversation', guard(async ({ db, t, url }) => {
    const c = await getHistory(db, t, url.searchParams.get('id') || '');
    return c ? { conversation: c } : { conversation: null };
  }));
}
