// Preview artifact fb104r1218 = fb103r1218 + OWNER-R104 (orders screen, competitor member 3 of 4, eighth pass: compare real prices from saved purchases, fresh open hides tests, real-supplier test invoices excluded, twin split live, whole rows in the order search, WhatsApp to the supplier's own number, superseded draft locked).
// Rollback: fb103r1218. No deploy, no network.
// Run: node tests/unit/artifact-fb104r1218.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.fb104r1218.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb103r1218.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=fb104r1218', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'fb104r1218'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
ck('built after fb103r1218 (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'fb104r1218-'));
execFileSync(process.execPath, [join(ROOT, 'tools/build-worker-artifact.mjs'), '--extract', ART, join(dir, 'app.html')], { stdio: 'pipe' });
const ix = rd('index.html');
ck('app HTML equals index.html', readFileSync(join(dir, 'app.html'), 'utf8') === ix); rmSync(dir, { recursive: true });
const strip = (c) => c.split('\n').filter((l) => !l.includes('"<!DOCTYPE html>') && !/^const NOVA_(PURCHASING|STATIC|APP|PWA)_ASSETS=/.test(l) && !/^const NOVA_BUILD\s*=/.test(l)).join('\n');
ck('Worker code outside the app HTML, asset tables and NOVA_BUILD stamp is identical to fb103r1218', strip(art) === strip(base));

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
ck('/purchase-intel.js route carries the repo file (changed since fb103r1218: testTok/testBar + buysIndex test-receipt exclusion)', P['/purchase-intel.js'] && PB['/purchase-intel.js'] && P['/purchase-intel.js'].body !== PB['/purchase-intel.js'].body && P['/purchase-intel.js'] && P['/purchase-intel.js'].body === rd('purchase-intel.js') && P['/purchase-intel.js'].type.startsWith('application/javascript'));
for (const f of ['purchases.js', 'purchases.css', 'purchases.html', 'purchases-history.js', 'supplier-accounts.js']) ck('route /' + f + ' = repo file', P['/' + f] && P['/' + f].body === rd(f));
ck('every script the Orders page loads is served', [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].every((m) => P[m[1]] || S[m[1]] || A[m[1]]), [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].map((m) => m[1]).filter((u) => !(P[u] || S[u] || A[u])).join(','));
ck('purchases.html loads purchase-intel.js and supplier-accounts.js before purchases.js', (() => { const h = rd('purchases.html'); const i = h.indexOf('/purchase-intel.js'), j = h.indexOf('/supplier-accounts.js'), k = h.indexOf('/purchases.js'); return i > 0 && j > 0 && k > i && k > j; })());
ck('service worker precaches the new files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'fb104r1218'") && !rd('app/605-ux-round.js').includes('fb103r1218'));


/* behaviour markers per item (each one exercised by tests/ux/owner-r104-orders.mjs with a real mouse at 1366 and 1920) */
const pj = rd('purchases.js'), ij = rd('purchase-intel.js'), pc = rd('purchases.css'), ux = rd('app/605-ux-round.js'), ix2 = rd('index.html');
ck('item 1: compare price source = each supplier\'s latest saved REAL purchase, spelling twins and spacing variants included (coreKey, buysAll, famOf)', ij.includes('function coreKey') && ij.includes('b.cf === ck') && pj.includes('function buysAll') && pj.includes('function famOf'));
ck('item 2: every fresh app open starts hidden (boot removal of novaShowTestV1), test lines of a REAL supplier and repeated-digit codes are test (lineTest, isTestCode), supplier money excludes them with a named note (data-sm-testhid)', ix2.includes("localStorage.removeItem('novaShowTestV1')") && ij.includes('function lineTest') && ij.includes('(\\d)\\1{3,}') && pj.includes('data-sm-testhid') && pj.includes('testHid'));
ck('item 3: twin balance split on order table, order search and receive search (buysAll feeds lastBuyOf/localRows)', pj.includes('buysAll(item)') && pj.includes('function stockModel'));
ck('item 4: order search shows whole rows only + «فيه N كمان» cue (fitDropdownRows, data-dd-more, needs-dd-more)', pj.includes('function fitDropdownRows') && pj.includes('data-dd-more') && pc.includes('.needs-dd-more'));
ck('item 5: WhatsApp to the supplier itself — asks for the number once and saves it (data-pv-phone, pvPhone, nova-rx-suppliers-v1), then sends directly', pj.includes('data-pv-phone') && pj.includes('pvPhone') && pj.includes('nova-rx-suppliers-v1') && pj.includes('احفظ الرقم وافتح واتساب') && pj.includes('واتساب للمورد'));
ck('item 6: a superseded older draft is locked with «فيه مسودة أحدث» and a button that opens the newest (supersededBy, SUPERSEDED_MSG, data-draft-superseded, data-draft-opennew)', pj.includes('function supersededBy') && pj.includes('SUPERSEDED_MSG') && pj.includes('data-draft-superseded') && pj.includes('data-draft-opennew') && pj.includes('فيه مسودة أحدث'));

console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
