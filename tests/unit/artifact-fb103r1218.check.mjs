// Preview artifact fb103r1218 = fb102r1218 + OWNER-R103 (orders screen, competitor member 3 of 4, seventh pass: zero test records on every face with real excluded codes and one synchronised switch, twin balance split with sources, compare savings + no-price suppliers, whole rows at rest, stale-build bar, message preview before send, stale draft print/export blocked).
// Rollback: fb102r1218. No deploy, no network.
// Run: node tests/unit/artifact-fb103r1218.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.fb103r1218.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb102r1218.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=fb103r1218', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'fb103r1218'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
ck('built after fb102r1218 (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'fb103r1218-'));
execFileSync(process.execPath, [join(ROOT, 'tools/build-worker-artifact.mjs'), '--extract', ART, join(dir, 'app.html')], { stdio: 'pipe' });
const ix = rd('index.html');
ck('app HTML equals index.html', readFileSync(join(dir, 'app.html'), 'utf8') === ix); rmSync(dir, { recursive: true });
const strip = (c) => c.split('\n').filter((l) => !l.includes('"<!DOCTYPE html>') && !/^const NOVA_(PURCHASING|STATIC|APP|PWA)_ASSETS=/.test(l) && !/^const NOVA_BUILD\s*=/.test(l)).join('\n');
ck('Worker code outside the app HTML, asset tables and NOVA_BUILD stamp is identical to fb102r1218', strip(art) === strip(base));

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
ck('/purchase-intel.js route carries the repo file (changed since fb102r1218: testTok/testBar + buysIndex test-receipt exclusion)', P['/purchase-intel.js'] && PB['/purchase-intel.js'] && P['/purchase-intel.js'].body !== PB['/purchase-intel.js'].body && P['/purchase-intel.js'] && P['/purchase-intel.js'].body === rd('purchase-intel.js') && P['/purchase-intel.js'].type.startsWith('application/javascript'));
for (const f of ['purchases.js', 'purchases.css', 'purchases.html', 'purchases-history.js', 'supplier-accounts.js']) ck('route /' + f + ' = repo file', P['/' + f] && P['/' + f].body === rd(f));
ck('every script the Orders page loads is served', [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].every((m) => P[m[1]] || S[m[1]] || A[m[1]]), [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].map((m) => m[1]).filter((u) => !(P[u] || S[u] || A[u])).join(','));
ck('purchases.html loads purchase-intel.js and supplier-accounts.js before purchases.js', (() => { const h = rd('purchases.html'); const i = h.indexOf('/purchase-intel.js'), j = h.indexOf('/supplier-accounts.js'), k = h.indexOf('/purchases.js'); return i > 0 && j > 0 && k > i && k > j; })());
ck('service worker precaches the new files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'fb103r1218'") && !rd('app/605-ux-round.js').includes('fb102r1218'));


/* behaviour markers per item (each one exercised by tests/ux/owner-r103-orders.mjs with a real mouse at 1366 and 1920) */
const pj = rd('purchases.js'), rj = rd('app/500-receiving.js'), hj = rd('purchases-history.js'), pc = rd('purchases.css'), rc = rd('app/480-ux-p30-receiving.css'), ij = rd('purchase-intel.js'), ph = rd('purchases.html'), sa = rd('app/550-supplier-accounts-ui.js'), nav = rd('app/562-mobile-bottom-nav.js'), ux = rd('app/605-ux-round.js');
ck('item 1: every face filters test records with the same rule and names the REAL excluded codes (testTok/testBar), the line stays when the switch is ON (testLineHtml, data-rcv-showtest, data-hist-showtest, data-nsa-showtest), one synchronised state (__novaApplyShowTest)', ij.includes('function testTok') && ij.includes('function testBar') && pj.includes('function testLineHtml') && pj.includes('__novaApplyShowTest') && pj.includes('data-testline-on') && hj.includes('data-hist-testline-on') && rj.includes('data-rcv-showtest') && sa.includes('data-nsa-testline-on'));
ck('item 1: a real supplier\'s test invoice is never a price source (buysIndex uses isTestReceipt; the receive lastBuy skips tRcp)', ij.includes('isTestReceipt(r) !== to') && rj.includes('tRcp(r)'));
ck('item 2: ONE balance sentence (stockModel) — split with source per part, unknown = reason + fix; receive search uses the same wording', pj.includes('function stockModel') && pj.includes('STK_FIX') && pj.includes('data-dd-stkwhy') && rj.includes('نفس الصنف بإملاءين') && rj.includes('هيتعرف بعد جرد الصنف أو استلام فاتورة بيه'));
ck('item 3: compare says the saving in ج.م and %, per-row gaps, and no-price suppliers are «سعر غير معروف» with reason + اطلب سعر / سجّل سعر / اختاره من غير سعر', pj.includes('function lcSaveHtml') && pj.includes('function lcNoPriceHtml') && pj.includes('data-lc-save') && pj.includes('data-lc-unk') && pj.includes('data-lc-askprice') && pj.includes('data-lc-record') && pc.includes('.lc-np'));
ck('item 4: whole rows at rest — drafts window (fitDraftCards + cue), compare window (fitOfferRows), receive list (__nxFit with padding), receive note moved off the date/due fields', pj.includes('function fitDraftCards') && pj.includes('function fitOfferRows') && ph.includes('data-drafts-more') && rj.includes('paddingBottom') && rc.includes('#rcvSupTx'));
ck('item 5: stale-build bar «حدّث دلوقتي» (data-nx-stale, __nxStaleCheck) and the new stamp', ux.includes('data-nx-stale') && ux.includes('__nxStaleCheck') && ux.includes('حدّث دلوقتي') && ux.includes("'data-nx-build', 'fb103r1218'"));
ck('item 6: message preview before every copy / WhatsApp (msgPreview, pvConfirm, #pvPrices, data-pv-text) and __lastCopy/__lastWa carry the previewed text', pj.includes('function msgPreview') && pj.includes('function pvConfirm') && pj.includes('pvPrices') && pj.includes('data-pv-text') && pj.includes('window.__lastCopy = text'));
ck('decision e/f: Orders opens on «طلب» with a waiting count on «استلام» (data-shell-cnt); mobile entry says «استلام مستني» instead of a silent tab switch; print/export of a stale draft are blocked too', pj.includes('data-shell-cnt') && nav.includes('استلام مستني') && !nav.includes("'#receive'") && pj.includes('data-stale-blocked') && pj.includes("blockIfStale(d)"));

console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
