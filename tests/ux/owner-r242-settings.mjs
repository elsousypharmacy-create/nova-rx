/* R242 — Settings screen acceptance (fast-cashier criterion, member 1 of 4; Nova's verdict on R241: 8.8 unchanged → target 9; the 7 items at once): real mouse, one run per width (FB_W/FB_H), preview only. Every movement number is measured by element identity (snapshot of each visible control/row/heading), never assumed.
   SHOTS=<dir> NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r242-settings.mjs */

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
const shot = async n => { try { await page.screenshot({ path: `${SHOTS}/r242-${n}-${W}.png` }); } catch (e) {} };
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
await page.evaluate(`
window.__snap2=()=>{const pv=document.getElementById('novaPageView'),o={},u=window.__u=window.__u||new WeakMap();window.__uid=window.__uid||0;
 document.querySelectorAll('#novaPageView :is(button,a[href],input,select,textarea,h2,h3,label,.noRow,.nx-fslot,.nova-setting-card,.nx-apv-row)').forEach(e=>{if(e.closest('#nxSetToast'))return;const r=e.getBoundingClientRect();if(!r.width||!r.height)return;if(!u.has(e))u.set(e,++window.__uid);o[u.get(e)]={n:(e.id||e.className||e.tagName).toString().slice(0,30),r:[r.left,r.top,r.width,r.height]}});
 o.sc={n:'scroll',r:[0,pv.scrollTop,0,0]};return o};
window.__mv=(a,b)=>{let m=0,who='';for(const k in a){if(!b[k])continue;const x=a[k].r,y=b[k].r;const d=k==='sc'?Math.abs(x[1]-y[1]):Math.max(Math.abs(x[0]-y[0]),Math.abs(x[1]-y[1]),Math.abs(x[2]-y[2]),Math.abs(x[3]-y[3]));if(d>m){m=d;who=a[k].n}}return {m:Math.round(m*10)/10,who}};`);
const S2 = () => page.evaluate(() => window.__snap2()); const MV = (a, b) => page.evaluate(([a, b]) => window.__mv(a, b), [a, b]);
const mvAfter = async (act, wait = 700) => { const a = await S2(); await act(); await sleep(wait); const b = await S2(); return MV(a, b); };
const hit = async sel => { const r = await page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return { ok: !!t && (t === e || e.contains(t)), who: t ? (t.id || t.className || t.tagName).toString().slice(0, 40) : '' }; }, sel); return r; };
const rowsInfo = () => page.evaluate(() => [...document.querySelectorAll('#noList .noRow')].map(r => { const n = r.firstElementChild, rr = r.getBoundingClientRect(), nb = n.getBoundingClientRect(), a = r.querySelector('.noActs').getBoundingClientRect(), rtl = getComputedStyle(r).direction === 'rtl'; const rg = document.createRange(); rg.selectNodeContents(n); const tb = rg.getBoundingClientRect(); return { k: r.dataset.key, h: Math.round(rr.height), clip: n.scrollWidth > n.clientWidth + 1, ell: getComputedStyle(n).textOverflow === 'ellipsis', title: (n.getAttribute('title') || '').length > 0, pl: Math.round(nb.left - rr.left), pr: Math.round(rr.right - nb.right), gap: Math.round(rtl ? tb.left - a.right : a.left - tb.right), inside: tb.left >= rr.left - 0.5 && tb.right <= rr.right + 0.5 }; }));
const sc = async k => { await goSec(k); await sleep(400); };
const pvTop = () => page.evaluate(() => Math.round(document.getElementById('novaPageView').getBoundingClientRect().top));
await approve(); await sleep(400); await clearOffers(); await sleep(200);

/* ---------- 1: EVERY locked card is a compact row ---------- */
await page.evaluate(() => window.novaApprovers.add('د. اختبار', 'هاني فتحي', true)); await sleep(300);
const lkAll = []; 
for (const k of ['general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about']) {
  await sc(k); if (!(await vis('[data-nx-sclock]'))) continue; await page.locator('[data-nx-sclock]').first().click(); await sleep(1300);
  const cards = await page.evaluate(() => [...document.querySelectorAll('#novaPageView .nova-settings-grid > .nx-lk')].filter(c => c.getClientRects().length).map(c => { const r = c.getBoundingClientRect(), t = c.querySelector('h2,h3,h4'), m = c.querySelector('.nx-lkmsg>div'); const gapBar = t && m ? Math.round(m.getBoundingClientRect().top - t.getBoundingClientRect().bottom) : 0; return { id: c.id || '?', H: Math.round(r.height), gapBar }; }));
  cards.forEach(c => lkAll.push(k + ':' + c.id + '=' + c.H + '/gap' + c.gapBar));
  const bad = cards.filter(c => c.H > 96 || c.gapBar > 24);
  ck('1.1 ' + k + ': every locked card ≤96px and lock bar ≤24px under its title' + (k === 'devices' ? ' (devices needs no approval: nothing locked is also right)' : ''), (cards.length > 0 || k === 'devices') && bad.length === 0, cards.map(c => c.id + ':' + c.H + '/' + c.gapBar).join(' '));
  await approve(); await sleep(500);
}
const setupH = await (async () => { await sc('general'); await page.locator('[data-nx-sclock]').first().click(); await sleep(1300); return page.evaluate(() => { const c = document.getElementById('novaSetupCard'); return c ? Math.round(c.getBoundingClientRect().height) : -1; }); })();
ck('1.2 «ابدأ هنا: تجهيز الصيدلية» locked card height', setupH > 0 && setupH <= 96, setupH + 'px (was 443)');
await approve(); await sleep(500); await shot('1-locked');

/* ---------- 3: row names never clipped ---------- */
await sc('sale');
for (const [c, v] of [['LONGCODE2026SUMMER', '15'], ['SUMMER2026XY', '10'], ['ACTIVE1', '5'], ['STOP1', '15']]) { await fill('ncCode', c); await fill('ncValue', v); await page.locator('#ncAdd').click(); await sleep(450); }
const ii = page.locator('#ncToBox input');
for (const c of ['OLDONE', 'OLDSTOP']) { await fill('ncCode', c); await fill('ncValue', '5'); await ii.nth(0).fill('1'); await ii.nth(1).fill('1'); await ii.nth(2).fill('2020'); await page.locator('#ncAdd').click(); await sleep(450); }
await press('#noList .noRow[data-key="STOP1"] [data-act="stop"]'); await sleep(500);
await press('#noList .noRow[data-key="OLDSTOP"] [data-act="stop"]'); await sleep(500);
let R = await rowsInfo();
ck('3.1 every row name: full text visible or cleanly cut with dots + full title; padding ≥8px both sides; inside the row', R.length >= 6 && R.every(r => (!r.clip || (r.ell && r.title)) && r.pl >= 8 && r.pr >= 8 && r.inside), R.map(r => r.k + ':' + r.pl + '/' + r.pr + (r.clip ? '/cut' : '')).join(' '));
/* a long Arabic + Latin offer name on the offers list */
await page.evaluate(() => { window.novaOffers.addOffer({ type: 'pct', items: '1234567890123', pct: 10, name: 'عرض مسكنات وأدوية البرد والإنفلونزا للكبار والأطفال PANADOL-EXTRA-LONG-NAME-2026 اشتري 1 وخد 1' }); });
await sleep(400);
R = await rowsInfo();
ck('3.2 after a long Arabic+Latin name is added, no letter is clipped (wrap / dots + title)', R.every(r => (!r.clip || (r.ell && r.title)) && r.inside), R.filter(r => r.clip).map(r => r.k + ' cut').join(' ') || 'all complete');

/* ---------- 5: buttons beside the name in every state ---------- */
R = await rowsInfo();
const bystate = R.filter(r => ['SUMMER2026XY', 'ACTIVE1', 'STOP1', 'OLDONE', 'OLDSTOP'].includes(r.k));
if (!PH) ck('5.1 edit/delete within ~200px of the name end — active, stopped, expired, stopped+expired', bystate.length === 5 && bystate.every(r => r.gap >= 0 && r.gap <= 200), bystate.map(r => r.k + '=' + r.gap).join(' '));
else info('5.1 phone: the buttons are on their own line under the name (name / badges / buttons), so the horizontal gap does not apply', bystate.map(r => r.k + ':h' + r.h).join(' '));
ck('5.2 row band height ≤ 72 (one band)', R.every(r => r.h <= 72 || PH), R.map(r => r.h).join('/'));
await shot('5-rows');

/* ---------- 4: edit in the flow, no hole ---------- */
const edScenario = async (mode) => {
  await page.evaluate(m => { const pv = document.getElementById('novaPageView'); const r = document.querySelector('#noList .noRow[data-key="ACTIVE1"]'); r.scrollIntoView({ block: m === 'deep' ? 'end' : 'center', behavior: 'instant' }); }, mode); await sleep(450);
  const a0 = await S2(); const pre = await page.evaluate(() => { const r = document.querySelector('#noList .noRow[data-key="ACTIVE1"]'); return { top: Math.round(r.getBoundingClientRect().top), sc: document.getElementById('novaPageView').scrollTop }; });
  const b = await page.locator('#noList .noRow[data-key="ACTIVE1"] [data-act="edit"]').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await sleep(900);
  const op = await page.evaluate(() => { const r = document.querySelector('#noList .noRow[data-key="ACTIVE1"]'), f = document.getElementById('noCouponGrid'), sv = document.getElementById('ncAdd').getBoundingClientRect(), cn = document.getElementById('ncCancel').getBoundingClientRect(); const holes = [...document.querySelectorAll('.nx-edhole')].map(h => Math.round(h.getBoundingClientRect().height)); const pv = document.getElementById('novaPageView').getBoundingClientRect(); return { row: Math.round(r.getBoundingClientRect().top), saveB: Math.round(sv.bottom), cancelB: Math.round(cn.bottom), holes, vh: innerHeight, pvb: Math.round(pv.bottom), formTop: Math.round(f.getBoundingClientRect().top), rowB: Math.round(r.getBoundingClientRect().bottom) }; });
  const lim = Math.min(op.vh, op.pvb) - (PH ? 60 : 0);
  ck('4.1 [' + mode + '] edit opens: void ≤24px, the edited row stays on screen, Save/Cancel visible inside the page area without the user scrolling (phone: the single-column form is taller than the screen, so only void + row are required)', Math.max(0, ...op.holes) <= 24 && op.row > 0 && op.rowB < op.pvb && (PH || (op.saveB <= op.pvb && op.cancelB <= op.pvb)) && op.saveB > 0, JSON.stringify({ rowMove: op.row - pre.top, holes: op.holes, saveB: op.saveB, pvBottom: op.pvb, vh: op.vh, formTop: op.formTop }));
  await page.locator('#ncCancel').click(); await sleep(900);
  const c = await page.evaluate(() => { const r = document.querySelector('#noList .noRow[data-key="ACTIVE1"]'); return { top: Math.round(r.getBoundingClientRect().top), sc: document.getElementById('novaPageView').scrollTop, hole: document.querySelectorAll('.nx-edhole').length }; });
  ck('4.2 [' + mode + '] real Cancel returns the row and the page to the same place (≤2px)', Math.abs(c.top - pre.top) <= 2 && Math.abs(c.sc - pre.sc) <= 2 && c.hole === 0, JSON.stringify({ rowMove: c.top - pre.top, scrollMove: c.sc - pre.sc }));
  const b2 = await page.locator('#noList .noRow[data-key="ACTIVE1"] [data-act="edit"]').boundingBox(); await page.mouse.click(b2.x + b2.width / 2, b2.y + b2.height / 2); await sleep(800);
  await page.locator('#ncValue').fill('7'); await page.locator('#ncAdd').click(); await sleep(1000);
  const s = await page.evaluate(() => { const r = document.querySelector('#noList .noRow[data-key="ACTIVE1"]'); return { top: Math.round(r.getBoundingClientRect().top), sc: document.getElementById('novaPageView').scrollTop, txt: r.firstElementChild.textContent }; });
  ck('4.3 [' + mode + '] real Save returns the row to the same place on screen (≤2px) with the new value', Math.abs(s.top - pre.top) <= 2 && /7/.test(s.txt), JSON.stringify({ rowMove: s.top - pre.top, scrollMove: s.sc - pre.sc, txt: s.txt.slice(0, 20) }));
  await fill('ncValue', '0').catch(() => {});
};
await edScenario('center'); await edScenario('deep'); await shot('4-edit');

/* ---------- 2: toasts — 0px and 0 scroll ---------- */
await sc('sale'); await page.evaluate(() => document.querySelector('#noList').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(300);
const ST = { show: 0 };
const di = page.locator('#ncToBox input'); await di.nth(0).fill('99'); await di.nth(1).fill('99'); await di.nth(2).fill('2026'); await page.locator('#ncAdd').scrollIntoViewIfNeeded(); await sleep(400);
let m = await mvAfter(async () => { const b = await page.locator('#ncAdd').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); }, 800);
ck('2.1 coupon date error (99/99/2026): nothing moves, scroll unchanged', m.m <= 1, JSON.stringify(m));
m = await mvAfter(async () => { await page.keyboard.press('Escape'); const x = page.locator('#nxSetToast .nx-st-x'); if (await x.count()) await x.first().click(); }, 700);
ck('2.2 closing the date-error toast moves nothing', m.m <= 1, JSON.stringify(m));
await page.evaluate(() => document.querySelector('#noList').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(300);
m = await mvAfter(async () => { const b = await page.locator('#noList .noRow[data-key="SUMMER2026XY"] [data-act="delete"]').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); }, 800);
ck('2.3 delete a row: rows/controls around it do not move (its place is kept), scroll unchanged', m.m <= 1, JSON.stringify(m));
const tb = await page.evaluate(() => { const t = document.getElementById('nxSetToast'); return !!t; });
/* R244 (Nova 8.5 item 2): the kept dashed place is gone — the list closes onto real rows and the card below the offers list stays exactly still (the page scroll gives the height back); undo keeps the same line */
const belowTop = () => page.evaluate(() => { const c = document.getElementById('novaOffersCard'); let n = c.nextElementSibling; while (n && !n.getClientRects().length) n = n.nextElementSibling; return n ? n.getBoundingClientRect().top : c.getBoundingClientRect().bottom; });
const bt0 = await belowTop();
m = await mvAfter(async () => { const x = page.locator('#nxSetToast .nx-st-x'); if (await x.count()) await x.first().click(); }, 700);
const bt1 = await belowTop();
ck('2.4 closing the delete toast (×): the element below the closed place moves 0px', Math.abs(bt1 - bt0) <= 1, 'below Δ ' + Math.abs(bt1 - bt0) + 'px');
const ghost = await page.evaluate(() => ({ has: !!document.querySelector('.nx-ghost') }));
ck('2.5 no dashed leftover place remains after the close (list closes onto real rows)', !ghost.has, JSON.stringify(ghost));
m = await mvAfter(async () => { await page.keyboard.press('Control+z'); }, 900);
const bt2 = await belowTop();
ck('2.6 undo (Ctrl+Z) of the delete: the element below stays still too (row returns to its own line)', Math.abs(bt2 - bt1) <= 1, 'below Δ ' + Math.abs(bt2 - bt1) + 'px');
/* save / no change on the pharmacy card */
await sc('general');
m = await mvAfter(async () => { await page.locator('#novaProfSave').scrollIntoViewIfNeeded(); await page.locator('#novaProfSave').click(); }, 900);
/* scrollIntoView above is part of the test set-up: measure again from the settled state */
const a0 = await S2(); await page.locator('#novaProfSave').click(); await sleep(900); const a1 = await S2(); m = await MV(a0, a1);
ck('2.7 pharmacy card: save with no change — the language card below and everything else 0px, scroll 0', m.m <= 1, JSON.stringify(m));
await page.locator('#novaProfPhone').fill('123').catch(() => {}); await page.locator('#novaProfSave').scrollIntoViewIfNeeded(); await sleep(400);
m = await mvAfter(async () => { const b = await page.locator('#novaProfSave').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); }, 900);
ck('2.8 pharmacy card: save with a bad phone — 0px movement', m.m <= 1, JSON.stringify(m));
await sc('sale'); await page.evaluate(() => document.querySelector('#noList').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(300);
/* ---------- 6: the undo confirmation never covers row buttons ---------- */
await page.evaluate(() => document.querySelector('#noList').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(300);
{ const b = await page.locator('#noList .noRow[data-key="STOP1"] [data-act="delete"]').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await sleep(700);
  await page.locator('#nxSetToast .nx-st-u').click(); await sleep(250);
  const cf = await page.evaluate(() => { const t = document.getElementById('nxSetToast'); if (!t) return null; const r = t.getBoundingClientRect(), bad = []; const pvr = document.getElementById('novaPageView').getBoundingClientRect(); document.querySelectorAll('#noList button').forEach(x => { const q = x.getBoundingClientRect(); const cy = (q.top + q.bottom) / 2; if (cy < pvr.top || cy > pvr.bottom) return; if (q.width && q.right > r.left && q.left < r.right && q.bottom > r.top && q.top < r.bottom) bad.push(x.textContent.trim()); }); return { txt: t.textContent.replace(/\s+/g, ' ').trim().slice(0, 40), cover: bad, box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], side: t.classList.contains('nx-st-side') }; });
  ck('6.1 the «undone» confirmation is visible, is not the floating side note, and covers no row button', !!cf && /تم التراجع|Undone/.test(cf.txt) && !cf.side && cf.cover.length === 0, JSON.stringify(cf));
  const d1 = await hit('#noList .noRow[data-key="ACTIVE1"] [data-act="delete"]'), e1 = await hit('#noList .noRow[data-key="ACTIVE1"] [data-act="edit"]');
  ck('6.2 right after the undo the row delete and edit buttons are the element under their centre (clickable now)', d1 && d1.ok && e1 && e1.ok, JSON.stringify([d1, e1]));
  const b3 = await page.locator('#noList .noRow[data-key="ACTIVE1"] [data-act="delete"]').boundingBox(); await page.mouse.click(b3.x + b3.width / 2, b3.y + b3.height / 2); await sleep(700);
  ck('6.3 an immediate real delete press works (new undo bar appears)', await vis('#nxSetToast .nx-st-u'), await toastTxt());
  await page.keyboard.press('Control+z'); await sleep(500);
  { const a = await S2(); await sleep(9500); const nt = await nToast(); const a2 = await S2(); const m2 = await MV(a, a2);
    ck('2.9 the confirmation goes away by itself: nothing moves, scroll unchanged (the delete-undo bar itself has no timer by Nova\'s decision)', nt === 0 && m2.m <= 1, 'toasts=' + nt + ' ' + JSON.stringify(m2)); } }

/* ---------- 7: details ---------- */
await sc('general');
const sv = await rect('#novaProfSave');
ck('7.1 «حفظ بيانات الصيدلية» has a reasonable width' + (PH ? ' (phone: full width allowed)' : ' (≤480px)'), PH ? sv.r - sv.l >= 200 : (sv.r - sv.l <= 480 && sv.r - sv.l >= 200), Math.round(sv.r - sv.l) + 'px (was 734 at desktop; R238 constant 440)');
await sc('sale');
const ad = await page.evaluate(() => { const g = id => { const b = document.getElementById(id).getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; }; const rtl = getComputedStyle(document.getElementById('ncAdd')).direction === 'rtl'; return { c: g('ncAdd'), cm: g('ncToY') /* R243: max-uses moved before the end date; the last field is the end date's year box */, o: g('noAdd'), oy: g('noToY'), rtl }; });
const hg = (a, f, rtl) => Math.round(rtl ? f.l - a.r : a.l - f.r);
if (!PH) { const g1 = hg(ad.c, ad.cm, ad.rtl), g2 = hg(ad.o, ad.oy, ad.rtl), v1 = Math.abs(ad.c.t - ad.cm.t), v2 = Math.abs(ad.o.t - ad.oy.t);
  ck('7.2 «إضافة الكوبون» / «إضافة العرض» sit right beside the last field (gap ≤24px)', g1 >= 0 && g1 <= 24 && g2 >= 0 && g2 <= 24, 'coupon gap ' + g1 + ' / v ' + v1 + ' · offer gap ' + g2 + ' / v ' + v2); }
else info('7.2 phone: single column — Add follows the last field in the flow', JSON.stringify(ad.c));
await sc('devices');
const dg = await page.evaluate(() => [...document.querySelectorAll('#novaDevicesCard .nx-dv-ul li')].map(li => { const a = li.children[0], p = li.children[1]; const rtl = getComputedStyle(li).direction === 'rtl'; const rg = document.createRange(); rg.selectNodeContents(a); const tb = rg.getBoundingClientRect(), pb = p.getBoundingClientRect(); return Math.round(Math.hypot(Math.max(0, tb.left - pb.right, pb.left - tb.right), Math.max(0, tb.top - pb.bottom, pb.top - tb.bottom))); }));
ck('7.3 device status pills sit next to the device name (gap ≤24px for every device)', dg.length >= 4 && dg.every(g => g >= 0 && g <= 24), dg.join('/'));
/* phone: the sticky approval line never stands over the edited/scrolled row */
if (PH) {
  await sc('sale'); await page.evaluate(() => { const r = document.querySelector('#noList .noRow[data-key="ACTIVE1"]'); r.scrollIntoView({ block: 'start', behavior: 'instant' }); }); await sleep(400);
  const b = await page.locator('#noList .noRow[data-key="ACTIVE1"] [data-act="edit"]').boundingBox().catch(() => null);
  if (b) { await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await sleep(900); }
  const st = await page.evaluate(() => { const bar = document.getElementById('nxSetAp'), r = document.querySelector('#noList .noRow[data-key="ACTIVE1"]'); const bb = bar ? bar.getBoundingClientRect() : { bottom: 0 }; const rb = r.getBoundingClientRect(); const e = document.elementFromPoint(rb.left + rb.width / 2, rb.top + 8); return { barB: Math.round(bb.bottom), rowTop: Math.round(rb.top), covered: rb.top < bb.bottom - 1 && !!e && bar && bar.contains(e) }; });
  ck('7.4 phone: the edited row is not left under the sticky approval line', !st.covered, JSON.stringify(st));
  await page.locator('#ncCancel').click().catch(() => {}); await sleep(600);
}
await shot('7-final');
await clearOffers(); await sleep(200);

ck('0.1 no page errors / HTTP errors during the run', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
console.log(`SUMMARY [${W}] pass=${pass} fail=${fail}`);
await browser.close(); process.exit(fail ? 1 : 0);
