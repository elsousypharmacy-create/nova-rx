// STOCK-COUNT open box: the open-box part of a count (strips / tablets) must land on its own lot, so the stock after closing
// is exactly what was counted. Regression for the lot id mismatch ('lot expiry' vs the receipt rows' 'lot\0expiry'):
// a shortage like −0.25 box was dropped (the extra lot row was clamped to 0) and a surplus showed up as a second copy of the lot.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8765/';
let n = 0;
const t = async (name, fn) => {
  try { await fn(); }
  catch (e) { console.log('  FAIL', name, '\n   ', String(e.message).split('\n')[0]); process.exit(1); }
  n++; console.log('  ok', name);
};

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'ar-EG' });
await ctx.route('**/*', r => {
  const u = r.request().url();
  if (u.startsWith(new URL(BASE).origin) || u.startsWith('data:')) return r.continue();
  return r.abort();
});
await ctx.route('**/emergency/stock.json', r => r.fulfill({ status: 404, body: '' }));
await ctx.addInitScript(() => {
  try { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); sessionStorage.setItem('seeded', '1'); } localStorage.setItem('nova-rx-language', 'ar'); } catch {}
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.goto(BASE, { waitUntil: 'load' });
await page.waitForFunction(() => window.novaStock && window.novaUnits && window.NOVA_DEMO, null, { timeout: 15000 });
await page.evaluate(async () => {
  if (window.novaLazy && window.novaLazy.load) await window.novaLazy.load();
  if (!window.novaStockCount && window.novaPageViews) window.novaPageViews.openTool('novaStockCount');
});
await page.waitForFunction(() => window.novaStockCount && typeof window.novaStockCount.close === 'function', null, { timeout: 15000 });

// one scenario on a fresh item: lots A=40, B=42 with B already open by 0.75 box (41.25), then counted as given
const run = (key, pack, counts) => page.evaluate(async ({ key, pack, counts }) => {
  const S = window.novaStock, C = window.novaStockCount;
  window.novaUnits.setPackaging(key, pack);
  S.addLot({ key, lot: 'TA', expiry: '2029-06-30', qty: 40, cost: 10 }, 'T-' + key + '-A');
  S.addLot({ key, lot: 'TB', expiry: '2029-09-30', qty: 42, cost: 10 }, 'T-' + key + '-B');
  S.adjustFraction({ key, lot: 'TB', expiry: '2029-09-30', qty: -0.75, cost: 10 }, 'T-' + key + '-open');
  const lots = () => S.lots(key).map(l => [l.lot, Math.round(l.onHand * 1e6) / 1e6]);
  const before = { avail: S.available(key), lots: lots() };
  const sess = C.start(); C.addProduct(key, sess.id);
  C.setCount(sess.id, key, 'TA', '2029-06-30', counts[0]);
  C.setCount(sess.id, key, 'TB', '2029-09-30', counts[1]);
  C.lock(sess.id);
  await C.close(sess.id, 'فقد / سرقة');
  return { before, after: { avail: Math.round(S.available(key) * 1e6) / 1e6, lots: lots() } };
}, { key, pack, counts });

const keys = await page.evaluate(() => window.NOVA_DEMO.products.filter(p => p && p.barcode).slice(0, 3).map(p => String(window.novaStock.keyOf(p))));

await t('an open-box part sits on its own lot (no second copy of the lot)', async () => {
  const r = await run(keys[0], { stripsPerBox: 1, unitsPerStrip: 20 }, [{ boxes: '40', tablets: '0' }, { boxes: '40', tablets: '0' }]);
  assert.deepEqual(r.before.lots, [['TA', 40], ['TB', 41.25]]);
  assert.equal(r.before.avail, 81.25);
  assert.deepEqual(r.after.lots, [['TA', 40], ['TB', 40]], 'shortage 1.25 = 1 box out + 0.25 open-box part');
  assert.equal(r.after.avail, 80);
});

await t('surplus of tablets: stock after closing is the counted one', async () => {
  const r = await run(keys[1], { stripsPerBox: 1, unitsPerStrip: 20 }, [{ boxes: '40', tablets: '5' }, { boxes: '41', tablets: '15' }]);
  assert.deepEqual(r.after.lots, [['TA', 40.25], ['TB', 41.75]]);
  assert.equal(r.after.avail, 82);
});

await t('strips + tablets: a shortage smaller than one box is not lost', async () => {
  const r = await run(keys[2], { stripsPerBox: 2, unitsPerStrip: 10 }, [{ boxes: '39', strips: '1', tablets: '0' }, { boxes: '41', strips: '0', tablets: '5' }]);
  assert.deepEqual(r.after.lots, [['TA', 39.5], ['TB', 41.25]]);
  assert.equal(r.after.avail, 80.75);
});

await t('no page errors', async () => { assert.deepEqual(errors, []); });
await browser.close();
console.log('PASS ui stock count open box:', n, 'cases');
