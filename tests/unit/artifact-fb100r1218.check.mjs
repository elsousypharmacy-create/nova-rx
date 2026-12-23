// Preview artifact fb100r1218 = fb99r1218 + OWNER-R100 (orders screen, competitor member 3 of 4, fourth pass: bonus changes the effective price live, one price truth with test suppliers excluded and an honest sorted compare, header/list/hint/Escape collisions fixed, receive twin stock, ONE reconciliation line of a partly received order, WhatsApp to the supplier's own number with a prices switch, exact invoice-code search).
// Rollback: fb99r1218. No deploy, no network.
// Run: node tests/unit/artifact-fb100r1218.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.fb100r1218.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb99r1218.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=fb100r1218', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'fb100r1218'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
ck('built after fb99r1218 (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'fb100r1218-'));
execFileSync(process.execPath, [join(ROOT, 'tools/build-worker-artifact.mjs'), '--extract', ART, join(dir, 'app.html')], { stdio: 'pipe' });
const ix = rd('index.html');
ck('app HTML equals index.html', readFileSync(join(dir, 'app.html'), 'utf8') === ix); rmSync(dir, { recursive: true });
const strip = (c) => c.split('\n').filter((l) => !l.includes('"<!DOCTYPE html>') && !/^const NOVA_(PURCHASING|STATIC|APP|PWA)_ASSETS=/.test(l) && !/^const NOVA_BUILD\s*=/.test(l)).join('\n');
ck('Worker code outside the app HTML, asset tables and NOVA_BUILD stamp is identical to fb99r1218', strip(art) === strip(base));

const table = (c, name) => JSON.parse(new RegExp('const ' + name + '=(\\{.*?\\});\\n', 's').exec(c)[1]);
const A = table(art, 'NOVA_APP_ASSETS'), P = table(art, 'NOVA_PURCHASING_ASSETS'), S = table(art, 'NOVA_STATIC_ASSETS');
const PB = table(base, 'NOVA_PURCHASING_ASSETS'), SB = table(base, 'NOVA_STATIC_ASSETS');
const tags = splitTags(ix);
ck('split files are in sync with app/', splitCheck(ROOT).length === 0, splitCheck(ROOT).join('; '));
ck('NOVA_APP_ASSETS has all split files of index.html', Object.keys(A).length === tags.length && tags.every((t) => A['/' + t.file] && A['/' + t.file].body === rd(t.file)));
ck('no route removed or renamed; content types unchanged', Object.keys(PB).every((k) => k in P && P[k].type === PB[k].type) && Object.keys(SB).every((k) => k in S && S[k].type === SB[k].type));
const lite = rd('whatsapp.html');
ck('whatsapp.html is up to date with index.html', lite === buildWaLite(ix));

/* the new routes carry the repo files byte for byte */
ck('/purchase-intel.js route carries the repo file (changed since fb99r1218: new helpers)', P['/purchase-intel.js'] && PB['/purchase-intel.js'] && P['/purchase-intel.js'].body !== PB['/purchase-intel.js'].body && P['/purchase-intel.js'] && P['/purchase-intel.js'].body === rd('purchase-intel.js') && P['/purchase-intel.js'].type.startsWith('application/javascript'));
for (const f of ['purchases.js', 'purchases.css', 'purchases.html', 'purchases-history.js', 'supplier-accounts.js']) ck('route /' + f + ' = repo file', P['/' + f] && P['/' + f].body === rd(f));
ck('every script the Orders page loads is served', [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].every((m) => P[m[1]] || S[m[1]] || A[m[1]]), [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].map((m) => m[1]).filter((u) => !(P[u] || S[u] || A[u])).join(','));
ck('purchases.html loads purchase-intel.js and supplier-accounts.js before purchases.js', (() => { const h = rd('purchases.html'); const i = h.indexOf('/purchase-intel.js'), j = h.indexOf('/supplier-accounts.js'), k = h.indexOf('/purchases.js'); return i > 0 && j > 0 && k > i && k > j; })());
ck('service worker precaches the new files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'fb100r1218'") && !rd('app/605-ux-round.js').includes('fb99r1218'));


/* behaviour markers per item (each one exercised by tests/ux/owner-r100-orders.mjs with a real mouse at 1366 and 1920) */
const pj = rd('purchases.js'), rj = rd('app/500-receiving.js'), hj = rd('purchases-history.js'), pc = rd('purchases.css'), rc = rd('app/480-ux-p30-receiving.css'), ij = rd('purchase-intel.js'), ph = rd('purchases.html');
ck('item 1: the discount / bonus boxes apply AS YOU TYPE (debounced input event) and a value already applied never re-renders; the compare dialog states the effective price', pj.includes('function applyEcon') && pj.includes("addEventListener('input'") && pj.includes('data-lc-eff') && pj.includes('cur.d === dd && cur.b === bb'));
ck('item 2: test suppliers (TEST / تجريبي) never enter last purchase, compare or «موردين تانيين»; the receive screen uses the same rule; the catalogue price keeps its own field', ij.includes('function isTestSupplier') && ij.includes('isTestSupplier(r.supplier)') && rj.includes('test|تجريب') && pj.includes('I.isTestSupplier(n)') && pj.includes('catPrice'));
ck('item 3: the compare is sorted cheapest first (byPrice), the cheapest is marked and chosen, and a visible line says cancelled receipts are excluded (cancelledOnly count)', ij.includes('function byPrice') && pj.includes('I.byPrice(') && pj.includes('data-lc-cx') && ij.includes('cancelledOnly') && pj.includes('مستبعدة من الأسعار'));
ck('item 4: the price-source tag left the narrow column header; the order list is capped so the first row stays on screen; Escape closes both search lists and keeps focus', rj.includes('<small class="rcv-csrc" data-csrc>') && !/class="rcv-lbl">سعر العلبة <small/.test(rj) && rc.includes('.rcv-line .rcv-extra .rcv-csrc') && pj.includes('deficit') && rj.includes("e.key === 'Escape' && !scanSug.hidden") && rj.includes('scan.focus()'));
ck('item 5: the receive search shows the SAME balance as the order search (novaStockNow first), sums the spelling twins, and says why when it is unknown', rj.includes('window.novaStockNow') && rj.includes('الرصيد مش معروف — مفيش جرد ولا حركة مسجّلة للصنف ده') && rj.includes('الرصيد مجموع ('));
ck('item 6: ONE reconciliation (I.reconcile) is drawn in the waiting card, the side list, the review block, the invoice details and the print — with «اتطلب X واستلمت Y»', ij.includes('function reconcile') && rj.includes('function recHtml') && rj.includes('function poRec') && rj.includes('function reviewRec') && rj.includes('function patchCards') && hj.includes('data-hist-rec') && hj.includes('data-print-rec') && hj.includes('للاستلام'));
ck('item 6: (decision a) a credit-note draft states its reason, item, quantity and price and stays a draft', pj.includes('السبب: ') && rj.includes("status: 'draft'"));
ck('item 7: WhatsApp opens on the chosen supplier\'s saved number, says «مفيش رقم واتساب محفوظ للمورد ده» otherwise (never invents a number), keeps a generic share, and a «إظهار الأسعار للمورد» switch (ON by default) strips prices and totals', ph.includes('id="waShowPrices" checked') && ph.includes('id="waGenericDraft"') && pj.includes('function draftTextNoPrices') && pj.includes('function waTargetOf') && pj.includes('مفيش رقم واتساب محفوظ للمورد ده') && /supplierName \? supplierPhone\(supplierName\)/.test(pj));
ck('item 8: a code-like invoice query matches the code or its START only; plain name search is unchanged', hj.includes('function isCodeQuery') && hj.includes('indexOf(q) === 0'));
ck('no price is ever invented: the compare uses saved local purchases only', pj.includes('localCmpHtml') && !/fetch\(/.test(pj.slice(pj.indexOf('function localCmpHtml'), pj.indexOf('function localCmpHtml') + 4500)));
ck('the new CSS adds no budget change', !/budget/.test(pc));

/* the pure helpers (full suite: tests/unit/purchase-intel.check.mjs) */
const out = execFileSync(process.execPath, [join(ROOT, 'tests/unit/purchase-intel.check.mjs')], { encoding: 'utf8' });
ck('purchase-intel unit suite passes (non-vacuous: ' + (out.match(/^PASS /gm) || []).length + ' checks)', /ALL PASS/.test(out) && (out.match(/^PASS /gm) || []).length >= 30, out.split('\n').filter((l) => /^FAIL/.test(l)).join('; '));
console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
