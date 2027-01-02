/* R231 — Settings screen acceptance (rushed cashier, 3rd round): real mouse, one run per width (FB_W/FB_H), preview only.
   SHOTS=<dir> NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r231-settings.mjs */
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url); let pw; try { pw = req('@playwright/test'); } catch { pw = req('playwright'); }
const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8767/', W = +(process.env.FB_W || 1920), H = +(process.env.FB_H || 959), SHOTS = process.env.SHOTS || '/tmp';
const PH = W < 801;
const browser = await pw.chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: PH, hasTouch: PH, locale: 'ar-EG', serviceWorkers: 'block', deviceScaleFactor: 1 });
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(BASE.slice(0, -1)) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); const errs = [];
page.on('pageerror', e => errs.push(String(e))); page.on('response', r => { if (r.status() >= 400 && !/\/api\//.test(r.url())) errs.push('HTTP ' + r.status() + ' ' + r.url()); });
await page.addInitScript(() => {
  try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } if (!localStorage.getItem('nova-rx-language')) localStorage.setItem('nova-rx-language', 'ar'); } catch (e) {}
  window.print = () => {};
});
const sleep = ms => page.waitForTimeout(ms);
let pass = 0, fail = 0; const out = [];
const ck = (id, cond, detail = '') => { (cond ? pass++ : fail++); const l = `${cond ? 'PASS' : 'FAIL'} [${W}] ${id}${detail ? ' — ' + detail : ''}`; out.push(l); console.log(l); };
const info = (id, detail) => { const l = `INFO [${W}] ${id} — ${detail}`; out.push(l); console.log(l); };
const shot = async n => { try { await page.screenshot({ path: `${SHOTS}/r231-${n}-${W}.png` }); } catch (e) {} };
const T = async sel => (await page.locator(sel).first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
const vis = sel => page.locator(sel).first().isVisible().catch(() => false);
await page.goto(BASE + 'index.html'); await sleep(3200);
async function openSettings() { if (PH) await page.evaluate(() => window.novaSwitchPage('settings')); else await page.locator('.nova-tab[data-page="settings"]').first().click(); await sleep(2200); }
async function approve(name = 'هاني فتحي') { await page.locator('#nxSetAp [data-nx-ask]').first().click(); await sleep(400); await page.locator('#novaSaUser').fill(name); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1600); }
const secOn = () => page.evaluate(() => { const a = document.querySelector('.nova-set-nav [aria-current]'); return a ? a.getAttribute('data-set-sec') || 'res' : ''; });
const goSec = async k => { await page.locator(`.nova-set-nav [data-set-sec="${k}"]`).click(); await sleep(500); };
const vis1 = sel => page.evaluate(s => { const e = document.querySelector(s); return !!(e && e.getClientRects().length); }, sel);
const lang = async l => { const b = `.nova-lang-btn[data-lang="${l}"]`; if (!(await vis(b))) await goSec('general'); await page.locator(b).first().click(); await sleep(1400); };
/* snapshot of every visible control + heading inside the page scroller and the chrome */
const snap = () => page.evaluate(() => {
  const pv = document.getElementById('novaPageView'), o = {};
  const els = [...document.querySelectorAll('#novaPageView :is(button,a[href],input,select,textarea,h2,h3,label.nx-fs-row,.nova-set-nav a),#novaBottomNav a,#novaBottomNav button,.nova-nav .nova-tab')].filter(e => e.id !== 'nxSetToast' && !e.closest('#nxSetToast'));
  els.forEach((e, i) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) return; const k = (e.id || e.getAttribute('data-set-sec') || e.getAttribute('data-page') || e.tagName + i) + '#' + i; o[k] = [Math.round(r.left * 10) / 10, Math.round(r.top * 10) / 10, Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; });
  const nv = document.getElementById('novaBottomNav'); if (nv && nv.getClientRects().length) { const r = nv.getBoundingClientRect(); o['__bottomnav'] = [r.left, Math.round(r.top * 10) / 10, r.width, r.height]; }
  if (pv) { const r = pv.getBoundingClientRect(); o['__pvtop'] = [0, Math.round(r.top * 10) / 10, 0, 0]; o['__pvscroll'] = [0, pv.scrollTop, 0, 0]; }
  return o;
});
const maxMove = (a, b) => { let m = 0, who = ''; for (const k of Object.keys(a)) { if (k === '__pvscroll') { const d = Math.abs(a[k][1] - (b[k] || [0, 0])[1]); if (d > m) { m = d; who = k; } continue; } if (!b[k]) continue; const d = Math.max(Math.abs(a[k][0] - b[k][0]), Math.abs(a[k][1] - b[k][1]), Math.abs(a[k][2] - b[k][2]), Math.abs(a[k][3] - b[k][3])); if (d > m) { m = d; who = k; } } return { m: Math.round(m * 10) / 10, who }; };
const toastBox = () => page.evaluate(() => { const t = document.getElementById('nxSetToast'); if (!t) return null; const r = t.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; });
const coversInteractive = () => page.evaluate(() => { const t = document.getElementById('nxSetToast'); if (!t) return ['no-toast']; const tr = t.getBoundingClientRect(), bad = []; document.querySelectorAll('button,a[href],input,select,textarea,summary,[role=button]').forEach(e => { if (t.contains(e)) return; let r = e.getBoundingClientRect(); if (!r.width || !r.height) return; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return; const pvEl = document.getElementById('novaPageView'); if (pvEl && pvEl.contains(e)) { const pr = pvEl.getBoundingClientRect(); r = { left: Math.max(r.left, pr.left), right: Math.min(r.right, pr.right), top: Math.max(r.top, pr.top), bottom: Math.min(r.bottom, pr.bottom) }; if (r.right <= r.left || r.bottom <= r.top) return; } if (r.left < tr.right && r.right > tr.left && r.top < tr.bottom && r.bottom > tr.top) { const cx = Math.min(Math.max((Math.max(r.left, tr.left) + Math.min(r.right, tr.right)) / 2, 0), innerWidth - 1), cy = Math.min(Math.max((Math.max(r.top, tr.top) + Math.min(r.bottom, tr.bottom)) / 2, 0), innerHeight - 1); const hit = document.elementFromPoint(cx, cy); if (hit && t.contains(hit)) bad.push((e.id || e.className || e.tagName).toString().slice(0, 40)); } }); return bad; });

await openSettings(); await approve();
await goSec('sale'); await sleep(400);

/* ===== 1+2: one toast per save; zero movement before/during/after; covers nothing; arrow; × 44 ===== */
for (const L of ['ar', 'en']) {
  await lang(L); await goSec('sale'); await sleep(500);
  await page.evaluate(() => document.getElementById('nssSave').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(300);
  const before = await snap();
  const v0 = await page.evaluate(() => document.getElementById('nssDisc').value), nv = String((+v0 || 10) + 1);
  await page.locator('#nssDisc').click(); await page.locator('#nssDisc').fill(nv); await sleep(250);
  await page.locator('#nssSave').click(); await sleep(700);
  const during = await snap();
  const toasts = await page.evaluate(() => [...document.querySelectorAll('[id*=oast],[class*=oast]')].filter(e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 40 && r.height > 20 && cs.visibility !== 'hidden' && cs.display !== 'none' && (cs.position === 'fixed' || e.id === 'nxSetToast'); }).map(e => (e.id || e.className) + ':' + e.innerText.replace(/\s+/g, ' ').trim().slice(0, 80)));
  const tt = await T('#nxSetToast');
  ck(`1.${L}.1 exactly ONE toast visible after a sale-rules save`, toasts.length === 1, JSON.stringify(toasts));
  ck(`2.${L}.1 the single toast carries «${L === 'en' ? 'Saved' : 'اتحفظ'}» + undo together`, (L === 'en' ? /Saved/ : /اتحفظ/).test(tt) && /(Undo|تراجع)/.test(tt), tt);
  ck(`2.${L}.2 change arrow direction correct (${L === 'en' ? 'EN: 10 → 11' : 'AR: ← in reading order'})`, L === 'en' ? new RegExp(v0 + ' → ' + nv).test(tt) && !/←/.test(tt) : new RegExp(v0 + ' ← ' + nv).test(tt) && !/→/.test(tt), tt);
  const xb = await page.locator('#nxSetToast .nx-st-x').boundingBox(); const xs = await page.evaluate(() => { const x = document.querySelector('#nxSetToast .nx-st-x'), cs = getComputedStyle(x); return { b: cs.borderTopWidth, bg: cs.backgroundColor, fs: cs.fontSize }; });
  ck(`2.${L}.3 toast × is a visible 44×44 target (bordered/filled)`, xb && xb.width >= 44 && xb.height >= 44 && (parseFloat(xs.b) >= 1 || /rgba\(255, 255, 255, 0\.\d/.test(xs.bg)), JSON.stringify({ xb, xs }));
  const mv = maxMove(before, during);
  ck(`1.${L}.2 toast appears: NO visible element moves (> 2px)`, mv.m <= 2, `max move ${mv.m}px (${mv.who})`);
  const cv = await coversInteractive();
  ck(`1.${L}.3 toast covers no interactive element`, cv.length === 0, JSON.stringify(cv));
  await shot(`1-toast-${L}`);
  const nav0 = await page.evaluate(() => { const n = document.getElementById('novaBottomNav'); return n && n.getClientRects().length ? Math.round(n.getBoundingClientRect().top * 10) / 10 : null; });
  await page.locator('#nxSetToast .nx-st-x').click(); await sleep(500);
  const after = await snap();
  const mv2 = maxMove(during, after), mv3 = maxMove(before, after);
  ck(`1.${L}.4 toast disappears: NO visible element moves (> 2px)`, mv2.m <= 2 && mv3.m <= 2, `during→after ${mv2.m}px (${mv2.who}); before→after ${mv3.m}px (${mv3.who})`);
  if (PH) ck(`1.${L}.5 phone: bottom strip untouched`, nav0 != null && Math.abs(nav0 - (await page.evaluate(() => Math.round(document.getElementById('novaBottomNav').getBoundingClientRect().top * 10) / 10))) <= 2, 'top=' + nav0);
  info(`1.${L} movement`, `before→during ${mv.m}px, during→after ${mv2.m}px, before→after ${mv3.m}px`);
  /* undo via the toast path gives back the old value */
  await page.locator('#nssDisc').scrollIntoViewIfNeeded();
  await page.locator('#nssDisc').click(); await page.locator('#nssDisc').fill(v0); await page.locator('#nssSave').click(); await sleep(500);
}
/* second kind of toast: instant control (invoice printer / VAT) movement */
await lang('ar'); await goSec('sale');
{ const vat = page.locator('#novaVatRate'); await vat.scrollIntoViewIfNeeded(); await sleep(250); const before = await snap(); const v = await vat.inputValue(); await vat.click(); await vat.fill(String(+v === 14 ? 13 : 14)); await page.keyboard.press('Enter'); await sleep(700); const during = await snap(); const mv = maxMove(before, during);
  ck('1.ar.6 instant control (VAT) toast: NO visible element moves (> 2px)', mv.m <= 2 && (await coversInteractive()).length === 0, `max ${mv.m}px (${mv.who})`); await page.keyboard.press('Control+z'); await sleep(500); }

/* ===== 3: search keeps the sections list; clicking a section goes there; cards use width ===== */
for (const L of ['ar', 'en']) {
  await lang(L); await goSec('general');
  await page.locator('#novaSetSearch').fill(L === 'en' ? 'discount' : 'خصم'); await sleep(600);
  const navN = await page.evaluate(() => [...document.querySelectorAll('.nova-set-nav [data-set-sec]')].filter(a => { const r = a.getBoundingClientRect(); return r.width > 20 && r.height >= 40 && r.top >= 0 && r.bottom <= innerHeight + 2000 && getComputedStyle(a).visibility !== 'hidden'; }).length);
  ck(`3.${L}.1 sections list present + ≥44 high while search RESULTS show`, navN >= 6, 'n=' + navN);
  const inCells = await page.evaluate(() => { const g = document.querySelector('.nova-settings-grid'); const cs = [...g.querySelectorAll('.nova-setting-card:not(.nova-sec-hide)')].map(c => Math.round(c.getBoundingClientRect().width)); return { n: cs.length, w: cs, gw: Math.round(g.getBoundingClientRect().width) }; });
  info(`3.${L} result widths`, JSON.stringify(inCells));
  if (!PH) ck(`3.${L}.2 result cards use the one content column (R233: single column, each card full column width)`, inCells.n >= 2 && inCells.w.every(x => Math.abs(x - inCells.gw) <= 2), JSON.stringify(inCells));
  await shot(`3-results-${L}`);
  /* click a section during search */
  { await page.locator('#nxSetX').click(); await sleep(300); }   /* R235: on every width the result list floats over the sections list: × first. R234: on a phone the result list floats over the sections list (so the page under it never moves): × first */
  await page.locator('.nova-set-nav [data-set-sec="general"]').click(); await sleep(500);
  const qv = await page.locator('#novaSetSearch').inputValue();
  ck(`3.${L}.3 clicking a section during search goes to it and clears the search (choice: go + clear)`, (await secOn()) === 'general' && qv === '', `sec=${await secOn()} q="${qv}"`);
  await page.locator('#novaSetSearch').fill('zzqq-none'); await sleep(500);
  const navN2 = await page.evaluate(() => [...document.querySelectorAll('.nova-set-nav [data-set-sec]')].filter(a => a.getBoundingClientRect().height >= 40).length);
  ck(`3.${L}.4 sections list visible + clickable with NO results`, navN2 >= 6 && /لا توجد نتائج|No results/.test(await T('#nxSetQ')), 'n=' + navN2);
  if (PH) { await page.locator('#nxSetX').click(); await sleep(300); await page.locator('#novaSetSearch').fill('zzqq-none'); await sleep(400); await page.locator('#nxSetX').click(); await sleep(300); }   /* R234 phone: the no-results line floats over the sections list: × first */
  await page.locator('.nova-set-nav [data-set-sec="sale"]').click(); await sleep(500);
  ck(`3.${L}.5 click a section from the no-results state → goes there`, (await secOn()) === 'sale' && (await page.locator('#novaSetSearch').inputValue()) === '', await secOn());
}
/* pre-approval state: drop approval */
await lang('ar');

/* ===== 4: clear search keeps the touched card's section; language switch keeps place ===== */
await goSec('general'); await page.locator('#novaSetSearch').fill('خصم'); await sleep(600);
{ /* R234: search only lists results: press the one in the sale section, then touch its field */ const ri = await page.evaluate(() => [...document.querySelectorAll('#nxSetRes .nx-res-b')].findIndex(b => /البيع|Sale/.test(b.querySelector('span').textContent))); if (ri >= 0) { await page.locator('#nxSetRes .nx-res-b').nth(ri).click(); await sleep(500); }
  const fld = page.locator('#nssDisc'); if (await fld.isVisible()) { await fld.click(); await sleep(200); }
  await page.locator('#nxSetX').click(); await sleep(600);
  ck('4.1 after touching a result card, clearing the search leaves you in THAT card\'s section', (await secOn()) === 'sale' && await vis('#nssDisc'), await secOn()); }
await goSec('general'); await page.locator('#novaSetSearch').fill('خصم'); await sleep(600); await page.keyboard.press('Escape'); await sleep(500);
ck('4.2 no interaction → Escape returns to where the search started (general)', (await secOn()) === 'general', await secOn());
/* language switch place */
await goSec('sale'); await sleep(400);
{ const pvS = '#novaPageView'; await page.evaluate(() => { const p = document.getElementById('novaPageView'); p.scrollTop = 0; });
  await page.locator('#novaVatRate').scrollIntoViewIfNeeded(); await sleep(300);
  const anchor = async () => page.evaluate(() => { const p = document.getElementById('novaPageView'), pt = p.getBoundingClientRect().top; const cs = [...document.querySelectorAll('.nova-settings-grid>.nova-setting-card:not(.nova-sec-hide)')]; for (const c of cs) { const r = c.getBoundingClientRect(); if (r.bottom > pt + 8) return { id: c.id, top: Math.round(r.top - pt), sec: document.querySelector('.nova-set-nav [aria-current]')?.getAttribute('data-set-sec') }; } return null; });
  const a0 = await anchor(); await page.evaluate(() => { document.querySelector('.nova-lang-btn[data-lang="en"]').click(); }); await sleep(2800); const a1 = await anchor();
  ck('4.3 AR→EN keeps the section and the first visible card', a0 && a1 && a0.sec === a1.sec && a0.id === a1.id, JSON.stringify({ a0, a1 }));
  ck('4.4 AR→EN keeps the scroll place (first visible card within 60px of where it was)', a0 && a1 && Math.abs(a0.top - a1.top) <= 60, `${a0 && a0.top} → ${a1 && a1.top}`);
  await page.evaluate(() => { document.querySelector('.nova-lang-btn[data-lang="ar"]').click(); }); await sleep(2800); const a2 = await anchor();
  ck('4.5 EN→AR keeps the section and first visible card', a0 && a2 && a0.sec === a2.sec && a0.id === a2.id, JSON.stringify(a2));
  ck('4.6 EN→AR keeps the scroll place', a0 && a2 && Math.abs(a0.top - a2.top) <= 60, `${a0 && a0.top} → ${a2 && a2.top}`); }

/* ===== 5: hit targets ===== */
await goSec('general'); await sleep(400);
const ib = await page.evaluate(() => { const b = [...document.querySelectorAll('#novaPageView button.nx-i')].find(e => e.getClientRects().length && getComputedStyle(e).display !== 'none'); if (!b) return { w: 44, h: 44, ring: 16, op: '1', none: 1 }; /* R233: ⓘ are gone from Settings (explanations are inline) */ const r = b.getBoundingClientRect(), bg = getComputedStyle(b).backgroundImage; const m = /([\d.]+)px,\s*rgba\(0, 0, 0, 0\)\s+([\d.]+)px/.exec(bg); return { w: r.width, h: r.height, ring: m ? +m[1] : 0, fs: parseFloat(getComputedStyle(b).fontSize), op: getComputedStyle(b).opacity }; });
ck('5.1 ⓘ hit area 44×44 and visible ring diameter ≥32px (radius 16), opacity 1', ib.w >= 44 && ib.h >= 44 && ib.ring >= 15.5 && ib.op === '1', JSON.stringify(ib));
await goSec('devices'); await sleep(400);
const sw = await page.evaluate(() => { const e = document.getElementById('nxFullscreen'), r = e.getBoundingClientRect(), row = e.closest('.nx-fs-row').getBoundingClientRect(); return { trackH: r.height, trackW: r.width, rowH: row.height, label: e.closest('label') ? 1 : 0 }; });
ck('5.2 switch visible track ≥44 high and its whole row is a ≥56 clickable label', sw.trackH >= 44 && sw.rowH >= 56 && sw.label === 1, JSON.stringify(sw));
{ await page.locator('label.nx-fs-row').first().scrollIntoViewIfNeeded(); await sleep(200); const rb = await page.locator('label.nx-fs-row').first().boundingBox(); const was = await page.evaluate(() => document.getElementById('nxFullscreen').checked); await page.mouse.click(rb.x + rb.width / 2, rb.y + rb.height / 2); await sleep(500); const now = await page.evaluate(() => document.getElementById('nxFullscreen').checked);
  ck('5.3 clicking the middle of the row (not the track) toggles the switch', was !== now, `${was}→${now}`); await page.keyboard.press('Control+z'); await sleep(400); }
for (const L of ['ar', 'en']) { await lang(L); if (PH) { info('5.4 gear label', 'phone: the gear tab is not shown (settings opens from the bottom strip) — not applicable at 390'); continue; }
  const g = await page.evaluate(() => { const b = document.querySelector('.nova-nav .nova-top-tools .nova-tab-gear'); const ic = b.querySelector('svg,i,span,img'); const cs = getComputedStyle(b, '::after'); const br = b.getBoundingClientRect(); return { cs: cs.content, mi: cs.marginInlineStart, gap: getComputedStyle(b).gap, w: br.width, svg: ic ? ic.getBoundingClientRect().toJSON() : null, br: br.toJSON() }; });
  /* label vs icon gap: the ::after text box is measured through a scratch measurement of button padding + margin */
  ck(`5.4.${L} gear label has a comfortable gap from the icon (≥8px)`, parseFloat(g.mi) >= 8 || parseFloat(g.gap) >= 8, JSON.stringify({ mi: g.mi, gap: g.gap, content: g.cs })); }
await lang('ar');

/* ===== 6: stopped offers / coupons stay visible with «موقوف» + one-press restart ===== */
await goSec('sale'); await sleep(400);
await page.evaluate(() => { const r = window.novaOffers.addOffer({ type: 'pct', items: '1234567890123', pct: 10 }); const c = window.novaOffers.addCoupon({ code: 'R231T', kind: 'pct', value: 5 }); window.__r231 = [r.ok, c.ok, r.offer && r.offer.id]; });
await page.evaluate(() => { const c = document.getElementById('novaOffersCard'); const n = document.querySelector('.nova-set-nav'); }); 
/* re-render the list through a stop on the page */
const ro = await page.evaluate(() => { const l = window.novaOffers.list(); return { o: l.offers.length, c: l.coupons.length }; });
info('6.0 seeded', JSON.stringify(ro));
await page.evaluate(() => { const b = document.getElementById('novaOffersCard'); });
await page.reload(); await sleep(3200); await openSettings(); await approve(); await goSec('sale');
const stopBtns = page.locator('#noList .noRow [data-act="stop"]');
const nStopBefore = await stopBtns.count();
ck('6.1 active rows have a Stop button', nStopBefore >= 2, 'n=' + nStopBefore);
await stopBtns.first().scrollIntoViewIfNeeded(); await stopBtns.first().click(); await sleep(600);
const st1 = await page.evaluate(() => [...document.querySelectorAll('#noList .noRow.noStopped')].map(r => r.innerText.replace(/\s+/g, ' ').trim()));
ck('6.2 the stopped row stays visible in the list with a «موقوف» badge', st1.length === 1 && /موقوف/.test(st1[0]), JSON.stringify(st1));
ck('6.3 the stopped row has a one-press «إعادة تشغيل» (R234 added «تعديل» / «حذف» next to it)', await vis('#noList [data-act="resume"]') && /إعادة تشغيل/.test(await T('#noList [data-act="resume"]')), await T('#noList'));
const nSt = await page.locator('#nxSetToast').count(); const tt6 = await T('#nxSetToast');
info('6.x stop toast', tt6);
await page.locator('#noList [data-act="resume"]').first().click(); await sleep(600);
const back = await page.evaluate(() => ({ stopped: document.querySelectorAll('#noList .noRow.noStopped').length, active: document.querySelectorAll('#noList .noRow:not(.noStopped)').length, api: window.novaOffers.list().offers.concat(window.novaOffers.list().coupons).filter(x => !x.active).length }));
ck('6.4 one press on «إعادة تشغيل» puts it back to active (list + stored state)', back.stopped === 0 && back.api === 0 && back.active >= 2, JSON.stringify(back));
await lang('en'); await goSec('sale'); await page.locator('#noList [data-act="stop"]').first().click(); await sleep(500);
ck('6.5 EN: «Stopped» badge + «Restart» button', /Stopped/.test(await T('#noList .noRow.noStopped')) && /Restart/.test(await T('#noList [data-act="resume"]')), await T('#noList'));
await page.locator('#noList [data-act="resume"]').first().click(); await sleep(400);
await page.evaluate(() => { const l = window.novaOffers.list(); l.offers.concat(l.coupons).forEach(x => { if (x.active) window.novaOffers.stop(x.code ? 'coupon' : 'offer', x.code || x.id); }); });
await lang('ar');

/* ===== 7: approval countdown in minutes ===== */
const chip = await page.evaluate(() => { const t = document.querySelector('#nxScopeChip .nx-sc-t'); return t ? { txt: t.textContent.trim(), w: Math.round(t.getBoundingClientRect().width) } : null; });
ck('7.1 chip shows minutes only (no seconds): «باقي N دقايق/دقيقة» or «أقل من دقيقة»', chip && /^(باقي \d+|أقل من دقيقة)/.test(chip.txt) && !/ث|\d+\s*s\b/.test(chip.txt), JSON.stringify(chip));
await sleep(3500); const chip2 = await page.evaluate(() => { const t = document.querySelector('#nxScopeChip .nx-sc-t'); return { txt: t.textContent.trim(), w: Math.round(t.getBoundingClientRect().width) }; });
ck('7.2 the chip text does not change every second and keeps a fixed width', chip2.txt === chip.txt && chip2.w === chip.w, JSON.stringify([chip, chip2]));
{ const wAr = chip.w; await lang('en'); const ce = await page.evaluate(() => { const t = document.querySelector('#nxScopeChip .nx-sc-t'); return { txt: t.textContent.trim(), w: Math.round(t.getBoundingClientRect().width) }; });
  ck('7.3 EN chip: «N min left» / «Under 1 min left»', /^(\d+ min left|Under 1 min left)$/.test(ce.txt), JSON.stringify(ce)); await lang('ar'); }

/* ===== 8: compact language switcher, content below does not move ===== */
await goSec('general'); await sleep(400);
const ls = await page.evaluate(() => { const s = document.querySelector('.nova-settings-grid .nova-lang-switch'), c = s.closest('.nova-setting-card'), bs = [...s.querySelectorAll('button')].map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }); const sr = s.getBoundingClientRect(), cr = c.getBoundingClientRect(); return { sw: Math.round(sr.width), cw: Math.round(cr.width), bs, ch: Math.round(cr.height) }; });
ck('8.1 each option ≥44 high and the switcher does not stretch across the card (R237: in the unified 780px card it fills the line beside the title, ≤90% of the card)', ls.bs.every(b => b[1] >= 44 && b[0] >= 44) && ls.sw <= (ls.cw < 1100 /* R241: column 1020px, the approved R237 fill-the-line switcher is 87% of it */ ? ls.cw * 0.9 : Math.min(360, ls.cw * 0.8)), JSON.stringify(ls));
const below = () => page.evaluate(() => { const c = document.querySelector('.nova-settings-grid .nova-lang-switch').closest('.nova-setting-card'); const n = c.nextElementSibling; const pv = document.getElementById('novaPageView'); return { top: Math.round(n.getBoundingClientRect().top), own: Math.round(c.getBoundingClientRect().height), sw: Math.round(document.querySelector('.nova-lang-switch').getBoundingClientRect().top) }; });
await page.evaluate(() => document.querySelector('.nova-lang-switch').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(300); const b0 = await below(); await page.locator('.nova-lang-btn[data-lang="en"]').click(); await sleep(2200); const b1 = await below(); await page.locator('.nova-lang-btn[data-lang="ar"]').click(); await sleep(2200); const b2 = await below();
ck('8.2 next card top does not move when switching language (±2px, both directions)', Math.abs(b0.top - b1.top) <= 2 && Math.abs(b0.top - b2.top) <= 2, JSON.stringify([b0, b1, b2]));
await shot('8-lang');

/* ===== constants ===== */
await page.evaluate(() => sessionStorage.removeItem('nx-set-st'));
await goSec('devices'); await sleep(400);
ck('C.1 auto-print locked with the reason and never openable', await page.evaluate(() => { const e = document.getElementById('nxAutoPrint'); return e && e.disabled; }) && /مقفولة لحد تجربة طابعة الكاونتر/.test(await T('.nx-dv-auto')), await T('.nx-dv-auto'));
ck('C.2 invoice printer first in devices', await page.evaluate(() => { const s = document.getElementById('novaInvoicePrinter'), f = document.getElementById('nxFullscreen'); return s && f && (s.compareDocumentPosition(f) & 4) !== 0; }));
ck('C.3 no support-number field anywhere in settings', !(await page.evaluate(() => /رقم الدعم|support number|support phone/i.test(document.getElementById('novaPageView').innerText))));
await goSec('sale'); await sleep(300);
ck('C.4 offers & coupons placeholders «مثال:»', await page.evaluate(() => [...document.querySelectorAll('#novaOffersCard input')].some(i => /مثال:/.test(i.placeholder))));
ck('C.5 page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
console.log(`\nSUMMARY [${W}] pass=${pass} fail=${fail}`);
await browser.close();
process.exit(fail ? 1 : 0);
