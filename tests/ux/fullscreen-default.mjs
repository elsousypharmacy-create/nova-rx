// FULLSCREEN default (owner 2026-12-09 «يلا حطها مافتراضي»): on desktop the first tap/key after the app opens goes full screen;
// Esc does not trigger it; once the user leaves full screen it is not forced back; ⚙ → الطابعات والأجهزة «شاشة كاملة تلقائي»
// turns it off for this device (localStorage nova-fullscreen=off); phones are left alone. Usage: node tests/ux/fullscreen-default.mjs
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
// Automated browsers (navigator.webdriver) only go full screen when nova-fullscreen=on, so other tests can resize the window;
// these checks turn it on explicitly, which is what the default does for a real user.
async function open(viewport, { off = false, touch = false, hash = '' } = {}) {
  const ctx = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, locale: 'ar-EG', serviceWorkers: 'block' });
  await ctx.route('**/*', r => { const q = r.request(); return q.url().startsWith(BASE) || q.url().startsWith('data:') ? r.continue() : r.abort(); });
  await ctx.addInitScript((v) => { if (!sessionStorage.getItem('fsT')) { sessionStorage.setItem('fsT', '1'); localStorage.setItem('nova-fullscreen', v); } }, off ? 'off' : 'on');
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(BASE + hash, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__nx604, null, { timeout: 15000 });
  return page;
}
const full = (p) => p.evaluate(() => !!document.fullscreenElement);
try {
  let p = await open({ width: 1366, height: 800 });
  assert.equal(await full(p), false, 'not full screen before any tap');
  await p.mouse.click(700, 400); await p.waitForTimeout(300);
  assert.equal(await full(p), true, 'first tap on desktop goes full screen (default on)');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  assert.equal(await full(p), true, 'a short Esc stays full screen (Escape is locked)');
  await p.evaluate(() => document.exitFullscreen()); await p.waitForTimeout(200);
  await p.mouse.click(700, 400); await p.waitForTimeout(300);
  assert.equal(await full(p), false, 'after the user leaves full screen it is not forced back');
  await p.context().close();

  p = await open({ width: 1366, height: 800 });
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  assert.equal(await full(p), false, 'Esc never starts full screen');
  await p.keyboard.press('KeyA'); await p.waitForTimeout(300);
  assert.equal(await full(p), true, 'the first other key starts full screen');
  await p.context().close();

  p = await open({ width: 1366, height: 800 }, { hash: '#settings' });
  await p.getByText('الطابعات والأجهزة', { exact: true }).first().click(); await p.waitForTimeout(500);
  assert.equal(await p.isChecked('#nxFullscreen'), true, '⚙ → الطابعات والأجهزة shows the switch, on by default');
  assert.equal((await p.textContent('label.nx-fs-row b')).trim(), 'شاشة كاملة تلقائي');
  await p.click('label.nx-fs-row'); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => localStorage.getItem('nova-fullscreen')), 'off', 'turning it off is saved on this device');
  assert.equal(await full(p), false, 'turning it off leaves full screen');
  await p.context().close();

  p = await open({ width: 1366, height: 800 }, { off: true });
  await p.mouse.click(700, 400); await p.waitForTimeout(300);
  assert.equal(await full(p), false, 'switched off: a tap does not go full screen');
  await p.context().close();

  p = await open({ width: 390, height: 844 }, { touch: true });
  await p.tap('body'); await p.waitForTimeout(300);
  assert.equal(await full(p), false, 'phones are left alone');
  await p.context().close();

  assert.deepEqual(errors, [], 'no page errors');
  console.log('PASS fullscreen-default');
} finally { await browser.close(); server.close(); }
