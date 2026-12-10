// Jobs batch 4 #1 + DESIGN-SYSTEM «فعل الفلوس مرة واحدة»: «تقفيل الوردية» moved into the side column (green, bottom of the rail).
// The moved button must still close ONCE: double press + extra clicks + Enter, offline, then refresh = exactly one closing,
// and «المتوقع في الدرج» is the same number novaDrawerExpected() gives (unchanged by the move).
// Fake data only; every non-GET and non-local request is aborted. Usage: node tests/ux/shift-close-once.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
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
const now = Date.now(), OPENED = now - 3 * 3600e3;
const sale = (i, pay, total) => ({ id: 'S-ONCE-' + i, number: String(i), at: new Date(now - i * 6e4).toISOString(), customer: '', payment: pay, status: 'final', tenders: [{ method: pay, amount: total }], subtotal: total, discount: 0, vat: 0, total, collected: total, received: total, change: 0, lines: [{ name: 'صنف تجريبي', barcode: String(i), unit: 'box', price: total, qty: 1, discount: 0 }] });
const SALES = [sale(1, 'cash', 45.5), sale(2, 'card', 120), sale(3, 'cash', 22.25)];
const DRAWER = (100 + 45.5 + 22.25).toFixed(2);   // float + cash sales of this shift
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
try {
  for (const [w, h] of [[1366, 768], [390, 844]]) {
    const tag = w + 'x' + h, desk = w > 800;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: !desk });
    await ctx.route('**/*', r => { const q = r.request(); return q.method() === 'GET' && q.url().startsWith(BASE) ? r.continue() : r.abort(); });
    await ctx.addInitScript(([s, at]) => {
      if (!sessionStorage.getItem('once')) { localStorage.clear(); sessionStorage.setItem('once', '1'); localStorage.setItem('nova-rx-sales-v1', JSON.stringify(s)); localStorage.setItem('nova-rx-shift-v1', JSON.stringify({ float: 100, openedAt: at, openedBy: 'تجربة' })); }
      localStorage.setItem('nova-rx-language', 'ar'); window.print = () => {};
    }, [SALES, OPENED]);
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    const toShift = async () => {
      await page.waitForFunction(() => window.novaSwitchPage && window.novaDrawerExpected);
      await page.evaluate(() => window.novaSwitchPage('reports', 'shift'));
      await page.waitForSelector('#novaShiftExpected', { state: 'attached' }); await page.waitForTimeout(400);
    };
    const closings = () => page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1') || '[]').length);
    await page.goto(BASE, { waitUntil: 'load' }); await toShift();
    // the drawer number is the shared one, unchanged
    const dr = await page.evaluate(() => [document.getElementById('novaShiftExpected').dataset.amount, window.novaDrawerExpected().expected.toFixed(2)]);
    ok(dr[0] === DRAWER && dr[1] === DRAWER, `${tag} «المتوقع في الدرج» ${dr[0]} = novaDrawerExpected ${dr[1]} = ${DRAWER}`);
    if (desk) {
      ok(await page.locator('#novaPageView > .nx-rail .nx-acts #novaShiftDo').isVisible(), `${tag} the green «تقفيل الوردية» is the one button at the bottom of the side column`);
      ok(/تقفيل الوردية/.test(await page.locator('#novaShiftDo').innerText()), `${tag} wording «تقفيل»`);
      ok(await page.locator('#novaPageView .nova-shift-acts #novaShiftDo').count() === 0, `${tag} no second close button left in the middle card`);
    }
    // offline, then: counted cash + double press + two more clicks + Enter = one closing
    await ctx.setOffline(true);
    await page.locator('#novaShiftCount').fill('160');
    await page.locator('#novaShiftDo').dblclick();
    await page.evaluate(() => { const b = document.getElementById('novaShiftDo'); b.click(); b.click(); });
    await page.locator('#novaShiftCount').press('Enter').catch(() => {});
    await page.waitForTimeout(300);
    const recs = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1') || '[]'));
    ok(recs.length === 1, `${tag} offline double press + clicks + Enter = ${recs.length} closing`);
    if (desk) {   // QA (Hamilton): after an in-page close the column rebuilds — status + ONE green «افتح» at its bottom, no count/expense rows
      await page.waitForTimeout(900); await page.evaluate(() => window.dispatchEvent(new Event('nova-archive-loaded')));   // a real redraw trigger
      await page.waitForTimeout(1700);   // ≥2.5 s after the close (accounting review): the summary, «افتح وردية جديدة» and print stay
      const sm = await page.evaluate(() => { const s = document.getElementById('novaShiftSummary'), t = s && s.offsetParent ? s.innerText : '', g = document.querySelector('.nx-rail .nx-acts .btn-primary'), p = document.getElementById('novaShiftPrintAfter');
        return { t, rail: g && g.offsetParent ? g.innerText.trim() : '', print: !!(p && p.offsetParent) }; });
      ok(/رصيد الافتتاح\s*100\.00/.test(sm.t) && /المتوقع في الدرج\s*167\.75/.test(sm.t) && /النقدي المعدود\s*160\.00/.test(sm.t) && /الفرق\s*-7\.75/.test(sm.t) && /تقفيل/.test(sm.t), `${tag} 2.5 s after close + redraw: summary shows opening, expected, counted, diff`);
      await page.click('#novaShiftPrintAfter'); await page.waitForTimeout(500);   // after-close print opens the shift report with the closing's numbers
      const rp = await page.evaluate(() => { const m = document.getElementById('novaDayReportModal'); return m ? m.textContent : ''; });
      ok(/167\.75/.test(rp) && /160\.00/.test(rp), `${tag} after-close «طباعة تقرير الوردية» opens the report (expected 167.75, counted 160) ${rp.length}`);
      await page.keyboard.press('Escape');
      ok(sm.rail === 'افتح وردية جديدة' && sm.print, `${tag} column button «${sm.rail}», print visible ${sm.print}`);
      const r = await page.evaluate(() => ({ st: document.querySelector('.nx-rail .nx-sum b').innerText.trim(), rows: [...document.querySelectorAll('.nx-rail :is([data-shift-go],#novaShiftExpGo)')].length,
        greens: [...document.querySelectorAll('#novaPageView .btn-primary')].filter(b => b.offsetParent).map(b => b.id + (b.closest('.nx-acts') ? '@rail' : '')), dlg: document.querySelectorAll('.nova-shift-modal').length }));
      ok(r.st === 'مقفولة' && r.rows === 0 && r.greens.length === 1 && /@rail$/.test(r.greens[0]) && r.dlg === 0, `${tag} column after close ${JSON.stringify(r)}`);
    }
    ok(recs[0] && recs[0].expected.toFixed(2) === DRAWER && recs[0].counted === 160, `${tag} the closing keeps the same drawer number ${recs[0] && recs[0].expected}`);
    const outbox = await page.evaluate(() => { try { if (window.novaShiftSync) { window.novaShiftSync.flush(); window.novaShiftSync.flush(); } } catch (e) {} let a = []; try { a = JSON.parse(localStorage.getItem('nova.outbox') || '[]'); } catch (e) {} return (Array.isArray(a) ? a : []).filter(x => x && /^sh:/.test(x.key || x.id || '')).length; });
    ok(outbox <= 1, `${tag} at most one queued sync entry for the closing (${outbox})`);
    // refresh (back online) and press again: still one
    await ctx.setOffline(false);
    await page.reload({ waitUntil: 'load' }); await toShift();
    await page.evaluate(() => { const b = document.getElementById('novaShiftDo'); if (b) { b.disabled = false; b.click(); } const c = document.getElementById('novaShiftCount'); if (c) { c.value = '160'; c.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); } });
    await page.waitForTimeout(300);
    ok(await closings() === 1, `${tag} after refresh, pressing again (even force-enabled) = ${await closings()} closing`);
    if (desk) ok(await page.locator('#novaPageView > .nx-rail #novaShiftOpenBtn').isVisible() && !(await page.locator('#novaPageView > .nx-rail #novaShiftDo').count()), `${tag} after refresh the side column offers «افتح الوردية», not a second close`);
    if (desk) {   // click budget (Jobs): open = 2 clicks + number + Enter, close = 2 clicks + number + Enter
      // CLEAN-1: the new sale layout hides the old «الوردية» tab — the visible way in is the «الوردية مقفولة — افتحها» line (same tab behind it)
      const shiftTab = async () => { const t = page.locator('.nova-tab[data-page="shift"]'), n = page.locator('#nxShiftNote');
        if (await t.isVisible()) await t.click(); else if (await n.isVisible()) await n.click(); else await page.evaluate(() => document.querySelector('.nova-tab[data-page="shift"]').click()); };
      await shiftTab(); await page.click('#novaPageView > .nx-rail #novaShiftOpenBtn');
      await page.keyboard.type('200'); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
      ok(await page.evaluate(() => window.novaShiftOpen.state().float === 200 && window.novaShiftOpen.state().openedAt > 0), `${tag} open = 2 clicks + number + Enter`);
      await shiftTab(); await page.waitForTimeout(300); await page.click('#novaPageView > .nx-rail #novaShiftDo'); // CLEAN-1: the side column's close button is now «تقفيل الوردية» itself
      await page.keyboard.type('200'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
      ok(await closings() === 2, `${tag} close = 2 clicks + number + Enter (${await closings()} closings)`);
    }
    ok(errs.length === 0, `${tag} no page errors ${errs.join(' | ')}`);
    await ctx.close();
  }
} finally { await browser.close(); server.close(); }
if (fail) { console.log('FAILED ' + fail); process.exit(1); }
console.log('ALL PASS');
