// Preview artifact fb97r1218 = fb96r1218 + OWNER-R97 (orders screen, competitor member 3 of 4: rich search rows + ingredient search, local supplier compare, draft share/edit, order economics, receive price protection + defects + sent→partial pipeline, supplier money, invoice actions).
// Rollback: fb96r1218. No deploy, no network.
// Run: node tests/unit/artifact-fb97r1218.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.fb97r1218.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb96r1218.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=fb97r1218', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'fb97r1218'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
ck('built after fb96r1218 (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'fb97r1218-'));
execFileSync(process.execPath, [join(ROOT, 'tools/build-worker-artifact.mjs'), '--extract', ART, join(dir, 'app.html')], { stdio: 'pipe' });
const ix = rd('index.html');
ck('app HTML equals index.html', readFileSync(join(dir, 'app.html'), 'utf8') === ix); rmSync(dir, { recursive: true });
const strip = (c) => c.split('\n').filter((l) => !l.includes('"<!DOCTYPE html>') && !/^const NOVA_(PURCHASING|STATIC|APP|PWA)_ASSETS=/.test(l) && !/^const NOVA_BUILD\s*=/.test(l)).join('\n');
ck('Worker code outside the app HTML, asset tables and NOVA_BUILD stamp is identical to fb96r1218', strip(art) === strip(base));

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
ck('/purchase-intel.js is a NEW route with the repo file', !(('/purchase-intel.js') in PB) && P['/purchase-intel.js'] && P['/purchase-intel.js'].body === rd('purchase-intel.js') && P['/purchase-intel.js'].type.startsWith('application/javascript'));
for (const f of ['purchases.js', 'purchases.css', 'purchases.html', 'purchases-history.js', 'supplier-accounts.js']) ck('route /' + f + ' = repo file', P['/' + f] && P['/' + f].body === rd(f));
ck('every script the Orders page loads is served', [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].every((m) => P[m[1]] || S[m[1]] || A[m[1]]), [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].map((m) => m[1]).filter((u) => !(P[u] || S[u] || A[u])).join(','));
ck('purchases.html loads purchase-intel.js and supplier-accounts.js before purchases.js', (() => { const h = rd('purchases.html'); const i = h.indexOf('/purchase-intel.js'), j = h.indexOf('/supplier-accounts.js'), k = h.indexOf('/purchases.js'); return i > 0 && j > 0 && k > i && k > j; })());
ck('service worker precaches the new files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'fb97r1218'") && !rd('app/605-ux-round.js').includes('fb96r1218'));

/* behaviour markers per item (each one exercised by tests/ux/owner-r97-orders.mjs with a real mouse) */
const pj = rd('purchases.js'), rj = rd('app/500-receiving.js'), hj = rd('purchases-history.js'), pc = rd('purchases.css');
ck('item 1: rich dropdown rows + ingredient groups + duplicate hiding', pj.includes('data-dd-lb') && pj.includes('needs-dd-grp') && pj.includes('dupMap') && pj.includes('ingOfQuery'));
ck('item 2: local compare with the explicit price gap, honest supplier status, suppliers button opens suppliers', pj.includes('localCmpHtml') && pj.includes('priceNote') && pj.includes("supplierView") && /inlineSupplierBtn'\)?\.onclick = \(\) => openSettings\(true\)/.test(pj));
ck('item 3: draft re-edit, print, export, WhatsApp (saved phone or a generic share — no invented number)', pj.includes('function editDraft') && pj.includes('function printDraft') && pj.includes('function exportDraft') && pj.includes('function shareWhatsApp') && pj.includes('function waPhone'));
ck('item 4: line discount/bonus/effective price, order discount, net before/after', pj.includes('function lineEcon') && pj.includes('function orderTotals') && pj.includes('orderDiscInput') && pj.includes('data-econ-eff'));
ck('item 5: last-purchase autofill, >10% conscious confirm, discount, defects with a required reason, never into sellable stock', rj.includes('function lastBuy') && rj.includes('الفرق أكتر من 10%') && rj.includes('data-f="disc"') && rj.includes('data-f="dstat"') && rj.includes('اكتب سبب') && rj.includes('qty: qty - (defect ? defect.qty : 0)') && rj.includes('line.qty - line.defect.qty'));
ck('item 5: sent order → waiting list (button + live refresh) → partial receive shows remaining', pj.includes('function markDraftSent') && pj.includes('data-draft-sent') && rj.includes("e.key === POK") && rj.includes("' · باقي '"));
ck('item 6: supplier money panel, payment under a FRESH approval + log, due date + aging, invoice actions', pj.includes('function supMoney') && pj.includes("scope: 'purch', fresh: true") && pj.includes("K.ev('spay'") && rj.includes('id="rcvDue"') && hj.includes('function dueInfo') && hj.includes('data-pur-hist-reorder') && hj.includes('data-pur-hist-return') && hj.includes('data-pur-hist-print') && hj.includes('data-pur-hist-export'));
ck('supplier-accounts: an explicit due date wins over the terms', rd('supplier-accounts.js').includes('Number(inv.due) > 0 ? Number(inv.due) : at + sp.termDays * DAY'));
ck('no new colour tokens: the new inputs are light and the CSS never raises a perf budget', pc.includes('background-color:#fff!important') && !/budget/.test(pc));

/* the pure helpers (full suite: tests/unit/purchase-intel.check.mjs) */
const out = execFileSync(process.execPath, [join(ROOT, 'tests/unit/purchase-intel.check.mjs')], { encoding: 'utf8' });
ck('purchase-intel unit suite passes (non-vacuous: ' + (out.match(/^PASS /gm) || []).length + ' checks)', /ALL PASS/.test(out) && (out.match(/^PASS /gm) || []).length >= 20, out.split('\n').filter((l) => /^FAIL/.test(l)).join('; '));
console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
