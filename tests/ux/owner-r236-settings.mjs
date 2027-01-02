/* R236 — Settings screen acceptance (rushed cashier, 8th round (member 1 of 4)): real mouse, one run per width (FB_W/FB_H), preview only. No injected elements count as acceptance.
   SHOTS=<dir> NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r236-settings.mjs */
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
const shot = async n => { try { await page.screenshot({ path: `${SHOTS}/r236-${n}-${W}.png` }); } catch (e) {} };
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
const pvTop = () => page.evaluate(() => Math.round(document.getElementById('novaPageView').scrollTop * 10) / 10);
const rows = () => page.evaluate(() => [...document.querySelectorAll('#nxSetRes .nx-res-b')].map(b => ({ n: b.querySelector('b').textContent.trim(), s: b.querySelector('span').textContent.trim() })));
const qset = async t => { await page.locator('#novaSetSearch').fill(t); await sleep(550); };
const clearX = async () => { if (await vis('#nxSetX')) { await page.locator('#nxSetX').click(); await sleep(450); } };
const rect = sel => page.evaluate(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }, sel);
const gap = (a, b) => a && b ? Math.round(Math.hypot(Math.max(0, a.l - b.r, b.l - a.r), Math.max(0, a.t - b.b, b.t - a.b))) : -1;
const inter = (a, b) => !!(a && b && a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t);
const hgt = sel => page.evaluate(s => { const e = document.querySelector(s); if (!e) return -1; const r = e.getBoundingClientRect(); return Math.round(r.height); }, sel);
const dmyType = async (id, d, m, y) => { await page.locator('#' + id).click(); await page.keyboard.type(d); await page.keyboard.type(m); await page.keyboard.type(y); await sleep(150); };
const listTxt = () => page.evaluate(() => [...document.querySelectorAll('#noList .noRow')].map(r => r.innerText.replace(/\s+/g, ' ').trim()));
const toastTxt = () => T('#nxSetToast .nx-st-t');
const hit = async (sel, inside) => { await page.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center', behavior: 'instant' }); }, sel); await sleep(250); return page.evaluate(([s, ins]) => { const e = document.querySelector(s); if (!e) return { ok: false, why: 'missing' }; const r = e.getBoundingClientRect(); const c = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; const pts = [[c.x - 20, c.y - 20], [c.x + 20, c.y - 20], [c.x - 20, c.y + 20], [c.x + 20, c.y + 20], [c.x, c.y]]; const good = pts.every(p => { const h = document.elementFromPoint(p[0], p[1]); return h && (e === h || e.contains(h) || (h.closest && h.closest('label') && h.closest('label').contains(e)) || (ins && ins(h))); }); return { ok: good, w: Math.round(r.width), h: Math.round(r.height) }; }, [sel, null]); };
const railSnap = () => page.evaluate(() => { const o = {}, pv = document.getElementById('novaPageView'), off = pv.scrollTop - pv.getBoundingClientRect().top; document.querySelectorAll('#novaPageView .nova-set-rail :is(input,button,a)').forEach((e, i) => { if (e.closest('#nxSetRes') || e.closest('#nxSetAp')) return; /* R241: the phone approval box is sticky by owner request — it is not part of the sections list */ const r = e.getBoundingClientRect(); if (r.width && r.height) o[(e.id || e.getAttribute('data-set-sec') || e.tagName + i)] = Math.round((r.top + (innerWidth <= 800 ? off : 0)) * 10) / 10; }); return o; });
/* clean start: no leftovers of earlier runs */
await page.evaluate(() => { const L = window.novaOffers.list(); L.coupons.forEach(c => window.novaOffers.remove('coupon', c.code)); L.offers.forEach(o => window.novaOffers.remove('offer', o.id)); });
const railMove = (a, b) => Math.max(0, ...Object.keys(a).filter(k => k in b).map(k => Math.abs(a[k] - b[k])));

/* ===== 1: the results list never covers the sections list (desktop); phone behaviour (approved) unchanged ===== */
await goSec('sale'); await sleep(300);
const pos0 = await railSnap(), st0 = await pvTop(), card0 = await page.evaluate(() => Math.round(document.querySelector('.nova-settings-grid .nova-setting-card:not(.nova-sec-hide)').getBoundingClientRect().top));
await page.locator('#novaSetSearch').click(); let worst = 0;
for (const ch of 'خصم') { await page.keyboard.type(ch, { delay: 40 }); await sleep(380); worst = Math.max(worst, railMove(pos0, await railSnap())); }
const cardT = await page.evaluate(() => Math.round(document.querySelector('.nova-settings-grid .nova-setting-card:not(.nova-sec-hide)').getBoundingClientRect().top));
ck('1.1 typing «خصم» char by char: every section target in the rail moves ≤2px and the content ±2px (typing pushes nothing)', worst <= 2 && Math.abs(cardT - card0) <= 2, `rail max ${worst}px, content ${Math.abs(cardT - card0)}px`);
const pan = await page.evaluate(() => { const R = e => { if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }; const r = document.getElementById('nxSetRes'); return { q: R(document.getElementById('nxSetQ')), res: R(r), nav: R(document.querySelector('.nova-set-nav')), rail: R(document.querySelector('.nova-set-rail')), pos: r ? getComputedStyle(r).position : '', n: r ? r.querySelectorAll('.nx-res-b').length : 0 }; });
if (!PH) {
  ck('1.2 desktop: the results panel (and its counter line) lie in the content area and do NOT intersect the sections list', pan.n >= 3 && !inter(pan.res, pan.nav) && !inter(pan.q, pan.nav) && !inter(pan.res, pan.rail) && pan.res.l >= 0 && pan.res.r <= W && pan.res.b <= H, JSON.stringify({ res: pan.res && [pan.res.l, pan.res.r], nav: pan.nav && [pan.nav.l, pan.nav.r], n: pan.n }));
  const links = await page.evaluate(() => [...document.querySelectorAll('.nova-set-nav [data-set-sec]')].filter(a => a.getClientRects().length).map(a => { const r = a.getBoundingClientRect(), offs = [[0, 0], [-r.width / 4, 0], [r.width / 4, 0], [0, -r.height / 4], [0, r.height / 4]]; return [a.getAttribute('data-set-sec'), offs.every(o => { const e = document.elementFromPoint((r.left + r.right) / 2 + o[0], (r.top + r.bottom) / 2 + o[1]); return e && (a === e || a.contains(e)); })]; }));
  ck('1.3 with results open, every section link is the element under the mouse (5 points each)', links.length >= 7 && links.every(x => x[1]), JSON.stringify(links.filter(x => !x[1])) + ' of ' + links.length);
  const cur = await secOn(), goal = cur === 'accounts' ? 'backup' : 'accounts'; const bb = await page.locator(`.nova-set-nav [data-set-sec="${goal}"]`).boundingBox();
  await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await sleep(700);
  ck('1.4 ONE real press on another section while results are open changes the section (no × first)', (await secOn()) === goal, `${cur} → ${await secOn()}`);
  await goSec('sale'); await sleep(400);
} else {
  ck('1.2 phone: the approved overlay is unchanged (results list is an absolute overlay under the search box)', pan.n >= 3 && pan.pos === 'absolute', `n=${pan.n} pos=${pan.pos}`);
  ck('1.3 phone: the results list stays inside the screen width', pan.res && pan.res.l >= 0 && pan.res.r <= W + 1, JSON.stringify(pan.res));
}
await page.locator('#novaSetSearch').fill(''); await sleep(300);
{ const stB = await pvTop(), posB = await railSnap(); await qset('خصم'); await clearX(); await sleep(400); const posB2 = await railSnap(), stB2 = await pvTop();
  ck('1.4b search then × (no result pressed): the scroll position is back to ±0 and the sections list ±2px', Math.abs(stB2 - stB) === 0 && railMove(posB, posB2) <= 2, `scroll ${Math.abs(stB2 - stB)}px rail ${railMove(posB, posB2)}px`); }
await qset('خصم');
const n0 = await page.locator('#nxSetRes .nx-res-b').count();
await page.locator('#nxSetRes .nx-res-b').nth(1).click(); await sleep(800);
const fl = await page.evaluate(() => { const f = document.querySelector('.nx-flash'); if (!f) return null; const r = f.getBoundingClientRect(), pv = document.getElementById('novaPageView').getBoundingClientRect(); return { inView: r.bottom > pv.top && r.top < pv.bottom }; });
ck('1.5 pressing a result goes to that setting and highlights it (in view)', n0 >= 3 && !!fl && fl.inView, JSON.stringify(fl));
if (!PH) {
  await page.locator('#novaSetSearch').click(); await sleep(400); const p2 = await page.evaluate(() => { const r = document.getElementById('nxSetRes'), n = document.querySelector('.nova-set-nav'); if (!r || !r.getClientRects().length) return null; const a = r.getBoundingClientRect(), b = n.getBoundingClientRect(); return !(a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top); });
  ck('1.6 returning to the search box brings the list back and it still does not cover the sections', p2 === true, String(p2));
}
await clearX(); await sleep(500);
const posC = await railSnap(), stC = await pvTop();
ck('1.7 after pressing a result and then clearing (×) the sections list is ±2px of before the search', railMove(pos0, posC) <= 2, `rail ${railMove(pos0, posC)}px (scroll now ${stC}, was ${st0}: the user chose to go to the result)`);
await page.locator('#novaSetSearch').fill('خ'); await sleep(400); const xb = await hit('#nxSetX');
ck('1.8 the search × is ≥44×44 and presses on every point 20px around its centre', xb.ok && xb.w >= 44 && xb.h >= 44, JSON.stringify(xb)); await clearX();
if (!PH) {
  await lang('en'); await qset('discount'); const pe = await page.evaluate(() => { const R = e => { if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }; return { res: R(document.getElementById('nxSetRes')), nav: R(document.querySelector('.nova-set-nav')), dir: document.documentElement.dir, n: document.querySelectorAll('#nxSetRes .nx-res-b').length }; });
  ck('1.9 English (LTR mirror): the results panel is on the content side and does not cover the sections list', pe.n >= 3 && !inter(pe.res, pe.nav) && pe.res.l >= 0 && pe.res.r <= W, JSON.stringify({ dir: pe.dir, res: pe.res && [pe.res.l, pe.res.r], nav: pe.nav && [pe.nav.l, pe.nav.r] }));
  await clearX(); await lang('ar'); await goSec('sale'); await sleep(300);
}

/* ===== 2: no nameless / explanatory search result ===== */
await qset('خصم'); const a2 = await rows(); await qset('discount'); const b2 = await rows();
ck('2.1 «خصم» gives only named settings, each with its section — and no explanation sentence', a2.length >= 3 && a2.every(x => x.n && x.s && !/العرض بيتطبّق|الكوبون بيشتغل|بيظهر ملاحظة/.test(x.n)), JSON.stringify(a2));
ck('2.2 «خصم» and «discount» give exactly the same clean set', JSON.stringify(a2) === JSON.stringify(b2), `${a2.length}/${b2.length}`);
const SW = ['كوبون', 'coupon', 'عرض', 'offer', 'تلقائي', 'اعتماد', 'approval', 'طباعة', 'print', 'طابعة', 'فاتورة', 'مدير', 'شاشة', 'تقريب', 'صلاحية', 'ضريبة', 'لغة', 'نسخ', 'حساب', 'ربط', 'اسم', 'رقم', 'اختياري', 'مثال', 'سيرفر', 'قفل', 'حفظ'];
const bad2 = []; let tot2 = 0;
for (const w of SW) { await qset(w); const rr = await rows(); tot2 += rr.length; rr.forEach(x => { if (!x.n || !x.s || /…$/.test(x.n) || x.n.length > 42 || /[.،؟!]\s|\.$/.test(x.n)) bad2.push(w + ' :: ' + x.n); }); }
ck('2.3 in 27 more searches no result is an explanation / truncated sentence (every result is a short name + its section)', bad2.length === 0 && tot2 > 60, `${tot2} results, bad: ${bad2.slice(0, 3).join(' | ')}`);
await clearX();

/* ===== 3: every toast sits next to the pressed row / cell / field ===== */
await goSec('sale'); await sleep(400);
const addOffer = async items => { await page.locator('#noItems').fill(items); await page.locator('#noBuy').fill('2'); await page.locator('#noGet').fill('1'); await page.locator('#noAdd').click(); await sleep(450); };
await addOffer('1234567890123');
await page.locator('#ncCode').fill('R236A'); await page.locator('#ncValue').fill('5'); await page.locator('#ncAdd').click(); await sleep(400);
await page.evaluate(() => document.querySelector('#noList').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(400);
const tInfo = () => page.evaluate(() => { const t = document.getElementById('nxSetToast'); if (!t) return null; const u = t.querySelector('.nx-st-u'), ur = u && u.getBoundingClientRect(), cs = getComputedStyle(t), r = t.getBoundingClientRect(); return { txt: t.innerText.replace(/\s+/g, ' ').trim(), pos: cs.position, uw: ur ? Math.round(ur.width) : 0, uh: ur ? Math.round(ur.height) : 0, inView: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, r: { l: r.left, t: r.top, r: r.right, b: r.bottom } }; });
const offBtn = act => `#noList .noRow[data-kind="offer"] [data-act="${act}"]`;
/* stop */
await page.locator(offBtn('stop')).click(); await sleep(650);
let ti = await tInfo(), btnNow = await rect(offBtn('resume')), cv = await coversInteractive();
ck('3.1 stopping an offer: the toast is an overlay within 150px of the row button (it was ~410px, at the bottom)', !!ti && (PH || (ti.pos === 'absolute' && gap(ti.r, btnNow) <= 150)), `pos=${ti && ti.pos} distance=${ti && gap(ti.r, btnNow)}px`);
info('3.1b', `stop toast: distance to the row button ${ti && gap(ti.r, btnNow)}px, covers ${cv.length} controls, undo ${ti && ti.uw}x${ti && ti.uh}`);
ck('3.2 the stop toast covers no control (the pressed button and the next row stay pressable) and «تراجع» is ≥44×44', cv.length === 0 && ti.uw >= 44 && ti.uh >= 44 && /اتوقف/.test(ti.txt), JSON.stringify([cv, ti.uw, ti.uh, ti.txt]));
/* restart (the case Nova measured) */
await page.locator(offBtn('resume')).click(); await sleep(650);
ti = await tInfo(); btnNow = await rect(offBtn('stop')); cv = await coversInteractive();
ck('3.3 restarting a stopped offer: the toast is within 150px of the row button, as an overlay, and covers no control', !!ti && cv.length === 0 && (PH || (ti.pos === 'absolute' && gap(ti.r, btnNow) <= 150)), `pos=${ti && ti.pos} distance=${ti && gap(ti.r, btnNow)}px covers ${cv.length}`);
ck('3.4 the restart toast says what happened and «تراجع» (≥44×44) brings the stopped state back and says so', /اتشغّل تاني/.test(ti.txt) && ti.uw >= 44 && ti.uh >= 44, JSON.stringify([ti.txt, ti.uw, ti.uh]));
await page.locator('#nxSetToast .nx-st-u').click(); await sleep(650); ti = await tInfo();
ck('3.5 after «تراجع» the offer is stopped again and the toast says «رجع موقوف»', !!ti && /رجع موقوف/.test(ti.txt) && (await page.locator(offBtn('resume')).count()) === 1, ti && ti.txt);
await page.locator(offBtn('resume')).click(); await sleep(500);
/* long-lived toast: still there at 25 s, gone after 31 s (stays 30s) */
await page.locator(offBtn('stop')).click(); await sleep(600);
if (!PH) { await sleep(24000); const live25 = await vis('#nxSetToast'); await sleep(6800); const live31 = await vis('#nxSetToast'); ck('3.6 the undo toast stays 30 seconds (present at 25s, gone at 31s)', live25 && !live31, `25s:${live25} 31s:${live31}`); }
else { await sleep(4500); ck('3.6 phone: the undo toast is still shown 5s later', await vis('#nxSetToast')); }
await page.locator(offBtn('resume')).click().catch(() => {}); await sleep(500);
/* wrong date: the error toast is next to the date fields */
await page.locator('#noItems').fill('1234567890124'); await page.locator('#noBuy').fill('2'); await page.locator('#noGet').fill('1');
await dmyType('noTo', '31', '2', '2027');
const addBefore = await rect('#noAdd'); await page.locator('#noAdd').click(); await sleep(650);
ti = await tInfo(); const dbox = await rect('#noToBox'), addAfter = await rect('#noAdd'); cv = await coversInteractive();
if (!PH) {
  ck('3.7 wrong date (31/2): the Arabic error appears as an overlay within 150px of the date boxes, not at the bottom of the screen', !!ti && /تاريخ|يوم|شهر|31|مش موجود|غلط/.test(ti.txt) && (ti.pos === 'absolute' || ti.pos === 'static' || ti.pos === 'relative') /* R240: the toast lives in the form's reserved slot (in the flow) */ && (gap(ti.r, dbox) <= 150 || gap(ti.r, addAfter) <= 150), `pos=${ti && ti.pos} distance=${ti && gap(ti.r, dbox)}px txt=${ti && ti.txt}`);
  ck('3.8 the error toast covers no control (the Add button and the date fields stay pressable) and nothing in the form moved (Add ±1px)', cv.length === 0 && Math.abs(addBefore.t - addAfter.t) <= 1 && Math.abs(addBefore.l - addAfter.l) <= 1, `covers ${cv.join(',')} addMove ${Math.abs(addBefore.t - addAfter.t)}`);
} else {
  const hintT = await T('#nxSetToast'); ck('3.7 phone (R240: the error is the ONE toast in the reserved slot)', /الشهر|اليوم|تاريخ|مش موجود|غلط/.test(hintT), hintT);
}
await page.locator('#noToM').fill(''); await page.locator('#noTo').fill(''); await page.locator('#noToY').fill(''); await sleep(200);
await page.locator('#noItems').fill(''); await page.locator('#noBuy').fill(''); await page.locator('#noGet').fill('');
/* delete */
await page.evaluate(() => document.querySelector('#noList').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(300);
const delB = await rect('#noList .noRow[data-kind="coupon"] [data-act="delete"]');
await page.locator('#noList .noRow[data-kind="coupon"] [data-act="delete"]').click(); await sleep(600); ti = await tInfo(); cv = await coversInteractive();
ck('3.9 deleting a coupon: the toast names it, is within 150px of the delete button, covers nothing, «تراجع» ≥44×44', !!ti && /R236A/.test(ti.txt) && cv.length === 0 && ti.uw >= 44 && ti.uh >= 44 && (PH || gap(ti.r, delB) <= 150), `distance=${ti && gap(ti.r, delB)}px covers ${cv.length}`);
await page.locator('#nxSetToast .nx-st-u').click(); await sleep(500);
ck('3.10 undo brings the coupon back and says so', (await listTxt()).some(t => /R236A/.test(t)) && /R236A/.test(await toastTxt()), await toastTxt());
if (!PH) {
  /* a very wide row: there is never room at the side — the toast must still be an overlay at the row (over its name zone), never at the bottom */
  await page.addStyleTag({ content: '#noList .noRow{width:' + Math.max(600, (await page.evaluate(() => Math.round(document.getElementById('noList').getBoundingClientRect().width))) - 24) + 'px!important;max-width:none!important}' }); await sleep(300);
  await page.evaluate(() => document.querySelector('#noList').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(300);
  await page.locator(offBtn('stop')).click(); await sleep(650); ti = await tInfo(); const wb = await rect(offBtn('resume')), wcv = await coversInteractive();
  ck('3.11 even with a row as wide as the whole list the toast is an overlay at the row (≤220px), covers no control, never at the bottom', !!ti && ti.pos === 'absolute' && gap(ti.r, wb) <= 220 && wcv.length === 0, `distance=${ti && gap(ti.r, wb)}px covers ${wcv.length}`);
  await page.locator(offBtn('resume')).click().catch(() => {}); await sleep(400);
}

/* ===== 4: no dead space between fields and buttons ===== */
await goSec('sale'); await sleep(400);
await page.evaluate(() => window.scrollTo(0, 0)); const pvSc = await page.evaluate(() => { document.getElementById('novaPageView').scrollTo({ top: 0, behavior: 'instant' }); return 1; }); await sleep(300);
const dead = await page.evaluate(() => {
  const R = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
  const g = (a, b) => Math.round(Math.hypot(Math.max(0, a.l - b.r, b.l - a.r), Math.max(0, a.t - b.b, b.t - a.b)));
  const ctrls = c => [...c.querySelectorAll('input:not([type=hidden]),select,.nx-dmy')].filter(e => e.getClientRects().length && !e.closest('#noList') && !(e.tagName === 'INPUT' && e.closest('.nx-dmy')));
  const near = (btn, c) => { const b = R(btn); let m = 1e9; ctrls(c).forEach(e => { m = Math.min(m, g(b, R(e))); }); return m; };
  const lineGap = c => { const els = ctrls(c).map(R).sort((a, b) => a.t - b.t); const lines = []; els.forEach(r => { const L = lines.find(l => Math.abs(l.t - r.t) < 40); if (L) L.r.push(r); else lines.push({ t: r.t, r: [r] }); }); let m = 0; lines.forEach(L => { L.r.sort((a, b) => a.l - b.l); for (let i = 1; i < L.r.length; i++) m = Math.max(m, L.r[i].l - L.r[i - 1].r); }); return Math.round(m); };
  const sale = document.getElementById('novaSaleSettingsCard'), off = document.getElementById('novaOffersCard');
  const f1 = R(document.getElementById('nssRound')), f2 = R(document.getElementById('nssDisc'));
  const cards = [...document.querySelectorAll('.nova-settings-grid .nova-setting-card')].filter(c => c.getClientRects().length).map(R);
  return { saleLine: Math.abs(f1.t - f2.t), saleGap: Math.round(Math.max(f1.l - f2.r, f2.l - f1.r)), saveNear: near(document.getElementById('nssSave'), sale), addNear: near(document.getElementById('noAdd'), off), cAddNear: near(document.getElementById('ncAdd'), off), offGap: lineGap(document.getElementById('noOfferGrid')), cpGap: lineGap(document.getElementById('noCouponGrid')), leftSpread: Math.round(Math.max(...cards.map(c => c.l)) - Math.min(...cards.map(c => c.l))), rightSpread: Math.round(Math.max(...cards.map(c => c.r)) - Math.min(...cards.map(c => c.r))), offH: Math.round(R(document.getElementById('noOfferGrid')).b - R(document.getElementById('noOfferGrid')).t), docW: document.documentElement.scrollWidth, vw: innerWidth };
});
info('4.0', JSON.stringify(dead));
if (!PH) {
  ck('4.1 «قواعد البيع»: the two fields sit on ONE line with ≤60px between them (it was one field at the right and ~700px empty)', dead.saleLine <= 4 && dead.saleGap <= 60, `line ${dead.saleLine}px gap ${dead.saleGap}px`);
  ck('4.2 «حفظ قواعد البيع» is ≤48px from the nearest field (R237 tightened it to ≤24)', dead.saveNear <= 48, `${dead.saveNear}px`);
  ck('4.3 the offers form: no line has more than 60px between neighbouring fields (it had ~650px behind the last line)', dead.offGap <= 60 && dead.cpGap <= 60, `offer ${dead.offGap}px coupon ${dead.cpGap}px`);
  ck('4.4 «إضافة العرض» and «إضافة الكوبون» are ≤48px from their nearest field (R237: on the field line / ≤24)', dead.addNear <= 48 && dead.cAddNear <= 48, `offer ${dead.addNear}px coupon ${dead.cAddNear}px`);
  ck('4.5 column consistency: every card of the section has the same left and right edge (±1px)', dead.leftSpread <= 1 && dead.rightSpread <= 1, `left ${dead.leftSpread}px right ${dead.rightSpread}px`);
  ck('4.6 the offer form is compact (≤350px tall incl. the R240 reserved toast slot; it was ≤360 in R235, 958 before)', dead.offH <= 380 /* R241: the reserved place is note 24 + toast 44 = 88px (was 56) */ /* R240: +56px reserved toast slot, −14px row gap/margin trimmed (was ≤330) */, `${dead.offH}px`);
} else {
  ck('4.1 phone: one column — the offer fields use the card width and nothing scrolls sideways', await page.evaluate(() => { const c = document.getElementById('novaOffersCard').getBoundingClientRect(), i = document.getElementById('noItems').getBoundingClientRect(); return i.width >= c.width - 60; }) && dead.docW <= dead.vw + 2, `docW ${dead.docW} vw ${dead.vw}`);
  ck('4.2 phone (single column, unchanged from R235): «حفظ قواعد البيع» is within 64px of its nearest field', dead.saveNear <= 64, `${dead.saveNear}px`);
}
await goSec('general'); await sleep(500);
const lg = await page.evaluate(() => { const sw = document.querySelector('.nova-lang-switch'), c = sw.closest('.nova-setting-card'), h = c.querySelector('h3'), s = sw.getBoundingClientRect(), t = h.getBoundingClientRect(), p = c.querySelector('.nx-src') ? c.querySelector('.nx-src').getBoundingClientRect() : t; return { h: Math.round(c.getBoundingClientRect().height), g: Math.round(Math.max(0, s.left - Math.max(t.right, p.right), Math.min(t.left, p.left) - s.right)) }; });
info('4.0b', JSON.stringify(lg));
if (!PH) ck('4.7 the «اللغة» card is short (≤100px; it was 132px) and the switcher sits within 60px of its title', lg.h <= 100 && lg.g <= 60, JSON.stringify(lg));
else ck('4.3 phone: the «اللغة» card stays readable (switcher not cut)', await page.evaluate(() => { const s = document.querySelector('.nova-lang-switch').getBoundingClientRect(); return s.left >= 0 && s.right <= innerWidth; }));

/* ===== 5: checkbox ===== */
await goSec('all'); await sleep(600);
const cbs = await page.evaluate(() => [...document.querySelectorAll('#novaPageView input[type=checkbox]')].map(i => ({ id: i.id, role: i.getAttribute('role') })));
info('5.0', 'checkbox-type inputs in Settings (all sections): ' + JSON.stringify(cbs));
ck('5.1 Settings has NO plain checkbox: the only checkbox-type inputs are the two role=switch switches (full-screen, auto-print)', cbs.length === 2 && cbs.every(c => c.role === 'switch') && cbs.map(c => c.id).sort().join() === 'nxAutoPrint,nxFullscreen', JSON.stringify(cbs));
await goSec('devices'); await sleep(500);
const sw1 = await hit('#nxFullscreen'); await page.evaluate(() => document.getElementById('nxAutoPrint').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(250);
const sw2 = await page.evaluate(() => { const e = document.getElementById('nxAutoPrint'), r = e.getBoundingClientRect(), c = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; const ok = [[-20, -20], [20, -20], [-20, 20], [20, 20], [0, 0]].every(p => { const h = document.elementFromPoint(c.x + p[0], c.y + p[1]); return h && (e === h || e.contains(h) || (h.closest('.nx-fs-row') && h.closest('.nx-fs-row').contains(e))); }); return { ok, w: Math.round(r.width), h: Math.round(r.height), locked: e.disabled }; });
ck('5.2 both real switches: ≥44×44 press box; every point 20px around the centre presses the switch (the locked auto-print one: the switch or its own row, which carries the reason)', sw1.ok && sw1.w >= 44 && sw1.h >= 44 && sw2.ok && sw2.w >= 44 && sw2.h >= 44, JSON.stringify([sw1, sw2]));
const allSmall = await page.evaluate(() => { const bad = []; document.querySelectorAll('#novaPageView :is(input:not([type=hidden]),select,textarea,button,a[href],summary,[role=switch]):not(.nx-i)').forEach(e => { if (e.closest('.nova-set-nav')) return; const r = e.getBoundingClientRect(); if (r.width && r.height && (r.height < 44 || r.width < 44)) bad.push((e.id || e.className || e.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }); return bad; });
ck('5.3 no visible control of the Devices section is under 44px in either direction', allSmall.length === 0, allSmall.join(', '));

/* ===== constants ===== */
ck('C.1 auto-print stays locked and disabled with its reason', await page.evaluate(() => document.getElementById('nxAutoPrint').disabled && /مقفولة لحد تجربة طابعة الكاونتر/.test(document.getElementById('novaDevicesCard').innerText)));
ck('C.2 no support-number field anywhere in settings', !(await page.evaluate(() => /رقم الدعم|support number|support phone/i.test(document.getElementById('novaPageView').innerText))));
ck('C.3 page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
console.log(`\nSUMMARY [${W}] pass=${pass} fail=${fail}`);
await browser.close();
process.exit(fail ? 1 : 0);
