// WA-ANDROID (owner's Android phone, 2026-12-07 «بص كدا»): the WhatsApp page installed on the home screen hid the
// composer and the newest messages under the navigation bar: an iPhone fix sized the page to screen.height, which on
// Android also counts the status and navigation bars. Android standalone must fit window.innerHeight; the iPhone
// home-screen app (navigator.standalone) keeps its screen-height fix. Fake API only.
// Run: node tests/ux/wa-android.mjs   (CHROME_PATH optional)
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = Number(process.env.WA_ANDROID_PORT || 8794);
const server = spawn(process.execPath, [path.join(ROOT, 'scripts/dev-server.mjs'), '--port', String(PORT)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 600));
const NOW = Date.now();
const convs = [{ id: 'wa_201000001', customer: 'منى سالم', updatedAt: NOW, count: 2, last: { id: 'm2', dir: 'in', kind: 'in', text: 'شكرا', at: NOW, status: null } }];
const conversation = (id) => ({ id, customer: 'منى سالم', updatedAt: NOW, messages: Array.from({ length: 30 }, (_, i) => ({ id: 'm' + i, dir: i % 2 ? 'out' : 'in', kind: i % 2 ? 'pharm' : 'in', text: 'رسالة ' + i, at: NOW - (30 - i) * 60000, status: i % 2 ? 'sent' : null })) });
const UA_ANDROID = 'Mozilla/5.0 (Linux; Android 13; M2007J1SC) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const UA_IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

async function run(browser, { ua, ios, viewport, screen }) {
  const ctx = await browser.newContext({ viewport, screen, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block', userAgent: ua });
  await ctx.addInitScript((ios) => {
    const mm = window.matchMedia.bind(window);
    window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} } : mm(q));
    if (ios) Object.defineProperty(navigator, 'standalone', { get: () => true });
  }, ios);
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/nova-rx-api(-staging)?\.elsousypharmacy\.workers\.dev\//, (route) => {
    const u = new URL(route.request().url());
    const j = (o) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, requestId: 'r', ...o }) });
    if (u.pathname.endsWith('/inbox/history/conversations')) return j({ conversations: convs });
    if (u.pathname.endsWith('/inbox/history/conversation')) return j({ conversation: conversation(u.searchParams.get('id')) });
    return j({ data: { customers: [], events: [] } });
  });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => (/elsousypharmacy\.workers\.dev/.test(route.request().url()) ? route.fallback() : route.abort()));
  await page.goto(`http://127.0.0.1:${PORT}/whatsapp.html?app=whatsapp`);
  await page.locator('.wa-chat').first().click(); await page.locator('#waMsgs .wa-msg').first().waitFor(); await page.waitForTimeout(800);
  const r = await page.evaluate(() => { const c = document.querySelector('.wa-composer').getBoundingClientRect(), last = [...document.querySelectorAll('#waMsgs .wa-msg')].pop().getBoundingClientRect();
    return { innerH: innerHeight, appH: parseInt(getComputedStyle(document.documentElement).getPropertyValue('--wa-app-h'), 10), composerBottom: Math.round(c.bottom), lastBottom: Math.round(last.bottom), composerTop: Math.round(c.top) }; });
  await ctx.close();
  return { ...r, errors };
}

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
try {
  const a = await run(browser, { ua: UA_ANDROID, ios: false, viewport: { width: 360, height: 733 }, screen: { width: 360, height: 800 } });
  console.log('android standalone', JSON.stringify(a));
  assert.equal(a.appH, a.innerH, 'Android: the page is as tall as the visible area');
  assert.ok(a.composerBottom <= a.innerH, 'Android: composer fully on screen');
  assert.ok(a.lastBottom <= a.composerTop, 'Android: newest message above the composer');
  const i = await run(browser, { ua: UA_IOS, ios: true, viewport: { width: 390, height: 797 }, screen: { width: 390, height: 844 } });
  console.log('iphone standalone', JSON.stringify(i));
  assert.equal(i.appH, 844, 'iPhone home-screen app keeps the screen-height fix (owner\'s iPhone band)');
  assert.deepEqual([...a.errors, ...i.errors], [], 'no page errors');
  console.log('PASS wa-android');
} finally { await browser.close(); server.kill(); }
