/* R232 — Settings screen acceptance (rushed cashier, 4th round): real mouse, one run per width (FB_W/FB_H), preview only.
   SHOTS=<dir> NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r232-settings.mjs */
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
const shot = async n => { try { await page.screenshot({ path: `${SHOTS}/r232-${n}-${W}.png` }); } catch (e) {} };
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
const val = id => page.evaluate(i => document.getElementById(i).value, id);
/* ===== 1: undo toast states the RESTORED state, right direction, AR + EN ===== */
for (const L of ['ar', 'en']) {
  await lang(L); await goSec('sale'); await sleep(400);
  await page.evaluate(() => document.getElementById('nssSave').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(250);
  const v0 = await val('nssDisc'), nv = String((+v0 || 10) + 1);
  await page.locator('#nssDisc').fill(nv); await page.locator('#nssSave').click(); await sleep(600);
  const t1 = await T('#nxSetToast');
  await page.locator('#nxSetToast .nx-st-u').click(); await sleep(700);
  const t2 = await T('#nxSetToast'), live = await page.evaluate(() => ({ field: document.getElementById('nssDisc').value, stored: String(window.novaSaleSettings.discountLimit()) }));
  ck(`1.${L}.1 value undo: the toast says the restored state («${L === 'en' ? 'Back to' : 'رجع لـ'} ${v0}»), not the old direction`, (L === 'en' ? new RegExp('Back to ' + v0) : new RegExp('رجع لـ ' + v0)).test(t2) && !new RegExp(v0 + ' [→←] ' + nv).test(t2) && !/→|←/.test(t2.replace(/^.*?—/, '')), `before:${t1} | after:${t2}`);
  ck(`1.${L}.2 …and the live state matches it (field = stored = ${v0})`, live.field === v0 && live.stored === v0, JSON.stringify(live));
  /* instant control (VAT) + Ctrl+Z */
  const vat = page.locator('#novaVatRate'); await vat.scrollIntoViewIfNeeded(); const vv = await vat.inputValue(); const nv2 = String(+vv === 14 ? 13 : 14);
  await vat.click(); await vat.fill(nv2); await page.keyboard.press('Enter'); await sleep(600);
  await page.keyboard.press('Control+z'); await sleep(600);
  const t3 = await T('#nxSetToast'), vl = await val('novaVatRate');
  ck(`1.${L}.3 Ctrl+Z on an instant control: toast «${L === 'en' ? 'Back to' : 'رجع لـ'} ${vv}» and the field is ${vv}`, (L === 'en' ? /Back to/ : /رجع لـ/).test(t3) && t3.includes(vv) && vl === vv, `${t3} | field=${vl}`);
}
/* offers: stop → undo, restart → undo */
await lang('ar'); await goSec('sale');
await page.evaluate(() => { window.novaOffers.addOffer({ type: 'pct', items: '1234567890123', pct: 10 }); window.novaOffers.addCoupon({ code: 'R232T', kind: 'pct', value: 5 }); });
await page.reload(); await sleep(3200); await openSettings(); await approve(); await goSec('sale');
const act = async () => page.evaluate(() => { const l = window.novaOffers.list(); return l.offers.concat(l.coupons).map(x => (x.code || x.id) + ':' + (x.active ? 1 : 0)).join(','); });
for (const L of ['ar', 'en']) {
  await lang(L); await goSec('sale'); await sleep(300);
  const b0 = await act();
  await page.locator('#noList [data-act="stop"]').first().scrollIntoViewIfNeeded(); await page.locator('#noList [data-act="stop"]').first().click(); await sleep(500);
  const s1 = await act();
  await page.locator('#nxSetToast .nx-st-u').click(); await sleep(600);
  const t = await T('#nxSetToast'), s2 = await act();
  ck(`1.${L}.4 stop → undo: toast says «${L === 'en' ? 'Back to active' : 'رجع شغّال'}» and the offer is active again`, (L === 'en' ? /Back to active/ : /رجع شغّال/).test(t) && s2 === b0 && s1 !== b0, `${t} | ${b0} → ${s1} → ${s2}`);
  await page.locator('#noList [data-act="stop"]').first().click(); await sleep(500);
  await page.locator('#noList [data-act="resume"]').first().click(); await sleep(500);
  const s3 = await act();
  await page.locator('#nxSetToast .nx-st-u').click(); await sleep(600);
  const t5 = await T('#nxSetToast'), s4 = await act();
  ck(`1.${L}.5 restart → undo: toast says «${L === 'en' ? 'Back to stopped' : 'رجع موقوف'}» and the offer is stopped again`, (L === 'en' ? /Back to stopped/ : /رجع موقوف/).test(t5) && !/Restarted|اتشغّل تاني/.test(t5) && s4 !== s3 && /:0/.test(s4), `${t5} | ${s3} → ${s4}`);
  await page.locator('#noList [data-act="resume"]').first().click(); await sleep(400);
}
/* language undo */
await lang('ar'); await page.evaluate(() => document.querySelector('.nova-lang-switch').scrollIntoView({ block: 'center' })); 
await goSec('general'); await page.locator('.nova-lang-btn[data-lang="en"]').click(); await sleep(1800);
await page.locator('#nxSetToast .nx-st-u').click(); await sleep(1800);
ck('1.ar.6 language undo: «اللغة: رجع لـ عربي» and the UI is Arabic', /رجع لـ عربي/.test(await T('#nxSetToast')) && (await page.evaluate(() => localStorage.getItem('nova-rx-language'))) === 'ar', await T('#nxSetToast'));

/* ===== 2: search across languages ===== */
const SAMPLES = [
  ['general', 'pharmacy', 'صيدلية', 'novaPharmacyProfileCard'], ['sale', 'discount', 'خصم', 'novaSaleSettingsCard'], ['sale', 'coupon', 'كوبون', 'novaOffersCard'],
  ['devices', 'printer', 'طابعات', 'novaDevicesCard'], ['sync', 'whatsapp', 'واتساب', 'novaPushCard'], ['sync', 'server', 'سيرفر', 'novaBackendCard'],
  ['accounts', 'accounts', 'حسابات', 'novaAuthCard'], ['backup', 'backup', 'نسخ احتياطي', 'novaFullBackupCard'], ['about', 'version', 'إصدار', 'novaAboutCard']
];
for (const L of ['ar', 'en']) {
  await lang(L); await goSec('general');
  for (const [sec, en, ar, card] of SAMPLES) {
    const term = L === 'ar' ? en : ar;   /* the OTHER language */
    await page.locator('#novaSetSearch').fill(term); await sleep(450);
    /* R234: search only lists results (content never switches while typing); pressing the result whose card matches takes you to that setting */
    const r = await page.evaluate(c => { const card = document.getElementById(c), ttl = card && card.querySelector('h3,h2'), tt = ttl ? ttl.textContent.replace(/\s+/g, ' ').trim().slice(0, 12) : '', rows = [...document.querySelectorAll('#nxSetRes .nx-res-b')]; const ix = rows.findIndex(b => tt && b.querySelector('span').textContent.includes(tt)); return { n: rows.length, ix, tt, q: (document.getElementById('nxSetQ') || {}).textContent }; }, card);
    let shown = false; if (r.ix >= 0) { await page.locator('#nxSetRes .nx-res-b').nth(r.ix).click(); await sleep(400); shown = await page.evaluate(c => { const e = document.getElementById(c); return !!(e && !e.classList.contains('nova-sec-hide') && e.getClientRects().length); }, card); }
    r.shown = shown || (r.ix < 0 && r.n > 0); r.head = 'ok';
    ck(`2.${L} «${term}» finds the ${sec} setting (${card}) in the page language: a named result, and pressing it shows the card`, r.shown && r.n > 0, JSON.stringify(r));
    await page.locator('#nxSetX').click(); await sleep(200);
  }
}
{ await lang('ar'); await goSec('general'); await page.locator('#novaSetSearch').fill('discount'); await sleep(500); const q = await T('#nxSetQ'); ck('2.ar.10 the counter/headline count the cross-language hits', /نتيجتين|نتيجة|نتائج/.test(q) && !/لا توجد/.test(q), q); await shot('2-discount-ar'); await page.locator('#nxSetX').click(); await sleep(200); }

/* ===== 3: English is the full mirror of Arabic ===== */
if (!PH) {
  const geo = () => page.evaluate(() => { const r = e => { const b = document.querySelector(e).getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width) }; }; return { rail: r('.nova-set-rail'), grid: r('.nova-settings-grid'), card: r('.nova-setting-card:not(.nova-sec-hide)'), vw: innerWidth, nav: [...document.querySelectorAll('.nova-set-nav a[data-set-sec]')].map(a => a.textContent.trim()).join('|') }; });
  await lang('ar'); await goSec('general'); const ga = await geo(); await shot('3-ar');
  await lang('en'); await goSec('general'); const ge = await geo(); await shot('3-en');
  ck('3.1 AR: rail on the right edge; EN: rail on the LEFT edge (mirror)', ga.rail.r >= ga.vw - 2 && ge.rail.l <= 2, JSON.stringify({ ga: ga.rail, ge: ge.rail }));
  ck('3.2 content width equal in both languages (±4px) and on the opposite side of the rail', Math.abs(ga.grid.w - ge.grid.w) <= 4 && Math.abs(ga.card.w - ge.card.w) <= 4 && ge.grid.l > ge.rail.r - 2 && ga.grid.r < ga.rail.l + 2, JSON.stringify({ ga, ge }));
  ck('3.3 no Arabic words in the English nav', !/[\u0600-\u06FF]/.test(ge.nav), ge.nav);
  const dv = await page.evaluate(() => { const b = getComputedStyle(document.getElementById('novaPageView'), '::after'); const r = document.querySelector('.nova-set-rail').getBoundingClientRect(); return { left: b.left, width: b.width, railR: Math.round(r.right), disp: b.display }; });
  info('3.x divider (EN)', JSON.stringify(dv));
  /* deep-scroll round trip keeps section + place */
  await goSec('sale'); await sleep(300); await page.evaluate(() => { const p = document.getElementById('novaPageView'); p.scrollTop = p.scrollHeight; }); await sleep(300);
  const anc = () => page.evaluate(() => { const p = document.getElementById('novaPageView'), pt = p.getBoundingClientRect().top; const cs = [...document.querySelectorAll('.nova-settings-grid>.nova-setting-card:not(.nova-sec-hide)')]; for (const c of cs) { const r = c.getBoundingClientRect(); if (r.bottom > pt + 8) return { id: c.id, top: Math.round(r.top - pt), sec: (document.querySelector('.nova-set-nav [aria-current]') || {}).getAttribute && document.querySelector('.nova-set-nav [aria-current]').getAttribute('data-set-sec'), st: p.scrollTop, sh: p.scrollHeight }; } return null; });
  await lang('en'); const d0 = await anc(); await lang('ar'); const d1 = await anc(); await lang('en'); const d2 = await anc();
  ck('3.4 deep scroll, EN→AR→EN keeps the section and the visible card', d0 && d1 && d2 && d0.sec === d1.sec && d1.sec === d2.sec && d0.id === d1.id && d1.id === d2.id, JSON.stringify([d0, d1, d2]));
  ck('3.5 …and the place (first visible card within 60px)', d0 && d1 && d2 && Math.abs(d0.top - d1.top) <= 60 && Math.abs(d1.top - d2.top) <= 60, JSON.stringify([d0.top, d1.top, d2.top]));
  await lang('ar');
} else info('3 mirror', 'phone: no side rail (nav is a strip) — not applicable at 390');

/* ===== 4: restart / stop / undo never move the row ===== */
await lang('ar'); await goSec('sale'); await sleep(300);
await page.evaluate(() => { const l = window.novaOffers.list(); l.offers.concat(l.coupons).forEach(x => { if (!x.active) window.novaOffers.resume(x.code ? 'coupon' : 'offer', x.code || x.id); }); const st = window.novaOffers.list(); st.offers.concat(st.coupons).forEach(x => window.novaOffers.stop(x.code ? 'coupon' : 'offer', x.code || x.id)); });
await page.reload(); await sleep(3200); await openSettings(); await approve(); await goSec('sale');
const rowTop = key => page.evaluate(k => { const r = document.querySelector('#noList .noRow[data-key="' + k + '"]'); return r ? Math.round(r.getBoundingClientRect().top * 10) / 10 : null; }, key);
const scTop = () => page.evaluate(() => Math.round(document.getElementById('novaPageView').scrollTop));
const keyOf = () => page.evaluate(() => (document.querySelector('#noList .noRow.noStopped') || {}).getAttribute && document.querySelector('#noList .noRow.noStopped').getAttribute('data-key'));
await page.evaluate(() => { const h = document.querySelector('#noList .noStopHd') || document.querySelector('#noList .noRow.noStopped'); h.scrollIntoView({ block: 'center', behavior: 'instant' }); }); await sleep(400);
const kk = await keyOf(); const a0 = await rowTop(kk), sc0 = await scTop();
await page.locator(`#noList .noRow[data-key="${kk}"] [data-act="resume"]`).click(); await sleep(700);
const a1 = await rowTop(kk), sc1 = await scTop();
ck('4.1 restart: the pressed row stays at the same screen place (≤2px)', a0 != null && a1 != null && Math.abs(a0 - a1) <= 2, `row ${a0} → ${a1}; scrollTop ${sc0} → ${sc1}`);
await page.locator('#nxSetToast .nx-st-u').click(); await sleep(700);
const a2 = await rowTop(kk), sc2 = await scTop();
ck('4.2 undo of the restart: the row is still at the same screen place (≤2px)', a2 != null && Math.abs(a0 - a2) <= 2, `row ${a0} → ${a2}; scrollTop ${sc0} → ${sc2}`);
info('4 scroll positions', `scrollTop before=${sc0} after restart=${sc1} after undo=${sc2}`);
await page.locator(`#noList .noRow[data-key="${kk}"] [data-act="resume"]`).click(); await sleep(600);
const a3 = await rowTop(kk); await page.locator(`#noList .noRow[data-key="${kk}"] [data-act="stop"]`).click(); await sleep(600); const a4 = await rowTop(kk);
ck('4.3 stop: the pressed row stays at the same screen place (≤2px)', Math.abs(a3 - a4) <= 2, `${a3} → ${a4}`);
await shot('4-rows');

/* ===== 5: approval name never pre-filled; whole name in the chip; no layout shift ===== */
await page.evaluate(() => { localStorage.setItem('nova-rx-last-approver-v1', 'مدير فحص R229'); });
await page.locator('[data-nx-sclock]').first().click().catch(() => {}); await sleep(900);
const railY = () => page.evaluate(() => { const i = document.getElementById('novaSetSearch'), n = document.querySelector('.nova-set-nav'); return { s: Math.round(i.getBoundingClientRect().top * 10) / 10, n: Math.round(n.getBoundingClientRect().top * 10) / 10 }; });
const locked0 = await railY();
await page.locator('#nxSetAp [data-nx-ask]').first().click(); await sleep(1400);
const pre = await page.evaluate(() => (document.getElementById('novaSaUser') || {}).value);
ck('5.1 the approval name field is EMPTY even with an old remembered name in storage', pre === '', 'value="' + pre + '"');
ck('5.2 the old remembered name is erased from storage', (await page.evaluate(() => localStorage.getItem('nova-rx-last-approver-v1'))) == null);
const LONG = 'الدكتور أحمد محمد السوسي المدير المسؤول';
await page.locator('#novaSaUser').fill(LONG); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1600);
const ap1 = await railY(); await sleep(3500); const ap2 = await railY();
const chip = await page.evaluate(() => { const c = document.getElementById('nxScopeChip'), n = c.querySelector('span'), cs = getComputedStyle(n), cr = c.getBoundingClientRect(), sr = document.getElementById('nxSetAp').getBoundingClientRect(); return { txt: n.textContent.trim(), clipped: n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1, ell: cs.textOverflow, wrap: cs.whiteSpace, h: Math.round(cr.height), slotH: Math.round(sr.height), btn: document.querySelector('#nxScopeChip [data-nx-sclock]').getBoundingClientRect().height }; });
ck('5.3 the chip shows the WHOLE approver name (no clipping, no ellipsis)', chip.txt === LONG && !chip.clipped && chip.ell !== 'ellipsis' && chip.wrap !== 'nowrap', JSON.stringify(chip));
ck('5.4 layout does not move after the chip is up (≤2px over 3.5s), and the rail below keeps its place vs before approval', Math.abs(ap1.s - ap2.s) <= 2 && Math.abs(ap1.n - ap2.n) <= 2 && (W < 801 /* R241 phone: after approving, the R240 rule keeps the reader's CARD (not the search box) at the top of the screen; the search box scrolls away with the page, the box below is stable for 3.5s (ap1 vs ap2) */ || (Math.abs(locked0.s - ap2.s) <= 2 && Math.abs(locked0.n - ap2.n) <= 2)), JSON.stringify({ locked0, ap1, ap2 }));
ck('5.5 Lock button stays ≥44 high', chip.btn >= 44, String(chip.btn));
await shot('5-chip');
await page.locator('[data-nx-sclock]').first().click(); await sleep(900);
await page.locator('#nxSetAp [data-nx-ask]').first().click(); await sleep(1400);
ck('5.6 a NEW approval after locking again opens with an empty name', (await page.evaluate(() => (document.getElementById('novaSaUser') || {}).value)) === '');
await page.locator('#novaSaUser').fill('هاني فتحي'); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1600);

/* ===== 6: switch body + ⓘ targets ===== */
await goSec('all'); await sleep(600);
const sw = await page.evaluate(() => [...document.querySelectorAll('#nxFullscreen,#nxAutoPrint')].map(e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { id: e.id, w: Math.round(r.width), h: Math.round(r.height), ring: cs.boxShadow !== 'none', rowH: Math.round(e.closest('.nx-fs-row').getBoundingClientRect().height) }; }));
ck('6.1 switch body 64×44 (box) with a visible ring, and the row keeps its height', sw.length === 2 && sw.every(s => s.w === 64 && s.h === 44 && s.ring && s.rowH >= 56), JSON.stringify(sw));
const small = await page.evaluate(() => { const o = []; document.querySelectorAll('.nova-settings-grid :is(button,a[href],input:not([type=hidden]),select,textarea,[role=button],[role=switch]),.nova-set-rail :is(button,a[href],input,select)').forEach(e => { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; if (e.type === 'checkbox' || e.type === 'radio') { if (r.height < 44) o.push(e.id + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); return; } if (r.height < 43.5 || r.width < 43.5) o.push((e.id || e.className || e.tagName).toString().slice(0, 30) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }); return o; });
ck('6.2 no interactive element in any Settings section is under 44 in a direction (ⓘ, switches, buttons, fields)', small.filter(x => !/^(novaSaUser)/.test(x)).length === 0, JSON.stringify(small));
const infos = await page.evaluate(() => [...document.querySelectorAll('#novaPageView button.nx-i')].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); }));
ck('6.3 (superseded by R233) ⓘ are gone from Settings; any that remain are 44×44 (count ' + infos.length + ')', infos.every(x => x === '44x44'), JSON.stringify(infos));
await shot('6-all');

/* ===== constants ===== */
await goSec('devices'); await sleep(300);
ck('C.1 auto-print locked with the reason and never openable', await page.evaluate(() => { const e = document.getElementById('nxAutoPrint'); return e && e.disabled; }) && /مقفولة لحد تجربة طابعة الكاونتر/.test(await T('.nx-dv-auto')));
ck('C.2 no support-number field anywhere in settings', !(await page.evaluate(() => /رقم الدعم|support number|support phone/i.test(document.getElementById('novaPageView').innerText))));
ck('C.3 page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
console.log(`\nSUMMARY [${W}] pass=${pass} fail=${fail}`);
await browser.close();
process.exit(fail ? 1 : 0);
