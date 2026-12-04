// Preview artifact uxhig1 = rcv42 Worker code + UX-HIG (owner 2026-12-04 «صلح … لحد اما توصل لمعايير ابل», then «نفذ»):
// 44px touch targets, 13px readable text, 16px table text, upright-tablet tabs, phone «⋯» sheet, auto-update, sale rail summary.
// Built by tools/build-preview-refresh.mjs. No deploy, no network. Run: node tests/unit/artifact-uxhig1.check.mjs
import { readFileSync, writeFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.uxhig1.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.rcv42.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=uxhig1', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'uxhig1'));

// app HTML == index.html
const dir = mkdtempSync(join(tmpdir(), 'uxhig1-'));
execFileSync(process.execPath, [join(ROOT, 'tools/build-worker-artifact.mjs'), '--extract', ART, join(dir, 'app.html')], { stdio: 'pipe' });
ck('app HTML equals index.html', readFileSync(join(dir, 'app.html'), 'utf8') === readFileSync(join(ROOT, 'index.html'), 'utf8')); rmSync(dir, { recursive: true });
const strip = (c) => c.split('\n').filter((l) => !l.includes('"<!DOCTYPE html>') && !/^const NOVA_(PURCHASING|STATIC|APP)_ASSETS=/.test(l) && !/^const NOVA_BUILD\s*=/.test(l)).join('\n');
ck('Worker code outside the app HTML, asset tables and NOVA_BUILD stamp is identical to rcv42', strip(art) === strip(base));

const table = (c, name) => JSON.parse(new RegExp('const ' + name + '=(\\{.*?\\});\\n', 's').exec(c)[1]);
const A = table(art, 'NOVA_APP_ASSETS'), P = table(art, 'NOVA_PURCHASING_ASSETS'), S = table(art, 'NOVA_STATIC_ASSETS');
const PB = table(base, 'NOVA_PURCHASING_ASSETS'), SB = table(base, 'NOVA_STATIC_ASSETS');
const ix = readFileSync(join(ROOT, 'index.html'), 'utf8');
const tags = splitTags(ix);
ck('split files are in sync with app/', splitCheck(ROOT).length === 0, splitCheck(ROOT).join('; '));
ck('NOVA_APP_ASSETS has all split files of index.html', Object.keys(A).length === tags.length && tags.every((t) => A['/' + t.file] && A['/' + t.file].body === readFileSync(join(ROOT, t.file), 'utf8')));
ck('no route removed or renamed', Object.keys(PB).every((k) => k in P) && Object.keys(SB).every((k) => k in S));
ck('content types unchanged for existing routes', Object.keys(PB).every((k) => P[k].type === PB[k].type) && Object.keys(SB).every((k) => S[k].type === SB[k].type));
ck('/receipt-operations.js is served as JavaScript', /javascript/.test(P['/receipt-operations.js'].type));
ck('/purchases-history.js is served as JavaScript', Boolean(P['/purchases-history.js']) && /javascript/.test(P['/purchases-history.js'].type));
ck('/purchases-history.css is served as CSS', Boolean(P['/purchases-history.css']) && /css/.test(P['/purchases-history.css'].type));

const all = { ...S, ...P, ...A };
const refs = new Set();
for (const f of ['index.html', 'purchases.html']) for (const m of readFileSync(join(ROOT, f), 'utf8').matchAll(/(?:src|href)="(\/[A-Za-z0-9_.\-/]+\.(?:js|css))(?:\?[^"]*)?"/g)) refs.add(m[1]);
const bad = [];
for (const r of refs) { const f = join(ROOT, r.slice(1)); if (!existsSync(f)) continue; if (!all[r]) bad.push('missing ' + r); else if (all[r].body !== readFileSync(f, 'utf8')) bad.push('stale ' + r); }
ck('every script/style the pages load is served with the current file body (' + refs.size + ' referenced)', bad.length === 0, bad.join(', '));
ck('/purchases and /purchases.html serve purchases.html', P['/purchases'].body === readFileSync(join(ROOT, 'purchases.html'), 'utf8') && P['/purchases.html'].body === P['/purchases'].body);
ck('/sw.js is the repo sw.js', S['/sw.js'].body === readFileSync(join(ROOT, 'sw.js'), 'utf8'));

for (const m of ['NOVA_PUR02_EMBED', 'pur-tabs', 'sessionBanner', 'mountInvoiceHistory', 'NOVA_THEME_JS', 'novaPushCard', 'NOVA_PUSH_CARD_JS', 'waDims', 'novaWaBtn', 'hLoad', 'inbox/history', 'data-wa-inbox-open', 'NOVA_FIX50', 'NOVA_FIX50_VV', 'hPoll', 'winClosed']) ck('deploy marker ' + m, art.includes(m));
ck('manual theme card removed from Settings (auto-by-time)', !art.includes('id="novaThemeCard"'));
ck('artifact has no hardcoded PIN-like secret', !/NOVA_STOCK_SOURCE_PIN\s*[:=]\s*['"][^'"]+['"]/.test(art));

// BATCH2..BATCH7 checks
{
  const allBody = Object.values(A).map(v => v.body).join('\n');
  const puHtml = P['/purchases'].body, puCss = P['/purchases.css'].body, puHistCss = P['/purchases-history.css'].body;
  ck('BATCH2: catalog CRUD + Pharmacy Profile present', allBody.includes('window.novaCatalogApi = {') && allBody.includes('window.novaPharmacyProfile ='));
  ck('BATCH3: Bulk CSV import + 3-step Quick Setup present', allBody.includes('importItems:') && allBody.includes('window.novaOpenQuickSetup'));
  ck('BATCH4: Tabbed Settings + Search present', allBody.includes('novaSetSearch') && allBody.includes('nova-sec-hide'));
  ck('BATCH4: Tools category pill bar + Quick setup button in dashboard present', allBody.includes('novaToolsCats') && allBody.includes('data-nsw="wizard"'));
  ck('BATCH4: Reports Bento grid + Supplier Accounts top-level mount present', allBody.includes('nova-rep-bento') && allBody.includes('target.parentNode !== view'));
  const navMatch = /<nav class="nova-nav"[^>]*>([\s\S]*?)<\/nav>/.exec(ix);
  const topNavHtml = navMatch ? navMatch[1] : '';
  ck('BATCH5: POS header holds Invoices & Customers shortcuts; .nova-nav omits them', ix.includes('id="btnSaleInvoices"') && ix.includes('id="btnSaleCustomers"') && !topNavHtml.includes('data-page="invoices"') && !topNavHtml.includes('data-page="customers"'));
  ck('BATCH5: Subpage return bar, subpills, and closeReceiptModal guard present', allBody.includes('nova-subpage-bar') && allBody.includes('closeReceiptModal') && allBody.includes('nova-sale-shortcut'));
  ck('BATCH6: Unified POS header + #btnQuickTheme + nova-hint-steps present', ix.includes('id="btnQuickTheme"') && ix.includes('class="nova-hint-steps"') && allBody.includes('window.NovaTheme'));
  ck('BATCH6: Left checkout rail (order:1) and quantity-first fraction engine present', allBody.includes('order:1') && allBody.includes('nova-frac-btn') && allBody.includes('convertFraction'));
  ck('BATCH7: Purchases left rail, bottom CTA, quantity-first col & #btnQuickTheme present', puHtml.includes('id="btnQuickTheme"') && puCss.includes('order:1') && puCss.includes('>#prepareOrderBtn') && puCss.includes('#coverageSelect{color:#1d1d1f!important}'));
  ck('BATCH7: Purchases history light mode & Inventory/Receiving Batch 7 polish present', puHistCss.includes('html[data-nova-theme=light]') && allBody.includes('nova-stock-more-bar') && allBody.includes('html[data-nova-theme=light] .rcv-kpi') && allBody.includes('rcv.appendChild(sec)'));
  ck('BATCH7+CLAUDE: Stacked fraction popover v3, stacked brand & receipt labels present', ix.includes('nova-brand-stack') && allBody.includes('nova-frac-stack') && allBody.includes('nova-frac-v3'));
}

// UX stage 2 (rcv41) + rcv42
{
  const allBody = Object.values(A).map(v => v.body).join('\n');
  ck('UX2: one green primary + 8/12 radius tokens present', allBody.includes('--ux-go:#15803d') && allBody.includes('--ds-r-1:8px;--ds-r-2:12px'));
  ck('UX2/B4: top bar order البيع › الوردية › المخزون › الطلبيات', /data-page="sale">البيع<\/button><button class="nova-tab" data-page="shift"[^>]*>الوردية<\/button><button class="nova-tab" data-page="products"[^>]*>المخزون<\/button><a id="novaPurchasesNav"[^>]*>الطلبيات<\/a>/.test(ix));
  ck('rcv42: purchases bar order البيع › الوردية › المخزون › الطلبيات and الوردية shown', /<a href="\/#sale">البيع<\/a><a href="\/#shift">الوردية<\/a><a data-nav-need href="\/#products">المخزون<\/a><a id="novaPurchasesNav"/.test(P['/purchases'].body) && !P['/purchases.css'].body.includes('a[href="/#shift"]:not(#nx0){display:none'));
  ck('rcv42: cashier on reports becomes the real shift view', allBody.includes("window.novaSwitchPage('reports', 'shift')"));
  ck('Owner 2026-12-02: prominent WA pill visible & theme button hidden in topbar', allBody.includes('html body #novaWaBtn:not(#ux0#ux1#ux2){display:inline-flex!important') && allBody.includes('html body #btnQuickTheme:not(#ux0#ux1#ux2){display:none!important}'));
  ck('rcv42: WA prewarm + hover/touch early load', allBody.includes('window.__novaWaPrewarm=') && allBody.includes('closest(\x27#novaWaBtn\x27)) loadLazy()'));
  ck('rcv42: delivery retries without a stale token', allBody.includes('return send(method, path, body, null).then(function (r2) { needLogin = r2.status === 401;'));
  ck('rcv42: WA prewarm skipped on the English UI', allBody.includes("var pw=function(){if(document.documentElement.lang==='en')return;boot();"));
  ck('UX2: receiving opens on «استلام» when an order waits', allBody.includes('window.novaPurWaiting = waiting'));
  ck('Owner 2026-12-02: no duplicate WhatsApp item in ⋯ or More sheet (#novaWaBtn is the one place)', !allBody.includes("ux-wa-item") && allBody.includes('novaWaBtn'));
}

// rcv42 (owner 2026-12-01 «اعمل كله» + «اعمل المناسب»)
{
  const allBody = Object.values(A).map(v => v.body).join('\n');
  ck('rcv42: top tab reads «الحسابات»', /data-page="reports"[^>]*>الحسابات</.test(ix));
  ck('rcv42: accounts rail sections exp/sup/inc/swap + tool redirect', allBody.includes("novaExpensesSection: 'exp'") && allBody.includes("['inc',"));
  ck('rcv42: one period control (novaPerRangeBtn, novaRepRange, «تاريخ»)', allBody.includes('window.novaPerRangeBtn = perRangeBtn') && allBody.includes('window.novaRepRange = function') && allBody.includes("T('تاريخ', 'Date')"));
  ck('rcv42: period pills are only اليوم · الشهر', allBody.includes("[['day', T('اليوم', 'Today')], ['month', T('الشهر', 'Month')]].forEach"));
  ck('rcv42: invoices pills الكل · اليوم · الشهر + date button', allBody.includes("<span data-inv-range></span>"));
  ck('rcv42: profit follows the page period', allBody.includes("var p = window.__novaRepPeriod || 'day';"));
  ck('rcv42: returns parsed once (memo)', allBody.includes("novaMemo('retLS', retParse, [RKEY])"));
  ck('rcv42: settings «البيع والعروض» + «النسخ الاحتياطي» sections', allBody.includes("'البيع والعروض'") && allBody.includes("'النسخ الاحتياطي'"));
  ck('rcv42: app-wide «انتقل» search group', allBody.includes("['انتقل', 'Go to']") || allBody.includes("go:['انتقل','Go to']") || allBody.includes("go: ['انتقل', 'Go to']"));
}

// UX-HIG (uxhig1)
{
  const allBody = Object.values(A).map(v => v.body).join('\n');
  ck('UX-HIG: stylesheet linked in <head>', /<link rel="stylesheet" id="UX_HIG" href="\/assets\/app-599-ux-hig\.[0-9a-f]+\.css">\n<\/head>/.test(ix));
  ck('UX-HIG: 44px touch targets on coarse pointers', allBody.includes('--hig-hit:44px') && allBody.includes('@media (pointer:coarse)'));
  ck('UX-HIG: refresh button hidden, «تحديث التطبيق والأسعار» in «⋯»', allBody.includes('#btnRefreshApp:not(#hg0#hg1#hg2#hg3#hg4){display:none!important}') && allBody.includes("id: 'higMoreRefresh'"));
  ck('UX-HIG: quiet auto-update only when safe', allBody.includes("sw.addEventListener('controllerchange'") && allBody.includes('window.novaCartItems().length) return false'));
  ck('UX-HIG: sale rail summary card', allBody.includes("card.id = 'higRailSummary'"));
  ck('UX-HIG: upright tablet logo block no longer pushes the tabs off screen', allBody.includes('@media (min-width:781px) and (max-width:899px)'));
  ck('UX-HIG: stock English names isolated (symbol/digit start)', allBody.includes("[^()\\u0600-\\u06FF]*[A-Za-z][^()\\u0600-\\u06FF]*"));
}

// Local Worker fetch check
{
  const dir2 = mkdtempSync(join(tmpdir(), 'uxhig1-run-')), file = join(dir2, 'worker.mjs');
  writeFileSync(file, art);
  const mod = await import(pathToFileURL(file).href);
  const ctx = { waitUntil() {}, passThroughOnException() {} };
  const get = async (path) => { const r = await mod.default.fetch(new Request('https://x.test' + path), {}, ctx); return { s: r.status, t: r.headers.get('content-type') || '', b: await r.text() }; };
  const home = await get('/'); ck('GET / serves the app shell', home.s === 200 && /html/.test(home.t) && home.b === ix, home.s + ' ' + home.t);
  const splitAsset = await get('/' + tags[0].file); ck('GET split asset serves immutable file', splitAsset.s === 200 && splitAsset.b === readFileSync(join(ROOT, tags[0].file), 'utf8'));
  const pu = await get('/purchases'); ck('GET /purchases is 200 HTML with btnQuickTheme', pu.s === 200 && /html/.test(pu.t) && pu.b.includes('btnQuickTheme'), pu.s + ' ' + pu.t);
  const emRaw = readFileSync(join(ROOT, 'emergency-sales.html'), 'utf8');
  const em1 = await get('/emergency-sales'), em2 = await get('/emergency-sales.html');
  ck('GET /emergency-sales and /emergency-sales.html both match repo file', em1.s === 200 && em2.s === 200 && em1.b === emRaw && em2.b === emRaw, em1.s + ' ' + em2.s);
  rmSync(dir2, { recursive: true });
}

if (fail) { console.log('FAILED ' + fail); process.exit(1); } console.log('ALL PASS');
