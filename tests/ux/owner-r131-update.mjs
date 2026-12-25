/* R131 item F — "a screen never works silently on an old build", simulated as a real deploy to a persistent browser profile (service worker ON).
   Two trees are served in turn on one port (A = the build already on the device, B = the build deployed after it).
     S=<dir holding srv2.mjs> node tests/ux/owner-r131-update.mjs <treeA> <treeB> <stampA> <stampB>
   srv2.mjs = a static server `node srv2.mjs <dir> <port>` ("/" -> index.html, no-cache headers) that, when DELAY=<ms> is set, holds back every plain «/» or «/index.html»
   request WITHOUT a query (the service worker's page fetch) by that long, to imitate a slow line; the guard's own probe (`?nxv=`) is not held back. */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const req = createRequire(import.meta.url); let pw; try { pw = req('@playwright/test'); } catch { pw = req('playwright'); } const { chromium } = pw;
const S = process.env.S, [, , A, B, SA, SB] = process.argv, PORT = Number(process.env.PORT || 8770), W = Number(process.env.FB_W || 1366), H = Number(process.env.FB_H || 768);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const serve = (d, delay = 0) => spawn('node', [`${S}/srv2.mjs`, d, String(PORT)], { stdio: 'ignore', env: { ...process.env, DELAY: String(delay) } });
let fails = 0; const ok = (name, cond, info) => { if (!cond) fails++; console.log(`${cond ? 'PASS' : 'FAIL'} ${name} ${W}: ${info}`); };
const state = p => p.evaluate(() => { const b = document.getElementById('nxOldBuild'); const r = b && b.getClientRects().length ? b.getBoundingClientRect() : null; const bt = b ? b.querySelector('button') : null; const br = bt && bt.getBoundingClientRect(); const pill = document.getElementById('nxBuild'); return { stamp: document.documentElement.getAttribute('data-nx-build'), bar: !!r, h: r ? Math.round(r.height) : 0, top: r ? Math.round(r.top) : 0, btn: br ? [Math.round(br.width), Math.round(br.height)] : null, txt: b ? b.innerText.replace(/\s+/g, ' ') : '', red: !!(pill && pill.classList.contains('nx-stale')), pill: pill ? pill.innerText.trim() : '', small: !!document.getElementById('novaUpdBar') && document.getElementById('novaUpdBar').getClientRects().length > 0 }; }).catch(() => ({ stamp: '(navigating)', bar: false }));

/* deviceDelay = how slow the line is at the moment of the deploy */
async function scenario(name, deviceDelay, prepare) {
  const dir = mkdtempSync(path.join(tmpdir(), 'nx-prof-'));
  let srv = serve(A); await sleep(900);
  const ctx = await chromium.launchPersistentContext(dir, { viewport: { width: W, height: H }, locale: 'ar' });
  let page = await ctx.newPage(); await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load' });
  await sleep(9000); const s0 = await state(page);
  if (name === 'open-tab') { srv.kill(); await sleep(600); srv = serve(B, deviceDelay); await sleep(900); return { name, s0, page, ctx, srv, t0: Date.now() }; }
  await page.close(); srv.kill(); await sleep(600);
  srv = serve(B, deviceDelay); await sleep(900);
  page = await ctx.newPage(); const first = []; page.on('domcontentloaded', async () => { first.push(await state(page)); });
  const t0 = Date.now(); await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load' }); const tLoad = Date.now() - t0; const atLoad = await state(page);
  if (prepare) await prepare(page);
  return { name, s0, page, ctx, srv, t0, tLoad, atLoad, first };
}
async function watch(r, stopOn, maxS = 25) {
  const trace = []; let firstBar = null, reached = null;
  for (let i = 0; i < maxS * 4; i++) { await sleep(250); const s = await state(r.page); const t = (Date.now() - r.t0) / 1000; if (s.bar && firstBar == null) firstBar = t; if (s.stamp === SB && reached == null) reached = t; if (i % 4 === 3) trace.push(`${t.toFixed(1)}s:${s.stamp}${s.bar ? '+BAR' : ''}${s.red ? '+red' : ''}`); if (stopOn(s)) break; }
  return { trace, firstBar, reached, last: await state(r.page) };
}

/* 1. a good line: the first open after a deploy IS the new build (the service worker asks the network first, 1.2 s limit) */
{ const r = await scenario('fast', 0); const w = await watch(r, s => s.stamp === SB, 6);
  ok('F.1', r.s0.stamp === SA && r.atLoad.stamp === SB && !r.atLoad.bar, `device had ${r.s0.stamp}; the page opened by a plain visit shows ${r.atLoad.stamp} at load (${r.tLoad} ms), no alert needed (${w.trace.join(' ')})`);
  await r.ctx.close(); r.srv.kill(); await sleep(600); }

/* 2. a slow line (the page request takes 3 s): the cached page opens at once, the guard raises the alert within the first seconds and, the screen being idle, applies the update by itself */
{ const r = await scenario('slow', 3000); const w = await watch(r, s => s.stamp === SB, 20);
  ok('F.2a', r.atLoad.stamp === SA && w.firstBar != null && w.firstBar < 3.5, `slow line: opened on the cached ${r.atLoad.stamp} at load (${r.tLoad} ms) and the alert + red pill were up at ${w.firstBar == null ? 'never' : w.firstBar.toFixed(1) + 's'} (< 3.5 s) — ${w.trace.slice(0, 6).join(' ')}`);
  ok('F.2b', w.reached != null && w.reached < 12, `idle screen applied the new build by itself at ${w.reached == null ? 'never' : w.reached.toFixed(1) + 's'} → ${w.last.stamp}, alert gone: ${!w.last.bar}`);
  await r.ctx.close(); r.srv.kill(); await sleep(600); }

/* 3. a slow line + a busy screen (search text typed): the work is kept, the alert and the red pill stay, one 44px button updates */
{ const r = await scenario('busy', 3000, async p => { await p.waitForSelector('#mainSearchInput', { timeout: 15000 }).catch(() => {}); await p.fill('#mainSearchInput', 'باراسيتامول').catch(() => {}); });
  const w = await watch(r, s => s.bar && s.red, 8); await sleep(6000); const s2 = await state(r.page);
  const typed = await r.page.evaluate(() => (document.getElementById('mainSearchInput') || {}).value || '');
  ok('F.3a', s2.bar && s2.red && s2.stamp === SA && s2.h >= 56 && /نسخة أقدم/.test(s2.txt) && /قديمة/.test(s2.pill) && !s2.small && typed === 'باراسيتامول', `busy screen: alert up at ${w.firstBar == null ? 'never' : w.firstBar.toFixed(1) + 's'} (${s2.h}px), red pill «${s2.pill}», small bar hidden=${!s2.small}, typed «${typed}» kept, still ${s2.stamp}`);
  ok('F.3b', !!s2.btn && s2.btn[0] >= 44 && s2.btn[1] >= 44, `the button is ${s2.btn && s2.btn.join('×')}px`);
  await r.page.locator('#nxOldBuild button').click(); await sleep(7000); const s3 = await state(r.page);
  ok('F.3c', s3.stamp === SB && !s3.bar && !s3.red, `after «حدّث الآن»: ${s3.stamp}, alert gone=${!s3.bar}, pill normal=${!s3.red}`);
  await r.ctx.close(); r.srv.kill(); await sleep(600); }

/* 4. a tab left open across a deploy (no page load at all): when the network comes back / the tab is used again the guard finds it */
{ const r = await scenario('open-tab', 0); await r.page.evaluate(() => window.dispatchEvent(new Event('online'))); const w = await watch(r, s => s.stamp === SB, 15);
  ok('F.4', r.s0.stamp === SA && w.reached != null && w.reached < 10, `open idle tab on ${r.s0.stamp}: after the deploy it moved to ${w.last.stamp} at ${w.reached == null ? 'never' : w.reached.toFixed(1) + 's'} (${w.trace.join(' ')})`);
  await r.ctx.close(); r.srv.kill(); await sleep(600); }

/* 5. a cold load (new profile, nothing cached) opens on the new build with no alert */
{ const dir = mkdtempSync(path.join(tmpdir(), 'nx-prof-')); const srv = serve(B); await sleep(900);
  const ctx = await chromium.launchPersistentContext(dir, { viewport: { width: W, height: H }, locale: 'ar' }); const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load' }); await sleep(7000); const s = await state(page);
  ok('F.5', s.stamp === SB && !s.bar && !s.red, `cold load shows ${s.stamp}, no alert, pill normal`);
  await ctx.close(); srv.kill(); }
console.log(fails ? `FAILED ${fails}` : 'ALL PASS');
process.exit(fails ? 1 : 0);
