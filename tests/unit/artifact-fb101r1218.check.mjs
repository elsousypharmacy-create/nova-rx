// Preview artifact fb101r1218 = fb100r1218 + OWNER-R101 (orders screen, competitor member 3 of 4, fifth pass: one net economics on card/draft/WhatsApp/print/compare, test suppliers out of every face, twin-spelling stock, docked receive list, code search, WhatsApp without a number, selected supplier not actionable, Orders opens on its own skeleton).
// Rollback: fb100r1218. No deploy, no network.
// Run: node tests/unit/artifact-fb101r1218.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.fb101r1218.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb100r1218.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=fb101r1218', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'fb101r1218'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
ck('built after fb100r1218 (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'fb101r1218-'));
execFileSync(process.execPath, [join(ROOT, 'tools/build-worker-artifact.mjs'), '--extract', ART, join(dir, 'app.html')], { stdio: 'pipe' });
const ix = rd('index.html');
ck('app HTML equals index.html', readFileSync(join(dir, 'app.html'), 'utf8') === ix); rmSync(dir, { recursive: true });
const strip = (c) => c.split('\n').filter((l) => !l.includes('"<!DOCTYPE html>') && !/^const NOVA_(PURCHASING|STATIC|APP|PWA)_ASSETS=/.test(l) && !/^const NOVA_BUILD\s*=/.test(l)).join('\n');
ck('Worker code outside the app HTML, asset tables and NOVA_BUILD stamp is identical to fb100r1218', strip(art) === strip(base));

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
ck('/purchase-intel.js route carries the repo file (changed since fb100r1218: new helpers)', P['/purchase-intel.js'] && PB['/purchase-intel.js'] && P['/purchase-intel.js'].body !== PB['/purchase-intel.js'].body && P['/purchase-intel.js'] && P['/purchase-intel.js'].body === rd('purchase-intel.js') && P['/purchase-intel.js'].type.startsWith('application/javascript'));
for (const f of ['purchases.js', 'purchases.css', 'purchases.html', 'purchases-history.js', 'supplier-accounts.js']) ck('route /' + f + ' = repo file', P['/' + f] && P['/' + f].body === rd(f));
ck('every script the Orders page loads is served', [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].every((m) => P[m[1]] || S[m[1]] || A[m[1]]), [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].map((m) => m[1]).filter((u) => !(P[u] || S[u] || A[u])).join(','));
ck('purchases.html loads purchase-intel.js and supplier-accounts.js before purchases.js', (() => { const h = rd('purchases.html'); const i = h.indexOf('/purchase-intel.js'), j = h.indexOf('/supplier-accounts.js'), k = h.indexOf('/purchases.js'); return i > 0 && j > 0 && k > i && k > j; })());
ck('service worker precaches the new files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'fb101r1218'") && !rd('app/605-ux-round.js').includes('fb100r1218'));


/* behaviour markers per item (each one exercised by tests/ux/owner-r101-orders.mjs with a real mouse at 1366 and 1920) */
const pj = rd('purchases.js'), rj = rd('app/500-receiving.js'), hj = rd('purchases-history.js'), pc = rd('purchases.css'), rc = rd('app/480-ux-p30-receiving.css'), ij = rd('purchase-intel.js'), ph = rd('purchases.html'), ux = rd('app/605-ux-round.js'), sk = rd('app/520-ux422-app-skin.css');
ck('item 1: ONE net-economics sentence (I.econText: boxes incl. bonus, discount, net, effective) is used by the draft dialog, the draft text, the print, the merge and the compare rows; prices OFF keeps quantity + bonus only; a changed order flags the older draft', ij.includes('function econText') && pj.includes('I.econText(l)') && pj.includes('{ prices: false }') && pj.includes('data-draft-stale') && pj.includes('function draftIsStale') && pj.includes('data-lc-econ'));
ck('item 2: a test supplier is any name with test / تجريب / اختبار (intel, receive screen, picks), excluded with an honest «مورد اختبار … مستبعدين» line', /test\|تجريب\|\[اإأآ\]ختبار/.test(ij) && /test\|تجريب\|\[اإأآ\]ختبار/.test(rj) && pj.includes('data-lc-tx') && pj.includes('testOnly: true'));
ck('item 3: both spellings carry the same combined stock («الرصيد مجموع (a + b)») in the order search; an unknown stock shows «غير معروف» with the reason', pj.includes('data-dd-stkwhy') && pj.includes('الرصيد مش معروف') && pj.includes('twAll'));
ck('item 4: the «فيها فرق» chip, the side-rail count and the flagged cards come from ONE set; an unknown code says so; the raw code is written on the card when the label differs', hj.includes('data-hist-diff-row') && hj.includes('مفيش فاتورة كودها') && hj.includes('data-hist-raw'));
ck('item 5: without a saved number the supplier-send button is disabled, the generic share says «مش للمورد», and the number can be saved right there (supplier record)', pj.includes('function saveSupplierPhone') && pj.includes('مفيش رقم') && ph.includes('id="waAddPhone"') && ph.includes('id="waPhoneSave"'));
ck('item 6: the receive search list is docked in the page flow (no fixed box over the table), ONE Enter hint (the row chip is gone)', rc.includes('R101 (Nova): the receive search list is docked') && ux.includes('R101 (Nova): the list is DOCKED') && ux.includes('ONE Enter hint'));
ck('item 7: the chosen supplier is a disabled «المختار» button (no «اطلب منه»); the others keep the action', pj.includes('data-lc-picked') && pj.includes('lc-picked'));
ck('item 8: Orders opens on its own opaque frame + skeleton; the econ boxes refresh after 90 ms', ph.includes('data-pur-skel') && pc.includes('.pur-skel') && sk.includes('#novaPurFrame{position:fixed') && !/clip-path:inset\(48px 0 0 0\);background:transparent/.test(sk) && pj.includes('}, 90);'));
ck('no price is ever invented: the compare uses saved local purchases only', pj.includes('localCmpHtml') && !/fetch\(/.test(pj.slice(pj.indexOf('function localCmpHtml'), pj.indexOf('function localCmpHtml') + 6000)));
ck('the new CSS adds no budget change', !/budget/.test(pc));

/* the pure helpers (full suite: tests/unit/purchase-intel.check.mjs) */
const out = execFileSync(process.execPath, [join(ROOT, 'tests/unit/purchase-intel.check.mjs')], { encoding: 'utf8' });
ck('purchase-intel unit suite passes (non-vacuous: ' + (out.match(/^PASS /gm) || []).length + ' checks)', /ALL PASS/.test(out) && (out.match(/^PASS /gm) || []).length >= 30, out.split('\n').filter((l) => /^FAIL/.test(l)).join('; '));
console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
