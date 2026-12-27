// DLV-02 NOVA Delivery (owner 2026-11-30): invoice -> delivery job -> driver trip -> delivered + cash custody -> settlement.
// Same flag as OPS-03 (NOVA_DELIVERY=1, default OFF) + D1 `DB` + KV `KV`. Tables: migration 0026 (dlv_*).
// Rules: the invoice is the only source of order data (one job per invoice, idempotent); the driver only accepts and
// confirms; the server owns every transition, the geofence and the money (integer piasters); delivery and settlement are
// separate; every change is an append-only event; repeated taps / retries never double a job, a trip or a cash entry.
import { scopeFromSession } from './security/tenant.js';
import { sha256Hex } from './auth/auth.js';
import { DLV_ASSETS } from './delivery-assets.js';
import { normalizeDeliveryWindow, deliveryWindowLabel, deliveryWindowError } from '../../delivery-window.mjs';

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
  deliveryWindow: JSON.parse(r.delivery_window || 'null'), deliveryWindowLabel: deliveryWindowLabel(JSON.parse(r.delivery_window || 'null')),
  location: loc ? { lat: loc.lat, lng: loc.lng } : null,
});
function isLate(j, at, lateMin) {
  if (!['ready', 'assigned', 'out'].includes(j.status)) return false;
  const w = JSON.parse(j.delivery_window || 'null');
  return w ? at > Date.parse(w.endAt) / 1000 : at - (j.ready_at || j.created_at) > lateMin * 60;
}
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
async function custody(db, t, driverId, since) {
  const r = await first(db, "SELECT COALESCE(SUM(CASE WHEN kind = 'settle' THEN -amount_p ELSE amount_p END), 0) AS bal, " +
    "COALESCE(SUM(CASE WHEN kind = 'collect' AND at >= ? THEN amount_p ELSE 0 END), 0) AS today, " +
    "COALESCE(SUM(CASE WHEN kind = 'settle' AND at >= ? THEN amount_p ELSE 0 END), 0) AS settledToday FROM dlv_cash WHERE tenant_id = ? AND driver_id = ?",
  since, since, t, driverId);
  // a reversed settlement (kind 'adjust', note 'reverse:<settlement id>') stops counting as settled today
  const rv = await first(db, "SELECT COALESCE(SUM(a.amount_p), 0) AS n FROM dlv_cash a JOIN dlv_cash x ON x.tenant_id = a.tenant_id AND x.kind = 'settle' AND substr(a.note, 1, length('reverse:' || x.id)) = 'reverse:' || x.id " +
    "WHERE a.tenant_id = ? AND a.driver_id = ? AND a.kind = 'adjust' AND x.at >= ?", t, driverId, since);
  return { outstanding: Number(r && r.bal) || 0, collectedToday: Number(r && r.today) || 0, settledToday: Math.max(0, (Number(r && r.settledToday) || 0) - (Number(rv && rv.n) || 0)) };
}
const dayStart = (at, env) => { const off = Number((env && env.NOVA_TZ_OFFSET_MIN) ?? 120) * 60; return Math.floor((at + off) / 86400) * 86400 - off; };

// ---------- pharmacy side ----------
export async function createJob(db, t, b, ctx, env) {
  const invoiceId = s(b.invoiceId, 80); if (!invoiceId) throw bad('رقم الفاتورة مطلوب.');
  const ex = await first(db, 'SELECT * FROM dlv_jobs WHERE tenant_id = ? AND invoice_id = ?', t, invoiceId);
  if (ex) return { job: jobDto(ex, await locOf(db, t, ex)), existed: true };
  let deliveryWindow;
  try { deliveryWindow = normalizeDeliveryWindow(b.deliveryWindow, nowS(env) * 1000); }
  catch (e) { throw new DlvError('DLV_BAD_WINDOW', deliveryWindowError(e.code), 400, { reason: e.code }); }
  const total = piasters(b.total ?? 0), collect = b.collect === undefined ? total : piasters(b.collect);
  if (collect > total + 100000) throw bad('مبلغ التحصيل أكبر من الفاتورة.');
  const at = nowS(env), id = id8('j_'), status = b.ready ? 'ready' : 'preparing';
  try {
    await run(db, 'INSERT INTO dlv_jobs (tenant_id, id, invoice_id, invoice_no, customer_id, customer, phone, address, area, notes, total_p, collect_p, status, created_at, ready_at, updated_at, delivery_window) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      t, id, invoiceId, s(b.invoiceNo, 40), s(b.customerId, 80), s(b.customer, 120), s(b.phone, 30), s(b.address, 300), s(b.area, 80), s(b.notes, 300), total, collect, status, at, b.ready ? at : null, at, deliveryWindow ? JSON.stringify(deliveryWindow) : null);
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
  return { job: jobDto(await move(db, t, j, 'ready', ctx.actor, at, { ready_at: at })) };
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
  return { job: jobDto(await getJob(db, t, j.id)) };
}
export async function cancelJob(db, t, b, ctx, env) {
  const j = await getJob(db, t, b.id), at = nowS(env);
  if (j.status === 'out') { // already with the driver: it must come back physically -> failed/cancelled, then «returned»
    return { job: jobDto(await move(db, t, j, 'failed', ctx.actor, at, { fail_reason: 'cancelled', done_at: at }, 'cancelled while out')) };
  }
  return { job: jobDto(await move(db, t, j, 'cancelled', ctx.actor, at, { done_at: at, driver_id: null }, s(b.reason, 200))) };
}
export async function confirmReturned(db, t, b, ctx, env) {
  const j = await getJob(db, t, b.id), at = nowS(env);
  return { job: jobDto(await move(db, t, j, 'returned', ctx.actor, at, {}, 'physical return confirmed')) };
}
export async function retryJob(db, t, b, ctx, env) {
  const j = await getJob(db, t, b.id), at = nowS(env);
  if (j.status !== 'failed') throw badState();
  const r = await run(db, "UPDATE dlv_jobs SET status = 'ready', driver_id = NULL, trip_id = NULL, fail_reason = NULL, done_at = NULL, ready_at = ?, updated_at = ? WHERE tenant_id = ? AND id = ? AND status = 'failed'", at, at, t, j.id);
  if (!changes(r)) throw badState();
  await event(db, t, j.id, 'retry', ctx.actor, 'failed', 'ready', null, at);
  return { job: jobDto(await getJob(db, t, j.id)) };
}
// invoice edited after the job exists: amounts / notes follow the invoice, version bumps so a stale driver confirm is refused
export async function updateFromInvoice(db, t, b, ctx, env) {
  const j = await getJob(db, t, b.id), at = nowS(env);
  if (['delivered', 'returned', 'cancelled'].includes(j.status)) throw badState('الطلب اتقفل خلاص.');
  let deliveryWindow = j.delivery_window || null;
  if (Object.prototype.hasOwnProperty.call(b, 'deliveryWindow')) {
    try { const w = normalizeDeliveryWindow(b.deliveryWindow, at * 1000); deliveryWindow = w ? JSON.stringify(w) : null; }
    catch (e) { throw new DlvError('DLV_BAD_WINDOW', deliveryWindowError(e.code), 400, { reason: e.code }); }
  }
  const total = b.total === undefined ? j.total_p : piasters(b.total);
  const collect = b.collect !== undefined ? piasters(b.collect) : j.collect_p === j.total_p ? total : j.collect_p; // cash-on-delivery follows the new total
  await run(db, 'UPDATE dlv_jobs SET total_p = ?, collect_p = ?, notes = ?, address = ?, delivery_window = ?, version = version + 1, updated_at = ? WHERE tenant_id = ? AND id = ?',
    total, collect, b.notes === undefined ? j.notes : s(b.notes, 300), b.address === undefined ? j.address : s(b.address, 300), deliveryWindow, at, t, j.id);
  await event(db, t, j.id, 'invoice_changed', ctx.actor, j.status, j.status, { total, collect }, at);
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
  const driverId = s(b.driverId, 80), amount = piasters(b.amount);
  if (!amount) throw bad('اكتب المبلغ اللي استلمته.');
  return idem(db, t, b.key ? 'settle:' + s(b.key, 100) : '', async () => {
    const c = await custody(db, t, driverId, 0);
    if (amount > c.outstanding) throw bad('المبلغ أكبر من العهدة اللي مع الطيار.');
    const at = nowS(env), id = id8('c_');
    await run(db, "INSERT INTO dlv_cash (tenant_id, id, driver_id, kind, amount_p, actor, note, at) VALUES (?,?,?,'settle',?,?,?,?)", t, id, driverId, amount, ctx.actor || null, s(b.note, 200), at);
    await event(db, t, null, 'settle', ctx.actor, null, null, { driverId, amount }, at);
    return { settlement: { id, driverId, amount, at }, custody: await custody(db, t, driverId, dayStart(at, env)) };
  });
}
// Undo of a settlement (owner 2026-12-27): the ledger stays append-only — a compensating 'adjust' row (+amount) gives the cash back to the driver's
// custody and is linked to the settlement by its note. Once per settlement; the cashier has 6 hours, a manager any time.
export async function reverseSettle(db, t, b, ctx, env) {
  const sid = s(b.settlementId, 80);
  if (!sid) throw bad('مفيش تحصيل محدد للتراجع.');
  return idem(db, t, b.key ? 'unsettle:' + s(b.key, 100) : '', async () => {
    const orig = await first(db, "SELECT * FROM dlv_cash WHERE tenant_id = ? AND id = ? AND kind = 'settle'", t, sid);
    if (!orig) throw bad('التحصيل ده مش موجود.');
    const done = await first(db, "SELECT id FROM dlv_cash WHERE tenant_id = ? AND kind = 'adjust' AND substr(note, 1, ?) = ?", t, ('reverse:' + sid).length, 'reverse:' + sid);
    if (done) throw badState('التحصيل ده اتراجع عنه قبل كده.');
    const at = nowS(env);
    if (!ctx.manager && at - Number(orig.at) > 6 * 3600) throw forbidden('التراجع بعد أكتر من 6 ساعات محتاج المدير.');
    const id = id8('c_');
    await run(db, "INSERT INTO dlv_cash (tenant_id, id, driver_id, kind, amount_p, actor, note, at) VALUES (?,?,?,'adjust',?,?,?,?)", t, id, orig.driver_id, Number(orig.amount_p), ctx.actor || null, ('reverse:' + sid + (s(b.approver, 80) ? '|' + s(b.approver, 80) : '')).slice(0, 200), at);
    await event(db, t, null, 'settle_reverse', ctx.actor, null, null, { driverId: orig.driver_id, amount: Number(orig.amount_p), settlementId: sid }, at);
    return { reversal: { id, settlementId: sid, driverId: orig.driver_id, amount: Number(orig.amount_p), at }, custody: await custody(db, t, orig.driver_id, dayStart(at, env)) };
  });
}
// The driver's cash history for the pharmacy screen (R158): what the cashier recorded and what was reversed, each reversal linked to its original.
export async function driverLedger(db, t, url) {
  const driverId = s(url && url.searchParams ? url.searchParams.get('driverId') : '', 80);
  if (!driverId) throw bad('اختار الطيار.');
  const rows = await all(db, "SELECT id, kind, amount_p, actor, note, at FROM dlv_cash WHERE tenant_id = ? AND driver_id = ? AND kind IN ('settle','adjust') ORDER BY at DESC, rowid DESC LIMIT 12", t, driverId);
  return { entries: rows.map((r) => {
    const rev = r.kind === 'adjust' && String(r.note || '').startsWith('reverse:');
    const rn = rev ? String(r.note).slice(8).split('|') : null;
    return { id: r.id, kind: r.kind, amount: Number(r.amount_p), actor: r.actor || '', note: rev ? '' : String(r.note || ''), approver: rn ? (rn[1] || '') : '', at: Number(r.at), reverses: rn ? rn[0] : null };
  }) };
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
  await event(db, t, r.job_id, approve ? 'location_approved' : 'location_rejected', ctx.actor, null, null, { old: [r.old_lat, r.old_lng], neu: [r.new_lat, r.new_lng] }, at);
  return { request: { id: r.id, status: approve ? 'approved' : 'rejected' } };
}
export async function board(db, t, env) {
  const at = nowS(env), since = dayStart(at, env);
  const jobs = await all(db, "SELECT * FROM dlv_jobs WHERE tenant_id = ? AND (status NOT IN ('delivered','returned','cancelled') OR updated_at >= ?) ORDER BY created_at DESC LIMIT 300", t, since);
  const locs = await all(db, 'SELECT customer_key, lat, lng FROM dlv_locations WHERE tenant_id = ?', t);
  const lm = new Map(locs.map((l) => [l.customer_key, l]));
  const drivers = await all(db, 'SELECT id, name, phone, active, last_lat, last_lng, last_acc, last_at FROM dlv_drivers WHERE tenant_id = ? ORDER BY active DESC, name', t);
  const out = [];
  for (const d of drivers) {
    const c = await custody(db, t, d.id, since);
    const mine = jobs.filter((j) => j.driver_id === d.id);
    const done = mine.filter((j) => j.status === 'delivered' && j.done_at >= since);
    const durs = done.filter((j) => j.picked_at).map((j) => j.done_at - j.picked_at);
    out.push({ id: d.id, name: d.name, phone: d.phone, active: d.active, custody: c, active_jobs: mine.filter((j) => j.status === 'out' || j.status === 'assigned').length,
      doneToday: done.length, failedToday: mine.filter((j) => j.status === 'failed' || (j.fail_reason && j.done_at >= since)).length,
      avgMin: durs.length ? Math.round(durs.reduce((a, x) => a + x, 0) / durs.length / 60) : null,
      last: d.last_at ? { lat: d.last_lat, lng: d.last_lng, acc: d.last_acc, at: d.last_at } : null });
  }
  const requests = await all(db, "SELECT id, customer_key, job_id, old_lat, old_lng, new_lat, new_lng, new_acc, reason, driver_id, created_at FROM dlv_location_requests WHERE tenant_id = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 50", t);
  const by = (st) => jobs.filter((j) => j.status === st).length;
  const doneToday = jobs.filter((j) => j.status === 'delivered' && j.done_at >= since);
  const durs = doneToday.filter((j) => j.picked_at).map((j) => j.done_at - j.picked_at);
  const lateMin = Number((env && env.NOVA_DLV_LATE_MIN) || 45);
  return {
    now: at,
    jobs: jobs.map((j) => ({ ...jobDto(j, lm.get(custKey(j))), late: isLate(j, at, lateMin) })),
    drivers: out,
    requests,
    kpis: {
      today: jobs.filter((j) => j.created_at >= since).length, preparing: by('preparing'), ready: by('ready'), assigned: by('assigned'), out: by('out'),
      late: jobs.filter((j) => isLate(j, at, lateMin)).length,
      delivered: doneToday.length, failed: by('failed'),
      custody: out.reduce((a, d) => a + d.custody.outstanding, 0),
      avgMin: durs.length ? Math.round(durs.reduce((a, x) => a + x, 0) / durs.length / 60) : null,
      driversActive: out.filter((d) => d.active_jobs > 0).length, driversFree: out.filter((d) => d.active && !d.active_jobs).length,
    },
  };
}

// ---------- driver side ----------
export async function driverLogin(db, kv, t, b, env) {
  const pin = s(b.pin, 12);
  const d = b.driverId ? await first(db, 'SELECT * FROM dlv_drivers WHERE tenant_id = ? AND id = ?', t, s(b.driverId, 80))
    : await first(db, 'SELECT * FROM dlv_drivers WHERE tenant_id = ? AND name = ? AND active = 1', t, s(b.name, 60));
  const okPin = d && d.active && (await sha256Hex(t + ':' + d.id + ':' + pin)) === d.pin_hash;
  if (!okPin) throw new DlvError('DLV_LOGIN_FAILED', 'الاسم أو الرقم السري غلط.', 401);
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
  const withLoc = async (rows) => { const o = []; for (const r of rows) o.push(driverJobDto(r, await locOf(db, t, r))); return o; };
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
    const at = nowS(env);
    let trip = await first(db, "SELECT id FROM dlv_trips WHERE tenant_id = ? AND driver_id = ? AND status = 'active' LIMIT 1", t, driverId);
    const tripId = trip ? trip.id : id8('t_');
    const taken = [], lost = [];
    for (const id of ids) { // one conditional UPDATE per job: two drivers can never both win the same job
      const r = await run(db, "UPDATE dlv_jobs SET status = 'out', driver_id = ?, trip_id = ?, picked_at = ?, updated_at = ? WHERE tenant_id = ? AND id = ? AND ((status = 'ready' AND driver_id IS NULL) OR (status = 'assigned' AND driver_id = ?))",
        driverId, tripId, at, at, t, id, driverId);
      (changes(r) ? taken : lost).push(id);
    }
    if (!taken.length) throw new DlvError('DLV_TAKEN', 'الطلبات دي اتاخدت من طيار تاني أو اتغيرت.', 409, { lost });
    if (!trip) await run(db, "INSERT INTO dlv_trips (tenant_id, id, driver_id, status, started_at) VALUES (?,?,?,'active',?)", t, tripId, driverId, at);
    for (const id of taken) await event(db, t, id, 'pickup', 'drv_' + driverId, 'ready', 'out', { tripId }, at);
    return { tripId, taken, lost };
  });
}
export async function deliver(db, t, driverId, b, env) {
  return idem(db, t, b.key ? 'deliver:' + s(b.key, 100) : '', async () => {
    const j = await getJob(db, t, b.id), at = nowS(env);
    if (j.driver_id !== driverId) throw missing();
    if (j.status === 'delivered') return { job: driverJobDto(j), already: true };
    if (j.status !== 'out') throw badState('الطلب ده مش معاك في الرحلة.');
    if (b.version !== undefined && Number(b.version) !== j.version) throw new DlvError('DLV_INVOICE_CHANGED', 'الفاتورة اتعدلت. راجع المبلغ الجديد وأكّد تاني.', 409, { job: driverJobDto(j) });
    const here = { lat: num(b.lat), lng: num(b.lng), acc: num(b.acc) };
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
    const r = await run(db, "UPDATE dlv_jobs SET status = 'delivered', collected_p = ?, dlv_lat = ?, dlv_lng = ?, dlv_acc = ?, dlv_dist = ?, dlv_flag = ?, done_at = ?, updated_at = ? WHERE tenant_id = ? AND id = ? AND status = 'out' AND driver_id = ?",
      collected, here.lat, here.lng, here.acc, g.dist ?? null, flag, at, at, t, j.id, driverId);
    if (!changes(r)) { const again = await getJob(db, t, j.id); if (again.status === 'delivered') return { job: driverJobDto(again), already: true }; throw badState(); }
    if (collected > 0) {
      try { await run(db, "INSERT INTO dlv_cash (tenant_id, id, driver_id, kind, amount_p, job_id, actor, at) VALUES (?,?,?,'collect',?,?,?,?)", t, id8('c_'), driverId, collected, j.id, 'drv_' + driverId, at); } catch { /* unique per job: never twice */ }
    }
    if (g.code === 'first' && custKey(j)) { // first delivery to this customer: the verified point becomes the saved location
      try { await run(db, "INSERT INTO dlv_locations (tenant_id, customer_key, lat, lng, acc, source, updated_at) VALUES (?,?,?,?,?,'first_delivery',?)", t, custKey(j), here.lat, here.lng, here.acc, at); } catch { /* already saved meanwhile */ }
    }
    await event(db, t, j.id, 'delivered', 'drv_' + driverId, 'out', 'delivered', { collected, flag, dist: g.dist ?? null }, at);
    return { job: driverJobDto(await getJob(db, t, j.id)) };
  });
}
export async function failJob(db, t, driverId, b, env) {
  if (!FAIL_REASONS.includes(b.reason)) throw bad('اختار سبب المشكلة.');
  return idem(db, t, b.key ? 'fail:' + s(b.key, 100) : '', async () => {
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
  const lat = num(b.lat), lng = num(b.lng), reason = s(b.reason, 200);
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
  const lat = num(b.lat), lng = num(b.lng);
  if (lat == null || lng == null) throw bad();
  await run(db, 'UPDATE dlv_drivers SET last_lat = ?, last_lng = ?, last_acc = ?, last_at = ? WHERE tenant_id = ? AND id = ?', lat, lng, num(b.acc), nowS(env), t, driverId);
  return { ok: true };
}

// ---------- driver web app (DLV-03) ----------
// GET /delivery/* (+ /fonts/cairo.woff) serves delivery/* bundled by tools/build-delivery-assets.mjs, on the same origin as the API.
// Only while NOVA_DELIVERY=1. Returns null for any other path so the API router handles it.
const b64 = (s) => { const x = atob(s), u = new Uint8Array(x.length); for (let i = 0; i < x.length; i++) u[i] = x.charCodeAt(i); return u; };
export function dlvAsset(request, env) {
  if (!dlvEnabled(env)) return null;
  const m = request.method.toUpperCase(); if (m !== 'GET' && m !== 'HEAD') return null;
  const url = new URL(request.url), p = url.pathname;
  if (p === '/delivery') return new Response(null, { status: 301, headers: { Location: '/delivery/' + url.search } });
  const a = DLV_ASSETS[p === '/delivery/' ? '/delivery/index.html' : p];
  if (!a) return p.startsWith('/delivery/') ? new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }) : null;
  const fixed = /\.(png|woff)$/.test(p);
  return new Response(m === 'HEAD' ? null : b64(a[1]), { status: 200, headers: {
    'Content-Type': a[0], 'Cache-Control': fixed ? 'public, max-age=86400' : 'no-cache', 'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer', ...(a[0].startsWith('text/html') ? { 'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'" } : {}) } });
}

// ---------- routes ----------
export function registerDlvRoutes(route, { errorResponse }, { authenticate }) {
  const wrap = (kind, handler) => async ({ env, requestId, request, url }) => {
    if (!dlvEnabled(env) || !env.DB || !env.KV) return errorResponse('DLV_DISABLED', 'التوصيل غير مفعّل.', 404, requestId);
    let body = {};
    if (request.method === 'POST') {
      try { body = await request.json(); } catch { return errorResponse('DLV_BAD_REQUEST', 'بيانات التوصيل غير صالحة.', 400, requestId); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return errorResponse('DLV_BAD_REQUEST', 'بيانات التوصيل غير صالحة.', 400, requestId);
    }
    try {
      if (kind === 'public') return { ok: true, ...(await handler({ db: env.DB, kv: env.KV, t: String(env.NOVA_TENANT_ID || 'default'), body, env })), requestId };
      // Staff always need a verified session. An allowed Origin is not an identity or a role.
      const a = await authenticate(request, env);
      if (a.fail) return errorResponse(a.fail.code, a.fail.message_ar, a.fail.status, requestId);
      const ss = a.session;
      const sc = scopeFromSession({ actorId: ss.user, tenantId: ss.tenantId, roles: ss.roles || [], tenantBranchIds: ss.tenantBranchIds, assignedBranchIds: ss.assignedBranchIds, activeBranchId: ss.activeBranchId },
        { query: Object.fromEntries(url.searchParams), headers: Object.fromEntries(request.headers) }, requestId);
      if (!sc.ok) return errorResponse(sc.code, sc.message_ar, sc.status, requestId);
      if (kind === 'driver' && !ss.driverId) return errorResponse('DLV_FORBIDDEN', 'الشاشة دي للطيارين بس.', 403, requestId);
      if (kind === 'staff' && ss.driverId) return errorResponse('DLV_FORBIDDEN', 'الطيار مالوش صلاحية على الشاشة دي.', 403, requestId);
      // Isolation roles are broader than business roles (e.g. accountant -> Pharmacist).
      const roles = (ss.role ? [ss.role] : (ss.roles || [])).map((r) => String(r).toLowerCase());
      const ctx = { actor: ss.user, manager: roles.some((r) => MANAGER.includes(r)), driverId: ss.driverId };
      return { ok: true, ...(await handler({ db: env.DB, kv: env.KV, t: sc.tenantId, body, url, ctx, env })), requestId };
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
  route('GET', B + 'driver/ledger', wrap('staff', ({ db, t, url }) => driverLedger(db, t, url)));
  staff('job', createJob); staff('job/ready', setReady); staff('job/assign', assign); staff('job/cancel', cancelJob);
  staff('job/returned', confirmReturned); staff('job/retry', retryJob); staff('job/update', updateFromInvoice);
  staff('driver', addDriver); staff('driver/active', setDriverActive); staff('settle', settle); staff('settle/reverse', reverseSettle); staff('location/decide', decideLocation);
  route('POST', B + 'driver/login', wrap('public', ({ db, kv, t, body, env }) => driverLogin(db, kv, t, body, env)));
  route('GET', B + 'me', wrap('driver', ({ db, t, ctx, env }) => driverMe(db, t, ctx.driverId, env)));
  const drv = (name, fn) => route('POST', B + name, wrap('driver', ({ db, t, body, ctx, env }) => fn(db, t, ctx.driverId, body, env)));
  drv('accept', accept); drv('deliver', deliver); drv('fail', failJob); drv('location/request', requestLocation); drv('trip/finish', finishTrip); drv('ping', ping);
}
