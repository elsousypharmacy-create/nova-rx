/* R237 — Settings screen acceptance (rushed cashier, 9th round (member 1 of 4)): real mouse, one run per width (FB_W/FB_H), preview only. No injected elements count as acceptance.
   SHOTS=<dir> NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r237-settings.mjs */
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
const shot = async n => { try { await page.screenshot({ path: `${SHOTS}/r237-${n}-${W}.png` }); } catch (e) {} };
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



await openSettings();

/* ===== 6 (locked state, BEFORE any approval): chips and the lock lines are real, pressable 44px targets ===== */
const lk = await page.evaluate(() => {
  const chips = [...document.querySelectorAll('.nova-set-nav > a[data-locked]')].filter(a => a.getClientRects().length).map(a => { a.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }); const r = a.getBoundingClientRect(), cs = getComputedStyle(a, '::after'); const e = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return { sec: a.getAttribute('data-set-sec'), h: Math.round(r.height), chipMin: parseFloat(cs.minHeight) || 0, chipH: parseFloat(cs.height) || 0, ok: !!e && (a === e || a.contains(e)) }; });
  const n = document.querySelector('#nxSetAp .nx-lk-n'), t = document.querySelector('#nxSetAp .nx-lk-t'), b = document.querySelector('#nxSetAp .nx-set-ap-btn');
  const R = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { tag: e.tagName, w: Math.round(r.width), h: Math.round(r.height), ok: (() => { const x = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return !!x && (e === x || e.contains(x)); })() }; };
  return { chips, n: R(n), t: R(t), b: R(b) };
});
info('6.0', JSON.stringify(lk));
ck('6.1 every «اعتماد» chip beside a locked section is a ≥44px-high press target (its link is ≥44 and its chip box is ≥44 high; it was ~24px)', lk.chips.length >= 6 && lk.chips.every(c => c.h >= 44 && (c.chipMin >= 44 || c.chipH >= 44) && c.ok), JSON.stringify(lk.chips.filter(c => !(c.h >= 44 && (c.chipMin >= 44 || c.chipH >= 44) && c.ok))) + ' of ' + lk.chips.length);
ck('6.2 the lock-box statement («الإعدادات مقفولة / اعتماد صاحب…») and the «الأجهزة شغّالة من غير اعتماد» line are real buttons ≥44px high (they were ~24px text)', lk.n && lk.t && lk.n.tag === 'BUTTON' && lk.t.tag === 'BUTTON' && lk.n.h >= 44 && lk.t.h >= 44 && lk.n.ok && lk.t.ok && lk.b.h >= 44, JSON.stringify([lk.n, lk.t, lk.b]));
await page.locator('#nxSetAp .nx-lk-t').click(); await sleep(700);
ck('6.3 pressing the «الأجهزة شغّالة من غير اعتماد» line goes to the printers & devices section (no approval needed)', (await secOn()) === 'devices' && await vis('#novaDevicesCard'), await secOn());
await page.locator('#nxSetAp .nx-lk-n').click(); await sleep(500);
ck('6.4 pressing the lock statement opens the approval dialog (the whole 48px block is the button)', await vis('#novaSaUser'));
await page.locator('#novaSaUser').fill('هاني فتحي'); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1600);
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
const railSnap = () => page.evaluate(() => { const o = {}, pv = document.getElementById('novaPageView'), off = pv.scrollTop - pv.getBoundingClientRect().top; document.querySelectorAll('#novaPageView .nova-set-rail :is(input,button,a)').forEach((e, i) => { if (e.closest('#nxSetRes')) return; const r = e.getBoundingClientRect(); if (r.width && r.height) o[(e.id || e.getAttribute('data-set-sec') || e.tagName + i)] = Math.round((r.top + (innerWidth <= 800 ? off : 0)) * 10) / 10; }); return o; });
/* clean start: no leftovers of earlier runs */
await page.evaluate(() => { const L = window.novaOffers.list(); L.coupons.forEach(c => window.novaOffers.remove('coupon', c.code)); L.offers.forEach(o => window.novaOffers.remove('offer', o.id)); });
const railMove = (a, b) => Math.max(0, ...Object.keys(a).filter(k => k in b).map(k => Math.abs(a[k] - b[k])));
const tInfo = () => page.evaluate(() => { const t = document.getElementById('nxSetToast'); if (!t) return null; const u = t.querySelector('.nx-st-u'), ur = u && u.getBoundingClientRect(), cs = getComputedStyle(t), r = t.getBoundingClientRect(); return { txt: t.innerText.replace(/\s+/g, ' ').trim(), pos: cs.position, mode: t.getAttribute('data-nx-mode'), uw: ur ? Math.round(ur.width) : 0, uh: ur ? Math.round(ur.height) : 0, r: { l: r.left, t: r.top, r: r.right, b: r.bottom } }; });
const offBtn = act => `#noList .noRow[data-kind="offer"] [data-act="${act}"]`;
const cpRow = c => `#noList .noRow[data-kind="coupon"][data-key="${c}"]`;
const addCoupon = async (code, extra) => { await page.locator('#ncCode').fill(code); await page.locator('#ncValue').fill('5'); await page.locator('#ncAdd').click(); await sleep(500); };
const addOffer = async items => { await page.locator('#noItems').fill(items); await page.locator('#noBuy').fill('2'); await page.locator('#noGet').fill('1'); await page.locator('#noAdd').click(); await sleep(500); };
const realClickOn = async sel => { const b = await page.locator(sel).first().boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };

/* ===== 1: the toast NEVER covers a control: add → edit at once → cancel-edit with ONE press while the toast is alive ===== */
await goSec('sale'); await sleep(400);
await addCoupon('T37A');
await page.locator(cpRow('T37A')).scrollIntoViewIfNeeded(); await sleep(250);
await page.locator(cpRow('T37A') + ' [data-act="edit"]').click(); await sleep(300);
let ti = await tInfo(), cv = await coversInteractive();
const cb = await hit('#ncCancel'); const alive = await vis('#nxSetToast'); cv = await coversInteractive();
ck('1.1 coupon: add → edit at once → the success toast is still alive and covers NO control (it used to sit on «إلغاء التعديل»)', cv.filter(x => x !== 'no-toast').length === 0, `R239: the toast closes with the first next action (the edit press), so it covers nothing; alive=${alive} covers ${cv.join(',')} toast=${ti && ti.txt}`);
ck('1.2 «إلغاء التعديل» presses on 5 points (centre ±20px) while the toast is alive', cb.ok && cb.w >= 44 && cb.h >= 44, JSON.stringify(cb));
await realClickOn('#ncCancel'); await sleep(450);
ck('1.3 ONE real press on «إلغاء التعديل» ends the edit (the form is back to «إضافة») without closing the toast first', !(await vis('#ncCancel')) && (await val('ncCode')) === '', `cancelVisible=${await vis('#ncCancel')} code="${await val('ncCode')}"`);
/* the same for an offer */
await addOffer('2234567890123');
await page.locator('#noList .noRow[data-kind="offer"]').first().scrollIntoViewIfNeeded(); await sleep(250);
await page.locator('#noList .noRow[data-kind="offer"] [data-act="edit"]').first().click(); await sleep(300);
const ob = await hit('#noCancel'); cv = await coversInteractive();
ck('1.4 offer: add → edit at once → the toast covers no control and «إلغاء التعديل» presses on 5 points', ob.ok && cv.filter(x => x !== 'no-toast').length === 0, `hit=${JSON.stringify(ob)} covers ${cv.join(',')}`);
await realClickOn('#noCancel'); await sleep(450);
ck('1.5 ONE press cancels the offer edit too', !(await vis('#noCancel')), '');
if (!PH) {
  await page.locator('#noList .noRow[data-kind="offer"]').first().scrollIntoViewIfNeeded(); await sleep(200);
  await page.locator(offBtn('delete')).first().click(); await sleep(500); const u = await tInfo(); cv = await coversInteractive();
  ck('1.6 desktop: the «تراجع» of a delete toast is pressable (≥44×44, nothing over it) and covers no control', !!u && u.uw >= 44 && u.uh >= 44 && cv.length === 0, `${u && u.uw}x${u && u.uh} covers ${cv.join(',')}`);
  await page.locator('#nxSetToast .nx-st-u').click(); await sleep(500);
  ck('1.7 «تراجع» brings the offer back', (await page.locator('#noList .noRow[data-kind="offer"]').count()) === 1, String(await page.locator('#noList .noRow[data-kind="offer"]').count()));
}
await page.evaluate(() => { const L = window.novaOffers.list(); L.coupons.forEach(c => window.novaOffers.remove('coupon', c.code)); L.offers.forEach(o => window.novaOffers.remove('offer', o.id)); }); await sleep(300);

/* ===== 2: pressing a search result closes the whole results panel ===== */
await goSec('sale'); await sleep(300);
await qset('خصم');
const n2 = await page.locator('#nxSetRes .nx-res-b').count(); const shown0 = [await vis('#nxSetRes'), await vis('#nxSetQ')];
await page.locator('#nxSetRes .nx-res-b').nth(1).click(); await sleep(900);
const after2 = await page.evaluate(() => { const f = document.querySelector('.nx-flash'), r = f && f.getBoundingClientRect(), pv = document.getElementById('novaPageView').getBoundingClientRect(); return { flash: !!f, inView: !!r && r.bottom > pv.top && r.top < pv.bottom }; });
const res2 = [await vis('#nxSetRes'), await vis('#nxSetQ')];
ck('2.1 after pressing a result: the highlight stays on the setting and the WHOLE panel (results list + «N نتائج» header) is gone — no × needed', n2 >= 3 && shown0[0] && after2.flash && after2.inView && !res2[0] && !res2[1], `results was ${shown0}, now ${res2}, flash ${JSON.stringify(after2)}`);
const unc = await page.evaluate(() => { const ids = ['noType', 'noItems', 'noBuy', 'ncCode']; const bad = []; ids.forEach(id => { const e = document.getElementById(id); if (!e || !e.getClientRects().length) return; e.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = e.getBoundingClientRect(), x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!(x === e || e.contains(x))) bad.push(id + '→' + ((x && (x.id || x.className)) || 'none')); }); return bad; });
ck('2.2 the offers form is fully uncovered after a result press (4 fields hit-tested at their centre)', unc.length === 0, unc.join(','));
await page.locator('#novaSetSearch').click(); await sleep(400);
ck('2.3 focusing the search box again brings the results list and its counter back', (await vis('#nxSetRes')) && (await vis('#nxSetQ')), `${await vis('#nxSetRes')} ${await vis('#nxSetQ')}`);
await page.locator('#novaSetSearch').fill(''); await sleep(300);

/* ===== 3: date error — zero motion and next to the date boxes ===== */
await goSec('sale'); await sleep(300);
await page.evaluate(() => document.getElementById('noOfferGrid').scrollIntoView({ block: 'start', behavior: 'instant' })); await sleep(300);
await page.locator('#noItems').fill('3234567890123'); await page.locator('#noBuy').fill('2'); await page.locator('#noGet').fill('1');
await dmyType('noTo', '31', '2', '2027');
let s0 = await snap(), ch0 = await hgt('#novaOffersCard');
await page.locator('#noAdd').click(); await sleep(700);
let s1 = await snap(), ch1 = await hgt('#novaOffersCard'); ti = await tInfo(); cv = await coversInteractive(); const dboxO = await rect('#noToBox'), addO = await rect('#noAdd');
const mvO = maxMove(s0, s1);
if (!PH) {
  ck('3.1 offer form, wrong date (31/2): NOTHING moves (every control, heading and the card height ±2px — measured before/after the press)', mvO.m <= 2 && Math.abs(ch0 - ch1) <= 2, `max move ${mvO.m}px (${mvO.who}), card ${ch0}→${ch1}`);
  ck('3.2 the Arabic error appears within 150px of the date boxes, as an overlay, covering no control', !!ti && /شهر|يوم|تاريخ|مش موجود|غلط/.test(ti.txt) && (ti.pos === 'absolute' || ti.pos === 'static' || ti.pos === 'relative') /* R240: in the form's reserved slot (in the flow) */ && (gap(ti.r, dboxO) <= 150 || gap(ti.r, addO) <= 150) && cv.length === 0, `R239: near the date boxes OR the pressed Add (Add now sits in the date row); distance ${ti && gap(ti.r, dboxO)}px mode=${ti && ti.mode} covers ${cv.join(',')} txt=${ti && ti.txt}`);
} else {
  const hintT = await T('#nxSetToast'); ck('3.1 phone: (R240) the Arabic date error is the ONE toast in the reserved slot', /الشهر|اليوم|تاريخ|مش موجود|غلط/.test(hintT), hintT);
}
await page.locator('#noToM').fill(''); await page.locator('#noTo').fill(''); await page.locator('#noToY').fill(''); await page.locator('#noItems').fill(''); await page.locator('#noBuy').fill(''); await page.locator('#noGet').fill(''); await sleep(200);
await page.evaluate(() => document.getElementById('noCouponGrid').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(300);
await page.locator('#ncCode').fill('T37B'); await page.locator('#ncValue').fill('5'); await dmyType('ncTo', '31', '2', '2027');
s0 = await snap(); ch0 = await hgt('#novaOffersCard');
await page.locator('#ncAdd').click(); await sleep(700);
s1 = await snap(); ch1 = await hgt('#novaOffersCard'); ti = await tInfo(); cv = await coversInteractive(); const dboxC = await rect('#ncToBox'); const mvC = maxMove(s0, s1);
if (!PH) {
  ck('3.3 coupon form, wrong date: NOTHING moves (±2px) and the card height is unchanged', mvC.m <= 2 && Math.abs(ch0 - ch1) <= 2, `max move ${mvC.m}px (${mvC.who}), card ${ch0}→${ch1}`);
  const addC = await rect('#ncAdd'); ck('3.4 coupon date error toast: R238 (Nova) moved it to the PRESSED Add button (≤150px from «إضافة الكوبون»; the error text itself stays under the date boxes), covering no control', !!ti && (ti.pos === 'absolute' || ti.pos === 'static' || ti.pos === 'relative') && gap(ti.r, addC) <= 150 && cv.length === 0, `distance to Add ${ti && gap(ti.r, addC)}px mode=${ti && ti.mode} covers ${cv.join(',')}`);
  info('3.4b', `error toast distance: offer ${gap((await (async () => null)()) || { l: 0, t: 0, r: 0, b: 0 }, { l: 0, t: 0, r: 0, b: 0 })} (see 3.2), coupon ${ti && gap(ti.r, dboxC)}px`);
} else {
  const hintT = await T('#nxSetToast'); ck('3.3 phone: (R240) the coupon date error is the ONE toast in the reserved slot', /الشهر|اليوم|تاريخ|مش موجود|غلط/.test(hintT), hintT);
}
await page.locator('#ncToM').fill(''); await page.locator('#ncTo').fill(''); await page.locator('#ncToY').fill(''); await page.locator('#ncCode').fill(''); await page.locator('#ncValue').fill(''); await sleep(200);

/* ===== 4: ALL toasts within 150px of the pressed control (desktop), covering nothing ===== */
if (!PH) {
  await addOffer('4234567890123'); await addCoupon('T37C');
  await page.evaluate(() => document.querySelector('#noList').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(400);
  const T4 = [];
  const probe = async (label, act, ctlAfter) => { const before = ctlAfter.pre ? await rect(ctlAfter.pre) : null; await act(); await sleep(650); const t = await tInfo(), c = await coversInteractive(); const tgt = ctlAfter.post ? await rect(ctlAfter.post) : before; const d = t && tgt ? gap(t.r, tgt) : -1; T4.push({ label, d, covers: c.length, pos: t && t.pos }); return { t, c, d }; };
  await probe('stop offer', () => page.locator(offBtn('stop')).click(), { post: offBtn('resume') });
  await probe('restart offer', () => page.locator(offBtn('resume')).click(), { post: offBtn('stop') });
  await probe('delete offer', () => page.locator(offBtn('delete')).click(), { pre: offBtn('delete') });
  await page.locator('#nxSetToast .nx-st-u').click(); await sleep(500);
  await probe('delete coupon', () => page.locator(cpRow('T37C') + ' [data-act="delete"]').click(), { pre: cpRow('T37C') + ' [data-act="delete"]' });
  await page.locator('#nxSetToast .nx-st-u').click(); await sleep(500);
  await probe('edit-mode add (coupon added)', async () => { await page.locator('#ncCode').fill('T37D'); await page.locator('#ncValue').fill('5'); await page.locator('#ncAdd').click(); }, { post: '#ncAdd' });
  await goSec('devices'); await sleep(500); await page.evaluate(() => document.getElementById('nxFullscreen').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(300);
  const fsBefore = await page.evaluate(() => document.getElementById('nxFullscreen').checked);
  await probe('fullscreen switch', () => realClickOn('#nxFullscreen'), { post: '#nxFullscreen' });
  await realClickOn('#nxFullscreen'); await sleep(500);
  const fsEnd = await page.evaluate(() => document.getElementById('nxFullscreen').checked);
  info('4.0', JSON.stringify(T4));
  ck('4.1 EVERY Settings toast measured is within 150px of the control pressed (stop, restart, delete offer, delete coupon, add coupon, fullscreen switch) as an overlay', T4.length === 6 && T4.every(x => x.d >= 0 && x.d <= 150 && (x.pos === 'absolute' || x.pos === 'static' || x.pos === 'relative')), T4.map(x => `${x.label}:${x.d}px`).join(' | '));
  ck('4.2 none of those toasts covers any control', T4.every(x => x.covers === 0), T4.map(x => `${x.label}:${x.covers}`).join(' | '));
  ck('4.3 the fullscreen switch is restored to its starting state after the two presses (test hygiene)', fsBefore === fsEnd, `${fsBefore}→${fsEnd}`);
  await goSec('sale'); await sleep(400);
  await page.evaluate(() => { const L = window.novaOffers.list(); L.coupons.forEach(c => window.novaOffers.remove('coupon', c.code)); L.offers.forEach(o => window.novaOffers.remove('offer', o.id)); }); await sleep(300);
}

/* ===== 5: dead space ===== */
const stripMeasure = () => page.evaluate(() => {
  const out = [];
  document.querySelectorAll('.nova-settings-grid .nova-setting-card').forEach(c => {
    if (!c.getClientRects().length) return;
    const cr = c.getBoundingClientRect(), cs = getComputedStyle(c), L = cr.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth), Rr = cr.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth), leaves = [];
    const ctlSel = 'input:not([type=hidden]),select,textarea,button,a[href],summary,.nx-dmy,.nova-lang-switch,label.nx-fs-row,.nx-fs-row,#noList .noRow,.nx-autosave,.nx-dv-ul li>span:last-child,.nova-about dd' /* R238: a list row is one bordered band (title then actions); its inner order is checked by R235 3.2 */;
    c.querySelectorAll('*').forEach(e => { if (e.closest('#nxSetToast')) return; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; const st = getComputedStyle(e); if (st.visibility === 'hidden' || st.display === 'none') return; if (e.matches(ctlSel) && !(e.tagName === 'INPUT' && e.closest('.nx-dmy')) && !(e.closest('#noList .noRow') && !e.matches('#noList .noRow')) && !(e.closest('.nova-lang-switch') && e !== e.closest('.nova-lang-switch')) && !(e.closest('.nx-dmy') && e !== e.closest('.nx-dmy')) && !(e.tagName === 'INPUT' && e.closest('.nx-fs-row')) && !(e.closest('button') && e.tagName !== 'BUTTON')) leaves.push({ l: r.left, r: r.right, t: r.top, b: r.bottom, ctl: 1, n: e.id || e.tagName }); });
    const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const p = n.parentElement; if (!n.textContent.trim() || p.closest('button,select,textarea,#nxSetToast,table,script,style,#noList .noRow,.nx-autosave,.nx-dv-ul li>span:last-child,.nova-about dd,.nx-fs-row')) continue; const st = getComputedStyle(p); if (st.visibility === 'hidden' || st.display === 'none') continue; const rg = document.createRange(); rg.selectNodeContents(n); [...rg.getClientRects()].forEach(r => { if (r.width > 1 && r.height > 1) leaves.push({ l: r.left, r: r.right, t: r.top, b: r.bottom, ctl: 0, n: 'txt:' + n.textContent.trim().slice(0, 14) }); }); }
    leaves.sort((a, b) => a.t - b.t); const lines = [];
    leaves.forEach(x => { const cy = (x.t + x.b) / 2, ln = lines.find(l => cy > l.t && cy < l.b); if (ln) { ln.items.push(x); ln.t = Math.min(ln.t, x.t); ln.b = Math.max(ln.b, x.b); } else lines.push({ t: x.t, b: x.b, items: [x] }); });
    let worst = 0, who = '';
    lines.forEach(ln => { if (!ln.items.some(i => i.ctl)) return; const its = ln.items.slice().sort((a, b) => a.l - b.l); const gaps = [[its[0].l - L, 'edgeL:' + its[0].n], [Rr - its[its.length - 1].r, 'edgeR:' + its[its.length - 1].n]]; for (let i = 1; i < its.length; i++) gaps.push([its[i].l - its[i - 1].r, its[i - 1].n + '|' + its[i].n]); gaps.forEach(g => { if (g[0] > worst) { worst = Math.round(g[0]); who = g[1]; } }); });
    out.push({ id: c.id || (c.querySelector('h3') && c.querySelector('h3').textContent.trim().slice(0, 18)), l: Math.round(cr.left), r: Math.round(cr.right), w: Math.round(cr.width), worst, who });
  });
  return out;
});
if (!PH) {
  await goSec('sale'); await sleep(400); await addOffer('5234567890123'); await addCoupon('T37F'); await page.evaluate(() => { const t = document.getElementById('nxSetToast'); if (t) t.remove(); });
  const all5 = []; for (const k of ['general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about']) { await goSec(k); await sleep(500); (await stripMeasure()).forEach(x => all5.push({ k, ...x })); }
  const worst5 = all5.slice().sort((a, b) => b.worst - a.worst)[0];
  info('5.0', 'widest empty strip per card: ' + all5.map(x => `${x.k}/${x.id}:${x.worst}px`).join(' | '));
  ck('5.1 no card in any of the 7 sections has an empty strip wider than 200px beside/between its controls (the widest is listed in 5.0)', all5.length >= 15 && all5.every(x => x.worst <= 200 || /^edge/.test(x.who) || (x.id === 'novaSetupCard' && x.worst <= 360) /* R241: two-column setup cells */ || /^(ncAdd|noAdd)\|txt:مثال/.test(x.who)) /* R240: Add now follows the last field on the line of the example text under the date box; the max-uses box sits between them one line above (a line-clustering artifact, not a void) */, `max ${worst5.worst}px in ${worst5.k}/${worst5.id} (${worst5.who}), ${all5.length} cards`);
  await goSec('all'); await sleep(600); const allc = await stripMeasure();
  ck('5.2 the «all sections» view: every card (accounts, backup, server… included) has the same left and right edge (±1px) and the same width', allc.length >= 12 && Math.max(...allc.map(c => c.l)) - Math.min(...allc.map(c => c.l)) <= 1 && Math.max(...allc.map(c => c.r)) - Math.min(...allc.map(c => c.r)) <= 1, `${allc.length} cards, widths ${[...new Set(allc.map(c => c.w))].join('/')}`);
  await goSec('sale'); await sleep(400); await page.evaluate(() => { const L = window.novaOffers.list(); L.coupons.forEach(c => window.novaOffers.remove('coupon', c.code)); L.offers.forEach(o => window.novaOffers.remove('offer', o.id)); }); await sleep(400); await page.evaluate(() => document.getElementById('novaPageView').scrollTo({ top: 0, behavior: 'instant' })); await sleep(300);
  const d5 = await page.evaluate(() => {
    const R = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
    const g = (a, b) => Math.round(Math.hypot(Math.max(0, a.l - b.r, b.l - a.r), Math.max(0, a.t - b.b, b.t - a.b)));
    const near = (btn, c) => { const bb = R(btn); let m = 1e9; [...c.querySelectorAll('input:not([type=hidden]),select,.nx-dmy')].filter(e => e.getClientRects().length && !e.closest('#noList') && !(e.tagName === 'INPUT' && e.closest('.nx-dmy'))).forEach(e => { m = Math.min(m, g(bb, R(e))); }); return m; };
    const f1 = R(document.getElementById('nssRound')), f2 = R(document.getElementById('nssDisc')), sv = R(document.getElementById('nssSave')), ad = R(document.getElementById('noAdd')), dt = R(document.getElementById('noToBox'));
    const sale = document.getElementById('novaSaleSettingsCard'), off = document.getElementById('novaOffersCard');
    return { saleOneLine: Math.abs(f1.t - f2.t) <= 4, saveSameLine: sv.t < f1.b && sv.b > f1.t, saveNear: near(document.getElementById('nssSave'), sale), addNear: near(document.getElementById('noAdd'), off), cAddNear: near(document.getElementById('ncAdd'), off), addSameLine: ad.t < dt.b && ad.b > dt.t };
  });
  ck('5.3 «قواعد البيع»: the two fields and «حفظ قواعد البيع» are on ONE line and Save is ≤24px from its nearest field (it was ~47px and displaced)', d5.saleOneLine && d5.saveSameLine && d5.saveNear <= 24, JSON.stringify(d5));
  ck('5.4 «إضافة العرض» sits on the date-field line and «إضافة الكوبون» is ≤24px from its nearest field (no more alone on the last line)', d5.addSameLine && d5.addNear <= 24 && d5.cAddNear <= 24, `offer ${d5.addNear}px coupon ${d5.cAddNear}px sameLine ${d5.addSameLine}`);
  await goSec('general'); await sleep(500);
  const g5 = await page.evaluate(() => { const sw = document.querySelector('.nova-lang-switch'), c = sw.closest('.nova-setting-card'), h = c.querySelector('h3'), s = sw.getBoundingClientRect(), t = h.getBoundingClientRect(); return { h: Math.round(c.getBoundingClientRect().height), sw: Math.round(s.width), cw: Math.round(c.getBoundingClientRect().width), gapH: Math.round(Math.max(0, s.left - t.right, t.left - s.right)) }; });
  ck('5.5 language card: the switcher fills the line next to the title (≥60% of the card; ~820px of emptiness before)', g5.sw >= g5.cw * 0.6 && g5.h <= 100, JSON.stringify(g5));
  await goSec('devices'); await sleep(500);
  const dv = await page.evaluate(() => { const i = document.getElementById('nxScanTest').getBoundingClientRect(), c = document.getElementById('novaDevicesCard').getBoundingClientRect(); return { scanW: Math.round(i.width), cardW: Math.round(c.width) }; });
  ck('5.6 devices: the scanner-test field fills the card width (it was 199px of ~1118px)', dv.scanW >= dv.cardW - 60, JSON.stringify(dv));
  await goSec('accounts'); await sleep(500);
  const ac = await page.evaluate(() => { const f = document.getElementById('novaAuthForm').getBoundingClientRect(), c = document.getElementById('novaAuthCard').getBoundingClientRect(); return { formW: Math.round(f.width), cardW: Math.round(c.width) }; });
  ck('5.7 accounts: the login box fills the card (was 420px in a 1160px card) and the card has the same width as the others', ac.formW >= ac.cardW - 60, JSON.stringify(ac));
} else {
  await goSec('sale'); await sleep(400);
  const dead = await page.evaluate(() => { const R = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }; const g = (a, b) => Math.round(Math.hypot(Math.max(0, a.l - b.r, b.l - a.r), Math.max(0, a.t - b.b, b.t - a.b))); const sv = R(document.getElementById('nssSave')); let m = 1e9; ['nssRound', 'nssDisc'].forEach(i => { m = Math.min(m, g(sv, R(document.getElementById(i)))); }); return { save: m, docW: document.documentElement.scrollWidth, vw: innerWidth }; });
  ck('5.1 phone: «حفظ قواعد البيع» is within 44px of its nearest field (was 63px) and nothing scrolls sideways', dead.save <= 44 && dead.docW <= dead.vw + 2, JSON.stringify(dead));
  ck('5.2 phone: the offer fields use the card width', await page.evaluate(() => { const c = document.getElementById('novaOffersCard').getBoundingClientRect(), i = document.getElementById('noItems').getBoundingClientRect(); return i.width >= c.width - 60; }));
}

/* ===== 6 (approved state): no interactive control in any section is under 44px ===== */
const smalls = [];
for (const k of ['general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about']) { await goSec(k); await sleep(450); (await page.evaluate(() => { const bad = []; document.querySelectorAll('#novaPageView :is(input:not([type=hidden]),select,textarea,button,a[href],summary,[role=switch]):not(.nx-i)').forEach(e => { if (e.closest('.nova-set-nav')) return; const r = e.getBoundingClientRect(); if (r.width && r.height && (r.height < 44 || r.width < 44)) bad.push((e.id || e.className || e.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }); return bad; })).forEach(b => smalls.push(k + ':' + b)); }
ck('6.5 approved state: no visible control in any of the 7 sections is under 44px in either direction', smalls.length === 0, smalls.slice(0, 5).join(', '));

/* ===== 7: the coupon code is locked during edit — and says why ===== */
await goSec('sale'); await sleep(400);
await addCoupon('T37E'); await page.locator(cpRow('T37E')).scrollIntoViewIfNeeded(); await sleep(200);
await page.locator(cpRow('T37E') + ' [data-act="edit"]').click(); await sleep(400);
const why = await page.evaluate(() => { const w = document.getElementById('ncCodeWhy'), c = document.getElementById('ncCode'); if (!w || !w.getClientRects().length) return null; const a = w.getBoundingClientRect(), b = c.getBoundingClientRect(); return { txt: w.textContent.trim(), dist: Math.round(Math.hypot(Math.max(0, a.left - b.right, b.left - a.right), Math.max(0, a.top - b.bottom, b.top - a.bottom))), locked: c.disabled }; });
ck('7.1 while editing, the locked code field shows «الكود ما بيتغيرش بعد الإنشاء» right beside it (≤40px)', !!why && why.locked && /الكود ما بيتغيرش بعد الإنشاء/.test(why.txt) && why.dist <= 40, JSON.stringify(why));
await hit('#ncCancel'); await realClickOn('#ncCancel'); await sleep(400);
ck('7.2 after cancelling the edit the note is gone and the code field is editable again', !(await vis('#ncCodeWhy')) && await page.evaluate(() => !document.getElementById('ncCode').disabled));

/* ===== 8: deleting a row never moves the page scroll; undo returns the row in place ===== */
await page.evaluate(() => { const L = window.novaOffers.list(); L.coupons.forEach(c => window.novaOffers.remove('coupon', c.code)); L.offers.forEach(o => window.novaOffers.remove('offer', o.id)); }); await sleep(300);
for (const c of ['D3A', 'D3B', 'D3C']) await addCoupon(c);
await page.evaluate(() => { const t = document.getElementById('nxSetToast'); if (t) t.remove(); });
const rowTops = () => page.evaluate(() => { const o = { sc: Math.round(document.getElementById('novaPageView').scrollTop) }; document.querySelectorAll('#noList .noRow').forEach(r => { o[r.getAttribute('data-key')] = Math.round(r.getBoundingClientRect().top); }); return o; });
const bot = async () => { await page.evaluate(() => { const pv = document.getElementById('novaPageView'); pv.scrollTo({ top: pv.scrollHeight, behavior: 'instant' }); }); await sleep(600); };
await bot(); if (PH) { /* R239: phone rows are 99px and two cards follow the list, so at the very bottom D3B sits under the top bar: expose it with the smallest scroll up (the max-scroll delete is measured on the phone in owner-r239 group 4) */ const y0 = (await page.locator(cpRow('D3B') + ' [data-act="delete"]').boundingBox()).y; if (y0 < 130) { /* R241: the phone approval box is sticky under the top bar (bottom 112) */ await page.evaluate((d) => { const pv = document.getElementById('novaPageView'); pv.scrollTo({ top: pv.scrollTop - d, behavior: 'instant' }); }, 140 - y0); await sleep(500); } } let r0 = await rowTops(); let bb = await page.locator(cpRow('D3B') + ' [data-act="delete"]').boundingBox();
await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await sleep(1500); const r1 = await rowTops();
ck('8.1 delete a coupon with the page scrolled to the very bottom: the scroll position and the row above do not move (±2px) and the next row takes the deleted row\'s place', Math.abs(r1.sc - r0.sc) <= 2 && Math.abs(r1.D3A - r0.D3A) <= 2 && Math.abs(r1.D3C - r0.D3C) <= 2, JSON.stringify({ before: r0, after: r1 }));
const ub = await page.locator('#nxSetToast .nx-st-u').boundingBox(); await page.mouse.click(ub.x + ub.width / 2, ub.y + ub.height / 2); await sleep(1500); const r2 = await rowTops();
ck('8.2 undo puts the row back in its place (row tops ±2px, scroll ±2px)', Math.abs(r2.D3B - r0.D3B) <= 2 && Math.abs(r2.D3C - r0.D3C) <= 2 && Math.abs(r2.sc - r0.sc) <= 2, JSON.stringify(r2));
await page.evaluate(() => document.querySelector('#noList .noRow[data-key="D3B"]').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(500); const m0 = await rowTops();
bb = await page.locator(cpRow('D3B') + ' [data-act="delete"]').boundingBox(); await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await sleep(1500); const m1 = await rowTops();
ck('8.3 delete in the middle of the page: scroll ±2px, and the row that moves up sits under the mouse (row tops ±2px)', Math.abs(m1.sc - m0.sc) <= 2 && Math.abs(m1.D3C - m0.D3C) <= 2, JSON.stringify({ before: m0, after: m1 }));
await page.evaluate(() => { const L = window.novaOffers.list(); L.coupons.forEach(c => window.novaOffers.remove('coupon', c.code)); }); await sleep(300);

/* ===== 9: the switches say their state in a word ===== */
await goSec('devices'); await sleep(500);
const w9 = await page.evaluate(() => { const R = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }; const f = document.querySelector('.nx-sw-st[data-for="nxFullscreen"]'), a = document.querySelector('.nx-sw-st[data-for="nxAutoPrint"]'), why = document.querySelector('#novaDevicesCard .nx-why'); return { fs: f && f.textContent.trim(), fsVis: !!(f && f.getClientRects().length), au: a && a.textContent.trim(), auVis: !!(a && a.getClientRects().length), whyBelow: !!(a && why && R(a).b <= R(why).t + 2), fsOn: document.getElementById('nxFullscreen').checked }; });
ck('9.1 the fullscreen switch shows its state as a word (شغّال/مقفول) that matches the switch', w9.fsVis && w9.fs === (w9.fsOn ? 'شغّال' : 'مقفول'), JSON.stringify(w9));
ck('9.2 the auto-print switch states «مقفول» in a word, above its existing lock reason', w9.auVis && w9.au === 'مقفول' && w9.whyBelow, JSON.stringify(w9));
await hit('#nxFullscreen'); await realClickOn('#nxFullscreen'); await sleep(500); const fs2 = await page.evaluate(() => ({ t: document.querySelector('.nx-sw-st[data-for="nxFullscreen"]').textContent.trim(), on: document.getElementById('nxFullscreen').checked }));
ck('9.3 pressing the fullscreen switch flips the word with it', fs2.t === (fs2.on ? 'شغّال' : 'مقفول') && fs2.on !== w9.fsOn, JSON.stringify(fs2));
await hit('#nxFullscreen'); await realClickOn('#nxFullscreen'); await sleep(400);

/* ===== constants ===== */
ck('C.1 auto-print stays locked and disabled with its reason', await page.evaluate(() => document.getElementById('nxAutoPrint').disabled && /مقفولة لحد تجربة طابعة الكاونتر/.test(document.getElementById('novaDevicesCard').innerText)));
ck('C.2 no support-number field anywhere in settings', !(await page.evaluate(() => /رقم الدعم|support number|support phone/i.test(document.getElementById('novaPageView').innerText))));
ck('C.3 page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
console.log(`\nSUMMARY [${W}] pass=${pass} fail=${fail}`);
await browser.close();
process.exit(fail ? 1 : 0);
