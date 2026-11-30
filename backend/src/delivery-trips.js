// DLV-02 NOVA Delivery (owner 2026-11-30): invoice -> delivery job -> driver trip -> delivered + cash custody -> settlement.
// Same flag as OPS-03 (NOVA_DELIVERY=1, default OFF) + D1 `DB` + KV `KV`. Tables: migration 0026 (dlv_*).
// Rules: the invoice is the only source of order data (one job per invoice, idempotent); the driver only accepts and
// confirms; the server owns every transition, the geofence and the money (integer piasters); delivery and settlement are
// separate; every change is an append-only event; repeated taps / retries never double a job, a trip or a cash entry.
import { scopeFromSession } from './security/tenant.js';
import { sha256Hex } from './auth/auth.js';
import { cleanSubscription, encryptPayload, vapidAuth, pushConfigured, PUSH_TTL_S } from './inbox-push.js';

export const dlvEnabled = (env) => !!env && String(env.NOVA_DELIVERY) === '1';
export const STATUSES = ['preparing', 'ready', 'assigned', 'out', 'delivered', 'failed', 'returned', 'cancelled'];
const NEXT = {
  preparing: ['ready', 'assigned', 'cancelled'],
  ready: ['assigned', 'out', 'cancelled', 'preparing'],
  assigned: ['assigned', 'out', 'ready', 'cancelled'],
  out: ['delivered', 'failed'],
  failed: ['returned', 'ready'],
  delivered: [], returned: [], cancelled: [],
};
export const FAIL_REASONS = ['no_answer', 'unavailable', 'wrong_address', 'refused', 'reschedule', 'cancelled', 'other'];
const MANAGER = ['owner', 'pharmacist', 'manager'];
const SETTLERS = ['owner', 'manager', 'pharmacist', 'cashier']; // who may confirm that cash came back from a driver
export const CUSTODY_ACCT = '1010', CASH_ACCT = '1000'; // 1000 = the account NOVA sales already debit; 1010 = cash held by drivers
const SESSION_S = 12 * 3600;

class DlvError extends Error {
  constructor(code, message_ar, status, extra) { super(code); this.code = code; this.message_ar = message_ar; this.status = status; this.extra = extra; }
}
const bad = (m) => new DlvError('DLV_BAD_REQUEST', m || 'بيانات التوصيل غير صالحة.', 400);
const missing = () => new DlvError('DLV_NOT_FOUND', 'طلب التوصيل غير موجود.', 404);
const badState = (m) => new DlvError('DLV_BAD_STATE', m || 'الطلب مش في الحالة اللي تسمح بالخطوة دي.', 409);
const forbidden = (m) => new DlvError('DLV_FORBIDDEN', m || 'العملية دي محتاجة صلاحية مدير.', 403);

const s = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : v == null ? '' : String(v).trim().slice(0, max));
const id8 = (p) => { const b = new Uint8Array(8); crypto.getRandomValues(b); return p + Array.from(b, (x) => x.toString(16).padStart(2, '0')).join(''); };
const piasters = (v) => { const n = Number(v); if (!Number.isFinite(n) || n < 0 || n > 1e7) throw bad('المبلغ غير صالح.'); return Math.round(n * 100); };
const num = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const lat_ = (v) => { const n = num(v); return n !== null && n >= -90 && n <= 90 ? n : null; };
const lng_ = (v) => { const n = num(v); return n !== null && n >= -180 && n <= 180 ? n : null; };
const safeEq = (a, b) => { a = String(a); b = String(b); if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const nowS = (env) => (env && env.NOVA_NOW ? Number(env.NOVA_NOW) : Math.floor(Date.now() / 1000));
const changes = (r) => Number((r && r.meta && r.meta.changes) ?? (r && r.changes) ?? 0);

// great-circle distance in metres (WGS84 mean radius)
export function distanceM(a, b) {
  const R = 6371008.8, rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
// Geofence verdict. acc = GPS accuracy (m). A reading worse than maxAcc is never evidence either way.
export function geofence(saved, here, { radius = 100, maxAcc = 80 } = {}) {
  if (!here || here.lat == null || here.lng == null) return { ok: false, code: 'nogps' };
  const acc = Number(here.acc) || 9999;
  if (acc > maxAcc) return { ok: false, code: 'weak', acc };
  if (!saved) return { ok: true, code: 'first', acc };
  const d = distanceM(saved, here);
  return d <= radius + Math.min(acc, 50) ? { ok: true, code: 'inside', dist: Math.round(d), acc } : { ok: false, code: 'far', dist: Math.round(d), acc };
}

const custKey = (j) => (j.customer_id ? 'c:' + j.customer_id : j.phone ? 'p:' + String(j.phone).replace(/\D/g, '') : '');
const jobDto = (r, loc) => ({
  id: r.id, invoiceId: r.invoice_id, invoiceNo: r.invoice_no, customerId: r.customer_id, customer: r.customer, phone: r.phone,
  address: r.address, area: r.area, notes: r.notes, total: r.total_p, collect: r.collect_p, collected: r.collected_p,
  status: r.status, driverId: r.driver_id, tripId: r.trip_id, failReason: r.fail_reason, flag: r.dlv_flag, dist: r.dlv_dist,
  version: r.version, createdAt: r.created_at, readyAt: r.ready_at, pickedAt: r.picked_at, doneAt: r.done_at, updatedAt: r.updated_at,
  location: loc ? { lat: loc.lat, lng: loc.lng } : null,
});
// the driver sees only what the trip needs (no invoice lines, no medicines)
const driverJobDto = (r, loc) => {
  const d = jobDto(r, loc);
  delete d.customerId; delete d.invoiceId;
  return d;
};

async function q(db, sql, ...a) { return db.prepare(sql).bind(...a); }
async function all(db, sql, ...a) { const r = await (await q(db, sql, ...a)).all(); return r.results || []; }
async function first(db, sql, ...a) { return (await q(db, sql, ...a)).first(); }
async function run(db, sql, ...a) { return (await q(db, sql, ...a)).run(); }

async function getJob(db, t, id) {
  const r = await first(db, 'SELECT * FROM dlv_jobs WHERE tenant_id = ? AND id = ?', t, s(id, 80));
  if (!r) throw missing();
  return r;
}
async function locOf(db, t, j) {
  const k = custKey(j); if (!k) return null;
  return first(db, 'SELECT lat, lng, acc FROM dlv_locations WHERE tenant_id = ? AND customer_key = ?', t, k);
}
async function event(db, t, jobId, action, actor, from, to, detail, at) {
  await run(db, 'INSERT INTO dlv_events (tenant_id, id, job_id, action, actor, from_status, to_status, detail, at) VALUES (?,?,?,?,?,?,?,?,?)',
    t, id8('e_'), jobId || null, action, actor || null, from || null, to || null, detail ? String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 500) : null, at);
}
// conditional move: only succeeds when the row is still in `from` (and still this driver's when given) -> no double transitions
async function move(db, t, j, to, actor, at, set = {}, detail) {
  if (!NEXT[j.status].includes(to)) throw badState();
  const cols = Object.keys(set);
  const sql = 'UPDATE dlv_jobs SET status = ?, updated_at = ?' + cols.map((c) => ', ' + c + ' = ?').join('') +
    ' WHERE tenant_id = ? AND id = ? AND status = ?' + (j.driver_id ? ' AND driver_id = ?' : ' AND driver_id IS NULL');
  const r = await run(db, sql, to, at, ...cols.map((c) => set[c]), t, j.id, j.status, ...(j.driver_id ? [j.driver_id] : []));
  if (!changes(r)) throw new DlvError('DLV_CONFLICT', 'الطلب اتغيّر من جهاز تاني. حدّث الشاشة.', 409);
  await event(db, t, j.id, to, actor, j.status, to, detail, at);
  return getJob(db, t, j.id);
}
async function idem(db, t, key, fn) {
  const k = s(key, 120);
  if (!k) return fn();
  const prev = await first(db, 'SELECT response FROM dlv_idem WHERE tenant_id = ? AND key = ?', t, k);
  if (prev) return JSON.parse(prev.response);
  const out = await fn();
  try { await run(db, 'INSERT INTO dlv_idem (tenant_id, key, response, at) VALUES (?,?,?,?)', t, k, JSON.stringify(out), Math.floor(Date.now() / 1000)); } catch { /* same key raced: first answer stays */ }
  return out;
}
// the one cash row of a delivered job (unique per job): INSERT OR IGNORE, and re-run on every replay so a crash between the job update and the
// cash row is repaired by the driver's next retry instead of leaving a delivered order with no custody
async function recordCollect(db, t, driverId, j, at, env) {
  const p = Number(j.collected_p) || 0; if (p <= 0) return;
  await batch(db, collectStmts(db, t, env, driverId, j, p, at)); // cash row + journal entry in ONE batch (all or nothing)
}
// ---------- Web Push to drivers (reuses the RFC 8291/8292 code of the inbox push; VAPID secrets by name only) ----------
const PUSH_MSG = {
  assigned: ['طلب جديد ليك', 'فيه طلب اتعيّن ليك. افتح التطبيق.', 'orders'],
  unassigned: ['اتغيّر التعيين', 'طلب اتشال منك. افتح التطبيق.', 'orders'],
  ready: ['طلب جاهز', 'فيه طلب جاهز للاستلام.', 'orders'],
  invoice: ['الفاتورة اتعدلت', 'مبلغ طلب اتغيّر. راجعه قبل التسليم.', 'orders'],
  cancelled: ['طلب اتلغى', 'طلب من طلباتك اتلغى. افتح التطبيق.', 'orders'],
  location: ['اتوافق على اللوكيشن', 'المدير وافق على تغيير مكان عميل.', 'orders'],
  settle: ['استلام نقدية', 'الكاشير سجّل استلام نقدية منك.', 'wallet'],
};
// lock-screen text is generic on purpose: no customer name, address, phone or medicine ever leaves the server in a push
export async function notifyDriver(env, db, t, driverId, kind, dedupe) {
  const res = { sent: 0, failed: 0, removed: 0 };
  try {
    if (!driverId || !PUSH_MSG[kind] || !pushConfigured(env)) return { ...res, skipped: 'not_configured' };
    const dk = 'dlvpush:' + t + ':' + driverId + ':' + kind + ':' + s(dedupe, 80);
    if (env.KV) { if (await env.KV.get(dk)) return { ...res, skipped: 'duplicate' }; await env.KV.put(dk, '1', { expirationTtl: 3600 }); }
    const [title, body, page] = PUSH_MSG[kind];
    const payload = JSON.stringify({ v: 1, kind: 'dlv-' + kind, title, body, url: '/delivery/#' + page, tag: 'dlv-' + kind, at: nowS(env) });
    const f = env.NOVA_PUSH_FETCH || globalThis.fetch;
    for (const r of await all(db, 'SELECT id, endpoint, p256dh, auth FROM dlv_push WHERE tenant_id = ? AND driver_id = ? LIMIT 10', t, driverId)) {
      const sub = cleanSubscription({ endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } });
      if (!sub) continue;
      try {
        const x = await f(sub.endpoint, { method: 'POST', headers: { 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(PUSH_TTL_S), Urgency: 'high', Topic: 'dlv-' + kind, Authorization: await vapidAuth(env, sub.endpoint, nowS(env) * 1000) }, body: await encryptPayload(sub, payload) });
        if (x.status === 404 || x.status === 410) { await run(db, 'DELETE FROM dlv_push WHERE tenant_id = ? AND id = ?', t, r.id); res.removed++; } else if (x.status >= 200 && x.status < 300) res.sent++; else res.failed++;
      } catch { res.failed++; }
    }
  } catch { res.failed++; }
  return res;
}
const tell = (ctx, env, db, t, driverId, kind, dedupe) => { if (driverId && ctx && typeof ctx.wait === 'function') ctx.wait(notifyDriver(env, db, t, driverId, kind, dedupe)); };
export async function pushKey(db, t, driverId, env) {
  return { enabled: pushConfigured(env), publicKey: pushConfigured(env) ? env.VAPID_PUBLIC_KEY : null };
}
export async function pushSubscribe(db, t, driverId, b, env) {
  if (!pushConfigured(env)) throw new DlvError('DLV_PUSH_OFF', 'الإشعارات مش مفعّلة على السيرفر.', 503);
  const sub = cleanSubscription(b && b.subscription); if (!sub) throw bad('بيانات الاشتراك غير صالحة.');
  const id = (await sha256Hex(sub.endpoint)).slice(0, 32), at = nowS(env);
  const n = await first(db, 'SELECT COUNT(*) AS n FROM dlv_push WHERE tenant_id = ? AND driver_id = ? AND id <> ?', t, driverId, id);
  if (n && n.n >= 5) throw bad('عدد الأجهزة كبير. الغي الإشعارات من جهاز قديم.');
  await run(db, 'INSERT INTO dlv_push (tenant_id, id, driver_id, endpoint, p256dh, auth, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT (tenant_id, id) DO UPDATE SET driver_id = excluded.driver_id, p256dh = excluded.p256dh, auth = excluded.auth, updated_at = excluded.updated_at',
    t, id, driverId, sub.endpoint, sub.keys.p256dh, sub.keys.auth, at, at);
  return { subscribed: true };
}
export async function pushUnsubscribe(db, t, driverId, b) {
  const ep = s(b && b.endpoint, 1024); if (!ep) throw bad();
  await run(db, 'DELETE FROM dlv_push WHERE tenant_id = ? AND driver_id = ? AND id = ?', t, driverId, (await sha256Hex(ep)).slice(0, 32));
  return { subscribed: false };
}

// ---------- ledger posting (existing NOVA journal: journal_entries / journal_lines, migration 0003) ----------
// A sale already booked  Dr 1000 / Cr 4000  when the invoice was created. Cash the driver takes from the customer never reached the drawer:
//   collect: Dr 1010 (cash with drivers) / Cr 1000    settle: Dr 1000 / Cr 1010      -> net zero once the driver hands everything over.
// Entry ids are derived from the cash row (collect: per job, settle: per cash id) and every insert is OR IGNORE, so a retry can never post twice.
// A collect is posted ONLY when its invoice exists in the NOVA `sales` table (otherwise the original Dr 1000 does not exist and 1000 would go negative).
const jstmts = (db, t, branch, eid, memo, refType, refId, debit, credit, amount, guardSql, guardArgs) => [
  db.prepare('INSERT OR IGNORE INTO journal_entries (id, tenant_id, branch_id, memo, ref_type, ref_id) SELECT ?, ?, ?, ?, ?, ? WHERE ' + guardSql).bind(eid, t, branch, memo, refType, refId, ...guardArgs),
  db.prepare('INSERT OR IGNORE INTO journal_lines (id, tenant_id, branch_id, entry_id, account_code, debit_minor, credit_minor) SELECT ?, ?, ?, ?, ?, ?, 0 WHERE EXISTS (SELECT 1 FROM journal_entries WHERE id = ?)').bind(eid + '_d', t, branch, eid, debit, amount, eid),
  db.prepare('INSERT OR IGNORE INTO journal_lines (id, tenant_id, branch_id, entry_id, account_code, debit_minor, credit_minor) SELECT ?, ?, ?, ?, ?, 0, ? WHERE EXISTS (SELECT 1 FROM journal_entries WHERE id = ?)').bind(eid + '_c', t, branch, eid, credit, amount, eid),
];
const branchOf = (env) => String((env && env.NOVA_BRANCH_ID) || 'main');
const batch = async (db, stmts) => (typeof db.batch === 'function' ? db.batch(stmts) : Promise.all(stmts.map((x) => x.run())));
const collectStmts = (db, t, env, driverId, j, p, at) => [
  db.prepare("INSERT OR IGNORE INTO dlv_cash (tenant_id, id, driver_id, kind, amount_p, job_id, actor, at) VALUES (?,?,?,'collect',?,?,?,?)").bind(t, id8('c_'), driverId, p, j.id, 'drv_' + driverId, at),
  ...jstmts(db, t, branchOf(env), 'je_dlvc_' + j.id, 'dlv:' + driverId, 'dlv_collect', j.id, CUSTODY_ACCT, CASH_ACCT, p,
    "EXISTS (SELECT 1 FROM dlv_cash WHERE tenant_id = ? AND job_id = ? AND kind = 'collect') AND EXISTS (SELECT 1 FROM sales WHERE tenant_id = ? AND id = ?)", [t, j.id, t, j.invoice_id]),
];
async function ledgerBalance(db, t, driverId) {
  const r = await first(db, "SELECT COALESCE(SUM(l.debit_minor - l.credit_minor), 0) AS b FROM journal_lines l JOIN journal_entries e ON e.id = l.entry_id WHERE e.tenant_id = ? AND e.ref_type IN ('dlv_collect','dlv_settle') AND e.memo = ? AND l.account_code = ?", t, 'dlv:' + driverId, CUSTODY_ACCT);
  return Number(r && r.b) || 0;
}
// manager view: cash custody (dlv_cash) against what the journal shows on 1010 — a difference is shown, never hidden
export async function ledgerCheck(db, t) {
  const c = await first(db, "SELECT COALESCE(SUM(CASE WHEN kind = 'settle' THEN -amount_p ELSE amount_p END), 0) AS b FROM dlv_cash WHERE tenant_id = ?", t);
  const l = await first(db, "SELECT COALESCE(SUM(l.debit_minor - l.credit_minor), 0) AS b FROM journal_lines l JOIN journal_entries e ON e.id = l.entry_id WHERE e.tenant_id = ? AND e.ref_type IN ('dlv_collect','dlv_settle') AND l.account_code = ?", t, CUSTODY_ACCT);
  const miss = await all(db, "SELECT c.job_id, c.amount_p FROM dlv_cash c JOIN dlv_jobs j ON j.tenant_id = c.tenant_id AND j.id = c.job_id WHERE c.tenant_id = ? AND c.kind = 'collect' AND NOT EXISTS (SELECT 1 FROM journal_entries e WHERE e.id = 'je_dlvc_' || c.job_id) AND EXISTS (SELECT 1 FROM sales s WHERE s.tenant_id = c.tenant_id AND s.id = j.invoice_id) LIMIT 100", t);
  const notInSales = await first(db, "SELECT COUNT(*) AS n FROM dlv_cash c JOIN dlv_jobs j ON j.tenant_id = c.tenant_id AND j.id = c.job_id WHERE c.tenant_id = ? AND c.kind = 'collect' AND NOT EXISTS (SELECT 1 FROM sales s WHERE s.tenant_id = c.tenant_id AND s.id = j.invoice_id)", t);
  return { custody: Number(c && c.b) || 0, ledger: Number(l && l.b) || 0, unposted: miss.length, collectsWithoutNovaSale: Number(notInSales && notInSales.n) || 0 };
}
// posts the collect entries that are missing (rows from before the ledger existed, or a crash); idempotent
export async function ledgerRepair(db, t, b, ctx, env) {
  if (!ctx.manager) throw forbidden();
  const miss = await all(db, "SELECT c.job_id AS id, j.invoice_id, c.driver_id, c.amount_p FROM dlv_cash c JOIN dlv_jobs j ON j.tenant_id = c.tenant_id AND j.id = c.job_id WHERE c.tenant_id = ? AND c.kind = 'collect' AND NOT EXISTS (SELECT 1 FROM journal_entries e WHERE e.id = 'je_dlvc_' || c.job_id) AND EXISTS (SELECT 1 FROM sales s WHERE s.tenant_id = c.tenant_id AND s.id = j.invoice_id) LIMIT 100", t);
  for (const m of miss) await batch(db, jstmts(db, t, branchOf(env), 'je_dlvc_' + m.id, 'dlv:' + m.driver_id, 'dlv_collect', m.id, CUSTODY_ACCT, CASH_ACCT, m.amount_p,
    "EXISTS (SELECT 1 FROM sales WHERE tenant_id = ? AND id = ?)", [t, m.invoice_id]));
  await event(db, t, null, 'ledger_repair', ctx.actor, null, null, { posted: miss.length }, nowS(env));
  return { posted: miss.length, check: await ledgerCheck(db, t) };
}
async function custody(db, t, driverId, since) {
  const r = await first(db, "SELECT COALESCE(SUM(CASE WHEN kind = 'settle' THEN -amount_p ELSE amount_p END), 0) AS bal, " +
    "COALESCE(SUM(CASE WHEN kind = 'collect' AND at >= ? THEN amount_p ELSE 0 END), 0) AS today, " +
    "COALESCE(SUM(CASE WHEN kind = 'settle' AND at >= ? THEN amount_p ELSE 0 END), 0) AS settledToday FROM dlv_cash WHERE tenant_id = ? AND driver_id = ?",
  since, since, t, driverId);
  return { outstanding: Number(r && r.bal) || 0, collectedToday: Number(r && r.today) || 0, settledToday: Number(r && r.settledToday) || 0 };
}
async function custodyAll(db, t, since) {
  const rows = await all(db, "SELECT driver_id, COALESCE(SUM(CASE WHEN kind = 'settle' THEN -amount_p ELSE amount_p END), 0) AS bal, " +
    "COALESCE(SUM(CASE WHEN kind = 'collect' AND at >= ? THEN amount_p ELSE 0 END), 0) AS today, COALESCE(SUM(CASE WHEN kind = 'settle' AND at >= ? THEN amount_p ELSE 0 END), 0) AS st FROM dlv_cash WHERE tenant_id = ? GROUP BY driver_id", since, since, t);
  return new Map(rows.map((r) => [r.driver_id, { outstanding: Number(r.bal) || 0, collectedToday: Number(r.today) || 0, settledToday: Number(r.st) || 0 }]));
}
// saved locations of just the customers in `rows` (one query, not one per row and not the whole tenant)
async function locMap(db, t, rows) {
  const keys = [...new Set(rows.map(custKey).filter(Boolean))], m = new Map();
  for (let i = 0; i < keys.length; i += 80) {
    const part = keys.slice(i, i + 80);
    for (const l of await all(db, 'SELECT customer_key, lat, lng FROM dlv_locations WHERE tenant_id = ? AND customer_key IN (' + part.map(() => '?').join(',') + ')', t, ...part)) m.set(l.customer_key, l);
  }
  return m;
}
const dayStart = (at, env) => { const off = Number((env && env.NOVA_TZ_OFFSET_MIN) ?? 120) * 60; return Math.floor((at + off) / 86400) * 86400 - off; };

// ---------- pharmacy side ----------
export async function createJob(db, t, b, ctx, env) {
  const invoiceId = s(b.invoiceId, 80); if (!invoiceId) throw bad('رقم الفاتورة مطلوب.');
  const ex = await first(db, 'SELECT * FROM dlv_jobs WHERE tenant_id = ? AND invoice_id = ?', t, invoiceId);
  if (ex) return { job: jobDto(ex, await locOf(db, t, ex)), existed: true };
  const total = piasters(b.total ?? 0), collect = b.collect === undefined ? total : piasters(b.collect);
  if (collect > total + 100000) throw bad('مبلغ التحصيل أكبر من الفاتورة.');
  const at = nowS(env), id = id8('j_'), status = b.ready ? 'ready' : 'preparing';
  try {
    await run(db, 'INSERT INTO dlv_jobs (tenant_id, id, invoice_id, invoice_no, customer_id, customer, phone, address, area, notes, total_p, collect_p, status, created_at, ready_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      t, id, invoiceId, s(b.invoiceNo, 40), s(b.customerId, 80), s(b.customer, 120), s(b.phone, 30), s(b.address, 300), s(b.area, 80), s(b.notes, 300), total, collect, status, at, b.ready ? at : null, at);
  } catch (e) {
    const again = await first(db, 'SELECT * FROM dlv_jobs WHERE tenant_id = ? AND invoice_id = ?', t, invoiceId);
    if (again) return { job: jobDto(again, await locOf(db, t, again)), existed: true };
    throw e;
  }
  await event(db, t, id, 'create', ctx.actor, null, status, { invoiceNo: s(b.invoiceNo, 40) }, at);
  const j = await getJob(db, t, id);
  return { job: jobDto(j, await locOf(db, t, j)), existed: false };
}
export async function setReady(db, t, b, ctx, env) {
  const j = await getJob(db, t, b.id), at = nowS(env);
  if (j.status === 'failed') throw badState('الطلب فشل: اتأكد من رجوعه أو استخدم «إعادة المحاولة».');
  const out = { job: jobDto(await move(db, t, j, 'ready', ctx.actor, at, { ready_at: at })) };
  if (env && String(env.NOVA_DLV_PUSH_READY) === '1') for (const d of await all(db, 'SELECT id FROM dlv_drivers WHERE tenant_id = ? AND active = 1 LIMIT 50', t)) tell(ctx, env, db, t, d.id, 'ready', j.id);
  return out;
}
export async function assign(db, t, b, ctx, env) {
  const j = await getJob(db, t, b.id), at = nowS(env), driverId = s(b.driverId, 80);
  const d = await first(db, 'SELECT id, active FROM dlv_drivers WHERE tenant_id = ? AND id = ?', t, driverId);
  if (!d || !d.active) throw bad('الطيار مش موجود أو موقوف.');
  if (j.status === 'assigned' && j.driver_id === driverId) return { job: jobDto(j) };
  // reassign: release from the old driver first (conditional on the old driver)
  const r = await run(db, 'UPDATE dlv_jobs SET status = ?, driver_id = ?, ready_at = COALESCE(ready_at, ?), updated_at = ? WHERE tenant_id = ? AND id = ? AND status IN (\'preparing\',\'ready\',\'assigned\') AND status = ?',
    'assigned', driverId, at, at, t, j.id, j.status);
  if (!changes(r)) throw badState();
  await event(db, t, j.id, 'assign', ctx.actor, j.status, 'assigned', { driverId, from: j.driver_id || null }, at);
  tell(ctx, env, db, t, driverId, 'assigned', j.id + ':' + at);
  if (j.driver_id && j.driver_id !== driverId) tell(ctx, env, db, t, j.driver_id, 'unassigned', j.id + ':' + at);
  return { job: jobDto(await getJob(db, t, j.id)) };
}
export async function cancelJob(db, t, b, ctx, env) {
  const j = await getJob(db, t, b.id), at = nowS(env);
  let out;
  if (j.status === 'out') { // already with the driver: it must come back physically -> failed/cancelled, then «returned»
    out = await move(db, t, j, 'failed', ctx.actor, at, { fail_reason: 'cancelled', done_at: at }, 'cancelled while out');
  } else out = await move(db, t, j, 'cancelled', ctx.actor, at, { done_at: at, driver_id: null }, s(b.reason, 200));
  tell(ctx, env, db, t, j.driver_id, 'cancelled', j.id);
  return { job: jobDto(out) };
}
export async function confirmReturned(db, t, b, ctx, env) {
  const j = await getJob(db, t, b.id), at = nowS(env);
  return { job: jobDto(await move(db, t, j, 'returned', ctx.actor, at, {}, 'physical return confirmed')) };
}
export async function retryJob(db, t, b, ctx, env) {
  const j = await getJob(db, t, b.id), at = nowS(env);
  if (j.status !== 'failed') throw badState();
  if (j.fail_reason === 'cancelled') throw badState('الطلب ده اتلغى. أكّد رجوعه بس.');
  const r = await run(db, "UPDATE dlv_jobs SET status = 'ready', driver_id = NULL, trip_id = NULL, fail_reason = NULL, done_at = NULL, ready_at = ?, updated_at = ? WHERE tenant_id = ? AND id = ? AND status = 'failed'", at, at, t, j.id);
  if (!changes(r)) throw badState();
  await event(db, t, j.id, 'retry', ctx.actor, 'failed', 'ready', null, at);
  return { job: jobDto(await getJob(db, t, j.id)) };
}
// invoice edited after the job exists: amounts / notes follow the invoice, version bumps so a stale driver confirm is refused
export async function updateFromInvoice(db, t, b, ctx, env) {
  const j = await getJob(db, t, b.id), at = nowS(env);
  if (['delivered', 'returned', 'cancelled'].includes(j.status)) throw badState('الطلب اتقفل خلاص.');
  const total = b.total === undefined ? j.total_p : piasters(b.total);
  const collect = b.collect !== undefined ? piasters(b.collect) : j.collect_p === j.total_p ? total : j.collect_p; // cash-on-delivery follows the new total
  await run(db, 'UPDATE dlv_jobs SET total_p = ?, collect_p = ?, notes = ?, address = ?, version = version + 1, updated_at = ? WHERE tenant_id = ? AND id = ?',
    total, collect, b.notes === undefined ? j.notes : s(b.notes, 300), b.address === undefined ? j.address : s(b.address, 300), at, t, j.id);
  await event(db, t, j.id, 'invoice_changed', ctx.actor, j.status, j.status, { total, collect }, at);
  if (['assigned', 'out'].includes(j.status)) tell(ctx, env, db, t, j.driver_id, 'invoice', j.id + ':' + (j.version + 1));
  return { job: jobDto(await getJob(db, t, j.id)) };
}
export async function addDriver(db, t, b, ctx, env) {
  if (!ctx.manager) throw forbidden();
  const name = s(b.name, 60), pin = s(b.pin, 12);
  if (!name) throw bad('اسم الطيار مطلوب.');
  if (!/^\d{4,8}$/.test(pin)) throw bad('الرقم السري لازم 4 لـ 8 أرقام.');
  const dup = await first(db, 'SELECT id FROM dlv_drivers WHERE tenant_id = ? AND name = ? AND active = 1', t, name);
  if (dup) throw bad('فيه طيار شغال بنفس الاسم.');
  const id = id8('d_'), at = nowS(env);
  await run(db, 'INSERT INTO dlv_drivers (tenant_id, id, name, phone, pin_hash, created_at) VALUES (?,?,?,?,?,?)', t, id, name, s(b.phone, 30), await sha256Hex(t + ':' + id + ':' + pin), at);
  await event(db, t, null, 'driver_add', ctx.actor, null, null, { id, name }, at);
  return { driver: { id, name, phone: s(b.phone, 30), active: 1 } };
}
export async function setDriverActive(db, t, b, ctx, env) {
  if (!ctx.manager) throw forbidden();
  const id = s(b.id, 80), on = b.active ? 1 : 0;
  await run(db, 'UPDATE dlv_drivers SET active = ? WHERE tenant_id = ? AND id = ?', on, t, id);
  await event(db, t, null, on ? 'driver_on' : 'driver_off', ctx.actor, null, null, { id }, nowS(env));
  return { driver: { id, active: on } };
}
export async function settle(db, t, b, ctx, env) {
  if (!ctx.settler) throw forbidden('استلام النقدية للكاشير أو المدير بس.');
  const driverId = s(b.driverId, 80), amount = piasters(b.amount), key = s(b.key, 100);
  if (!amount) throw bad('اكتب المبلغ اللي استلمته.');
  if (!key) throw bad('مفتاح العملية مطلوب (منع التسجيل مرتين).');
  if (!(await first(db, 'SELECT 1 AS x FROM dlv_drivers WHERE tenant_id = ? AND id = ?', t, driverId))) throw bad('الطيار مش موجود.');
  return idem(db, t, 'settle:' + key, async () => {
    const at = nowS(env), id = id8('c_');
    // the part of the custody that was booked in the journal (collects whose invoice is in NOVA sales) moves back 1010 -> 1000
    const post = Math.min(amount, Math.max(0, await ledgerBalance(db, t, driverId)));
    const stmts = [db.prepare("INSERT INTO dlv_cash (tenant_id, id, driver_id, kind, amount_p, actor, note, at) SELECT ?, ?, ?, 'settle', ?, ?, ?, ? WHERE (SELECT COALESCE(SUM(CASE WHEN kind = 'settle' THEN -amount_p ELSE amount_p END), 0) FROM dlv_cash WHERE tenant_id = ? AND driver_id = ?) >= ?")
      .bind(t, id, driverId, amount, ctx.actor || null, s(b.note, 200), at, t, driverId, amount)];
    // one statement writes the cash row only while the custody still covers the amount: two concurrent settlements can never overdraw it
    if (post > 0) stmts.push(...jstmts(db, t, branchOf(env), 'je_dlvs_' + id, 'dlv:' + driverId, 'dlv_settle', id, CASH_ACCT, CUSTODY_ACCT, post,
      'EXISTS (SELECT 1 FROM dlv_cash WHERE tenant_id = ? AND id = ?)', [t, id]));
    const res = await batch(db, stmts);
    if (!changes(Array.isArray(res) ? res[0] : res)) throw bad('المبلغ أكبر من العهدة اللي مع الطيار.');
    await event(db, t, null, 'settle', ctx.actor, null, null, { driverId, amount, ledger: post }, at);
    tell(ctx, env, db, t, driverId, 'settle', id);
    return { settlement: { id, driverId, amount, at, ledgerPosted: post }, custody: await custody(db, t, driverId, dayStart(at, env)) };
  });
}
export async function decideLocation(db, t, b, ctx, env) {
  if (!ctx.manager) throw forbidden('تغيير لوكيشن العميل محتاج موافقة المدير.');
  const r = await first(db, 'SELECT * FROM dlv_location_requests WHERE tenant_id = ? AND id = ?', t, s(b.id, 80));
  if (!r) throw missing();
  if (r.status !== 'pending') throw badState('الطلب ده اتقرر قبل كده.');
  const at = nowS(env), approve = !!b.approve;
  const u = await run(db, "UPDATE dlv_location_requests SET status = ?, decided_by = ?, decided_at = ? WHERE tenant_id = ? AND id = ? AND status = 'pending'", approve ? 'approved' : 'rejected', ctx.actor || null, at, t, r.id);
  if (!changes(u)) throw badState();
  if (approve) {
    await run(db, 'INSERT INTO dlv_locations (tenant_id, customer_key, lat, lng, acc, source, updated_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT(tenant_id, customer_key) DO UPDATE SET lat = excluded.lat, lng = excluded.lng, acc = excluded.acc, source = excluded.source, updated_at = excluded.updated_at',
      t, r.customer_key, r.new_lat, r.new_lng, r.new_acc, 'approved_change', at);
  }
  if (approve) tell(ctx, env, db, t, r.driver_id, 'location', r.id);
  await event(db, t, r.job_id, approve ? 'location_approved' : 'location_rejected', ctx.actor, null, null, { old: [r.old_lat, r.old_lng], neu: [r.new_lat, r.new_lng] }, at);
  return { request: { id: r.id, status: approve ? 'approved' : 'rejected' } };
}
export async function board(db, t, env) {
  const at = nowS(env), since = dayStart(at, env);
  const jobs = await all(db, "SELECT * FROM dlv_jobs WHERE tenant_id = ? AND (status NOT IN ('delivered','returned','cancelled') OR updated_at >= ?) ORDER BY created_at DESC LIMIT 300", t, since);
  const lm = await locMap(db, t, jobs);
  const drivers = await all(db, 'SELECT id, name, phone, active, last_lat, last_lng, last_acc, last_at FROM dlv_drivers WHERE tenant_id = ? ORDER BY active DESC, name', t);
  const out = [], cmap = await custodyAll(db, t, since);
  for (const d of drivers) {
    const c = cmap.get(d.id) || { outstanding: 0, collectedToday: 0, settledToday: 0 };
    const mine = jobs.filter((j) => j.driver_id === d.id);
    const done = mine.filter((j) => j.status === 'delivered' && j.done_at >= since);
    const durs = done.filter((j) => j.picked_at).map((j) => j.done_at - j.picked_at);
    out.push({ id: d.id, name: d.name, phone: d.phone, active: d.active, custody: c, active_jobs: mine.filter((j) => j.status === 'out' || j.status === 'assigned').length,
      doneToday: done.length, failedToday: mine.filter((j) => j.status === 'failed' || (j.fail_reason && j.done_at >= since)).length,
      avgMin: durs.length ? Math.round(durs.reduce((a, x) => a + x, 0) / durs.length / 60) : null,
      last: d.last_at ? { lat: d.last_lat, lng: d.last_lng, acc: d.last_acc, at: d.last_at } : null });
  }
  const settlements = await all(db, "SELECT c.id, c.driver_id AS driverId, d.name AS driver, c.amount_p AS amount, c.actor, c.note, c.at FROM dlv_cash c LEFT JOIN dlv_drivers d ON d.tenant_id = c.tenant_id AND d.id = c.driver_id WHERE c.tenant_id = ? AND c.kind = 'settle' ORDER BY c.at DESC LIMIT 30", t);
  const requests = await all(db, "SELECT id, customer_key, job_id, old_lat, old_lng, new_lat, new_lng, new_acc, reason, driver_id, created_at FROM dlv_location_requests WHERE tenant_id = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 50", t);
  const by = (st) => jobs.filter((j) => j.status === st).length;
  const doneToday = jobs.filter((j) => j.status === 'delivered' && j.done_at >= since);
  const durs = doneToday.filter((j) => j.picked_at).map((j) => j.done_at - j.picked_at);
  const lateMin = Number((env && env.NOVA_DLV_LATE_MIN) || 45);
  return {
    now: at,
    jobs: jobs.map((j) => jobDto(j, lm.get(custKey(j)))),
    drivers: out,
    requests,
    settlements,
    kpis: {
      today: jobs.filter((j) => j.created_at >= since).length, preparing: by('preparing'), ready: by('ready'), assigned: by('assigned'), out: by('out'),
      late: jobs.filter((j) => ['ready', 'assigned', 'out'].includes(j.status) && at - (j.ready_at || j.created_at) > lateMin * 60).length,
      delivered: doneToday.length, failed: by('failed'),
      custody: out.reduce((a, d) => a + d.custody.outstanding, 0),
      avgMin: durs.length ? Math.round(durs.reduce((a, x) => a + x, 0) / durs.length / 60) : null,
      driversActive: out.filter((d) => d.active_jobs > 0).length, driversFree: out.filter((d) => d.active && !d.active_jobs).length,
    },
  };
}

// ---------- driver side ----------
const LOGIN_LOCK_S = 15 * 60;
// fixed window per key: 5 wrong PINs for one name+device (or 40 from one network) lock it for 15 minutes,
// so a 4-8 digit PIN cannot be guessed online while a shared pharmacy Wi-Fi is not locked by one slip.
async function locked(kv, keys, at) {
  for (const [k, max] of keys) { const raw = await kv.get(k); const r = raw ? JSON.parse(raw) : null; if (r && r.n >= max && r.until > at) return true; }
  return false;
}
async function strike(kv, keys, at) {
  for (const [k] of keys) {
    const raw = await kv.get(k); const r = raw ? JSON.parse(raw) : null;
    await kv.put(k, JSON.stringify({ n: r && r.until > at ? r.n + 1 : 1, until: r && r.until > at ? r.until : at + LOGIN_LOCK_S }), { expirationTtl: LOGIN_LOCK_S });
  }
}
export async function driverLogin(db, kv, t, b, env, ip) {
  const pin = s(b.pin, 12), at0 = nowS(env);
  const keys = [['dlvlock:' + t + ':n:' + (await sha256Hex(s(b.name || b.driverId, 80).toLowerCase() + '|' + (ip || ''))), 5], ['dlvlock:' + t + ':i:' + (await sha256Hex(ip || 'noip')), 40]];
  if (await locked(kv, keys, at0)) throw new DlvError('DLV_LOGIN_LOCKED', 'محاولات كتير غلط. استنى ربع ساعة وحاول تاني.', 429);
  const d = b.driverId ? await first(db, 'SELECT * FROM dlv_drivers WHERE tenant_id = ? AND id = ?', t, s(b.driverId, 80))
    : await first(db, 'SELECT * FROM dlv_drivers WHERE tenant_id = ? AND name = ? AND active = 1', t, s(b.name, 60));
  const okPin = d && d.active && safeEq(await sha256Hex(t + ':' + d.id + ':' + pin), d.pin_hash);
  if (!okPin) { await strike(kv, keys, at0); throw new DlvError('DLV_LOGIN_FAILED', 'الاسم أو الرقم السري غلط.', 401); }
  await kv.delete(keys[0][0]);
  const tok = 'dt' + id8('') + id8('') + id8(''), at = nowS(env), branch = String((env && env.NOVA_BRANCH_ID) || 'main');
  await kv.put('sess:' + (await sha256Hex(tok)), JSON.stringify({ user: 'drv_' + d.id, driverId: d.id, role: 'delivery', roles: ['Cashier'], tenantId: t,
    tenantBranchIds: [branch], assignedBranchIds: [branch], activeBranchId: branch, expires: at + SESSION_S, refreshExpires: at + SESSION_S, reauthAt: at }), { expirationTtl: SESSION_S });
  return { token: tok, driver: { id: d.id, name: d.name }, expires: at + SESSION_S };
}
export async function driverMe(db, t, driverId, env) {
  const at = nowS(env), since = dayStart(at, env);
  const d = await first(db, 'SELECT id, name, active FROM dlv_drivers WHERE tenant_id = ? AND id = ?', t, driverId);
  if (!d || !d.active) throw new DlvError('DLV_DRIVER_OFF', 'حسابك موقوف. كلّم الصيدلية.', 403);
  const trip = await first(db, "SELECT * FROM dlv_trips WHERE tenant_id = ? AND driver_id = ? AND status = 'active' ORDER BY started_at DESC LIMIT 1", t, driverId);
  const ready = await all(db, "SELECT * FROM dlv_jobs WHERE tenant_id = ? AND ((status = 'ready' AND driver_id IS NULL) OR (status = 'assigned' AND driver_id = ?)) ORDER BY ready_at ASC LIMIT 100", t, driverId);
  const tripJobs = trip ? await all(db, 'SELECT * FROM dlv_jobs WHERE tenant_id = ? AND trip_id = ? ORDER BY picked_at ASC, id', t, trip.id) : [];
  const hist = await all(db, "SELECT * FROM dlv_jobs WHERE tenant_id = ? AND driver_id = ? AND status IN ('delivered','failed','returned') ORDER BY done_at DESC LIMIT 60", t, driverId);
  const cash = await all(db, 'SELECT id, kind, amount_p, job_id, note, at FROM dlv_cash WHERE tenant_id = ? AND driver_id = ? ORDER BY at DESC LIMIT 40', t, driverId);
  const lm = await locMap(db, t, [...tripJobs, ...ready]);
  const withLoc = async (rows) => rows.map((r) => driverJobDto(r, lm.get(custKey(r))));
  return {
    now: at, driver: { id: d.id, name: d.name },
    trip: trip ? { id: trip.id, startedAt: trip.started_at, jobs: await withLoc(tripJobs) } : null,
    ready: await withLoc(ready),
    custody: await custody(db, t, driverId, since),
    cash: cash.map((c) => ({ id: c.id, kind: c.kind, amount: c.amount_p, jobId: c.job_id, note: c.note, at: c.at })),
    history: hist.map((r) => driverJobDto(r, null)),
    doneToday: hist.filter((r) => r.status === 'delivered' && r.done_at >= since).length,
  };
}
export async function accept(db, t, driverId, b, env) {
  const ids = Array.isArray(b.ids) ? [...new Set(b.ids.map((x) => s(x, 80)).filter(Boolean))].slice(0, 20) : [];
  if (!ids.length) throw bad('اختار طلب واحد على الأقل.');
  return idem(db, t, b.key ? 'accept:' + driverId + ':' + s(b.key, 100) : '', async () => {
    const at = nowS(env), activeTrip = () => first(db, "SELECT id FROM dlv_trips WHERE tenant_id = ? AND driver_id = ? AND status = 'active' LIMIT 1", t, driverId);
    let trip = await activeTrip(), created = false;
    if (!trip) { // unique index (0027): two simultaneous first pickups of one driver still end in ONE active trip
      const tid = id8('t_');
      try { await run(db, "INSERT INTO dlv_trips (tenant_id, id, driver_id, status, started_at) VALUES (?,?,?,'active',?)", t, tid, driverId, at); trip = { id: tid }; created = true; } catch { trip = await activeTrip(); }
      if (!trip) throw new DlvError('DLV_FAILED', 'تعذّر بدء الرحلة. حاول تاني.', 503);
    }
    const tripId = trip.id, taken = [], lost = [];
    for (const id of ids) { // one conditional UPDATE per job: two drivers can never both win the same job
      const r = await run(db, "UPDATE dlv_jobs SET status = 'out', driver_id = ?, trip_id = ?, picked_at = ?, updated_at = ? WHERE tenant_id = ? AND id = ? AND ((status = 'ready' AND driver_id IS NULL) OR (status = 'assigned' AND driver_id = ?))",
        driverId, tripId, at, at, t, id, driverId);
      (changes(r) ? taken : lost).push(id);
    }
    if (!taken.length) {
      if (created) await run(db, "DELETE FROM dlv_trips WHERE tenant_id = ? AND id = ? AND status = 'active'", t, tripId);
      throw new DlvError('DLV_TAKEN', 'الطلبات دي اتاخدت من طيار تاني أو اتغيرت.', 409, { lost });
    }
    for (const id of taken) await event(db, t, id, 'pickup', 'drv_' + driverId, 'ready', 'out', { tripId }, at);
    return { tripId, taken, lost };
  });
}
export async function deliver(db, t, driverId, b, env) {
  return idem(db, t, b.key ? 'deliver:' + driverId + ':' + s(b.key, 100) : '', async () => {
    const j = await getJob(db, t, b.id), at = nowS(env);
    if (j.driver_id !== driverId) throw missing();
    if (j.status === 'delivered') { await recordCollect(db, t, driverId, j, at, env); return { job: driverJobDto(j), already: true }; }
    if (j.status !== 'out') throw badState('الطلب ده مش معاك في الرحلة.');
    if ((b.version !== undefined || j.version > 1) && Number(b.version) !== j.version) throw new DlvError('DLV_INVOICE_CHANGED', 'الفاتورة اتعدلت. راجع المبلغ الجديد وأكّد تاني.', 409, { job: driverJobDto(j) });
    const here = { lat: lat_(b.lat), lng: lng_(b.lng), acc: num(b.acc) };
    const saved = await locOf(db, t, j);
    const g = geofence(saved, here, { radius: Number((env && env.NOVA_DLV_RADIUS_M) || 100) });
    let flag = g.code;
    if (!g.ok) {
      const why = s(b.overrideReason, 200);
      if (!b.override || !why) throw new DlvError('DLV_GEOFENCE', g.code === 'far' ? 'إنت بعيد عن لوكيشن العميل (' + g.dist + ' متر).' : g.code === 'weak' ? 'إشارة الـGPS ضعيفة. استنى ثانية وحاول تاني.' : 'مش قادرين نجيب مكانك. شغّل اللوكيشن.', 422, { geo: g });
      flag = 'override:' + g.code;
      await event(db, t, j.id, 'geofence_override', 'drv_' + driverId, j.status, j.status, { geo: g, why }, at);
    }
    const collected = b.collected === undefined ? j.collect_p : piasters(b.collected);
    if (collected > j.collect_p) throw bad('المبلغ اللي حصّلته أكبر من المطلوب.');
    const r = await run(db, "UPDATE dlv_jobs SET status = 'delivered', collected_p = ?, dlv_lat = ?, dlv_lng = ?, dlv_acc = ?, dlv_dist = ?, dlv_flag = ?, done_at = ?, updated_at = ? WHERE tenant_id = ? AND id = ? AND status = 'out' AND driver_id = ? AND version = ?",
      collected, here.lat, here.lng, here.acc, g.dist ?? null, flag, at, at, t, j.id, driverId, j.version);
    if (!changes(r)) {
      const again = await getJob(db, t, j.id);
      if (again.status === 'delivered') { await recordCollect(db, t, driverId, again, at, env); return { job: driverJobDto(again), already: true }; }
      if (again.version !== j.version) throw new DlvError('DLV_INVOICE_CHANGED', 'الفاتورة اتعدلت. راجع المبلغ الجديد وأكّد تاني.', 409, { job: driverJobDto(again) });
      throw badState();
    }
    await recordCollect(db, t, driverId, { ...j, collected_p: collected }, at, env);
    if (g.code === 'first' && custKey(j)) { // first delivery to this customer: the verified point becomes the saved location
      try { await run(db, "INSERT INTO dlv_locations (tenant_id, customer_key, lat, lng, acc, source, updated_at) VALUES (?,?,?,?,?,'first_delivery',?)", t, custKey(j), here.lat, here.lng, here.acc, at); } catch { /* already saved meanwhile */ }
    }
    await event(db, t, j.id, 'delivered', 'drv_' + driverId, 'out', 'delivered', { collected, flag, dist: g.dist ?? null }, at);
    return { job: driverJobDto(await getJob(db, t, j.id)) };
  });
}
export async function failJob(db, t, driverId, b, env) {
  if (!FAIL_REASONS.includes(b.reason)) throw bad('اختار سبب المشكلة.');
  return idem(db, t, b.key ? 'fail:' + driverId + ':' + s(b.key, 100) : '', async () => {
    const j = await getJob(db, t, b.id), at = nowS(env);
    if (j.driver_id !== driverId) throw missing();
    if (j.status === 'failed') return { job: driverJobDto(j), already: true };
    const out = await move(db, t, j, 'failed', 'drv_' + driverId, at, { fail_reason: b.reason, done_at: at }, s(b.note, 200));
    return { job: driverJobDto(out) };
  });
}
export async function requestLocation(db, t, driverId, b, env) {
  const j = await getJob(db, t, b.id), at = nowS(env);
  if (j.driver_id !== driverId) throw missing();
  const lat = lat_(b.lat), lng = lng_(b.lng), reason = s(b.reason, 200);
  if (lat == null || lng == null) throw bad('مش قادرين نجيب مكانك.');
  if (!reason) throw bad('اكتب سبب تغيير المكان.');
  const k = custKey(j); if (!k) throw bad('العميل ده مالوش رقم أو كود محفوظ.');
  const old = await locOf(db, t, j), id = id8('l_');
  await run(db, 'INSERT INTO dlv_location_requests (tenant_id, id, customer_key, job_id, old_lat, old_lng, new_lat, new_lng, new_acc, reason, driver_id, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
    t, id, k, j.id, old ? old.lat : null, old ? old.lng : null, lat, lng, num(b.acc), reason, driverId, at);
  await event(db, t, j.id, 'location_requested', 'drv_' + driverId, null, null, { reason }, at);
  return { request: { id, status: 'pending' } };
}
export async function finishTrip(db, t, driverId, b, env) {
  const trip = await first(db, "SELECT id FROM dlv_trips WHERE tenant_id = ? AND driver_id = ? AND status = 'active' LIMIT 1", t, driverId);
  if (!trip) return { trip: null, already: true };
  const open = await first(db, "SELECT COUNT(*) AS n FROM dlv_jobs WHERE tenant_id = ? AND trip_id = ? AND status = 'out'", t, trip.id);
  if (open && open.n > 0) throw badState('لسه فيه طلبات ما اتسلمتش في الرحلة.');
  const at = nowS(env);
  await run(db, "UPDATE dlv_trips SET status = 'done', ended_at = ? WHERE tenant_id = ? AND id = ? AND status = 'active'", at, t, trip.id);
  await event(db, t, null, 'trip_done', 'drv_' + driverId, null, null, { tripId: trip.id }, at);
  return { trip: { id: trip.id, endedAt: at }, custody: await custody(db, t, driverId, dayStart(at, env)) };
}
export async function ping(db, t, driverId, b, env) {
  const lat = lat_(b.lat), lng = lng_(b.lng);
  if (lat == null || lng == null) throw bad();
  await run(db, 'UPDATE dlv_drivers SET last_lat = ?, last_lng = ?, last_acc = ?, last_at = ? WHERE tenant_id = ? AND id = ?', lat, lng, num(b.acc), nowS(env), t, driverId);
  return { ok: true };
}

// ---------- routes ----------
export function registerDlvRoutes(route, { errorResponse }, { authenticate }) {
  const wrap = (kind, handler) => async ({ env, requestId, request, url, waitUntil }) => {
    const pending = [], wait = (p) => { const q = Promise.resolve(p).catch(() => null); if (typeof waitUntil === 'function') { try { waitUntil(q); } catch { pending.push(q); } } else pending.push(q); };
    if (!dlvEnabled(env) || !env.DB || !env.KV) return errorResponse('DLV_DISABLED', 'التوصيل غير مفعّل.', 404, requestId);
    let body = {};
    if (request.method === 'POST') {
      try { body = await request.json(); } catch { return errorResponse('DLV_BAD_REQUEST', 'بيانات التوصيل غير صالحة.', 400, requestId); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return errorResponse('DLV_BAD_REQUEST', 'بيانات التوصيل غير صالحة.', 400, requestId);
    }
    try {
      if (kind === 'public') return { ok: true, ...(await handler({ db: env.DB, kv: env.KV, t: String(env.NOVA_TENANT_ID || 'default'), body, env, ip: request.headers.get('CF-Connecting-IP') || '' })), requestId };
      const a = await authenticate(request, env, { allowDriver: kind === 'driver' || kind === 'staff' });
      if (a.fail) return errorResponse(a.fail.code, a.fail.message_ar, a.fail.status, requestId);
      const ss = a.session;
      const sc = scopeFromSession({ actorId: ss.user, tenantId: ss.tenantId, roles: ss.roles || [], tenantBranchIds: ss.tenantBranchIds, assignedBranchIds: ss.assignedBranchIds, activeBranchId: ss.activeBranchId },
        { query: Object.fromEntries(url.searchParams), headers: Object.fromEntries(request.headers) }, requestId);
      if (!sc.ok) return errorResponse(sc.code, sc.message_ar, sc.status, requestId);
      if (kind === 'driver' && !ss.driverId) return errorResponse('DLV_FORBIDDEN', 'الشاشة دي للطيارين بس.', 403, requestId);
      if (kind === 'driver') { const dr = await first(env.DB, 'SELECT active FROM dlv_drivers WHERE tenant_id = ? AND id = ?', sc.tenantId, ss.driverId); if (!dr || !dr.active) return errorResponse('DLV_DRIVER_OFF', 'حسابك موقوف. كلّم الصيدلية.', 403, requestId); }
      if (kind === 'staff' && ss.driverId) return errorResponse('DLV_FORBIDDEN', 'الطيار مالوش صلاحية على الشاشة دي.', 403, requestId);
      const roles = (ss.roles || []).concat(ss.role ? [ss.role] : []).map((r) => String(r).toLowerCase());
      const ctx = { actor: ss.user, manager: roles.some((r) => MANAGER.includes(r)), settler: roles.some((r) => SETTLERS.includes(r)), driverId: ss.driverId, wait };
      const out = { ok: true, ...(await handler({ db: env.DB, kv: env.KV, t: sc.tenantId, body, url, ctx, env })), requestId };
      if (pending.length) await Promise.all(pending);
      return out;
    } catch (e) {
      if (e instanceof DlvError) {
        const r = errorResponse(e.code, e.message_ar, e.status, requestId);
        if (!e.extra) return r;
        const j = await r.json();
        return new Response(JSON.stringify({ ...j, ...e.extra }), { status: e.status, headers: r.headers });
      }
      return errorResponse('DLV_FAILED', 'تعذّر تنفيذ العملية. حاول مرة أخرى.', 503, requestId);
    }
  };
  const B = '/api/v1/dlv/';
  const staff = (name, fn) => route('POST', B + name, wrap('staff', ({ db, t, body, ctx, env }) => fn(db, t, body, ctx, env)));
  route('GET', B + 'board', wrap('staff', ({ db, t, env }) => board(db, t, env)));
  staff('job', createJob); staff('job/ready', setReady); staff('job/assign', assign); staff('job/cancel', cancelJob);
  staff('job/returned', confirmReturned); staff('job/retry', retryJob); staff('job/update', updateFromInvoice);
  staff('driver', addDriver); staff('driver/active', setDriverActive); staff('settle', settle); staff('location/decide', decideLocation);
  route('POST', B + 'driver/login', wrap('public', ({ db, kv, t, body, env, ip }) => driverLogin(db, kv, t, body, env, ip)));
  staff('ledger/repair', ledgerRepair);
  route('GET', B + 'ledger', wrap('staff', ({ db, t }) => ledgerCheck(db, t)));
  route('GET', B + 'push/key', wrap('driver', ({ db, t, ctx, env }) => pushKey(db, t, ctx.driverId, env)));
  route('GET', B + 'me', wrap('driver', ({ db, t, ctx, env }) => driverMe(db, t, ctx.driverId, env)));
  const drv = (name, fn) => route('POST', B + name, wrap('driver', ({ db, t, body, ctx, env }) => fn(db, t, ctx.driverId, body, env)));
  drv('accept', accept); drv('deliver', deliver); drv('fail', failJob); drv('location/request', requestLocation); drv('trip/finish', finishTrip); drv('push/subscribe', pushSubscribe); drv('push/unsubscribe', pushUnsubscribe); drv('ping', ping);
}
