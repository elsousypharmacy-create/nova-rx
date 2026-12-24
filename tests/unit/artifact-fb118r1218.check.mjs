// Preview artifact fb118r1218 (page stamp «fb118r1218») = fb117r1218 + R118 (accounts screen, cashier 1 of 4): one approval for the whole accounts session, always-visible «سداد», one-press undo (toast + Ctrl+Z + activity log) for customer / supplier / expense money, stable search with honest counters, pressed نصف/الكل, Enter on one debtor, shared-phone warning, disabled expense confirm with a reason, supplier row with one primary action and «المزيد». Built with tools/build-preview-refresh.mjs.
// Rollback: fb117r1218 → fb116r1218c. No deploy, no network.
// Run: node tests/unit/artifact-fb118r1218.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.fb118r1218.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb106r1218b.js');
const PREV = join(ROOT, 'worker/live/nova-rx-preview.fb117r1218.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=fb118r1218', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'fb118r1218'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
const pv = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(readFileSync(PREV, 'utf8')); ck('built after fb112r1218 (newest artifact wins in the auto-deploy picker)', !pv || stamp.built_at > JSON.parse(pv[1]).built_at);
ck('built after fb106r1218b (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'fb118r1218-'));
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
ck('service worker precaches the files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'fb118r1218'") && !rd('app/605-ux-round.js').includes("'data-nx-build', 'fb110r1218'"));


/* behaviour markers per item (each one exercised by tests/ux/owner-r118-accounts.mjs with a real mouse at 1366 and 1920, locally and on the published preview) */
const pj = rd('purchases.js'), pc = rd('purchases.css'), ph = rd('purchases.html'), bj = JSON.parse(rd('tests/perf/budget.json'));
const nav = rd('app/130-pages-nav.js'), oc = rd('app/606-owner-controls.js'), sa = rd('app/550-supplier-accounts-ui.js'), ux = rd('app/525-ux-std.css'), sacc = rd('supplier-accounts.js'), prov = rd('app/548-nova-providers.js');
ck('item 1: ONE approval family covers reports + customers (accounts session)', oc.includes('var ACC = { reports: 1, customers: 1 }') && oc.includes('ACC[sc] ? ACC : null'));
ck('item 2: «سداد» is always visible (the hover-hide rule is gone, the button is 44px, no opacity trick)', !ux.includes('[data-pay-debt]:not(#ux0#ux1#ux2#ux3#ux4#ux5){opacity:0!important}') && nav.includes('nova-pay-btn') && ux.includes('nova-pay-btn'));
ck('item 3: one-press undo — toast button + Ctrl+Z + log lines for customer, supplier and expense money', nav.includes('window.novaAccUndo=(function(){') && nav.includes("'co-'+pid") && sa.includes("kind: 'spayundo'") && sa.includes("fresh ? 'expundo'") && oc.includes('cpayundo') && prov.includes('remove: function (id)') && sacc.includes('voidExpense') && sacc.includes('unpayExpense'));
ck('item 4: filter counters are global + the search result count sits inside the search box', nav.includes("customers.filter(cfTests[k]).length") && nav.includes('nova-search-count'));
ck('item 5: نصف/الكل pressed state follows the amount and switches off on a typed edit', nav.includes("aria-pressed=\"true\"") && nav.includes("sel='';paintSel()") && ux.includes('[data-pay-chip][aria-pressed=true]'));
ck('item 6: Enter on exactly one debtor result opens the payment window; the confirm key is guarded against repeat / double', nav.includes("rs.length!==1") && nav.includes('if(paid)return;') && nav.includes('if(!e.repeat)ok()'));
ck('item 7: a number held by two customers is never merged away (loader keeps both) and is warned about', rd('app/120-pos-core.js').includes('DEMO_CUSTOMERS.some(existing => existing.id === c.id))') && nav.includes('nova-dup-banner') && nav.includes('dupNote'));
ck('item 8: expense confirm is disabled until valid, with the reason beside it', sa.includes('id="nsaExpGo" disabled') && sa.includes("t('اكتب المبلغ', 'Enter the amount')") && sa.includes('id="nsaExpWhy"'));
ck('item 9: supplier row = primary «سداد» + secondary + «المزيد» with delete behind it and a named confirmation', sa.includes('nsa-pay-primary') && sa.includes('details class="nsa-more"') && sa.includes('confirmRemoveSupplier') && sa.includes('data-nsa-confirm-del'));
ck('size: budget ceiling untouched at 1,356,974', bj.size.totalJsCssBytes === 1356974);
console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
