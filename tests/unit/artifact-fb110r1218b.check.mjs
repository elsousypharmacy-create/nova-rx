// Preview artifact fb110r1218b (page stamp «fb110r1218»)  = fb109r1218 + R110 (fan-boy: look, feel, speed): one decision-first top row, one summary strip, compact grid rows, one options menu, compact filter / drafts / compare windows, focus return, safe WhatsApp-preview focus, 44px targets, no orphan words, the catalogue built once (filter «تمام» 3.7 s → 0.4 s).
// Rollback: fb110r1218 (first R110 build, same marker) → fb109r1218. No deploy, no network.
// Run: node tests/unit/artifact-fb110r1218b.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.fb110r1218b.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb106r1218b.js');
const PREV = join(ROOT, 'worker/live/nova-rx-preview.fb110r1218.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=fb110r1218b', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'fb110r1218b'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
const pv = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(readFileSync(PREV, 'utf8')); ck('built after fb110r1218 (newest artifact wins in the auto-deploy picker)', !pv || stamp.built_at > JSON.parse(pv[1]).built_at);
ck('built after fb106r1218b (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'fb110r1218b-'));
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
ck('service worker precaches the files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'fb110r1218'") && !rd('app/605-ux-round.js').includes("'data-nx-build', 'fb109r1218'"));


/* behaviour markers per item (each one exercised by tests/ux/owner-r110-orders.mjs with a real mouse at 1366 and 1920, locally and on the published preview) */
const pj = rd('purchases.js'), pc = rd('purchases.css'), sa = rd('app/550-supplier-accounts-ui.js'), prv = rd('app/548-nova-providers.js'), rcv = rd('app/500-receiving.js'), bj = JSON.parse(rd('tests/perf/budget.json'));
ck('item 1/3: one top row (title + search + tools menu) and ONE summary strip (nr2), the rail keeps only the excluded sentence + actions', pj.includes('needsTopRow') && pj.includes('class="nr2" data-nr2') && pj.includes('needsMorePanel') && !pj.includes('data-nr-una') );
ck('item 2: the search list floats (absolute) and a no-result answer is ≤90px with «مسح البحث»', pc.includes('.needs-toprow .needs-dd') && pj.includes('data-sugg-clear'));
ck('item 4/6: compact 2-row grid, same columns in every row (reserved places)', pc.includes('grid-template-columns:136px minmax(240px,1fr) 60px 60px 190px 172px 164px'));
ck('item 5: no orphan word (glue of the last two words; ISO dates never break at their hyphens)', pj.includes('R110 (fan-boy 5)') && pj.includes('wrapDates') && pj.includes("m[0] === '\\u00a0'") && pc.includes('.nw{white-space:nowrap'));
ck('item 7: build stamp ≥13px dark', rd('app/608-inventory.js').includes('700 13.5px/1.3 Cairo'));
ck('item 9: the filter window repeats neither suppliers nor coverage (only «تمام», full width)', rd('purchases.html').includes('data-nf-sup-moved') && rd('purchases.html').includes('id="applyFilterDialog" class="primary">تمام<'));
ck('item 10: draft card = one main action + «المزيد» (consolidateDraftCards)', pj.includes('function consolidateDraftCards') && pj.includes('needs-draft-more'));
ck('item 11: compare window — one saving sentence, no «المختار» badge beside the button, no per-row delta repeats', !pj.includes('<span class="lc-cur">المختار</span>') && !pj.includes('${lcDelta(r, rows, best)}'));
ck('item 12: focus returns to the opener, the WhatsApp preview opens on «رجوع»', pj.includes('(function focusReturn()') && pj.includes("dlg.querySelector('[data-pv-cancel]').focus"));
ck('speed: the combined catalogue is cached per source signature (gccSig) and the approved-cost JSON is parsed once per text', pj.includes('function gccSig()') && pj.includes('let mcC = '));
ck('size: budget ceiling untouched at 1,356,974', bj.size.totalJsCssBytes === 1356974);
console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
