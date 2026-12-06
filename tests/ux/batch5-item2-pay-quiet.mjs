import { openWa } from '../lib/open-wa.mjs';
// Batch5 item 2: no WhatsApp toast over the payment sheet (F9). Messages that arrive while it is open are held and shown as ONE
// summary toast after it closes (Esc or sale confirmed); unread badges stay live. Fake data only: the history API is answered by
// ctx.route, every non-GET is aborted, nothing reaches WhatsApp. Run: python -m http.server 8765 --bind 127.0.0.1 & node tests/ux/batch5-item2-pay-quiet.mjs
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8765/';
const origin = new URL(BASE).origin;
const snapshot = readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8');
const NOW = Date.parse('2026-11-15T12:00:00+03:00');
const M = (id, at, text, out) => ({ id, dir: out ? 'out' : 'in', kind: out ? 'pharm' : 'in', text, at, status: out ? 'sent' : null });
const data = {
  wa_201000000501: { customer: 'منى (تجربة)', messages: [M('a1', NOW - 7200e3, 'قديمة', 1)] },
  wa_201000000502: { customer: 'سعيد (تجربة)', messages: [M('b1', NOW - 7100e3, 'قديمة', 1)] },
  wa_201000000503: { customer: 'هدى (تجربة)', messages: [M('c1', NOW - 7000e3, 'قديمة', 1)] },
};
const ids = Object.keys(data);
const list = () => Object.entries(data).map(([id, c]) => ({ id, customer: c.customer, updatedAt: c.messages.at(-1).at, count: c.messages.length, last: c.messages.at(-1) }));
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ar-EG', timezoneId: 'Africa/Cairo', serviceWorkers: 'block' });
const other = [];
await ctx.route('**/*', (r) => {
  const q = r.request(), u = q.url(), cors = { 'Access-Control-Allow-Origin': origin };
  if (u.includes('/api/v1/inbox/history/') && q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Allow-Headers': 'content-type,accept' } });
  if (q.method() !== 'GET' && q.method() !== 'HEAD') { other.push(q.method() + ' ' + u); return r.abort(); }
  if (u.includes('/api/v1/inbox/history/')) {
    if (u.includes('/push/key')) return r.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: '{"ok":true,"enabled":false}' });
    const id = new URL(u).searchParams.get('id');
    const body = u.includes('/conversations') ? { ok: true, conversations: list() } : { ok: true, conversation: data[id] ? { id, customer: data[id].customer, updatedAt: NOW, messages: data[id].messages } : null };
    return r.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify(body) });
  }
  if (u.includes('/emergency/stock.json')) return r.fulfill({ status: 200, contentType: 'application/json', body: snapshot });
  return u.startsWith(origin) || u.startsWith('data:') ? r.continue() : r.abort();
});
const page = await ctx.newPage(); const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.addInitScript(() => { window.print = () => {}; class AC { constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; } createOscillator() { return { frequency: { setValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; } resume() {} } window.AudioContext = AC; });
await page.clock.setFixedTime(new Date(NOW));
await page.goto(BASE, { waitUntil: 'load' });
await page.waitForFunction(() => window.novaPay && window.NOVA_DEMO, null, { timeout: 15000 }).catch(async (e) => { console.log(await page.evaluate(() => ({ src: window.novaCatalog && window.novaCatalog.source, pay: !!window.novaPay })), errors); throw e; });
await openWa(page);
await page.locator(`#novaInboxView [data-conv="${ids[2]}"]`).waitFor();
await page.evaluate(() => window.novaSwitchPage('sale'));
await page.waitForFunction(() => document.getElementById('novaInboxView').hidden);
const barcode = await page.evaluate(() => window.NOVA_DEMO.products.find((p) => p && /^\d{6,}$/.test(p.barcode || '') && p.price > 0).barcode);
const toast = () => page.evaluate(() => { const e = document.getElementById('novaWaToast'); return e && !e.hidden ? e.textContent : null; });
const shown = () => page.evaluate(() => window.NovaWaNotify.stats.toasts);
const badge = () => page.evaluate(() => { const b = document.getElementById('novaWaBadge'); return b && !b.hidden ? Number(b.textContent) : 0; });
const isOpen = () => page.evaluate(() => document.getElementById('checkoutModal').classList.contains('active'));
async function openPay() {
  await page.focus('#mainSearchInput'); await page.keyboard.type(barcode); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  await page.keyboard.press('F9');
  if (await page.locator('#customerCheckoutGate').isVisible().catch(() => false)) await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.getElementById('checkoutModal').classList.contains('active'), null, { timeout: 5000 });
  await page.waitForTimeout(300);
}
async function arrive(i, n) { const c = data[ids[i]]; c.messages.push(M('n' + i + '_' + n, NOW + n * 1000, 'رسالة وهمية ' + n)); await page.evaluate(() => window.NovaWaNotify.poll()); await page.waitForTimeout(250); }

// 1) toast already on screen when F9 opens: it is taken off the sheet
const b0 = await badge(), s0 = await shown();
await arrive(0, 1);
assert.ok(/رسالة جديدة من منى/.test(await toast() || ''), 'toast shows on the sale screen when no sheet is open');
await openPay();
assert.equal(await toast(), null, 'visible toast hidden when the pay sheet opens');
// 2) three messages from three chats while paying: zero toasts, badge live
await arrive(1, 2); await arrive(2, 3); await arrive(0, 4);
assert.equal(await toast(), null, 'no toast while the pay sheet is open');
assert.equal(await shown(), s0 + 1, 'no toast shown while paying (only the one before F9)');
assert.equal(b0, 0, 'start with no unread'); assert.equal(await badge(), 3, 'unread badge counts all 3 chats while paying');
assert.equal(await page.locator('#novaWaToast:visible').count(), 0, 'no WA toast element visible over the sheet');
// 3) Esc closes the sheet => exactly one summary toast
await page.keyboard.press('Escape');
await page.waitForFunction(() => !document.getElementById('checkoutModal').classList.contains('active'));
await page.waitForTimeout(200);
assert.equal(await shown(), s0 + 2, 'exactly one toast after the sheet closes');
assert.match(await toast() || '', /و2 محادثة تانية/, 'summary toast names the other chats');
assert.equal(await badge(), 3, 'unread badge unchanged by the summary');
await page.locator('#novaWaToast [data-wa-toast-x]').click();
// 4) sale confirmed with Enter while a message is held => one toast after, sale not blocked
const sales0 = await page.evaluate(() => window.novaSales.listRO().length);
await page.keyboard.press('Escape').catch(() => {});
await page.evaluate(() => window.novaSwitchPage('sale'));
await page.waitForTimeout(200);
if (!(await isOpen())) {
  await page.keyboard.press('F9');
  if (await page.locator('#customerCheckoutGate').isVisible().catch(() => false)) await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.getElementById('checkoutModal').classList.contains('active'), null, { timeout: 5000 });
  await page.waitForTimeout(300);
}
const s1 = await shown();
await arrive(1, 5);
assert.equal(await toast(), null, 'held during the second payment');
await page.keyboard.press('Enter');
await page.waitForFunction(() => !document.getElementById('checkoutModal').classList.contains('active'), null, { timeout: 5000 });
await page.waitForTimeout(300);
assert.equal(await page.evaluate(() => window.novaSales.listRO().length), sales0 + 1, 'sale confirmed');
assert.equal(await shown(), s1 + 1, 'one toast after the sale');
assert.match(await toast() || '', /رسالة جديدة من سعيد/);
assert.deepEqual(other, [], 'no non-GET request');
assert.deepEqual(errors, [], 'no page errors');
await browser.close();
console.log('batch5-item2-pay-quiet OK');
