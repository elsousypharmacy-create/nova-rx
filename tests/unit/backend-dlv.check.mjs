// DLV-02 NOVA Delivery backend (no network): runs the real Worker handle() on node:sqlite.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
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
}) }), async batch(stmts) { db.exec('BEGIN'); try { const out = []; for (const st of stmts) out.push(await st.run()); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
const kvm = new Map();
const KV = { async get(k) { return kvm.has(k) ? kvm.get(k) : null; }, async put(k, v) { kvm.set(k, v); }, async delete(k) { kvm.delete(k); } };
const now = () => Math.floor(Date.now() / 1000);
async function session(token, extra) {
  await KV.put('sess:' + (await sha256Hex(token)), JSON.stringify({ user: 'u1', role: 'staff', expires: now() + 600, refreshExpires: now() + 600, reauthAt: now(),
    tenantBranchIds: ['main'], assignedBranchIds: ['main'], activeBranchId: 'main', ...extra }));
}
const OWNER = 'o'.repeat(40), CASH = 'k'.repeat(40), OTHER = 'x'.repeat(40);
await session(OWNER, { user: 'owner', tenantId: 'default', roles: ['Owner'] });
await session(CASH, { user: 'cashier1', tenantId: 'default', roles: ['Cashier'] });
await session(OTHER, { user: 'intruder', tenantId: 'other', roles: ['Owner'] });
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

// location change request -> manager approval
[s, j] = await call('POST', 'location/request', { id: A2, lat: 30.06, lng: 31.2, acc: 8, reason: 'العميل نقل' }, winnerTok); const req = j.request.id;
[s] = await call('POST', 'location/decide', { id: req, approve: true }, CASH); assert.equal(s, 403);
[s, j] = await call('POST', 'location/decide', { id: req, approve: true }); assert.equal(j.request.status, 'approved');
[s, j] = await call('POST', 'location/decide', { id: req, approve: false }); assert.equal(s, 409); ok('location change: driver requests, only a manager approves, once');

// tenant isolation
[s, j] = await call('GET', 'board', null, OTHER); assert.equal(s, 200); assert.equal(j.jobs.length, 0); assert.equal(j.drivers.length, 0);
[s] = await call('POST', 'job/ready', { id: B }, OTHER); assert.equal(s, 404); ok('another pharmacy sees none of these jobs and cannot touch them');
[s] = await call('POST', 'deliver', { id: B }, loserTok); assert.equal(s, 404); ok('a driver cannot act on another driver\'s job');
// ---- hardening (audit 2026-11-30) ----
const gget = async (path, tok) => { const r = await handle(new Request('https://x.test' + path, { headers: { Authorization: 'Bearer ' + tok } }), { ...env, NOVA_INBOX: '1' }); return r.status; };
assert.equal(await gget('/api/v1/inbox/history/conversations', OWNER), 200);
assert.ok([401, 403].includes(await gget('/api/v1/inbox/history/conversations', K))); assert.ok([401, 403].includes(await gget('/api/v1/inbox/history/conversations', S))); ok('a driver token is refused on every non-delivery API (inbox chats are not readable by drivers)');
[s, j] = await call('POST', 'driver', { name: 'ليلى', pin: '2468' }); const layla = j.driver.id;
for (let i = 0; i < 5; i++) { [s] = await login('ليلى', '000' + i); assert.equal(s, 401); }
[s, j] = await login('ليلى', '2468'); assert.equal(s, 429); assert.equal(j.code, 'DLV_LOGIN_LOCKED'); ok('5 wrong PINs lock the login: even the right PIN is refused for 15 minutes');
[s, j] = await login('سيد', '5678'); assert.equal(s, 200); ok('one driver locked out does not lock the others');
[s, j] = await inv('INV-010', 50); const H1 = j.job.id; await call('POST', 'job/ready', { id: H1 }, CASH);
[s, j] = await call('POST', 'driver/active', { id: sayed, active: false }); assert.equal(s, 200);
[s, j] = await call('GET', 'me', null, S); assert.equal(s, 403);
[s] = await call('POST', 'accept', { ids: [H1] }, S); assert.equal(s, 403); ok('a driver switched off mid-session loses access at once (not after 12 h)');
await call('POST', 'driver/active', { id: sayed, active: true });
[s, j] = await call('POST', 'accept', { ids: [H1], key: 'h1' }, S); assert.equal(s, 200);
[s, j] = await call('POST', 'job/update', { id: H1, total: 80 }, CASH); assert.equal(j.job.version, 2);
[s, j] = await call('POST', 'deliver', { id: H1, lat: 30.1, lng: 31.1, acc: 5 }, S); assert.equal(s, 409); assert.equal(j.code, 'DLV_INVOICE_CHANGED'); ok('a confirm that omits the version cannot slip past an edited invoice');
[s] = await call('POST', 'deliver', { id: H1, lat: 95, lng: 31.1, acc: 5, version: 2 }, S); assert.equal(s, 422); ok('impossible coordinates are treated as no GPS');
[s, j] = await call('POST', 'job/cancel', { id: H1 }, CASH); assert.equal(j.job.status, 'failed');
[s] = await call('POST', 'job/retry', { id: H1 }, CASH); assert.equal(s, 409);
[s] = await call('POST', 'job/ready', { id: H1 }, CASH); assert.equal(s, 409); ok('a job cancelled while out cannot be resurrected as ready; only the physical return is allowed');
[s, j] = await call('POST', 'settle', { driverId: winner, amount: 1 }, CASH); assert.equal(s, 400); ok('settlement without an operation key is refused');
[s, j] = await call('GET', 'board', null, CASH); const left = j.drivers.find((d) => d.id === winner).custody.outstanding;
const [[x1, y1], [x2, y2]] = await Promise.all([call('POST', 'settle', { driverId: winner, amount: left / 100, key: 'race-a' }, CASH), call('POST', 'settle', { driverId: winner, amount: left / 100, key: 'race-b' }, CASH)]);
assert.equal([x1, x2].filter((x) => x === 200).length, 1); [s, j] = await call('GET', 'board', null, CASH); assert.equal(j.drivers.find((d) => d.id === winner).custody.outstanding, 0); ok('two settlements of the whole custody at once: exactly one is written, custody never negative');
[s, j] = await inv('INV-011', 70); const R1 = j.job.id; [s, j] = await inv('INV-012', 30); const R2 = j.job.id;
await call('POST', 'job/ready', { id: R1 }, CASH); await call('POST', 'job/ready', { id: R2 }, CASH);
[s, j] = await call('POST', 'trip/finish', {}, loserTok); await call('POST', 'fail', { id: P, reason: 'other' }, loserTok);
await call('POST', 'trip/finish', {}, S);
const [[t1, u1], [t2, u2]] = await Promise.all([call('POST', 'accept', { ids: [R1], key: 'ra' }, S), call('POST', 'accept', { ids: [R2], key: 'rb' }, S)]);
assert.equal(t1, 200); assert.equal(t2, 200); assert.equal(u1.tripId, u2.tripId); ok('two simultaneous first pickups by one driver share ONE trip');
// ---- ledger posting (existing NOVA journal) ----
const ACC = await (async () => { await session('a'.repeat(40), { user: 'acc1', tenantId: 'default', roles: ['InventoryManager'] }); return 'a'.repeat(40); })();
const sale = (id, total) => db.prepare("INSERT INTO sales (id, tenant_id, branch_id, total_minor, discount_minor, status) VALUES (?, 'default', 'main', ?, 0, 'completed')").run(id, total);
[s, j] = await call('POST', 'driver', { name: 'منى', pin: '1357' }); const mona = j.driver.id;
[s, j] = await login('منى', '1357'); const M = j.token;
const deliverJob = async (invId, amount, tok, key) => {
  [s, j] = await inv(invId, amount); const id = j.job.id; await call('POST', 'job/ready', { id }, CASH);
  [s, j] = await call('POST', 'accept', { ids: [id], key: 'acc-' + invId }, tok); assert.equal(s, 200);
  [s, j] = await call('POST', 'deliver', { id, lat: 30.2 + amount / 1e4, lng: 31.4, acc: 8, key }, tok); assert.equal(s, 200); return id;
};
sale('LED-1', 20000);
const L1 = await deliverJob('LED-1', 200, M, 'led-d1');
const jl = () => db.prepare("SELECT e.id, e.ref_type, e.memo, l.account_code, l.debit_minor, l.credit_minor FROM journal_entries e JOIN journal_lines l ON l.entry_id = e.id WHERE e.ref_type LIKE 'dlv_%' ORDER BY e.id, l.account_code").all();
let rows = jl(); assert.equal(rows.length, 2); assert.deepEqual(rows.map((r) => [r.account_code, r.debit_minor, r.credit_minor]), [['1000', 0, 20000], ['1010', 20000, 0]]);
[s, j] = await call('POST', 'deliver', { id: L1, lat: 30.2, lng: 31.4, acc: 8, key: 'led-d1-again' }, M); assert.equal(j.already, true);
assert.equal(jl().length, 2); ok('delivery of an invoice that is in NOVA sales posts Dr 1010 / Cr 1000 once, even when the confirm is repeated');
const L2 = await deliverJob('LED-2', 100, M, 'led-d2'); assert.equal(jl().length, 2);
[s, j] = await call('GET', 'ledger', null, CASH); assert.equal(j.collectsWithoutNovaSale >= 1, true); assert.equal(j.unposted, 0); ok('an invoice that is not in NOVA sales is NOT posted (1000 would go negative); the check reports it instead of hiding it');
[s, j] = await call('POST', 'settle', { driverId: mona, amount: 300, key: 'led-s0' }, ACC); assert.equal(s, 403, JSON.stringify(j)); ok('only cashier / manager / owner may confirm cash received (an inventory manager cannot)');
[s, j] = await call('POST', 'settle', { driverId: mona, amount: 300, key: 'led-s1' }, CASH); assert.equal(s, 200); assert.equal(j.settlement.ledgerPosted, 20000); assert.equal(j.custody.outstanding, 0);
[s, j] = await call('POST', 'settle', { driverId: mona, amount: 300, key: 'led-s1' }, CASH); assert.equal(s, 200);
rows = jl(); assert.equal(rows.length, 4); const bal1010 = rows.filter((r) => r.account_code === '1010' && r.memo === 'dlv:' + mona).reduce((a, r) => a + r.debit_minor - r.credit_minor, 0); assert.equal(bal1010, 0);
ok('settlement moves only the journal-booked part back Dr 1000 / Cr 1010; account 1010 for the driver returns to 0; a repeat posts nothing');
[s, j] = await call('GET', 'board', null, CASH); assert.ok(j.settlements.length >= 1 && j.settlements[0].driver); ok('settlement history is part of the board');
const L3 = await deliverJob('LED-3', 50, M, 'led-d3'); assert.equal(jl().length, 4); sale('LED-3', 5000);
[s] = await call('POST', 'ledger/repair', {}, CASH); assert.equal(s, 403);
[s, j] = await call('POST', 'ledger/repair', {}); assert.equal(j.posted, 1); assert.equal(jl().length, 6);
[s, j] = await call('POST', 'ledger/repair', {}); assert.equal(j.posted, 0); ok('repair posts the missing entry once (manager only) and is idempotent');

// ---- Web Push ----
const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
const b64 = (u) => Buffer.from(u).toString('base64url');
const VP = b64(Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, 'base64url'), Buffer.from(jwk.y, 'base64url')]));
const ua = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
const uaPub = new Uint8Array(await crypto.subtle.exportKey('raw', ua.publicKey)), authSecret = crypto.getRandomValues(new Uint8Array(16));
const sent = [];
const penv = { ...env, VAPID_PUBLIC_KEY: VP, VAPID_PRIVATE_KEY: jwk.d, NOVA_PUSH_FETCH: async (url, init) => { sent.push({ url, init }); return { status: 201 }; } };
const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/dev-1', keys: { p256dh: b64(uaPub), auth: b64(authSecret) } };
const hk = async (salt, ikm, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));
const open = async (body) => {
  const salt = body.slice(0, 16), idl = body[20], asPub = body.slice(21, 21 + idl), ct = body.slice(21 + idl);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', asPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, ua.privateKey, 256));
  const ikm = await hk(authSecret, secret, Buffer.concat([Buffer.from('WebPush: info\0'), uaPub, asPub]), 32);
  const key = await crypto.subtle.importKey('raw', await hk(salt, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['decrypt']);
  const pt = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: await hk(salt, ikm, Buffer.from('Content-Encoding: nonce\0'), 12) }, key, ct));
  return JSON.parse(Buffer.from(pt.slice(0, pt.lastIndexOf(2))).toString());
};
[s, j] = await call('GET', 'push/key', null, M, env); assert.equal(j.enabled, false);
[s, j] = await call('GET', 'push/key', null, M, penv); assert.equal(j.enabled, true); assert.equal(j.publicKey, VP);
[s] = await call('POST', 'push/subscribe', { subscription: { endpoint: 'https://evil.example/x', keys: sub.keys } }, M, penv); assert.equal(s, 400);
[s] = await call('POST', 'push/subscribe', { subscription: sub }, M, penv); assert.equal(s, 200); ok('driver subscribes to push; only real push-service endpoints are accepted');
[s, j] = await inv('INV-PUSH', 75, { customer: 'اسم سري للعميل', address: 'عنوان سري' }); const PU = j.job.id; await call('POST', 'job/ready', { id: PU }, CASH);
[s] = await call('POST', 'job/assign', { id: PU, driverId: mona }, CASH, penv); assert.equal(s, 200);
assert.equal(sent.length, 1); assert.equal(sent[0].url, sub.endpoint); assert.match(sent[0].init.headers.Authorization, /^vapid t=/);
let pl = await open(sent[0].init.body); assert.equal(pl.kind, 'dlv-assigned'); assert.equal(pl.url, '/delivery/#orders');
assert.ok(!/سري|INV-PUSH|75/.test(JSON.stringify(pl))); ok('assigning an order pushes to that driver; the lock-screen text carries no customer name, address, phone or amount');
[s] = await call('POST', 'job/assign', { id: PU, driverId: mona }, CASH, penv); assert.equal(sent.length, 1); ok('assigning the same order to the same driver again does not push twice');
[s] = await call('POST', 'job/update', { id: PU, total: 90 }, CASH, penv); pl = await open(sent[1].init.body); assert.equal(pl.kind, 'dlv-invoice');
[s] = await call('POST', 'job/cancel', { id: PU }, CASH, penv); pl = await open(sent[2].init.body); assert.equal(pl.kind, 'dlv-cancelled'); ok('invoice modified and order cancelled each push to the assigned driver');
[s] = await call('POST', 'settle', { driverId: mona, amount: 1, key: 'push-s' }, CASH, penv); assert.equal(s, 200); assert.equal(sent.length, 4); pl = await open(sent[3].init.body); assert.equal(pl.kind, 'dlv-settle'); assert.equal(pl.url, '/delivery/#wallet'); ok('a cash settlement pushes to the driver (wallet deep link)');
[s] = await call('POST', 'push/unsubscribe', { endpoint: sub.endpoint }, M, penv); assert.equal(s, 200);
[s, j] = await inv('INV-PUSH2', 10); await call('POST', 'job/ready', { id: j.job.id }, CASH); await call('POST', 'job/assign', { id: j.job.id, driverId: mona }, CASH, penv); assert.equal(sent.length, 4); ok('after unsubscribe nothing is sent');
penv.NOVA_PUSH_FETCH = async () => ({ status: 410 }); [s] = await call('POST', 'push/subscribe', { subscription: sub }, M, penv);
[s, j] = await inv('INV-PUSH3', 10); await call('POST', 'job/ready', { id: j.job.id }, CASH); await call('POST', 'job/assign', { id: j.job.id, driverId: mona }, CASH, penv);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM dlv_push').get().n, 0); ok('a subscription the push service reports as gone (410) is removed');
console.log('PASS backend dlv: ' + n + ' checks');
