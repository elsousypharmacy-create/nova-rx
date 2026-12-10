// DLV-SIZE (owner 2026-12-10 «طبط مقاسات المربعات»): the «التوصيل» page sits on the sale-bar grid — rail 280px with 247px
// content, 8px gaps, white 14px cards on #f2f2f7, filters as one card, 48px head, and every order's amount on one line.
// Fake board data only (routed), never the server. Usage: node tests/ux/delivery-sizes.mjs
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = http.createServer((req, res) => { let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p === '/') p = '/index.html'; const f = path.resolve(ROOT, '.' + p);
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404).end('nf'); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const now = Math.floor(Date.now() / 1000);
const job = (id, status, customer, invoiceNo, collect, ago, driverId) => ({ id, status, customer, invoiceNo, phone: '01012345678', address: 'شارع الجمهورية', collect, collected: collect,
  createdAt: now - ago * 60, readyAt: now - (ago - 5) * 60, pickedAt: now - (ago - 10) * 60, doneAt: now - 300, driverId, deliveryWindowLabel: 'في أسرع وقت' });
const board = { ok: true, now, kpis: { today: 5, ready: 1, out: 1, delivered: 1, late: 0, failed: 1, preparing: 1, custody: 44500, avgMin: 27 },
  jobs: [job('j1', 'preparing', 'عميل ١', '1', 18500, 6), job('j2', 'ready', 'عميل ٢', '2', 0, 22), job('j3', 'out', 'عميل ٣', '3', 32000, 40, 'd1'), job('j4', 'failed', 'عميل ٤', '4', 29500, 70, 'd1')],
  drivers: [{ id: 'd1', name: 'طيار', active: true, active_jobs: 1, custody: { outstanding: 44500 }, doneToday: 3, avgMin: 24 }], requests: [] };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
try {
  for (const [w, h] of [[1920, 937], [1366, 768]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'ar-EG', serviceWorkers: 'block' });
    await ctx.route('**/*', r => { const u = r.request().url();
      if (u.includes('/api/v1/dlv/board')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(board) });
      if (u.startsWith(BASE) || u.startsWith('data:')) return r.continue();
      return u.includes('/api/') ? r.fulfill({ status: 404, contentType: 'application/json', body: '{"ok":false,"code":"NOT_FOUND"}' }) : r.abort(); });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE + 'index.html#sale'); await page.waitForFunction(() => window.__nx602);
    const sale = await page.evaluate(() => { const r = document.getElementById('nxSaleBar').getBoundingClientRect(), c = document.querySelector('#nxSaleBar .tot-row.grand-total').getBoundingClientRect(); return { w: Math.round(r.width), cx: Math.round(c.x), cw: Math.round(c.width) }; });
    await page.locator('#novaDlvTab').click(); await page.waitForSelector('.nova-dlv .dlv-job');
    const m = await page.evaluate(() => { const q = s => document.querySelector('.nova-dlv ' + s), R = e => e.getBoundingClientRect(), cs = e => getComputedStyle(e);
      return { rail: Math.round(R(q('.dlv-rail')).width), cust: [Math.round(R(q('.dlv-cust')).x), Math.round(R(q('.dlv-cust')).width)], head: Math.round(R(q('.dlv-head')).height),
        money: [...document.querySelectorAll('.nova-dlv .dlv-job-money')].map(e => Math.round(R(e).x)), jobR: cs(q('.dlv-job')).borderTopLeftRadius, jobBg: cs(q('.dlv-job')).backgroundColor,
        railBg: cs(q('.dlv-rail')).backgroundColor, filtersBg: cs(q('.dlv-filters')).backgroundColor, filtersR: cs(q('.dlv-filters')).borderTopLeftRadius,
        kpiBg: cs(q('.dlv-kpi')).backgroundColor, overflow: document.documentElement.scrollWidth > innerWidth }; });
    const L = `${w}:`;
    assert.equal(m.rail, sale.w, `${L} rail as wide as the sale bar`);
    assert.ok(Math.abs(m.cust[0] - sale.cx) <= 1 && m.cust[1] === sale.cw, `${L} rail cards on the sale bar's content column ${m.cust} vs ${sale.cx},${sale.cw}`); // the sale bar stops 1px short of the screen edge
    assert.equal(m.head, 48, `${L} head = search height`);
    assert.equal(new Set(m.money).size, 1, `${L} every amount on one line ${m.money}`);
    assert.equal(m.jobR, '14px'); assert.equal(m.filtersR, '14px');
    assert.equal(m.railBg, 'rgb(242, 242, 247)'); for (const k of ['jobBg', 'filtersBg', 'kpiBg']) assert.equal(m[k], 'rgb(255, 255, 255)', `${L} ${k} white`);
    assert.ok(!m.overflow, `${L} no sideways scroll`); assert.deepEqual(errors, []);
    if (w === 1366) await page.waitForFunction(() => { const s = document.getElementById('novaSplash'); return !s || !s.getClientRects().length || getComputedStyle(s).opacity === '0'; }, null, { timeout: 15000 }).catch(() => {}), await page.screenshot({ path: path.join(ROOT, 'reports', 'delivery-sizes-1366.png') });
    console.log(`  ok ${w}: rail ${m.rail}, cards x${m.cust[0]} w${m.cust[1]}, amounts at x${m.money[0]}`);
    await ctx.close();
  }
  console.log('PASS delivery-sizes');
} finally { await browser.close(); server.close(); }
