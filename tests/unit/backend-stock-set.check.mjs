// PHASE1-SS: the device's stock totals reach the server as 'stock_set' ops. One movement per product brings the server
// total (SUM of movements) to the device's number; pending device ops land on the same number in either order.
// Run: node --no-warnings tests/unit/backend-stock-set.check.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { applyMigrations, loadMigrationsFromDir } from '../../backend/src/db/migrate.js';
import { handle } from '../../backend/src/index.js';
import { createTenant } from '../../backend/src/onboarding.js';
import { createUser, login, sha256Hex } from '../../backend/src/auth/auth.js';
import { stockOnHand } from '../../backend/src/sales/service.js';

const db = new DatabaseSync(':memory:');
db.exec('PRAGMA foreign_keys=ON');
await applyMigrations(db, await loadMigrationsFromDir(fileURLToPath(new URL('../../backend/migrations', import.meta.url))));
const mk = (sql, a = []) => ({ bind: (...x) => mk(sql, x), async first() { return db.prepare(sql).get(...a) ?? null; }, async all() { return { results: db.prepare(sql).all(...a) }; }, async run() { const r = db.prepare(sql).run(...a); return { meta: { changes: Number(r.changes) } }; }, get sql() { return sql; }, get a() { return a; } });
const D1 = { prepare: (s) => mk(s), async batch(list) { db.exec('BEGIN'); try { for (const s of list) db.prepare(s.sql).run(...s.a); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } } };
const kvm = new Map();
const KV = { async get(k) { return kvm.has(k) ? kvm.get(k) : null; }, async put(k, v) { kvm.set(k, v); }, async delete(k) { kvm.delete(k); } };
const env = { NOVA_AUTH: '1', NOVA_SYNC: '1', NOVA_SALES_WRITES: '1', DB: D1, KV, NOVA_API_PIN: 'pin-xyz-1', NOVA_TENANT_ID: 'ten-a' };
const A = await createTenant(D1, { tenantId: 'ten-a', name: 'x', branches: ['b'], owner: { username: 'owner-a', password: 'pw-owner-a-12345' } });
await createUser(KV, { username: 'owner-a', password: 'pw-owner-a-12345', role: 'owner' });
const tok = (await login(env, { username: 'owner-a', password: 'pw-owner-a-12345' })).ok.access_token;
const H = { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' };
const sc = { tenantId: 'ten-a', branchId: A.branchIds[0] };
const push = async (ops, e = env, h = H) => (await (await handle(new Request('https://x.test/api/v1/sync/push', { method: 'POST', headers: h, body: JSON.stringify({ ops }) }), e)).json()).results;
const set = (id, products, extra = {}) => ({ key: id, kind: 'ledger', entity: 'stock_set', payload: { id, op: 'stock', reason: 'count', at: '2026-12-11T10:00:00Z', products, ...extra } });
const sale = (id, qty) => ({ key: id, payload: { id, number: id, at: '2026-12-11T10:00:00Z', total: qty * 2, lines: [{ code: 'p1', qty, price: 2 }] } });
const moves = (ref) => db.prepare("SELECT kind, qty_delta, note FROM inventory_movements WHERE ref_type='stock_set' AND ref_id=?").all(ref);

// 1. A receipt of 60 and a sale of 10 leave 50 on the server; the device counted 45.
const rcv = { id: 'rcv:PO-1:aaaaaaaa', op: 'receipt', poId: 'PO-1', ref: 'r', lines: [{ code: 'p1', qty: 60, price: 1, lot: 'L1', expiry: '2030-01-01', unit: 'box', perBox: 1 }] };
assert.equal((await push([{ key: rcv.id, kind: 'ledger', entity: 'stock_receipt', payload: rcv }]))[0].status, 'applied');
assert.equal((await push([sale('S1', 10)]))[0].status, 'applied');
assert.equal(await stockOnHand(env, sc, 'p1'), 50);
let r = await push([set('stk:dev1:a1', [{ code: 'p1', name: 'دواء', qty: 45 }])]);
assert.equal(r[0].status, 'applied', JSON.stringify(r[0]));
assert.equal(await stockOnHand(env, sc, 'p1'), 45);
assert.deepEqual(moves('stk:dev1:a1').map((m) => ({ ...m })), [{ kind: 'count', qty_delta: -5, note: 'count' }]);

// 2. Replay: same answer, no second movement.
r = await push([set('stk:dev1:a1', [{ code: 'p1', name: 'دواء', qty: 45 }])]);
assert.equal(r[0].duplicate, true);
assert.equal(await stockOnHand(env, sc, 'p1'), 45);
assert.equal(moves('stk:dev1:a1').length, 1);

// 3. Already equal: no movement at all (the table refuses a zero delta, so none is written).
r = await push([set('stk:dev1:a2', [{ code: 'p1', qty: 45 }], { reason: 'adjust' })]);
assert.equal(r[0].status, 'applied');
assert.equal(moves('stk:dev1:a2').length, 0);

// 4. Pending sale still on the device: the device sold 5 (now 40) and sends 45 with the sale listed as pending (-5).
//    a) the set lands first, then the sale.
r = await push([set('stk:dev1:a3', [{ code: 'p1', qty: 45 }], { reason: 'adjust', pending: [{ key: 'S2', code: 'p1', delta: -5 }] })]);
assert.equal(r[0].status, 'applied');
assert.equal(await stockOnHand(env, sc, 'p1'), 45);
assert.equal((await push([sale('S2', 5)]))[0].status, 'applied');
assert.equal(await stockOnHand(env, sc, 'p1'), 40, 'set first, then the pending sale: the device number');
//    b) the sale lands first, then the set that still lists it as pending (it was taken before the push).
assert.equal((await push([sale('S3', 4)]))[0].status, 'applied');
assert.equal(await stockOnHand(env, sc, 'p1'), 36);
r = await push([set('stk:dev1:a4', [{ code: 'p1', qty: 40 }], { reason: 'adjust', pending: [{ key: 'S3', code: 'p1', delta: -4 }] })]);
assert.equal(r[0].status, 'applied');
assert.equal(await stockOnHand(env, sc, 'p1'), 36, 'sale first, then the set: still the device number, not 40');

// 5. A product the server never saw (opening stock, manual lot) is created and set.
r = await push([set('stk:dev1:a5', [{ code: 'NEW-1', name: 'صنف جديد', qty: 12 }], { reason: 'manual_lot' })]);
assert.equal(r[0].status, 'applied');
assert.equal(await stockOnHand(env, sc, 'NEW-1'), 12);
assert.equal(db.prepare("SELECT name_ar FROM products WHERE tenant_id='ten-a' AND sku='NEW-1'").get().name_ar, 'صنف جديد');

// 6. Bad bodies are refused and change nothing.
for (const bad of [
  set('stk:bad:1', [{ code: 'p1', qty: -1 }]),
  set('stk:bad:2', [{ code: 'p1', qty: 1.5 }]),
  set('stk:bad:3', []),
  set('stk:bad:4', [{ code: 'p1', qty: 1 }, { code: 'p1', qty: 2 }]),
  set('stk:bad:5', [{ code: 'p1', qty: 1 }], { reason: 'magic' }),
  set('stk:bad:6', [{ code: 'p1', qty: 1 }], { pending: [{ key: 'S9', code: 'other', delta: -1 }] }),
  set('stk:bad:7', [{ code: 'p1', qty: 1 }], { pending: [{ key: 'S9', code: 'p1', delta: 0 }] }),
  set('stk:bad:8', Array.from({ length: 201 }, (_, i) => ({ code: 'x' + i, qty: 1 })))
]) {
  const out = await push([bad]);
  assert.equal(out[0].status, 'rejected', bad.key + ' ' + JSON.stringify(out[0]));
  assert.equal(out[0].code, 'SYNC_STOCK_SET_INVALID', bad.key);
}
assert.equal(await stockOnHand(env, sc, 'p1'), 36);

// 7. A cashier may send the automatic daily copy (reason snapshot) but not a count or an adjustment.
const sess = async (token, extra) => KV.put('sess:' + (await sha256Hex(token)), JSON.stringify({ user: 'c1', role: 'cashier', expires: Math.floor(Date.now() / 1000) + 600, refreshExpires: Math.floor(Date.now() / 1000) + 600, reauthAt: Math.floor(Date.now() / 1000), ...extra }));
const TC = 'c'.repeat(40);
await sess(TC, { tenant: 'ten-a', tenantId: 'ten-a', roles: ['Cashier'], tenantBranchIds: [sc.branchId], assignedBranchIds: [sc.branchId], activeBranchId: sc.branchId });
const HC = { Authorization: 'Bearer ' + TC, 'Content-Type': 'application/json' };
r = await push([set('stk:dev1:c1', [{ code: 'p1', qty: 1 }])], env, HC);
assert.notEqual(r[0].status, 'applied', 'cashier count refused');
assert.equal(await stockOnHand(env, sc, 'p1'), 36);
r = await push([set('stk:dev1:c2', [{ code: 'p1', qty: 30 }], { reason: 'snapshot' })], env, HC);
assert.equal(r[0].status, 'applied', 'cashier daily copy ' + JSON.stringify(r[0]));
assert.equal(await stockOnHand(env, sc, 'p1'), 30);

// 8. With inventory writes off it stays a plain record: no stock effect (same as receipts).
r = await push([set('stk:dev1:off', [{ code: 'p1', qty: 1 }])], { ...env, NOVA_SALES_WRITES: undefined });
assert.equal(r[0].status, 'applied');
assert.equal(await stockOnHand(env, sc, 'p1'), 30);

// 9. The movement ledger stays append-only: every set is a new row, the total is their sum.
const total = db.prepare("SELECT COALESCE(SUM(qty_delta),0) AS q FROM inventory_movements m JOIN products p ON p.id=m.product_id WHERE p.sku='p1'").get().q;
assert.equal(total, 30);

console.log('backend-stock-set: OK');
