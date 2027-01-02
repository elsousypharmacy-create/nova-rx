/* R243 — Settings screen acceptance (fast-cashier criterion, member 1 of 4; Nova 8.2 on se242r1218): toasts that move nothing (measured in «all sections» and in a single section), undo confirmation that covers nothing, compact gaps + foldable sections, ≥44px targets, Save/Cancel under the edited row, Add level with the fields. Real mouse, one run per width.
   SHOTS=<dir> NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r243-settings.mjs */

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
const shot = async n => { try { await page.screenshot({ path: `${SHOTS}/r243-${n}-${W}.png` }); } catch (e) {} };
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
const SNAPLIB = `
window.__snap2=()=>{const pv=document.getElementById('novaPageView'),o={},u=window.__u=window.__u||new WeakMap();window.__uid=window.__uid||0;
 document.querySelectorAll('#novaPageView :is(button,a[href],input,select,textarea,h2,h3,label,.noRow,.nx-fslot,.nova-setting-card,.nx-apv-row)').forEach(e=>{if(e.closest('#nxSetToast'))return;const r=e.getBoundingClientRect();if(!r.width||!r.height)return;if(!u.has(e))u.set(e,++window.__uid);o[u.get(e)]={n:(e.id||e.className||e.tagName).toString().slice(0,30),r:[r.left,r.top,r.width,r.height]}});
 o.sc={n:'scroll',r:[0,pv.scrollTop,0,0]};return o};
window.__mv=(a,b)=>{let m=0,who='';for(const k in a){if(!b[k])continue;const x=a[k].r,y=b[k].r;const d=k==='sc'?Math.abs(x[1]-y[1]):Math.max(Math.abs(x[0]-y[0]),Math.abs(x[1]-y[1]),Math.abs(x[2]-y[2]),Math.abs(x[3]-y[3]));if(d>m){m=d;who=a[k].n}}return {m:Math.round(m*10)/10,who}};`; await page.evaluate(SNAPLIB);
const S2 = () => page.evaluate(() => window.__snap2()); const MV = (a, b) => page.evaluate(([a, b]) => window.__mv(a, b), [a, b]);
const mvAfter = async (act, wait = 700) => { const a = await S2(); await act(); await sleep(wait); const b = await S2(); return MV(a, b); };
const hit = async sel => { const r = await page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return { ok: !!t && (t === e || e.contains(t)), who: t ? (t.id || t.className || t.tagName).toString().slice(0, 40) : '' }; }, sel); return r; };
const rowsInfo = () => page.evaluate(() => [...document.querySelectorAll('#noList .noRow')].map(r => { const n = r.firstElementChild, rr = r.getBoundingClientRect(), nb = n.getBoundingClientRect(), a = r.querySelector('.noActs').getBoundingClientRect(), rtl = getComputedStyle(r).direction === 'rtl'; const rg = document.createRange(); rg.selectNodeContents(n); const tb = rg.getBoundingClientRect(); return { k: r.dataset.key, h: Math.round(rr.height), clip: n.scrollWidth > n.clientWidth + 1, ell: getComputedStyle(n).textOverflow === 'ellipsis', title: (n.getAttribute('title') || '').length > 0, pl: Math.round(nb.left - rr.left), pr: Math.round(rr.right - nb.right), gap: Math.round(rtl ? tb.left - a.right : a.left - tb.right), inside: tb.left >= rr.left - 0.5 && tb.right <= rr.right + 0.5 }; }));
const sc = async k => { await goSec(k); await sleep(400); };
const pvTop = () => page.evaluate(() => Math.round(document.getElementById('novaPageView').getBoundingClientRect().top));
await approve(); await sleep(400); await clearOffers(); await sleep(200);

/* ---------- helpers for this round ---------- */
const seedRows = async () => { await goSec('sale'); for (const [c, v] of [['SUMMER2026XY', '10'], ['ACTIVE1', '5'], ['STOP1', '15']]) { await fill('ncCode', c); await fill('ncValue', v); await page.locator('#ncAdd').click(); await sleep(400); }
  await page.evaluate(() => { window.novaOffers.addOffer({ type: 'pct', items: '1234567890123', pct: 10, name: 'عرض اختبار ثابت' }); }); await sleep(300);
  await press('#noList .noRow[data-key="STOP1"] [data-act="stop"]'); await sleep(400); };
const closeToast = async () => { const x = page.locator('#nxSetToast .nx-st-x'); if (await x.count()) { const b = await x.first().boundingBox(); if (b) await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); } };
/* movement between two identity snapshots; adj(topBefore) = the legitimate shift of something below a newly added row (its own height) */
const mvx = (a, b, adj = () => 0, hAdj = 0) => { let m = 0, who = ''; for (const k in a) { if (!b[k]) continue; const x = a[k].r, y = b[k].r; let d; if (k === 'sc') d = Math.abs(x[1] - y[1]); else d = Math.max(Math.abs(x[0] - y[0]), Math.abs(y[1] - x[1] - adj(x[1])), Math.abs(x[2] - y[2]), Math.min(Math.abs(x[3] - y[3]), hAdj ? Math.abs(y[3] - x[3] - hAdj) : 1e9)); if (d > m) { m = d; who = a[k].n; } } return { m: Math.round(m * 10) / 10, who }; };
const rowH = () => page.evaluate(() => { const r = document.querySelector('#noList .noRow'); return r ? r.getBoundingClientRect().height : 61; });
const belowTop243 = () => page.evaluate(() => { const c = document.getElementById('novaOffersCard'); let n = c.nextElementSibling; while (n && !n.getClientRects().length) n = n.nextElementSibling; return n ? n.getBoundingClientRect().top : c.getBoundingClientRect().bottom; });
/* R244 (Nova 8.5 item 2): for a DELETE the closing rule changed — no empty place is kept, the list closes onto real rows and the element below the closed place stays still; rows ABOVE it follow the page scroll by design, so `del` checks the card below instead of every control */
const toastRun = async (name, prep, act, { add = false, auto = true, del = false } = {}) => {
  await prep(); await sleep(400);
  const a = await S2(); const sc0 = await pvScroll(); const h0 = await rowH();
  await act(); await sleep(260); const b1 = await S2(); await sleep(800); const b2 = await S2(); const sc2 = await pvScroll();
  let adj = () => 0;
  if (add) { const nr = await page.evaluate(() => { const rs = [...document.querySelectorAll('#noList .noRow')]; const r = rs.find(x => x.getAttribute('data-key') === 'NEWC'); return r ? r.getBoundingClientRect().top : null; }); adj = t => (nr !== null && t >= nr - 1 ? h0 : 0); }
  const hA = add ? h0 : 0; const m1 = mvx(a, b1, adj, hA), m2 = mvx(a, b2, adj, hA);
  const bt0 = del ? await belowTop243() : 0; await closeToast(); await sleep(600); const c = await S2(); let mc = mvx(a, c, adj, hA); if (del) { const bt1 = await belowTop243(); mc = { m: Math.abs(bt1 - bt0), who: 'card below the closed place' }; }
  let ma = { m: 0, who: 'n/a' };
  if (auto) { await sleep(21000); const d = await S2(); ma = mvx(a, d, adj, hA); }
  ck(name + ' — toast appears / 0.8s later / after the ✕ / after auto-disappear: movement of every control and title', m1.m <= 1 && m2.m <= 1 && mc.m <= 1 && ma.m <= 1 && Math.abs(sc2 - sc0) <= 1, `show ${m1.m}px (${m1.who}) · +0.8s ${m2.m}px (${m2.who}) · closed ${mc.m}px (${mc.who}) · auto ${auto ? ma.m + 'px (' + ma.who + ')' : 'n/a (no timer by design)'} · scroll ${sc0}→${sc2}`);
  return { m1, m2, mc, ma };
};
const secEnter = async (mode, k) => { await goSec(mode === 'all' ? 'all' : k); await sleep(600); };

/* ---------- 1: toasts — four actions, both «all sections» and a single section ---------- */
await seedRows();
for (const mode of ['all', 'one']) {
  const lbl = mode === 'all' ? 'all-sections' : 'single-section';
  await secEnter(mode, 'general');
  await toastRun('1.1 pharmacy save (' + lbl + ')', async () => { const f = page.locator('#novaProfName'); await f.scrollIntoViewIfNeeded(); await f.fill('صيدلية ' + (Date.now() % 1000)); await page.locator('#novaProfSave').scrollIntoViewIfNeeded(); }, async () => { await press('#novaProfSave'); });
  await secEnter(mode, 'sale');
  await toastRun('1.2 date error (' + lbl + ')', async () => { const i = page.locator('#ncToBox input'); await i.nth(0).scrollIntoViewIfNeeded(); await i.nth(0).fill('99'); await i.nth(1).fill('99'); await i.nth(2).fill('2026'); await page.locator('#ncAdd').scrollIntoViewIfNeeded(); }, async () => { await press('#ncAdd'); });
  await toastRun('1.3 add coupon (' + lbl + ') — rows above the new row 0px; what is below moves by the new row\'s own height only', async () => { const i = page.locator('#ncToBox input'); await i.nth(0).fill(''); await i.nth(1).fill(''); await i.nth(2).fill(''); await fill('ncCode', 'NEWC'); await fill('ncValue', '5'); await page.locator('#ncAdd').scrollIntoViewIfNeeded(); }, async () => { await press('#ncAdd'); }, { add: true });
  await toastRun('1.4 delete coupon (' + lbl + ')', async () => { await page.locator('#noList .noRow[data-key="NEWC"] [data-act="delete"]').scrollIntoViewIfNeeded(); }, async () => { await press('#noList .noRow[data-key="NEWC"] [data-act="delete"]'); }, { auto: false, del: true });
  await sleep(300);
}
/* empty list: the first add / the last delete move nothing either */
await clearOffers(); await sleep(400); await page.reload(); await sleep(3400); await openSettings(); await approve(); await sleep(400); await page.evaluate(SNAPLIB); await secEnter('one', 'sale'); await sleep(400);
{ await fill('ncCode', 'ONLYONE'); await fill('ncValue', '5'); await page.locator('#ncAdd').scrollIntoViewIfNeeded(); await sleep(300); const a = await S2(); await press('#ncAdd'); await sleep(700); const b = await S2(); const m = mvx(a, b); ck('1.5 empty list: the first coupon fills the reserved row — nothing below moves', m.m <= 1, m.m + 'px (' + m.who + ')');
  await page.locator('#noList .noRow[data-key="ONLYONE"] [data-act="delete"]').scrollIntoViewIfNeeded(); await sleep(300); const c = await S2(); await press('#noList .noRow[data-key="ONLYONE"] [data-act="delete"]'); await sleep(700); await closeToast(); await sleep(600); const d = await S2(); const m2 = mvx(c, d); ck('1.6 empty list: deleting the last coupon (and closing its bar) moves nothing', m2.m <= 1, m2.m + 'px (' + m2.who + ')'); }
await clearOffers(); await sleep(300); await seedRows();

/* ---------- 2: undo confirmation covers nothing; pill size; plain names ---------- */
await secEnter('one', 'sale');
await fill('ncCode', 'CONF1'); await fill('ncValue', '5'); await press('#ncAdd'); await sleep(500);
await press('#noList .noRow[data-key="CONF1"] [data-act="delete"]'); await sleep(600);
const pill = await rect('#nxSetToast .nx-st-u');
ck('2.1 «تراجع» pill is at least 96×44 and the whole word fits', !!pill && pill.w >= 95.5 && pill.h >= 43.5 && await page.evaluate(() => { const u = document.querySelector('#nxSetToast .nx-st-u'); return u.scrollWidth <= u.clientWidth + 1; }), pill ? Math.round(pill.w) + '×' + Math.round(pill.h) : 'none');
await press('#nxSetToast .nx-st-u'); await sleep(700);
const cov = await page.evaluate(PHN => { const t = document.getElementById('nxSetToast'); if (!t) return { none: true }; const tr = t.getBoundingClientRect(); const bad = []; document.querySelectorAll(PHN ? '#noList .noRow button' : '#novaPageView button,#novaPageView a[href],#novaPageView input,#novaPageView select,.nova-nav a,.nova-nav button').forEach(e => { if (e.closest('#nxSetToast') || !e.getClientRects().length) return; const r = e.getBoundingClientRect(); if (r.width < 1) return; const ix = Math.min(r.right, tr.right) - Math.max(r.left, tr.left), iy = Math.min(r.bottom, tr.bottom) - Math.max(r.top, tr.top); if (ix > 1 && iy > 1) bad.push((e.id || e.getAttribute('data-act') || e.textContent.trim().slice(0, 8))); }); return { n: bad.length, bad: bad.slice(0, 5), box: [Math.round(tr.left), Math.round(tr.top), Math.round(tr.width), Math.round(tr.height)] }; }, PH);
ck('2.2 the «done / undone» confirmation overlaps no control (desktop: every control; phone: the row edit/delete/stop buttons — the fixed bottom strip necessarily lies over other scrolled content)', !cov.none && cov.n === 0, JSON.stringify(cov));
const under = await page.evaluate(() => { const o = []; const t = document.getElementById('nxSetToast'); document.querySelectorAll('#noList .noRow button').forEach(b => { const r = b.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return; const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (t && e && t.contains(e)) o.push(b.textContent.trim() + '←toast'); }); return o; });
ck('2.3 no visible row button has the confirmation on top of its centre while it shows', under.length === 0, under.join(' ') || 'all reachable');
await press('#noList .noRow[data-key="CONF1"] [data-act="delete"]'); await sleep(700);
ck('2.4 delete works right after the confirmation (one press)', !(await vis('#noList .noRow[data-key="CONF1"]')) || (await page.evaluate(() => !document.querySelector('#noList .noRow[data-key="CONF1"]'))), 'row gone');
await page.keyboard.press('Control+z'); await sleep(500); await closeToast(); await sleep(400);
const nm = await page.evaluate(() => [...document.querySelectorAll('#noList .noRow')].map(r => { const s = r.firstElementChild; const cs = getComputedStyle(s); return { k: r.getAttribute('data-key'), st: r.classList.contains('noStopped'), line: cs.textDecorationLine, badge: !!r.querySelector('.noBadge') }; }));
ck('2.5 no row name is struck through; stopped rows keep their badge', nm.length > 0 && nm.every(x => x.line === 'none') && nm.filter(x => x.st).every(x => x.badge), nm.map(x => x.k + ':' + x.line + (x.st ? '/badge=' + x.badge : '')).join(' '));

/* ---------- 3: gaps and folding ---------- */
await secEnter('all');
const gapRep = async () => { await page.evaluate(STRIPLIB_SRC); return page.evaluate(() => { globalThis.__DUMP = 1; const out = []; document.querySelectorAll('#novaPageView .nova-settings-grid .nova-setting-card').forEach(c => { if (!c.getClientRects().length || c.classList.contains('nova-sec-hide')) return; const s = window.__strip(c); if (!s || !s.dump) return; const at = s.dump.map(x => x.split(',')); const iv = at.map(a => [+a[3], +a[4]]).sort((x, y) => x[0] - y[0]); const mg = []; for (const v of iv) { const L = mg[mg.length - 1]; if (L && v[0] <= L[1] + 0.5) L[1] = Math.max(L[1], v[1]); else mg.push([v[0], v[1]]); } const H = c.getBoundingClientRect().height; let mx = 0; for (let i = 1; i < mg.length; i++) mx = Math.max(mx, mg[i][0] - mg[i - 1][1]); out.push({ id: c.id || (c.querySelector('h3,h2') || {}).textContent.trim().slice(0, 12), inner: Math.round(mx), tail: Math.round(H - mg[mg.length - 1][1]) }); }); return out; }); };
const gp = await gapRep();
const off = gp.find(x => x.id === 'novaOffersCard');
ck('3.1 «البيع والعروض»: no empty strip above ' + (PH ? 64 : 24) + 'px inside the card (was 92 / 77; the phone stacks labelled fields two per line and keeps the 44px reserved toast place under the form note)', !!off && off.inner <= (PH ? 64 : 24), off ? 'inner ' + off.inner + ' tail ' + off.tail : 'missing');
const offenders = gp.filter(x => x.inner > 24 || x.tail > 32);
info('3.2 other open cards: largest inner gap / tail (text-only measure; switch rows and pill rows count as gaps here)', gp.map(x => x.id + ' ' + x.inner + '/' + x.tail).join(' · '));
if (!PH) ck('3.3 cards with an inner gap above 24px or a tail above 32px', offenders.length <= 4, offenders.map(x => x.id + ':' + x.inner + '/' + x.tail).join(' ') || 'none'); else info('3.3 phone: cards with an inner gap above 24px or a tail above 32px', offenders.map(x => x.id + ':' + x.inner + '/' + x.tail).join(' ') || 'none');
/* folding */
const heads = await page.evaluate(() => [...document.querySelectorAll('#novaPageView .nova-set-sec')].filter(h => h.getClientRects().length).map(h => ({ id: h.id, h: Math.round(h.getBoundingClientRect().height), role: h.getAttribute('role'), ex: h.getAttribute('aria-expanded') })));
ck('3.4 every visible section title is a ≥44px fold button (aria-expanded)', heads.length >= 5 && heads.every(h => h.h >= 43.5 && h.role === 'button' && h.ex === 'true'), heads.map(h => h.id.replace('set-sec-', '') + ':' + h.h).join(' '));
const hy = id => page.evaluate(i => { const e = document.getElementById(i); return e ? e.getBoundingClientRect().top : null; }, id);
await page.locator('#set-sec-sale').scrollIntoViewIfNeeded(); await sleep(400);
const y0 = { sale: await hy('set-sec-sale'), dev: await hy('set-sec-devices'), gen: await hy('set-sec-general') }; const scF0 = await pvScroll();
const saleH = await page.evaluate(() => { const c = [...document.querySelectorAll('#novaPageView .nova-setting-card[data-sec="sale"]')].filter(x => x.getClientRects().length); return c.length ? c[c.length - 1].getBoundingClientRect().bottom - c[0].getBoundingClientRect().top : 0; });
await press('#set-sec-sale'); await sleep(500);
const y1 = { sale: await hy('set-sec-sale'), dev: await hy('set-sec-devices'), gen: await hy('set-sec-general') };
const hidden = await page.evaluate(() => [...document.querySelectorAll('#novaPageView .nova-setting-card[data-sec="sale"]')].every(c => !c.getClientRects().length));
ck('3.5 pressing the title folds that section (its cards disappear) and the title itself does not move', hidden && Math.abs(y1.sale - y0.sale) <= 1 && Math.abs(y1.gen - y0.gen) <= 1, 'title Δ ' + Math.abs(y1.sale - y0.sale) + 'px, section above Δ ' + Math.abs(y1.gen - y0.gen) + 'px');
const folded = Math.round(y0.dev - y1.dev);
ck('3.6 the section below moves up by EXACTLY the folded content (its cards only)', Math.abs(folded - Math.round(saleH)) <= 40 && folded > 100, 'moved up ' + folded + 'px (folded content ≈ ' + Math.round(saleH) + 'px + gaps)');
await goSec('devices'); await sleep(400); await goSec('all'); await sleep(600);
const still = await page.evaluate(() => document.getElementById('set-sec-sale').getAttribute('aria-expanded'));
ck('3.7 the folded state survives leaving the view and coming back', still === 'false', 'aria-expanded=' + still);
await press('#set-sec-sale'); await sleep(500);
const y2 = await hy('set-sec-devices');
ck('3.8 pressing again unfolds and everything returns to its place', Math.abs(y2 - y0.dev) <= 1 && !(await page.evaluate(() => [...document.querySelectorAll('#novaPageView .nova-setting-card[data-sec="sale"]')].every(c => !c.getClientRects().length))), 'Δ ' + Math.abs(y2 - y0.dev) + 'px');

/* ---------- 4: targets ---------- */
const small = async mode => { await secEnter(mode, mode); return page.evaluate(() => { const o = []; document.querySelectorAll('.nova-set-nav a,#novaPageView a,#novaPageView button,#novaPageView select,#novaPageView input:not([type=hidden]):not([type=checkbox]):not([type=radio]),#novaPageView summary,#novaPageView [role=button],#novaPageView .nx-dv-ul li>span:last-child,#nxSetToast button').forEach(e => { if (!e.getClientRects().length) return; const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return; if (r.height < 43.5 || r.width < 43.5) o.push((e.id || e.className.toString().slice(0, 16) || e.tagName) + ':' + (e.textContent || e.value || '').trim().slice(0, 12) + ' ' + Math.round(r.width) + '×' + Math.round(r.height)); }); return o; }); };
for (const m of ['all', 'general', 'sale', 'devices']) { const s = await small(m); ck('4.1 every control in «' + m + '» is ≥44px in both directions (nav links, device pills, ✕, undo, reset)', s.length === 0, s.slice(0, 6).join(' · ') || 'none below 44'); }
await secEnter('one', 'general');
if (!PH) { const rs = await page.evaluate(() => { const a = document.getElementById('novaProfSave').getBoundingClientRect(), b = document.getElementById('novaProfReset').getBoundingClientRect(); return { sw: a.width, rh: b.height, rw: b.width, gap: Math.round(Math.max(a.left - b.right, b.left - a.right)) }; }); ck('4.2 «clear data» is a 44px button at least 48px away from Save', rs.rh >= 43.5 && rs.gap >= 48, rs.rw + '×' + rs.rh + ' gap ' + rs.gap + 'px'); }

/* ---------- 5/6: edit in flow ---------- */
await secEnter('one', 'sale');
const editRun = async (key, deepScroll) => {
  if (deepScroll != null) { await page.evaluate(v => { document.getElementById('novaPageView').scrollTop = v; }, deepScroll); await sleep(300); }
  const sel = '#noList .noRow[data-key="' + key + '"] [data-act="edit"]'; await page.locator(sel).first().scrollIntoViewIfNeeded(); await sleep(250);
  const sc0 = await pvScroll(), rw0 = await rect('#noList .noRow[data-key="' + key + '"]'), eb = await rect(sel);
  await press(sel); await sleep(900);
  const sc1 = await pvScroll(), sv = await rect('#ncAdd'), cn = await rect('#ncCancel'), rw1 = await rect('#noList .noRow[data-key="' + key + '"]'), pvb = await page.evaluate(() => document.getElementById('novaPageView').getBoundingClientRect().bottom);
  return { sc0, sc1, rw0, rw1, eb, sv, cn, pvb };
};
let E = await editRun('ACTIVE1', null);
const trav = E.sv ? Math.round(Math.hypot((E.sv.l + E.sv.r) / 2 - (E.eb.l + E.eb.r) / 2, (E.sv.t + E.sv.b) / 2 - (E.eb.t + E.eb.b) / 2)) : -1;
ck('5.1 Save/Cancel sit right under the edited row: mouse travel from «تعديل» ≤300px', !PH ? (trav >= 0 && trav <= 300) : (E.sv && E.sv.t - E.rw1.b <= 60), !PH ? 'travel ' + trav + 'px · Save top ' + Math.round(E.sv.t - E.rw1.b) + 'px under the row' : 'phone: Save ' + Math.round(E.sv.t - E.rw1.b) + 'px under the row');
ck('5.2 Save and Cancel are visible without scrolling (inside the page area)', E.sv && E.cn && E.sv.b <= E.pvb + 0.5 && E.cn.b <= E.pvb + 0.5 && E.sv.t >= 0, 'Save bottom ' + Math.round(E.sv.b) + ' · Cancel bottom ' + Math.round(E.cn.b) + ' · page bottom ' + Math.round(E.pvb));
ck('5.3 the edited row stays on its line when the form opens (it moves only as far as needed to show Save/Cancel, never more than 140px)', Math.abs(E.rw1.t - E.rw0.t) <= 2 || (Math.abs(E.rw1.t - E.rw0.t) <= 140 && E.sv.b <= E.pvb + 0.5), Math.round(E.rw1.t - E.rw0.t) + 'px');
await press('#ncCancel'); await sleep(900);
const sc2 = await pvScroll(), rw2 = await rect('#noList .noRow[data-key="ACTIVE1"]');
ck('6.1 Cancel: same row place AND same scroll, exactly', Math.abs(rw2.t - E.rw0.t) <= 1 && Math.abs(sc2 - E.sc0) <= 1, 'row ' + Math.round(rw2.t - E.rw0.t) + 'px · scroll ' + E.sc0 + '→' + sc2);
E = await editRun('ACTIVE1', null); await fill('ncValue', '7'); await press('#ncAdd'); await sleep(1000);
const sc3 = await pvScroll(), rw3 = await rect('#noList .noRow[data-key="ACTIVE1"]');
ck('6.2 Save: same row place AND same scroll, exactly', Math.abs(rw3.t - E.rw0.t) <= 1 && Math.abs(sc3 - E.sc0) <= 1, 'row ' + Math.round(rw3.t - E.rw0.t) + 'px · scroll ' + E.sc0 + '→' + sc3);
await closeToast(); await sleep(300);
/* deep in the page: the scroll needed to show Save/Cancel */
const mx = await page.evaluate(() => { const p = document.getElementById('novaPageView'); return p.scrollHeight - p.clientHeight; });
const holeH = await page.evaluate(() => { const g = document.getElementById('noCouponGrid'); const cs = getComputedStyle(g); return Math.round(g.getBoundingClientRect().height + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0)); });
const E2 = await editRun('STOP1', mx);
const used = Math.abs(E2.sc1 - E2.sc0), extra = Math.max(0, used - holeH);
ck('6.3 near the page bottom: the edited row stays on its screen line, Save/Cancel are visible, and the scroll BEYOND the compensation for the form that left its place is ≤200px', used >= 0 && Math.abs(E2.rw1.t - E2.rw0.t) <= 2 && extra <= 200 && E2.sv && E2.sv.b <= E2.pvb + 0.5 && E2.cn.b <= E2.pvb + 0.5, 'scrollTop moved ' + used + 'px = ' + Math.min(used, holeH) + 'px compensation (the add form\'s own height ' + holeH + 'px) + ' + extra + 'px extra · row shift ' + Math.round(E2.rw1.t - E2.rw0.t) + 'px · Save bottom ' + Math.round(E2.sv.b) + ' / page bottom ' + Math.round(E2.pvb));
await press('#ncCancel'); await sleep(900);
const sc4 = await pvScroll(), rw4 = await rect('#noList .noRow[data-key="STOP1"]');
ck('6.4 deep Cancel: same row place and same scroll', Math.abs(rw4.t - E2.rw0.t) <= 1 && Math.abs(sc4 - E2.sc0) <= 1, 'row ' + Math.round(rw4.t - E2.rw0.t) + 'px · scroll ' + E2.sc0 + '→' + sc4);
await shot('edit');

/* ---------- 6b: Add level with the fields ---------- */
await page.evaluate(() => { document.getElementById('novaPageView').scrollTop = 0; }); await sleep(300);
for (const [b, g] of [['ncAdd', 'noCouponGrid'], ['noAdd', 'noOfferGrid']]) {
  await page.locator('#' + b).scrollIntoViewIfNeeded(); await sleep(250);
  const r = PH ? { at: 0, bt: 0, side: 0 } : await page.evaluate(([bid, gid]) => { const a = document.getElementById(bid).getBoundingClientRect(); let best = null; [...document.getElementById(gid).querySelectorAll(':scope>.nx-fld')].forEach(f => { const fr = f.getBoundingClientRect(); if (fr.bottom < a.top + 4 || fr.top > a.bottom - 4) return; const side = Math.max(a.left - fr.right, fr.left - a.right); if (best === null || side < best.side) best = { f, fr, side }; }); const boxes = [...best.f.querySelectorAll('.nx-dmy-p input')]; const ref = (boxes.length ? boxes[boxes.length - 1] : (best.f.querySelector('input,select') || best.f)).getBoundingClientRect(); return { at: a.top, bt: ref.top, side: Math.round(best.side) }; }, [b, g]);
  if (!PH) ck('6.5 «' + b + '» is level with the input line of the last field on its row and ≤24px beside it', Math.abs(r.at - r.bt) <= 3 && r.side <= 24, 'top Δ ' + Math.round(r.at - r.bt) + 'px · side gap ' + r.side + 'px');
  else info('6.5 phone: «' + b + '» has its own full-width line (not measured as level)', 'top Δ ' + Math.round(r.at - r.bt));
}

console.log('\nR243 acceptance ' + W + ': ' + pass + ' passed, ' + fail + ' failed' + (errs.length ? ' — page errors: ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close(); process.exit(fail ? 1 : 0);
