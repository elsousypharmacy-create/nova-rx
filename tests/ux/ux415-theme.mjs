import { openWa } from '../lib/open-wa.mjs';
// Light only since 2026-12-05 (owner): every stored choice, time of day and device setting gives the light page; no invert filter.
// (Was UX416/q17: dark/light/time/auto switching; that switch is gone.)
// Fake data only. Run: python3 -m http.server 8765 --bind 127.0.0.1 & node tests/ux/ux415-theme.mjs   (SHOTS=dir to save screenshots)
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8765/', SHOTS = process.env.SHOTS || '';
const snapshot = readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8');
const origin = new URL(BASE).origin;
const NOW = Date.parse('2026-11-18T21:17:00+03:00');
const PHOTO = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="#4a90a4"/></svg>';
const msgs = [{ id: 'm1', dir: 'in', kind: 'in', text: 'عندكم بانادول؟', at: NOW - 3600e3 }, { id: 'm2', dir: 'in', kind: 'in', text: '[صورة]', at: NOW - 3000e3, media: { type: 'image', cached: true } }];
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
let n = 0; const ok = (m) => { n++; console.log('ok -', m); };
async function open({ pref, scheme = 'dark', lang = 'ar', vp = { width: 1280, height: 800 }, hash = '', path = 'index.html', touch = false, at = NOW, live = false }) {
  const ctx = await browser.newContext({ timezoneId: 'Etc/GMT-3' /* the test times are +03:00; CI runs in UTC */, viewport: vp, colorScheme: scheme, locale: lang === 'en' ? 'en-US' : 'ar-EG', serviceWorkers: 'block', hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
  await ctx.addInitScript(([p, l]) => { try { if (p) localStorage.setItem('nova-theme', p); localStorage.setItem('nova-rx-language', l); } catch (e) {} }, [pref, lang]);
  await ctx.route('**/*', (r) => {
    const q = r.request(), u = q.url(), cors = { 'Access-Control-Allow-Origin': origin };
    if (q.method() !== 'GET' && q.method() !== 'HEAD') return r.abort();
    if (u.includes('/emergency/stock.json')) return r.fulfill({ status: 200, contentType: 'application/json', body: snapshot });
    if (u.includes('/api/v1/inbox/history/')) {
      const j = (b) => r.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify(b) });
      if (u.includes('/media?')) return r.fulfill({ status: 200, headers: cors, contentType: 'image/svg+xml', body: PHOTO });
      if (u.includes('/send-media')) return j({ ok: true, enabled: false });
      if (u.includes('/conversations')) return j({ ok: true, conversations: [{ id: 'wa_1', customer: 'منى حسن', updatedAt: msgs.at(-1).at, count: 2, last: msgs.at(-1) }] });
      if (u.includes('/conversation?')) return j({ ok: true, conversation: { id: 'wa_1', customer: 'منى حسن', updatedAt: NOW, messages: msgs } });
      return j({ ok: true });
    }
    return u.startsWith(origin) || u.startsWith('data:') ? r.continue() : r.abort();
  });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  if (live) await page.clock.install({ time: new Date(at) }); else await page.clock.setFixedTime(new Date(at));
  await page.goto(BASE + path + (hash ? '#' + hash : ''), { waitUntil: 'load' }); await page.waitForTimeout(700);
  return { ctx, page, errors };
}
const root = (page) => page.evaluate(() => ({ t: document.documentElement.getAttribute('data-nova-theme'), p: document.documentElement.getAttribute('data-nova-theme-pref'), f: getComputedStyle(document.documentElement).filter, ls: localStorage.getItem('nova-theme'), tc: (document.querySelector('meta[name=theme-color]') || {}).content }));
// average brightness of the page (0-255) from a screenshot
const bright = async (page, clip) => { const buf = await page.screenshot(clip ? { clip } : {}); return page.evaluate(async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += (d[i] + d[i + 1] + d[i + 2]) / 3; return s / (d.length / 4); }, buf.toString('base64')); };
const pix = async (page, x, y) => { const buf = await page.screenshot({ clip: { x, y, width: 1, height: 1 } }); return page.evaluate(async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = 1; c.height = 1; const x = c.getContext('2d'); x.drawImage(img, 0, 0); return Array.from(x.getImageData(0, 0, 1, 1).data.slice(0, 3)); }, buf.toString('base64')); };

{ // night (21:17) on a dark device with nothing stored -> light
  const { ctx, page, errors } = await open({});
  const r = await root(page); assert.equal(r.t, 'light'); assert.equal(r.f, 'none'); assert.equal(r.ls, null, 'nothing stored by default');
  assert.ok(await bright(page) > 200, 'page is light: ' + await bright(page)); assert.deepEqual(errors, []); await ctx.close(); ok('night + dark device + nothing stored -> light, no filter');
}
{ // an old stored choice (dark / auto / time / junk) never brings dark back
  for (const pref of ['dark', 'auto', 'time', '<script>']) {
    const { ctx, page, errors } = await open({ pref }); const r = await root(page);
    assert.equal(r.t, 'light', 'stored ' + pref + ' -> light'); assert.equal(r.f, 'none'); assert.deepEqual(errors, []); await ctx.close();
  }
  ok('stored dark/auto/time/junk -> light');
}
{ // NovaTheme.set('dark') at runtime stays light; the browser bar colour is the light one
  const { ctx, page, errors } = await open({});
  await page.evaluate(() => window.NovaTheme.set('dark')); await page.waitForTimeout(200);
  assert.equal((await root(page)).t, 'light');
  assert.equal(await page.evaluate(() => document.querySelector('meta[name=theme-color]').getAttribute('content')), '#f5f5f7');
  assert.deepEqual(errors, []); await ctx.close(); ok('NovaTheme.set(dark) keeps light; bar colour #f5f5f7');
}
{ // no theme switch is offered in Settings (Arabic and English)
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ lang, hash: 'settings' }); await page.evaluate(() => window.novaSwitchPage && window.novaSwitchPage('settings')); await page.waitForTimeout(300);
    assert.equal(await page.locator('[data-nova-theme-btn]:visible').count(), 0, 'no visible theme buttons (' + lang + ')'); await ctx.close();
  }
  ok('no theme switch in Settings');
}
{ // purchases page is light too
  const { ctx, page, errors } = await open({ pref: 'dark', path: 'purchases.html' });
  const r = await root(page); assert.equal(r.t, 'light'); assert.equal(r.f, 'none'); assert.ok(await bright(page) > 200, 'purchases page is light: ' + await bright(page));
  assert.deepEqual(errors, []); await ctx.close(); ok('purchases page light even with stored dark');
}
{ // the theme code is identical on both pages
  const grab = (f) => { const h = readFileSync(new URL('../../' + f, import.meta.url), 'utf8'); const a = h.indexOf('<script id="NOVA_THEME_JS">'), b = h.indexOf('</style>', h.indexOf('id="NOVA_THEME_CSS"')) + 8; return h.slice(a, b); };
  assert.ok(grab('index.html').includes('NovaTheme') && grab('index.html') === grab('purchases.html'), 'index.html and purchases.html carry the same theme block'); ok('same theme block in index.html and purchases.html');
}
await browser.close();
console.log(`PASS ux415 theme (light only): ${n} groups`);
