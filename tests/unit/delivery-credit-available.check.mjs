// R166 4: the delivery details show a customer's credit limit, balance and AVAILABLE (= limit − balance; no limit counts as zero),
// resolved from the invoice customer, the server order's customer id, or one unique customer by mobile / name.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { createCreditLedger } = require('../../credit-ledger.js');
const src = readFileSync(new URL('../../app/607-competitor.js', import.meta.url), 'utf8');
const mem = () => { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; };
const r2 = (n) => Math.round(n * 100) / 100;
// the same formula the details use (custCredit)
const avail = (L, cid) => { const lim = L.limitOf(cid), bal = Number(L.balance(cid)); return { lim, bal, avail: r2((lim == null ? 0 : lim) - bal) }; };

test('positive limit: available = limit − credit balance, and it moves with a new credit', () => {
  const L = createCreditLedger(mem(), 'k'); L.setLimit('c1', 500); L.charge({ id: 's1', customerId: 'c1', amount: 120 });
  assert.deepEqual(avail(L, 'c1'), { lim: 500, bal: 120, avail: 380 });
  L.charge({ id: 's2', customerId: 'c1', amount: 30.5 });
  assert.deepEqual(avail(L, 'c1'), { lim: 500, bal: 150.5, avail: 349.5 });
});
test('no limit counts as zero: available is negative / zero, never «unlimited»', () => {
  const L = createCreditLedger(mem(), 'k'); L.charge({ id: 's1', customerId: 'c2', amount: 40, override: true });
  assert.deepEqual(avail(L, 'c2'), { lim: null, bal: 40, avail: -40 });
  assert.deepEqual(avail(createCreditLedger(mem(), 'k'), 'c9'), { lim: null, bal: 0, avail: 0 });
});
test('the details code uses that formula, the customer resolver and the red no-limit message', () => {
  assert.ok(src.includes('function custIdOf(sale, j)') && src.includes('function custCredit(sale, j)'));
  assert.ok(src.includes('o.avail = r2((o.lim == null ? 0 : o.lim) - o.bal)'));
  assert.ok(src.includes("T('المتاح', 'Available')") && src.includes("T('حد الائتمان', 'Credit limit')"));
  assert.ok(src.includes('الحد مش متسجّل — الآجل الجديد مقفول لحد ما يتسجّل أو اعتماد استثناء متسجّل'));
  assert.ok(src.includes('customerId: sj.customerId'), 'a server order carries its customer id');
});

// R167 2 + 4: cancelling an order reverses its credit (balance / available come back), the undo of the cancel charges it again ONCE,
// a partial return cuts the credit and the undo puts it back; a zero / no limit with a debt is a stated over-limit state.
test('cancel reverses the credit, its undo re-charges once (idempotent id), numbers return exactly', () => {
  const L = createCreditLedger(mem(), 'k'); L.setLimit('c1', 500); L.charge({ id: 'sale-140', customerId: 'c1', amount: 20, override: true });
  assert.deepEqual(avail(L, 'c1'), { lim: 500, bal: 20, avail: 480 });
  const mv = L.statement('c1').filter((m) => m.type === 'charge' && !m.reversed)[0]; L.reverse(mv.id, 'إلغاء');
  assert.deepEqual(avail(L, 'c1'), { lim: 500, bal: 0, avail: 500 });
  L.charge({ id: 'rc-AJ-1-0', customerId: 'c1', amount: 20, override: true, due: mv.due, at: mv.at }); L.charge({ id: 'rc-AJ-1-0', customerId: 'c1', amount: 20, override: true });
  assert.deepEqual(avail(L, 'c1'), { lim: 500, bal: 20, avail: 480 }, 'same id twice = charged once');
});
test('a return takes its value from the credit: reverse + re-charge the rest; the undo restores 40 exactly', () => {
  const L = createCreditLedger(mem(), 'k'); L.setLimit('c2', 100); L.charge({ id: 'sale-141', customerId: 'c2', amount: 40, override: true });
  const mv = L.statement('c2').filter((m) => m.type === 'charge' && !m.reversed)[0]; L.reverse(mv.id, 'مرتجع'); L.charge({ id: 'rr-1', customerId: 'c2', amount: 25, override: true, due: mv.due, at: mv.at });
  assert.deepEqual(avail(L, 'c2'), { lim: 100, bal: 25, avail: 75 });
  L.reverse('ch-rr-1', 'تراجع'); L.charge({ id: 'ru-1', customerId: 'c2', amount: 40, override: true, due: mv.due, at: mv.at });
  assert.deepEqual(avail(L, 'c2'), { lim: 100, bal: 40, avail: 60 });
});
test('zero / no limit with a debt is over the limit (available < 0) and the details code states it', () => {
  const L = createCreditLedger(mem(), 'k'); L.setLimit('c3', 0); L.openingBalance('c3', 20); L.openingBalance('c4', 9);
  assert.deepEqual(avail(L, 'c3'), { lim: 0, bal: 20, avail: -20 }); assert.deepEqual(avail(L, 'c4'), { lim: null, bal: 9, avail: -9 });
  assert.ok(src.includes('c.avail < -0.004') && src.includes('data-nx-over="1"') && src.includes('فوق الحد بـ'));
});
test('a paid-order fee edit closes in the same moment: the mirrored cash tender is the door amount, not extra money', () => {
  assert.ok(src.includes('j.mirror && paid + credit <= total + 0.005') && src.includes('if (q.dup > 0 && !t.mirror) t.mirror = 1;'));
  assert.ok(src.includes('الأرقام ما قفلتش بعد التعديل'), 'an unbalanced result saves nothing');
});
