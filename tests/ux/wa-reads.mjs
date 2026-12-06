// WA-READS (2026-12-06, the account ran out of D1's free daily reads): the open WhatsApp page asks the server
// «what changed since version v» instead of re-reading every chat every 4 s. Fake API only (a mock that keeps a version
// number like migration 0030). Checks: the first load takes the full list and remembers v; idle polls send ?since=v and
// change nothing; a «delta» answer with one chat moves that chat to the top with its new last message and keeps the
// others; an open chat is re-read only when it changed; no page errors.
// Run: node tests/ux/wa-reads.mjs   (CHROME_PATH optional)
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = Number(process.env.WA_READS_PORT || 8793);
const server = spawn(process.execPath, [path.join(ROOT, 'scripts/dev-server.mjs'), '--port', String(PORT)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 600));

const NOW = Date.now();
const conv = (i, text, at) => ({ id: 'wa_20100' + i, customer: 'عميل ' + i, updatedAt: at, count: 3, last: { id: 'wa_l' + i + '_' + at, dir: 'in', kind: 'in', text, at, status: null } });
let convs = Array.from({ length: 12 }, (_, i) => conv(i + 1, 'رسالة رقم ' + (i + 1), NOW - (i + 1) * 60000));
let v = 5, pending = null;
const calls = [];
const chat = (id) => ({ id, customer: 'عميل', updatedAt: NOW, messages: [{ id: 'm1', dir: 'in', kind: 'in', text: 'السلام عليكم', at: NOW - 600000, status: null }, ...(id === 'wa_201003' && v > 5 ? [{ id: 'm2', dir: 'in', kind: 'in', text: 'عندكم بنادول؟', at: NOW, status: null }] : [])] });

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, serviceWorkers: 'block', hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/nova-rx-api(-staging)?\.elsousypharmacy\.workers\.dev\//, (route) => {
    const u = new URL(route.request().url());
    const j = (o) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, requestId: 'r', ...o }) });
    if (u.pathname.endsWith('/inbox/history/conversations')) {
      const since = u.searchParams.get('since'); calls.push('list' + (since ? ':' + since : ''));
      if (since && Number(since) === v) return j({ unchanged: true, v });
      if (since && pending) { const p = pending; pending = null; return j({ delta: true, v, conversations: p }); }
      return j({ conversations: convs, v });
    }
    if (u.pathname.endsWith('/inbox/history/conversation')) { calls.push('chat:' + u.searchParams.get('id')); return j({ conversation: chat(u.searchParams.get('id')) }); }
    if (u.pathname.endsWith('/inbox/history/metrics')) return j({ data: { customers: [], events: [] } });
    return j({});
  });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => (/elsousypharmacy\.workers\.dev/.test(route.request().url()) ? route.fallback() : route.abort()));
  await page.goto(`http://127.0.0.1:${PORT}/whatsapp.html?app=whatsapp`);
  await page.locator('.wa-chat').first().waitFor();
  await page.waitForTimeout(9000); // two idle polls
  const idle = calls.filter((c) => c.startsWith('list'));
  console.log('calls while idle', JSON.stringify(idle));
  assert.equal(idle[0], 'list', 'first load: full list');
  assert.ok(idle.length >= 2 && idle.slice(1).every((c) => c === 'list:5'), 'then only «since 5» polls');
  const names0 = await page.evaluate(() => [...document.querySelectorAll('.wa-chat')].map((e) => e.dataset.conv));

  // open chat 3, then a new message arrives in it: delta with that chat only
  await page.locator('.wa-chat[data-conv="wa_201003"]').click(); await page.locator('#waMsgs .wa-msg').first().waitFor();
  const chatsBefore = calls.filter((c) => c === 'chat:wa_201003').length;
  v = 6; pending = [conv(3, 'عندكم بنادول؟', NOW)];
  await page.waitForFunction(() => [...document.querySelectorAll('#waMsgs .wa-msg')].some((m) => /بنادول/.test(m.textContent)), null, { timeout: 15000 });
  assert.equal(calls.filter((c) => c === 'chat:wa_201003').length, chatsBefore + 1, 'the open chat re-read once, because it changed');
  await page.waitForTimeout(5000);
  assert.equal(calls.filter((c) => c === 'chat:wa_201003').length, chatsBefore + 1, 'not re-read again while nothing changes');
  assert.ok(calls.slice(-1)[0] === 'list:6', 'polls continue from the new version: ' + calls.slice(-3).join(','));
  await page.goBack(); await page.locator('.wa-chat').first().waitFor();
  const list = await page.evaluate(() => [...document.querySelectorAll('.wa-chat')].map((e) => [e.dataset.conv, e.textContent.replace(/\s+/g, ' ').trim().slice(0, 60)]));
  console.log('list after delta', JSON.stringify(list.slice(0, 3)));
  assert.equal(list[0][0], 'wa_201003', 'changed chat moved to the top'); assert.match(list[0][1], /بنادول/, 'with its new last message');
  assert.equal(list.length, names0.length, 'no chat lost or doubled');
  assert.deepEqual(list.slice(1).map((x) => x[0]), names0.filter((id) => id !== 'wa_201003'), 'the others keep their order');
  assert.deepEqual(errors, [], 'no page errors');
  console.log('PASS wa-reads');
} finally {
  await browser.close();
  server.kill();
}
