// RCV-WHITE + SHIFT-BACK (owner 2026-12-07, desktop only):
// - «الطلبيات › استلام» rail is white like the sale rail; supplier / invoice number / date are rows of one group split by a
//   thin line (no box per field), their fields line up on one edge, and the total + «استلام الفاتورة» sit at the bottom.
// - the shift page rail has a «الحسابات» row on top that goes back to الحسابات (wide screens only; English says «Accounts»).
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
async function open(w, h, lang, path) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'ar-EG', serviceWorkers: 'block' });
  await ctx.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(l => { try { localStorage.setItem('nova-rx-language', l); } catch {} }, lang);
  await page.goto(BASE + path, { waitUntil: 'load' });
  return { ctx, page, errors };
}
try {
  // receiving rail at 1366x768
  {
    const { ctx, page, errors } = await open(1366, 768, 'ar', 'index.html?pur=receive');
    let f = null;
    for (let i = 0; i < 60 && !f; i++) { f = page.frames().find(x => /embed=receiving/.test(x.url())); if (!f) await page.waitForTimeout(250); }
    assert.ok(f, 'receiving frame opened');
    await f.waitForSelector('aside.rcv-side #rcvOk', { timeout: 20000 });
    const m = await f.evaluate(() => {
      const side = document.querySelector('aside.rcv-side'), sr = side.getBoundingClientRect();
      const rows = [document.querySelector('.rcv-side .rcv-supbox'), ...document.querySelectorAll('.rcv-side .rcv-meta>label')];
      const fields = [document.getElementById('rcvSup'), document.getElementById('rcvInv'), document.getElementById('rcvDate')];
      const ok = document.getElementById('rcvOk').getBoundingClientRect();
      return {
        bg: getComputedStyle(side).backgroundColor,
        rows: rows.map(r => { const c = getComputedStyle(r); return { top: c.borderTopWidth, radius: c.borderTopLeftRadius, bg: c.backgroundColor, bottom: c.borderBottomWidth }; }),
        lefts: fields.map(x => Math.round(x.getBoundingClientRect().left)),
        widths: fields.map(x => Math.round(x.getBoundingClientRect().width)),
        okGap: Math.round(sr.bottom - ok.bottom),
        sumBg: getComputedStyle(document.querySelector('.rcv-side .rcv-dlg-f')).backgroundColor
      };
    });
    assert.equal(m.bg, 'rgb(255, 255, 255)', 'receiving rail is white');
    for (const r of m.rows) {
      assert.equal(r.top, '0px', 'no box around a field row'); assert.equal(r.radius, '0px', 'row is not a rounded box');
      assert.equal(r.bg, 'rgba(0, 0, 0, 0)', 'row has no own surface'); assert.equal(r.bottom, '1px', 'rows split by a thin line');
    }
    assert.ok(Math.max(...m.lefts) - Math.min(...m.lefts) <= 1, 'fields line up on one edge ' + m.lefts);
    assert.ok(Math.max(...m.widths) - Math.min(...m.widths) <= 1, 'fields have one width ' + m.widths);
    assert.equal(m.sumBg, 'rgba(0, 0, 0, 0)', 'no grey block behind the total');
    assert.ok(m.okGap <= 24, '«استلام الفاتورة» sits at the bottom of the rail (gap ' + m.okGap + ')');
    assert.deepEqual(errors, [], 'no page errors');
    console.log('  ok receiving rail', JSON.stringify(m.lefts), 'button gap', m.okGap);
    await ctx.close();
  }
  // shift rail: back row on wide screens, goes to الحسابات
  {
    const { ctx, page, errors } = await open(1366, 768, 'ar', 'index.html#shift');
    const back = page.locator('#novaPageView>.nx-rail>.nx-shift-back [data-shift-back]');
    await back.waitFor({ state: 'visible', timeout: 10000 });
    assert.equal((await back.innerText()).trim(), 'الحسابات');
    const pos = await page.evaluate(() => { const b = document.querySelector('.nx-shift-back').getBoundingClientRect(), r = document.querySelector('#novaPageView>.nx-rail').getBoundingClientRect(); return { top: Math.round(b.top - r.top), h: Math.round(document.querySelector('[data-shift-back]').getBoundingClientRect().height) }; });
    assert.ok(pos.top <= 16, 'back row is the first thing in the rail');
    assert.ok(pos.h >= 40, 'back row is at least 40px');
    await back.click(); await page.waitForTimeout(400);
    const st = await page.evaluate(() => ({ page: document.body.dataset.activePage, view: document.body.dataset.novaView || '', hash: location.hash }));
    assert.deepEqual(st, { page: 'reports', view: '', hash: '#reports' }, 'back row opens الحسابات');
    assert.deepEqual(errors, [], 'no page errors');
    console.log('  ok shift back row', JSON.stringify(pos));
    await ctx.close();
  }
  // review: 1240 (the 1200-1319 media band), roles that lose «الحسابات», a role without reports.view
  {
    const { ctx, page, errors } = await open(1240, 768, 'ar', 'index.html#shift');
    const back = page.locator('[data-shift-back]');
    await back.waitFor({ state: 'visible', timeout: 10000 });
    assert.ok((await back.boundingBox()).height >= 44, 'back row is 44px (list row)');
    await page.evaluate(() => { document.querySelector('.nova-nav .nova-tab[data-page="reports"]').hidden = true; window.dispatchEvent(new Event('nova-nav-roles')); });
    assert.equal(await page.locator('[data-shift-back]:visible').count(), 0, 'back row hides when «الحسابات» is hidden by a role change');
    await page.evaluate(() => { document.querySelector('.nova-nav .nova-tab[data-page="reports"]').hidden = false; window.dispatchEvent(new Event('nova-nav-roles')); });
    assert.equal(await page.locator('[data-shift-back]:visible').count(), 1, 'back row returns with «الحسابات»');
    await page.evaluate(() => { const P = window.novaPerms; if (P) P.can = (k) => k !== 'reports.view'; else window.novaPerms = { can: (k) => k !== 'reports.view' }; window.dispatchEvent(new Event('nova-nav-roles')); });
    assert.equal(await page.locator('[data-shift-back]:visible').count(), 0, 'no back row for a role without reports.view (it would land on the shift page again)');
    assert.deepEqual(errors, [], 'no page errors');
    console.log('  ok 1240 + roles');
    await ctx.close();
  }
  // review: a short window still reaches «استلام الفاتورة» with the new-supplier row open
  {
    const { ctx, page } = await open(1280, 480, 'ar', 'index.html?pur=receive');
    let f = null;
    for (let i = 0; i < 60 && !f; i++) { f = page.frames().find(x => /embed=receiving/.test(x.url())); if (!f) await page.waitForTimeout(250); }
    await f.waitForSelector('aside.rcv-side #rcvOk', { timeout: 20000 });
    await f.selectOption('#rcvSup', '__new'); await page.waitForTimeout(200);
    const r = await f.evaluate(() => { const a = document.querySelector('aside.rcv-side'); a.scrollTop = a.scrollHeight; const b = document.getElementById('rcvOk').getBoundingClientRect(), ar = a.getBoundingClientRect(); return { inView: b.bottom <= ar.bottom + 1 && b.top >= ar.top, addGreen: getComputedStyle(document.getElementById('rcvSupAdd')).backgroundColor === getComputedStyle(document.getElementById('rcvOk')).backgroundColor }; });
    assert.ok(r.inView, '«استلام الفاتورة» reachable in a 480px window');
    assert.ok(!r.addGreen, '«إضافة» is not a second green button');
    console.log('  ok short window + new supplier');
    await ctx.close();
  }
  // English: «Accounts»
  {
    const { ctx, page } = await open(1366, 768, 'en', 'index.html#shift');
    const back = page.locator('[data-shift-back]');
    await back.waitFor({ state: 'visible', timeout: 10000 });
    assert.equal((await back.innerText()).trim(), 'Accounts');
    console.log('  ok English label');
    await ctx.close();
  }
  // below 1200 «الوردية» is its own tab: no back row
  {
    const { ctx, page } = await open(1024, 768, 'ar', 'index.html#shift');
    await page.waitForTimeout(1500);
    assert.equal(await page.locator('[data-shift-back]:visible').count(), 0, 'no back row at 1024');
    console.log('  ok hidden at 1024');
    await ctx.close();
  }
  console.log('PASS rcv-white-shift-back');
} finally { await browser.close(); }
