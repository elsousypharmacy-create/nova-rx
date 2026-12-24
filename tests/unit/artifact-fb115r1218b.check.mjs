// Preview artifact fb115r1218b (page stamp «fb115r1218») = fb114r1218 + R115 (fan-boy 4th of 4, after 8.9): one panel row under rail+table, tools menu in the rail, one blue primary, calm delete, 2-line search results, one drafts door. Built with tools/build-preview-refresh.mjs.
// Rollback: fb115r1218 → fb114r1218. No deploy, no network.
// Run: node tests/unit/artifact-fb115r1218.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.fb115r1218b.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb106r1218b.js');
const PREV = join(ROOT, 'worker/live/nova-rx-preview.fb115r1218.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=fb115r1218b', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'fb115r1218b'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
const pv = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(readFileSync(PREV, 'utf8')); ck('built after fb112r1218 (newest artifact wins in the auto-deploy picker)', !pv || stamp.built_at > JSON.parse(pv[1]).built_at);
ck('built after fb106r1218b (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'fb115r1218-'));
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
ck('service worker precaches the files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'fb115r1218'") && !rd('app/605-ux-round.js').includes("'data-nx-build', 'fb110r1218'"));


/* behaviour markers per item (each one exercised by tests/ux/owner-r115-orders.mjs with a real mouse at 1366 and 1920, locally and on the published preview) */
const pj = rd('purchases.js'), pc = rd('purchases.css'), ph = rd('purchases.html'), bj = JSON.parse(rd('tests/perf/budget.json'));
ck('item 1: panel row (drafts + by supplier) is a child of the page body, under the rail and the table', ph.includes('</section>\n      <div class="needs-below" id="needsBelow" hidden></div>') && pc.includes('.needs-body:not(#ux0#ux1#ux2#ux3#ux4#ux5#ux6#ux7#ux8#ux9){flex-wrap:wrap') && pj.includes('data-pnl-all'));
ck('item 2: rows keep the fixed 84px template', pc.includes('height:84px;max-height:84px'));
ck('item 3: search reason said once in the footer, meta 14px', pj.includes('class=\"needs-dd-why\"') && pc.includes('.needs-dd-meta:not(#ux0#ux1#ux2#ux3#ux4#ux5#ux6#ux7#ux8#ux9){font-size:14px!important'));
ck('item 4: «خصم الطلبية» + field + «%» unit, date as one unit', pj.includes('class=\"od-u\"') && pj.includes('needs-psrc-d'));
ck('item 5: one blue primary, calm delete, typeable empty fields', pc.includes('#prepareOrderBtn:not(#nx0#nx1#nx2#nx3#nx4):not(:disabled){background:#0b5f86!important') && pc.includes('.needs-trash:not(#ux0#ux1#ux2#ux3#ux4#ux5#ux6#ux7#ux8#ux9){background:transparent!important') && pc.includes('border-width:2px!important'));
ck('item 6: one drafts door, supplier panel lists item names (no counters)', pc.includes('#tileDraftsBtn:not(') && pj.includes('nb-its'));
ck('item 7: tools menu lives in the rail stack and opens over empty rail', ph.includes('id="needsRailStack"') && pj.includes("stack.appendChild(mo)") && pc.includes('.needs-railstack #needsMorePanel.needs-more-panel'));
ck('size: budget ceiling untouched at 1,356,974', bj.size.totalJsCssBytes === 1356974);
console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
