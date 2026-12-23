// Preview artifact fb99r1218 = fb98r1218 + OWNER-R99 (orders screen, competitor member 3 of 4, third pass: cancelled-trust + test-record display, catalogue junk cleaned on every surface, named R99-TEST partial-receipt scenario with a draft credit note, overlap fixes, price source labels, Arabic print font, receipt spelling twins). Preview Worker only.
// Rollback: fb98r1218. No deploy, no network.
// Run: node tests/unit/artifact-fb99r1218.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.fb99r1218.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb98r1218.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=fb99r1218', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'fb99r1218'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
ck('built after fb98r1218 (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'fb99r1218-'));
execFileSync(process.execPath, [join(ROOT, 'tools/build-worker-artifact.mjs'), '--extract', ART, join(dir, 'app.html')], { stdio: 'pipe' });
const ix = rd('index.html');
ck('app HTML equals index.html', readFileSync(join(dir, 'app.html'), 'utf8') === ix); rmSync(dir, { recursive: true });
const strip = (c) => c.split('\n').filter((l) => !l.includes('"<!DOCTYPE html>') && !/^const NOVA_(PURCHASING|STATIC|APP|PWA)_ASSETS=/.test(l) && !/^const NOVA_BUILD\s*=/.test(l)).join('\n');
ck('Worker code outside the app HTML, asset tables and NOVA_BUILD stamp is identical to fb98r1218', strip(art) === strip(base));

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
ck('/purchase-intel.js route carries the repo file (changed since fb98r1218: new helpers)', P['/purchase-intel.js'] && PB['/purchase-intel.js'] && P['/purchase-intel.js'].body !== PB['/purchase-intel.js'].body && P['/purchase-intel.js'] && P['/purchase-intel.js'].body === rd('purchase-intel.js') && P['/purchase-intel.js'].type.startsWith('application/javascript'));
for (const f of ['purchases.js', 'purchases.css', 'purchases.html', 'purchases-history.js', 'supplier-accounts.js']) ck('route /' + f + ' = repo file', P['/' + f] && P['/' + f].body === rd(f));
ck('every script the Orders page loads is served', [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].every((m) => P[m[1]] || S[m[1]] || A[m[1]]), [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].map((m) => m[1]).filter((u) => !(P[u] || S[u] || A[u])).join(','));
ck('purchases.html loads purchase-intel.js and supplier-accounts.js before purchases.js', (() => { const h = rd('purchases.html'); const i = h.indexOf('/purchase-intel.js'), j = h.indexOf('/supplier-accounts.js'), k = h.indexOf('/purchases.js'); return i > 0 && j > 0 && k > i && k > j; })());
ck('service worker precaches the new files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'fb99r1218'") && !rd('app/605-ux-round.js').includes('fb98r1218'));

/* behaviour markers per item (each one exercised by tests/ux/owner-r99-orders.mjs with a real mouse at 1366 and 1920) */
const pj = rd('purchases.js'), rj = rd('app/500-receiving.js'), hj = rd('purchases-history.js'), pc = rd('purchases.css'), oc = rd('app/606-owner-controls.js'), rc = rd('app/480-ux-p30-receiving.css'), ij = rd('purchase-intel.js');
ck('item 1: a cancelled invoice never drives a price or «last invoice»; a test invoice named CANCEL is shown as TEST; a cancelled-only supplier is listed only under «موردين تانيين (مفيش شراء محفوظ)»', pj.includes('cxIds') && pj.includes('data-sm-stale') && ij.includes('function invLabel') && pj.includes('موردين تانيين (مفيش شراء محفوظ)') && !pj.includes('بدون شراء محفوظ للصنف'));
ck('item 2: ONE display name everywhere (code, trailing dot, one spelling per family) without changing stored catalogue names; Latin skeleton search', ij.includes('function displayName') && ij.includes('function spellCanonBuild') && ij.includes('function lskel') && pj.includes('rawName') && pj.includes('qLat') && rj.includes('I.lskel') && rj.includes('displayName') && hj.includes('function dnh'));
ck('item 3: the R99-TEST scenario is built through the real receive pipeline; damaged boxes make a DRAFT credit note (never auto-posted); payable math is line by line', rj.includes('function seedR99') && rj.includes('R99-TEST-INV-1') && rj.includes('function recordCreditDraft') && rj.includes("'novaSupplierCreditDraftsV1'") && oc.includes('creditDecide') && oc.includes('fresh: true') && ij.includes('function payable') && hj.includes('data-hist-pay-owed') && pj.includes('data-cn-act'));
ck('item 3: the seed runs once, on a published preview host only (^nova-rx-fb<digits>.elsousypharmacy.workers.dev$, flag nova-r99-seed-v1) — never on the real pharmacy link', (() => { const seg = pj.slice(pj.indexOf('function r99SeedOnce'), pj.indexOf('function r99SeedOnce') + 900); return seg.includes("nova-r99-seed-v1") && seg.includes('!force &&') && seg.includes('^nova-rx-fb\\d+\\.elsousypharmacy\\.workers\\.dev$') && !seg.includes('github'); })());
ck('item 4: due-date field fits above the fixed confirm cluster (2-column meta grid); the search list is in the page flow right under its box; the warning banner clears the tabs', rc.includes('.rcv-side .rcv-meta') && rc.includes('grid-auto-rows:min-content') && pc.includes('#needsSearchDropdown.needs-dd{position:relative!important') && pc.includes('#status.warning{padding-inline-start:286px'));
ck('item 5: every price carries its source label (سعر الطلب المعتمد / آخر شراء / سعر الشراء المعتمد / سعر الكتالوج / سعر الإدخال)', rj.includes('data-csrc') && rj.includes('سعر الطلب المعتمد') && rj.includes('سعر الإدخال') && rj.includes('data-rs-price') && pj.includes('data-dd-price="catalog"') && pj.includes('سعر الكتالوج'));
ck('item 6: the print page embeds its own Arabic font (same-origin @font-face NovaPrintAr → /fonts/cairo.woff) and waits for it before print()', hj.includes('NovaPrintAr') && hj.includes('/fonts/cairo.woff') && hj.includes('fonts.ready') && hj.includes('root.novaPrintHtml') && pj.includes('window.novaPrintHtml'));
ck('item 7: receive-search spelling twins merge into ONE row with the combined stock and a visible note (never hiding stock)', rj.includes('__twin') && rj.includes('الرصيد مجموع') && pj.includes('data-dd-twin') && pj.includes('twinsOf('));
ck('no price is ever invented: the compare uses saved local purchases only', pj.includes('localCmpHtml') && !/fetch\(/.test(pj.slice(pj.indexOf('function localCmpHtml'), pj.indexOf('function localCmpHtml') + 4000)));
ck('the new CSS adds no budget change', !/budget/.test(pc));

/* the pure helpers (full suite: tests/unit/purchase-intel.check.mjs) */
const out = execFileSync(process.execPath, [join(ROOT, 'tests/unit/purchase-intel.check.mjs')], { encoding: 'utf8' });
ck('purchase-intel unit suite passes (non-vacuous: ' + (out.match(/^PASS /gm) || []).length + ' checks)', /ALL PASS/.test(out) && (out.match(/^PASS /gm) || []).length >= 30, out.split('\n').filter((l) => /^FAIL/.test(l)).join('; '));
console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
