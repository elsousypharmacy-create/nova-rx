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
