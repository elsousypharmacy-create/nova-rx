// Jobs batch 4 #4 + DESIGN-SYSTEM «فعل الفلوس مرة واحدة»: «مرتجع» is a money button. Whatever row/column it sits in,
// double press on «مرتجع» + double press on «تأكيد المرتجع» + extra clicks + Enter, offline, then refresh and press again
// = exactly ONE return; the stock comes back once and the drawer drops once (by the refund).
// Fake data only; every non-GET and non-local request is aborted. Usage: node tests/ux/return-once.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p === '/') p = '/index.html';
  const f = path.resolve(ROOT, '.' + p);
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const now = Date.now(), OPENED = now - 3 * 3600e3, KEY = 'RET-ONCE-A';
const SALE = { id: 'S-RET-1', number: 'S-000901', at: new Date(now - 30 * 6e4).toISOString(), customer: '', payment: 'cash', status: 'final', tenders: [{ method: 'cash', amount: 100 }],
  subtotal: 100, discount: 0, vat: 0, total: 100, collected: 100, received: 100, change: 0,
  lines: [{ name: 'صنف تجريبي للمرتجع', barcode: KEY, unit: 'box', price: 50, qty: 2, discount: 0, unitFactor: 1, lots: [{ lot: 'L1', expiry: '2028-01-01', qty: 2, cost: 20 }] }] };
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
try {
  for (const [w, h] of [[1366, 768], [390, 844]]) {
    const tag = w + 'x' + h, desk = w > 800;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: !desk });
    await ctx.route('**/*', r => { const q = r.request(); return q.method() === 'GET' && q.url().startsWith(BASE) ? r.continue() : r.abort(); });
    await ctx.addInitScript(([s, at, key]) => {
      if (!sessionStorage.getItem('once')) {
        localStorage.clear(); sessionStorage.setItem('once', '1');
        localStorage.setItem('nova-rx-sales-v1', JSON.stringify([s]));
        localStorage.setItem('nova-rx-lots-v1', JSON.stringify([{ key, lot: 'L1', expiry: '2028-01-01', qty: 10, cost: 20, location: '' }]));
        localStorage.setItem('nova-rx-shift-v1', JSON.stringify({ float: 100, openedAt: at, openedBy: 'تجربة' }));
      }
      localStorage.setItem('nova-rx-language', 'ar'); window.print = () => {};
    }, [SALE, OPENED, KEY]);
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    const toInvoices = async () => {
      await page.waitForFunction(() => window.novaSwitchPage && window.novaSales && window.novaStock && window.novaDrawerExpected);
      await page.evaluate(() => { window.__novaInvPer = 'all'; window.novaSwitchPage('invoices'); });
      await page.waitForSelector('[data-return="S-RET-1"],[data-return-done="S-RET-1"]', { state: 'attached' }); await page.waitForTimeout(300);
    };
    const snap = () => page.evaluate(k => ({ rets: window.novaSales.returns().filter(r => r.saleId === 'S-RET-1').length, stock: window.novaStock.available(k), drawer: window.novaDrawerExpected().expected }), KEY);
    await page.goto(BASE, { waitUntil: 'load' }); await toInvoices();
    const s0 = await snap();
    ok(s0.rets === 0 && Number.isFinite(s0.stock) && Number.isFinite(s0.drawer), `${tag} start: ${JSON.stringify(s0)}`);
    // offline: double press «مرتجع», then quantity 1 + reason, double press «تأكيد» + 2 more clicks + Enter
    await ctx.setOffline(true);
    const retBtn = page.locator('[data-return="S-RET-1"]');
    await retBtn.scrollIntoViewIfNeeded(); await retBtn.dblclick();
    await page.waitForTimeout(150);
    const dlgs = await page.locator('.nova-return-overlay').count();
    ok(dlgs <= 1, `${tag} double press on «مرتجع» opens ${dlgs} return dialog (never two)`);   // desktop: the 2nd press lands on the backdrop and closes it
    if (!dlgs) await retBtn.click();
    await page.locator('.nova-return-overlay [data-ret-idx]').last().fill('1');
    await page.locator('.nova-return-overlay [data-ret-chip]').last().click();
    await page.locator('.nova-return-overlay #novaRetOk').last().dblclick().catch(() => {});
    await page.evaluate(() => document.querySelectorAll('#novaRetOk').forEach(b => { b.click(); b.click(); }));
    await page.evaluate(() => { const r = document.getElementById('novaRetReason'); if (r) r.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
    await page.waitForTimeout(300);
    const s1 = await snap();
    ok(s1.rets === 1, `${tag} offline double press + clicks + Enter = ${s1.rets} return`);
    ok(await page.locator('.nova-return-overlay').count() === 0, `${tag} no return dialog left open`);
    ok(Math.abs(s1.stock - s0.stock - 1) < 1e-9, `${tag} stock moves once: ${s0.stock} → ${s1.stock}`);
    ok(Math.abs(s0.drawer - s1.drawer - 50) < 0.005, `${tag} drawer drops once by the refund: ${s0.drawer} → ${s1.drawer}`);
    const outbox = await page.evaluate(() => { let a = []; try { a = JSON.parse(localStorage.getItem('nova.outbox') || '[]'); } catch (e) {} return (Array.isArray(a) ? a : []).filter(x => /ret|return/i.test(JSON.stringify(x).slice(0, 200))).length; });
    ok(outbox <= 1, `${tag} at most one queued sync entry for the return (${outbox})`);
    // refresh (back online), press «مرتجع» again and close without confirming: still one return, nothing moved again
    await ctx.setOffline(false);
    await page.reload({ waitUntil: 'load' }); await toInvoices();
    const s2 = await snap();
    ok(s2.rets === 1 && Math.abs(s2.stock - s1.stock) < 1e-9 && Math.abs(s2.drawer - s1.drawer) < 0.005, `${tag} after refresh: ${JSON.stringify(s2)}`);
    await page.locator('[data-return="S-RET-1"]').click(); await page.waitForTimeout(150);
    await page.evaluate(() => { const b = document.getElementById('novaRetCancel'); if (b) b.click(); });
    await page.waitForTimeout(150);
    ok((await snap()).rets === 1, `${tag} after refresh, opening and closing «مرتجع» adds nothing`);
    ok(errs.length === 0, `${tag} no page errors ${errs.join(' | ')}`);
    await ctx.close();
  }
} finally { await browser.close(); server.close(); }
if (fail) { console.log('FAILED ' + fail); process.exit(1); }
console.log('ALL PASS');
