// Preview artifact fb112r1218 (page stamp «fb112r1218») = fb111r1218b + R112 (fan-boy 3rd pass): no overlap, each fact once, calm full-width drafts, the card fills the screen, one entry point to the offers window, spaced words.
// Rollback: fb111r1218b → fb111r1218. No deploy, no network.
// Run: node tests/unit/artifact-fb112r1218.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.fb112r1218.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb106r1218b.js');
const PREV = join(ROOT, 'worker/live/nova-rx-preview.fb111r1218b.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=fb112r1218', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'fb112r1218'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
const pv = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(readFileSync(PREV, 'utf8')); ck('built after fb111r1218b (newest artifact wins in the auto-deploy picker)', !pv || stamp.built_at > JSON.parse(pv[1]).built_at);
ck('built after fb106r1218b (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'fb112r1218-'));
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
ck('service worker precaches the files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'fb112r1218'") && !rd('app/605-ux-round.js').includes("'data-nx-build', 'fb110r1218'"));


/* behaviour markers per item (each one exercised by tests/ux/owner-r112-orders.mjs with a real mouse at 1366 and 1920, locally and on the published preview) */
const pj = rd('purchases.js'), pc = rd('purchases.css'), ph = rd('purchases.html'), bj = JSON.parse(rd('tests/perf/budget.json'));
ck('item 1: the table card fills the screen with «+ أضف صنف للطلبية» and the keys line at its bottom; the strip spreads across the bar', pc.includes('min-height:calc(100vh - 190px)') && pj.includes("ar.id = 'needsAddRow'") && pc.includes('.nr2:not(#ux0#ux1#ux2#ux3#ux4#ux5){display:flex;width:100%'));
ck('item 2: weekly-rate cell is the number only (unit in the header), wider column', pj.includes("return fmt(rounded); /* R112") && ph.includes('<th>بيتباع / أسبوع</th>') && pc.includes('78px 104px 200px 206px 56px'));
ck('item 3: drafts card is block text, «المزيد» opens at full width, calm issue line', pj.includes('data-draft-morebtn') && !pj.includes('function consolidateDraftCards') && pc.includes('.needs-draft-morebox:not(#ux0#ux1#ux2#ux3#ux4#ux5){display:block'));
ck('item 4: no rail «بدون مورد» sentence, no «كمية يدوية» line, no formula line, saving once (not in compare)', pj.includes("sum.innerHTML = ''; sum.hidden = true; /* R112") && !pj.includes('كمية يدوية — مفيش اقتراح من النظام</small>') && pj.includes("rows.filter(x => x.supplier).length >= 2 ? '' : lcSaveHtml"));
ck('item 5: the saving sits under the supplier button (same left edge)', pc.includes('.needs-save:not(#ux0#ux1#ux2#ux3#ux4#ux5){grid-column:5/7;grid-row:2;justify-self:end'));
ck('item 6: one entry point — the row has no «قارن» button; compare shows at most one warning', !pj.includes('class="needs-cmp"') && pj.includes('!oldW ? (() => { /* R112: at most ONE warning'));
ck('item 7/8: digits never touch Arabic letters, Latin-digit time with bdi, words spaced, chevron is drawn, hints ≥13px', pj.includes('const spaceNum') && pj.includes('<bdi dir="ltr">') && pc.includes('word-spacing:.12em') && pc.includes('.nsb-ch{') && pc.includes('font:500 13.5px/1.6 Cairo'));
ck('item 9: the approval chip over the orders screen has no seconds / scope label; counters padded', rd('app/606-owner-controls.js').includes("R112 (fan-boy 9)") && pc.includes('#counterOutBtn,#counterLowBtn'));
ck('item 10: no yellow band in drafts rows (calm issue line), one amber warning in compare', pc.includes('.needs-draft-issue:not(#ux0#ux1#ux2#ux3#ux4#ux5){background:none!important'));
ck('size: budget ceiling untouched at 1,356,974', bj.size.totalJsCssBytes === 1356974);
console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
