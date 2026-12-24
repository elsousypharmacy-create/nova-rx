// Preview artifact fb102r1218 = fb101r1218 + OWNER-R102 (orders screen, competitor member 3 of 4, sixth pass: draft line layout + prices-off everywhere, test data hidden by default with an «إظهار الاختبار» switch, hamza/twin stock reasons, invoice-code exact vs prefix, opens on «طلب» with its own skeleton, no half-clipped modals, stale draft send/copy blocked).
// Rollback: fb101r1218. No deploy, no network.
// Run: node tests/unit/artifact-fb102r1218.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.fb102r1218.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb101r1218.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=fb102r1218', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'fb102r1218'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
ck('built after fb101r1218 (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'fb102r1218-'));
execFileSync(process.execPath, [join(ROOT, 'tools/build-worker-artifact.mjs'), '--extract', ART, join(dir, 'app.html')], { stdio: 'pipe' });
const ix = rd('index.html');
ck('app HTML equals index.html', readFileSync(join(dir, 'app.html'), 'utf8') === ix); rmSync(dir, { recursive: true });
const strip = (c) => c.split('\n').filter((l) => !l.includes('"<!DOCTYPE html>') && !/^const NOVA_(PURCHASING|STATIC|APP|PWA)_ASSETS=/.test(l) && !/^const NOVA_BUILD\s*=/.test(l)).join('\n');
ck('Worker code outside the app HTML, asset tables and NOVA_BUILD stamp is identical to fb101r1218', strip(art) === strip(base));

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
ck('/purchase-intel.js route carries the repo file (changed since fb101r1218: new helpers)', P['/purchase-intel.js'] && PB['/purchase-intel.js'] && P['/purchase-intel.js'].body !== PB['/purchase-intel.js'].body && P['/purchase-intel.js'] && P['/purchase-intel.js'].body === rd('purchase-intel.js') && P['/purchase-intel.js'].type.startsWith('application/javascript'));
for (const f of ['purchases.js', 'purchases.css', 'purchases.html', 'purchases-history.js', 'supplier-accounts.js']) ck('route /' + f + ' = repo file', P['/' + f] && P['/' + f].body === rd(f));
ck('every script the Orders page loads is served', [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].every((m) => P[m[1]] || S[m[1]] || A[m[1]]), [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].map((m) => m[1]).filter((u) => !(P[u] || S[u] || A[u])).join(','));
ck('purchases.html loads purchase-intel.js and supplier-accounts.js before purchases.js', (() => { const h = rd('purchases.html'); const i = h.indexOf('/purchase-intel.js'), j = h.indexOf('/supplier-accounts.js'), k = h.indexOf('/purchases.js'); return i > 0 && j > 0 && k > i && k > j; })());
ck('service worker precaches the new files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'fb102r1218'") && !rd('app/605-ux-round.js').includes('fb101r1218'));


/* behaviour markers per item (each one exercised by tests/ux/owner-r102-orders.mjs with a real mouse at 1366 and 1920) */
const pj = rd('purchases.js'), rj = rd('app/500-receiving.js'), hj = rd('purchases-history.js'), pc = rd('purchases.css'), rc = rd('app/480-ux-p30-receiving.css'), ij = rd('purchase-intel.js'), ph = rd('purchases.html'), sk = rd('app/520-ux422-app-skin.css'), nav = rd('app/130-pages-nav.js'), sa = rd('app/550-supplier-accounts-ui.js');
ck('item 1: the draft dialog is rendered by renderDraftDialog with a two-column grid per line (name | quantity, details on their own row) — no horizontal scroll', pj.includes('function renderDraftDialog') && pj.includes('dl-name') && pj.includes('dl-qty') && pj.includes('dl-sub') && pc.includes('.needs-draft-lines') && pc.includes('grid-template-columns:minmax(0,1fr) auto'));
ck('item 2: prices OFF removes price/total/effective from the dialog header + line, the WhatsApp text and the copy text (one draftText/draftHead path, window.__lastCopy)', pj.includes('function draftHead') && pj.includes('{ prices: false }') && pj.includes('window.__lastCopy') && pj.includes('data-draft-pricesoff'));
ck('item 3: test data (suppliers, invoices, drafts, supplier money/accounts) is hidden unless the «إظهار الاختبار» switch is on (localStorage novaShowTestV1), with an excluded-count line on every face', ij.includes("SHOW_KEY = 'novaShowTestV1'") && ij.includes('isTestReceipt') && ij.includes('isTestDraft') && ij.includes('hideTest') && pj.includes('id="purShowTest"') && pj.includes('data-show-test') && hj.includes('data-hist-showtest') && rj.includes('data-rcv-showtest') && sa.includes('data-nsa-showtest'));
ck('item 4: one balance sentence per row — twin spellings are summed with the split (8 = 5 + 3) and an unknown balance says why (stockView)', pj.includes('function stockView') && pj.includes('data-stk-val') && pj.includes('needs-stk-why') && pj.includes('لأي إملاء من الصنف'));
ck('item 5: a full invoice code matches that invoice only; a prefix search is labelled with the result count (data-hist-kind)', hj.includes('function codeMatchKind') && hj.includes('data-hist-kind') && hj.includes('بيبدأ بـ') && pc.includes('.pur-hist-search-input'));
ck('item 6: Orders always opens on «طلب» (the waiting order is a count on «استلام»), and the frame element itself paints the solid skeleton from its first frame', !nav.includes("waiting() ? '#receive'") && sk.includes('#novaPurFrame{position:fixed') && sk.includes('50% 76px/90% 34px'));
ck('item 7: modals end on a clear edge, the receive list is a whole number of rows (__nxFit), the price-difference line says what it means (priceDiff)', rj.includes('window.__nxFit') && rd('app/605-ux-round.js').includes('w.__nxFit') && ij.includes('function priceDiff') && ij.includes('الفاتورة اتحسبت بسعر الاستلام') && pc.includes('.pur-hist-dlg-foot{gap:8px 10px'));
ck('decision 3: a stale draft cannot be sent or copied until «حدّث المسودة» (blockIfStale, disabled buttons, data-draft-reprep)', pj.includes('function blockIfStale') && pj.includes('data-draft-reprep') && pj.includes('data-stale-blocked'));

console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
