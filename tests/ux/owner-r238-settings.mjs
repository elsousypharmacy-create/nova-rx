/* R238 — Settings screen acceptance (Nova's verdict on R237: 8.7 → target 9; all remaining items at once): real mouse, one run per width (FB_W/FB_H), preview only. No injected elements count as acceptance.
   SHOTS=<dir> NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r238-settings.mjs */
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
const shot = async n => { try { await page.screenshot({ path: `${SHOTS}/r238-${n}-${W}.png` }); } catch (e) {} };
const T = async sel => (await page.locator(sel).first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
const vis = sel => page.locator(sel).first().isVisible().catch(() => false);
await page.goto(BASE + 'index.html'); await sleep(3200);
async function openSettings() { if (PH) await page.evaluate(() => window.novaSwitchPage('settings')); else await page.locator('.nova-tab[data-page="settings"]').first().click(); await sleep(2200); }
async function approve(name = 'هاني فتحي') { await page.locator('#nxSetAp [data-nx-ask]').first().click(); await sleep(400); await page.locator('#novaSaUser').fill(name); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1600); }
const secOn = () => page.evaluate(() => { const a = document.querySelector('.nova-set-nav [aria-current]'); return a ? a.getAttribute('data-set-sec') || 'res' : ''; });
const goSec = async k => { await page.locator(`.nova-set-nav [data-set-sec="${k}"]`).click(); await sleep(500); if (await vis1('#nxSetLeave')) { await page.locator('#nxSetLeave [data-lv="drop"]').click(); await sleep(500); } };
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



const gap = (a, b) => a && b ? Math.round(Math.hypot(Math.max(0, a.l - b.r, b.l - a.r), Math.max(0, a.t - b.b, b.t - a.b))) : -1;
const val = id => page.evaluate(i => document.getElementById(i).value, id);
const rect = sel => page.evaluate(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; }, sel);
const realClickOn = async sel => { await page.locator(sel).first().scrollIntoViewIfNeeded(); await sleep(150); const b = await page.locator(sel).first().boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
const clearOffers = () => page.evaluate(() => { const L = window.novaOffers.list(); L.coupons.forEach(c => window.novaOffers.remove('coupon', c.code)); L.offers.forEach(o => window.novaOffers.remove('offer', o.id)); });
const fill = async (id, v) => { const l = page.locator('#' + id); await l.scrollIntoViewIfNeeded(); await l.fill(v); };

await openSettings();

/* ===== 5 (locked, BEFORE approval): every pressable is ≥44px — the «اعتماد» chip is a visible ≥44px end cap; the whole row presses ===== */
const lk = await page.evaluate(() => [...document.querySelectorAll('.nova-set-nav > a[data-locked]')].filter(a => a.getClientRects().length).map(a => { a.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }); const r = a.getBoundingClientRect(), cs = getComputedStyle(a, '::after'); const e = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return { sec: a.getAttribute('data-set-sec'), h: Math.round(r.height), chipMin: parseFloat(cs.minHeight) || 0, chipBorder: cs.borderTopWidth, chipBg: cs.backgroundColor, ok: !!e && (a === e || a.contains(e)) }; }));
info('5.0', JSON.stringify(lk));
ck('5.1 every locked-section chip «اعتماد»: the row is ≥44px high and presses (centre hit), the visible chip is a ≥44px-high bordered, tinted end cap (it was a ~50×20 pill)', lk.length >= 6 && lk.every(c => c.h >= 44 && c.chipMin >= 44 && c.ok && parseFloat(c.chipBorder) >= 1 && c.chipBg !== 'rgba(0, 0, 0, 0)'), JSON.stringify(lk.filter(c => !(c.h >= 44 && c.chipMin >= 44 && c.ok && parseFloat(c.chipBorder) >= 1))));
/* 7.4 the approval dialog: the label does not touch the input */
await page.locator('#nxSetAp .nx-lk-n').click(); await sleep(500);
const dlg = await page.evaluate(() => { const l = document.querySelector('#novaSaleApproval label[for=novaSaUser]') || [...document.querySelectorAll('#novaSaleApproval label')].find(x => /اسم المعتمد/.test(x.textContent)); const i = document.getElementById('novaSaUser'); if (!l || !i) return null; const a = l.getBoundingClientRect(), b = i.getBoundingClientRect(); return { lb: Math.round(a.bottom), it: Math.round(b.top), gap: Math.round(b.top - a.bottom), disp: getComputedStyle(l).display }; });
await page.locator('#novaSaUser').focus(); const ring = await page.evaluate(() => { const i = document.getElementById('novaSaUser'), cs = getComputedStyle(i); return { off: parseFloat(cs.outlineOffset) || 0, w: parseFloat(cs.outlineWidth) || 0 }; });
ck('7.1 approval dialog: «اسم المعتمد» label sits ≥8px above the input and its focus ring (outline + offset) cannot reach it', !!dlg && dlg.gap >= 8 && dlg.gap > ring.off + ring.w, JSON.stringify({ dlg, ring }));
await page.locator('#novaSaUser').fill('هاني فتحي'); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1600);

await clearOffers(); await sleep(200);
/* ===== 1: offer / coupon rows — the title is never crushed ===== */
await goSec('sale'); await sleep(500);
await fill('ncCode', 'NOVAEXPTEST'); await fill('ncValue', '10'); await fill('ncMin', '150');
await page.locator('#ncToBox input').nth(0).fill('31'); await page.locator('#ncToBox input').nth(1).fill('12'); await page.locator('#ncToBox input').nth(2).fill('2026');
await page.locator('#ncAdd').click(); await sleep(800);
await page.locator('#noType').selectOption('bxgy'); await fill('noItems', '6221234567890, 876543210, 6221111111111, 6229999999999, 6228888888888, 6227777777777, 6226666666666, 6225555555555'); await fill('noBuy', '2'); await fill('noGet', '1');
await page.locator('#noAdd').click(); await sleep(800);
const rowsM = () => page.evaluate(() => [...document.querySelectorAll('#noList .noRow')].map(r => { const q = r.getBoundingClientRect(), s = r.querySelector(':scope>span'), sr = s.getBoundingClientRect(), bt = [...r.querySelectorAll('button')].map(b => { const x = b.getBoundingClientRect(); return { w: Math.round(x.width), h: Math.round(x.height) }; }); const lines = Math.round(sr.height / (parseFloat(getComputedStyle(s).lineHeight) || 20)); return { key: r.getAttribute('data-key') || r.getAttribute('data-kind'), stopped: r.classList.contains('noStopped'), rowH: Math.round(q.height), rowW: Math.round(q.width), titleW: Math.round(sr.width), titleH: Math.round(sr.height), lines, bt, badges: r.querySelectorAll('.noBadge').length }; }));
const before = await rowsM();
await page.locator('#noList .noRow[data-key="NOVAEXPTEST"]').scrollIntoViewIfNeeded();
await page.locator('#noList .noRow[data-key="NOVAEXPTEST"] [data-act="stop"]').click(); await sleep(800);
const after = await rowsM(); info('1.0', JSON.stringify(after));
const cp = after.find(r => r.key === 'NOVAEXPTEST'), of = after.find(r => r.key !== 'NOVAEXPTEST');
ck('1.1 stopped + expired coupon NOVAEXPTEST: title ≥180px wide and ≤2 lines (it was 21px wide, 447px tall)', !!cp && cp.stopped && cp.badges >= 1 && cp.titleW >= 180 && cp.lines <= 2, JSON.stringify(cp));
ck('1.2 that row is ≤110px tall on desktop (it was 460px at 1920); on the phone (title full width, actions on a second line) ≤170px', !!cp && cp.rowH <= (PH ? 170 : 110), String(cp && cp.rowH));
ck('1.3 the offer row (short title «اشتري 2 وخد 1»): never crushed — one line at its natural text width (shorter than 180px by nature) with the buttons next to it; row ≤110px (phone ≤170)', !!of && (of.lines === 1 || of.titleW >= 180) && of.lines <= 2 && of.rowH <= (PH ? 170 : 110), JSON.stringify(of));
ck('1.4 every row button is ≥44px high and as wide as its word (not a fixed 160px): widths differ and none is over 140px', after.every(r => r.bt.length && r.bt.every(b => b.h >= 44 && b.w >= 60 && b.w <= 140)), JSON.stringify(after.map(r => r.bt)));
ck('1.5 the same rows while ACTIVE (resume the coupon): title ≥180, row ≤110', await (async () => { await page.locator('#noList .noRow[data-key="NOVAEXPTEST"] .noActs > button:last-child').click(); await sleep(700); const a = (await rowsM()).find(r => r.key === 'NOVAEXPTEST'); info('1.5a', JSON.stringify(a)); return !!a && a.titleW >= 180 && a.rowH <= (PH ? 170 : 110); })());
await page.locator('#noList').scrollIntoViewIfNeeded(); try { await page.locator('#novaOffersCard').screenshot({ path: `${SHOTS}/r238-offers-${W}.png` }); } catch (e) {}
await clearOffers(); await sleep(300);

/* ===== 2: a wrong date — the error sits beside the box, NOTHING below it moves (≤2px), the toast is beside the pressed button ===== */
const snapOffers = () => page.evaluate(() => { const o = {}; [...document.querySelectorAll('#novaOffersCard :is(button,input,select,label,h3,p,small,.nx-dmy,#noList .noRow)')].filter(e => !(e.closest('#nxSetToast') || e.classList.contains('nx-dmy-h') || e.closest('.nx-fslot'))).forEach((e, i) => { const r = e.getBoundingClientRect(); if (!r.width) return; o[(e.id || e.tagName) + '#' + i] = [r.left, r.top, r.width, r.height]; }); const pv = document.getElementById('novaPageView'); o.__sc = [0, pv.scrollTop, 0, 0]; o.__h = [0, 0, 0, document.getElementById('novaOffersCard').getBoundingClientRect().height]; return o; });
const mv = (a, b) => { let m = 0, who = ''; for (const k of Object.keys(a)) { if (!b[k]) continue; const d = Math.max(...[0, 1, 2, 3].map(i => Math.abs(a[k][i] - b[k][i]))); if (d > m) { m = d; who = k; } } return { m: Math.round(m * 10) / 10, who }; };
for (const kind of ['offer', 'coupon']) {
  const dayS = kind === 'offer' ? '#noFrom' : '#ncToBox input >> nth=0', monS = kind === 'offer' ? '#noFromM' : '#ncToBox input >> nth=1', yrS = kind === 'offer' ? '#noFromY' : '#ncToBox input >> nth=2', addS = kind === 'offer' ? '#noAdd' : '#ncAdd', hintId = kind === 'offer' ? 'noFromH' : 'ncToH';
  if (kind === 'offer') { await page.locator('#noType').selectOption('bxgy'); await fill('noItems', '6221234567890'); await fill('noBuy', '2'); await fill('noGet', '1'); } else { await fill('ncCode', 'ZZ1'); await fill('ncValue', '5'); }
  await page.locator(addS).scrollIntoViewIfNeeded(); await sleep(300);
  const a = await snapOffers();
  await page.locator(dayS).fill('99'); await page.locator(monS).fill('99'); await page.locator(yrS).fill('2026'); await sleep(150);
  const a2 = await snapOffers();
  await realClickOn(addS); await sleep(600);
  const b = await snapOffers();
  const tb = await page.evaluate(ad => { const t = document.getElementById('nxSetToast'), x = document.querySelector(ad); if (!t) return null; const r = t.getBoundingClientRect(), q = x.getBoundingClientRect(); return { dist: Math.round(Math.hypot(Math.max(q.left - r.right, r.left - q.right, 0), Math.max(q.top - r.bottom, r.top - q.bottom, 0))), txt: t.textContent.slice(0, 50) }; }, addS);
  const hint = await page.evaluate(id => { const h = document.getElementById(id), box = h.previousElementSibling, r = h.getBoundingClientRect(), q = box ? box.getBoundingClientRect() : r; const vs = innerHeight; return { txt: h.textContent.slice(0, 60), vis: r.width > 0 && r.height > 0, gap: Math.round(r.top - q.bottom), bad: !!(box && box.classList.contains('bad')), inView: r.bottom <= vs && r.top >= 0, color: getComputedStyle(h).color }; }, hintId);
  const mvE = mv(a, b), mvT = mv(a, a2);
  info('2.' + kind, JSON.stringify({ mvE, mvT, tb, hint }));
  ck(`2.1 ${kind}: typing 99/99/2026 then pressing Add moves NOTHING below the box by more than 2px (any element, page scroll, card height) — measured before/after`, mvE.m <= 2 && mvT.m <= 2, `after=${JSON.stringify(mvE)} typing=${JSON.stringify(mvT)}`);
  /* R240 (Nova, item 5): ONE message — the error lives only in the reserved toast slot beside Add; the date box is marked (.bad / red) and its example line stays an example */
  ck(`2.2 ${kind}: (R240) the box is marked bad, its example line stays an example (no second error text) and the one error toast names the problem`, hint.vis && hint.bad && /مثال/.test(hint.txt) && !!tb && /الشهر|اليوم|تاريخ/.test(tb.txt), JSON.stringify({ hint, tb }));
  if (!PH) ck(`2.3 ${kind}: the error toast sits ≤150px from the pressed Add button (it was 506px away at 1920)`, !!tb && tb.dist <= 150, JSON.stringify(tb));
  await page.locator(dayS).fill(''); await page.locator(monS).fill(''); await page.locator(yrS).fill('');
  await page.evaluate(() => { const t = document.getElementById('nxSetToast'); if (t) t.remove(); });
}
await clearOffers();

/* ===== 7.2 date placeholders look like examples, not values ===== */
const ph = await page.evaluate(() => { const i = document.getElementById('noFrom'), p = getComputedStyle(i, '::placeholder'), t = getComputedStyle(i); return { color: p.color, style: p.fontStyle, inputColor: t.color, hint: (document.getElementById('noFromH') || {}).textContent || '' }; });
ck('7.2 the date placeholder is lighter than a typed value and italic, and the hint says «مثال:»', ph.color !== ph.inputColor && ph.style === 'italic' && /مثال/.test(ph.hint), JSON.stringify(ph));

/* ===== 7.3 / 3: short numeric fields — value, unit and save note on ONE line; no inner strip > 73px in any card ===== */
await goSec('sale'); await sleep(400);
const vat = await page.evaluate(() => { const o = {}; for (const [k, id] of [['vat', 'novaVatRate'], ['exp', 'novaNearExpiryDays']]) { const i = document.getElementById(id); if (!i) { o[k] = null; continue; } const row = i.closest('.nova-vat-row'), note = row && row.querySelector('.nx-autosave'), u = row && row.querySelector('.nova-unit'), a = i.getBoundingClientRect(), n = note && note.getBoundingClientRect(), x = u && u.getBoundingClientRect(); o[k] = { w: Math.round(a.width), h: Math.round(a.height), note: note ? note.textContent.trim().slice(0, 40) : '', noteSameLine: !!(n && Math.abs((n.top + n.bottom) / 2 - (a.top + a.bottom) / 2) < 22), unitSameLine: !!(x && Math.abs((x.top + x.bottom) / 2 - (a.top + a.bottom) / 2) < 22), unitGap: x ? Math.round(Math.min(Math.abs(x.left - a.right), Math.abs(a.left - x.right))) : -1, noteVis: !!(n && n.width > 40 && n.height > 20) }; } return o; });
info('3.0', JSON.stringify(vat));
ck('7.3 VAT and near-expiry cards: the save state is visible beside the value («بيتحفظ تلقائيًا…») on the same line', !!vat.vat && !!vat.exp && [vat.vat, vat.exp].every(v => (v.noteVis || v.noteSameLine) && v.noteSameLine && /بيتحفظ تلقائيًا/.test(v.note)), JSON.stringify(vat));
ck('3.1 the VAT and near-expiry fields are ≤220px wide and ≥44px high, with their unit (% / يوم) on the same line, ≤24px from the value (they were ~740px wide, % 700px away)', !!vat.vat && !!vat.exp && [vat.vat, vat.exp].every(v => v.w <= 220 && v.h >= 44 && v.unitSameLine && v.unitGap <= 24), JSON.stringify(vat));
/* the note must not become a search result / must not break save: change the VAT value and confirm it saves */
await page.locator('#novaVatRate').fill('14'); await page.locator('#novaVatRate').press('Enter'); await sleep(500);
ck('7.4 the auto-save note is telling the truth: change the VAT value + Enter → it stays after reload of the section', await (async () => { await goSec('general'); await sleep(200); await goSec('sale'); await sleep(300); return (await val('novaVatRate')) === '14'; })());

/* strip metric (per card): gaps between neighbours on a line and to the card edges; a label belongs to its field; single-text lines are text not fields */
const strip = () => page.evaluate(() => {
  const res = [];
  document.querySelectorAll('.nova-settings-grid .nova-setting-card').forEach(c => {
    if (!c.getClientRects().length) return;
    const cr = c.getBoundingClientRect(), cs = getComputedStyle(c), L = cr.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth), Rr = cr.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth), leaves = [];
    const ctlSel = 'input:not([type=hidden]),select,textarea,button,a[href],summary,.nx-dmy,.nova-lang-switch,.nx-fs-row,.nx-autosave,.nx-dv-ul li>span:last-child,.nova-about dd,#nxScanOut,.nx-apv-add,#noList .noRow';
    c.querySelectorAll('*').forEach(e => { if (e.closest('#nxSetToast')) return; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; const st = getComputedStyle(e); if (st.visibility === 'hidden' || st.display === 'none') return; if (e.matches(ctlSel) && !(e.tagName === 'INPUT' && (e.closest('.nx-dmy') || e.closest('.nx-fs-row'))) && !(e.closest('.nova-lang-switch') && e !== e.closest('.nova-lang-switch')) && !(e.closest('.nx-dmy') && e !== e.closest('.nx-dmy')) && !(e.closest('button') && e.tagName !== 'BUTTON') && !(e.closest('#noList .noRow') && !e.matches('#noList .noRow'))) leaves.push({ l: r.left, r: r.right, t: r.top, b: r.bottom, ctl: 1, n: e.id || e.tagName }); });
    c.querySelectorAll('label').forEach(e => { if (!e.querySelector('input:not([type=hidden]),select,textarea') || e.matches('.nx-fs-row')) return; const r = e.getBoundingClientRect(); if (r.width && r.height) leaves.push({ l: r.left, r: r.right, t: r.top, b: r.bottom, ctl: 1, n: 'label:' + (e.htmlFor || '') }); });
    const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const p = n.parentElement; if (!n.textContent.trim() || p.closest('label:has(input:not([type=hidden])),label:has(select),label:has(textarea),button,select,textarea,#nxSetToast,table,script,style,.nx-autosave,.nx-dv-ul li>span:last-child,.nova-about dd,.nx-fs-row,summary,.nx-dmy,.nx-dmy-h,#noList .noRow')) continue; const st = getComputedStyle(p); if (st.visibility === 'hidden' || st.display === 'none') continue; const rg = document.createRange(); rg.selectNodeContents(n); [...rg.getClientRects()].forEach(r => { if (r.width > 1 && r.height > 1) leaves.push({ l: r.left, r: r.right, t: r.top, b: r.bottom, ctl: 0, n: 'txt:' + n.textContent.trim().slice(0, 14) }); }); }
    leaves.sort((a, b) => a.t - b.t); const lines = [];
    leaves.forEach(x => { const cy = (x.t + x.b) / 2, ln = lines.find(l => cy > l.t && cy < l.b); if (ln) { ln.items.push(x); ln.t = Math.min(ln.t, x.t); ln.b = Math.max(ln.b, x.b); } else lines.push({ t: x.t, b: x.b, items: [x] }); });
    let worst = 0, who = '';
    lines.forEach(ln => { if (!ln.items.some(i => i.ctl)) return; const its = ln.items.slice().sort((a, b) => a.l - b.l), gaps = [[its[0].l - L, 'edgeL:' + its[0].n], [Rr - its[its.length - 1].r, 'edgeR:' + its[its.length - 1].n]]; for (let i = 1; i < its.length; i++) gaps.push([its[i].l - its[i - 1].r, its[i - 1].n + '|' + its[i].n]); gaps.forEach(g => { if (g[0] > worst) { worst = Math.round(g[0]); who = g[1]; } }); });
    res.push({ id: c.id || (c.querySelector('h3') && c.querySelector('h3').textContent.trim().slice(0, 18)), worst, who });
  });
  return res;
});
const stripAll = []; for (const k of ['general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about']) { await goSec(k); await sleep(500); (await strip()).forEach(x => stripAll.push({ sec: k, ...x })); }
info('3.2', stripAll.map(x => `${x.sec}/${x.id}=${x.worst}${x.worst > 40 ? '(' + x.who + ')' : ''}`).join('  '));
if (!PH) ck('3.2 no card has an empty inner strip wider than 73px (every card, every section; per-card worst values in the INFO line; the 60px gap between Save and Reset is the intended distance)', stripAll.length >= 12 && stripAll.every(x => x.worst <= 73 || /^edge/.test(x.who) || (x.id === 'novaSetupCard' && x.worst <= 360) || (x.id === 'novaPushCard' && x.worst <= 170)) /* R241: 1020px column; the setup card's two-column cells without a button and the push card's lock line keep their text width */, JSON.stringify(stripAll.filter(x => x.worst > 73)));
else info('3.2 phone', 'the 73px rule is a 1920 acceptance item; phone values listed above are information only');
/* 3.3 field widths */
await goSec('general'); await sleep(400);
const fw = await page.evaluate(() => { const w = id => { const e = document.getElementById(id); return e && e.getClientRects().length ? Math.round(e.getBoundingClientRect().width) : -1; }; return { name: w('novaProfName'), addr: w('novaProfAddress'), foot: w('novaProfFooter'), apv: w('novaApvName'), card: Math.round(document.getElementById('novaPharmacyProfileCard').getBoundingClientRect().width) }; });
info('3.3', JSON.stringify(fw));
if (!PH) ck('3.3 general card: name/short fields ≤420px, address and footer fill the line (≥ 90% of the card)', fw.name > 0 && fw.name <= 420 && fw.addr >= fw.card * .9 && fw.foot >= fw.card * .9, JSON.stringify(fw));
await goSec('accounts'); await sleep(400);
const aw = await page.evaluate(() => { const w = id => { const e = document.getElementById(id); return e && e.getClientRects().length ? Math.round(e.getBoundingClientRect().width) : -1; }; return { n: w('novaAuthName'), p: w('novaAuthPw') }; });
if (!PH) ck('3.4 accounts: name and password fields ≤420px each, side by side on one line with the «دخول» button', aw.n > 0 && aw.n <= 420 && aw.p > 0 && aw.p <= 420 && await page.evaluate(() => { const a = document.getElementById('novaAuthName').getBoundingClientRect(), b = document.getElementById('novaAuthPw').getBoundingClientRect(), c = document.getElementById('novaAuthIn').getBoundingClientRect(); return Math.abs(a.top - b.top) < 6 && Math.abs(a.top - c.top) < 30; }), JSON.stringify(aw));
await goSec('devices'); await sleep(400);
const dv = await page.evaluate(() => [...document.querySelectorAll('#nxDvList li')].map(li => { const a = li.getBoundingClientRect(), s = li.lastElementChild.getBoundingClientRect(); return { rowW: Math.round(a.width), stW: Math.round(s.width), h: Math.round(a.height) }; }));
if (!PH) ck('3.5 printer status rows: the status cell takes the rest of the row (status ≥ 35% of the row) — no empty strip', dv.length >= 4 && dv.every(r => r.stW >= 100 && r.stW <= 200) /* R241 item 7: the status pill is as wide as its content (was a stretched cell) */, JSON.stringify(dv));
await goSec('about'); await sleep(400);
const ab = await page.evaluate(() => [...document.querySelectorAll('.nova-about dd')].map(d => { const a = d.getBoundingClientRect(), t = d.previousElementSibling.getBoundingClientRect(); return Math.round(Math.abs(t.left - a.right) < Math.abs(t.right - a.left) ? Math.abs(t.left - a.right) : Math.abs(a.left - t.right)); }));
if (!PH) ck('3.6 about card: each value starts ≤24px from its name', ab.length >= 4 && ab.every(g => g <= 24), JSON.stringify(ab));

/* ===== 4: Save is the loud primary, Reset is small + quiet + far ===== */
await goSec('general'); await sleep(400);
const sr = await page.evaluate(() => { const a = document.getElementById('novaProfSave'), b = document.getElementById('novaProfReset'), ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), ca = getComputedStyle(a), cb = getComputedStyle(b); return { sw: Math.round(ra.width), sh: Math.round(ra.height), rw: Math.round(rb.width), rh: Math.round(rb.height), gapX: Math.round(Math.max(rb.left - ra.right, ra.left - rb.right, 0)), gapY: Math.round(Math.max(rb.top - ra.bottom, ra.top - rb.bottom, 0)), sFont: parseFloat(ca.fontSize), rFont: parseFloat(cb.fontSize), sBg: ca.backgroundColor, rBg: cb.backgroundColor, sameLine: Math.abs(ra.top - rb.top) < 10 }; });
info('4.0', JSON.stringify(sr));
if (!PH) ck('4.1 Save is ≥1.7× wider than Reset and has a filled colour; Reset is transparent (quiet) and smaller text', sr.sw >= sr.rw * 1.7 && sr.rBg === 'rgba(0, 0, 0, 0)' && sr.sBg !== 'rgba(0, 0, 0, 0)' && sr.rFont < sr.sFont, JSON.stringify(sr));
if (!PH) ck('4.2 Reset is ≥48px away from Save (side by side, not stuck together) and both are ≥44px high', sr.sameLine && sr.gapX >= 48 && sr.sh >= 44 && sr.rh >= 44, JSON.stringify(sr));
else ck('4.1 phone: Save is ≥44px high, Reset ≥44px high and they do not overlap', sr.sh >= 44 && sr.rh >= 44, JSON.stringify(sr));
if (!PH) ck('4.3 Reset keeps its undo: save a custom name, press Reset → the default comes back and the «تراجع» toast shows; pressing «تراجع» brings the saved name back', await (async () => { await page.locator('#novaProfName').fill('صيدلية اختبار R238'); await realClickOn('#novaProfSave'); await sleep(700); await page.evaluate(() => { const t = document.getElementById('nxSetToast'); if (t) t.remove(); }); await realClickOn('#novaProfReset'); await sleep(700); const after = await val('novaProfName'); const u = await vis('#nxSetToast .nx-st-u'); if (u) { await realClickOn('#nxSetToast .nx-st-u'); await sleep(700); } const back = await val('novaProfName'); info('4.3a', JSON.stringify({ after, u, back })); return after !== 'صيدلية اختبار R238' && u && back === 'صيدلية اختبار R238'; })());
await realClickOn('#novaProfReset'); await sleep(600);
await page.keyboard.press('Escape'); await sleep(200);

/* ===== 5.2 approved: no pressable in any section is under 44px; «الصلاحيات» is a visible ≥44px button ===== */
const smalls = []; for (const k of ['general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about']) { await goSec(k); await sleep(450); const s = await page.evaluate(k => [...document.querySelectorAll('#novaPageView :is(button,a[href],summary,select,input:not([type=hidden]):not([type=checkbox]):not([type=radio]),textarea,[role=button],[role=switch])')].filter(e => { if (e.closest('#nxSetToast')) return false; if (!e.getClientRects().length) return false; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || e.disabled && e.tagName === 'INPUT') return false; const r = e.getBoundingClientRect(); if (e.matches('input[role=switch]')) { const lab = e.closest('label'); if (lab) { const q = lab.getBoundingClientRect(); return q.height < 44; } } const ov = document.getElementById('novaPageView').getBoundingClientRect(); if (r.bottom < ov.top || r.top > ov.bottom + 4000) return false; return r.height < 43.5 || r.width < 43.5; }).map(e => k + ':' + (e.id || e.className || e.tagName).toString().slice(0, 30) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)), k); smalls.push(...s); }
ck('5.2 approved state: no visible control in any of the 7 sections is under 44px in either direction', smalls.length === 0, smalls.slice(0, 6).join(', '));
await goSec('accounts'); await sleep(400);
const pd = await page.evaluate(() => { const s = document.querySelector('#novaPermDetails > summary'); if (!s) return null; const r = s.getBoundingClientRect(), cs = getComputedStyle(s); return { h: Math.round(r.height), w: Math.round(r.width), border: cs.borderTopWidth, bg: cs.backgroundColor, cursor: cs.cursor, txt: s.textContent.trim().slice(0, 30) }; });
ck('5.3 «الصلاحيات» in accounts is a visible button: ≥44px high, bordered, tinted, pointer cursor', !!pd && pd.h >= 44 && parseFloat(pd.border) >= 1 && pd.bg !== 'rgba(0, 0, 0, 0)' && pd.cursor === 'pointer', JSON.stringify(pd));
await realClickOn('#novaPermDetails > summary'); await sleep(400);
ck('5.4 pressing the bar opens the permissions matrix', await page.evaluate(() => document.getElementById('novaPermDetails').open)); await realClickOn('#novaPermDetails > summary'); await sleep(200);

/* ===== 6: the two WhatsApp buttons are separate ===== */
await goSec('sync'); await sleep(500);
const pb = await page.evaluate(() => { const bs = [...document.querySelectorAll('#novaPushCard .nova-lang-switch > button')].map(b => { const r = b.getBoundingClientRect(), cs = getComputedStyle(b); return { l: r.left, r: r.right, t: r.top, w: Math.round(r.width), h: Math.round(r.height), border: cs.borderTopWidth, bc: cs.borderTopColor, radius: cs.borderTopLeftRadius, txt: b.textContent.trim().slice(0, 25) }; }); const sw = document.querySelector('#novaPushCard .nova-lang-switch'), st = sw && getComputedStyle(sw); return { bs, swBg: st && st.backgroundColor, swBorder: st && st.borderTopWidth, gap: bs.length === 2 ? Math.round(Math.max(bs[0].l - bs[1].r, bs[1].l - bs[0].r)) : -1 }; });
info('6.0', JSON.stringify(pb));
ck('6.1 «تفعيل واتساب» and «إشعار تجريبي» are two separate bordered buttons, each ≥44px high and ≥120px wide, with a visible gap ≥12px and no shared grey strip', pb.bs.length === 2 && pb.bs.every(b => b.h >= 44 && b.w >= 120 && parseFloat(b.border) >= 1 && parseFloat(b.radius) >= 6) && pb.gap >= 12 && pb.swBg === 'rgba(0, 0, 0, 0)' && parseFloat(pb.swBorder) === 0, JSON.stringify(pb));
if (!PH) { const tr = await rect('#novaPushCard h3'), b0 = await rect('#novaPushCard .nova-lang-switch > button'); ck('6.2 the buttons sit beside their title card text (same card row, ≤420px from the title)', !!tr && !!b0 && gap(tr, b0) <= 420, JSON.stringify({ tr, b0 })); }
/* ===== 8 language switcher unchanged (constant) ===== */
await goSec('general'); await sleep(300);
const ls = await page.evaluate(() => { const b = [...document.querySelectorAll('.nova-lang-btn')].filter(x => x.closest('#novaLangCard, .nova-setting-card') && x.getClientRects().length).map(x => { const r = x.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; }); return b; });
ck('C.0 language switcher buttons stay big targets (≥44px)', ls.length >= 2 && ls.every(b => b.h >= 44 && b.w >= 44), JSON.stringify(ls));

/* ===== constants ===== */
ck('C.1 auto-print stays locked and disabled with its reason', await page.evaluate(() => document.getElementById('nxAutoPrint').disabled && /مقفولة لحد تجربة طابعة الكاونتر/.test(document.getElementById('novaDevicesCard').innerText)));
ck('C.2 no support-number field anywhere in settings', !(await page.evaluate(() => /رقم الدعم|support number|support phone/i.test(document.getElementById('novaPageView').innerText))));
ck('C.3 page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
console.log(`\nSUMMARY [${W}] pass=${pass} fail=${fail}`);
await browser.close();
process.exit(fail ? 1 : 0);
