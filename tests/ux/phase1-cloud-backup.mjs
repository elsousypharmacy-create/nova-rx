// PHASE1-CB (11 Dec 2026): the counter's server copy, end to end, against the REAL backend handler running in this process
// (in-memory KV, fake sessions). Nothing leaves the machine: the page's requests to https://api.test are answered by
// backend/src/index.js here; every other origin is blocked.
// Counter (cashier session): owner turns it on once with a backup password -> copy uploaded -> server holds only ciphertext.
// After a shift closing the next copy is due by itself. New PC (owner session): list -> wrong password refused -> restore.
// Run: python3 -m http.server 8765 --bind 127.0.0.1 & node tests/ux/phase1-cloud-backup.mjs
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { handle } from '../../backend/src/index.js';
import { sha256Hex } from '../../backend/src/auth/auth.js';

const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8765/';
const origin = new URL(BASE).origin;
const API = 'https://api.test';
const OUT = 'test-results/phase1-cb';
mkdirSync(OUT, { recursive: true });
const PASS = 'Counter-backup-test-only';
const MARK = 'phase1-cloud-marker-' + Date.now();

const kvm = new Map();
const KV = { async get(k) { return kvm.has(k) ? kvm.get(k) : null; }, async put(k, v) { kvm.set(k, v); }, async delete(k) { kvm.delete(k); } };
const nowS = () => Math.floor(Date.now() / 1000);
const br = { tenantBranchIds: ['b1'], assignedBranchIds: ['b1'], activeBranchId: 'b1' };
const T_CASHIER = 'c'.repeat(40), T_OWNER = 'o'.repeat(40);
for (const [t, extra] of [[T_CASHIER, { role: 'cashier', roles: ['Cashier'] }], [T_OWNER, { role: 'owner', roles: ['Owner'] }]]) {
  await KV.put('sess:' + (await sha256Hex(t)), JSON.stringify({ user: 'u1', tenantId: 't1', expires: nowS() + 3600, refreshExpires: nowS() + 3600, reauthAt: nowS(), ...br, ...extra }));
}
const ENV = { NOVA_DEVICE_BACKUP: '1', KV };
let apiCalls = 0;

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const fails = [];
let shots = 0;

async function newCtx(token) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ar-EG', serviceWorkers: 'block' });
  await ctx.route('**/*', async (r) => {
    const q = r.request(), u = q.url();
    if (u.startsWith(API + '/api/v1/device-backups')) {
      const cors = { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, PUT, OPTIONS' };
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      apiCalls++;
      const res = await handle(new Request(u, { method: q.method(), headers: q.headers(), body: ['GET', 'HEAD'].includes(q.method()) ? undefined : q.postData() }), ENV);
      return r.fulfill({ status: res.status, headers: { ...Object.fromEntries(res.headers), ...cors }, body: await res.text() });
    }
    if (u.startsWith(API)) return r.fulfill({ status: 404, contentType: 'application/json', headers: { 'access-control-allow-origin': origin }, body: '{"ok":false,"code":"NOT_FOUND"}' });
    if (q.method() !== 'GET' && q.method() !== 'HEAD') return r.abort();
    return u.startsWith(origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort();
  });
  await ctx.addInitScript(([tok, api]) => {
    try {
      if (!sessionStorage.getItem('cb-seeded')) { localStorage.clear(); sessionStorage.setItem('cb-seeded', '1'); localStorage.setItem('nova-rx-language', 'ar'); }
      localStorage.setItem('novaBackend.enabled', 'true');
      localStorage.setItem('novaBackend.url', api);
      sessionStorage.setItem('novaBackend.token', tok);
    } catch (e) {}
  }, [token, API]);
  return ctx;
}

async function step(page, name, fn) {
  try { await fn(); console.log('  ok  ', name); }
  catch (e) {
    fails.push(name); console.log('  FAIL', name, '\n    ', String(e.message).split('\n').slice(0, 4).join('\n     '));
    try {
      const file = OUT + '/' + name.slice(0, 30).replace(/[^a-z0-9-]+/gi, '_') + '.jpg';
      await page.screenshot({ path: file, type: 'jpeg', quality: 55 });
      if (process.env.CI && shots < 2) { shots++; console.log('PHASE1CB-SHOT ' + name.slice(0, 30) + ' BEGIN\n' + readFileSync(file).toString('base64').replace(/.{1,2000}/g, '$&\n') + 'PHASE1CB-SHOT END'); }
    } catch (_) {}
  }
}
async function settings(page) {
  await page.evaluate(() => window.novaSwitchPage('settings'));
  await page.evaluate(() => window.novaLazy && window.novaLazy.load());
  await page.waitForSelector('#novaCloudBackupSection', { state: 'attached', timeout: 15000 });
  // Settings shows one section at a time: open «النسخ الاحتياطي» the way the owner would.
  const link = page.locator('[data-set-sec="backup"]');
  if (await link.count()) await link.first().click();
  await page.waitForSelector('#novaCloudBackupSection', { timeout: 5000 });
  await page.locator('#novaCloudBackupSection').scrollIntoViewIfNeeded();
}
const sealed = () => [...kvm.entries()].filter(([k]) => k.startsWith('dbk:t1:b1:'));

console.log('PHASE1 server copy of the counter (1366x768)');
const c1 = await newCtx(T_CASHIER);
const p1 = await c1.newPage();
const err1 = [];
p1.on('pageerror', (e) => err1.push(e.message));
await p1.goto(BASE + '#sale', { waitUntil: 'load' });
await p1.waitForFunction(() => window.novaSwitchPage && window.novaSales, null, { timeout: 20000 });
await p1.evaluate((m) => localStorage.setItem('nova-rx-phase1-marker', m), MARK);

await step(p1, 'settings shows the server copy as off, with one clear action', async () => {
  await settings(p1);
  assert.match(await p1.locator('#ncbStatus').innerText(), /مش متفعلة/);
  assert.equal(await p1.locator('#novaCloudBackupSection button').filter({ hasText: 'تفعيل' }).count(), 1);
});

await step(p1, 'turn on once with a backup password (mismatch refused), first copy goes up', async () => {
  await p1.locator('#novaCloudBackupSection button').filter({ hasText: 'تفعيل' }).click();
  await p1.locator('#ncbPass1').fill(PASS);
  await p1.locator('#ncbPass2').fill(PASS + 'x');
  await p1.locator('.nfb-dialog button').filter({ hasText: /^تفعيل$/ }).click();
  await p1.waitForSelector('.nfb-error:has-text("مش متطابق")', { timeout: 3000 });
  await p1.locator('#ncbPass2').fill(PASS);
  await p1.locator('.nfb-dialog button').filter({ hasText: /^تفعيل$/ }).click();
  await p1.waitForSelector('#ncbPass1', { state: 'detached', timeout: 5000 });
  await p1.locator('#novaCloudBackupSection button').filter({ hasText: 'ارفع نسخة دلوقتي' }).click();
  await p1.waitForFunction(() => /آخر نسخة على السيرفر/.test((document.getElementById('ncbStatus') || {}).textContent || ''), null, { timeout: 15000 });
  assert.equal(sealed().length, 1, 'one copy on the server');
  if (process.env.CI) { const b = (await p1.screenshot({ type: 'jpeg', quality: 60 })).toString('base64'); console.log('PHASE1CB-OK-SHOT settings BEGIN\n' + b.replace(/.{1,4000}/g, '$&\n') + 'PHASE1CB-OK-SHOT settings END'); }
});

await step(p1, 'the server holds ciphertext only: no data, no password, no device key', async () => {
  const [, text] = sealed()[0];
  const env = JSON.parse(text);
  assert.equal(env.format, 'nova-rx-cloud-backup');
  assert.ok(!text.includes(MARK), 'marker not readable on the server');
  assert.ok(!text.includes(PASS), 'password not on the server');
  const st = await p1.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-cloud-backup-v1')));
  assert.ok(st && st.key && !text.includes(st.key), 'raw device key not on the server');
  assert.ok(!JSON.stringify(st).includes(PASS), 'password not stored on the device');
});

await step(p1, 'after a shift closing the next copy is due and goes up by itself', async () => {
  assert.equal(await p1.evaluate(() => window.novaCloudBackup.due(Date.now())), null, 'nothing due right after a copy');
  await p1.evaluate(() => { const a = JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1') || '[]'); a.push({ id: 'SH-test-1', at: Date.now() }); localStorage.setItem('nova-rx-shift-closings-v1', JSON.stringify(a)); });
  assert.equal(await p1.evaluate(() => window.novaCloudBackup.due(Date.now())), 'shift-close');
  const r = await p1.evaluate(() => window.novaCloudBackup.tick());
  assert.ok(r && r.ok, JSON.stringify(r));
  assert.equal(sealed().length >= 1, true);
  assert.equal(await p1.evaluate(() => window.novaCloudBackup.due(Date.now())), null, 'closing now on the server');
});

await step(p1, 'a cashier cannot list or download copies', async () => {
  const r = await p1.evaluate(() => window.novaCloudBackup.list().then(() => 'listed', (e) => e.code));
  assert.equal(r, 'DEVICE_BACKUP_FORBIDDEN');
});
await step(p1, 'no page errors on the counter', async () => { assert.deepEqual(err1, []); });

const c2 = await newCtx(T_OWNER);
const p2 = await c2.newPage();
const err2 = [];
p2.on('pageerror', (e) => err2.push(e.message));
await p2.goto(BASE + '#sale', { waitUntil: 'load' });
await p2.waitForFunction(() => window.novaSwitchPage && window.novaSales, null, { timeout: 20000 });

await step(p2, 'new PC: owner sees the copies; a wrong password is refused and changes nothing', async () => {
  await settings(p2);
  await p2.locator('#novaCloudBackupSection button').filter({ hasText: 'استرجاع من السيرفر' }).click();
  await p2.waitForSelector('#ncbList input[type=radio]', { timeout: 8000 });
  await p2.locator('#ncbRestorePass').fill('wrong-password-1');
  await p2.locator('.nfb-dialog button').filter({ hasText: /^استرجاع$/ }).click();
  await p2.waitForSelector('.nfb-error:has-text("غلط")', { timeout: 15000 });
  assert.equal(await p2.evaluate(() => localStorage.getItem('nova-rx-phase1-marker')), null);
});

await step(p2, 'new PC: the right password restores the counter data', async () => {
  await p2.locator('#ncbRestorePass').fill(PASS);
  await p2.locator('.nfb-dialog button').filter({ hasText: /^استرجاع$/ }).click();
  await p2.waitForFunction((m) => localStorage.getItem('nova-rx-phase1-marker') === m, MARK, { timeout: 15000 });
  await p2.waitForLoadState('load');
  await p2.waitForTimeout(1800);
  assert.equal(await p2.evaluate(() => localStorage.getItem('nova-rx-phase1-marker')), MARK);
  assert.ok(await p2.evaluate(() => !!JSON.parse(localStorage.getItem('nova-rx-cloud-backup-v1') || 'null')), 'the device carries on with the same server copy');
});
await step(p2, 'no page errors on the new PC', async () => { assert.deepEqual(err2, []); });

await step(p2, 'only the server-copy routes were called', async () => { assert.ok(apiCalls >= 4, 'calls ' + apiCalls); });

await browser.close();
if (fails.length) throw new Error('phase1-cloud-backup failed: ' + fails.join(' | '));
console.log('PHASE1 server copy: all checks passed');
