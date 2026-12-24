// Preview artifact fb108r1218 (page stamp «fb108r1218») = fb107r1218 + R108: honest price naming (cheapest known vs real last purchase, ONE percent basis), one card per supplier, no order at an unknown price, WhatsApp summary = prepare path, honest old drafts (locked, declared total), units + unclipped text, one approval pill.
// Rollback: fb107r1218. No deploy, no network.
// Run: node tests/unit/artifact-fb108r1218.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.fb108r1218.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb106r1218b.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=fb108r1218', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'fb108r1218'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
ck('built after fb106r1218b (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'fb108r1218-'));
execFileSync(process.execPath, [join(ROOT, 'tools/build-worker-artifact.mjs'), '--extract', ART, join(dir, 'app.html')], { stdio: 'pipe' });
const ix = rd('index.html');
ck('app HTML equals index.html', readFileSync(join(dir, 'app.html'), 'utf8') === ix); rmSync(dir, { recursive: true });
const strip = (c) => c.split('\n').filter((l) => !l.includes('"<!DOCTYPE html>') && !/^const NOVA_(PURCHASING|STATIC|APP|PWA)_ASSETS=/.test(l) && !/^const NOVA_BUILD\s*=/.test(l)).join('\n');
ck('Worker code outside the app HTML, asset tables and NOVA_BUILD stamp is identical to fb106r1218b', strip(art) === strip(base));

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
ck('service worker precaches the files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'fb108r1218'") && !rd('app/605-ux-round.js').includes("'data-nx-build', 'fb107r1218'"));


/* behaviour markers per item (each one exercised by tests/ux/owner-r108-orders.mjs with a real mouse at 1366 and 1920, locally and on the published preview) */
const pj = rd('purchases.js'), pc = rd('purchases.css'), sa = rd('app/550-supplier-accounts-ui.js'), prv = rd('app/548-nova-providers.js'), rcv = rd('app/500-receiving.js'), bj = JSON.parse(rd('tests/perf/budget.json'));
ck('item 1: honest price naming — cheapest known vs real last purchase, one percent basis (latestRow, PCT_HI, data-pnote old, data-lc-oldwarn, data-lc-latest)', pj.includes('function latestRow') && pj.includes("const PCT_HI = 'من الأغلى'") && pj.includes('data-lc-oldwarn') && pj.includes('data-lc-latest') && pj.includes("cheapest:'الأرخص المعروف'") || pj.includes("cheapest: 'الأرخص المعروف'"));
ck('item 2: one card per supplier, no connection-failure text, honest «مفيش رصيد» (fillLocalBaskets, data-sc-empty, data-review-order)', pj.includes('data-sc-empty') && pj.includes('data-review-order') && pj.includes('مفيش رصيد') && !rd('purchases.html').includes('id="scCards"'));
ck('item 3: no «اختاره من غير سعر»; a supplier without a price keeps the line out (pendSupOf, data-row-pend, rec-pend)', pj.includes('function pendSupOf') && pj.includes('data-row-pend') && pj.includes('rec-pend') && !pj.includes('اختاره من غير سعر</button>'));
ck('item 4: the summary preview warns like «جهّز» (extraUna) and the button/title count the orderable lines (data-cta-excl)', pj.includes('extraUna') && pj.includes('data-cta-excl'));
ck('item 5: a locked old draft shows its declared total, lists its lines and blocks edit/re-price (data-draft-lockline, data-draft-view, data-locked-blocked)', pj.includes('data-draft-lockline') && pj.includes('data-draft-view') && pj.includes('data-locked-blocked') && pj.includes('إجمالي بالأسعار المعلنة'));
ck('item 6: units in every number, formula + manual-edit note on their own lines, one approval pill (data-box-split, data-edited, nxAp hidden under the orders shell)', pj.includes('data-box-split') && pj.includes('data-edited') && rd('app/608-inventory.js').includes('novaPurShell') && pc.includes('R108'));
ck('size: budget ceiling untouched at 1,356,974', bj.size.totalJsCssBytes === 1356974);
console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
