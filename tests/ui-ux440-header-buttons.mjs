// UX440: header buttons (WhatsApp / refresh) >=44px hit target, accessible names, focus ring. Fake data only, non-GET blocked.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8765/';
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
let n = 0;
try {
  for (const vp of [{ width: 1366, height: 768 }, { width: 390, height: 844 }]) {
    const ctx = await b.newContext({ viewport: vp, locale: 'ar-EG', serviceWorkers: 'block' });
    await ctx.route('**/*', r => {
      const q = r.request();
      if (q.method() !== 'GET') return r.abort();
      return q.url().startsWith(new URL(BASE).origin) ? r.continue() : r.abort();
    });
    const p = await ctx.newPage();
    await p.goto(BASE, { waitUntil: 'load' }); await p.waitForTimeout(1200);
    await p.evaluate(() => window.novaSwitchPage('reports')); await p.waitForTimeout(500); /* phones have no reports tab in the bar */
    /* WA-ICON + THEME-IN-SETTINGS (owner 2026-12-01): WhatsApp icon on every size; no day/night button in the top bar */
    assert.equal(await p.locator('#btnQuickTheme').isVisible(), false, 'theme button left the top bar');
    for (const id of ['novaWaBtn']) { /* UX-HIG 2026-12-04 (owner «نفذ»): refresh left the top bar, see below */
      const l = p.locator('#' + id);
      const box = await l.boundingBox();
      const min = vp.width > 1024 ? 36 : 44; /* mouse desktop 36 (UX209), touch sizes 44 */
      assert.ok(box && box.width >= min && box.height >= min, `${vp.width} #${id} ${JSON.stringify(box)}`);
      assert.ok((await l.getAttribute('aria-label') || '').trim().length > 2, id + ' aria-label');
      assert.ok((await l.getAttribute('title') || '').trim().length > 2, id + ' title');
      await l.focus();
      await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
      const o = await l.evaluate(e => { const s = getComputedStyle(e); return { w: s.outlineWidth, st: s.outlineStyle }; });
      assert.ok(o.st !== 'none' && parseFloat(o.w) >= 2, `${vp.width} #${id} focus ring ${JSON.stringify(o)}`);
    }
    assert.equal(await p.locator('#btnRefreshApp').isVisible(), false, 'refresh button left the top bar (auto-update)');
    assert.equal(await p.locator('#higMoreRefresh').count(), 1, 'update app & prices is in «⋯»');
    n++; console.log('  ok', vp.width); await ctx.close();
  }
  console.log('passed', n);
} finally { await b.close(); }
