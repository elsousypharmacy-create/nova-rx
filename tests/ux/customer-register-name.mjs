// Owner 2026-12-09 «اضافه العميل خليه يقترح عليا لو مش متسجل اضيفه»: an unknown customer NAME in the customer picker offers
// «سجّله (Enter)»; Enter opens the register window with the name filled and the mobile focused; saving attaches the customer.
// A number keeps its old path. Usage: node tests/ux/customer-register-name.mjs
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = http.createServer((req, res) => { let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p === '/') p = '/index.html'; const f = path.resolve(ROOT, '.' + p);
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404).end('nf'); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ar-EG', serviceWorkers: 'block' });
  await ctx.route('**/*', r => r.request().url().startsWith(BASE) || r.request().url().startsWith('data:') ? r.continue() : r.abort());
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(BASE + 'index.html#sale'); await page.waitForFunction(() => window.__nx602);
  await page.locator('#btnAddLoyalty').click(); await page.keyboard.type('محمد عبد الفتاح'); await page.waitForTimeout(300);
  const note = await page.locator('.ux-cpick-note').innerText();
  assert.match(note, /مش مسجل/); assert.match(note, /سجّله/);
  await page.keyboard.press('Enter'); await page.locator('#novaQuickReg').waitFor();
  const d = await page.evaluate(() => ({ name: document.getElementById('novaQrName').value, phone: document.getElementById('novaQrPhone').value, focus: document.activeElement.id }));
  assert.deepEqual(d, { name: 'محمد عبد الفتاح', phone: '', focus: 'novaQrPhone' }, 'name filled, mobile asked');
  await page.keyboard.type('01012345678'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.novaAttachedCustomer && window.novaAttachedCustomer.name === 'محمد عبد الفتاح');
  console.log('  ok unknown name → register with the name filled → attached');
  // a number still goes the old way (mobile filled)
  const p2 = await ctx.newPage(); p2.on('pageerror', e => errors.push(e.message));
  await p2.goto(BASE + 'index.html#sale'); await p2.waitForFunction(() => window.__nx602);
  await p2.locator('#btnAddLoyalty').click(); await p2.keyboard.type('01099998888'); await p2.waitForTimeout(300);
  assert.match(await p2.locator('.ux-cpick-note').innerText(), /الرقم ده مش مسجل/);
  await p2.keyboard.press('Enter'); await p2.locator('#novaQuickReg').waitFor();
  assert.equal(await p2.evaluate(() => document.getElementById('novaQrPhone').value), '01099998888');
  console.log('  ok unknown number unchanged');
  assert.deepEqual(errors, []);
  console.log('PASS customer-register-name');
} finally { await browser.close(); server.close(); }
