/* R235 — Settings screen acceptance (rushed cashier, 7th round (member 1 of 4)): real mouse, one run per width (FB_W/FB_H), preview only.
   SHOTS=<dir> NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r235-settings.mjs */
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
const shot = async n => { try { await page.screenshot({ path: `${SHOTS}/r235-${n}-${W}.png` }); } catch (e) {} };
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
const clearX = async () => { await page.locator('#nxSetX').click(); await sleep(400); };


const mv = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));
const listTxt = () => page.evaluate(() => [...document.querySelectorAll('#noList .noRow')].map(r => r.innerText.replace(/\s+/g, ' ').trim()));
const rowHas = async (key, kind = 'coupon') => (await page.locator(`#noList .noRow[data-kind="${kind}"][data-key="${key}"]`).count()) > 0;
const toastTxt = () => T('#nxSetToast .nx-st-t');
const clickToastUndo = async () => { await page.locator('#nxSetToast .nx-st-u').click(); await sleep(500); };
const dmyType = async (id, d, m, y) => { await page.locator('#' + id).click(); await page.keyboard.type(d); await page.keyboard.type(m); await page.keyboard.type(y); await sleep(150); };
const stored = () => page.evaluate(() => JSON.stringify(window.novaOffers.list()));
/* clean start: no leftovers of earlier runs */
await page.evaluate(() => { const L = window.novaOffers.list(); L.coupons.forEach(c => window.novaOffers.remove && window.novaOffers.remove('coupon', c.code)); L.offers.forEach(o => window.novaOffers.remove && window.novaOffers.remove('offer', o.id)); });

const dirtyN = () => page.evaluate(() => document.querySelectorAll('#novaOffersCard .nx-dirty').length);
const hgt = sel => page.evaluate(s => { const e = document.querySelector(s); if (!e) return -1; const r = e.getBoundingClientRect(); return Math.round(r.height); }, sel);
const rowGeo = (key) => page.evaluate(k => { const r = document.querySelector('#noList .noRow[data-key="' + k + '"]'), pv = document.getElementById('novaPageView'); return r ? { top: Math.round((r.getBoundingClientRect().top - pv.getBoundingClientRect().top) * 10) / 10, st: Math.round(pv.scrollTop * 10) / 10 } : null; }, key);
const addCoupon = async (c, v) => { await page.locator('#ncCode').fill(c); await page.locator('#ncValue').fill(String(v)); await page.locator('#ncAdd').click(); await sleep(300); };
const railSnap = () => page.evaluate(() => { const o = {}, pv = document.getElementById('novaPageView'), off = pv.scrollTop - pv.getBoundingClientRect().top; document.querySelectorAll('#novaPageView .nova-set-rail :is(input,button,a)').forEach((e, i) => { if (e.closest('#nxSetRes') || e.closest('#nxSetAp')) return; /* R241: phone approval box is sticky */ const r = e.getBoundingClientRect(); if (r.width && r.height) o[(e.id || e.getAttribute('data-set-sec') || e.tagName + i)] = Math.round((r.top + (innerWidth <= 800 ? off : 0)) * 10) / 10; }); return o; });
const railMove = (a, b) => Math.max(0, ...Object.keys(a).filter(k => k in b).map(k => Math.abs(a[k] - b[k])));

/* ===== 1: search results never push the rail targets ===== */
await goSec('sale'); await sleep(300);
const pos0 = await railSnap(), card0 = await page.evaluate(() => { const c = document.querySelector('.nova-settings-grid .nova-setting-card:not(.nova-sec-hide)'); return Math.round(c.getBoundingClientRect().top); });
await page.locator('#novaSetSearch').click(); let worst = 0, typed = '';
for (const ch of 'خصم') { await page.keyboard.type(ch, { delay: 40 }); typed += ch; await sleep(380); worst = Math.max(worst, railMove(pos0, await railSnap())); }
const cardT = await page.evaluate(() => { const c = document.querySelector('.nova-settings-grid .nova-setting-card:not(.nova-sec-hide)'); return Math.round(c.getBoundingClientRect().top); });
ck('1.1 typing «خصم» char by char: every section target in the rail moves ≤2px, content ±2px', worst <= 2 && Math.abs(cardT - card0) <= 2, `rail max ${worst}px, content ${Math.abs(cardT - card0)}px`);
const nRes = await page.locator('#nxSetRes .nx-res-b').count();
ck('1.2 the results are an overlay (absolute on phone; R236: fixed in the content area beside the rail on desktop): the list is shown and not in the page flow', nRes >= 3 && await page.evaluate(() => /^(absolute|fixed)$/.test(getComputedStyle(document.getElementById('nxSetRes')).position)), `results ${nRes}`);
await page.keyboard.type(' discount', { delay: 20 }); await sleep(500); await page.keyboard.press('Control+a'); await page.keyboard.type('خصم'); await sleep(500);
await page.locator('#nxSetRes .nx-res-b').first().click(); await sleep(700);
const posP = await railSnap(); ck('1.3 after pressing a result the rail targets are ≤2px from before the search', railMove(pos0, posP) <= 2, `max ${railMove(pos0, posP)}px`);
await clearX(); await sleep(500); const posC = await railSnap();
ck('1.4 after clearing (×) the rail targets are ≤2px from before the search', railMove(pos0, posC) <= 2, `max ${railMove(pos0, posC)}px`);
ck('1.5 the × clear button is ≥44×44', await page.evaluate(() => { const i = document.getElementById('novaSetSearch'); i.value = 'خ'; i.dispatchEvent(new Event('input', { bubbles: true })); const b = document.getElementById('nxSetX'), r = b.getBoundingClientRect(); return r.width >= 44 && r.height >= 44; }));
await clearX();

/* ===== 6: clean search results ===== */
await qset('شاشة كاملة'); const r6 = await rows();
ck('6.1 «شاشة كاملة» gives ONE result named «شاشة كاملة تلقائي» (title alone, no description glued)', r6.length === 1 && r6[0].n === 'شاشة كاملة تلقائي', JSON.stringify(r6.map(x => x.n)));
await qset('تلقائي'); const r6b = await rows(); const keys = r6b.map(x => x.n + '|' + x.s);
ck('6.2 «تلقائي»: no duplicate result for the same setting and none mixes the title with its explanation', new Set(keys).size === keys.length && !r6b.some(x => /شاشة كاملة/.test(x.n) && /أول ضغطة/.test(x.n)), JSON.stringify(r6b.map(x => x.n)));
await qset('خصم'); const r6c = await rows(); const r6d = await (async () => { await qset('discount'); return rows(); })();
ck('6.3 خصم and discount give the same named results', JSON.stringify(r6c) === JSON.stringify(r6d) && r6c.length >= 3, `${r6c.length}/${r6d.length}`);
await clearX();
const ph = await page.evaluate(() => { const i = document.getElementById('novaSetSearch'), c = document.createElement('canvas').getContext('2d'), cs = getComputedStyle(i); c.font = cs.fontSize + ' ' + cs.fontFamily; const avail = i.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); return { t: i.placeholder, w: Math.round(c.measureText(i.placeholder).width), avail: Math.round(avail) }; });
ck('6.4 the placeholder is complete in the rail width (text ≤ room, not cut «…أو !glish»)', ph.w <= ph.avail && /English/.test(ph.t) && !/…/.test(ph.t), JSON.stringify(ph));

/* ===== 5: press targets (measured by hit-testing, not by look) ===== */
await goSec('devices'); await sleep(400);
const hit = async (sel, inside) => { await page.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center', behavior: 'instant' }); }, sel); await sleep(250); return page.evaluate(([s, ins]) => { const e = document.querySelector(s); if (!e) return { ok: false, why: 'missing' }; const r = e.getBoundingClientRect(); const c = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; const pts = [[c.x - 20, c.y - 20], [c.x + 20, c.y - 20], [c.x - 20, c.y + 20], [c.x + 20, c.y + 20], [c.x, c.y]]; const good = pts.every(p => { const h = document.elementFromPoint(p[0], p[1]); return h && (e === h || e.contains(h) || (h.closest && h.closest('label') && h.closest('label').contains(e)) || (ins && ins(h))); }); return { ok: good, w: Math.round(r.width), h: Math.round(r.height) }; }, [sel, null]); };
const sw = await hit('#nxFullscreen'); ck('5.1 the full-screen switch: ≥44×44 press box and every point 20px around its centre presses it', sw.ok && sw.w >= 44 && sw.h >= 44, JSON.stringify(sw));
await page.locator('#novaSetSearch').fill('خ'); await sleep(400); const xb = await hit('#nxSetX'); ck('5.2 the search × is ≥44×44 and presses on every point 20px around its centre', xb.ok && xb.w >= 44 && xb.h >= 44, JSON.stringify(xb)); await clearX();
await page.evaluate(() => { const l = document.querySelector('.nova-set-layout'), c = document.createElement('label'); c.id = 'tmpCb'; c.innerHTML = '<input type="checkbox" id="tmpCbI"> اختبار'; l.appendChild(c); });
const cbx = await hit('#tmpCbI'); await page.evaluate(() => document.getElementById('tmpCb').remove());
ck('5.3 a checkbox in Settings (injected, none exists today) has a ≥44×44 press box', cbx.ok && cbx.w >= 44 && cbx.h >= 44, JSON.stringify(cbx));
const allSmall = await page.evaluate(() => { const bad = []; document.querySelectorAll('#novaPageView :is(input:not([type=hidden]),select,textarea,button,a[href],summary,[role=switch]):not(.nx-i)').forEach(e => { if (e.closest('.nova-set-nav')) return; const r = e.getBoundingClientRect(); if (r.width && r.height && (r.height < 44 || r.width < 44)) bad.push((e.id || e.className || e.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }); return bad; });
ck('5.4 no visible control of the Devices section is under 44px in either direction', allSmall.length === 0, allSmall.join(', '));

/* ===== 2 + 4: coupon / offer edit keeps the place; cancel only while editing; «غير محفوظ» only after a change; toast beside the row ===== */
await goSec('sale'); await sleep(400);
if (await page.locator('#nxSetX').isVisible()) await clearX();
for (const [c, v] of [['R235A', 5], ['R235B', 7], ['R235C', 9]]) await addCoupon(c, v);
await page.evaluate(() => { document.querySelector('#noList').scrollIntoView({ block: 'center', behavior: 'instant' }); }); await sleep(400);
ck('2.1 «إلغاء التعديل» is not visible outside edit mode (both forms)', (await hgt('#noCancel')) === 0 && (await hgt('#ncCancel')) === 0, `${await hgt('#noCancel')}/${await hgt('#ncCancel')}`);
ck('2.2 the form titles say nothing about «غير محفوظ» before any change', (await dirtyN()) === 0);
const g0 = await rowGeo('R235C');
await page.locator('#noList .noRow[data-key="R235C"] [data-act="edit"]').click(); await sleep(600);
ck('2.3 pressing تعديل: the form is filled, «إلغاء التعديل» appears, and «غير محفوظ» is still absent', (await val('ncCode')) === 'R235C' && (await hgt('#ncCancel')) >= 44 && (await dirtyN()) === 0, `cancel ${await hgt('#ncCancel')}px dirty ${await dirtyN()}`);
await page.locator('#ncValue').fill('11'); await sleep(250); ck('2.4 after a real change «غير محفوظ» shows', (await dirtyN()) === 1, String(await dirtyN()));
await page.locator('#ncCancel').click(); await sleep(700); const g1 = await rowGeo('R235C');
ck('2.5 Cancel returns to the SAME row: row top ±2px and scroll ±2px', g1 && Math.abs(g1.top - g0.top) <= 2 && Math.abs(g1.st - g0.st) <= 2, JSON.stringify([g0, g1]));
ck('2.6 after Cancel the form is clean (no «غير محفوظ», «إلغاء التعديل» hidden again)', (await dirtyN()) === 0 && (await hgt('#ncCancel')) === 0);
await page.locator('#noList .noRow[data-key="R235C"] [data-act="edit"]').click(); await sleep(500); await page.locator('#ncValue').fill('12'); await page.locator('#ncAdd').click(); await sleep(300);
const flash = await page.evaluate(() => !!document.querySelector('#noList .noRow.noFlash')); await sleep(500); const g2 = await rowGeo('R235C');
ck('2.7 Save returns to the same row (row ±2px, scroll ±2px) and flashes it', g2 && Math.abs(g2.top - g0.top) <= 2 && Math.abs(g2.st - g0.st) <= 2 && flash, JSON.stringify([g0, g2, flash]));
ck('2.8 the edit saved into the same row (no duplicate)', (await page.locator('#noList .noRow[data-kind="coupon"]').count()) === 3 && /12/.test((await listTxt()).find(t => /R235C/.test(t)) || ''), JSON.stringify(await listTxt()));
/* an offer too */
await page.locator('#noItems').fill('1234567890123'); await page.locator('#noBuy').fill('2'); await page.locator('#noGet').fill('1'); await page.locator('#noAdd').click(); await sleep(400);
const offKey = await page.evaluate(() => { const r = document.querySelector('#noList .noRow[data-kind="offer"]'); return r ? r.getAttribute('data-key') : ''; });
await page.evaluate(() => { document.querySelector('#noList').scrollIntoView({ block: 'center', behavior: 'instant' }); }); await sleep(300);
const o0 = await rowGeo(offKey); await page.locator(`#noList .noRow[data-key="${offKey}"] [data-act="edit"]`).click(); await sleep(600);
ck('2.9 offer: edit fills the form, cancel visible, «غير محفوظ» absent', (await val('noItems')) === '1234567890123' && (await hgt('#noCancel')) >= 44 && (await dirtyN()) === 0);
await page.locator('#noCancel').click(); await sleep(700); const o1 = await rowGeo(offKey);
ck('2.10 offer: Cancel returns to the same row (±2px row, ±2px scroll)', o1 && Math.abs(o1.top - o0.top) <= 2 && Math.abs(o1.st - o0.st) <= 2, JSON.stringify([o0, o1]));

/* toast beside its row */
await page.evaluate(() => { document.querySelector('#noList').scrollIntoView({ block: 'center', behavior: 'instant' }); }); await sleep(300);
const delB = await page.evaluate(() => { const b = document.querySelector('#noList .noRow[data-key="R235B"] [data-act="delete"]'), r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
await page.locator('#noList .noRow[data-key="R235B"] [data-act="delete"]').click(); await sleep(500);
const tb = await page.evaluate(() => { const t = document.getElementById('nxSetToast'), u = t && t.querySelector('.nx-st-u'); if (!t || !u) return null; const r = t.getBoundingClientRect(), ur = u.getBoundingClientRect(); const cover = [...document.querySelectorAll('#noList button, #novaOffersCard input, #novaOffersCard select, #novaOffersCard button')].filter(b => { if (b.closest('#nxSetToast')) return false; const x = b.getBoundingClientRect(); return x.width && !(x.right <= r.left || x.left >= r.right || x.bottom <= r.top || x.top >= r.bottom); }).length; const inView = r.top >= 0 && r.bottom <= innerHeight; return { side: t.classList.contains('nx-st-side') || t.classList.contains('nx-st-slot'), ux: ur.left + ur.width / 2, uy: ur.top + ur.height / 2, uw: Math.round(ur.width), uh: Math.round(ur.height), cover, inView, txt: t.innerText.replace(/\s+/g, ' ') }; });
const dist = tb ? Math.round(Math.hypot(tb.ux - delB.x, tb.uy - delB.y)) : -1;
ck('4.1 the delete toast names the coupon and «تراجع» is ≥44×44', tb && /R235B/.test(tb.txt) && tb.uw >= 44 && tb.uh >= 44, JSON.stringify(tb));
ck('4.2 the toast is close to the pressed button (≤320px centre to centre; it was ~700–900px) and covers no control', tb && tb.cover === 0 && tb.inView && (PH || (tb.side && dist <= 320)), `distance ${dist}px side=${tb && tb.side} cover=${tb && tb.cover}`);
info('4.2b', `distance delete-button → Undo: ${dist}px`);
await page.locator('#nxSetToast .nx-st-u').click(); await sleep(500);
ck('4.3 undo brings the coupon back and says so', await rowHas('R235B') && /R235B/.test(await toastTxt()), await toastTxt());
await page.waitForTimeout(4500); ck('4.4 the toast does not vanish in seconds: still shown 4.5s later', await vis('#nxSetToast'));

/* ===== 3: forms use the card width; buttons near names and fields ===== */
await goSec('sale'); await sleep(300);
const geo = await page.evaluate(() => {
  const card = document.getElementById('novaOffersCard'), cr = card.getBoundingClientRect();
  const ext = ids => { let l = 1e9, r = -1e9; ids.forEach(i => { const e = document.getElementById(i); if (!e) return; const x = e.getBoundingClientRect(); if (x.width) { l = Math.min(l, x.left); r = Math.max(r, x.right); } }); return { l, r }; };
  const fo = ext(['noType', 'noItems', 'noCats', 'noBuy', 'noGet', 'noPct', 'noFromY', 'noToY']), fc = ext(['ncCode', 'ncKind', 'ncValue', 'ncMin', 'ncToY', 'ncMax']);
  const near = (btn, ids) => { const bb = document.getElementById(btn).getBoundingClientRect(); let n = 1e9; ids.forEach(i => { const x = document.getElementById(i).getBoundingClientRect(); const dx = Math.max(0, x.left - bb.right, bb.left - x.right), dy = Math.max(0, x.top - bb.bottom, bb.top - x.bottom); n = Math.min(n, Math.round(Math.hypot(dx, dy))); }); return n; };
  const row = document.querySelector('#noList .noRow'), sp = row.querySelector('span'), rg = document.createRange(); rg.selectNodeContents(sp); const t = rg.getBoundingClientRect(), a = row.querySelector('[data-act=edit]').getBoundingClientRect();
  return { cardW: Math.round(cr.width), voidO: Math.round(Math.max(fo.l - cr.left, cr.right - fo.r)), voidC: Math.round(Math.max(fc.l - cr.left, cr.right - fc.r)), nearO: near('noAdd', ['noType', 'noItems', 'noCats', 'noBuy', 'noGet', 'noPct', 'noFrom', 'noFromM', 'noFromY', 'noTo', 'noToM', 'noToY']), nearC: near('ncAdd', ['ncCode', 'ncKind', 'ncValue', 'ncMin', 'ncTo', 'ncToM', 'ncToY', 'ncMax']), nameToEdit: Math.round(Math.max(0, t.left - a.right, a.left - t.right)), formH: Math.round(document.getElementById('noAdd').getBoundingClientRect().bottom - document.getElementById('noType').getBoundingClientRect().top) };
});
info('3.0', JSON.stringify(geo));
if (!PH) {
  ck('3.1 offer + coupon forms fill the card: empty strip at either side ≤40px (it was 419–719px on one side)', geo.voidO <= 40 && geo.voidC <= 40, `offer ${geo.voidO}px coupon ${geo.voidC}px`);
  ck('3.2 the row buttons sit next to the name (≤40px; it was 686–878px)', geo.nameToEdit <= 40, `${geo.nameToEdit}px`);
  ck('3.3 «إضافة العرض» / «إضافة الكوبون» sit beside the fields (nearest field ≤110px)', geo.nearO <= 110 && geo.nearC <= 110, `offer ${geo.nearO}px coupon ${geo.nearC}px`);
  ck('3.4 the offer form is ≤360px tall (it was 958px)', geo.formH <= 360, `${geo.formH}px`);
} else {
  ck('3.1 phone: the forms use the whole width (single column, inputs ≥ card width − 60)', await page.evaluate(() => { const c = document.getElementById('novaOffersCard').getBoundingClientRect(), i = document.getElementById('noItems').getBoundingClientRect(); return i.width >= c.width - 60; }));
  ck('3.2 phone: the row buttons stay inside the screen (no horizontal scroll)', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
}
await goSec('general'); await sleep(400);
const ph2 = await page.evaluate(() => { const c = document.getElementById('novaPharmacyProfileCard'), cr = c.getBoundingClientRect(); const ids = ['novaProfName', 'novaProfOwner', 'novaProfBranch', 'novaProfPhone', 'novaProfTaxId', 'novaProfAddress', 'novaProfFooter']; let l = 1e9, r = -1e9; ids.forEach(i => { const x = document.getElementById(i).getBoundingClientRect(); l = Math.min(l, x.left); r = Math.max(r, x.right); }); const bb = document.getElementById('novaProfSave').getBoundingClientRect(); let n = 1e9; ids.forEach(i => { const x = document.getElementById(i).getBoundingClientRect(); const dx = Math.max(0, x.left - bb.right, bb.left - x.right), dy = Math.max(0, x.top - bb.bottom, bb.top - x.bottom); n = Math.min(n, Math.round(Math.hypot(dx, dy))); }); return { void: Math.round(Math.max(l - cr.left, cr.right - r)), near: n, formH: Math.round(bb.bottom - document.getElementById('novaProfName').getBoundingClientRect().top) }; });
info('3.0b', JSON.stringify(ph2));
if (!PH) { ck('3.5 pharmacy form fills the card (empty strip ≤40px; it was 419px) and Save is beside its fields (≤40px)', ph2.void <= 40 && ph2.near <= 40, JSON.stringify(ph2)); }
else { ck('3.3 phone pharmacy form: Save is right under the fields (≤40px)', ph2.near <= 40, JSON.stringify(ph2)); }

/* ===== constants ===== */
await goSec('devices');
ck('C.1 auto-print stays locked and disabled with its reason', await page.evaluate(() => document.getElementById('nxAutoPrint').disabled && /مقفولة لحد تجربة طابعة الكاونتر/.test(document.getElementById('novaDevicesCard').innerText)));
ck('C.2 no support-number field anywhere in settings', !(await page.evaluate(() => /رقم الدعم|support number|support phone/i.test(document.getElementById('novaPageView').innerText))));
ck('C.3 page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
console.log(`\nSUMMARY [${W}] pass=${pass} fail=${fail}`);
await browser.close();
process.exit(fail ? 1 : 0);
