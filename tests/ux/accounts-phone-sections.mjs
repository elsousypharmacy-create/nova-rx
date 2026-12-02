// Jobs batch 4 #5: «الحسابات» on a 390px phone = the 8 sections as a vertical list (was a horizontal strip, «المصروفات» at x=-236).
// Asserts: all 8 tabs inside the viewport at 390 (no horizontal scroll, none at x<0); desktop 1366 rail unchanged (column, 8 rows).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import { chromium } from 'playwright';
const ROOT = process.env.NOVA_TEST_ROOT ? path.resolve(process.env.NOVA_TEST_ROOT) : process.cwd();
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname), fp = path.resolve(ROOT, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!fp.startsWith(ROOT + path.sep) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(fp).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`, snapshot = fs.readFileSync(path.join(ROOT, 'data/emergency-stock.json'), 'utf8');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
async function rows(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'ar-EG', serviceWorkers: 'block', hasTouch: w < 800, isMobile: w < 800 });
  await ctx.route('**/*', r => { const q = r.request(), u = q.url(); if (u.includes('/emergency/stock.json')) return r.fulfill({ status: 200, contentType: 'application/json', body: snapshot }); if (q.method() !== 'GET' && q.method() !== 'HEAD') return r.abort(); return u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
  const page = await ctx.newPage(), errs = []; page.on('pageerror', e => errs.push(String(e.message || e)));
  await page.addInitScript(() => { window.NOVA_STOCK_PROBE = true; window.print = () => {}; try { localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-rx-onboarding-done', '1'); localStorage.setItem('nova-rx-theme', 'light'); } catch {} });
  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaSales && window.novaStock, null, { timeout: 30000 });
  await page.evaluate(() => window.novaSwitchPage('reports')); await page.waitForSelector('.rep-secs > .nx-item'); await page.waitForTimeout(400);
  const o = await page.evaluate(() => ({ iw: innerWidth, sw: document.documentElement.scrollWidth, items: [...document.querySelectorAll('.rep-secs > .nx-item')].map(b => { const r = b.getBoundingClientRect(), cs = getComputedStyle(b); return { t: b.textContent.trim(), x: r.x, r: r.right, y: r.y, w: r.width, h: r.height, fw: cs.fontWeight, color: cs.color, icoColor: b.querySelector('svg') ? getComputedStyle(b.querySelector('svg')).color : '' }; }) }));
  // tapping «المصروفات» without any scroll opens the expenses section
  if (w <= 800) { await page.locator('.rep-secs > .nx-item[data-rsec=exp]').click(); await page.waitForTimeout(300); o.rsec = await page.evaluate(() => document.getElementById('novaPageView').dataset.rsec); }
  assert.deepEqual(errs, [], 'no page errors'); await ctx.close(); return o;
}
try {
  for (const [w, h] of [[390, 844], [412, 915], [768, 1024]]) {
    const m = await rows(w, h);
    assert.equal(m.items.length, 8, `${w}: eight section tabs`);
    for (const i of m.items) { assert.ok(i.x >= 0 && i.r <= m.iw + 0.5, `${w} tab «${i.t}» inside the viewport (x=${i.x}, right=${i.r})`); assert.ok(i.h >= 44, `${w} tap target >= 44px`); assert.equal(Number(i.fw), 600, `${w} fontWeight 600 (got ${i.fw})`); assert.equal(i.icoColor, i.color, `${w} icon inherits button color`); }
    assert.ok(m.sw <= m.iw, `${w}: no horizontal page scroll`); assert.equal(new Set(m.items.map(i => Math.round(i.y))).size, 8, `${w}: one row per tab (vertical list)`);
    assert.equal(m.rsec, 'exp', `${w}: tapping «المصروفات» (no scroll) switches the section`);
  }
  const d = await rows(1366, 768);
  assert.equal(d.items.length, 8); assert.equal(new Set(d.items.map(i => Math.round(i.y))).size, 8, 'desktop rail still one column of 8 rows'); assert.ok(d.items.every(i => i.x > 1000 && i.w > 200), 'desktop rail still on the right, wide');
  console.log('accounts-phone-sections PASS');
} finally { await browser.close(); server.close(); }
