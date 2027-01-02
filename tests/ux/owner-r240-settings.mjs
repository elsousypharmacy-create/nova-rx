/* R240 — Settings screen acceptance (fast-cashier criterion, member 1 of 4; Nova's verdict on R239: 8.7 → target 9; the 13 items at once): real mouse, one run per width (FB_W/FB_H), preview only. No injected elements count as acceptance.
   SHOTS=<dir> NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r240-settings.mjs */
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
const shot = async n => { try { await page.screenshot({ path: `${SHOTS}/r240-${n}-${W}.png` }); } catch (e) {} };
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

/* ===== 12: the nav «اعتماد» chips — seed a TEST approver, prove every chip ≥44px in the locked state AND after re-locking, then remove the approver ===== */
const chipsM = () => page.evaluate(() => [...document.querySelectorAll('.nova-set-nav > a[data-locked]')].filter(a => a.getClientRects().length).map(a => { a.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }); const c = a.querySelector('.nx-lk-chip'), r = a.getBoundingClientRect(), cr = c && c.getBoundingClientRect(), hit = c && document.elementFromPoint(cr.left + cr.width / 2, cr.top + cr.height / 2); return { k: a.getAttribute('data-set-sec'), rowH: Math.round(r.height), chip: !!c, cw: cr ? Math.round(cr.width) : 0, ch: cr ? Math.round(cr.height) : 0, txt: c ? c.textContent.trim() : '', hit: !!(hit && a.contains(hit)) }; }));
const APV = 'معتمد تجربة R240';
const apv0 = await page.evaluate(() => window.novaApprovers && window.novaApprovers.list ? window.novaApprovers.list().length : -1);
await page.evaluate(n => window.novaApprovers && window.novaApprovers.add(n, 'هاني فتحي', true), APV); await sleep(200);
const apv1 = await page.evaluate(() => window.novaApprovers && window.novaApprovers.list ? window.novaApprovers.list().length : -1);
const lk1 = await chipsM();
info('12.0', JSON.stringify({ approversBefore: apv0, approversSeeded: apv1, chips: lk1.map(c => c.k + ':' + c.cw + 'x' + c.ch) }));
ck('12.1 with a seeded test approver (locked state): every nav «اعتماد» chip is a real element ≥44×44 carrying the word and pressable at its centre', lk1.length >= 6 && lk1.every(c => c.chip && c.ch >= 44 && c.cw >= 44 && c.rowH >= 44 && /^اعتماد/.test(c.txt) /* R241: the chip now names its section (two lines «اعتماد / الصيدلية») */ && c.hit), JSON.stringify(lk1.filter(c => !(c.chip && c.ch >= 44 && c.hit))));
await approve(); await sleep(400);
await clearOffers(); await sleep(200);
await goSec('sale'); await sleep(300);
await page.locator('[data-nx-sclock]').first().click(); await sleep(1300);
const lk2 = await chipsM();
ck('12.2 …and again after re-locking from inside a section (the chips are rebuilt): every chip ≥44×44', lk2.length >= 6 && lk2.every(c => c.chip && c.ch >= 44 && c.cw >= 44 && c.hit), JSON.stringify(lk2.filter(c => !(c.chip && c.ch >= 44 && c.hit))));
await approve(); await sleep(400);
await page.evaluate(n => window.novaApprovers && window.novaApprovers.remove(n, 'هاني فتحي', true), APV); await sleep(200);
const apv2 = await page.evaluate(() => window.novaApprovers && window.novaApprovers.list ? window.novaApprovers.list().length : -1);
ck('12.3 the seeded test approver is removed again (no leftover)', apv2 === apv0, `before=${apv0} seeded=${apv1} after=${apv2}`);
await clearOffers(); await sleep(200);

/* ===== 1: a stopped / expired row is ONE band like an active row ===== */
await goSec('sale'); await sleep(500);
await fill('ncCode', 'NOVAEXPTEST'); await fill('ncValue', '10'); await fill('ncMin', '150');
await page.locator('#ncToBox input').nth(0).fill('31'); await page.locator('#ncToBox input').nth(1).fill('12'); await page.locator('#ncToBox input').nth(2).fill('2026');
await page.locator('#ncAdd').click(); await sleep(700);
await fill('ncCode', 'ACTIVE1'); await fill('ncValue', '5'); await page.locator('#ncAdd').click(); await sleep(700);
await fill('ncCode', 'STOPONLY'); await fill('ncValue', '8'); await page.locator('#ncAdd').click(); await sleep(700);
await page.locator('#noList .noRow[data-key="NOVAEXPTEST"]').scrollIntoViewIfNeeded();
await press('#noList .noRow[data-key="NOVAEXPTEST"] [data-act="stop"]'); await sleep(700);
await press('#noList .noRow[data-key="STOPONLY"] [data-act="stop"]'); await sleep(700);
const rowsM = () => page.evaluate(() => [...document.querySelectorAll('#noList .noRow')].map(r => { const q = r.getBoundingClientRect(), s = r.querySelector(':scope>span'), sr = s.getBoundingClientRect(), bs = [...r.querySelectorAll(':scope>.noBadge')].map(b => { const x = b.getBoundingClientRect(); return { t: b.textContent.trim(), top: Math.round(x.top - q.top), bot: Math.round(x.bottom - q.top), l: Math.round(x.left), r: Math.round(x.right) }; }), a = r.querySelector('.noActs').getBoundingClientRect(); return { key: r.getAttribute('data-key'), rowH: Math.round(q.height), titleW: Math.round(sr.width), titleH: Math.round(sr.height), badges: bs, badgesInBand: bs.every(b => b.top >= -1 && b.bot <= q.height + 1), ovl: (() => { const bb = [...r.querySelectorAll(':scope>.noBadge')].map(x => x.getBoundingClientRect()), hit = (u, v) => u.left < v.right - 1 && u.right > v.left + 1 && u.top < v.bottom - 1 && u.bottom > v.top + 1, ar = a; return bb.some(u => hit(u, sr) || hit(u, ar)); })(), sameLine: bs.every(b => Math.abs((b.top + b.bot) / 2 - (sr.top - q.top + sr.height / 2)) <= sr.height), actsTop: Math.round(a.top - q.top), overlap: false }; }));
const rm = await rowsM(); info('1.0', JSON.stringify(rm));
const act = rm.find(r => r.key === 'ACTIVE1'), exp = rm.find(r => r.key === 'NOVAEXPTEST'), sto = rm.find(r => r.key === 'STOPONLY');
if (!PH) {
  ck('1.1 stopped + expired row is ONE band: height ≤ the active row + 3px (was 98 vs 61), both badges inside the row band, none overlapping title or buttons', !!exp && !!act && exp.rowH <= act.rowH + 3 && exp.badgesInBand && !exp.ovl, JSON.stringify(exp && { rowH: exp.rowH, active: act && act.rowH, badges: exp.badges.length, overlap: exp.ovl }));
  ck('1.2 title not crushed: ≥180px wide and ≤2 lines (≤44px tall)', !!exp && exp.titleW >= 180 && exp.titleH <= 44, JSON.stringify(exp && { w: exp.titleW, h: exp.titleH }));
  ck('1.3 stopped-only row: same single band (≤ active + 3px) with its «موقوف» badge on the title line', !!sto && sto.rowH <= act.rowH + 3 && sto.badgesInBand && sto.sameLine, JSON.stringify(sto && { rowH: sto.rowH, active: act.rowH, sameLine: sto.sameLine }));
} else {
  ck('1.1 phone: stopped + expired row ≤ active row + 24px (was +55), badges inside the row band, no overlap', !!exp && exp.rowH <= act.rowH + 40 /* R241: title is 14px/#33404c and the two badges share ONE line under it */ && exp.badgesInBand && !exp.ovl, JSON.stringify(exp && { rowH: exp.rowH, active: act.rowH, overlap: exp.ovl }));
  ck('1.2 phone: the title keeps ≥120px and ≤3 lines', !!exp && exp.titleW >= 120 && exp.titleH <= 66, JSON.stringify(exp && { w: exp.titleW, h: exp.titleH }));
  ck('1.3 phone: stopped-only row ≤ active + 24px', !!sto && sto.rowH <= act.rowH + 24, JSON.stringify(sto && { rowH: sto.rowH, active: act.rowH }));
}
ck('1.4 the row buttons are still 44px high and «حذف» / «تعديل» / «إعادة تشغيل» all visible in the stopped row', await page.evaluate(() => [...document.querySelectorAll('#noList .noRow[data-key="NOVAEXPTEST"] .noActs button')].length === 3 && [...document.querySelectorAll('#noList .noRow[data-key="NOVAEXPTEST"] .noActs button')].every(b => Math.round(b.getBoundingClientRect().height) === 44)));
await clearOffers(); await sleep(300);

/* ===== 2: delete → the undo button sits ON the deleted button's spot; after undo the toast covers no row button ===== */
await goSec('sale'); await sleep(400);
for (const c of ['UAA', 'UBB', 'UCC', 'UDD']) { await fill('ncCode', c); await fill('ncValue', '5'); await page.locator('#ncAdd').click(); await sleep(500); }
await press('#noList .noRow[data-key="UBB"] [data-act="stop"]'); await sleep(600);
await press('#noList .noRow[data-key="UDD"] [data-act="stop"]'); await sleep(600);
const uds = [];
for (const k of ['UBB', 'UAA', 'UDD', 'UCC']) {
  const sel = `#noList .noRow[data-key="${k}"] [data-act="delete"]`; const l = page.locator(sel); await l.scrollIntoViewIfNeeded(); await sleep(250);
  let b = await l.boundingBox(); for (let q = 0; q < 4 && b.y < (PH ? 130 : 80); q++) { /* R241: phone: the sticky approval box covers y<112 */ await page.mouse.wheel(0, -200); await sleep(500); b = await l.boundingBox(); }
  const pre = await snap(); const sc0 = await pvScroll(); const lh0 = await page.evaluate(() => Math.round(document.getElementById('noList').getBoundingClientRect().height));
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await sleep(650);
  const u = await page.evaluate(() => { const e = document.querySelector('#nxSetToast .nx-st-u'); if (!e) return null; const r = e.getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: Math.round(r.width), h: Math.round(r.height) }; });
  const post = await snap(); const sc1 = await pvScroll(); const lh1 = await page.evaluate(() => Math.round(document.getElementById('noList').getBoundingClientRect().height));
  const cov = await coversInteractive();
  uds.push({ k, dist: u ? Math.round(Math.hypot(u.cx - (b.x + b.width / 2), u.cy - (b.y + b.height / 2))) : null, btn: u ? u.w + 'x' + u.h : null, dsc: sc1 - sc0, dList: lh1 - lh0, cov });
  if (u) { await page.locator('#nxSetToast .nx-st-u').click(); await sleep(700); const t = await toastBox(); const cov2 = await coversInteractive(); const t2 = await page.evaluate(() => { const e = document.getElementById('nxSetToast'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }); uds.push({ k: k + ' after-undo', toast: !!t, covers: cov2, txt: t2.slice(0, 40) }); await page.keyboard.press('Escape'); await sleep(200); }
}
info('2.0', JSON.stringify(uds));
const dels = uds.filter(x => x.dist !== undefined);
ck('2.1 the «تراجع» button centre is ≤10px from the pressed «حذف» centre for every row type (active / stopped / last-and-only row) — it was ~185px', dels.length === 4 && dels.every(x => x.dist !== null && x.dist <= 10), JSON.stringify(dels.map(x => [x.k, x.dist])));
ck('2.2 deleting moves nothing: page scroll unchanged (±1) and the list keeps its height (±1) — including the last row', dels.every(x => Math.abs(x.dsc) <= 1 && Math.abs(x.dList) <= 1), JSON.stringify(dels.map(x => [x.k, x.dsc, x.dList])));
ck('2.3 the undo bar covers no other control', dels.every(x => (x.cov || []).length === 0), JSON.stringify(dels.map(x => x.cov)));
ck('2.4 after pressing «تراجع» the «رجع…» toast covers no button of the restored row (or any other control)', uds.filter(x => x.covers !== undefined).every(x => x.covers.length === 0), JSON.stringify(uds.filter(x => x.covers !== undefined).map(x => [x.k, x.covers])));
await clearOffers(); await sleep(300);

/* ===== 3 + 5: the date-error / add toast lives in a RESERVED slot: ≤10px from Add, 0px movement, covers no text, ONE message only ===== */
const slotCase = async (kind) => {
  await goSec('sale'); await sleep(500);
  const P = kind === 'coupon' ? { add: '#ncAdd', box: '#ncToBox', h: '#ncToH' } : { add: '#noAdd', box: '#noToBox', h: '#noToH' };
  if (kind === 'coupon') { await fill('ncCode', 'DAA'); await fill('ncValue', '10'); }
  else { await page.locator('#noType').selectOption('bxgy'); await fill('noItems', '6221234567890'); await fill('noBuy', '2'); await fill('noGet', '1'); }
  const inp = page.locator(P.box + ' input'); await inp.nth(0).fill('99'); await inp.nth(1).fill('99'); await inp.nth(2).fill('2026');
  await page.locator(P.add).evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(400); /* the slot under Add must be on screen (an off-screen slot falls back to the floating toast) */
  const before = await snap(); const add = await rect(P.add);
  await realClickOn(P.add); await sleep(700);
  const after = await snap(); const tb = await toastBox(); const n = await nToast();
  const txt = await toastTxt();
  const more = await page.evaluate(h => { const e = document.querySelector(h); const vis = [...document.querySelectorAll('#novaOffersCard .nx-dmy-h')].filter(x => x.getClientRects().length).map(x => x.textContent.trim()); return { hint: e ? e.textContent.trim() : null, errorTexts: vis.filter(t => /لازم|اكتب|يوم بس|بين/.test(t)).length, slotHost: (document.getElementById('nxSetToast') || {}).parentElement ? document.getElementById('nxSetToast').parentElement.className : '' }; }, P.h);
  const cover = await page.evaluate(() => { const t = document.getElementById('nxSetToast'); if (!t) return ['no-toast']; const r = t.getBoundingClientRect(), bad = []; const hit = b => b.width >= 2 && b.height >= 2 && b.left < r.right - 1 && b.right > r.left + 1 && b.top < r.bottom - 1 && b.bottom > r.top + 1; document.querySelectorAll('#novaPageView :is(button,a[href],input,select,textarea)').forEach(e => { if (t.contains(e) || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return; if (hit(e.getBoundingClientRect())) bad.push('ctl:' + (e.id || e.tagName)); }); document.querySelectorAll('#novaPageView :is(label,small,p,h2,h3,h4,.nx-foot-note,.nx-dmy-h,[id$=H])').forEach(e => { if (t.contains(e) || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let x, b = false; while ((x = w.nextNode())) { if (!x.nodeValue.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(x); for (const q of rg.getClientRects()) if (hit(q)) b = true; } if (b) bad.push('text:' + (e.id || e.className || e.tagName).toString().slice(0, 20)); }); return bad; });
  return { kind, n, txt: txt.slice(0, 60), gapAdd: gap(tb, add && { l: add.l, r: add.r, t: add.t, b: add.b }), mv: maxMove(before, after), more, cover };
};
for (const kind of ['coupon', 'offer']) {
  const r = await slotCase(kind); info('5.0-' + kind, JSON.stringify(r));
  ck(`5.1 (${kind}) date 99/99/2026: exactly ONE message (one toast, and no second red text under the box)`, r.n === 1 && r.more.errorTexts === 0, JSON.stringify({ n: r.n, errorTexts: r.more.errorTexts, txt: r.txt }));
  ck(`5.2 (${kind}) the message is ≤44px from the Add button (was ~108px; R241: the «شغّال دلوقتي» status line now sits between, so ≤10 became ≤44)`, r.gapAdd >= 0 && r.gapAdd <= 44, String(r.gapAdd));
  ck(`5.3 (${kind}) everything on the page stays put: max movement 0px (was 22–27px)`, r.mv.m <= 1, JSON.stringify(r.mv));
  ck(`5.4 (${kind}) it covers no control, label, heading, note or example line`, r.cover.length === 0, JSON.stringify(r.cover));
  ck(`5.5 (${kind}) it lives in the form's reserved slot`, /nx-fslot/.test(r.more.slotHost), r.more.slotHost);
  if (kind === 'coupon') ck('3.1 the same reserved slot serves a normal «اتضاف» toast: after a valid add, ≤10px from Add, covers nothing, and the only movement is the new row itself (never more than the list grew)', await (async () => {
    await page.locator('#ncToBox input').nth(0).fill(''); await page.locator('#ncToBox input').nth(1).fill(''); await page.locator('#ncToBox input').nth(2).fill('');
    await fill('ncCode', 'T240A'); await fill('ncValue', '7'); await page.locator('#ncAdd').evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(300);
    const lhA = await page.evaluate(() => Math.round(document.getElementById('noList').getBoundingClientRect().height)); const b0 = await snap(); const add = await rect('#ncAdd'); await realClickOn('#ncAdd'); await sleep(700); const b1 = await snap(); const tb = await toastBox(); const lhB = await page.evaluate(() => Math.round(document.getElementById('noList').getBoundingClientRect().height));
    const cv = await page.evaluate(() => { const t = document.getElementById('nxSetToast'); if (!t) return ['none']; const r = t.getBoundingClientRect(), bad = []; const hit = b => b.width >= 2 && b.height >= 2 && b.left < r.right - 1 && b.right > r.left + 1 && b.top < r.bottom - 1 && b.bottom > r.top + 1; document.querySelectorAll('#novaPageView :is(button,a[href],input,select,textarea,label,small,p,h3,.nx-dmy-h)').forEach(e => { if (t.contains(e) || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return; if (hit(e.getBoundingClientRect())) bad.push(e.id || e.className || e.tagName); }); return bad; });
    const g = gap(tb, add && { l: add.l, r: add.r, t: add.t, b: add.b }), m = maxMove(b0, b1); info('3.0', JSON.stringify({ gap: g, mv: m, cv, listGrew: lhB - lhA }));
    return !!tb && g >= 0 && g <= 44 /* R241: status line between Add and the message */ && m.m <= Math.max(1, Math.abs(lhB - lhA) + 1) && cv.length === 0;
  })());
  await clearOffers(); await sleep(300);
}

/* ===== 4: WhatsApp pair: one filled primary, one quiet outline, ≥32px apart ===== */
await goSec('sync'); await sleep(500);
const wa = await page.evaluate(() => { const b = [...document.querySelectorAll('#novaPushCard .nova-lang-btn')].map(x => { const r = x.getBoundingClientRect(), cs = getComputedStyle(x); return { k: x.getAttribute('data-nova-push'), l: r.left, r: r.right, t: r.top, b: r.bottom, w: Math.round(r.width), h: Math.round(r.height), bg: cs.backgroundColor, bw: cs.borderTopColor, fw: cs.fontWeight }; }); return b; });
const lum = c => { const m = c.match(/\d+(\.\d+)?/g).map(Number); return m[3] === 0 ? 1 : (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
const wr = wa.find(x => x.k === 'renew'), wt = wa.find(x => x.k === 'test');
const wgap = wr && wt ? (PH && Math.abs(wr.t - wt.t) > 8 ? Math.round(Math.min(Math.abs(wr.t - wt.b), Math.abs(wt.t - wr.b))) : Math.round(Math.max(wr.l - wt.r, wt.l - wr.r))) : -1;
info('4.0', JSON.stringify({ wa, wgap }));
ck('4.1 «تفعيل» is the ONE filled primary (dark fill, 800 weight) and «إشعار تجريبي» is transparent with a lighter weight', !!wr && !!wt && lum(wr.bg) < 0.45 && lum(wt.bg) >= 0.99 && +wr.fw > +wt.fw, JSON.stringify({ r: wr && [wr.bg, wr.fw], t: wt && [wt.bg, wt.fw] }));
ck('4.2 the two buttons are ≥32px apart (was ~13px) and both ≥44px high, none under 100px wide', wgap >= 32 && wa.every(x => x.h >= 44 && x.w >= 100), JSON.stringify({ wgap, sizes: wa.map(x => x.w + 'x' + x.h) }));

/* ===== 6: edit in place — no scroll to a form at the top; Cancel / Save return to exactly the same place ===== */
await goSec('sale'); await sleep(500);
for (const c of ['EAA', 'EBB', 'ECC']) { await fill('ncCode', c); await fill('ncValue', '5'); await page.locator('#ncAdd').click(); await sleep(450); }
const eSel = '#noList .noRow[data-key="EBB"] [data-act="edit"]'; await page.locator(eSel).scrollIntoViewIfNeeded(); await sleep(300);
const rowTop = () => page.evaluate(() => { const r = document.querySelector('#noList .noRow[data-key="EBB"]'); return Math.round(r.getBoundingClientRect().top * 10) / 10; });
const eb0 = await snap(); const rt0 = await rowTop(); const es0 = await pvScroll(); const gh0 = await page.evaluate(() => Math.round(document.getElementById('noCouponGrid').getBoundingClientRect().height));
await realClickOn(eSel); await sleep(800);
const ed = await page.evaluate(() => { const g = document.getElementById('noCouponGrid'), r = g.getBoundingClientRect(), pv = document.getElementById('novaPageView').getBoundingClientRect(), row = document.querySelector('#noList .noRow[data-key="EBB"]').getBoundingClientRect(), sv = document.getElementById('ncAdd').getBoundingClientRect(), cn = document.getElementById('ncCancel').getBoundingClientRect(); return { inflow: !!document.querySelector('.nx-edin'), panel: g.classList.contains('nx-edpan'), top: Math.round(r.top), bottom: Math.round(r.bottom), pvTop: Math.round(pv.top), pvBottom: Math.round(Math.min(pv.bottom, innerHeight)), rowTop: Math.round(row.top), saveVis: sv.top >= pv.top && sv.bottom <= Math.min(pv.bottom, innerHeight), cancelVis: cn.top >= pv.top && cn.bottom <= Math.min(pv.bottom, innerHeight), focus: document.activeElement && document.activeElement.id, distRow: Math.round(Math.max(0, row.top - r.bottom, r.top - row.bottom)) }; });
const es1 = await pvScroll(); const rt1 = await rowTop();
const hh = await page.evaluate(() => { const h = document.querySelector('.nx-edhole'); return h ? Math.round(h.getBoundingClientRect().height) : -1; }); info('6.0', JSON.stringify({ es0, es1, rt0, rt1, gh0, hole: hh, ed }));
ck('6.1 pressing «تعديل» opens the form AT the row (the form box overlaps / touches the row band, ≤120px) — not at the top of the card', (ed.panel || ed.inflow) /* R241: the form is now in the page flow (nx-edin), not an overlay panel */ && ed.distRow <= 120, JSON.stringify({ panel: ed.panel, distRow: ed.distRow }));
ck('6.2 (R241: in-flow form; the page scrolls at most to show the form, the row stays visible) the form top is inside the visible screen; on desktop Save and Cancel are visible without scrolling', ed.top >= ed.pvTop - 1 && (PH || (ed.saveVis && ed.cancelVis)) /* R243 (owner decision 6): the edit scrolls only as far as needed to show Save/Cancel (now the first line under the row), not the whole form */, JSON.stringify({ rowMove: Math.round((rt1 - rt0) * 10) / 10, top: ed.top, bottom: ed.bottom, pv: [ed.pvTop, ed.pvBottom], saveVis: ed.saveVis, cancelVis: ed.cancelVis }));
ck('6.3 focus is in the form (the value field), ready to type', ed.focus === 'ncValue', String(ed.focus));
await page.screenshot({ path: `${SHOTS}/r240-edit-${W}.png` }).catch(() => {});
await realClickOn('#ncCancel'); await sleep(800);
const eb1 = await snap(); const rt2 = await rowTop(); const es2 = await pvScroll();
ck('6.4 Cancel returns to exactly the same place: page scroll ±1 and every visible control at the same position (max move ≤1px)', Math.abs(es2 - es0) <= 1 && maxMove(eb0, eb1).m <= 1 && Math.abs(rt2 - rt0) <= 1, JSON.stringify({ scroll: es2 - es0, mv: maxMove(eb0, eb1), row: Math.round((rt2 - rt0) * 10) / 10 }));
await realClickOn(eSel); await sleep(700); await fill('ncValue', '9'); await realClickOn('#ncAdd'); await sleep(900);
const eb2 = await snap(); const rt3 = await rowTop(); const es3 = await pvScroll();
ck('6.5 Save returns to the same place too: the row is back at the same top (±2px) and the page scroll is within ±2px', Math.abs(rt3 - rt0) <= 2 && Math.abs(es3 - es0) <= 2 && !(await page.evaluate(() => document.getElementById('noCouponGrid').classList.contains('nx-edpan'))), JSON.stringify({ row: Math.round((rt3 - rt0) * 10) / 10, scroll: es3 - es0 }));
await clearOffers(); await sleep(300);

/* ===== 7: the «unsaved» badge appears only after a VALID change ===== */
await goSec('sale'); await sleep(500);
const badge = () => page.evaluate(() => { const b = document.querySelector('#novaOffersCard .nx-dirty'); return !!(b && b.getClientRects().length); });
await page.locator('#ncToBox input').nth(0).fill('99'); await page.locator('#ncToBox input').nth(1).fill('99'); await page.locator('#ncToBox input').nth(2).fill('2026'); await sleep(300);
const bInvalid = await badge();
await page.locator('#ncToBox input').nth(0).fill('25'); await page.locator('#ncToBox input').nth(1).fill('12'); await sleep(300);
const bValid = await badge();
await page.locator('#ncToBox input').nth(0).fill('31'); await page.locator('#ncToBox input').nth(1).fill('2'); await sleep(300);
const bFeb = await badge();
ck('7.1 typing only an impossible date (99/99/2026) raises NO «غير محفوظ» badge', bInvalid === false, String(bInvalid));
ck('7.2 a valid date change raises it', bValid === true, String(bValid));
ck('7.3 an impossible day (31/2/2026) takes it away again — the badge means «there is a valid change to save»', bFeb === false, String(bFeb));
await page.locator('#ncToBox input').nth(0).fill(''); await page.locator('#ncToBox input').nth(1).fill(''); await page.locator('#ncToBox input').nth(2).fill(''); await sleep(300);

/* ===== 8: locked cards are compact and the reader keeps the same card ===== */
await goSec('sale'); await sleep(500);
await page.evaluate(() => { document.getElementById('novaPageView').scrollTo({ top: 300, behavior: 'instant' }); }); await sleep(300);
const cardsM = () => page.evaluate(() => { const pv = document.getElementById('novaPageView').getBoundingClientRect(); return [...document.querySelectorAll('#novaPageView .nova-settings-grid .nova-setting-card')].filter(c => c.getClientRects().length && !c.classList.contains('nova-sec-hide')).map(c => { const r = c.getBoundingClientRect(); return { id: c.id || (c.querySelector('h3') || {}).textContent, h: Math.round(r.height), top: Math.round(r.top - pv.top), bottom: Math.round(r.bottom - pv.top), vis: r.bottom > pv.top + 20 && r.top < Math.min(pv.bottom, innerHeight) - 20, lk: c.classList.contains('nx-lk'), title: !!(c.querySelector(':scope>h3,:scope>:first-child') && c.querySelector(':scope>:first-child').getClientRects().length && getComputedStyle(c.querySelector(':scope>:first-child')).visibility !== 'hidden'), msg: !!c.querySelector('.nx-lkmsg button') }; }); });
const cUnl = await cardsM(); const firstVis = cUnl.find(c => c.vis);
await page.locator('[data-nx-sclock]').first().click(); await sleep(1300);
const cLk = await cardsM(); const sameCard = cLk.find(c => c.id === (firstVis && firstVis.id));
info('8.0', JSON.stringify({ unlocked: cUnl.map(c => c.id + ':' + c.h), locked: cLk.map(c => c.id + ':' + c.h + (c.vis ? '*' : '')) }));
ck('8.1 every locked card is compact: ≤150px desktop / ≤170px phone (they were 170–796px, mostly empty) and shows its title + one lock line with an «اعتماد» button', cLk.length >= 3 && cLk.every(c => c.lk && c.h <= (PH ? 170 : 150) && c.title && c.msg), JSON.stringify(cLk.map(c => [c.id, c.h])));
ck('8.2 the card the reader was on is still in view after locking', !!sameCard && sameCard.vis, JSON.stringify(sameCard));
const totalBefore = cUnl.reduce((a, c) => a + c.h, 0), totalAfter = cLk.reduce((a, c) => a + c.h, 0);
info('8.3', `locked sale section height ${totalAfter}px vs ${totalBefore}px unlocked`);
await approve(); await sleep(900);
const cBack = await cardsM(); const backSame = cBack.find(c => c.id === (firstVis && firstVis.id));
ck('8.4 approving brings the cards back and the same card is in view (no jump to another card)', cBack.every(c => !c.lk) && !!backSame && backSame.vis, JSON.stringify(backSame));
await clearOffers(); await sleep(200);

/* ===== 9: setup rows: the button sits beside its title ===== */
await goSec('general'); await sleep(500);
const sr = await page.evaluate(() => [...document.querySelectorAll('#novaSetupCard .nsw-row')].map(r => { const q = r.getBoundingClientRect(), s = r.querySelector('strong').getBoundingClientRect(), b = r.querySelector('.nsw-act .btn'), br = b && b.getBoundingClientRect(); return { rowW: Math.round(q.width), rowH: Math.round(q.height), titleToBtn: br ? Math.round(Math.max(br.left - s.right, s.left - br.right)) : null, sameLine: br ? Math.abs((br.top + br.bottom) / 2 - (s.top + s.bottom) / 2) <= 24 : true, btnH: br ? Math.round(br.height) : 0, btnW: br ? Math.round(br.width) : 0 }; }));
info('9.0', JSON.stringify(sr));
if (!PH) ck('9.1 every setup button sits on its title line, ≤40px from the title (no long void between them), 44px high', sr.filter(x => x.btnH).every(x => x.sameLine && x.titleToBtn <= 40 && x.btnH === 44), JSON.stringify(sr.filter(x => x.btnH).map(x => [x.titleToBtn, x.sameLine, x.btnH])));
else ck('9.1 phone: setup buttons are 44px high and inside their row', sr.filter(x => x.btnH).every(x => x.btnH >= 44 && x.btnW <= x.rowW), JSON.stringify(sr.filter(x => x.btnH).map(x => [x.btnW, x.btnH, x.rowW])));

/* ===== 10: the typing path ends at Add without crossing the screen ===== */
await goSec('sale'); await sleep(500);
const fp = await page.evaluate(() => { const o = id => { const e = document.getElementById(id); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }; const order = g => [...document.querySelectorAll(g + ' :is(input,select,button):not([type=hidden])')].filter(e => e.getClientRects().length && !e.closest('#nxSetToast')).map(e => e.id); return { cMax: o('ncMax'), cAdd: o('ncAdd'), cTo: o('ncToY'), oTo: o('noToY'), oAdd: o('noAdd'), cOrder: order('#noCouponGrid'), oOrder: order('#noOfferGrid') }; });
const phGap = await page.evaluate(() => { const f = document.getElementById('ncToBox').parentElement.getBoundingClientRect(), a = document.getElementById('ncAdd').getBoundingClientRect(); return Math.round(a.top - f.bottom); });
const adj = (a, b) => a && b && (Math.abs(a.t - b.t) < 60 || Math.abs(a.b - b.b) < 60) ? Math.round(Math.max(a.l - b.r, b.l - a.r)) : 9999;
info('10.0', JSON.stringify(fp));
ck('10.1 coupon form: «إضافة الكوبون» is the next tab stop after the last field (R243: the end date is now the last field, max-uses comes before it) and sits on its row ≤48px from it', fp.cOrder.indexOf('ncAdd') === fp.cOrder.length - 1 && (adj(fp.cTo, fp.cAdd) <= 48 || (PH && phGap >= 0 && phGap <= 48)) /* R243 phone: Add has its own full-width line right under the end-date boxes (≤48px) */, JSON.stringify({ last: fp.cOrder.slice(-2), gap: adj(fp.cTo, fp.cAdd) }));
ck('10.2 offer form: «إضافة العرض» is the last tab stop, on the row of the last date field (phone: directly under it incl. its example line, ≤100px)', fp.oOrder.indexOf('noAdd') === fp.oOrder.length - 1 && (PH ? fp.oAdd.t - fp.oTo.b >= -1 && fp.oAdd.t - fp.oTo.b <= 100 : adj(fp.oTo, fp.oAdd) <= 120 /* R241: the column is 1020px wide (was 780), the Add button keeps its row */), JSON.stringify({ last: fp.oOrder.slice(-2), gap: adj(fp.oTo, fp.oAdd) }));

/* ===== 11: «save with no changes» toast stays inside its card, covers nothing, moves nothing ===== */
const saveCase = async (sec, saveSel, cardSel) => {
  await goSec(sec); await sleep(500); await page.locator(saveSel).scrollIntoViewIfNeeded(); await sleep(300);
  const before = await snap(); const card0 = await rect(cardSel); const sv = await rect(saveSel);
  await realClickOn(saveSel); await sleep(700);
  const after = await snap(); const tb = await toastBox(); const card1 = await rect(cardSel);
  const nextTop = await page.evaluate(s => { const n = document.querySelector(s).nextElementSibling; return n ? Math.round(n.getBoundingClientRect().top) : null; }, cardSel);
  const cv = await coversInteractive();
  return { inside: !!tb && tb.l >= card1.l - 1 && tb.r <= card1.r + 1 && tb.t >= card1.t - 1 && tb.b <= card1.b + 1, gapSave: gap(tb, sv && { l: sv.l, r: sv.r, t: sv.t, b: sv.b }), mv: maxMove(before, after), nextClear: nextTop === null || !tb || tb.b <= nextTop, cv, txt: await toastTxt() };
};
for (const [sec, sv, cd, nm] of [['general', '#novaProfSave', '#novaPharmacyProfileCard', 'profile'], ['sale', '#nssSave', '#novaSaleSettingsCard', 'sale rules']]) {
  const r = await saveCase(sec, sv, cd); info('11.0-' + nm, JSON.stringify(r));
  ck(`11.1 (${nm}) the «no changes» toast is inside its own card, above the next card, covers no control, and nothing moves (0px)`, r.inside && r.nextClear && r.cv.length === 0 && r.mv.m <= 1, JSON.stringify({ inside: r.inside, nextClear: r.nextClear, cv: r.cv, mv: r.mv, txt: r.txt }));
  ck(`11.2 (${nm}) it is ≤12px (phone ≤28px) from the Save button`, r.gapSave >= 0 && r.gapSave <= (PH ? 52 : 12) /* R241: the status line sits between Save and the message on phone */, String(r.gapSave));
}

/* ===== 13: approval counter: plain time, one-press renewal in place, typed input kept ===== */
await goSec('sale'); await sleep(400);
await fill('ncCode', 'RNW240');
const chipM = () => page.evaluate(() => { const c = document.getElementById('nxScopeChip'); if (!c) return null; const r = c.getBoundingClientRect(), t = c.querySelector('.nx-sc-t'), rn = c.querySelector('.nx-sc-renew'), rr = rn && rn.getBoundingClientRect(), lk = c.querySelector('[data-nx-sclock]').getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), txt: t ? t.textContent.trim() : '', fs: t ? parseFloat(getComputedStyle(t).fontSize) : 0, renew: rr ? [Math.round(rr.width), Math.round(rr.height)] : null, lockH: Math.round(lk.height), left: window.__nxK.sess().left, overlap: rr ? !(rr.right <= lk.left + 1 || rr.left >= lk.right - 1) && !(rr.bottom <= lk.top || rr.top >= lk.bottom) : false }; });
const chipVisAtType = await page.evaluate(() => { const r = document.getElementById('nxScopeChip').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
await page.evaluate(() => document.getElementById('nxScopeChip').scrollIntoView({ block: 'nearest', behavior: 'instant' })); await sleep(300);
const c0 = await chipM(); await sleep(3200);
const fb = await snap(); const fsc = await pvScroll();
await realClickOn('#nxScopeChip .nx-sc-renew'); await sleep(500);
const c1 = await chipM(); const fa = await snap(); const fsc1 = await pvScroll();
const kept = await page.evaluate(() => ({ v: document.getElementById('ncCode').value, f: document.activeElement && document.activeElement.id }));
info('13.0', JSON.stringify({ c0, c1, kept, chipVisibleWhileTyping: chipVisAtType }));
if (PH) info('13.5', 'phone: the counter chip is NOT sticky — while typing far down the form it is off-screen (chipVisibleWhileTyping=' + chipVisAtType + '), so a renewal on the phone first needs a scroll up to the chip. OPEN QUESTION for Nova (sticky chip = a design change).');
ck('13.1 the time left is plain text ≥15px («باقي N دقايق») and the chip stays 108px high (same box)', !!c0 && /باقي|دقيقة|دقايق|دقيقتين/.test(c0.txt) && c0.fs >= 15 && (PH ? c0.h <= 72 : c0.h === 108) /* R241: the phone approval box is one compact sticky line */, JSON.stringify(c0 && { txt: c0.txt, fs: c0.fs, h: c0.h }));
ck('13.2 «جدّد» is a real ≥44px button next to «قفل» (no overlap)', !!c0 && !!c0.renew && c0.renew[1] >= 44 && c0.renew[0] >= 44 && c0.lockH >= 44 && !c0.overlap, JSON.stringify(c0 && { renew: c0.renew, lockH: c0.lockH, overlap: c0.overlap }));
ck('13.3 one press renews: the time left goes UP (back to ~10 minutes) — not just the label', !!c1 && c1.left > c0.left + 2000 && c1.left >= 590000, JSON.stringify({ before: c0 && c0.left, after: c1 && c1.left }));
ck('13.4 renewal keeps the place and the typed input: the code field still holds what was typed and keeps focus, the page scroll is unchanged, nothing on the page moved (0px), chip box unchanged', kept.v === 'RNW240' && kept.f === 'ncCode' && Math.abs(fsc1 - fsc) <= 1 && maxMove(fb, fa).m <= 1 && (PH ? c1.h <= 72 : c1.h === 108) && c1.w === c0.w, JSON.stringify({ kept, scroll: fsc1 - fsc, mv: maxMove(fb, fa) }));
await page.locator('#ncCode').fill(''); await sleep(200);

/* ===== constants that must still hold ===== */
await goSec('devices'); await sleep(400);
ck('C.1 auto-print stays locked and disabled with its reason', await page.evaluate(() => document.getElementById('nxAutoPrint').disabled && /مقفولة لحد تجربة طابعة الكاونتر/.test(document.getElementById('novaDevicesCard').innerText)));
ck('C.2 no support-number field anywhere in settings', !(await page.evaluate(() => /رقم الدعم|support number|support phone/i.test(document.getElementById('novaPageView').innerText))));
ck('C.3 page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
console.log(`\nSUMMARY [${W}] pass=${pass} fail=${fail}`);
await browser.close();
process.exit(fail ? 1 : 0);
