// Preview artifact fb114r1218 (page stamp «fb114r1218») = fb113r1218 + R114 (fan-boy 4th of 4, last pass): visible discount/bonus values, supplier choice in the offers window, drafts in the rail, one default action per draft, toast clear of the add row. Built with tools/build-preview-refresh.mjs.
// Rollback: fb113r1218 → fb112r1218. No deploy, no network.
// Run: node tests/unit/artifact-fb114r1218.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.fb114r1218.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb106r1218b.js');
const PREV = join(ROOT, 'worker/live/nova-rx-preview.fb113r1218.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=fb114r1218', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'fb114r1218'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
const pv = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(readFileSync(PREV, 'utf8')); ck('built after fb112r1218 (newest artifact wins in the auto-deploy picker)', !pv || stamp.built_at > JSON.parse(pv[1]).built_at);
ck('built after fb106r1218b (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'fb114r1218-'));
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
ck('service worker precaches the files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'fb114r1218'") && !rd('app/605-ux-round.js').includes("'data-nx-build', 'fb110r1218'"));


/* behaviour markers per item (each one exercised by tests/ux/owner-r114-orders.mjs with a real mouse at 1366 and 1920, locally and on the published preview) */
const pj = rd('purchases.js'), pc = rd('purchases.css'), ph = rd('purchases.html'), bj = JSON.parse(rd('tests/perf/budget.json'));
ck('item 1: the discount/bonus label floats on the border, the value gets the whole box', pc.includes('.needs-econ label.ef .ef-l') && pc.includes('top:-9px') && pj.includes('placeholder="0"'));
ck('item 2: every unpriced supplier has «اختار المورد ده»; no «فعلي» price without a supplier', pj.includes('data-lc-pick-np="1">اختار المورد ده') && pj.includes("eco = itemSupplierLabel(item) !== '—'"));
ck('item 3: drafts panel in the rail, supplier panel only as tall as its content, strip without savings', ph.includes('id="needsRailDrafts"') && pj.includes('nb-sup') && !pj.includes('data-nr-save'));
ck('item 4: fixed 84px rows and one-block no-supplier price cell', pc.includes('height:84px;max-height:84px') && pc.includes('td.col-price.nosup{display:block'));
ck('item 5: price-trust texts 14px / dark / full opacity', pc.includes('.needs-psrc:not(#ux0#ux1#ux2#ux3#ux4#ux5#ux6#ux7#ux8){font-size:14px!important'));
ck('item 6: one open card at a time, anchored, delete in the top line, regular grid', pj.includes('one card open at a time') && pc.includes('.needs-draft-morebtns:not(#ux0#ux1#ux2#ux3#ux4#ux5#ux6#ux7#ux8){display:grid') && pj.includes("B('data-draft-del', 'حذف', 'secondary needs-draft-del', ' title="));
ck('item 7: the toast never goes over the add row', pj.includes('never over «+ أضف صنف»'));
ck('item 8: one home per number (supplier panel = shares, strip = total, saving on its row)', pj.includes('one home per number'));
ck('item 9: one default action per draft (pri-act)', pj.includes("classList.add('pri-act')") && pc.includes('button.pri-act'));
ck('item 10: options panel as one row, search 640px, quiet test switch, readable keys hint', pc.includes('#needsMorePanel.needs-more-panel') && pc.includes('flex:0 1 640px') && pc.includes('.nr-keys'));
ck('size: budget ceiling untouched at 1,356,974', bj.size.totalJsCssBytes === 1356974);
console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
