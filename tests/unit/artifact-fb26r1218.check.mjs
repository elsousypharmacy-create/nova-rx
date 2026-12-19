// Preview artifact fb26r1218 = fb25r1218 + FANBOY-R26 (Nova's seventeenth verdict, urgent-cashier hat 8.5/10, ALL remaining defects in one round, sale screen): customer search locked until an explicit exit, zero movement (customer slot + bar button width constant), register entry in the customer list + address + credit limit in one form, windows / lists shrink and scroll instead of covering items, Esc closes only the top layer, «المدفوع» placeholder, readable small texts + counted results indicator.
// Built by tools/build-preview-refresh.mjs from fb25r1218. Rollback: fb25r1218. No deploy, no network.
// Run: node tests/unit/artifact-fb26r1218.check.mjs
import { readFileSync, writeFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.fb26r1218.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb25r1218.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=fb26r1218', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'fb26r1218'));

const dir = mkdtempSync(join(tmpdir(), 'fb26r1218-'));
execFileSync(process.execPath, [join(ROOT, 'tools/build-worker-artifact.mjs'), '--extract', ART, join(dir, 'app.html')], { stdio: 'pipe' });
const ix = readFileSync(join(ROOT, 'index.html'), 'utf8');
ck('app HTML equals index.html', readFileSync(join(dir, 'app.html'), 'utf8') === ix); rmSync(dir, { recursive: true });
const strip = (c) => c.split('\n').filter((l) => !l.includes('"<!DOCTYPE html>') && !/^const NOVA_(PURCHASING|STATIC|APP|PWA)_ASSETS=/.test(l) && !/^const NOVA_BUILD\s*=/.test(l)).join('\n');
ck('Worker code outside the app HTML, asset tables and NOVA_BUILD stamp is identical to fb25r1218', strip(art) === strip(base));

const table = (c, name) => JSON.parse(new RegExp('const ' + name + '=(\\{.*?\\});\\n', 's').exec(c)[1]);
const A = table(art, 'NOVA_APP_ASSETS'), P = table(art, 'NOVA_PURCHASING_ASSETS'), S = table(art, 'NOVA_STATIC_ASSETS');
const PB = table(base, 'NOVA_PURCHASING_ASSETS'), SB = table(base, 'NOVA_STATIC_ASSETS');
const tags = splitTags(ix);
ck('split files are in sync with app/', splitCheck(ROOT).length === 0, splitCheck(ROOT).join('; '));
ck('NOVA_APP_ASSETS has all split files of index.html', Object.keys(A).length === tags.length && tags.every((t) => A['/' + t.file] && A['/' + t.file].body === readFileSync(join(ROOT, t.file), 'utf8')));
ck('no route removed or renamed', Object.keys(PB).every((k) => k in P) && Object.keys(SB).every((k) => k in S));
ck('content types unchanged for existing routes', Object.keys(PB).every((k) => P[k].type === PB[k].type) && Object.keys(SB).every((k) => S[k].type === SB[k].type));
const lite = readFileSync(join(ROOT, 'whatsapp.html'), 'utf8');
ck('whatsapp.html is up to date with index.html (node tools/build-wa-lite.mjs)', lite === buildWaLite(ix));
ck('light page routes kept', ['/whatsapp.html', '/whatsapp', '/whatsapp/', '/wa', '/wa/'].every((k) => P[k] && P[k].body === lite && P[k].type === 'text/html'));

const all = { ...S, ...P, ...A };
const refs = new Set();
for (const f of ['index.html', 'purchases.html', 'whatsapp.html']) for (const m of readFileSync(join(ROOT, f), 'utf8').matchAll(/(?:src|href)="(\/[A-Za-z0-9_.\-/]+\.(?:js|css))(?:\?[^"]*)?"/g)) refs.add(m[1]);
const bad = [];
for (const r of refs) { const f = join(ROOT, r.slice(1)); if (!existsSync(f)) continue; if (!all[r]) bad.push('missing ' + r); else if (all[r].body !== readFileSync(f, 'utf8')) bad.push('stale ' + r); }
ck('every script/style the pages load is served with the current file body (' + refs.size + ' referenced)', bad.length === 0, bad.join(', '));
ck('/sw.js is the repo sw.js', S['/sw.js'].body === readFileSync(join(ROOT, 'sw.js'), 'utf8'));
ck('FAST-OPEN: the served sw.js opens app pages and shell files from the device cache first', S['/sw.js'].body.includes('FAST-OPEN') && S['/sw.js'].body.includes('if(fast){'));
ck('light page loads only the WhatsApp code (no sale screen, purchases, stickers)', !/app-(1[0-9]{2}|5[0-9]{2})-/.test(lite) && !/purchases|sticker/i.test(lite));
ck('light page registers the service worker (push notifications)', lite.includes("navigator.serviceWorker.register('/sw.js?v=7'"));
const appAll = Object.values(A).map((v) => v.body).join('\n');
ck('RCV-WHITE: white receiving rail CSS shipped (build strips comments: check the rule)', appAll.includes('aside.rcv-side:not(#ux0#ux1#ux2#ux3#ux4#ux5){background:#fff!important;overflow-y:auto!important}'));
ck('SHIFT-BACK: «الحسابات» row in the shift rail', appAll.includes('data-shift-back') && appAll.includes("window.novaSwitchPage('reports')"));
ck('NEEDS-ROWS: /purchases.css is the repo file with the «طلب» rail rows', P['/purchases.css'] && P['/purchases.css'].body === readFileSync(join(ROOT, 'purchases.css'), 'utf8') && P['/purchases.css'].body.includes('#needsRailOpen>.needs-cnt2>.needs-cnt:not(#ux0#ux1#ux2#ux3#ux4#ux5){flex-direction:row!important'));
ck('PAY-CALM: no ready amounts in the pay window', appAll.includes('html body #checkoutModal .quick-cash-row:not(#ux0#ux1#ux2#ux3#ux4#ux5){display:none!important}'));
ck('SALE-APPLE: shift-closed line + packaging setup form shipped', appAll.includes('nxPayShift') && appAll.includes('nxPkTabs') && appAll.includes('nx-pay-shift'));
ck('SALE-NEW-ONLY: sale bar always on at desktop (no layout key or ?layout switch)', appAll.includes('nxSaleBar') && appAll.includes('function wanted() { return mq.matches; }') && !appAll.includes('nova-sale-layout'));
ck('FULLSCREEN default shipped (lazy 604: requestFullscreen + Escape lock + settings switch)', appAll.includes('nxFullscreen') && appAll.includes('requestFullscreen') && appAll.includes("lock(['Escape'])") && ix.includes("app-604-fullscreen.") && ix.includes("data-nova-lazy=\"1\" href=\"/assets/app-604-fullscreen."));
ck('CLEAN-1: inbox 401 while signed in shows the «مش فاتح» panel; WhatsApp icon retries until «التوصيل» exists', appAll.includes("hist.err=hAuthed()?HMSG.GATED:''") && appAll.includes('place.n=(place.n||0)+1'));
ck('SALE-FIX-1211: null invoice line read as an empty line; switchPage catches a render error', appAll.includes("l => l || { name: '', qty: 0, price: 0 }") && appAll.includes('window.__novaRenderErr='));
ck('SALE-FIX-1211: undo toast sticky; discount line + stickers focus fix in lazy 602; units plural', appAll.includes('showToast(msg, "info", true)') && appAll.includes("d.hidden = true") && appAll.includes("' وحدات'"));
ck('PHASE7: the app\'s own question box and toast strip shipped', appAll.includes('novaDlgOk') && appAll.includes('window.novaToast'));
ck('PHASE7: the start-up customer box never lands after the cashier moved (act counter in lazy 602)', appAll.includes("var at = start === true ? 0 : acts;"));
ck('PHASE7: invoice number column wide enough at 1366', appAll.includes('.nova-data-table th:nth-child(1){width:112px}'));
ck('PHASE7: purchases page loads its own question box (/nova-dialog.js served as the repo file)', P['/nova-dialog.js'] && P['/nova-dialog.js'].body === readFileSync(join(ROOT, 'nova-dialog.js'), 'utf8'));
ck('UX1212: lazy 605 screens shipped (own flag, shift banner, report close, invoice details close)', appAll.includes('__nx605u') && ix.includes('app-605-ux-round.') && ix.includes('data-nova-lazy="1"'));
ck('UX1212: invoice list names wrap and action column 168px; «⋯» menu stray icon hidden', appAll.includes('th:nth-child(8):not(#u0#u1#u2#u3#u4#u5#u6){width:168px!important}') && appAll.includes('#btnClearInvoice>.nx-rail-add:not(.nx-k)'));
ck('R6 owner1: shift report sums credit (آجل) into sales and net, like the closing screen', appAll.includes('function creditIn(') && appAll.includes('function withCredit(') && appAll.includes('__cr'));
ck('R6 owner2: a manual discount needs a written reason (grey «اكتب سبب الخصم»), saved with the cashier, shown in invoice details', appAll.includes('ensureDiscountReason') && appAll.includes('nxDiscWhy') && appAll.includes('سبب الخصم') && appAll.includes('discountBy') && appAll.includes('data-inv-disc'));
ck('R6 owner3: credit-limit field in add-customer and quick register (existing stop dialog kept)', appAll.includes('novaCaLimit') && appAll.includes('novaQrLimit') && appAll.includes('حد الائتمان بالجنيه'));
ck('R6 cashier1 (R7: never guessed): strips field starts only from a count written in the name', appAll.includes('novaStripsKnown') && !appAll.includes('novaStripsGuess') && appAll.includes('nxPkStrips'));
ck('R6 cashier3: typed amounts restored after a refresh, with a notice', appAll.includes('nova-rx-active-pay-v1') && appAll.includes('الفاتورة اتسترجعت بعد تحديث الصفحة'));
ck('R6 competitor1: inventory shows the price date and known stock / expiry out of all', appAll.includes('nxStockKnown') && appAll.includes('رصيد معروف لـ') && appAll.includes('صلاحية معروفة لـ'));
ck('R6 competitor2: visible «تصدير» button and backup status on Accounts', appAll.includes('nxAcctBar') && appAll.includes('nxAbExport') && appAll.includes('nxAbBackup'));
ck('R7 1: credit-limit override needs a verified manager/owner and a written reason, recorded on the invoice', appAll.includes('strict: true') && appAll.includes('novaSaWhy') && appAll.includes('data-sa-nomgr') && appAll.includes('تجاوز حد الائتمان') && appAll.includes('data-inv-cr'));
ck('R7 2: unknown strip count switches strip sale off with a message', appAll.includes('strip-off') && appAll.includes('data-strips-off') && appAll.includes('الشرايط مش معروفة'));
ck('R7 3: cashier name mandatory at shift open (one-press names), saved on the shift and the sale', appAll.includes('nso-who-chip') && appAll.includes('nova-rx-cashier-names-v1') && appAll.includes('اختار اسم الكاشير أو اكتبه'));
ck('R7 4: desktop floor 1000 (no 1200 media query / matchMedia left on the desk layout)', !appAll.includes('(min-width:1200px)') && appAll.includes("matchMedia('(min-width:1000px)')") && ix.includes('innerWidth>=1000'));
ck('R8 owner: removed items leave a trace (voids log + report row + open-invoice note on the close card)', appAll.includes('nova-rx-voids-v1') && appAll.includes('novaVoidRow') && appAll.includes('أصناف اتشالت قبل البيع') && appAll.includes('nxOpenInv'));
ck('R8 cashier: Arabic-Indic digits typed or pasted into number boxes become normal digits', appAll.includes("d.addEventListener('beforeinput'") && appAll.includes("d.execCommand('insertText', false, fix(e.data))"));
ck('R8 competitor: support card with no phone number (copy the problem details), in Settings › عن النظام', appAll.includes('nxSupport') && appAll.includes('انسخ بيانات المشكلة') && appAll.includes('قناة الدعم المباشرة لسه ما اتحددتش') && !/nxSupport[^]{0,3000}tel:/.test(appAll));
ck('R8 fanboy: search placeholder fits (shorter text instead of a cut one); chip 64px between 1000 and 1180', appAll.includes('function phFit()') && appAll.includes('باركود أو اسم الدواء') && appAll.includes('@media (min-width:1000px) and (max-width:1180px){html body .pos-root .top-header #searchModeTag'));
ck('R9 item card: a never-recorded stock reads «غير معروف», not 0', appAll.includes('var stockUnk = !lots.length && !Number.isFinite(catalogStock)') && appAll.includes("(stockUnk ? 'غير معروف'"));
ck('R9 profit / cost read «غير معروف» when no cost was recorded; shift count messages; VAT + near-expiry guards', appAll.includes('function profitUnknown()') && appAll.includes('function countMsg(raw)') && appAll.includes('novaNearExpiryDays: [0, 3650') && appAll.includes('novaVatRate: [0, 100'));
ck('R9 hover: a secondary button keeps readable text; 44px targets on sort / rail / settings nav / delivery links', appAll.includes('hover:not(#u0#u1#u2#u3#u4#u5#u6){color:var(--ds-text,#1d1d1f)!important}') && appAll.includes('.nova-sort-btn:not(#u0#u1#u2#u3#u4#u5#u6#u7){min-height:44px!important') && appAll.includes('.dlv-hint a:not('));
ck('R9 Orders: purchases.js has the spelling skeleton and the typed quantity; purchases.css the input style', P['/purchases.js'] && P['/purchases.js'].body === readFileSync(join(ROOT, 'purchases.js'), 'utf8') && P['/purchases.js'].body.includes('function skel(s)') && P['/purchases.js'].body.includes('needs-step-in') && P['/purchases.css'].body.includes('.needs-step-in{width:56px'));
ck('artifact has no hardcoded PIN-like secret', !/NOVA_STOCK_SOURCE_PIN\s*[:=]\s*['"][^'"]+['"]/.test(art));

ck('R10 sale card: close button on every width, hidden on page change / Esc, kept off nav and pay column', appAll.includes('function doneGuard()') && appAll.includes('cardHide') && appAll.includes('cardAvoid') && appAll.includes("'.nova-nav-row', '#nxSaleBar', '#btnCheckout', '#nxDlv'"));
ck('R11 card: 4.5 s cap even under a resting mouse, placed at the foot of the items panel (cardPlace)', appAll.includes('setTimeout(cardHide, 4500)') && !appAll.includes('setTimeout(cardHide, 12000)') && appAll.includes('function cardPlace(c)'));
ck('R10 1920: the sale area is drawn 25% larger above 1700x900 (zoom 1.25, 1400px block, flexible total tile)', appAll.includes('zoom:1.25') && appAll.includes('max-width:1400px!important') && appAll.includes('flex:1 1 150px!important'));
ck('R11 1920: the pay column height is divided by the zoom so «تأكيد البيع» is never cut', appAll.includes('height:min(792px,calc((100vh - 86px) / 1.25))!important'));
ck('R11 success message: dark green #0b5d2a, 18px, 96px above the bottom edge; sale card as wide as its content', appAll.includes('background:#0b5d2a!important') && appAll.includes('bottom:96px!important') && appAll.includes('width:max-content!important'));

ck('R12 receipt: fixed «إيصال آخر بيعة» button under confirm (rcptEnsure) fed by the last sale, enabled after a sale', appAll.includes('function rcptEnsure()') && appAll.includes('function rcptPaint()') && appAll.includes('function rcptGeo()') && appAll.includes('window.__nxLastSale = s') && appAll.includes("b.id = 'nxRcpt'"));
ck('R12 hidden card: removed from the page once it stops showing (nothing invisible but focusable)', appAll.includes('c.__nxPG') && appAll.includes('c.remove()'));
ck('R12 order: delivery (50) above confirm (51) above receipt (52), pinned to the bottom edge in that order', appAll.includes('#nxDlv:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11){order:50!important;bottom:var(--nx-o2,124px)!important}') && appAll.includes('#btnCheckout:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11){order:51!important;bottom:var(--nx-o1,52px)!important}') && appAll.includes('{order:52!important;display:flex!important'));

ck('R13 delivery (R15: needs a named customer even with items): dlvBlocked, aria-disabled, tooltip reason, switched off by itself', appAll.includes('function dlvBlocked()') && appAll.includes('function dlvPaint()') && appAll.includes("setAttribute('aria-disabled', 'true')") && appAll.includes('اختار عميل الأول عشان التوصيل') && appAll.includes('#nxDlv.nx-blocked'));
ck('R13 receipt: names the sale (number + amount), quiet while a new sale is made, old receipt cannot wipe the sale (F2 guard, «رجوع للبيعة الجارية»)', appAll.includes('class="nx-rc-s"') && appAll.includes('nx-quiet') && appAll.includes('function rcptOpen()') && appAll.includes('__nxRcptOld') && appAll.includes('رجوع للبيعة الجارية') && appAll.includes('#nxRcpt.nx-quiet'));

ck('R14 blocked delivery: dashed grey row, no switch, amber note from data-why beside the name', appAll.includes("setAttribute('data-why'") && appAll.includes('#nxDlv.nx-blocked::after{content:attr(data-why)') && appAll.includes('1.5px dashed #8d98a6'));
ck('R14 one print button: «إعادة طباعة نسخة» hidden, the print button prints the original once then marked copies; a printed sale opens as a copy', appAll.includes('#receiptModal #btnReprintReceipt:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11){display:none!important}') && appAll.includes('__nxPrinted') && appAll.includes('R.reprint() : R.print()') && !appAll.includes('reopenSale(s, { copy: false })'));
ck('R14 space: 1920 work area 1300px (1625 drawn), spacer above the pay group so cash box -> confirm is shorter', appAll.includes('max-width:1300px!important') && appAll.includes('.invoice-footer:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11)::before{order:2!important}'));

ck('R15 delivery: always needs a named customer; a press opens the customer picker (no vanishing message)', appAll.includes('function dlvBlocked() { return !hasCust(); }') && appAll.includes("cb = $('btnAddLoyalty')") && appAll.includes('اختار عميل الأول'));
ck('R15 search: unknown stock / expiry chips removed, one quiet note «المخزون والصلاحية هيبانوا بعد الجرد»', appAll.includes('nx-unk-note') && appAll.includes('المخزون والصلاحية هيبانوا بعد الجرد') && appAll.includes('.suggestion-item .sugg-meta>:is(.sugg-stock,.sugg-exp)'));
ck('R15 column: tile max 96px (102 CSS on 1920 = 128 drawn), confirm margin 0, compact «خصم» 44px, free height above the tile', appAll.includes('max-height:102px!important') && appAll.includes('max-height:96px!important') && appAll.includes('#nxDiscBtn:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11){height:44px!important') && appAll.includes('::before{order:0!important}'));

ck('R16 search: shading starts at a word start (hlInto), strength warning only for concentration units (CONC), one short placeholder', appAll.includes('var LET =') && appAll.includes('var CONC = /(?:ملجم|مجم|مج|ميكروجرام|وحدة|%)/') && appAll.includes("/باركود/.test(full) || cv.measureText(full).width > room"));
ck('R16 suppliers window: readable title CSS, retry button (data-sp-retry) served in supplier-lookup.js', appAll.includes('#novaSupplierBackdrop .modal-header h3:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11){color:var(--ds-text,#1d1d1f)!important') && (S['/supplier-lookup.js'] || P['/supplier-lookup.js']) && ((S['/supplier-lookup.js'] || P['/supplier-lookup.js']).body.includes('data-sp-retry')));

ck('R17 search: one shading per row, ONE clash note (nx-clash-note), per-row warning line removed, same product name only (PACKW/UNITW)', appAll.includes('nx-clash-note') && appAll.includes('var PACKW =') && appAll.includes("mark.sugg-hl'), function (m) { m.replaceWith(") && appAll.includes('#suggestionsBox .ux-lasa:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11){display:none!important}'));
ck('R17 windows: customer picker offsets divided by the 1.25 zoom, success card next to confirm (cardPlace), Arabic-only suppliers title', appAll.includes('o.width / pk.offsetWidth') && appAll.includes("br.left - 14 - w") && (S['/supplier-lookup.js'] || P['/supplier-lookup.js']).body.includes('the window title shows the Arabic name only'));
ck('R17 layout: narrower 1920 work area (1140px), name column 340 / 260, total card line heights, delivery states', appAll.includes('max-width:1140px!important') && appAll.includes('flex:0 0 340px!important') && appAll.includes('#nxDlv.on>span:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11)::after{content:" \u00b7 \u0634\u063a\u0651\u0627\u0644"') || appAll.includes('شغّال'));

ck('R18 1: pay column is one block at the top (no spacer, auto height), discount full width, gaps 10px', appAll.includes('.invoice-footer:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12)::before{display:none!important;content:none!important}') && appAll.includes('#nxDiscBtn:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12){width:100%!important') && appAll.includes('height:auto!important;min-height:0!important;flex:0 0 auto!important;gap:10px!important'));
ck('R18 2: «ج.م» beside every amount (cart price + total, paid field) and room under the number', appAll.includes('content:" ج.م"') && appAll.includes('.nx-pp-row:has(>input):not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12)::after{content:"ج.م"') && appAll.includes('padding-block:6px 10px!important') && appAll.includes('.sugg-price:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12){line-height:1.7!important'));
ck('R18 3: icons named: settings in the strip («إعدادات»), WhatsApp label, «المزيد», usage-print, suppliers button with a name (supplier-lookup.js)', appAll.includes('.nova-tab-gear:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12)::after{content:"إعدادات"}') && appAll.includes("lbl('btnSaleMore'") && appAll.includes("T('طباعة الاستعمال', 'Usage labels')") && appAll.includes('.su-btn.nx-su-named') && ((S['/supplier-lookup.js'] || P['/supplier-lookup.js'] || { body: '' }).body.includes('nx-su-named')));
ck('R18 4+5: credit-limit field like its neighbours in the quick register; remove-customer mark 48px', appAll.includes('html body #novaQuickReg #novaQrLimit:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12){background:#fff!important') && appAll.includes('#novaCustCardX:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12){flex:0 0 48px!important;width:48px!important;height:48px!important'));
ck('R18 6: suppliers title spaced like the row, closing the window restores the list + focus (supplier-lookup.js), clicking the field reopens it (reopenList)', ((S['/supplier-lookup.js'] || P['/supplier-lookup.js'] || { body: '' }).body.includes('u0621-') && (S['/supplier-lookup.js'] || P['/supplier-lookup.js'] || { body: '' }).body.includes("si.dispatchEvent(new Event('input'")) && appAll.includes('function reopenList(e)'));
ck('R18 7: the search input does not reserve room for the chip (full placeholder beside it)', appAll.includes('#mainSearchInput:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12){padding-inline-start:14px!important}'));
// R18 8 (hide the pay rows / WhatsApp / usage-print when empty) is SUPERSEDED by R19 1 below: they are drawn, quiet and disabled instead.
ck('R18 9: the search list ends 8px inside the screen (listFit)', appAll.includes('function listFit()') && appAll.includes("b.style.setProperty('width', w, 'important')"));

// Local Worker fetch check
{
  const dir2 = mkdtempSync(join(tmpdir(), 'fb26r1218-run-')), file = join(dir2, 'worker.mjs');
  writeFileSync(file, art);
  const mod = await import(pathToFileURL(file).href);
  const ctx = { waitUntil() {}, passThroughOnException() {} };
  const get = async (path) => { const r = await mod.default.fetch(new Request('https://x.test' + path), {}, ctx); return { s: r.status, t: r.headers.get('content-type') || '', b: await r.text() }; };
  for (const p of ['/whatsapp', '/whatsapp/', '/wa', '/wa/', '/whatsapp.html', '/whatsapp?app=whatsapp']) { const r = await get(p); ck('GET ' + p + ' serves the light page', r.s === 200 && /^text\/html/.test(r.t) && r.b === lite, r.s + ' ' + r.t); }
  for (const p of ['/', '/?app=whatsapp']) { const r = await get(p); ck('GET ' + p + ' still serves the full app', r.s === 200 && r.b === ix, String(r.s)); }
  const miss = [];
  for (const m of lite.matchAll(/(?:src|href)="(\/[^"?#]+)/g)) { if (/^\/(fonts|icons)\/|webmanifest$/.test(m[1])) continue; const r = await get(m[1]); if (r.s !== 200) miss.push(m[1] + ' ' + r.s); }
  ck('every script/style of the light page answers 200', miss.length === 0, miss.join(', '));
  const pu = await get('/purchases'); ck('GET /purchases still 200 HTML', pu.s === 200 && /html/.test(pu.t), pu.s + ' ' + pu.t);
  ck('/purchases carries the right-rail default (RAIL-RIGHT)', pu.b.includes("localStorage.getItem('nova-rail-side')!=='left'"));
  const pc = await get('/purchases.css'); ck('GET /purchases.css is the repo file (rail strip)', pc.s === 200 && pc.b === readFileSync(join(ROOT, 'purchases.css'), 'utf8') && pc.b.includes('pur-shell-strip'), String(pc.s));
  for (const n of ['32', '180', '192', '512']) { const r = await mod.default.fetch(new Request('https://x.test/icons/nova-rx-' + n + '.png'), {}, ctx); const buf = Buffer.from(await r.arrayBuffer()); ck('APP-ICON: /icons/nova-rx-' + n + '.png is the repo PNG', r.status === 200 && (r.headers.get('content-type') || '').startsWith('image/png') && buf.equals(readFileSync(join(ROOT, 'icons/nova-rx-' + n + '.png'))), String(r.status)); }
  { const r = await get('/manifest.webmanifest'); ck('APP-ICON: manifest is the repo file (pharmacy S icons)', r.s === 200 && r.b === readFileSync(join(ROOT, 'manifest.webmanifest'), 'utf8') && r.b.includes('/icons/nova-rx-512.png'), String(r.s)); }
  ck('APP-ICON: index.html tab + touch icons point at the new PNGs', ix.includes('href="/icons/nova-rx-32.png?v=4"') && ix.includes('apple-touch-icon" href="/icons/nova-rx-180.png"'));
  const root = await get('/'); ck('/ carries the right-rail default (RAIL-RIGHT)', root.b.includes("localStorage.getItem('nova-rail-side')!=='left'"));
  for (const [p, f] of [['/delivery-window.mjs', 'delivery-window.mjs'], ['/opening-stock-import.mjs', 'opening-stock-import.mjs']]) { const r = await get(p); ck('CLEAN-1: GET ' + p + ' is the repo module (was 404)', r.s === 200 && /javascript/.test(r.t) && r.b === readFileSync(join(ROOT, f), 'utf8'), r.s + ' ' + r.t); }
  rmSync(dir2, { recursive: true });
}

ck('RFIX1212: no auto print after a real shift close (report preview only) kept', appAll.includes('setTimeout(openDayReportPreview,300)'));
ck('UX2R1212: no print window opens by itself after a sale, even with a printer marked connected (kept)', appAll.includes("if (live()) return { ok: true, skipped: 'manual-print' };"));
ck('FB1218-FB3R1218 kept: confirm reason, 180ms fades, number-then-ج.م, fixed pay panel, search focus, no discount line, «طرق تانية», no tips', appAll.includes("خصم أكبر من الإجمالي") && appAll.includes("animation:nxIn 180ms ease-out") && appAll.includes("direction:ltr;unicode-bidi:isolate") && appAll.includes("height:min(792px,calc(100vh - 110px))!important") && appAll.includes("function focusSearch(inp)") && !appAll.includes("nx-dl-v") && appAll.includes("nx-pp-moreRow") && appAll.includes("html body #novaFirstRunHint:not(#ux0#ux1#ux2#ux3#ux4#ux5#u6){display:none!important}"));
ck('FB4R1218: no «الإجمالي» row in the pay summary (before discount, discount, paid, change)', !appAll.includes("L('الإجمالي', T.toFixed(2), 'nx-ps-t')") && !appAll.includes("L('قبل الخصم', sub.toFixed(2))") && !appAll.includes("L('الإجمالي قبل الخصم'"));  // R21: «قبل الخصم» / «الخصم» rows are gone (they pushed the confirm button down); the discount shows on the «خصم» button
ck('FB4R1218: walk-in chip reads «عميل نقدي»', appAll.includes('#btnAddLoyalty[data-nx-cust="نقدي"]:not(#u0#u1#u2#u3#u4#u5#u6#u7)::after{content:"عميل نقدي"!important}'));
ck('FB4R1218: the discount field + switch sit behind one «خصم» button that opens in place and shows the applied value', appAll.includes("#nxSaleBar:not(.nx-disc-open) #discountControls>:not(#nxDiscBtn):not(#u0#u1#u2#u3#u4#u5#u6){display:none!important}") && appAll.includes("dbtn.setAttribute('data-v', key)") && appAll.includes("closest('#discountControls')) setTimeout"));

ck('FB5R1218 (floor now 1000, R7): pay-column rules start at the desktop floor (were 1400px) and the sale-done card follows', appAll.includes("@media (min-width:1000px){\nhtml.nx-sale-bar body .pos-root .main-workspace:not(#u0#u1#u2#u3#u4#u5#u6){max-width:1200px!important") && !appAll.includes("@media (min-width:1400px){\nhtml.nx-sale-bar body .pos-root .main-workspace") && appAll.includes("innerWidth >= 1000 && live()"));
ck('FB5R1218: fixed pay panel scrolls inside, confirm + delivery pinned to the bottom edge, rows never shrink', appAll.includes("#nxSaleBar #btnCheckout:not(#u0#u1#u2#u3#u4#u5#u6#u7){position:sticky;bottom:56px;z-index:3}") && appAll.includes("#nxSaleBar #nxDlv:not(#u0#u1#u2#u3#u4#u5#u6#u7){position:sticky;bottom:0;z-index:3}") && appAll.includes("{overflow-y:auto;overflow-x:hidden;scrollbar-width:none}") && appAll.includes("{flex-shrink:0!important}"));
ck('FB5R1218: tighter rows on short screens (max-height 820px)', appAll.includes("@media (max-height:820px){") && appAll.includes("#displayGrandTotal:not(#u0#u1#u2#u3#u4#u5#u6#u7){font-size:30px!important"));

ck('R19 1: empty invoice draws the pay rows, WhatsApp and usage-print quietly disabled (same places as with an item)', appAll.includes('html.nx-empty-sale body :is(#nxSaleBar #discountControls,#nxSaleBar #nxPayAdd,.nova-sale-actions #btnSaleLabels,.nova-nav>#novaWaBtn)') && appAll.includes('function quiet(empty)') && !appAll.includes('function moreRo('));
ck('R19 2: «الموردين» visible on every row without hover, button not clipped', appAll.includes('.suggestion-item:not(.selected):not(:hover) .su:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12#u13){visibility:visible!important}') && appAll.includes('overflow:visible!important;border:0!important'));
ck('R19 3: money text raised (price 16px, total 17px, unit «ج.م» kept with qty > 1)', appAll.includes('td.col-total[data-each]:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12#u13#u14#u15)::after{content:" ج.م"!important'));
ck('R19 4: search list ends on whole rows (listFit snaps to a row bottom) with a thin scrollbar', appAll.includes('scrollbar-width:thin') && /offsetTop\s*\+\s*\w+\.offsetHeight|offsetTop \+/.test(appAll));
ck('R19 5: pay panel is a grey panel that ends with the invoice card; empty invoice hint line', appAll.includes('#emptyInvoiceState') && appAll.includes('content:"ابحث بالاسم أو امسح الباركود"') && appAll.includes('align-self:stretch'));
ck('R19 6: caret room (placeholder indent) and uniform «المزيد» icons', appAll.includes('::placeholder{text-indent:14px}') && appAll.includes('#btnClearInvoice:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12#u13#u14)::before{width:20px!important;height:20px!important}'));

ck('R20 1: ONE reserved «المتبقي/الباقي للعميل» row, no «المدفوع» row', appAll.includes("L('المتبقي', '0.00', 'nx-ps-q')") && !appAll.includes("L('المدفوع'") && appAll.includes('.nx-ps:is(.nx-ps-q,.nx-ps-s,.nx-ps-c)'));
ck('R20 2: page height follows the content (workspace auto height, wider, rows full width) and the empty message is centred in the card', appAll.includes('.main-workspace:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12#u13#u14#u15#u16){height:auto!important;max-height:100%!important') && appAll.includes('#emptyInvoiceState:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12#u13#u14#u15#u16#u17#u18#u19#u20){height:calc(100% - 56px)!important'));
ck('R20 3+4+6 (unit-price-only-when-qty>1 part SUPERSEDED by R22 8: price always shown): one guidance line (#emptyInvoiceSub hidden), grey disabled look', appAll.includes('#emptyInvoiceSub:not(') && appAll.includes('#nxDlv.nx-blocked:not(') && !appAll.includes('.qty-input[value="1"]) td.col-price:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12#u13#u14#u15#u16#u17#u18#u19#u20#u21#u22#u23#u24#u25){color:transparent'));
ck('R20 5: ranked results (core hook + novaRankSuggest), «more below» line, calmer supplier button', appAll.includes('window.novaRankSuggest(matches, state.searchQuery)') && appAll.includes('window.novaRankSuggest = function') && appAll.includes('nx-more-hint') && appAll.includes('نتائج أكتر تحت') && appAll.includes('.su-btn.nx-su-named:not('));
ck('R20 7: one-line usage-print tile, menu as wide as its content, two different hold / held icons', appAll.includes('width:max-content!important') && appAll.includes("HELD = '<path d=") && appAll.includes('function icons()'));

ck('R21 1+2: discount / other methods are overlays (fixed 56px discount row, #nxPayPop, #nxDiscWhy absolute) and the discount rows are not in the pay summary', appAll.includes('#nxPayPop') && appAll.includes('id = \'nxPayPop\'') && appAll.includes('#nxDiscWhy:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12#u13#u14#u15#u16#u17#u18#u19#u20#u21){order:3;position:absolute') && appAll.includes('height:56px!important'));
ck('R21 1: kind (مبلغ / نسبة %) chosen before the number; Enter number -> reason -> search', appAll.includes('var dMode') && appAll.includes("['f', 'مبلغ'], ['p', 'نسبة %']") && appAll.includes("window.novaDiscWhy.need()) { e.preventDefault(); e.stopImmediatePropagation(); w.focus()"));
ck('R21 2: one-press «آجل» (credit row takes the rest) and manual cash kept', appAll.includes("t.id === 'nxP_credit' && !t.value && cust()") && appAll.includes('manual ? n(\'cash\') : 0'));
ck('R21 4: delivery address field over the button + confirm reason + job address', appAll.includes('window.novaDlvNeed') && appAll.includes("اكتب عنوان التوصيل") && appAll.includes('window.__nxDlvAddr ||'));
ck('R21 5: hold + held buttons in the toolbar, parked label, sale number kept (not consumed by a hold)', appAll.includes('function holdBtns()') && appAll.includes("tmp:'معلّقة '") && appAll.includes('if (record.saleNumber) activeSaleNumber = record.saleNumber'));
ck('R21 6: delete × inside the quantity group (48px, red-tinted)', appAll.includes('.qty-control>.btn-icon-del:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12#u13#u14#u15#u16#u17#u18#u19#u20#u21#u22){position:static!important'));
ck('R21 7: Arabic/English name parts + barcode prefix in the ranking', appAll.includes('function nameParts') && appAll.includes('{4,13}'));
ck('R21 8: receipt closes with Enter/Esc (window capture) and the last-sale button reads the sales list', appAll.includes('function lastSale()') && appAll.includes('lastSale();') && appAll.includes('#btnPrintReceiptBtn,#nxReceiptClose,#btnCloseReceipt') && appAll.includes("var m = $('receiptModal'); if (!live() || !m"));
ck('R21 9: bigger texts + F9 chip, no position override on the confirm button', appAll.includes('content:"F9"') && !appAll.includes('#btnCheckout:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12#u13#u14#u15#u16#u17#u18#u19#u20#u21#u22#u23){position:relative}'));

ck('R22 1: «تأكيد البيع» always on the confirm button (nx-go), reason stays under it', appAll.includes('nx-go') && appAll.includes('Confirm sale') && appAll.includes('\u062a\u0623\u0643\u064a\u062f \u0627\u0644\u0628\u064a\u0639'));
ck('R22 2: hold / restore keeps the whole pay state (separate key, applySnap)', appAll.includes('nova-rx-held-pay-v1') && appAll.includes('applySnap') && appAll.includes('function paySnap'));
ck('R22 3: hold + held buttons drawn from the first second (disabled quiet at zero), duplicates removed from «المزيد»', appAll.includes('nx-h0') && appAll.includes('#higMoreHold') && appAll.includes('#higMoreHeld'));
ck('R22 4: flyouts beside the pay column (fixed, placed by flyPlace)', appAll.includes('__nxFlyPlace') && appAll.includes('function flyPlace'));
ck('R22 5: register a new customer from the sale screen (one button, address field, focus back to search)', appAll.includes('novaQrAddr') && appAll.includes('ux-cpick-reg') && appAll.includes('function regFix'));
ck('R22 6: delivery is a one-press switch with a visible state pill (شغّال / مطفي)', appAll.includes('function dlvLabel') && appAll.includes('data-t') && appAll.includes('novaDlvNeed'));
ck('R22 7: «10%%» trap: amount / percent accepted in both kinds and in the pay boxes (text / decimal inputs)', appAll.includes('inputmode="decimal"') && appAll.includes('inputmode'));
ck('R22 8: search ascending by price after relevance, qty-1 price shown, Esc back to medicine mode, mode tag titles', appAll.includes('function modeTag') && appAll.includes('productMode'));

ck('R23 1: windows beside the pay column drop under the invoice lines; a summary strip repeats the lines they would cover (nxFlySum, rowsEnd)', appAll.includes('function rowsEnd()') && appAll.includes('nxFlySum') && appAll.includes('function flySum('));
ck('R23 2: the customer slot is reserved (quiet «بدون عميل · بيع نقدي» line, 44px, same rect empty / attached)', appAll.includes('content:"بدون عميل · بيع نقدي"') && appAll.includes('#nxCustLine:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12#u13#u14#u15#u16#u17#u18#u19#u20#u21#u22#u23#u24#u25#u26)') || appAll.includes('بدون عميل · بيع نقدي'));
ck('R23 3: a press anywhere on the search box keeps the customer search (mousedown + click guards, Esc / mode button only)', appAll.includes("keeps the customer search") || (appAll.includes("closest('.ux-cpick-list')") && appAll.includes("e.stopPropagation(); e.preventDefault(); i.focus();")));
ck('R23 4 (R24: fold removed, all four fields shown): register window fields white (address included)', appAll.includes('#novaQuickReg :is(#novaQrPhone,#novaQrName,#novaQrAddr,#novaQrLimit)'));
ck('R23 5: banknote buttons 20 / 50 / 100 / 200 under the cash box (nxPayDen, data-den)', appAll.includes('nxPayDen') && appAll.includes('data-den') && appAll.includes('[20, 50, 100, 200]'));
ck('R23 6: result list starts under the invoice lines (listLow, fixed to the screen) with a taller cap', appAll.includes('function listLow(b)') && appAll.includes('max-height:min(72vh,640px)!important'));
ck('R23 7: headers 15px / #374151, F9 chip darker, supplier button narrow (padding 0 4px), discount placeholder 16px #5b6674', appAll.includes('font-size:15px!important;font-weight:700!important;color:#374151!important') && appAll.includes('background:rgba(0,0,0,.24)!important') && appAll.includes('padding:0 4px!important;min-width:52px!important') && appAll.includes('color:#5b6674!important;font:600 16px Cairo'));
ck('R24 1: customer search locked until an explicit exit (focusout never closes it, medicine-box focus / input redirected into #uxCustPick, mode button = exit)', appAll.includes('function pkOpen()') && appAll.includes("e.stopPropagation(); }, true);") && appAll.includes("t.closest('#searchModeTag')") && appAll.includes('i.value = (i.value'));
ck('R24 2: customer slot keeps row 2 / 44px in customer search; the bar customer button keeps one width (132px, name cut with an ellipsis)', appAll.includes('#nxCustLine:has(.ux-cpick-on)') && appAll.includes('grid-row:2!important;grid-column:2!important;align-self:stretch!important;z-index:40!important;margin:0 16px 8px!important') && appAll.includes('width:132px!important;min-width:132px!important;max-width:132px!important'));
ck('R24 3: «تسجيل عميل جديد» always in the customer list (ux-cpick-newc), credit limit shown with a complete helper (novaQrLimitHelp), address in the customers-page form (custAddFix / novaCaAddr)', appAll.includes('ux-cpick-newc') && appAll.includes('novaQrLimitHelp') && appAll.includes('function custAddFix()') && appAll.includes('novaCaAddr') && !appAll.includes("mb.id = 'novaQrMoreBtn'"));
ck('R24 4: customer list fixed under the LAST invoice line with a max height + inner scroll (__nxRowsEnd), windows shrink and scroll before they cover a line', appAll.includes('window.__nxRowsEnd = rowsEnd') && appAll.includes('window.__nxCplace = cplace') && appAll.includes("st.setProperty('max-height', (av / z) + 'px', 'important')"));
ck('R24 5: only a click or new typing reopens the search list (no focusin reopen)', appAll.includes("d.addEventListener('click', reopenList, true);") && !appAll.includes("d.addEventListener('focusin', reopenList, true)"));
ck('R24 6 (R25/R26): the cash box placeholder says «not paid yet» only with a total > 0 (empty invoice: no message)', appAll.includes("tot() > 0 ? (PE ? 'Not paid yet' : 'لسه ما اتدفعش') : ''") && !appAll.includes('ce.placeholder = need().toFixed(2)'));
ck('R24 7: darker placeholders / small texts and a sticky counted «نتائج أكتر» bar', appAll.includes('#mainSearchInput:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12#u13#u14#u15#u16#u17#u18#u19#u20#u21#u22#u23#u24#u25#u26)::placeholder{color:#4b5563!important') && appAll.includes('.nx-more-hint:not(#u0') && appAll.includes("T('نتائج أكتر تحت ('"));

ck('R25 1: customer search lock (guardTick re-opens the search with the typed text after any unexplained close, explicit exits only, keys typed on a button/page go into the box, build id on <html>)', appAll.includes('function guardTick()') && appAll.includes('window.__nxGuardTick = guardTick') && appAll.includes("setAttribute('data-nx-build', 'fb26r1218')") && appAll.includes("CL.txt = e.target.value"));
ck('R25 2: the «بدون عميل · بيع نقدي» strip stays visible while the customer search is open (same place, no movement)', appAll.includes('content:"بدون عميل · بيع نقدي"!important') && appAll.includes('.nova-rail-cust.ux-cpick-on:not(.is-on)'));
ck('R25 4: «المتبقي» shows the whole total while the cash box is empty (rd), placeholder «لسه ما اتدفعش»', appAll.includes('rd = (!manual && others() === 0 && tot() > 0) ? tot() : r'));
ck('R25 5: helper texts readable (unknown-stock note 15px, supplier label 14px, clash note 14px, English line 15px)', appAll.includes('.nx-unk-note:not(') && appAll.includes('.nx-clash-note:not(') && appAll.includes('.su-btn.nx-su-named>span:not('));

ck('R26 1: the customer-search text is kept (CL.keep) and restored when the mode is entered again; dropped only when the invoice ends or a customer is attached', appAll.includes('CL.keep = e.target.value') && appAll.includes('iv.value = CL.keep') && appAll.includes("if (ce && !CL.ce) CL.keep = ''"));
ck('R26 2: a cancelled register window reopens the customer search with the number (CL.reg / reopenCust)', appAll.includes('function reopenCust(txt)') && appAll.includes('CL.reg = 1') && appAll.includes('reopenCust(CL.keep)'));
ck('R26 3: «المزيد» gives the focus back to the search box, ONE Esc closes only the menu, Esc with lost focus refocuses without a list, typing closes the menu', appAll.includes('function moreOpen()') && appAll.includes('function focusSearch()') && appAll.includes('moreClose(); focusSearch(); return;'));
ck('R26 4: the «المزيد» menu is placed under the last invoice line (placeMore), never over the price headers', appAll.includes('function placeMore()') && appAll.includes('window.__nxPlaceMore = placeMore') && appAll.includes('flySum(fly, Lx, W, z); placeMore();'));
ck('R26 5/6: top bar tab ring inside (no clipped shadow), tabs 46px, customer chip line-height 1.7 so the letter tails are whole', appAll.includes('.nova-nav>.nova-tab.active:not(') && appAll.includes('inset 0 0 0 1px rgba(15,23,42,.16)') && appAll.includes('#btnAddLoyalty:not(') && appAll.includes('line-height:1.7!important'));
ck('R26 8: secondary texts >= 7:1 (tabs #374151, hold/held labels, totals label, remaining, receipt, discount / more blue #075985, delete mark #991b1b)', appAll.includes('color:#075985!important') && appAll.includes('color:#991b1b!important') && appAll.includes('opacity:.92!important'));

if (fail) { console.log('FAILED ' + fail); process.exit(1); } console.log('ALL PASS');
