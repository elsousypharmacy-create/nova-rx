// NEEDS-ROWS (owner 2026-12-07 «اعمله», desktop >=1200 only): the «طلب» rail is rows of one group like the receiving rail —
// خلصانين / نواقص are filter rows (name right, count left), «الموردين» a list row, «تكفي» a label + one 158px field.
// Below 1200 nothing changes.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'ar-EG', serviceWorkers: 'block' });
  await ctx.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { try { localStorage.setItem('nova-rx-language', 'ar'); } catch {} });
  await page.goto(BASE + 'index.html?pur=needs', { waitUntil: 'load' });
  let f = null;
  for (let i = 0; i < 80 && !f; i++) { f = page.frames().find(x => /purchases\?shell=1/.test(x.url())); if (!f) await page.waitForTimeout(250); }
  assert.ok(f, 'purchases frame opened');
  await f.waitForSelector('#needsRailOpen #counterLowBtn', { state: 'visible', timeout: 20000 });
  return { ctx, page, f, errors };
}
const shape = () => {
  const box = (e) => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return { radius: c.borderTopLeftRadius, top: c.borderTopWidth, bottom: c.borderBottomWidth, bg: c.backgroundColor, h: Math.round(r.height), x: Math.round(r.left), w: Math.round(r.width) }; };
  const out = document.getElementById('counterOutBtn'), low = document.getElementById('counterLowBtn');
  const lowB = low.querySelector('b').getBoundingClientRect(), lowL = low.querySelector('span').getBoundingClientRect();
  return { out: box(out), low: box(low), stacked: low.getBoundingClientRect().top >= out.getBoundingClientRect().bottom - 1, countLeft: lowB.right < lowL.left,
    sup: box(document.getElementById('inlineSupplierBtn')), cov: box(document.querySelector('.needs-sel-wrap')), sel: box(document.getElementById('coverageSelect')), countX: Math.round(lowB.left) };
};
try {
  {
    const { ctx, f, errors } = await open(1366, 768);
    const s = await f.evaluate(shape);
    for (const k of ['out', 'low', 'sup', 'cov']) {
      assert.equal(s[k].radius, '0px', k + ' is a row, not a rounded box'); assert.equal(s[k].top, '0px', k + ' has no box border');
      assert.equal(s[k].bottom, '1px', k + ' rows split by a thin line'); assert.equal(s[k].bg, 'rgba(0, 0, 0, 0)', k + ' has no own surface');
    }
    assert.ok(s.stacked, 'خلصانين above نواقص (one column of rows)');
    assert.ok(s.countLeft, 'count sits at the end (left) of its row');
    assert.ok(s.out.h >= 44 && s.low.h >= 44, 'filter rows are 44px');
    assert.equal(s.sel.w, 158, '«تكفي» field is 158px like the receiving fields');
    assert.ok(s.sel.x === s.low.x && s.countX === s.low.x && s.sup.x === s.low.x, 'field, counts and rows start on one edge (review: was 8px inside) ' + JSON.stringify([s.sel.x, s.countX, s.sup.x, s.low.x]));
    // filter still works: pressing «نواقص» marks it and shows the pressed row colour
    await f.click('#counterLowBtn'); await f.waitForTimeout(200);
    const pr = await f.evaluate(() => ({ p: document.getElementById('counterLowBtn').getAttribute('aria-pressed'), bg: getComputedStyle(document.getElementById('counterLowBtn')).backgroundColor, n: getComputedStyle(document.getElementById('countLowStock')).color }));
    assert.equal(pr.p, 'true', '«نواقص» filter toggles'); assert.equal(pr.n, 'rgb(146, 64, 14)', 'pressed count is dark enough (4.5:1 on light blue)'); assert.equal(pr.bg, 'rgb(230, 244, 250)', 'pressed row is light blue');
    await f.click('#counterLowBtn'); await f.waitForTimeout(150);
    assert.deepEqual(errors, [], 'no page errors');
    console.log('  ok 1366 rows', JSON.stringify({ out: s.out.h, sup: s.sup.h, sel: s.sel.w }));
    await ctx.close();
  }
  {
    const { ctx, f } = await open(1024, 768);
    const s = await f.evaluate(shape);
    assert.notEqual(s.low.radius, '0px', 'tablet keeps its tiles (desktop-only change)');
    console.log('  ok 1024 unchanged');
    await ctx.close();
  }
  console.log('PASS needs-rows');
} finally { await browser.close(); }
