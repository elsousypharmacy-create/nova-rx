// PHASE7 (11 Dec 2026): one way to tell the person something.
// Forty places in the app call window.novaToast / window.showToast «if it exists», and nothing defined them, so their
// messages never showed (for example a cashier pressing «افتح الوردية» got no answer at all). app/595-feedback.js defines
// both on the app's own toast strip, and the browser's grey alert box becomes an error toast with the same words.
// Nothing is sent anywhere: every non-GET request is blocked and counted.
// Run: python3 -m http.server 8765 --bind 127.0.0.1 & node tests/ux/phase7-polish.mjs
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';

const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8765/';
const origin = new URL(BASE).origin;
const OUT = 'test-results/phase7-polish';
mkdirSync(OUT, { recursive: true });

let writes = 0;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.route('**/*', async (r) => {
  const q = r.request(), u = q.url();
  if (q.method() !== 'GET' && q.method() !== 'HEAD') { writes++; return r.abort(); }
  return u.startsWith(origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort();
});
await ctx.addInitScript(() => {
  try { if (!sessionStorage.getItem('p7-seeded')) { localStorage.clear(); sessionStorage.setItem('p7-seeded', '1'); localStorage.setItem('nova-rx-language', 'ar'); } } catch (e) {}
  window.print = function () {};
});

const fails = [];
let shots = 0;
const page = await ctx.newPage();
const errors = [];
const dialogs = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); d.dismiss().catch(() => {}); });
async function step(name, fn) {
  try { await fn(); console.log('  ok  ', name); }
  catch (e) {
    fails.push(name); console.log('  FAIL', name, '\n    ', String(e.message).split('\n').slice(0, 10).join('\n     '));
    try {
      const file = OUT + '/' + name.slice(0, 30).replace(/[^a-z0-9-]+/gi, '_') + '.jpg';
      await page.screenshot({ path: file, type: 'jpeg', quality: 55 });
      if (process.env.CI && shots < 2) { shots++; console.log('PHASE7-SHOT ' + name.slice(0, 30) + ' BEGIN\n' + readFileSync(file).toString('base64').replace(/.{1,2000}/g, '$&\n') + 'PHASE7-SHOT END'); }
    } catch (_) {}
  }
}
const toasts = () => page.evaluate(() => [].map.call(document.querySelectorAll('#toastContainer .toast'), (t) => ({ text: t.textContent.trim(), cls: t.className, role: t.getAttribute('role') })));
const clear = () => page.evaluate(() => { const c = document.getElementById('toastContainer'); if (c) c.replaceChildren(); });

await page.goto(BASE + '#sale', { waitUntil: 'load' });
await page.waitForFunction(() => window.novaSwitchPage && window.novaAuth && window.novaPerms, null, { timeout: 30000 });
console.log('PHASE7 polish: one toast strip for every message, no browser alert box');

await step('the toast strip is ready a few seconds after start', async () => {
  await page.waitForFunction(() => typeof window.novaToast === 'function' && typeof window.showToast === 'function', null, { timeout: 20000 });
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('toastContainer')).pointerEvents), 'none', 'the strip never blocks a click');
});

await step('a message shows once, errors are announced, at most three at a time', async () => {
  await clear();
  await page.evaluate(() => { window.showToast('تم الحفظ', 'success'); window.showToast('تم الحفظ', 'success'); });
  let t = await toasts();
  assert.equal(t.length, 1, 'the same words twice show once');
  assert.ok(t[0].cls.includes('success') && t[0].role === 'status');
  await page.evaluate(() => { ['واحد', 'اتنين', 'تلاتة'].forEach((m) => window.novaToast(m)); window.novaToast('تعذر الحفظ', 'error'); });
  t = await toasts();
  assert.equal(t.length, 3, 'three at most: ' + JSON.stringify(t));
  assert.equal(t[2].text, 'تعذر الحفظ'); assert.ok(t[2].cls.includes('error') && t[2].role === 'alert');
  await page.waitForTimeout(3900);
  t = await toasts();
  assert.deepEqual(t.map((x) => x.text), ['تعذر الحفظ'], 'ordinary ones leave after a few seconds, the error stays a little longer');
  await page.waitForTimeout(1400);
  assert.equal((await toasts()).length, 0);
});

await step('a refused step is told on the strip, not in the browser box', async () => {
  await clear();
  await page.evaluate(async () => {
    const A = window.novaAuth;
    await A.createAccount({ name: 'أحمد', password: 'owner-pass-1' }); await A.signIn('أحمد', 'owner-pass-1');
    await A.createAccount({ name: 'سارة', role: 'cashier', password: 'staff-pass-1' });
    await A.createAccount({ name: 'ليلى', role: 'accountant', password: 'staff-pass-1' });
    await A.signIn('سارة', 'staff-pass-1');
  });
  assert.equal(await page.evaluate(() => window.novaAuthUI.allow('sale.cancel')), false);
  const t = await toasts();
  assert.ok(t.some((x) => x.text.includes('ليس لديك صلاحية') && x.cls.includes('error')), JSON.stringify(t));
  assert.deepEqual(dialogs, [], 'no browser box');
});

await step('the accountant pressing open shift now gets an answer (it used to show nothing)', async () => {
  await clear();
  await page.evaluate(() => window.novaAuth.signIn('ليلى', 'staff-pass-1'));
  await page.evaluate(() => window.novaShiftOpen.openDialog());
  const t = await toasts();
  assert.ok(t.some((x) => x.text.includes('صلاحية') && x.cls.includes('error')), 'the refusal shows: ' + JSON.stringify(t));
  assert.equal(await page.locator('.nova-shift-modal').count(), 0, 'no open-shift window without the right');
});

await step('the app asks its own question: one close button, Enter says yes, Esc and the close say no', async () => {
  const ask = () => page.evaluate(() => { window.__dlgAns = 'open'; window.novaDialog.confirm('حذف طلبية المورد؟\nمش هتظهر تاني.', { title: 'حذف الطلبية', ok: 'احذف' }).then((v) => { window.__dlgAns = v; }); });
  const answer = () => page.waitForFunction(() => window.__dlgAns !== 'open', null, { timeout: 4000 }).then(() => page.evaluate(() => window.__dlgAns));
  await page.waitForFunction(() => window.novaDialog && typeof window.novaDialog.confirm === 'function', null, { timeout: 20000 });
  await ask();
  const box = page.locator('#novaDlg [role=alertdialog]');
  await box.waitFor({ timeout: 4000 });
  const look = await page.evaluate(() => {
    const d = document.querySelector('#novaDlg');
    return { closes: d.querySelectorAll('.modal-header button').length, title: d.querySelector('#novaDlgTitle').textContent, ok: d.querySelector('#novaDlgOk').textContent, no: d.querySelector('#novaDlgCancel').textContent, focus: document.activeElement && document.activeElement.id, text: d.querySelector('#novaDlgText').textContent };
  });
  const ink = await page.evaluate(() => ['#novaDlgTitle', '#novaDlgText'].map((q) => { const e = document.querySelector(q), r = e.getBoundingClientRect(), c = getComputedStyle(e).color.match(/\d+/g).map(Number); return { shown: r.width > 0 && r.height > 0, dark: c[0] + c[1] + c[2] < 200 }; }));
  assert.deepEqual(ink, [{ shown: true, dark: true }, { shown: true, dark: true }], 'title and words are shown in dark ink');
  assert.deepEqual(look, { closes: 1, title: 'حذف الطلبية', ok: 'احذف', no: 'رجوع', focus: 'novaDlgOk', text: 'حذف طلبية المورد؟\nمش هتظهر تاني.' });
  { const file = OUT + '/question-box.jpg'; await page.screenshot({ path: file, type: 'jpeg', quality: 60 }); if (process.env.CI) console.log('PHASE7-LOOK BEGIN\n' + readFileSync(file).toString('base64').replace(/.{1,2000}/g, '$&\n') + 'PHASE7-LOOK END'); }
  await page.keyboard.press('Enter');
  assert.equal(await answer(), true, 'Enter = yes');
  await ask(); await box.waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await answer(), false, 'Esc = no');
  await ask(); await box.waitFor();
  await page.locator('#novaDlgClose').click();
  assert.equal(await answer(), false, 'the close = no');
  await ask(); await box.waitFor();
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'novaDlgCancel', 'Tab stays inside');
  await page.keyboard.press('Enter');
  assert.equal(await answer(), false, 'Enter on «رجوع» = no');
  assert.equal(await page.locator('#novaDlg').count(), 0);
  assert.deepEqual(dialogs, [], 'no browser box');
});

await step('the server-link switch and the sticker «clear» ask in the same box (Esc changes nothing)', async () => {
  const shown = () => page.locator('#novaDlg [role=alertdialog]').waitFor({ timeout: 4000 }).then(() => page.locator('#novaDlgText').textContent());
  await page.evaluate(() => window.novaSwitchPage('settings'));
  await page.locator('#novaBackendToggle').waitFor({ state: 'attached', timeout: 15000 });
  await page.evaluate(() => document.getElementById('novaBackendToggle').click());
  assert.match(await shown(), /تفعيل الربط بسيرفر الإنتاج/);
  await page.keyboard.press('Escape');
  await page.locator('#novaDlg').waitFor({ state: 'detached', timeout: 4000 });
  assert.equal(await page.evaluate(() => localStorage.getItem('novaBackend.enabled')), null, 'Esc left the server link off');
  await page.evaluate(() => window.novaSwitchPage('sale'));
  await page.locator('#nlClearDraft').waitFor({ state: 'attached', timeout: 15000 });
  await page.evaluate(() => document.getElementById('nlClearDraft').click());
  assert.match(await shown(), /مسح مسودة الاستيكرات/);
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'novaDlgCancel', 'a clear starts on «رجوع»');
  await page.keyboard.press('Escape');
  await page.locator('#novaDlg').waitFor({ state: 'detached', timeout: 4000 });
  await page.evaluate(() => document.getElementById('nlClearDraft').click());
  await shown(); await page.locator('#novaDlgOk').click();
  await page.locator('#novaDlg').waitFor({ state: 'detached', timeout: 4000 });
  assert.deepEqual(dialogs, [], 'no browser box');
});

await step('nothing was sent, no browser box and no page errors', async () => {
  assert.equal(writes, 0, 'non-GET requests');
  assert.deepEqual(dialogs, []);
  assert.deepEqual(errors, []);
});

await browser.close();
if (fails.length) throw new Error('phase7-polish failed: ' + fails.join(' | '));
console.log('PHASE7-POLISH: all passed');
