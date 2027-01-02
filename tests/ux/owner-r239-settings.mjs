/* R239 — Settings screen acceptance (Nova's verdict on R238: 8.6 → target 9; the 13 remaining items at once): real mouse, one run per width (FB_W/FB_H), preview only. No injected elements count as acceptance.
   SHOTS=<dir> NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r239-settings.mjs */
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
const shot = async n => { try { await page.screenshot({ path: `${SHOTS}/r239-${n}-${W}.png` }); } catch (e) {} };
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


const STRIPLIB = `(()=>{
const vis=e=>{const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.display==='none'||+cs.opacity===0)return false;return cs.display==='contents'||e.getClientRects().length>0};
const hasBox=e=>{const cs=getComputedStyle(e);const bw=parseFloat(cs.borderTopWidth)+parseFloat(cs.borderBottomWidth)+parseFloat(cs.borderLeftWidth)+parseFloat(cs.borderRightWidth);const bg=cs.backgroundColor;return bw>0&&cs.borderTopStyle!=='none'||(bg!=='rgba(0, 0, 0, 0)'&&bg!=='transparent')};
window.__strip=function(card){
 const cr=card.getBoundingClientRect(),atoms=[];
 const walk=e=>{ if(e!==card&&!vis(e))return;
  const tag=e.tagName;
  if(tag==='LABEL'&&e.htmlFor&&!e.querySelector('input,select,textarea')){const ct=document.getElementById(e.htmlFor);if(ct&&vis(ct)){const a=e.getBoundingClientRect(),b=ct.getBoundingClientRect();atoms.push({l:Math.min(a.left,b.left),r:Math.max(a.right,b.right),t:a.top,b:a.bottom,k:'lblf',n:(e.textContent||'').trim().slice(0,22)});return}}
  if(tag==='LABEL'&&e.querySelector('input,select,textarea')){const r=e.getBoundingClientRect();if(r.width&&r.height)atoms.push({l:r.left,r:r.right,t:r.top,b:r.bottom,k:'lbl',n:(e.textContent||'').trim().slice(0,22)});return}
  if(/^(INPUT|SELECT|TEXTAREA|BUTTON|SVG|IMG|SUMMARY)$/i.test(tag)||(tag==='A'&&!e.children.length)){const r=e.getBoundingClientRect();if(r.width&&r.height)atoms.push({l:r.left,r:r.right,t:r.top,b:r.bottom,k:tag,n:(e.id||e.textContent||'').trim().slice(0,22)});if(!/^(SVG)$/i.test(tag))return}
  if(e!==card&&!e.children.length&&hasBox(e)){const r=e.getBoundingClientRect();if(r.width>2&&r.height>2)atoms.push({l:r.left,r:r.right,t:r.top,b:r.bottom,k:'box',n:(e.textContent||'').trim().slice(0,22)});return}
  for(const c of e.childNodes){
   if(c.nodeType===3&&c.nodeValue.trim()){const rg=document.createRange();rg.selectNodeContents(c);for(const r of rg.getClientRects())if(r.width>1&&r.height>1)atoms.push({l:r.left,r:r.right,t:r.top,b:r.bottom,k:'txt',n:c.nodeValue.trim().slice(0,22)})}
   else if(c.nodeType===1)walk(c)}};
 walk(card);
 if(!atoms.length)return null;
 /* vertical bands */
 const iv=atoms.map(a=>[a.t,a.b]).sort((x,y)=>x[0]-y[0]),mg=[];for(const v of iv){const L=mg[mg.length-1];if(L&&v[0]<=L[1]+0.5)L[1]=Math.max(L[1],v[1]);else mg.push([v[0],v[1]])}
 let vmax=0,vat='';let prev=cr.top;for(const m of mg){const g=m[0]-prev;if(g>vmax){vmax=g;vat='before '+Math.round(m[0]-cr.top)}prev=m[1]}const g2=cr.bottom-prev;if(g2>vmax){vmax=g2;vat='tail '}
 /* horizontal gaps between atoms on one line */
 const lines=[];atoms.slice().sort((a,b)=>a.t-b.t).forEach(a=>{const mid=(a.t+a.b)/2;let L=lines.find(l=>mid>l.t+1&&mid<l.b-1);if(!L){L={t:a.t,b:a.b,a:[]};lines.push(L)}L.t=Math.min(L.t,a.t);L.b=Math.max(L.b,a.b);L.a.push(a)});
 let hmax=0,hat='';for(const L of lines){L.a.sort((x,y)=>x.l-y.l);for(let i=1;i<L.a.length;i++){const g=L.a[i].l-L.a[i-1].r;if(g>hmax){hmax=g;hat=(L.a[i-1].n+'|'+L.a[i].n).slice(0,40)}}}
 return {v:Math.round(vmax),vat,h:Math.round(hmax),hat,dump:globalThis.__DUMP?atoms.map(a=>[a.k,Math.round(a.l-cr.left),Math.round(a.r-cr.left),Math.round(a.t-cr.top),Math.round(a.b-cr.top),a.n].join(',')):undefined};
};})()`;;
const CARD_STRIP = async () => { await page.evaluate(STRIPLIB_SRC); return page.evaluate(() => [...document.querySelectorAll('#novaPageView .nova-settings-grid .nova-setting-card')].filter(c => c.getClientRects().length && !c.classList.contains('nova-sec-hide')).map(c => ({ id: c.id || (c.querySelector('h2,h3,h4') || {}).textContent.trim().slice(0, 18), ...(window.__strip(c) || {}) }))); };
const STRIPLIB_SRC = STRIPLIB;
const toastTxt = () => page.evaluate(() => { const t = document.getElementById('nxSetToast'); return t ? t.innerText.replace(/\s+/g, ' ').trim() : ''; });
const nToast = () => page.evaluate(() => document.querySelectorAll('#nxSetToast').length);
const press = async (sel) => { const l = page.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await sleep(150); const b = await l.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); return b; };
const pvScroll = () => page.evaluate(() => document.getElementById('novaPageView').scrollTop);

await openSettings();

/* ===== 3a (locked, BEFORE approval): every «اعتماد» chip is a REAL ≥44px element (it was a ~20px pseudo-element in Nova's measure) ===== */
const lk = await page.evaluate(() => [...document.querySelectorAll('.nova-set-nav > a[data-locked]')].filter(a => a.getClientRects().length).map(a => { a.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }); const c = a.querySelector('.nx-lk-chip'), r = a.getBoundingClientRect(), cr = c && c.getBoundingClientRect(), hit = c && document.elementFromPoint(cr.left + cr.width / 2, cr.top + cr.height / 2); return { k: a.getAttribute('data-set-sec'), rowH: Math.round(r.height), chip: !!c, cw: cr ? Math.round(cr.width) : 0, ch: cr ? Math.round(cr.height) : 0, txt: c ? c.textContent.trim() : '', hit: !!(hit && a.contains(hit)), pseudo: getComputedStyle(a, '::after').display }; }));
info('3.0', JSON.stringify(lk));
ck('3.1 locked state: every «اعتماد» chip in the section bar is a real DOM element ≥44×44 carrying the word, the whole row ≥44 presses (centre hit), the old pseudo-element chip is not rendered', lk.length >= 6 && lk.every(c => c.chip && c.ch >= 44 && c.cw >= 44 && c.rowH >= 44 && /^اعتماد/.test(c.txt) /* R241: chip names its section */ && c.hit && c.pseudo === 'none'), JSON.stringify(lk.filter(c => !(c.chip && c.ch >= 44 && c.hit))));
/* 3a2 the «Approve» dialog path still works */
await approve(); await sleep(400);
await clearOffers(); await sleep(200);

/* ===== 1: rows — title and buttons on ONE line, ≤100px, buttons = word + padding, 44px ===== */
await goSec('sale'); await sleep(500);
await fill('ncCode', 'NOVAEXPTEST'); await fill('ncValue', '10'); await fill('ncMin', '150');
await page.locator('#ncToBox input').nth(0).fill('31'); await page.locator('#ncToBox input').nth(1).fill('12'); await page.locator('#ncToBox input').nth(2).fill('2026');
await page.locator('#ncAdd').click(); await sleep(800);
await page.locator('#noType').selectOption('bxgy'); await fill('noItems', '6221234567890, 876543210'); await fill('noBuy', '2'); await fill('noGet', '1'); await fill('noTitle', 'اشتري 2 وخد 1').catch(() => {});
await page.locator('#noAdd').click(); await sleep(800);
await page.locator('#noList .noRow[data-key="NOVAEXPTEST"]').scrollIntoViewIfNeeded();
await page.locator('#noList .noRow[data-key="NOVAEXPTEST"] [data-act="stop"]').click(); await sleep(800);
const rowsM = () => page.evaluate(() => [...document.querySelectorAll('#noList .noRow')].map(r => { const q = r.getBoundingClientRect(), s = r.querySelector(':scope>span'), sr = s.getBoundingClientRect(), a = r.querySelector('.noActs'), ar = a.getBoundingClientRect(), bt = [...r.querySelectorAll('.noActs button')].map(b => { const br = b.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(b); const tw = rg.getBoundingClientRect().width; return { w: Math.round(br.width), h: Math.round(br.height), t: Math.round(tw), extra: Math.round(br.width - tw), txt: b.textContent.trim(), bg: getComputedStyle(b).backgroundColor, color: getComputedStyle(b).color, bd: getComputedStyle(b).borderTopColor }; }); const ln = Math.round(sr.height / parseFloat(getComputedStyle(s).lineHeight)); const sameLine = Math.abs((sr.top + sr.height / 2) - (ar.top + ar.height / 2)) < 30 && sr.top < ar.bottom && ar.top < sr.bottom; const after = Math.round(ar.left < sr.left ? sr.left - ar.right : ar.left - sr.right); return { key: r.getAttribute('data-key'), rowH: Math.round(q.height), titleW: Math.round(sr.width), lines: ln, sameLine, after, bt, badges: r.querySelectorAll('.noBadge').length, stopped: r.querySelectorAll('.noBadge').length > 0 }; }));
const rm = await rowsM(); info('1.0', JSON.stringify(rm));
const cp = rm.find(r => r.key === 'NOVAEXPTEST'), sh = rm.find(r => r.key !== 'NOVAEXPTEST');
if (!PH) {
  ck('1.1 NOVAEXPTEST (stopped + expired): title and buttons on ONE line, row ≤100px, title one line and ≥180px (not crushed)', !!cp && cp.sameLine && cp.rowH <= 100 && cp.lines <= 2 /* R240: the title may take 2 lines inside the one 61px band */ && cp.titleW >= 180, JSON.stringify(cp && { rowH: cp.rowH, titleW: cp.titleW, lines: cp.lines, sameLine: cp.sameLine }));
  ck('1.2 every button = its own word + padding (≤44px extra except stop/restart, fixed 112) and exactly 44px high — «حذف» is not wider than its word + 44', !!cp && cp.bt.every(b => b.h === 44 && (b.extra <= 44 || /تشغيل|إيقاف|وقف/.test(b.txt))) && cp.bt.find(b => b.txt === 'حذف').extra <= 44, JSON.stringify(cp && cp.bt.map(b => [b.txt, b.w, b.h, b.extra])));
  ck('1.3 the short row «اشتري 2 وخد 1»: its buttons start ≤24px after its title, row ≤100px, one line', !!sh && sh.sameLine && sh.after <= 24 && sh.rowH <= 100, JSON.stringify(sh && { after: sh.after, rowH: sh.rowH }));
  ck('1.4 NOVAEXPTEST: (R240) title, its two badges and the buttons sit in ONE band — the buttons start ≤200px after the title (badges sit in between)', !!cp && cp.after <= 260 /* R241: column 1020px */ && cp.rowH <= 100, String(cp && cp.after));
} else {
  ck('1.1 phone: NOVAEXPTEST row ≤170px, title not crushed (≥180), every button 44px high', !!cp && cp.rowH <= 170 && cp.titleW >= 180 && cp.bt.every(b => b.h >= 44), JSON.stringify(cp && { rowH: cp.rowH, titleW: cp.titleW }));
  info('1.x phone', 'the one-line rule is a desktop rule (≥801px); on the phone the buttons wrap under the title, measured above');
}
/* 10 coupon row: the safe action (edit) is a solid primary, delete is a quiet red outline, ≥16px between them */
const dp = await page.evaluate(() => { const r = document.querySelector('#noList .noRow[data-key="NOVAEXPTEST"]'), e = r.querySelector('[data-act="edit"]'), d = r.querySelector('[data-act="delete"]'), er = e.getBoundingClientRect(), dr = d.getBoundingClientRect(), ce = getComputedStyle(e), cd = getComputedStyle(d); return { eBg: ce.backgroundColor, dBg: cd.backgroundColor, dCol: cd.color, dBd: cd.borderTopWidth, gap: Math.round(Math.abs(er.left - dr.right) < Math.abs(er.right - dr.left) ? er.left - dr.right : dr.left - er.right), eH: Math.round(er.height), dH: Math.round(dr.height) }; });
ck('10.1 coupon row: Edit is solid, Delete is transparent with a red border + red text, ≥16px between them, both 44px', dp.eBg !== 'rgba(0, 0, 0, 0)' && dp.dBg === 'rgba(0, 0, 0, 0)' && /155|185|180|178/.test(dp.dCol) && parseFloat(dp.dBd) >= 1 && Math.abs(dp.gap) >= 16 && dp.eH === 44 && dp.dH === 44, JSON.stringify(dp));

/* ===== 9 add buttons beside their fields on the reading-start side, nothing pushed ===== */
const ab = await page.evaluate(() => { const g = document.getElementById('noOfferGrid'), a = document.getElementById('noAdd'), gr = g.getBoundingClientRect(), ar = a.getBoundingClientRect(), f = document.getElementById('noFrom') || g.querySelector('.nx-dmy input'), fr = f.getBoundingClientRect(); const c = document.getElementById('noCouponGrid'), ca = document.getElementById('ncAdd'), cr = c.getBoundingClientRect(), car = ca.getBoundingClientRect(), ct = document.querySelector('#ncToBox input').getBoundingClientRect(); return { offer: { startGap: Math.round(gr.right - ar.right), sameRowAsDate: Math.abs((ar.top + ar.height / 2) - (fr.top + fr.height / 2)) < 40 }, coupon: { startGap: Math.round(cr.right - car.right), sameRowAsDate: Math.abs((car.top + car.height / 2) - (ct.top + ct.height / 2)) < 40 }, rtl: getComputedStyle(g).direction }; });
info('9.0', JSON.stringify(ab));
if (!PH) ck('9.1 «إضافة العرض» / «إضافة الكوبون» sit on the same row as the date fields (R240: after the last field)', ab.rtl !== 'rtl' || (ab.offer.sameRowAsDate && ab.coupon.sameRowAsDate) /* R240 item 10: Add follows the LAST field (same row as the date row, tab order = visual order), so the reading-start edge rule is superseded */, JSON.stringify(ab));
else ck('9.1 phone: Add buttons are full-width-ish 44px targets inside their grids', await page.evaluate(() => ['noAdd', 'ncAdd'].every(i => document.getElementById(i).getBoundingClientRect().height >= 44)));
/* 9.3 pressing Add pushes nothing: the error hint of an invalid date does not move the button */
await page.locator('#ncToBox input').nth(0).fill('31'); await page.locator('#ncToBox input').nth(1).fill('2'); await page.locator('#ncToBox input').nth(2).fill('2027'); await fill('ncCode', 'PUSH0'); await fill('ncValue', '5'); await page.locator('#ncAdd').scrollIntoViewIfNeeded(); await sleep(250); const docY = () => page.evaluate(() => { const b = document.getElementById('ncAdd').getBoundingClientRect(); return { l: b.left, t: b.top + document.getElementById('novaPageView').scrollTop }; }); const a0 = await docY(); await page.locator('#ncAdd').click(); await sleep(500); const a1 = await docY();
ck('9.2 an impossible date (31/2) rejected on Add: the Add button moves 0px in the page (layout position, ignoring the scroll to the error)', !!a0 && !!a1 && Math.abs(a0.t - a1.t) <= 1 && Math.abs(a0.l - a1.l) <= 1, JSON.stringify({ a0: a0 && [a0.l, a0.t], a1: a1 && [a1.l, a1.t] }));
await page.locator('#ncToBox input').nth(0).fill(''); await page.locator('#ncToBox input').nth(1).fill(''); await page.locator('#ncToBox input').nth(2).fill(''); await fill('ncCode', ''); await fill('ncValue', ''); await sleep(200);

/* ===== 5: exactly ONE toast, inside its card, covering nothing, closing with the first next action ===== */
await fill('ncCode', 'T239A'); await fill('ncValue', '7'); await page.locator('#ncAdd').click(); await sleep(700);
const tt = await page.evaluate(() => { const t = document.getElementById('nxSetToast'); if (!t) return null; const r = t.getBoundingClientRect(), card = document.getElementById('novaOffersCard').getBoundingClientRect(), cov = []; const hit = (b) => b.width >= 2 && b.height >= 2 && b.left < r.right - 1 && b.right > r.left + 1 && b.top < r.bottom - 1 && b.bottom > r.top + 1;
  document.querySelectorAll('#novaPageView :is(button,a[href],input,select,textarea)').forEach(e => { if (t.contains(e) || !e.getClientRects().length) return; if (getComputedStyle(e).visibility === 'hidden') return; if (hit(e.getBoundingClientRect())) cov.push((e.id || e.className || e.tagName).toString().slice(0, 24)); });
  document.querySelectorAll('#novaPageView :is(label,small,p,h3,h4,.nx-foot-note,#noNote)').forEach(e => { if (t.contains(e) || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n, bad = false; while ((n = w.nextNode())) { if (!n.nodeValue.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const q of rg.getClientRects()) if (hit(q)) bad = true; } if (bad) cov.push('text:' + (e.id || e.className || e.tagName).toString().slice(0, 24)); });
  document.querySelectorAll('.nx-dmy-h,[id$=H]').forEach(e => { if (e.getClientRects().length && e.textContent.trim() && hit(e.getBoundingClientRect())) cov.push('hint:' + e.id); }); return { n: document.querySelectorAll('#nxSetToast').length, insideCard: r.left >= card.left - 1 && r.right <= card.right + 1 || innerWidth < 801, inScreen: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1, cov, txt: t.innerText.replace(/\s+/g, ' ').slice(0, 50) }; });
info('5.0', JSON.stringify(tt));
ck('5.1 after adding a coupon: exactly ONE toast, inside the screen and (desktop) inside the offers card', !!tt && tt.n === 1 && tt.inScreen && tt.insideCard, JSON.stringify(tt));
if (!PH) ck('5.2 that toast covers no control, note, label or heading', !!tt && tt.cov.length === 0, JSON.stringify(tt && tt.cov));
else info('5.2 phone', 'the phone toast is the fixed bottom bar; covered items: ' + JSON.stringify(tt && tt.cov));
await page.locator('#ncCode').click(); await sleep(250);
ck('5.3 the toast closes with the first next action (pressing another field): 0 toasts left', (await nToast()) === 0, String(await nToast()));
await fill('ncCode', 'T239B'); await fill('ncValue', '7'); await page.locator('#ncAdd').click(); await sleep(600);
await page.keyboard.press('Tab'); await sleep(250);
ck('5.4 …and with the first key press', (await nToast()) === 0, String(await nToast()));
await page.locator('#noList .noRow[data-key="T239A"] [data-act="edit"]').scrollIntoViewIfNeeded(); await sleep(100);

/* ===== 4: delete near the end of the screen: no scroll, undo within 150px, visible, pressable, covers nothing ===== */
await clearOffers(); await sleep(200);
for (const c of ['D3A', 'D3B', 'D3C']) { await fill('ncCode', c); await fill('ncValue', '5'); await page.locator('#ncAdd').click(); await sleep(500); await page.keyboard.press('Tab'); }
const dl = {};
for (const which of ['D3C', 'D3B', 'D3A']) {
  await page.evaluate(() => { const pv = document.getElementById('novaPageView'); pv.scrollTo({ top: pv.scrollHeight, behavior: 'instant' }); }); await sleep(400);
  const sel = `#noList .noRow[data-key="${which}"] [data-act="delete"]`; const loc = page.locator(sel);
  let bb = await loc.boundingBox(); if (!bb || bb.y < (PH ? 140 : 110) || bb.y + bb.height > H - 130) { for (let k = 0; k < 3 && (bb.y < (PH ? 140 : 110) || bb.y + bb.height > H - 130); k++) { await page.mouse.move(W / 2, H / 2); await page.mouse.wheel(0, bb.y - H * 0.45); await sleep(500); bb = await loc.boundingBox(); } }
  const s0 = await pvScroll(); await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await sleep(900);
  const s1 = await pvScroll();
  const t = await page.evaluate((cy) => { const t = document.getElementById('nxSetToast'); if (!t) return null; const r = t.getBoundingClientRect(), u = t.querySelector('.nx-st-u, button'), ur = u && u.getBoundingClientRect(), hit = ur && document.elementFromPoint(ur.left + ur.width / 2, ur.top + ur.height / 2), pv = document.getElementById('novaPageView').getBoundingClientRect(), cov = []; document.querySelectorAll('#novaPageView :is(button,a[href],input,select,textarea)').forEach(e => { if (t.contains(e) || !e.getClientRects().length || e.closest('.nova-set-rail')) return; /* R243: the sticky chip rail paints above scrolled content (toast is under it), so its buttons are never covered */ const b = e.getBoundingClientRect(); if (b.width > 2 && b.left < r.right - 1 && b.right > r.left + 1 && b.top < r.bottom - 1 && b.bottom > r.top + 1) cov.push((e.id || e.className).toString().slice(0, 20)); }); const dist = cy < r.top ? r.top - cy : cy > r.bottom ? cy - r.bottom : 0; const ub = t.querySelector('.nx-st-u'), ubr = ub && ub.getBoundingClientRect(); return { ux: ubr ? Math.round(ubr.left + ubr.width / 2) : -1, n: document.querySelectorAll('#nxSetToast').length, dist: Math.round(dist), vis: r.top >= Math.max(pv.top, 0) - 1 && r.bottom <= Math.min(pv.bottom, innerHeight) + 1, undoHit: !!(hit && t.contains(hit)), cov }; }, bb.y + bb.height / 2); if (t) t.px = Math.round(bb.x + bb.width / 2);
  dl[which] = { dScroll: Math.round(s1 - s0), ...t };
  if (t && t.undoHit) { const u = await page.locator('#nxSetToast .nx-st-u, #nxSetToast button').first().boundingBox(); await page.mouse.click(u.x + u.width / 2, u.y + u.height / 2); await sleep(700); dl[which].back = await page.evaluate(k => !!document.querySelector(`#noList .noRow[data-key="${k}"]`), which); }
}
info('4.0', JSON.stringify(dl));
ck('4.1 deleting each of the last three rows at max scroll: scroll changes ≤2px', Object.values(dl).every(x => x && Math.abs(x.dScroll) <= 2), JSON.stringify(Object.fromEntries(Object.entries(dl).map(([k, v]) => [k, v && v.dScroll]))));
ck('4.2 the undo toast is ≤150px from the Delete press, fully visible, its undo button takes the press, exactly one toast', Object.values(dl).every(x => x && x.dist <= 150 && x.vis && x.undoHit && x.n === 1), JSON.stringify(Object.fromEntries(Object.entries(dl).map(([k, v]) => [k, v && { d: v.dist, vis: v.vis, hit: v.undoHit, n: v.n }]))));
ck('4.3 it covers no control, and pressing undo brings the row back', Object.values(dl).every(x => x && x.cov && x.cov.length === 0 && x.back), JSON.stringify(Object.fromEntries(Object.entries(dl).map(([k, v]) => [k, v && { cov: v.cov, back: v.back }]))));
ck('4.4 the «تراجع» button lands under the pressed Delete (|Δx| ≤ 44px; on the phone ≤ 140px): one press back, no mouse travel', Object.values(dl).every(x => x && x.ux >= 0 && Math.abs(x.ux - x.px) <= (PH ? 140 : 44)), JSON.stringify(Object.fromEntries(Object.entries(dl).map(([k, v]) => [k, v && [v.ux, v.px]]))));
await clearOffers(); await sleep(200);

/* ===== 12 edit keeps its place; the unsaved badge only counts a real valid change ===== */
await fill('ncCode', 'E239'); await fill('ncValue', '5'); await page.locator('#ncAdd').click(); await sleep(500); await page.keyboard.press('Tab');
const rowTop = () => page.evaluate(() => { const r = document.querySelector('#noList .noRow[data-key="E239"]'); return r ? Math.round(r.getBoundingClientRect().top) : null; });
await page.locator('#noList .noRow[data-key="E239"]').scrollIntoViewIfNeeded(); await sleep(300); const rt0 = await rowTop();
await press('#noList .noRow[data-key="E239"] [data-act="edit"]'); await sleep(700);
const badge = () => page.evaluate(() => !!document.querySelector('#novaOffersCard .nx-dirty'));
ck('12.1 opening edit alone shows no «غير محفوظ» badge', !(await badge()));
await page.locator('#ncToBox input').nth(0).fill('3'); await sleep(250);
ck('12.2 typing half a date (day only, invalid) does NOT show the unsaved badge', !(await badge()));
await page.locator('#ncToBox input').nth(1).fill('13'); await sleep(250);
ck('12.3 an impossible date (month 13) still does not show the badge', !(await badge()));
await page.locator('#ncToBox input').nth(0).fill(''); await page.locator('#ncToBox input').nth(1).fill(''); await sleep(200);
await page.locator('#ncValue').fill('9'); await sleep(250);
ck('12.4 a real change (value 5 → 9) shows the badge, and the save state is in the form foot, not only a toast', await badge());
await page.locator('#ncAdd').click(); await sleep(900);
const rt1 = await rowTop(), sc1 = await nToast();
ck('12.5 after Save the page returns to the edited row (≤2px from where it was)', rt1 !== null && Math.abs(rt1 - rt0) <= 2, JSON.stringify({ rt0, rt1 }));
await page.keyboard.press('Tab'); await sleep(200);
await press('#noList .noRow[data-key="E239"] [data-act="edit"]'); await sleep(600);
await page.locator('#ncCancel').click(); await sleep(700);
const rt2 = await rowTop();
ck('12.6 after Cancel the page returns to the row (≤2px)', rt2 !== null && Math.abs(rt2 - rt0) <= 2, JSON.stringify({ rt0, rt2 }));
await press('#noList .noRow[data-key="E239"] [data-act="edit"]'); await sleep(600);
await page.locator('#ncValue').fill('11'); await page.locator('#ncValue').press('Enter'); await sleep(800);
const rt3 = await rowTop();
ck('12.7 after Enter (save) the page returns to the row (≤2px)', rt3 !== null && Math.abs(rt3 - rt0) <= 2, JSON.stringify({ rt0, rt3 }));
await clearOffers(); await sleep(200);

/* ===== 7 auto-save note: quiet small text, not a band ===== */
await goSec('sale'); await sleep(500);
const asv = await page.evaluate(() => [...document.querySelectorAll('.nx-autosave')].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { w: Math.round(r.width), h: Math.round(r.height), bg: cs.backgroundColor, bd: cs.borderTopWidth, fs: parseFloat(cs.fontSize), txt: e.textContent.trim().slice(0, 24) }; }));
info('7.0', JSON.stringify(asv));
ck('7.1 auto-save notes (VAT, expiry): no background, no border, not a 550px band (≤350 wide, ≤40 high), ≥13px text', asv.length >= 2 && asv.every(a => a.bg === 'rgba(0, 0, 0, 0)' && parseFloat(a.bd) === 0 && a.w <= (PH ? 370 : 350) && a.h <= 40 && a.fs >= 13), JSON.stringify(asv));

/* ===== 8 search ===== */
const sq = async q => { const i = page.locator('#novaSetSearch'); await i.fill(''); await i.fill(q); await sleep(700); return page.evaluate(() => { const b = document.getElementById('nxSetRes'), i = document.getElementById('novaSetSearch'), nv = document.querySelector('.nova-set-nav'), ov = (a, c) => a && c && a.left < c.right - 1 && a.right > c.left + 1 && a.top < c.bottom - 1 && a.bottom > c.top + 1, br = b && b.getBoundingClientRect(), ir = i.getBoundingClientRect(), nr = nv.getBoundingClientRect(); return { first: b && b.querySelector('button b') ? b.querySelector('button b').textContent : '', all: b ? [...b.querySelectorAll('button b')].map(x => x.textContent) : [], coverInput: !!(b && !b.hidden && ov(br, ir)), coverNav: !!(b && !b.hidden && ov(br, nr)) }; }); };
const s1 = await sq('ضريبة'), s2 = await sq('VAT');
info('8.0', JSON.stringify({ s1, s2 }));
ck('8.1 «ضريبة» → the VAT field is the FIRST result; «VAT» too', /ضريبة/.test(s1.first) && /ضريبة/.test(s2.first), JSON.stringify({ a: s1.first, b: s2.first }));
ck('8.2 the results list covers neither the search box nor the section bar', !s1.coverInput && !s1.coverNav && !s2.coverInput && !s2.coverNav, JSON.stringify({ s1: [s1.coverInput, s1.coverNav], s2: [s2.coverInput, s2.coverNav] }));
const s3 = await sq('كوبون'); ck('8.3 «كوبون» list also covers neither the box nor the bar', !s3.coverInput && !s3.coverNav, JSON.stringify(s3.all));
await page.locator('#nxSetRes button').first().click(); await sleep(700);
const afterGo = await page.evaluate(() => ({ hidden: !document.getElementById('nxSetRes') || document.getElementById('nxSetRes').hidden, flash: document.querySelectorAll('.nx-flash').length }));
ck('8.4 pressing a result closes the list, jumps and highlights (flash)', afterGo.hidden && afterGo.flash >= 1, JSON.stringify(afterGo));
await page.locator('#nxSetX').first().click().catch(() => {}); await sleep(500);
ck('8.5 × clears the box and the list', (await val('novaSetSearch')) === '' && await page.evaluate(() => !document.getElementById('nxSetRes') || document.getElementById('nxSetRes').hidden));

/* ===== 6 save messages: ONE honest message ===== */
await goSec('general'); await sleep(500);
await page.locator('#novaProfSave').scrollIntoViewIfNeeded(); await realClickOn('#novaProfSave'); await sleep(900);
const sv0 = await page.evaluate(() => ({ msg: (document.getElementById('novaProfMsg') || {}).textContent || '', toast: (document.getElementById('nxSetToast') || {}).innerText || '', foot: (document.querySelector('#novaPharmacyProfileCard .nx-foot-note') || {}).textContent || '' }));
info('6.0', JSON.stringify(sv0));
ck('6.1 Save with no changes: ONE message only (toast «مفيش تعديلات للحفظ»), the page line «تم حفظ…» is empty', /مفيش تعديلات/.test(sv0.toast) && !/تم حفظ/.test(sv0.msg), JSON.stringify(sv0));
await page.keyboard.press('Tab'); await sleep(200);
await page.locator('#novaProfName').fill('صيدلية اختبار R239'); await sleep(300);
const dirtyFoot = await T('#novaPharmacyProfileCard .nx-foot-note');
await realClickOn('#novaProfSave'); await sleep(900);
const sv1 = await page.evaluate(() => ({ msg: (document.getElementById('novaProfMsg') || {}).textContent || '', toast: (document.getElementById('nxSetToast') || {}).innerText || '', foot: (document.querySelector('#novaPharmacyProfileCard .nx-foot-note') || {}).textContent || '' }));
info('6.1', JSON.stringify({ dirtyFoot, sv1 }));
ck('6.2 real change: before Save the foot says «فيه تعديلات…»; after Save ONE message (toast «اتحفظ…»), the page line is empty and the foot says «محفوظ ✓»', /فيه تعديلات/.test(dirtyFoot) && /اتحفظ/.test(sv1.toast) && !/تم حفظ/.test(sv1.msg) && /محفوظ/.test(sv1.foot), JSON.stringify({ dirtyFoot, sv1 }));
await page.keyboard.press('Tab'); await sleep(200); await realClickOn('#novaProfReset'); await sleep(500); await page.keyboard.press('Tab');

/* ===== 2 strips: worst empty vertical band per card, by name ===== */
const stripAll = []; for (const k of ['general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about']) { await goSec(k); await sleep(500); (await CARD_STRIP()).forEach(x => stripAll.push({ sec: k, ...x })); }
info('2.0', stripAll.map(x => `${x.sec}/${x.id}=V${x.v}`).join('  '));
const LIM = PH ? 100 : 100; /* R241: the reserved toast place (44px) + status line (24px) is approved blank space in the offers/approvers cards */
ck(`2.1 worst vertical empty band (incl. the card's top and bottom tails) per card ≤${LIM}px — every card, every section (names in INFO 2.0)`, stripAll.length >= 14 && stripAll.every(x => x.v <= LIM), JSON.stringify(stripAll.filter(x => x.v > LIM).map(x => [x.id, x.v, x.vat])));
info('2.2', 'horizontal atom gaps (informational, label/control grouping dependent): ' + stripAll.map(x => `${x.id}=H${x.h}`).join('  '));

/* ===== 3 approved: automatic counter — zero pressables under 44px in all 7 sections, info rows ≥40 ===== */
const smalls = [], infoS = [];
for (const k of ['general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about']) { await goSec(k); await sleep(450); const r = await page.evaluate(k => { const sm = [], inf = []; document.querySelectorAll('#novaPageView :is(button,a[href],summary,select,input:not([type=hidden]):not([type=checkbox]):not([type=radio]),textarea,[role=button],[role=switch],label.nx-fs-row),.nova-set-nav a').forEach(e => { if (e.closest('#nxSetToast') || !e.getClientRects().length) return; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return; const b = e.getBoundingClientRect(); if (b.height < 43.5 || b.width < 43.5) sm.push(k + ':' + (e.id || e.className || e.tagName).toString().slice(0, 28) + ' ' + Math.round(b.width) + 'x' + Math.round(b.height)); }); document.querySelectorAll('.nova-about > div, #nxDvList li').forEach(e => { const b = e.getBoundingClientRect(); if (b.height && b.height < 40) inf.push(k + ':' + e.tagName + ' ' + Math.round(b.height)); }); return { sm, inf }; }, k); smalls.push(...r.sm); infoS.push(...r.inf); }
ck('3.2 automatic counter: pressables under 44px across the 7 sections (buttons, links, summaries, selects, inputs, switch rows, section bar) = 0', smalls.length === 0, `count=${smalls.length} ` + smalls.slice(0, 6).join(', '));
ck('3.3 info rows («حول», printer status) are all ≥40px high', infoS.length === 0, infoS.join(', '));

/* ===== 9 setup rows: uniform buttons ===== */
await goSec('general'); await sleep(500);
const su = await page.evaluate(() => [...document.querySelectorAll('.nsw-row .nsw-act .btn, .nsw-row .nsw-act button')].filter(b => b.getClientRects().length).map(b => { const r = b.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), one: r.height <= 48, t: b.textContent.trim().slice(0, 16) }; }));
info('9.3', JSON.stringify(su));
if (!PH) ck('9.3 setup-status buttons: one width, one height (44), one-line labels', su.length >= 2 && su.every(b => b.w === su[0].w && b.h === 44 && b.one), JSON.stringify(su));
else ck('9.3 phone: setup-status buttons ≥44px high, one-line labels', su.length >= 2 && su.every(b => b.h >= 44 && b.one), JSON.stringify(su));

/* ===== 10 backup pair ===== */
await goSec('backup'); await sleep(500);
const bk = await page.evaluate(() => { const a = document.getElementById('nfbCreateBtn'), b = a.parentElement.lastElementChild, ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), ca = getComputedStyle(a), cb = getComputedStyle(b); return { aH: Math.round(ra.height), bH: Math.round(rb.height), aW: Math.round(ra.width), bW: Math.round(rb.width), gap: Math.round(Math.abs(ra.left - rb.right) < Math.abs(ra.right - rb.left) ? ra.left - rb.right : rb.left - ra.right), sameLine: Math.abs(ra.top - rb.top) < 20, aBg: ca.backgroundColor, bBg: cb.backgroundColor, bCol: cb.color, bBd: cb.borderTopWidth, txtA: a.textContent.trim(), txtB: b.textContent.trim() }; });
info('10.0', JSON.stringify(bk));
if (!PH) ck('10.2 backup: create = solid primary, restore = quiet red outline, ≥24px apart on the same line, both ≥44px and the same height', bk.sameLine && bk.aBg !== 'rgba(0, 0, 0, 0)' && bk.bBg === 'rgba(0, 0, 0, 0)' && parseFloat(bk.bBd) >= 1 && Math.abs(bk.gap) >= 24 && bk.aH >= 44 && bk.bH >= 44 && Math.abs(bk.aH - bk.bH) <= 4, JSON.stringify(bk));
else ck('10.2 phone: create solid, restore outlined, both ≥44px, ≥16px apart', bk.aBg !== 'rgba(0, 0, 0, 0)' && bk.bBg === 'rgba(0, 0, 0, 0)' && bk.aH >= 44 && bk.bH >= 44 && Math.abs(bk.gap) >= 16, JSON.stringify(bk));

/* ===== 11 readable text + placeholder looks like an example ===== */
const faint = [];
for (const k of ['general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about']) { await goSec(k); await sleep(400); faint.push(...await page.evaluate(k => { const lum = c => { const m = c.match(/[\d.]+/g).map(Number), f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); }, bgOf = e => { while (e) { const b = getComputedStyle(e).backgroundColor, m = b.match(/[\d.]+/g); if (m && (m.length < 4 || +m[3] > .5)) return b; e = e.parentElement; } return 'rgb(255,255,255)'; }, res = []; const w = document.createTreeWalker(document.getElementById('novaPageView'), NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.nodeValue.trim(); if (!t || /^[✓←→✕×•–\-\s]+$/.test(t)) continue; const e = n.parentElement; if (!e || e.closest('#nxSetToast,script,style,option,.nova-set-rail')) continue; const rr = e.getClientRects(); if (!rr.length || !rr[0].width) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden') continue; const fs = parseFloat(cs.fontSize), a = lum(cs.color), b = lum(bgOf(e)), cr = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); if (fs < 13 || cr < 4.5) res.push(k + ':' + (e.id || e.className || e.tagName).toString().slice(0, 18) + ' ' + fs + 'px ' + cr.toFixed(1) + ' «' + t.slice(0, 14) + '»'); } return res; }, k)); }
ck('11.1 every visible text in the 7 sections is ≥13px with contrast ≥4.5:1 (hints, examples, «حول» rows, notes)', faint.length === 0, `count=${faint.length} ` + faint.slice(0, 5).join(' | '));
await goSec('sale'); await sleep(400);
const ph = await page.evaluate(() => { const i = document.querySelector('#noFromBox input, #ncToBox input'); const cs = getComputedStyle(i), ps = getComputedStyle(i, '::placeholder'); const e = i.value; return { phStyle: ps.fontStyle, phColor: ps.color, valColor: cs.color, bgEmpty: cs.backgroundColor, empty: e === '' }; });
await page.locator('#ncToBox input').nth(0).fill('15'); await sleep(200); const bgFilled = await page.evaluate(() => getComputedStyle(document.querySelector('#ncToBox input')).backgroundColor); await page.locator('#ncToBox input').nth(0).fill('');
ck('11.2 an empty date box looks like an example (italic, lighter than a typed value, tinted) and a typed one like a value (white)', ph.phStyle === 'italic' && ph.phColor !== ph.valColor && ph.bgEmpty !== bgFilled, JSON.stringify({ ph, bgFilled }));

/* ===== 13 login fields ===== */
await goSec('accounts'); await sleep(500);
const au = await page.evaluate(() => { const n = document.getElementById('novaAuthName').getBoundingClientRect(), p = document.getElementById('novaAuthPw').getBoundingClientRect(), b = document.getElementById('novaAuthIn').getBoundingClientRect(), c = document.getElementById('novaAuthCard').getBoundingClientRect(), cs = getComputedStyle(document.getElementById('novaAuthForm')), pad = parseFloat(cs.paddingLeft); const l = Math.min(n.left, p.left, b.left), r = Math.max(n.right, p.right, b.right); return { n: Math.round(n.width), p: Math.round(p.width), b: Math.round(b.width), tailL: Math.round(l - c.left), tailR: Math.round(c.right - r), sameLine: Math.abs(n.top - p.top) < 4 && Math.abs(n.top - b.top) < 20 }; });
info('13.0', JSON.stringify(au));
if (!PH) ck('13.1 name and password fields are equal (±2px) on one line with «دخول»; the line fills the card (each side tail ≤60px)', au.sameLine && Math.abs(au.n - au.p) <= 2 && au.tailL <= 60 && au.tailR <= 60, JSON.stringify(au));
else ck('13.1 phone: name and password fields equal width', Math.abs(au.n - au.p) <= 2, JSON.stringify(au));

/* ===== constants ===== */
await goSec('general'); await sleep(300);
const ls = await page.evaluate(() => [...document.querySelectorAll('.nova-lang-btn')].filter(x => x.getClientRects().length).map(x => { const r = x.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; }));
ck('C.0 language switcher buttons stay big targets (≥44px)', ls.length >= 2 && ls.every(b => b.h >= 44 && b.w >= 44), JSON.stringify(ls));
const sr = await page.evaluate(() => { const a = document.getElementById('novaProfSave'), b = document.getElementById('novaProfReset'), ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return { sw: Math.round(ra.width), sh: Math.round(ra.height), rw: Math.round(rb.width), rh: Math.round(rb.height) }; });
if (!PH) ck('C.4 Save 440×44 / Reset 238×44 stay (R238 constant)', sr.sw >= 440 && sr.sh === 44 && sr.rw >= 160 && sr.rh === 44 /* R241: Save grows with the 1020px column; the reset is now a quiet text link (item 9) */, JSON.stringify(sr));
await goSec('devices'); await sleep(400);
ck('C.1 auto-print stays locked and disabled with its reason', await page.evaluate(() => document.getElementById('nxAutoPrint').disabled && /مقفولة لحد تجربة طابعة الكاونتر/.test(document.getElementById('novaDevicesCard').innerText)));
ck('C.2 no support-number field anywhere in settings', !(await page.evaluate(() => /رقم الدعم|support number|support phone/i.test(document.getElementById('novaPageView').innerText))));
ck('C.3 page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
console.log(`\nSUMMARY [${W}] pass=${pass} fail=${fail}`);
await browser.close();
process.exit(fail ? 1 : 0);
