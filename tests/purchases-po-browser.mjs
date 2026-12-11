// N29: local PO + receiving UI. No network (all requests aborted except the local server).
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { autoAnswer } from './ux/_dlg.mjs';
const BASE = process.env.NOVA_PO_URL || 'http://127.0.0.1:8766/';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const external = [];
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith(BASE) || u.startsWith('data:')) return r.continue(); if (!/fonts\.g/.test(u)) external.push(u); return r.abort(); });
  const page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(String(e)));
  let native = 0; page.on('dialog', d => { native++; d.accept(); }); await autoAnswer(page);
  const asked = () => page.evaluate(() => (window.__novaDlgSeen || []).length);
  await page.goto(BASE + 'purchases.html'); await page.evaluate(()=>{const d=document.getElementById('draftsDialog');if(d&&!d.open)d.showModal()}); await page.locator('#openPo').click();
  await page.fill('#poSupplier', 'MOCK'); await page.fill('#poLines', 'A1,10,20,Panadol');
  await page.locator('#poCreate').click();
  await page.locator('[data-po=PO-1][data-state=draft]').waitFor({ timeout: 5000 });
  await page.locator('[data-po=PO-1] button', { hasText: 'إرسال' }).click();
  await page.locator('[data-po=PO-1][data-state=sent]').waitFor({ timeout: 5000 });
  assert.equal(await page.evaluate(() => window.novaPurchaseOrders.ledger.movements().length), 0);
  await page.locator('[data-po=PO-1] button', { hasText: 'قبول' }).click();
  await page.fill('#grnPo', 'PO-1'); await page.fill('#grnRef', 'G1'); await page.fill('#grnLines', 'A1,LOT9,2028-05-31,4,25');
  await page.fill('#grnInvoice', 'A1,4'); await page.locator('#grnSave').click();
  await page.locator('[data-po=PO-1][data-state=partial]').waitFor({ timeout: 5000 });
  assert.ok((await page.locator('[data-po=PO-1]').innerText()).includes('التكلفة تختلف'));
  const m = await page.evaluate(() => window.novaPurchaseOrders.ledger.lots('A1')[0]);
  assert.deepEqual([m.lot, m.expiry, m.cost, m.qty], ['LOT9', '2028-05-31', 25, 4]);
  assert.ok(await asked() >= 3, 'every state change asked for confirmation'); assert.equal(native, 0, 'no browser confirm');
  await page.fill('#grnRef', 'G2'); await page.fill('#grnLines', 'A1,LOT9,bad-date,6,20'); await page.locator('#grnSave').click();
  await page.waitForFunction(() => document.getElementById('poStatus').innerText.includes('تاريخ الصلاحية'), null, { timeout: 5000 });
  assert.equal(await page.evaluate(() => window.novaPurchaseOrders.ledger.onHand('A1')), 4);
  // the box works over the page's own modal window: Esc says no and leaves that window open, Enter says yes
  const box = (key) => page.evaluate(() => { window.__novaDlgManual = true; window.__ans = null; window.novaDialog.confirm('سؤال؟', { title: 'تجربة' }).then((v) => { window.__ans = v; }); });
  await box(); await page.locator('#novaDlgOk').waitFor({ state: 'visible', timeout: 5000 });
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'novaDlgOk', 'focus starts on the main button');
  await page.keyboard.press('Escape'); await page.waitForFunction(() => window.__ans === false, null, { timeout: 5000 });
  assert.equal(await page.evaluate(() => document.getElementById('poDialog').open), true, 'Esc closed only the question, not the PO window');
  await box(); await page.locator('#novaDlgOk').waitFor({ state: 'visible', timeout: 5000 });
  await page.keyboard.press('Enter'); await page.waitForFunction(() => window.__ans === true, null, { timeout: 5000 });
  assert.equal(await page.locator('#novaDlg').count(), 0, 'box gone');
  assert.deepEqual(errors, []); assert.deepEqual(external, [], 'no external request');
  console.log('purchases-po-browser: all checks passed');
} finally { await browser.close(); }
