// M7 item1: mixed Arabic + Latin/digit drug names keep their brackets/stars in place (bidi).
// Every name element is dir=auto (or unicode-bidi:plaintext), the first logical character sits at the
// paragraph's start edge, and the Latin part of "عربي (LATIN)" is an LTR isolate. Fake catalog, non-GET blocked.
// Run: serve the repo on 127.0.0.1:8765, then CHROME_PATH=... node tests/ui-bidi-names-browser.mjs
let pw; try { pw = await import('@playwright/test'); } catch { pw = await import(process.env.PW_PATH || 'playwright'); }
const chromium = pw.chromium || pw.default.chromium;
import assert from 'node:assert/strict';
const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8765/', origin = new URL(BASE).origin;
const items = [
  { code: '90000001', namear: '*تستكال 600+د+معادن 60حبة', nameen: '*TESTCAL 600+D+MINERALS 60TAB', price: 150 },
  { code: '90000002', namear: '012345مكج', nameen: '012345MKJ', price: 114 },
  { code: '90000003', namear: '(تجربة بيبي(5*5', price: 120 },
  ...Array.from({ length: 60 }, (_, i) => ({ code: String(91000000 + i), namear: 'صنف تجريبي ' + i, nameen: 'FAKE ITEM ' + i, price: 10 + i })),
];
const body = JSON.stringify({ source: 'STOCK LIVE', exportedAt: '2026-12-01T00:00:00Z', items });
// Runs in the page: checks one name element.
const probe = (el) => {
  const cs = getComputedStyle(el), txt = el.textContent.trim();
  const auto = el.getAttribute('dir') === 'auto' || cs.unicodeBidi === 'plaintext';
  const chars = []; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) for (let i = 0; i < n.data.length; i++) { if (!n.data[i].trim()) continue; const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); if (b.width) chars.push({ c: n.data[i], b, n }); }
  // Logical start = the chars up to and incl. the first strong letter; they must sit at the paragraph's start edge
  // (right of that letter for RTL, left of it for LTR) — a flipped name puts a leading "(" / "*" / digits on the wrong side.
  const k = chars.findIndex((x) => /[A-Za-z؀-ۿ]/.test(x.c)), L = chars[k], rtl = /[؀-ۿ]/.test(L.c);
  const lead = chars.slice(0, k), line = chars.filter((x) => Math.abs(x.b.top - L.b.top) < 4);
  const atStart = lead.every((x) => (rtl ? x.b.left >= L.b.right - 0.5 : x.b.right <= L.b.left + 0.5)) && (rtl ? L.b.right >= Math.max(...line.filter((x) => !lead.includes(x)).map((x) => x.b.right)) - 1 : L.b.left <= Math.min(...line.filter((x) => !lead.includes(x)).map((x) => x.b.left)) + 1);
  const iso = el.querySelector('bdi[dir=ltr]');
  let latinOk = true;
  if (iso) { const ic = chars.filter((x) => iso.contains(x.n.parentNode) || iso === x.n.parentNode); const open = ic[0], rest = ic.slice(1); latinOk = open.c === '(' && rest.every((x) => x.b.left >= open.b.left - 0.5 || Math.abs(x.b.top - open.b.top) > 4) && ic[ic.length - 1].c === ')'; }
  return { txt, auto, atStart, iso: !!iso, latinOk };
};
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
let writes = 0;
const check = (where, r, needIso) => {
  assert.ok(r, where + ': name element found');
  assert.ok(r.auto, where + ': dir=auto / unicode-bidi plaintext — ' + r.txt);
  assert.ok(r.atStart, where + ': first logical char at paragraph start — ' + r.txt);
  if (needIso) { assert.ok(r.iso, where + ': Latin part isolated LTR — ' + r.txt); assert.ok(r.latinOk, where + ': "(" leftmost and ")" last in Latin part — ' + r.txt); }
};
for (const [vw, vh] of [[1366, 768], [375, 812]]) {
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => { const q = r.request(), u = q.url(); if (u.includes('/emergency/stock.json')) return r.fulfill({ status: 200, contentType: 'application/json', body }); if (q.method() !== 'GET' && q.method() !== 'HEAD') { writes++; return r.abort(); } return u.startsWith(origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
  const page = await ctx.newPage();
  await page.addInitScript(() => { window.NOVA_STOCK_PROBE = true; try { localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova.delivery.on', '0'); } catch {} });
  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE', null, { timeout: 60000 });
  for (const s of ['#btnDismissHelp', '#novaHintHide']) await page.locator(s).click({ timeout: 500 }).catch(() => {});
  // Sale search results + cart rows
  const q = page.locator('#mainSearchInput');
  for (const [s, code] of [['TESTCAL', '90000001'], ['012345', '90000002'], ['تجربة بيبي', '90000003']]) {
    await q.click(); await q.fill(''); await q.type(s); await page.waitForSelector('.sugg-primary');
    const r = await page.evaluate((p) => (0, eval)(p)(document.querySelector('.sugg-primary')), '(' + probe + ')');
    check(vw + ' sale search ' + s, r, code !== '90000003');
    await page.keyboard.press('Enter'); await page.waitForSelector(`#invoiceTableBody tr[data-id="${code}"] .item-title`);
    const c = await page.evaluate(([p, id]) => (0, eval)(p)(document.querySelector(`#invoiceTableBody tr[data-id="${id}"] .item-title`)), ['(' + probe + ')', code]);
    check(vw + ' cart ' + s, c, code !== '90000003');
  }
  // Stock table (desktop rows / mobile cards share the markup)
  await page.evaluate(() => window.novaSwitchPage('products'));
  for (const [s, iso] of [['TESTCAL', true], ['مكج', true], ['تجربة بيبي', false]]) {
    await page.fill('#novaFilter', s); await page.waitForFunction(() => document.querySelectorAll('#novaPageView .pc-name').length === 1);
    const r = await page.evaluate((p) => (0, eval)(p)(document.querySelector('#novaPageView .pc-name .nova-product-full-name')), '(' + probe + ')');
    check(vw + ' stock ' + s, r, iso);
  }
  // Orders (/purchases): suggestion rows + needs rows
  await page.goto(origin + '/purchases.html', { waitUntil: 'load' });
  const ps = page.locator('#needsSearchInput');
  await ps.waitFor({ state: 'visible' });
  for (const s of ['TESTCAL', '(تجربة بيبي']) {
    await ps.fill(''); await ps.type(s); await page.waitForSelector('#needsSearchDropdown .needs-dd-o b');
    check(vw + ' orders suggestion ' + s, await page.evaluate((p) => (0, eval)(p)(document.querySelector('#needsSearchDropdown .needs-dd-o b')), '(' + probe + ')'), false);
    await page.keyboard.press('Enter');
  }
  await page.waitForFunction(() => document.querySelectorAll('.needs-row .needs-name').length >= 2);
  for (const r of await page.evaluate((p) => [...document.querySelectorAll('.needs-row .needs-name')].map((e) => (0, eval)(p)(e)), '(' + probe + ')')) check(vw + ' orders row', r, false);
  await ctx.close();
}
assert.equal(writes, 0, 'no non-GET requests');
await browser.close();
console.log('ok ui-bidi-names');
