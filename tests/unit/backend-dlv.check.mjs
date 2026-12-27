// DLV-02 NOVA Delivery backend (no network): runs the real Worker handle() on node:sqlite.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { applyMigrations, loadMigrationsFromDir } from '../../backend/src/db/migrate.js';
import { handle } from '../../backend/src/index.js';
import { sha256Hex } from '../../backend/src/auth/auth.js';
import { distanceM, geofence } from '../../backend/src/delivery-trips.js';

const db = new DatabaseSync(':memory:');
await applyMigrations(db, await loadMigrationsFromDir(fileURLToPath(new URL('../../backend/migrations', import.meta.url))));
const clean = (a) => a.map((v) => (v === undefined ? null : typeof v === 'boolean' ? +v : v));
const D1 = { prepare: (sql) => ({ bind: (...a) => ({
  async all() { return { results: db.prepare(sql).all(...clean(a)) }; },
  async first() { return db.prepare(sql).get(...clean(a)) ?? null; },
  async run() { const r = db.prepare(sql).run(...clean(a)); return { success: true, meta: { changes: Number(r.changes) } }; },
}) }) };
const kvm = new Map();
const KV = { async get(k) { return kvm.has(k) ? kvm.get(k) : null; }, async put(k, v) { kvm.set(k, v); }, async delete(k) { kvm.delete(k); } };
const now = () => Math.floor(Date.now() / 1000);
async function session(token, extra) {
  await KV.put('sess:' + (await sha256Hex(token)), JSON.stringify({ user: 'u1', role: 'staff', expires: now() + 600, refreshExpires: now() + 600, reauthAt: now(),
    tenantBranchIds: ['main'], assignedBranchIds: ['main'], activeBranchId: 'main', ...extra }));
}
const OWNER = 'o'.repeat(40), CASH = 'k'.repeat(40), OTHER = 'x'.repeat(40);
await session(OWNER, { user: 'owner', role: 'owner', tenantId: 'default', roles: ['Owner'] });
await session(CASH, { user: 'cashier1', role: 'cashier', tenantId: 'default', roles: ['Cashier'] });
await session(OTHER, { user: 'other-owner', role: 'owner', tenantId: 'other', roles: ['Owner'] });
const env = { NOVA_DELIVERY: '1', NOVA_TENANT_ID: 'default', DB: D1, KV };
const call = async (method, path, body, tok = OWNER, e = env) => {
  const r = await handle(new Request('https://x.test/api/v1/dlv/' + path, { method, headers: { ...(tok ? { Authorization: 'Bearer ' + tok } : {}), 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }), e);
  return [r.status, await r.json()];
};
let n = 0; const ok = (m) => { n++; console.log('  ok', m); };

// geometry
assert.ok(Math.abs(distanceM({ lat: 30, lng: 31 }, { lat: 30.001, lng: 31 }) - 111.2) < 1); ok('distance: 0.001° latitude ≈ 111 m');
assert.equal(geofence(null, { lat: 1, lng: 1, acc: 200 }).code, 'weak');
assert.equal(geofence({ lat: 30, lng: 31 }, { lat: 30.0005, lng: 31, acc: 10 }).code, 'inside');
assert.equal(geofence({ lat: 30, lng: 31 }, { lat: 30.003, lng: 31, acc: 10 }).code, 'far'); ok('geofence: weak GPS is never evidence, 55 m inside, 333 m far');

// flag + auth
let [s, j] = await call('GET', 'board', null, OWNER, { DB: D1, KV }); assert.equal(s, 404); assert.equal(j.code, 'DLV_DISABLED');
[s] = await call('GET', 'board', null, null); assert.equal(s, 401); ok('flag OFF -> 404; no session -> 401');

// drivers (manager only)
[s, j] = await call('POST', 'driver', { name: 'كريم', pin: '1234' }, CASH); assert.equal(s, 403); ok('a cashier cannot add drivers');
[s, j] = await call('POST', 'driver', { name: 'كريم', pin: '12' }); assert.equal(s, 400);
[s, j] = await call('POST', 'driver', { name: 'كريم', pin: '1234', phone: '0100' }); assert.equal(s, 200); const karim = j.driver.id;
[s, j] = await call('POST', 'driver', { name: 'سيد', pin: '5678' }); const sayed = j.driver.id; ok('owner adds two drivers (PIN 4-8 digits)');
const login = async (name, pin) => call('POST', 'driver/login', { name, pin }, null);
[s] = await login('كريم', '9999'); assert.equal(s, 401);
[s, j] = await login('كريم', '1234'); assert.equal(s, 200); const K = j.token;
[s, j] = await login('سيد', '5678'); const S = j.token; ok('driver login: wrong PIN refused, right PIN gives a session');
[s, j] = await call('GET', 'board', null, K); assert.equal(s, 403, JSON.stringify(j));
[s] = await call('POST', 'settle', { driverId: karim, amount: 1 }, K); assert.equal(s, 403); ok('a driver cannot open the pharmacy board or settle cash');

// jobs from invoices (idempotent)
const inv = (id, total, extra = {}) => call('POST', 'job', { invoiceId: id, invoiceNo: id.slice(-4), customerId: 'c-' + id, customer: 'عميل ' + id, phone: '0111' + id.slice(-3), address: 'شارع ' + id, total, ...extra }, CASH);
[s, j] = await inv('INV-001', 285); assert.equal(s, 200); assert.equal(j.job.status, 'preparing'); assert.equal(j.job.collect, 28500); const A = j.job.id;
[s, j] = await inv('INV-001', 999); assert.equal(j.existed, true); assert.equal(j.job.id, A); assert.equal(j.job.total, 28500); ok('one invoice -> one job; a retry returns the same job');
[s, j] = await inv('INV-002', 135); const B = j.job.id;
[s, j] = await inv('INV-003', 420); const C = j.job.id;
[s, j] = await inv('INV-004', 60, { collect: 0 }); const P = j.job.id; assert.equal(j.job.collect, 0); ok('prepaid invoice: nothing to collect');

// self-assignment: only ready jobs are offered; two drivers race for the same job
[s, j] = await call('GET', 'me', null, K); assert.equal(j.ready.length, 0); ok('preparing jobs are not offered to drivers');
for (const id of [A, B, C, P]) { [s] = await call('POST', 'job/ready', { id }, CASH); assert.equal(s, 200); }
[s, j] = await call('GET', 'me', null, K); assert.equal(j.ready.length, 4); assert.equal(j.ready[0].customerId, undefined); ok('ready jobs reach the driver without invoice/customer ids');
const [[s1, j1], [s2, j2]] = await Promise.all([call('POST', 'accept', { ids: [A], key: 'k1' }, K), call('POST', 'accept', { ids: [A], key: 's1' }, S)]);
assert.equal([s1, s2].filter((x) => x === 200).length, 1); assert.equal([s1, s2].filter((x) => x === 409).length, 1); ok('two drivers accept the same job at once: exactly one wins');
const winnerTok = s1 === 200 ? K : S, loserTok = winnerTok === K ? S : K, winner = winnerTok === K ? karim : sayed;
[s, j] = await call('POST', 'accept', { ids: [B, C], key: 'batch-1' }, winnerTok); assert.equal(s, 200); assert.deepEqual(j.taken.sort(), [B, C].sort());
const trip = j.tripId;
[s, j] = await call('POST', 'accept', { ids: [B, C], key: 'batch-1' }, winnerTok); assert.equal(s, 200); assert.equal(j.tripId, trip); ok('batch pickup joins the same trip; the same key again changes nothing');
[s, j] = await call('GET', 'me', null, winnerTok); assert.equal(j.trip.jobs.length, 3); assert.equal(j.trip.jobs.reduce((a, x) => a + x.collect, 0), 84000); ok('trip of three: 840 EGP to collect');

// delivery + geofence + first location
[s, j] = await call('POST', 'deliver', { id: A, key: 'd-A' }, winnerTok); assert.equal(s, 422); assert.equal(j.code, 'DLV_GEOFENCE'); assert.equal(j.geo.code, 'nogps'); ok('no GPS -> refused with a clear reason');
[s, j] = await call('POST', 'deliver', { id: A, lat: 30.05, lng: 31.2, acc: 300, key: 'd-A' }, winnerTok); assert.equal(s, 422); assert.equal(j.geo.code, 'weak'); ok('weak GPS (300 m) -> refused');
[s, j] = await call('POST', 'deliver', { id: A, lat: 30.05, lng: 31.2, acc: 12, key: 'd-A2' }, winnerTok); assert.equal(s, 200); assert.equal(j.job.status, 'delivered'); assert.equal(j.job.flag, 'first'); ok('first delivery to a customer: accepted and the point is saved');
[s, j] = await call('POST', 'deliver', { id: A, lat: 30.05, lng: 31.2, acc: 12, key: 'd-A2' }, winnerTok); assert.equal(s, 200);
[s, j] = await call('POST', 'deliver', { id: A, lat: 30.05, lng: 31.2, acc: 12, key: 'd-A3' }, winnerTok); assert.equal(j.already, true);
[s, j] = await call('GET', 'me', null, winnerTok); assert.equal(j.custody.outstanding, 28500); ok('repeated confirm (same or new key) never doubles the cash');
// second job for the SAME customer later: far away is refused, override needs a reason
[s, j] = await inv('INV-005', 100, { customerId: 'c-INV-001', phone: '0111001' }); const A2 = j.job.id; assert.ok(j.job.location); await call('POST', 'job/ready', { id: A2 }, CASH);
await call('POST', 'accept', { ids: [A2] }, winnerTok);
[s, j] = await call('POST', 'deliver', { id: A2, lat: 30.06, lng: 31.2, acc: 10 }, winnerTok); assert.equal(s, 422); assert.equal(j.geo.code, 'far'); assert.ok(j.geo.dist > 1000);
[s, j] = await call('POST', 'deliver', { id: A2, lat: 30.06, lng: 31.2, acc: 10, override: true }, winnerTok); assert.equal(s, 422);
[s, j] = await call('POST', 'deliver', { id: A2, lat: 30.06, lng: 31.2, acc: 10, override: true, overrideReason: 'العميل نزل قابلني على الناصية' }, winnerTok); assert.equal(s, 200); assert.equal(j.job.flag, 'override:far');
[s, j] = await call('POST', 'deliver', { id: B, lat: 30.0601, lng: 31.2, acc: 10, collected: 100 }, winnerTok); assert.equal(s, 200); assert.equal(j.job.collected, 10000); ok('saved location: 1.1 km away refused, override only with a reason; partial collection recorded');
[s, j] = await call('POST', 'deliver', { id: B, lat: 1, lng: 1, acc: 5, collected: 999 }, winnerTok); assert.equal(j.already, true);

// invoice changed while out -> stale confirm refused
[s, j] = await call('POST', 'job/update', { id: C, total: 450 }, CASH); assert.equal(j.job.version, 2);
[s, j] = await call('POST', 'deliver', { id: C, lat: 30.07, lng: 31.3, acc: 10, version: 1 }, winnerTok); assert.equal(s, 409); assert.equal(j.code, 'DLV_INVOICE_CHANGED'); assert.equal(j.job.collect, 45000); ok('invoice edited during delivery: old amount cannot be confirmed');
[s] = await call('POST', 'trip/finish', {}, winnerTok); assert.equal(s, 409); ok('trip cannot finish with an order still out');
[s, j] = await call('POST', 'fail', { id: C, reason: 'refused', note: 'رفض الاستلام' }, winnerTok); assert.equal(j.job.status, 'failed');
[s, j] = await call('POST', 'job/returned', { id: C }, CASH); assert.equal(j.job.status, 'returned'); ok('refused -> failed -> pharmacy confirms the physical return');
[s, j] = await call('POST', 'trip/finish', {}, winnerTok); assert.equal(s, 200); ok('trip finished');

// cancel while out comes back as failed (must be returned physically)
[s, j] = await call('POST', 'accept', { ids: [P] }, loserTok); assert.equal(s, 200);
[s, j] = await call('POST', 'job/cancel', { id: P }, CASH); assert.equal(j.job.status, 'failed'); assert.equal(j.job.failReason, 'cancelled');
[s, j] = await call('POST', 'deliver', { id: P, lat: 1, lng: 1, acc: 5 }, loserTok); assert.equal(s, 409); ok('cancelled while out: cannot be delivered, waits for return');

// settlement
[s, j] = await call('GET', 'board', null, CASH); const drv = j.drivers.find((d) => d.id === winner); assert.equal(drv.custody.outstanding, 28500 + 10000 + 10000);
assert.equal(j.kpis.delivered, 3); ok('board: custody 485 EGP with the winner, 3 delivered today');
[s, j] = await call('POST', 'settle', { driverId: winner, amount: 1000, key: 'st1' }, CASH); assert.equal(s, 400); ok('cannot settle more than the custody');
[s, j] = await call('POST', 'settle', { driverId: winner, amount: 400, key: 'st1' }, CASH); assert.equal(s, 200); assert.equal(j.custody.outstanding, 8500);
[s, j] = await call('POST', 'settle', { driverId: winner, amount: 400, key: 'st1' }, CASH); assert.equal(j.custody.outstanding, 8500); ok('settlement is recorded once even when sent twice');
{ const sid = j.settlement.id;
  [s, j] = await call('POST', 'settle/reverse', { settlementId: sid, key: 'un1', approver: 'د. سعاد' }, CASH); assert.equal(s, 200); assert.equal(j.custody.outstanding, 48500); assert.equal(j.reversal.amount, 40000);
  [s, j] = await call('POST', 'settle/reverse', { settlementId: sid, key: 'un1' }, CASH); assert.equal(s, 200); assert.equal(j.custody.outstanding, 48500); ok('reversal of a settlement gives the cash back to the custody, once even when sent twice');
  [s, j] = await call('POST', 'settle/reverse', { settlementId: sid, key: 'un2' }, CASH); assert.equal(s, 409); ok('a settlement cannot be reversed twice (new key)');
  [s, j] = await call('POST', 'settle/reverse', { settlementId: 'nope', key: 'un3' }, CASH); assert.equal(s, 400);
  [s, j] = await call('POST', 'settle/reverse', { settlementId: sid, key: 'un4' }, OTHER); assert.equal(s, 400); ok('unknown / other-tenant settlement is refused');
  assert.equal(db.prepare("SELECT COUNT(*) n FROM dlv_cash WHERE kind='settle' AND id=?").get(sid).n, 1); assert.equal(db.prepare("SELECT COUNT(*) n FROM dlv_cash WHERE kind='adjust' AND substr(note,1,?)=?").get(('reverse:' + sid).length, 'reverse:' + sid).n, 1); ok('ledger stays append-only: the settlement row is untouched, one linked adjust row');
  db.prepare("UPDATE dlv_cash SET at = at - 7*3600 WHERE id = ?").run(sid);
  [s, j] = await call('POST', 'settle', { driverId: winner, amount: 100, key: 'st9' }, CASH); const old = j.settlement.id; db.prepare("UPDATE dlv_cash SET at = at - 7*3600 WHERE id = ?").run(old);
  [s, j] = await call('POST', 'settle/reverse', { settlementId: old, key: 'un5' }, CASH); assert.equal(s, 403);
  [s, j] = await call('POST', 'settle/reverse', { settlementId: old, key: 'un6' }, OWNER); assert.equal(s, 200); ok('after 6 hours only a manager can reverse');
  [s, j] = await call('GET', 'driver/ledger?driverId=' + winner, null, CASH); assert.equal(s, 200); assert.ok(j.entries.length >= 4);
  const rv = j.entries.find((e) => e.reverses === sid); assert.ok(rv && rv.amount === 40000 && rv.kind === 'adjust' && rv.approver === 'د. سعاد'); assert.ok(j.entries.find((e) => e.id === sid && e.kind === 'settle'));
  [s, j] = await call('GET', 'driver/ledger?driverId=' + winner, null, OTHER); assert.equal(j.entries.length, 0); ok('driver ledger lists settlements and reversals, each reversal linked to its original (tenant-scoped)');
  [s, j] = await call('POST', 'settle', { driverId: winner, amount: 400, key: 'st1b' }, CASH); assert.equal(j.custody.outstanding, 8500); }

// location change request -> manager approval
[s, j] = await call('POST', 'location/request', { id: A2, lat: 30.06, lng: 31.2, acc: 8, reason: 'العميل نقل' }, winnerTok); const req = j.request.id;
[s] = await call('POST', 'location/decide', { id: req, approve: true }, CASH); assert.equal(s, 403);
[s, j] = await call('POST', 'location/decide', { id: req, approve: true }); assert.equal(j.request.status, 'approved');
[s, j] = await call('POST', 'location/decide', { id: req, approve: false }); assert.equal(s, 409); ok('location change: driver requests, only a manager approves, once');

// tenant isolation
[s, j] = await call('GET', 'board', null, OTHER); assert.equal(s, 200); assert.equal(j.jobs.length, 0); assert.equal(j.drivers.length, 0);
[s] = await call('POST', 'job/ready', { id: B }, OTHER); assert.equal(s, 404); ok('another pharmacy sees none of these jobs and cannot touch them');
[s] = await call('POST', 'deliver', { id: B }, loserTok); assert.equal(s, 404); ok('a driver cannot act on another driver\'s job');
// open pharmacy screen (DLV-04): no token from the NOVA origin works; other origins, no origin and driver routes still refuse
{
  const ORIGIN = 'https://qa.invalid';
  const oenv = { ...env, NOVA_DLV_OPEN: '1', CORS_ALLOW_ORIGINS: ORIGIN };
  const go = async (method, path, origin, e = oenv) => { const r = await handle(new Request('https://x.test/api/v1/dlv/' + path, { method, headers: { 'Content-Type': 'application/json', ...(origin ? { Origin: origin } : {}) }, ...(method === 'POST' ? { body: '{}' } : {}) }), e); return [r.status, await r.json()]; };
  let [st, jj] = await go('GET', 'board', ORIGIN); assert.equal(st, 401); assert.equal(jj.jobs, undefined);
  [st] = await go('GET', 'board', 'https://evil.example'); assert.equal(st, 401);
  [st] = await go('GET', 'board', null); assert.equal(st, 401);
  [st] = await go('GET', 'board', ORIGIN, env); assert.equal(st, 401);
  [st] = await go('GET', 'me', ORIGIN); assert.equal(st, 401);
  ok('Origin and NOVA_DLV_OPEN never substitute for a staff or driver session');
}
// driver web app served by the Worker (DLV-03)
{
  const get = (path, e = env) => handle(new Request('https://x.test' + path), e);
  let r = await get('/delivery'); assert.equal(r.status, 301); assert.equal(r.headers.get('Location'), '/delivery/');
  r = await get('/delivery/'); assert.equal(r.status, 200); assert.match(r.headers.get('Content-Type'), /text\/html/); assert.match(await r.text(), /NOVA Delivery/);
  assert.match(r.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/);
  r = await get('/delivery/app.js'); assert.equal(r.status, 200); assert.equal(await r.text(), readFileSync(new URL('../../delivery/app.js', import.meta.url), 'utf8'));
  r = await get('/delivery/icon-192.png'); assert.equal(r.headers.get('Content-Type'), 'image/png'); assert.deepEqual(Buffer.from(await r.arrayBuffer()), readFileSync(new URL('../../delivery/icon-192.png', import.meta.url)));
  r = await get('/fonts/cairo.woff'); assert.equal(r.status, 200); assert.equal(r.headers.get('Content-Type'), 'font/woff');
  r = await get('/delivery/nope.js'); assert.equal(r.status, 404);
  r = await get('/delivery/', { ...env, NOVA_DELIVERY: '0' }); assert.notEqual(r.status, 200);
  ok('driver app: /delivery/ served by the API Worker (same origin), byte-exact, CSP on the page, hidden when delivery is off');
  const { build } = await import('../../tools/build-delivery-assets.mjs');
  assert.equal(readFileSync(new URL('../../backend/src/delivery-assets.js', import.meta.url), 'utf8'), build(), 'run node tools/build-delivery-assets.mjs');
  ok('backend/src/delivery-assets.js matches delivery/* (bundle not stale)');
}
console.log('PASS backend dlv: ' + n + ' checks');
