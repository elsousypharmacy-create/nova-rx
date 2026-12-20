import { createRequire } from 'node:module'; import { existsSync, rmSync, appendFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL = 'https://nova-rx-fb1218.elsousypharmacy.workers.dev/'; const log = (...a) => appendFileSync('/tmp/live55/out.txt', a.join(' ') + '\n');
const W = +process.env.FB_W || 1920, H = +process.env.FB_H || 959;
rmSync('/tmp/pw-live55', { recursive: true, force: true });
const ctx = await chromium.launchPersistentContext('/tmp/pw-live55', { viewport: { width: W, height: H }, locale: 'ar-EG', args: ['--no-sandbox'] });
const page = ctx.pages()[0] || await ctx.newPage();
const meas = () => page.evaluate(() => { const q = s => document.querySelector(s); const r = e => e && (b => [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)])(e.getBoundingClientRect()); const bar = q('#novaUpdBar'); return { build: document.documentElement.getAttribute('data-nx-build'), ctl: !!navigator.serviceWorker.controller, nav: r(q('.nova-nav')), confirm: r(q('#novaConfirmBtn,.nova-confirm,[data-sale-confirm]')), main: r(q('#mainSearchInput')), bar: r(bar), btn: r(bar && bar.querySelector('button')), text: bar && bar.textContent }; });
await page.goto(URL, { waitUntil: 'load' }); await page.waitForTimeout(6000);
await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(3000);
log('BEFORE', JSON.stringify(await meas())); log('READY');
for (let i = 0; i < 400 && !existsSync('/tmp/live55/go'); i++) await page.waitForTimeout(1500);
const reg = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); return !!r; });
let seen = false; try { await page.waitForSelector('#novaUpdBar', { timeout: 60000 }); seen = true; } catch {}
await page.waitForTimeout(600); log('BAR_SHOWN', seen, JSON.stringify(await meas())); await page.screenshot({ path: `/tmp/live55/bar-${W}.png` });
await page.waitForTimeout(8000); log('AFTER_8S_IGNORED', JSON.stringify(await meas()));
await Promise.all([page.waitForNavigation({ waitUntil: 'load', timeout: 30000 }), page.locator('#novaUpdBar button').click()]);
await page.waitForTimeout(4000); log('AFTER_ONE_CLICK', JSON.stringify(await meas())); log('DONE');
await ctx.close();
