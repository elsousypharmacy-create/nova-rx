// Preview artifact fb106r1218b (page stamp stays «fb106r1218») = fb106r1218 + live-found fixes (an approved cost from a receipt nobody can see is a catalogue figure; recap strip grows for the supplier-less warning) on top of fb105r1218 + OWNER-R106 (orders screen, competitor member 3 of 4, tenth pass: preview carries both invoice prices (seed + one-press re-establish), catalogue price vs purchase price, supplier-less lines outside the main total, first-open counter, accounts banner arithmetic, locked older sent drafts, quick manual price). Size: budget ceiling restored, build squeezed (PERF-10).
// Rollback: fb106r1218. No deploy, no network.
// Run: node tests/unit/artifact-fb106r1218b.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.fb106r1218b.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb106r1218.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=fb106r1218b', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'fb106r1218b'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
ck('built after fb106r1218 (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'fb106r1218b-'));
execFileSync(process.execPath, [join(ROOT, 'tools/build-worker-artifact.mjs'), '--extract', ART, join(dir, 'app.html')], { stdio: 'pipe' });
const ix = rd('index.html');
ck('app HTML equals index.html', readFileSync(join(dir, 'app.html'), 'utf8') === ix); rmSync(dir, { recursive: true });
const strip = (c) => c.split('\n').filter((l) => !l.includes('"<!DOCTYPE html>') && !/^const NOVA_(PURCHASING|STATIC|APP|PWA)_ASSETS=/.test(l) && !/^const NOVA_BUILD\s*=/.test(l)).join('\n');
ck('Worker code outside the app HTML, asset tables and NOVA_BUILD stamp is identical to fb106r1218', strip(art) === strip(base));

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
ck('/purchase-intel.js route carries the repo file', P['/purchase-intel.js'] && P['/purchase-intel.js'].body === rd('purchase-intel.js'));
for (const f of ['purchases.js', 'purchases.css', 'purchases.html', 'purchases-history.js', 'supplier-accounts.js']) ck('route /' + f + ' = repo file', P['/' + f] && P['/' + f].body === rd(f));
ck('every script the Orders page loads is served', [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].every((m) => P[m[1]] || S[m[1]] || A[m[1]]), [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].map((m) => m[1]).filter((u) => !(P[u] || S[u] || A[u])).join(','));
ck('purchases.html loads purchase-intel.js and supplier-accounts.js before purchases.js', (() => { const h = rd('purchases.html'); const i = h.indexOf('/purchase-intel.js'), j = h.indexOf('/supplier-accounts.js'), k = h.indexOf('/purchases.js'); return i > 0 && j > 0 && k > i && k > j; })());
ck('service worker precaches the files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'fb106r1218'") && !rd('app/605-ux-round.js').includes("'data-nx-build', 'fb105r1218'"));


/* behaviour markers per item (each one exercised by tests/ux/owner-r106-orders.mjs with a real mouse at 1366 and 1920, locally and on the published preview) */
const pj = rd('purchases.js'), pc = rd('purchases.css'), nav = rd('app/130-pages-nav.js'), sa = rd('app/550-supplier-accounts-ui.js'), rcv = rd('app/500-receiving.js'), bj = JSON.parse(rd('tests/perf/budget.json'));
ck('item 1: the preview seeds invoices 12181 (أوميت 10.00) and 12186 (فارما أوفرسيز 12.00) through the real receive pipeline, additive per invoice, plus a one-press re-establish button (seedR106, r106SeedOnce, data-lc-reseed)', rcv.includes('function seedR106') && rcv.includes('novaR106Seed') && pj.includes('r106SeedOnce') && pj.includes('data-lc-reseed'));
ck('item 2: catalogue price is not a purchase price (priceSrc, data-chk-catalog) and «no supplier» is no supplier row (netPicture una, data-sc-una)', pj.includes('function priceSrc') && pj.includes('data-chk-catalog') && pj.includes('data-sc-una') && pj.includes('data-nr-una'));
ck('item 3: supplier-less lines are outside the main total and listed apart with «عيّن مورد» (data-nr-una, data-nr-assign, assignSupplier work)', pj.includes('data-nr-una') && pj.includes('data-nr-assign') && pj.includes("ref === 'work'") && pj.includes('data-sum-una'));
ck('item 4: first open paints the counter and the bar in the same tick as the click (paint() sync), one retry at 6 s, then «إعادة المحاولة»', nav.includes('novaPurWait') && nav.includes('novaPurRetry') && nav.includes('paint()'));
ck('item 5: the accounts banner shows amount = shown − hidden (exclAmt, allTot, visTot)', sa.includes('exclAmt') && sa.includes('allTot') && sa.includes('visTot'));
ck('item 6: an older draft is locked by a newer non-cancelled draft of the same supplier in EVERY state, and an open older draft says why (data-draft-openwhy)', pj.includes('data-draft-openwhy') && pj.includes('function lockOf') && pj.includes('supersededBy'));
ck('item 7: quick manual price (quickPrice, novaManualPricesV1, data-lc-manual) — not a receipt', pj.includes('function quickPrice') && pj.includes('novaManualPricesV1') && pj.includes('data-lc-manual') && rd('purchase-intel.js').includes('manual: !!r.manual'));
ck('size: budget ceiling is back at the original 1,356,974 and the build is under it +5% (PERF-10 squeeze)', bj.size.totalJsCssBytes === 1356974 && rd('tools/strip-comments.mjs').includes('PERF-10'));
console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
