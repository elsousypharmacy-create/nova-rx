// R97 orders screen helpers (purchase-intel.js): pure logic, no DOM. Run: node tests/unit/purchase-intel.check.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const req = createRequire(import.meta.url);
const I = req('../../purchase-intel.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ingredient search: English and Arabic words reach the same ingredient */
ck('paracetamol and باراسيتامول are the same ingredient', I.ingOfQuery('paracetamol') && I.ingOfQuery('paracetamol') === I.ingOfQuery('باراسيتامول'), I.ingOfQuery('paracetamol') + '|' + I.ingOfQuery('باراسيتامول'));
ck('an ordinary brand word is NOT an ingredient', I.ingOfQuery('بانادول ادفانس') === '', String(I.ingOfQuery('بانادول ادفانس')));
const items = [{ name: 'باراسيتامول 1000مج 20حبة' }, { name: 'ريفانين باراسيتامول 500مج 20حبة' }, { name: 'بنادول 500 مجم', nameEn: 'PARACETAMOL 500MG' }];
const grp = I.groupByStrength(items);
ck('alternatives group by concentration, smaller first', grp.length >= 2 && grp[0].items.some(x => /500/.test(x.name)) && grp[grp.length - 1].items.some(x => /1000/.test(x.name)), JSON.stringify(grp.map(g => g.label)));

/* near-duplicate spelling slips */
ck('one-edit spelling slip detected', I.lev1('ادفاس', 'ادفانس') === true && I.lev1('ادفاس', 'بروفين') === false);
const dm = I.dupMap([{ key: 'a', name: 'بانادول ادفانس 24 حبة' }, { key: 'b', name: 'بانادول ادفاس 24 حبة' }, { key: 'c', name: 'بانادول ادفانس 12 حبة' }], k => k === 'a');
ck('dupMap pairs the typo twin and keeps the 12-tablet pack separate', JSON.stringify(dm).includes('"b"') && !JSON.stringify(dm).includes('"c"'), JSON.stringify(dm));

/* last purchases per supplier, cheapest, gap reasons */
const rec = [
  { id: 'r1', at: '2026-11-01T10:00:00Z', date: '2026-11-01', supplier: 'فارما', invoice: 'A', lines: [{ name: 'كونجستال شراب', key: 'k1', qty: 12, cost: 6.4 }] },
  { id: 'r2', at: '2026-12-01T10:00:00Z', date: '2026-12-01', supplier: 'أوميت', invoice: 'B', lines: [{ name: 'كونجستال شراب', key: 'k1', qty: 6, cost: 5 }] },
  { id: 'r3', at: '2026-12-05T10:00:00Z', date: '2026-12-05', supplier: 'أوميت', invoice: 'C', cancelled: { at: 'x' }, lines: [{ name: 'كونجستال شراب', key: 'k1', qty: 6, cost: 1 }] }
];
const idx = I.buysIndex(rec), buys = I.buysFor(idx, { key: 'k1', name: 'كونجستال شراب' }), per = I.bySupplier(buys), ch = I.cheapest(per);
ck('a cancelled receipt never counts as a purchase', buys.every(b => b.price !== 1), JSON.stringify(buys));
ck('last purchase per supplier, newest first', per.length === 2 && per[0].supplier === 'أوميت' && per[0].price === 5 && per[1].supplier === 'فارما' && per[1].price === 6.4, JSON.stringify(per));
ck('cheapest supplier is marked from real receipts', ch && ch.supplier === 'أوميت' && ch.price === 5, JSON.stringify(ch));
const gap = I.priceGap(7.77, per[0]);
ck('order line 7.77 vs last purchase 5.00 gives the explicit gap (+55.4%)', gap && gap.last === 5 && gap.line === 7.77 && gap.pct === 55.4, JSON.stringify(gap));
ck('equal prices give no gap', I.priceGap(5, per[0]) === null);
ck('no history gives no gap (never an invented number)', I.priceGap(7.77, null) === null);

/* receive price protection: more than 10% either way */
const d1 = I.deviation(5, 7.77), d2 = I.deviation(5, 5.4), d3 = I.deviation(5, 4.2);
ck('+55.4% is over the 10% line', d1 && d1.over === true && d1.pct === 55.4, JSON.stringify(d1));
ck('+8% is not over', d2 && d2.over === false, JSON.stringify(d2));
ck('a 16% DROP is over too (a mistyped price either way)', d3 && d3.over === true && d3.pct === -16, JSON.stringify(d3));
ck('no old price → no comparison', I.deviation(0, 5) === null && I.deviation('', 5) === null);

/* order economics */
const ln = I.lineNet({ price: 39.8, qty: 3, discPct: 10, bonus: 1 });
ck('line: 3 × 39.80 − 10% = 107.46 paid for 4 boxes → 26.865 → 26.87 each', ln.gross === 119.4 && ln.paid === 107.46 && ln.boxes === 4 && ln.eff === 26.87, JSON.stringify(ln));
const on = I.orderNet([{ price: 39.8, qty: 3, discPct: 10, bonus: 1 }, { price: 7.77, qty: 2 }], 5);
ck('order: gross 134.94 → after line discounts 123.0 → net after 5% = 116.85', on.gross === 134.94 && on.afterLine === 123 && on.orderDiscPct === 5 && on.net === 116.85 && on.orderDisc === 6.15, JSON.stringify(on));
ck('a line with no price is counted as unknown, not as zero cost', I.orderNet([{ qty: 2 }, { price: 10, qty: 1 }], 0).unknown === 1);

/* aging */
const NOW = Date.UTC(2026, 11, 23), D = 86400000;
const ag = I.agingBuckets([{ due: NOW - 40 * D, amount: 20 }, { due: NOW + 5 * D, amount: 7 }, { due: NOW - 1 * D, amount: 3 }], NOW);
ck('aging: current vs late', ag.current === 7 && ag.late === 23 && ag.n === 3, JSON.stringify(ag));

/* sharing */
const txt = I.shareText({ supplier: 'الشرق', items: [{ name: 'بانادول ادفانس', qty: 3, price: 39.8, discPct: 10, bonus: 1 }], orderDiscPct: 5 });
ck('share text carries the item, bonus, discount and the net', /بانادول ادفانس × 3/.test(txt) && /1 بونص/.test(txt) && /خصم 10%/.test(txt) && /الصافي/.test(txt), txt);
ck('WhatsApp link: saved phone → number; none → generic share (no invented number)', I.waLink('x', '201012345678').startsWith('https://wa.me/201012345678?text=') && I.waLink('x', '').startsWith('https://wa.me/?text='));

/* supplier accounts: an invoice due-date override + simple aging */
const SA = req('../../supplier-accounts.js');
const mem = {}; const store = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
let clock = Date.UTC(2026, 11, 23); const acct = SA.createSupplierAccounts(store, 'k', { now: () => clock });
acct.setSupplier('s1', { name: 'فارما', termDays: 30 });
acct.addInvoice({ id: 'i1', supplierId: 's1', amount: 28.8, at: clock - 5 * D, due: clock - 40 * D });
acct.addInvoice({ id: 'i2', supplierId: 's1', amount: 10, at: clock });
const a2 = acct.aging('s1');
ck('an explicit due date wins: the old-due invoice is late, the default one is current', a2.current === 10 && a2.d31_60 === 28.8 && acct.balance('s1') === 38.8, JSON.stringify(a2));
acct.pay({ id: 'p1', supplierId: 's1', amount: 10, ref: 'PAY-97' });
ck('a payment lowers the balance (oldest due first)', acct.balance('s1') === 28.8 && acct.aging('s1').d31_60 === 18.8 && acct.aging('s1').current === 10, JSON.stringify(acct.aging('s1')) + acct.balance('s1'));

/* R98: display-only name cleaning + spelling-tolerant duplicate merge */
ck('cleanName drops a bracketed machine code', I.cleanName('كونجيستال 10 حبة (JHCGHTYHRH)') === 'كونجيستال 10 حبة', I.cleanName('كونجيستال 10 حبة (JHCGHTYHRH)'));
ck('cleanName drops a stray trailing dot', I.cleanName('ديكونجيستيل 12 تحميلة.') === 'ديكونجيستيل 12 تحميلة', I.cleanName('ديكونجيستيل 12 تحميلة.'));
ck('cleanName keeps a normal bracket that is a real word (not a code)', I.cleanName('بانادول (ادفانس)') === 'بانادول (ادفانس)', I.cleanName('بانادول (ادفانس)'));
ck('cleanName of nothing is empty, never "undefined"', I.cleanName('') === '' && I.cleanName(null) === '' && I.cleanName(undefined) === '');
const c1 = I.coreOf('كونجيستال20حبة'), c2 = I.coreOf('كونجيستال 20 حبة');
ck('coreOf: «كونجيستال20حبة» ≡ «كونجيستال 20 حبة» (spacing never splits an item)', JSON.stringify(c1) === JSON.stringify(c2), JSON.stringify([c1, c2]));
const dmap = I.dupMap([
  { key: 'a', code: 'a', name: 'بانادول ادفاس 24حبة', stock: 0 }, { key: 'b', code: 'b', name: 'بانادول ادفانس 24 حبة', stock: 3 },
  { key: 'c', code: 'c', name: 'كونجيستال20حبة', stock: 0 }, { key: 'd', code: 'd', name: 'كونجيستال 20حبة', stock: 0 },
  { key: 'e', code: 'e', name: 'بانادول ادفانس 12حبة', stock: 0 } ], function () { return false; });
ck('dupMap folds the «ادفاس» slip into the spelling that has stock («ادفانس»)', dmap.a === 'b', JSON.stringify(dmap));
ck('dupMap folds «كونجيستال20حبة» and «كونجيستال 20حبة» into ONE (primary stays, the other points to it)', (dmap.c === 'd') !== (dmap.d === 'c'), JSON.stringify(dmap));
ck('dupMap never merges different pack sizes (12 ≠ 24)', dmap.e === undefined && dmap.b === undefined, JSON.stringify(dmap));
const dmap2 = I.dupMap([{ key: 'x', code: 'x', name: 'بانادول اكسترا 24حبة', stock: 5 }, { key: 'y', code: 'y', name: 'بانادول ادفانس 24حبة', stock: 5 }], function () { return false; });
ck('dupMap leaves two different products alone (اكسترا vs ادفانس)', Object.keys(dmap2).length === 0, JSON.stringify(dmap2));

/* R99: one spelling per family (display only), Latin skeleton, test-record names, payable math */
I.setCanon(['بانادول ادفانس 24حبة', 'بانادول ادفانس 12حبة', 'كارنيفيتا ادفانس فور', 'سيرفيتولكا ادفانس', 'ميلجا ادفانس 30', 'بانادول ادفاس 48حبة (JHCGHTYHRH)', 'جافيسكون ادفانس']);
ck('displayName: «ادفاس» (rare slip) shows as «ادفانس» and the machine code is gone', I.displayName('بانادول ادفاس 48حبة (JHCGHTYHRH)') === 'بانادول ادفانس 48حبة', I.displayName('بانادول ادفاس 48حبة (JHCGHTYHRH)'));
ck('displayName never rewrites a frequent spelling and keeps unrelated names', I.displayName('بانادول ادفانس 24حبة') === 'بانادول ادفانس 24حبة' && I.displayName('سيتامول 500 مجم') === 'سيتامول 500 مجم', I.displayName('سيتامول 500 مجم'));
ck('displayName of nothing is empty', I.displayName('') === '' && I.displayName(null) === '');
ck('lskel: «Vitamont» ≡ «VITAMOUNT»', I.lskel('Vitamont') === I.lskel('VITAMOUNT') && I.lskel('Vitamont').length >= 4, I.lskel('Vitamont') + '/' + I.lskel('VITAMOUNT'));
ck('lskel keeps different words apart (Panadol ≠ Congestal)', I.lskel('Panadol') !== I.lskel('Congestal'));
ck('invLabel: a test invoice named «…-CANCEL-…» is shown as «…-TEST-…»; real numbers are untouched', I.invLabel('R90-CANCEL-1') === 'R90-TEST-1' && I.invLabel('INV-77') === 'INV-77' && I.invLabel(null) === '', I.invLabel('R90-CANCEL-1'));
const py = I.payable([{ name: 'x', qty: 3, cost: 7, defect: { kind: 'damaged', qty: 1 } }, { name: 'y', qty: 2, paidQty: 2, cost: 5 }]);
ck('payable: billed 3×7 + 2×5 = 31.00, damaged 7.00, after credit 24.00, 5 boxes of which 4 sellable', py.billed === 31 && py.defect === 7 && py.afterCredit === 24 && py.boxes === 5 && py.sellable === 4, JSON.stringify(py));
ck('shareText uses the clean display name (no code, no dot)', !/JHCGH|\.\s*×/.test(I.shareText({ items: [{ name: 'كونجيستال 10 حبة (JHCGHTYHRH)', qty: 1, price: 5 }, { name: 'ديكونجيستيل 12 تحميلة.', qty: 1, price: 18 }] })), I.shareText({ items: [{ name: 'كونجيستال 10 حبة (JHCGHTYHRH)', qty: 1, price: 5 }] }));
const bi = I.buysIndex([{ id: 'r1', at: '2026-12-01', supplier: 'S', invoice: 'A', lines: [{ name: 'كونجيستال 10 حبة (JHCGHTYHRH)', key: 'k1', qty: 1, cost: 5, invoiceCost: 5 }] }]);
ck('buysFor finds a purchase whose stored name carried a machine code (by the clean name)', I.buysFor(bi, { key: 'zz', name: 'كونجيستال 10 حبة' }).length === 1, JSON.stringify(I.buysFor(bi, { key: 'zz', name: 'كونجيستال 10 حبة' })));

/* R100: test suppliers never feed a price; sorted compare; one reconciliation of a partly received order */
ck('isTestSupplier: «مورد R99-TEST» and «مورد تجريبي» are test suppliers; real names are not', I.isTestSupplier('مورد R99-TEST') && I.isTestSupplier('مورد تجريبي') && I.isTestSupplier('test co') && !I.isTestSupplier('أوميت') && !I.isTestSupplier('مورد النور') && !I.isTestSupplier(null));
const rb = [
  { id: 'a', at: '2026-12-20', supplier: 'أوميت', invoice: 'A1', lines: [{ name: 'كونجيستال 10 حبة', key: 'k1', qty: 2, cost: 5, invoiceCost: 5 }] },
  { id: 'b', at: '2026-12-23', supplier: 'مورد R99-TEST', invoice: 'T1', lines: [{ name: 'كونجيستال 10 حبة', key: 'k1', qty: 3, cost: 7, invoiceCost: 7 }] },
  { id: 'c', at: '2026-12-03', supplier: 'مورد النور', invoice: 'N1', lines: [{ name: 'كونجيستال 10 حبة', key: 'k1', qty: 6, cost: 6, invoiceCost: 6 }] },
  { id: 'd', at: '2026-12-22', supplier: 'مورد الشرق', invoice: 'X1', cancelled: { at: '2026-12-22' }, lines: [{ name: 'كونجيستال 10 حبة', key: 'k1', qty: 6, cost: 4, invoiceCost: 4 }] }
];
const bx = I.buysIndex(rb), bf = I.buysFor(bx, { key: 'k1', name: 'كونجيستال 10 حبة' });
ck('buysIndex drops the test supplier (7.00) and the cancelled invoice (4.00): newest real purchase = أوميت 5.00', bf.length === 2 && bf[0].supplier === 'أوميت' && bf[0].price === 5 && !bf.some(b => /TEST/.test(b.supplier) || b.price === 4), JSON.stringify(bf.map(b => [b.supplier, b.price])));
const sorted = I.byPrice(I.bySupplier(bf));
ck('byPrice lists the cheapest supplier first (5 then 6)', sorted.length === 2 && sorted[0].price === 5 && sorted[1].price === 6 && sorted[0].supplier === 'أوميت', JSON.stringify(sorted.map(b => [b.supplier, b.price])));
const cxo = I.buysFor(I.buysIndex(rb, { cancelledOnly: true }), { key: 'k1', name: 'كونجيستال 10 حبة' });
ck('buysIndex {cancelledOnly} returns only the cancelled invoice (so the screen can say how many were left out)', cxo.length === 1 && cxo[0].price === 4 && cxo[0].supplier === 'مورد الشرق', JSON.stringify(cxo));
const rc = I.reconcile({ ordered: 4, sound: 2, damaged: 1, price: 7, ordPrice: 7.77 });
ck('reconcile: ordered 4, arrived 3 (2 sound + 1 damaged), remaining 2 (1 not arrived + 1 damaged), owed 21.00, credit −7.00, after 14.00', rc.ordered === 4 && rc.arrived === 3 && rc.missing === 1 && rc.remaining === 2 && rc.owed === 21 && rc.credit === 7 && rc.after === 14, JSON.stringify(rc));
ck('reconcile text is the one line used everywhere', rc.line === 'اتطلب 4 · وصل 3 (2 سليمة + 1 تالف) · الباقي للاستلام 2 (1 ما وصلش + 1 تالف يتعوّض أو يتخصم)' && rc.money === 'المستحق 21.00 ج.م · إشعار دائن (مسودة) −7.00 · بعد الاعتماد 14.00 ج.م', rc.text);
ck('reconcile price difference line: «اتطلب 7.77 واستلمت 7.00 — الفاتورة اتحسبت بسعر الاستلام (…)»; no line when the prices agree', rc.priceDiff === 'اتطلب 7.77 واستلمت 7.00 — الفاتورة اتحسبت بسعر الاستلام (أرخص من المطلوب بـ 0.77 ج.م للعلبة)' && I.reconcile({ ordered: 4, sound: 4, price: 7.77, ordPrice: 7.77 }).priceDiff === '');
ck('reconcile with nothing damaged and everything arrived: remaining 0, no credit line', (() => { const r = I.reconcile({ ordered: 4, sound: 4, damaged: 0, price: 5 }); return r.remaining === 0 && r.credit === 0 && !/إشعار/.test(r.money) && !/\(/.test(r.line.split('الباقي للاستلام')[1] || ''); })());
ck('reconcile honours explicit owed / credit amounts (invoice totals) over price × boxes', I.reconcile({ ordered: 4, sound: 2, damaged: 1, owed: 22.5, credit: 7.5 }).after === 15);

/* R101: wider test-supplier rule, test-only index, one net-economics sentence for every face */
ck('isTestSupplier: «مورد اختبار R90», «مورد تجريب الفرع», «TEST Pharma», «أختبار» are test suppliers; real names are not', I.isTestSupplier('مورد اختبار R90') && I.isTestSupplier('مورد اختبار R92 صفر') && I.isTestSupplier('مورد تجريب الفرع') && I.isTestSupplier('TEST Pharma') && !I.isTestSupplier('أوميت') && !I.isTestSupplier('مورد النور') && !I.isTestSupplier('فارما أوفرسيز'));
const tr = [
  { id: 'a', at: '2026-12-20', supplier: 'أوميت', invoice: 'A1', lines: [{ name: 'كونجيستال 10 حبة', key: 'k1', qty: 2, cost: 5, invoiceCost: 5 }] },
  { id: 'b', at: '2026-12-23', supplier: 'مورد اختبار R90', invoice: 'T1', lines: [{ name: 'كونجيستال 10 حبة', key: 'k1', qty: 3, cost: 1.5, invoiceCost: 1.5 }] },
  { id: 'c', at: '2026-12-22', supplier: 'مورد اختبار R92 صفر', invoice: 'T2', lines: [{ name: 'كونجيستال 10 حبة', key: 'k1', qty: 3, cost: 0.5, invoiceCost: 0.5 }] }
];
const tb = I.buysFor(I.buysIndex(tr), { key: 'k1', name: 'كونجيستال 10 حبة' }), tt = I.buysFor(I.buysIndex(tr, { testOnly: true }), { key: 'k1', name: 'كونجيستال 10 حبة' });
ck('buysIndex excludes «اختبار» suppliers (only أوميت 5.00 stays); {testOnly} lists exactly the two excluded suppliers', tb.length === 1 && tb[0].supplier === 'أوميت' && tb[0].price === 5 && tt.length === 2 && tt.every(x => /اختبار/.test(x.supplier)), JSON.stringify([tb, tt]));
ck('econText: 4 boxes + 1 bonus, 10% discount → «5 علبة (4 + 1 بونص) · خصم 10% · صافي 25.20 ج.م · فعلي 5.04 ج.م للعلبة»', I.econText({ price: 7, qty: 4, discPct: 10, bonus: 1 }) === '5 علبة (4 + 1 بونص) · خصم 10% · صافي 25.20 ج.م · فعلي 5.04 ج.م للعلبة', I.econText({ price: 7, qty: 4, discPct: 10, bonus: 1 }));
ck('econText {prices:false}: quantity and bonus only — no price, discount, net or effective figure', I.econText({ price: 7, qty: 4, discPct: 10, bonus: 1 }, { prices: false }) === '5 علبة (4 + 1 بونص)', I.econText({ price: 7, qty: 4, discPct: 10, bonus: 1 }, { prices: false }));
ck('econText for a plain line: boxes and the plain total only (3 × 7 = 21.00) — no invented discount or bonus', I.econText({ price: 7, qty: 3 }) === '3 علبة · صافي 21.00 ج.م', I.econText({ price: 7, qty: 3 }));

/* R102: test records (receipts, drafts) are recognised; hidden by default, shown only with the switch */
ck('isTestReceipt: «R90-CANCEL-1» / test supplier / test cancel reason are test records; a real invoice is not', I.isTestReceipt({ invoice: 'R90-CANCEL-1', supplier: 'أوميت' }) && I.isTestReceipt({ invoice: '8891', supplier: 'مورد اختبار R90' }) && I.isTestReceipt({ invoice: '9', supplier: 'أوميت', cancelled: { reason: 'اختبار R100' } }) && !I.isTestReceipt({ invoice: '8891', supplier: 'مورد النور' }) && !I.isTestReceipt(null));
ck('isTestDraft: «جهّزها R99-TEST» is a test draft; a real draft is not', I.isTestDraft({ by: 'R99-TEST', supplier: 'مورد R99-TEST' }) && !I.isTestDraft({ by: 'هاني', supplier: 'أوميت', items: [] }));
{ const mem = {}; globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
  const L = [{ invoice: 'R90-TEST-1' }, { invoice: '8891' }];
  const off = I.hideTest(L, I.isTestReceipt); I.setShowTest(true); const on = I.hideTest(L, I.isTestReceipt); I.setShowTest(false);
  ck('hideTest: switch OFF hides the test record and counts it (1 hidden, 1 shown); switch ON shows both', off.shown.length === 1 && off.hidden === 1 && on.shown.length === 2 && on.hidden === 0 && I.showTest() === false); delete globalThis.localStorage; }
ck('priceDiff: says what the line means (ordered 7.77, received 7.00 → cheaper by 0.77 per box)', I.priceDiff(7.77, 7) === 'اتطلب 7.77 واستلمت 7.00 — الفاتورة اتحسبت بسعر الاستلام (أرخص من المطلوب بـ 0.77 ج.م للعلبة)' && /أغلى من المطلوب بـ 1\.00/.test(I.priceDiff(6, 7)));
/* R103 (Nova): the banner names the REAL excluded codes; a real supplier's test invoice never becomes a price source */
{ const mem = {}; globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
  const L = [{ invoice: 'R99-TEST-3', supplier: 'R99-TEST' }, { invoice: 'R90-TEST-1', supplier: 'أوميت' }, { invoice: 'INV-A1', supplier: 'أوميت' }, { invoice: 'R99-TEST-2', supplier: 'R99-TEST' }];
  const off = I.testBar(L, 'receipt', I.isTestReceipt);
  ck('testBar (switch OFF): 3 hidden, the real codes are named (R99-TEST-3 / R90-TEST-1 / R99-TEST-2), not a guessed one', off.hidden === 3 && off.total === 3 && off.on === false && ['R99-TEST-3', 'R90-TEST-1', 'R99-TEST-2'].every((c) => off.codes.includes(c)) && !off.codes.includes('R90'), JSON.stringify(off));
  I.setShowTest(true); const on = I.testBar(L, 'receipt', I.isTestReceipt); I.setShowTest(false);
  ck('testBar (switch ON): nothing hidden, 3 shown, the same codes (the line stays on screen)', on.hidden === 0 && on.shown === 3 && on.on === true && on.codes.length === 3, JSON.stringify(on));
  const many = Array.from({ length: 6 }, (_, i) => ({ invoice: 'R9' + i + '-TEST-1', supplier: 'x' }));
  ck('testBar text: first four codes then «+N»', I.testBar(many, 'receipt', I.isTestReceipt).text.endsWith(' +2') && I.testBar(many, 'receipt', I.isTestReceipt).text.split('، ').length === 4);
  ck('testTok(draft): the draft\'s own offending preparer/supplier, never another code', I.testTok({ by: 'R99-TEST', id: 'abc', suppliers: ['أوميت'] }, 'draft') === 'R99-TEST' && I.testTok({ by: 'منى', id: 'x', suppliers: ['R94-TEST'] }, 'draft') === 'R94-TEST');
  const R = [{ id: 'a', supplier: 'أوميت', invoice: 'INV-A1', at: '2026-12-04T10:00:00Z', lines: [{ key: 'k1', name: 'كونجيستال', cost: 5, invoiceCost: 5 }] }, { id: 'b', supplier: 'أوميت', invoice: 'R90-TEST-1', at: '2026-12-23T10:00:00Z', lines: [{ key: 'k1', name: 'كونجيستال', cost: 4.5, invoiceCost: 4.5 }] }];
  const bi = I.buysIndex(R); I.setShowTest(true); const bi2 = I.buysIndex(R); I.setShowTest(false);
  ck('buysIndex: the NEWER «R90-TEST-1» invoice of a REAL supplier is not a price source (5.00 stays), switch off or on', bi.length === 1 && bi[0].price === 5 && bi2.length === 1 && bi2[0].price === 5, JSON.stringify([bi, bi2]));
  ck('buysIndex({testOnly}) still lists the test invoice (to count what was left out)', I.buysIndex(R, { testOnly: true }).length === 1);
}
console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
