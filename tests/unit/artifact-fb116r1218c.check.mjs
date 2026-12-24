// Preview artifact fb116r1218 (page stamp «fb116r1218») = fb115r1218b + R116 (fan-boy 4th of 4, after 8.9 again): counters only in the strip, bottom panels one equal-height row, real zero, readable labels, search meta said once, one primary in the windows. Built with tools/build-preview-refresh.mjs.
// Rollback: fb116r1218b → fb116r1218 → fb115r1218b. (c = same page marker + draft cards keep one stack layout at 1366×768) No deploy, no network.
// Run: node tests/unit/artifact-fb116r1218c.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.fb116r1218c.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb106r1218b.js');
const PREV = join(ROOT, 'worker/live/nova-rx-preview.fb116r1218b.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=fb116r1218c', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'fb116r1218c'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
const pv = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(readFileSync(PREV, 'utf8')); ck('built after fb112r1218 (newest artifact wins in the auto-deploy picker)', !pv || stamp.built_at > JSON.parse(pv[1]).built_at);
ck('built after fb106r1218b (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'fb116r1218-'));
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
ck('service worker precaches the files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'fb116r1218'") && !rd('app/605-ux-round.js').includes("'data-nx-build', 'fb110r1218'"));


/* behaviour markers per item (each one exercised by tests/ux/owner-r116-orders.mjs with a real mouse at 1366 and 1920, locally and on the published preview) */
const pj = rd('purchases.js'), pc = rd('purchases.css'), ph = rd('purchases.html'), bj = JSON.parse(rd('tests/perf/budget.json'));
ck('item 1: panels are one equal-height row (both stretch) with aggregate supplier cards', pc.includes('.needs-below .nb-sup:not(') && pc.includes('flex:3 1 0') && pc.includes('align-items:stretch') && pj.includes('class="nb-bar"') && pj.includes('function draftFacts('));
ck('item 2: the zero is a real value, labels 14px dark', pj.includes('data-econ-d value="${d > 0 ? d : 0}"') && !pj.includes('data-econ-d value="${d > 0 ? d : \'\'}"') && pc.includes('.ef-l:not(#ux0#ux1#ux2#ux3#ux4#ux5#ux6#ux7#ux8#ux9){font:700 14px/18px Cairo'));
ck('item 3: search meta common to all results is said once, no per-row Enter chip', pj.includes('data-dd-common') && !pj.includes('<small class="needs-dd-enter"'));
ck('item 4: draft numbers are bidi-isolated (مسودة #3)', pj.includes("function dno(n)") && pj.includes('u2066'));
ck('item 5: counters mounted in the strip, button label without count', pj.includes('const mountCnt =') && pj.includes("const ctaText = 'جهّز طلبية'"));
ck('item 6: one primary in the windows (outline «اطلب منه», single selected accent)', pc.includes('.lc-pick:not(.lc-picked)') && pc.includes('.qs-card:has(input:checked):not(#ux0'));
ck('item 7: no test code in the test line, shared draft facts, equal option tiles', !pj.includes("esc(bar.text)") && pc.includes('#needsMorePanel .needs-tile:not(#ux0') && pc.includes('.needs-foot'));
ck('size: budget ceiling untouched at 1,356,974', bj.size.totalJsCssBytes === 1356974);
console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
