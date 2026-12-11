// PHASE0 (11 Dec 2026): invoices list on the counter computer (1366x768 and 1440x900).
// Before: the returns cell (96px) broke «20.00 ج.م» over two lines and cut the badge and «سجل المرتجعات»;
// the action cell (156px) pushed its second button («نسخة») outside the table, so it was clipped at the left edge.
// Checks, per size: no horizontal scroll in the table, every action button fully inside the table's visible box,
// the returned amount on one line, the «سجل المرتجعات» summary on one line, and no page errors.
// Runs from tests/ui-invoice-search.mjs (CI «Playwright POS smoke»). In CI it prints the 1366 screenshot as a
// base64 JPEG between PHASE0-SHOT markers, because the CI artifact host is not reachable from the review session.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const BASE = process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/';
const OUT = 'test-results/phase0'; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const fails = [];
try {
  for (const [w, h] of [[1366, 768], [1440, 900]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'ar-EG', serviceWorkers: 'block' });
    await ctx.route('**/*', r => r.request().url().startsWith(new URL(BASE).origin) ? r.continue() : r.abort());
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(String(e && e.stack || e)));
    await page.addInitScript(() => { try { if (!sessionStorage.getItem('p0')) { localStorage.clear(); sessionStorage.setItem('p0', '1'); } localStorage.setItem('nova-rx-language', 'ar'); } catch {} });
    await page.goto(BASE + 'index.html#sale');
    await page.waitForFunction(() => window.novaSales && window.novaSwitchPage && window.novaCatalog && window.novaCatalog.source);
    await page.waitForTimeout(600);
    await page.evaluate(() => {
      const now = Date.now();
      for (let i = 1; i <= 6; i++) {
        window.novaSales.add({ id: 'p0-' + i, number: 'S-80' + i, customer: '', at: new Date(now - i * 60000).toISOString(), payment: i % 2 ? 'cash' : 'card', lines: [{ name: 'صنف اختبار طويل الاسم ' + i, qty: 2, price: 125.5, productId: 'x' + i }], subtotal: 251, total: 251 }, { skipSync: true });
        const s = window.novaSales.list().find(x => x.id === 'p0-' + i);
        // 1-2 fully returned, 3-4 partly returned, 5-6 no return: every state of the returns and action cells
        if (s && i <= 4) window.novaSales.addReturn(s, { 0: i <= 2 ? 2 : 1 }, 'اختبار');
      }
    });
    await page.evaluate(() => window.novaSwitchPage('invoices'));
    await page.waitForSelector('#novaInvRows tr.nova-invoice-row');
    await page.waitForTimeout(500);
    const tag = w + 'x' + h;
    const shot = OUT + '/invoices-' + tag + '.jpg';
    await page.screenshot({ path: shot, type: 'jpeg', quality: 55 });
    const m = await page.evaluate(() => {
      const scroller = document.querySelector('.nova-inv-panel > div');
      const sr = scroller.getBoundingClientRect();
      const rows = [...document.querySelectorAll('#novaInvRows tr.nova-invoice-row')];
      const out = { overflowX: scroller.scrollWidth - scroller.clientWidth, rows: rows.length, clipped: [], wrappedAmount: [], wrappedHistory: [], cutNumber: [] };
      rows.forEach((tr, k) => {
        const nb = tr.querySelector('.nova-invoice-number');
        if (nb && nb.scrollWidth > nb.clientWidth + 1) out.cutNumber.push(k + ':' + nb.textContent.trim());
        const cu = tr.querySelector('td[data-label="العميل"]');
        if (cu && /نقدي/.test(cu.textContent) && cu.scrollWidth > cu.clientWidth + 1) out.cutNumber.push(k + ': customer ' + cu.textContent.trim());
        tr.querySelectorAll('td.nova-actions button').forEach(b => {
          const r = b.getBoundingClientRect();
          if (r.left < sr.left - 0.5 || r.right > sr.right + 0.5) out.clipped.push(k + ':' + b.textContent.trim() + ' [' + Math.round(r.left) + ',' + Math.round(r.right) + '] in [' + Math.round(sr.left) + ',' + Math.round(sr.right) + ']');
        });
        const cell = tr.querySelector('td[data-label="المرتجع"]');
        const t = cell && [...cell.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
        if (t && /\d/.test(t.textContent)) { const rg = document.createRange(); rg.selectNodeContents(t); const lines = new Set([...rg.getClientRects()].map(r => Math.round(r.top))); if (lines.size > 1) out.wrappedAmount.push(k + ':' + t.textContent.trim()); }
        const sum = cell && cell.querySelector('.nova-ret-history > summary');
        if (sum) { const rg = document.createRange(); rg.selectNodeContents(sum); const lines = new Set([...rg.getClientRects()].map(r => Math.round(r.top))); if (lines.size > 1 || sum.scrollWidth > sum.clientWidth + 1) out.wrappedHistory.push(k); }
      });
      return out;
    });
    console.log('  [' + tag + '] ' + JSON.stringify(m));
    const check = (name, fn) => { try { fn(); console.log('  ok  ' + tag + ' ' + name); } catch (e) { fails.push(tag + ' ' + name); console.log('  FAIL ' + tag + ' ' + name + ': ' + e.message); } };
    check('six invoices listed', () => assert.ok(m.rows >= 6, String(m.rows)));
    check('no sideways scroll in the invoices table', () => assert.ok(m.overflowX <= 1, String(m.overflowX)));
    check('every action button fully visible', () => assert.deepEqual(m.clipped, []));
    check('the invoice number and «عميل نقدي» are shown whole, not cut with dots', () => assert.deepEqual(m.cutNumber, []));
    check('returned amount on one line', () => assert.deepEqual(m.wrappedAmount, []));
    check('«سجل المرتجعات» on one line', () => assert.deepEqual(m.wrappedHistory, []));
    check('no page errors', () => assert.deepEqual(errors, []));
    if (process.env.CI && w === 1366) console.log('PHASE0-SHOT ' + tag + ' BEGIN\n' + fs.readFileSync(shot).toString('base64') + '\nPHASE0-SHOT ' + tag + ' END');
    await ctx.close();
  }
  if (fails.length) throw new Error('phase0-invoices-layout failed: ' + fails.join(' | '));
  console.log('phase0-invoices-layout passed');
} finally { await browser.close(); }
