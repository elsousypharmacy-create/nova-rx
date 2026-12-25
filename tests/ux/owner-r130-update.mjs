/* R130 item F — "a pharmacist never works silently on an old build".
   Two trees are served in turn on one port (A = the build that is already on the device, B = the build deployed after it) to a persistent browser profile,
   exactly what a deploy looks like to a cashier who left the tab open. Usage:
     S=<scratch dir with srv.mjs> node tests/ux/owner-r130-update.mjs <treeA dir> <treeB dir> <stampA> <stampB>
   srv.mjs = any static file server `node srv.mjs <dir> <port>` ("/" -> index.html, no-cache headers). */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const req = createRequire(import.meta.url); let pw; try { pw = req('@playwright/test'); } catch { pw = req('playwright'); } const { chromium } = pw;
const S = process.env.S, [, , A, B, SA, SB] = process.argv, PORT = Number(process.env.PORT || 8770), W = Number(process.env.FB_W || 1366), H = Number(process.env.FB_H || 768);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const serve = d => spawn('node', [`${S}/srv.mjs`, d, String(PORT)], { stdio: 'ignore' });
let fails = 0; const ok = (name, cond, info) => { if (!cond) fails++; console.log(`${cond ? 'PASS' : 'FAIL'} ${name} ${W}: ${info}`); };
const state = p => p.evaluate(() => { const b = document.getElementById('nxOldBuild'); const r = b && b.getClientRects().length ? b.getBoundingClientRect() : null; const bt = b ? b.querySelector('button') : null; const br = bt && bt.getBoundingClientRect(); return { stamp: document.documentElement.getAttribute('data-nx-build'), bar: !!r, h: r ? Math.round(r.height) : 0, top: r ? Math.round(r.top) : 0, btn: br ? [Math.round(br.width), Math.round(br.height)] : null, txt: b ? b.innerText.replace(/\s+/g, ' ') : '', small: !!document.getElementById('novaUpdBar') && document.getElementById('novaUpdBar').getClientRects().length > 0 }; }).catch(() => ({ stamp: '(navigating)', bar: false }));

async function scenario(name, prepare) {
  const dir = mkdtempSync(path.join(tmpdir(), 'nx-prof-'));
  let srv = serve(A); await sleep(900);
  const ctx = await chromium.launchPersistentContext(dir, { viewport: { width: W, height: H }, locale: 'ar' });
  let page = await ctx.newPage(); await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load' });
  await sleep(8000); const s0 = await state(page); await page.close(); srv.kill(); await sleep(600);
  srv = serve(B); await sleep(900);
  page = await ctx.newPage(); let navs = 0; page.on('framenavigated', f => { if (f === page.mainFrame()) navs++; });
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load' }); const t0 = Date.now();
  if (prepare) await prepare(page);
  const trace = []; let firstBar = null, auto = null;
  for (let i = 0; i < 30; i++) { await sleep(1000); const s = await state(page); trace.push(`${Math.round((Date.now() - t0) / 1000)}s:${s.stamp}${s.bar ? '+BAR' : ''}${s.small ? '+small' : ''}`); if (s.bar && firstBar == null) firstBar = Date.now() - t0; if (s.stamp === SB && auto == null) { auto = Date.now() - t0; break; } if (s.bar && prepare) break; }
  const last = await state(page);
  return { name, s0, trace, firstBar, auto, last, navs, page, ctx, srv };
}

/* 1. an idle screen: the old build must not sit there — the bar shows at once and the new build applies by itself */
const r1 = await scenario('idle');
ok('F.1', r1.s0.stamp === SA && (r1.firstBar != null || r1.auto != null) && r1.last.stamp === SB, `device had ${r1.s0.stamp}; after the deploy: first LOUD bar at ${r1.firstBar == null ? 'never' : (r1.firstBar / 1000).toFixed(1) + 's'}, new build ${r1.last.stamp} reached at ${r1.auto == null ? 'never' : (r1.auto / 1000).toFixed(1) + 's'} (${r1.trace.join(' ')})`);
await r1.ctx.close(); r1.srv.kill(); await sleep(600);

/* 2. a busy screen (the cashier has typed in the search box): nothing is reloaded under their hands — a loud bar with a 44px button stays until pressed */
const r2 = await scenario('busy', async p => { await p.waitForSelector('#mainSearchInput', { timeout: 15000 }).catch(() => {}); await p.fill('#mainSearchInput', 'باراسيتامول').catch(() => {}); });
await sleep(6000); const s2 = await state(r2.page);
ok('F.2a', s2.bar && s2.stamp === SA && s2.h >= 48 && s2.top >= 0 && s2.top < 120 && /نسخة أقدم/.test(s2.txt) && !s2.small, `busy screen keeps its work (${s2.stamp}) and shows the alert bar (${s2.h}px high, ${s2.top}px from the top, small closable bar hidden=${!s2.small}): «${s2.txt}»`);
ok('F.2b', !!s2.btn && s2.btn[1] >= 44 && s2.btn[0] >= 44, `the button is ${s2.btn && s2.btn.join('×')}px (≥44)`);
const typed = await r2.page.evaluate(() => (document.getElementById('mainSearchInput') || {}).value || '');
ok('F.2c', typed === 'باراسيتامول', `the typed search «${typed}» was not wiped by the check`);
await r2.page.locator('#nxOldBuild button').click(); await sleep(5000);
const s3 = await state(r2.page);
ok('F.2d', s3.stamp === SB && !s3.bar, `after «حدّث الآن»: ${s3.stamp}, bar gone=${!s3.bar}`);
await r2.ctx.close(); r2.srv.kill(); await sleep(600);

/* 3. a cold load (new profile, nothing cached) opens on the new build with no bar */
{
  const dir = mkdtempSync(path.join(tmpdir(), 'nx-prof-')); const srv = serve(B); await sleep(900);
  const ctx = await chromium.launchPersistentContext(dir, { viewport: { width: W, height: H }, locale: 'ar' }); const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load' }); await sleep(7000); const s = await state(page);
  ok('F.3', s.stamp === SB && !s.bar, `cold load shows ${s.stamp} with no bar`);
  await ctx.close(); srv.kill();
}
console.log(fails ? `FAILED ${fails}` : 'ALL PASS');
process.exit(fails ? 1 : 0);
