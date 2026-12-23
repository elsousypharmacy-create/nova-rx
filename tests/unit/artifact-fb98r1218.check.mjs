// Preview artifact fb98r1218 = fb97r1218 + OWNER-R98 (orders screen, competitor member 3 of 4, second pass: every drafts/print/export button gives a visible result, duplicate-spelling merge + clean display names, one NET picture of the order, safe-default price warning + required price + truly disabled receive button, cancelled invoices never count as last purchase, supplier balance explanation, receive search = order search).
// Rollback: fb97r1218. No deploy, no network.
// Run: node tests/unit/artifact-fb98r1218.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.fb98r1218.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb97r1218.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=fb98r1218', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'fb98r1218'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
ck('built after fb97r1218 (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'fb98r1218-'));
execFileSync(process.execPath, [join(ROOT, 'tools/build-worker-artifact.mjs'), '--extract', ART, join(dir, 'app.html')], { stdio: 'pipe' });
const ix = rd('index.html');
ck('app HTML equals index.html', readFileSync(join(dir, 'app.html'), 'utf8') === ix); rmSync(dir, { recursive: true });
const strip = (c) => c.split('\n').filter((l) => !l.includes('"<!DOCTYPE html>') && !/^const NOVA_(PURCHASING|STATIC|APP|PWA)_ASSETS=/.test(l) && !/^const NOVA_BUILD\s*=/.test(l)).join('\n');
ck('Worker code outside the app HTML, asset tables and NOVA_BUILD stamp is identical to fb97r1218', strip(art) === strip(base));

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
ck('/purchase-intel.js route carries the repo file (changed since fb97r1218: new helpers)', P['/purchase-intel.js'] && PB['/purchase-intel.js'] && P['/purchase-intel.js'].body !== PB['/purchase-intel.js'].body && P['/purchase-intel.js'] && P['/purchase-intel.js'].body === rd('purchase-intel.js') && P['/purchase-intel.js'].type.startsWith('application/javascript'));
for (const f of ['purchases.js', 'purchases.css', 'purchases.html', 'purchases-history.js', 'supplier-accounts.js']) ck('route /' + f + ' = repo file', P['/' + f] && P['/' + f].body === rd(f));
ck('every script the Orders page loads is served', [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].every((m) => P[m[1]] || S[m[1]] || A[m[1]]), [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].map((m) => m[1]).filter((u) => !(P[u] || S[u] || A[u])).join(','));
ck('purchases.html loads purchase-intel.js and supplier-accounts.js before purchases.js', (() => { const h = rd('purchases.html'); const i = h.indexOf('/purchase-intel.js'), j = h.indexOf('/supplier-accounts.js'), k = h.indexOf('/purchases.js'); return i > 0 && j > 0 && k > i && k > j; })());
ck('service worker precaches the new files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'fb98r1218'") && !rd('app/605-ux-round.js').includes('fb97r1218'));

/* behaviour markers per item (each one exercised by tests/ux/owner-r98-orders.mjs with a real mouse at 1366 and 1920) */
const pj = rd('purchases.js'), rj = rd('app/500-receiving.js'), hj = rd('purchases-history.js'), pc = rd('purchases.css'), fj = rd('app/595-feedback.js'), ij = rd('purchase-intel.js');
ck('item 1: drafts window closes by ×, «إغلاق», backdrop and Escape (also forwarded from the parent page)', pj.includes('function wireDraftsDialog') && pj.includes('__purEscFwd') && pj.includes('closeDraftsOk'));
ck('item 1: «افتح وعدّل» confirms visibly + shows an editing banner; «اطبع» opens a preview window; export/WhatsApp/invoice export show a visible strip', pj.includes('needs-draft-conf') && pj.includes('data-draft-edit-yes') && pj.includes('data-edit-stop') && pj.includes('novaPrintPreview') && hj.includes('novaPrintPreview') && hj.includes('purPrintPreview') && hj.includes('novaVisibleSay') && hj.includes('purVisSay'));
ck('item 2: spelling/spacing duplicates merge (pure helper) and names are cleaned in DISPLAY only', ij.includes('function cleanName') && ij.includes('function coreOf') && pj.includes('function dn(n)') && pj.includes('I.cleanName(n)') && !/\.name\s*=\s*dn\(/.test(pj));
ck('item 2: the search list is longer (10 rows) and is placed so it never covers totals/confirm', pj.includes('searchCatalog(q, 10)') && pj.includes('want2') && pc.includes('needs-dd-dups'));
ck('item 3: ONE net picture (boxes incl. bonus, net per supplier after both discounts) feeds tiles, supplier split, side strip and baskets', pj.includes('function netPicture') && (pj.match(/netPicture\(/g) || []).length >= 4 && pj.includes('منها') && pj.includes('السعر الفعلي') && pj.includes('من غير خصم'));
ck('item 4: the price warning defaults to «راجع السعر» (Enter never continues); cost is required; the receive button is truly disabled', fj.includes('opts.safe') && /safe:\s*true/.test(rj) && rj.includes('راجع السعر') && rj.includes('data-cost-req') && rj.includes('اكتب سعر الشراء من الفاتورة') && /okBtn\.disabled\s*=\s*off/.test(rj));
ck('item 4: the due-date label no longer overlaps (label stacked above the field)', rj.includes('<label for="rcvDue"><span>الاستحقاق</span>') && rd('app/480-ux-p30-receiving.css').includes('.rcv-meta>label>span'));
ck('item 5: a CANCELLED/pending receipt never counts as a last purchase; supplier balance explains itself; the suppliers window does not scroll sideways', /rc\.cancelled/.test(pj) && ij.includes('r.cancelled') && pj.includes('data-sm-why') && pj.includes('رصيد سابق') && pc.includes('dialog#settings .qs-sup:not(#nx0){grid-template-columns:minmax(0,1fr)}'));
ck('item 6: the receive search has the same rich rows (stock + last purchase), merged duplicates and up to 12 results', rj.includes('function richSearch') && rj.includes('function sugBtn') && rj.includes('data-rs-meta') && rj.includes('/purchase-intel.js') && rj.includes('isFinite(Number(v))'));
ck('item 7: the toolbar label is not doubled; the shortage strip reconciles (total = out of stock + under minimum)', pj.includes('.tb-lb') && pj.includes('إجمالي النواقص') && pj.includes('تحت الحد') && rd('purchases.html').includes('تحت الحد'));
ck('no price is ever invented: the compare uses saved local purchases only', pj.includes('localCmpHtml') && !/fetch\(/.test(pj.slice(pj.indexOf('function localCmpHtml'), pj.indexOf('function localCmpHtml') + 4000)));
ck('the new CSS adds no budget change', !/budget/.test(pc));

/* the pure helpers (full suite: tests/unit/purchase-intel.check.mjs) */
const out = execFileSync(process.execPath, [join(ROOT, 'tests/unit/purchase-intel.check.mjs')], { encoding: 'utf8' });
ck('purchase-intel unit suite passes (non-vacuous: ' + (out.match(/^PASS /gm) || []).length + ' checks)', /ALL PASS/.test(out) && (out.match(/^PASS /gm) || []).length >= 30, out.split('\n').filter((l) => /^FAIL/.test(l)).join('; '));
console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
