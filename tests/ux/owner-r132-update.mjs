/* R132 item 1 — the in-tab update settles on the new stamp in seconds, the screen stays alive while it prepares, a busy screen is never updated by itself.
   Two builds are served in turn on one port with the service worker ON in a persistent profile (A = on the device, B = deployed after it):
     S=<dir holding srv3.mjs> node tests/ux/owner-r132-update.mjs <treeA> <treeB> <stampA> <stampB>
   srv3.mjs = static server `node srv3.mjs <dir> <port>`; env BPS = bytes/second per response (slow line), LAT = ms added to every response, IDX = ms added to a plain «/» or «/index.html» (the service worker's page fetch; the guard's own probe has a query and is not held back).
   Measured per scenario: when the alert and the red stamp pill show, the longest time the page did not answer (page.evaluate round trip) while preparing, when the new stamp is reached AND the page is complete, how many page loads happened (must be 2 = the first + one reload). */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const req = createRequire(import.meta.url); let pw; try { pw = req('@playwright/test'); } catch { pw = req('playwright'); } const { chromium } = pw;
const S = process.env.S, [, , A, B, SA, SB] = process.argv, PORT = Number(process.env.PORT || 8772), W = Number(process.env.FB_W || 1366), H = Number(process.env.FB_H || 768);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const serve = (d, o = {}) => spawn('node', [`${S}/srv3.mjs`, d, String(PORT)], { stdio: 'ignore', env: { ...process.env, BPS: String(o.bps || 0), LAT: String(o.lat || 0), IDX: String(o.idx || 0) } });
let fails = 0; const ok = (name, cond, info) => { if (!cond) fails++; console.log(`${cond ? 'PASS' : 'FAIL'} ${name} ${W}: ${info}`); };
const probe = async p => { const t = Date.now(); const v = await Promise.race([p.evaluate(() => { const b = document.getElementById('nxOldBuild'), pill = document.getElementById('nxBuild'), bt = b && b.querySelector('button'), br = bt && bt.getBoundingClientRect(); return { stamp: document.documentElement.getAttribute('data-nx-build'), bar: !!(b && b.getClientRects().length), h: b ? Math.round(b.getBoundingClientRect().height) : 0, btn: br ? [Math.round(br.width), Math.round(br.height)] : null, red: !!(pill && pill.classList.contains('nx-stale')), rs: document.readyState, typed: (document.getElementById('mainSearchInput') || {}).value || '', st: b && b.querySelector('[data-nx-st]') ? b.querySelector('[data-nx-st]').innerText : '' }; }), sleep(1500).then(() => null)]).catch(() => null); return { v, ms: Date.now() - t }; };

async function run(name, o, act, opts = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'nx-prof-')); let srv = serve(A); await sleep(900);
  const ctx = await chromium.launchPersistentContext(dir, { viewport: { width: W, height: H }, locale: 'ar' }); let page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load' }); await sleep(9000);
  const s0 = (await probe(page)).v;
  if (!opts.openTab) { await page.close(); }
  srv.kill(); await sleep(600); srv = serve(B, o); await sleep(900);
  let loads = 0; const t0 = Date.now();
  if (!opts.openTab) { page = await ctx.newPage(); page.on('load', () => loads++); page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'commit' }).catch(() => {}); }
  else { page.on('load', () => loads++); await page.evaluate(() => window.dispatchEvent(new Event('online'))); }
  if (act) await act(page);
  const tr = []; let firstBar = null, reached = null, maxGap = 0, blank = 0, last = null;
  for (let i = 0; i < (opts.maxS || 70) * 4; i++) {
    await sleep(250); const t = (Date.now() - t0) / 1000; const { v, ms } = await probe(page); maxGap = Math.max(maxGap, ms); if (!v) { blank += 0.25; continue; } last = v;
    if (v.bar && firstBar == null) firstBar = t; if (v.stamp === SB && v.rs === 'complete' && reached == null) { reached = t; if (!opts.noStop) { await sleep(2500); break; } }
    if (i % 8 === 0) tr.push(`${t.toFixed(1)}s:${v.stamp || '-'}${v.bar ? '+BAR' : ''}${v.red ? '+red' : ''}/${v.rs}`);
    if (opts.until && opts.until(v, t)) break;
  }
  const end = (await probe(page)).v; const res = { name, s0, firstBar, reached, maxGap, blank, loads, tr, last: end || last };
  return { res, ctx, srv, page };
}
const done = async r => { await r.ctx.close(); r.srv.kill(); await sleep(600); };

/* 1. good line: the first open after the deploy is the new build */
{ const r = await run('fast', {}, null); const x = r.res; ok('F.1', x.s0.stamp === SA && x.reached != null && x.reached < 3 && !x.firstBar, `device had ${x.s0.stamp}; opened by a plain visit on ${x.last.stamp} at ${x.reached} s, alert never needed (${x.firstBar})`); await done(r); }

/* 2/3. slow lines (the cached page opens at once; the page request itself is slow): idle screen updates itself, in seconds, never blank for long */
for (const [tag, o] of [['slow', { idx: 2500, bps: 200000 }], ['very slow', { idx: 2500, bps: 60000 }], ['crawl', { idx: 2500, bps: 25000 }]]) {
  const r = await run(tag, o, null, { maxS: 120 }); const x = r.res;
  ok(`F.2 ${tag}`, x.firstBar != null && x.firstBar < 4.5 + 71000 / o.bps && x.reached != null && x.loads === 2 && x.blank < 1, `line ${o.bps / 1000} KB/s + 2.5 s page delay: alert+red pill at ${x.firstBar && x.firstBar.toFixed(1)} s, new stamp ${x.last.stamp} complete at ${x.reached && x.reached.toFixed(1)} s, page loads ${x.loads} (1 + one reload), longest no-answer ${x.maxGap} ms, unanswered ${x.blank} s  | ${x.tr.slice(0, 8).join(' ')}`);
  if (tag === 'very slow') ok('F.2b', x.maxGap < 2600, `the screen stayed alive while preparing: the page answered every probe within ${x.maxGap} ms (reload itself included)`);
  await done(r);
}

/* 4. busy screens are never updated by themselves, whatever the line: alert + red pill stay, what was typed stays, the 44px button works */
for (const [tag, busy] of [
  ['search text', async p => { await p.waitForSelector('#mainSearchInput', { timeout: 20000 }); await p.fill('#mainSearchInput', 'باراسيتامول'); }],
  ['open dialog', async p => { await p.waitForSelector('#mainSearchInput', { timeout: 20000 }); await p.evaluate(() => { const d = document.createElement('div'); d.setAttribute('role', 'dialog'); d.id = 'r132Dlg'; d.style.cssText = 'position:fixed;left:20px;top:200px;width:300px;height:80px;background:#fff;color:#000;z-index:99999;padding:8px'; d.innerHTML = '<input id="r132In" placeholder="x">'; document.body.appendChild(d); }); await p.fill('#r132In', 'نص قيد الكتابة'); }],
  ['cart with an item', async p => { await p.waitForSelector('#mainSearchInput', { timeout: 20000 }); await p.evaluate(() => { window.novaCartItems = () => [{ id: 'x' }]; }); }],
]) {
  const r = await run('busy ' + tag, { idx: 2500, bps: 200000 }, busy, { maxS: 30, noStop: true, until: (v, t) => t > 26 });
  const x = r.res, v = x.last; const typed = await r.page.evaluate(() => (document.getElementById('mainSearchInput') || {}).value + '|' + ((document.getElementById('r132In') || {}).value || '')).catch(() => '');
  ok(`F.3 ${tag}`, v && v.stamp === SA && v.bar && v.red && v.h >= 56 && x.loads === 1 && (tag !== 'search text' || /باراسيتامول/.test(typed)) && (tag !== 'open dialog' || /نص قيد الكتابة/.test(typed)), `busy (${tag}): after ${((Date.now() - 0) && 26)} s still ${v && v.stamp}, alert ${v && v.h}px up since ${x.firstBar && x.firstBar.toFixed(1)} s, red pill ${v && v.red}, loads ${x.loads} (no reload), kept «${typed}», status «${v && v.st}»`);
  ok(`F.3b ${tag}`, !!(v && v.btn && v.btn[0] >= 44 && v.btn[1] >= 44), `button ${v && v.btn && v.btn.join('×')}px`);
  const t1 = Date.now(); await r.page.locator('#nxOldBuild button').click(); let t2 = null;
  for (let i = 0; i < 200; i++) { await sleep(250); const q = (await probe(r.page)).v; if (q && q.stamp === SB && q.rs === 'complete' && !q.bar) { t2 = (Date.now() - t1) / 1000; break; } }
  ok(`F.3c ${tag}`, t2 != null && t2 < 20, `after «حدّث الآن»: new stamp, complete, alert gone at ${t2 && t2.toFixed(1)} s after the press`);
  await done(r);
}

/* 5. an open idle tab across a deploy */
{ const r = await run('open tab', {}, null, { openTab: true, maxS: 40 }); const x = r.res; ok('F.4', x.s0.stamp === SA && x.reached != null && x.reached < 12 && x.blank < 3, `open idle tab: ${SA} → ${x.last.stamp} complete at ${x.reached && x.reached.toFixed(1)} s (alert at ${x.firstBar && x.firstBar.toFixed(1)} s), unanswered ${x.blank} s | ${x.tr.join(' ')}`); await done(r); }
console.log(fails ? `FAILED ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
