// Preview artifact fb105r1218 = fb104r1218 + OWNER-R105 (orders screen, competitor member 3 of 4, ninth pass: honest compare states + actions, locked supplier-less/older drafts, WhatsApp number kept across windows and saved by one press, supplier-less lines kept out of supplier drafts, first-open loading state, windows fully inside the screen, test exclusion on the supplier accounts screen, size margin).
// Rollback: fb104r1218. No deploy, no network.
// Run: node tests/unit/artifact-fb105r1218.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.fb105r1218.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb104r1218.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=fb105r1218', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'fb105r1218'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
ck('built after fb104r1218 (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'fb105r1218-'));
execFileSync(process.execPath, [join(ROOT, 'tools/build-worker-artifact.mjs'), '--extract', ART, join(dir, 'app.html')], { stdio: 'pipe' });
const ix = rd('index.html');
ck('app HTML equals index.html', readFileSync(join(dir, 'app.html'), 'utf8') === ix); rmSync(dir, { recursive: true });
const strip = (c) => c.split('\n').filter((l) => !l.includes('"<!DOCTYPE html>') && !/^const NOVA_(PURCHASING|STATIC|APP|PWA)_ASSETS=/.test(l) && !/^const NOVA_BUILD\s*=/.test(l)).join('\n');
ck('Worker code outside the app HTML, asset tables and NOVA_BUILD stamp is identical to fb104r1218', strip(art) === strip(base));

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
ck('service worker precaches the files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'fb105r1218'") && !rd('app/605-ux-round.js').includes("'data-nx-build', 'fb104r1218'"));


/* behaviour markers per item (each one exercised by tests/ux/owner-r105-orders.mjs with a real mouse at 1366 and 1920) */
const pj = rd('purchases.js'), pc = rd('purchases.css'), nav = rd('app/130-pages-nav.js'), sa = rd('app/550-supplier-accounts-ui.js'), bj = JSON.parse(rd('tests/perf/budget.json'));
ck('item 1: compare says explicitly when no price exists and offers «سجّل سعر»; with ONE price it offers «أضف السعر التاني» and shows no saving (data-lc-none, data-lc-addsecond)', pj.includes('data-lc-none') && pj.includes('data-lc-addsecond') && pj.includes('فرق التوفير هيظهر لما يبقى فيه سعران حقيقيان'));
ck('item 2: a supplier-less draft never leaves (lockOf kind nosup) + «عيّن مورد» / «ادمج في الأحدث» on the card; older same-group drafts stay locked with «افتح الأحدث»', pj.includes('function lockOf') && pj.includes("kind: 'nosup'") && pj.includes('data-draft-assign') && pj.includes('data-draft-merge') && pj.includes('data-draft-opennew'));
ck('item 3: the typed WhatsApp number is kept between windows (pendGet/pendSet), saved by the ONE press that sends, the supplier record is created when missing (ensureSupplierRecord), the text before the press says exactly what happens', pj.includes('function pendGet') && pj.includes('function ensureSupplierRecord') && pj.includes('هيتحفظ الرقم ده على المورد') && pj.includes('مباشرة على رقمه'));
ck('item 4: lines with no supplier stay out of supplier drafts, totals and messages (NOSUP, outD, recalcDraft) and the preview warns (data-pv-una) with «عيّن مورد»', pj.includes('const NOSUP') && pj.includes('function outD') && pj.includes('function recalcDraft') && pj.includes('data-pv-una') && pj.includes('data-dlg-assign'));
ck('item 5: first open of the orders shell shows a real count-up + progress bar, one automatic retry at 6 s, then «إعادة المحاولة» (watch, novaPurWait, novaPurRetry)', nav.includes('function watch') && nav.includes('novaPurWait') && nav.includes('novaPurRetry'));
ck('item 6: every orders window sits below the 48px band and above the bottom, the footer is a flex sibling of the scrolling body (R105 CSS block)', pc.includes('R105 (Nova 6)') && pc.includes('inset:60px 0 14px 0') && pc.includes('dialog.needs-dialog[open]>.dialog-body'));
ck('item 7: the supplier accounts screen excludes test invoices of real suppliers with the same reversible banner (testView, state.view, data-nsa-showtest)', sa.includes('function testView') && sa.includes('state.view') && sa.includes('data-nsa-showtest'));
ck('item 8: size budget baseline widened with a note (R105)', bj.size.totalJsCssBytes >= 1375000 && /R105/.test(bj.size.note));
console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
