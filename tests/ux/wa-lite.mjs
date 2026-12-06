// WA-LITE: the light WhatsApp page (whatsapp.html) vs the old one (the whole POS under ?app=whatsapp).
// Fake conversations only (the staging API is answered by a mock), slow-phone network (1.6 Mbps, 150 ms) and 4x CPU.
// Checks: conversations list shows, a chat opens, a photo shows, the composer is there, no page errors, and the light page
// is faster and lighter than the old one. Screenshots go to WA_LITE_SHOTS when set.
// Run: node tests/ux/wa-lite.mjs   (CHROME_PATH optional)
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = Number(process.env.WA_LITE_PORT || 8791);
const SHOTS = process.env.WA_LITE_SHOTS || '';
const server = spawn(process.execPath, [path.join(ROOT, 'scripts/dev-server.mjs'), '--port', String(PORT)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 600));

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const NOW = Date.now();
const NAMES = ['منى سالم', 'أحمد علي', 'سارة محمود', 'خالد حسن', 'نورا عادل', 'محمد فؤاد', 'هبة سمير', 'كريم يوسف'];
const convs = Array.from({ length: 60 }, (_, i) => ({ id: 'wa_2010000' + String(1000 + i), customer: NAMES[i % NAMES.length] + ' ' + (i + 1), updatedAt: NOW - i * 600000, count: 6,
  last: { id: 'wa_m' + i, dir: i % 3 ? 'in' : 'out', kind: i % 3 ? 'in' : 'pharm', text: i % 4 ? 'عندكم بنادول اكسترا؟' : '[صورة]', at: NOW - i * 600000, status: null } }));
const conversation = (id) => ({ id, customer: 'منى سالم', updatedAt: NOW, messages: [
  { id: 'wa_a1', dir: 'in', kind: 'in', text: 'السلام عليكم', at: NOW - 900000, status: null },
  { id: 'wa_a2', dir: 'in', kind: 'in', text: 'عندكم بنادول اكسترا؟', at: NOW - 880000, status: null },
  { id: 'we_a3', dir: 'out', kind: 'pharm', text: 'أيوه متوفر، العلبة بـ 45 جنيه', at: NOW - 860000, status: 'sent' },
  { id: 'wa_a4', dir: 'in', kind: 'in', text: '[صورة] الروشتة', at: NOW - 840000, status: null, media: { type: 'image', mime: 'image/png', cached: true, caption: 'الروشتة' } },
  { id: 'we_a5', dir: 'out', kind: 'pharm', text: 'تمام، هنجهزهالك', at: NOW - 820000, status: 'sent' },
] });

async function mockApi(page) {
  await page.route(/nova-rx-api(-staging)?\.elsousypharmacy\.workers\.dev\//, (route) => {
    const u = new URL(route.request().url());
    const j = (o) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, requestId: 'r', ...o }) });
    if (u.pathname.endsWith('/inbox/history/conversations')) return j({ conversations: convs });
    if (u.pathname.endsWith('/inbox/history/conversation')) return j({ conversation: conversation(u.searchParams.get('id')) });
    if (u.pathname.endsWith('/inbox/history/media')) return route.fulfill({ status: 200, contentType: 'image/png', body: PNG });
    if (u.pathname.endsWith('/inbox/history/metrics')) return j({ data: { customers: [], events: [] } });
    return j({});
  });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => (/elsousypharmacy\.workers\.dev/.test(route.request().url()) ? route.fallback() : route.abort()));
}

async function measure(browser, url, viewport, label) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, serviceWorkers: 'block' /* Playwright mocks do not reach requests a service worker makes */, hasTouch: viewport.width < 800, isMobile: viewport.width < 800 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let requests = 0, bytes = 0;
  page.on('request', () => { requests++; });
  page.on('response', async (r) => { try { const b = await r.body(); bytes += b.length; } catch { /* redirect/aborted */ } });
  await mockApi(page);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'commit' });
  await page.locator('.wa-root').getByText(convs[0].customer, { exact: true }).first().waitFor({ state: 'visible', timeout: 60000 });
  const listMs = Date.now() - t0;
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, label + '-list.png') });
  const t1 = Date.now();
  await page.locator('.wa-root').getByText(convs[0].customer, { exact: true }).first().click();
  await page.getByText('أيوه متوفر، العلبة بـ 45 جنيه').first().waitFor({ state: 'visible', timeout: 30000 });
  const openMs = Date.now() - t1;
  await page.waitForFunction(() => [...document.querySelectorAll('#waMsgs img')].some((i) => i.complete && i.naturalWidth > 0), null, { timeout: 30000 });
  const composer = await page.locator('.wa-composer').first().isVisible();
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, label + '-chat.png') });
  const sides = await page.evaluate(() => [...document.querySelectorAll('#waMsgs .wa-msg')].map((e) => e.dataset.dir));
  await ctx.close();
  return { label, listMs, openMs, requests, kb: Math.round(bytes / 1024), errors, composer, sides };
}

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const results = [];
try {
  for (const [vw, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1280, height: 800 }, 'tablet']]) {
    const lite = await measure(browser, `http://127.0.0.1:${PORT}/whatsapp.html?app=whatsapp`, vw, 'lite-' + tag);
    const old = await measure(browser, `http://127.0.0.1:${PORT}/index.html?app=whatsapp`, vw, 'old-' + tag);
    results.push(lite, old);
    console.log(JSON.stringify(lite)); console.log(JSON.stringify(old));
    assert.deepEqual(lite.errors, [], 'light page has no page errors');
    assert.ok(lite.composer, 'composer visible in the light page');
    assert.ok(lite.sides.includes('in') && lite.sides.includes('out'), 'customer and pharmacy messages on both sides');
    assert.ok(lite.requests < old.requests / 2, `light page makes far fewer requests (${lite.requests} vs ${old.requests})`);
    assert.ok(lite.kb < old.kb / 2, `light page downloads far less (${lite.kb} KB vs ${old.kb} KB)`);
    assert.ok(lite.listMs < old.listMs, `light page shows the list sooner (${lite.listMs} vs ${old.listMs} ms)`);
  }
  console.log('PASS wa-lite');
} finally {
  await browser.close();
  server.kill();
}
