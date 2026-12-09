// The new sale layout is the only one on desktop (owner 2026-12-09 «انا عايز الجديد بس الشكل القديم مش عايزه»).
// Steps that ask before a sale is saved, through the panel's pay rows (F9 → Enter), at 1366:
//  1) controlled drug: the patient/ID/doctor window; cancel = no sale, rows back with «البيع ما اتمش», nothing blocks the screen;
//     filled = sale saved + register row.
//  2) cashier + big discount: manager approval; cancel = no sale, rows back; approved = sale carries discountApproval.
//  3) wallet: saved as a wallet tender (no transaction-number box in the panel: open owner question).
// Usage: node tests/ux/sale-bar-steps.mjs
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const f = path.resolve(ROOT, '.' + p);
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404).end('nf'); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const errors = [];
async function open() {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ar-EG', serviceWorkers: 'block' });
  await ctx.route('**/*', r => { const q = r.request(); return q.url().startsWith(BASE) || q.url().startsWith('data:') ? r.continue() : r.abort(); });
  await ctx.addInitScript(() => { try { localStorage.setItem('nova-rx-receipt-preview', '1'); localStorage.setItem('nova-rx-language', 'ar'); } catch {} window.print = () => {}; });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(BASE + 'index.html#sale', { waitUntil: 'load' });
  await page.waitForSelector('#btnAddLoyalty');
  await page.evaluate(() => window.novaLazy.load());
  await page.waitForFunction(() => !!window.novaControlled && window.__nx602 && document.documentElement.classList.contains('nx-sale-bar'));
  return page;
}
const sales = (p) => p.evaluate(() => window.novaSales.list().length);
async function add(p) {
  await p.locator('#mainSearchInput').fill('بانادول');
  await p.waitForSelector('#suggestionsBox .suggestion-item');
  await p.locator('#suggestionsBox .suggestion-item').first().click(); await p.waitForTimeout(300);
}
async function pay(p) { await p.locator('#mainSearchInput').click(); await p.keyboard.press('F9'); await p.waitForTimeout(250); await p.keyboard.press('Enter'); }
async function backToRows(p, why) {
  await p.waitForFunction(() => !document.getElementById('checkoutModal').classList.contains('active'), null, { timeout: 5000 });
  const st = await p.evaluate(() => ({ rows: document.getElementById('nxP_cash').getClientRects().length > 0, msg: document.getElementById('nxPayRem').innerText, hidden: document.documentElement.classList.contains('nx-hidepay') }));
  assert.ok(st.rows && !st.hidden, why + ': pay rows back ' + JSON.stringify(st));
  await p.locator('#mainSearchInput').click({ timeout: 3000 }); // nothing invisible blocks the screen
  return st.msg;
}
try {
  { // 1) controlled drug
    const p = await open();
    const key = await p.evaluate(() => window.novaStock.keyOf(window.novaSearch.search('بانادول', 1)[0]));
    await p.evaluate(k => window.novaControlled.setControlled(k, true, 'test'), key);
    await add(p); await pay(p);
    await p.locator('form input[name="patientName"]').waitFor({ timeout: 8000 });
    await p.waitForTimeout(5000);
    assert.ok(await p.locator('form input[name="patientName"]').isVisible(), 'the controlled window stays on top while it is open');
    assert.equal(await p.evaluate(() => document.documentElement.classList.contains('nx-hidepay')), true, 'the old pay window never shows behind it');
    await p.locator('[data-action="cancel"]').click();
    const msg = await backToRows(p, 'controlled cancel');
    assert.match(msg, /البيع ما اتمش/);
    assert.equal(await sales(p), 0, 'cancel = no sale');
    await pay(p);
    await p.locator('form input[name="patientName"]').waitFor({ timeout: 8000 });
    await p.locator('form input[name="patientName"]').fill('مريض تجريبي');
    await p.locator('form input[name="nationalId"]').fill('29001011234567');
    await p.locator('form input[name="doctor"]').fill('د. تجربة');
    await p.locator('[data-action="save"]').click();
    await p.waitForFunction(() => window.novaSales.list().length === 1, null, { timeout: 8000 });
    const reg = await p.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-controlled-log-v1') || '[]'));
    assert.equal(reg.length, 1); assert.equal(reg[0].patientName, 'مريض تجريبي');
    await p.context().close(); console.log('  ok controlled drug');
  }
  { // 2) manager approval for a big discount
    const p = await open();
    await p.evaluate(async () => { const A = window.novaAuth; await A.createAccount({ name: 'مالك', role: 'owner', password: 'owner-pass-1' }); await A.signIn('مالك', 'owner-pass-1');
      await A.createAccount({ name: 'مدير', role: 'manager', password: 'mgr-pass-1' }); await A.createAccount({ name: 'كاشير', role: 'cashier', password: 'cash-pass-1' }); await A.signIn('كاشير', 'cash-pass-1'); });
    await add(p);
    await p.evaluate(() => { const i = document.getElementById('inputPercentDiscount'); i.value = '50'; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await pay(p);
    await p.locator('#novaSaleApproval').waitFor({ timeout: 8000 });
    await p.locator('[data-sa-cancel]').click();
    await backToRows(p, 'approval cancel');
    assert.equal(await sales(p), 0, 'cancel = no sale');
    await pay(p);
    await p.locator('#novaSaleApproval').waitFor({ timeout: 8000 });
    await p.locator('#novaSaUser').fill('مدير'); await p.locator('#novaSaPw').fill('mgr-pass-1'); await p.locator('[data-sa-ok]').click();
    await p.waitForFunction(() => window.novaSales.list().length === 1, null, { timeout: 8000 });
    assert.equal(await p.evaluate(() => window.novaSales.list()[0].discountApproval.approvedBy), 'مدير');
    await p.context().close(); console.log('  ok manager approval');
  }
  { // 3) wallet: «محفظة كاش» + amount, Enter = saved as a wallet tender. NOTE: the panel has no transaction-number box
    //    (the old window required one, task #93) — recorded as an open owner question, not changed here.
    const p = await open();
    await add(p);
    await p.locator('#nxPayWsub [data-w=wallet]').click();
    const t = await p.evaluate(() => parseFloat(document.getElementById('displayGrandTotal').textContent.replace(/[^0-9.]/g, '')));
    await p.locator('#nxP_wallet').fill(String(t)); await p.locator('#nxP_wallet').press('Enter');
    await p.waitForFunction(() => window.novaSales.list().length === 1, null, { timeout: 8000 });
    const s = await p.evaluate(() => window.novaSales.list()[0]);
    assert.deepEqual(s.tenders.map(x => x.method), ['wallet'], 'saved as a wallet tender');
    await p.context().close(); console.log('  ok wallet');
  }
  assert.deepEqual(errors, [], 'no page errors');
  console.log('PASS sale-bar-steps');
} finally { await browser.close(); server.close(); }
