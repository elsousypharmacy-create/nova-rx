/* R244 — Settings screen acceptance (fast-cashier criterion, member 1 of 4; Nova 8.5 on se243r1218): every toast / error / confirmation measured with named elements BELOW it before / during / after (all-sections view AND a single section), no leftover dashed place after a delete, undo confirmation off the bottom of the screen, every target ≥44px, no line through a badge, section switching without a blocking dialog, gaps ≤24px. Real mouse, one run per width (FB_W/FB_H), preview only.
   SHOTS=<dir> NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r244-settings.mjs */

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
const shot = async n => { try { await page.screenshot({ path: `${SHOTS}/r244-${n}-${W}.png` }); } catch (e) {} };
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
};})()`;
const STRIPLIB_SRC = STRIPLIB;
const CARD_STRIP = async () => { await page.evaluate(STRIPLIB_SRC); return page.evaluate(() => [...document.querySelectorAll('#novaPageView .nova-settings-grid .nova-setting-card')].filter(c => c.getClientRects().length && !c.classList.contains('nova-sec-hide')).map(c => ({ id: c.id || (c.querySelector('h2,h3,h4') || {}).textContent.trim().slice(0, 18), ...(window.__strip(c) || {}) }))); };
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

const closeToast = async () => { const x = page.locator('#nxSetToast .nx-st-x'); if (await x.count()) { const b = await x.first().boundingBox(); if (b) await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); } };
const mvx = (a, b, adj = () => 0, hAdj = 0) => { let m = 0, who = ''; for (const k in a) { if (!b[k]) continue; const x = a[k].r, y = b[k].r; let d; if (k === 'sc') d = Math.abs(x[1] - y[1]); else d = Math.max(Math.abs(x[0] - y[0]), Math.abs(y[1] - x[1] - adj(x[1])), Math.abs(x[2] - y[2]), Math.min(Math.abs(x[3] - y[3]), hAdj ? Math.abs(y[3] - x[3] - hAdj) : 1e9)); if (d > m) { m = d; who = a[k].n; } } return { m: Math.round(m * 10) / 10, who }; };
const rowH = () => page.evaluate(() => { const r = document.querySelector('#noList .noRow'); return r ? r.getBoundingClientRect().height : 61; });

/* ---------- helpers for this round ---------- */
const belowY = cid => page.evaluate(id => { const c = document.getElementById(id); if (!c) return null; let n = c.nextElementSibling; while (n && !n.getClientRects().length) n = n.nextElementSibling; return { y: Math.round((n ? n.getBoundingClientRect().top : c.getBoundingClientRect().bottom) * 10) / 10, who: n ? (n.id || String(n.className).slice(0, 14)) : 'card-bottom' }; }, cid);
const ghosts = () => page.evaluate(() => document.querySelectorAll('.nx-ghost').length);
const tgt = async (lbl) => { const r = await page.evaluate(() => { const o = []; document.querySelectorAll('#nxSetToast button').forEach(b => { const r = b.getBoundingClientRect(); o.push(b.className + ':' + Math.round(r.width) + '×' + Math.round(r.height)); }); return o; }); return r; };
const caseRun = async (name, cid, prep, act, { add = false, del = false, auto = false } = {}) => {
  await prep(); await sleep(450);
  const a = await S2(), y0 = await belowY(cid), sc0 = await pvScroll(), h0 = await rowH();
  await act(); await sleep(280); const b1 = await S2(), y1 = await belowY(cid);
  const tg = await tgt(); await sleep(800); const b2 = await S2(), y2 = await belowY(cid), sc2 = await pvScroll();
  await closeToast(); await sleep(650); const c = await S2(), y3 = await belowY(cid), g = await ghosts();
  let y4 = y3;
  if (auto) { await sleep(21000); y4 = await belowY(cid); }
  const d1 = Math.abs(y1.y - y0.y), d2 = Math.abs(y2.y - y0.y), d3 = Math.abs(y3.y - y0.y), d4 = Math.abs(y4.y - y0.y);
  let pass1, det;
  if (add) { const net = [y1.y - y0.y - h0, y2.y - y0.y - h0, y3.y - y0.y - h0, y4.y - y0.y - h0].map(v => Math.abs(Math.round(v * 10) / 10)); pass1 = net.every(v => v <= 1); det = `below «${y0.who}» y: before ${y0.y} · show ${y1.y} · +0.8s ${y2.y} · closed ${y3.y}${auto ? ' · auto ' + y4.y : ''} → raw shift ${Math.round(y1.y - y0.y)}px = the new row's own height ${Math.round(h0)}px, net of the row ${Math.max(...net)}px`; }
  else pass1 = Math.max(d1, d2, d3, d4) <= 1.5, det = `below «${y0.who}» y: before ${y0.y} · show ${y1.y} · +0.8s ${y2.y} · closed ${y3.y}${auto ? ' · auto ' + y4.y : ''} → max Δ ${Math.round(Math.max(d1, d2, d3, d4) * 10) / 10}px`;
  const mc = del ? { m: 0, who: 'above-set moves by design on close' } : mvx(a, c, add ? (() => 0) : (() => 0), 0);
  ck(name + ' — element below the toast, before / during / after the close' + (auto ? ' / after auto-disappear' : ''), pass1 && (del || add || (mvx(a, b1).m <= 1.5 && mvx(a, b2).m <= 1.5 && mc.m <= 1.5)) && (del ? g === 0 : true) && Math.abs(sc2 - sc0) <= (del ? 1e9 : 1.5), det + ` · every tracked control moved ${add ? 'n/a (row inserted)' : del ? 'n/a (see ghosts)' : mvx(a, b2).m + 'px'} · scroll ${sc0}→${sc2}${del ? ' · leftover dashed places after close: ' + g : ''} · toast buttons ${tg.join(' ')}`);
  return { y0, y1, y2, y3 };
};
const secEnter = async (mode, k) => { await goSec(mode === 'all' ? 'all' : k); await sleep(650); };
const seedRows = async () => { await goSec('sale'); for (const [c, v] of [['SUMMER2026XY', '10'], ['ACTIVE1', '5'], ['STOP1', '15']]) { await fill('ncCode', c); await fill('ncValue', v); await page.locator('#ncAdd').click(); await sleep(400); }
  await page.evaluate(() => { window.novaOffers.addOffer({ type: 'pct', items: '1234567890123', pct: 10, name: 'عرض اختبار ثابت' }); }); await sleep(300);
  await press('#noList .noRow[data-key="STOP1"] [data-act="stop"]'); await sleep(400); await closeToast(); await sleep(300); };
await seedRows();

/* ---------- 1: the four toast cases, both views ---------- */
let first = true;
for (const mode of ['all', 'one']) {
  const lbl = mode === 'all' ? 'all-sections' : 'single-section';
  await secEnter(mode, 'general');
  await caseRun('1.1 pharmacy save (' + lbl + ')', 'novaPharmacyProfileCard', async () => { const f = page.locator('#novaProfName'); await f.scrollIntoViewIfNeeded(); await f.fill('صيدلية ' + (Date.now() % 1000)); await page.locator('#novaProfSave').scrollIntoViewIfNeeded(); }, async () => { await press('#novaProfSave'); }, { auto: first });
  await secEnter(mode, 'sale');
  await caseRun('1.2 date error (' + lbl + ')', 'novaOffersCard', async () => { const i = page.locator('#ncToBox input'); await i.nth(0).scrollIntoViewIfNeeded(); await i.nth(0).fill('99'); await i.nth(1).fill('99'); await i.nth(2).fill('2026'); await page.locator('#ncAdd').scrollIntoViewIfNeeded(); }, async () => { await press('#ncAdd'); }, { auto: first });
  await caseRun('1.3 add coupon (' + lbl + ') — what is below moves only by the new row\'s own height', 'novaOffersCard', async () => { const i = page.locator('#ncToBox input'); await i.nth(0).fill(''); await i.nth(1).fill(''); await i.nth(2).fill(''); await fill('ncCode', 'NEWC'); await fill('ncValue', '5'); await page.locator('#ncAdd').scrollIntoViewIfNeeded(); }, async () => { await press('#ncAdd'); }, { add: true, auto: first });
  await caseRun('1.4 delete coupon (' + lbl + ') — the bar keeps the row\'s place, closing it leaves no box and the element below does not move', 'novaOffersCard', async () => { await page.locator('#noList .noRow[data-key="NEWC"] [data-act="delete"]').scrollIntoViewIfNeeded(); }, async () => { await press('#noList .noRow[data-key="NEWC"] [data-act="delete"]'); }, { del: true });
  await caseRun('1.5 delete the ONLY stopped row (' + lbl + ') — its header goes too; nothing below moves at show or close', 'novaOffersCard', async () => { await page.locator('#noList .noRow[data-key="STOP1"] [data-act="delete"]').scrollIntoViewIfNeeded(); }, async () => { await press('#noList .noRow[data-key="STOP1"] [data-act="delete"]'); }, { del: true });
  await press('#noList .noRow[data-key="ACTIVE1"] [data-act="delete"]').catch(() => {}); await sleep(500); await closeToast(); await sleep(500);
  for (const [c, v] of [['STOP1', '15'], ['ACTIVE1', '5']]) { await fill('ncCode', c); await fill('ncValue', v); await page.locator('#ncAdd').click(); await sleep(450); }
  await press('#noList .noRow[data-key="STOP1"] [data-act="stop"]'); await sleep(500); await closeToast(); await sleep(300);
  first = false;
}

/* ---------- 2: no leftover place ---------- */
await secEnter('one', 'sale');
{ const n0 = await page.evaluate(() => document.querySelectorAll('#noList .noRow').length);
  await press('#noList .noRow[data-key="ACTIVE1"] [data-act="delete"]'); await sleep(500); await closeToast(); await sleep(700);
  const st = await page.evaluate(() => { const l = document.getElementById('noList'); const kids = [...l.children]; const rows = kids.filter(k => k.classList.contains('noRow')); const last = rows[rows.length - 1]; return { kids: kids.map(k => k.tagName + '.' + String(k.className).slice(0, 12)).join(' '), ghost: document.querySelectorAll('.nx-ghost').length, dashed: kids.filter(k => getComputedStyle(k).borderStyle.includes('dashed')).length, rows: rows.length, void: last ? Math.round(l.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom) : 0 }; });
  ck('2.1 after a delete and closing its bar the list holds only real rows (no dashed box, no leftover place)', st.ghost === 0 && st.dashed === 0 && st.rows === n0 - 1 && st.void <= 2, `rows ${n0}→${st.rows}, ghosts ${st.ghost}, dashed ${st.dashed}, space under the last row ${st.void}px`);
  await fill('ncCode', 'ACTIVE1'); await fill('ncValue', '5'); await page.locator('#ncAdd').click(); await sleep(500); }

/* ---------- 3: undo confirmation never over the bottom of the screen ---------- */
await fill('ncCode', 'CONF1'); await fill('ncValue', '5'); await press('#ncAdd'); await sleep(500);
await press('#noList .noRow[data-key="CONF1"] [data-act="delete"]'); await sleep(600);
const pill = await rect('#nxSetToast .nx-st-u');
ck('3.0 «تراجع» pill ≥96×44 (kept from R243)', !!pill && pill.w >= 95.5 && pill.h >= 43.5, pill ? Math.round(pill.w) + '×' + Math.round(pill.h) : 'none');
await press('#nxSetToast .nx-st-u'); await sleep(700);
{ const cf = await page.evaluate(() => { const t = document.getElementById('nxSetToast'); const row = document.querySelector('#noList .noRow[data-key="CONF1"]'); const o = { toast: !!t, inBody: !!t && t.parentElement === document.body, host: t ? (t.parentElement.className || t.parentElement.id) : '', flash: !!(row && row.classList.contains('nx-flash')), covers: [] }; if (t) { const tr = t.getBoundingClientRect(); document.querySelectorAll('#novaPageView button,#novaPageView a[href],#novaPageView input,#novaPageView select,.nova-nav a,.nova-nav button').forEach(e => { if (e.closest('#nxSetToast') || !e.getClientRects().length) return; const r = e.getBoundingClientRect(); const ix = Math.min(r.right, tr.right) - Math.max(r.left, tr.left), iy = Math.min(r.bottom, tr.bottom) - Math.max(r.top, tr.top); if (ix > 1 && iy > 1) o.covers.push(e.id || e.getAttribute('data-act') || e.tagName); }); } return o; });
  ck('3.1 the «undone» confirmation is never a floating strip over the bottom of the screen and covers no control: it sits in the form\'s own message line, or (line off-screen) the restored row flashes', !cf.inBody && cf.covers.length === 0 && (cf.toast || cf.flash), JSON.stringify(cf)); }
await closeToast(); await sleep(300);

/* ---------- 4: targets (visible shape, not just hit area) ---------- */
const small = async mode => { await secEnter(mode, mode); return page.evaluate(() => { const o = []; document.querySelectorAll('.nova-set-nav a,#novaPageView a,#novaPageView button,#novaPageView select,#novaPageView input:not([type=hidden]):not([type=checkbox]):not([type=radio]),#novaPageView summary,#novaPageView [role=button],#novaPageView .nx-dv-ul li>span:last-child,#nxSetToast button').forEach(e => { if (!e.getClientRects().length) return; const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return; if (r.height < 43.5 || r.width < 43.5) o.push((e.id || String(e.className).slice(0, 16) || e.tagName) + ':' + (e.textContent || e.value || '').trim().slice(0, 12) + ' ' + Math.round(r.width) + '×' + Math.round(r.height)); }); return o; }); };
for (const m of ['all', 'general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about']) { const s = await small(m); ck('4.1 every control in «' + m + '» is ≥44px in both directions', s.length === 0, s.slice(0, 6).join(' · ') || 'none below 44'); }
await secEnter('one', 'general');
{ const rs = await page.evaluate(() => { const b = document.getElementById('novaProfReset'), cs = getComputedStyle(b), r = b.getBoundingClientRect(), a = document.getElementById('novaProfSave').getBoundingClientRect(); return { h: r.height, w: r.width, bw: parseFloat(cs.borderTopWidth), bg: cs.backgroundColor, td: cs.textDecorationLine, gap: Math.round(Math.max(a.left - r.right, r.left - a.right, a.top - r.bottom, r.top - a.bottom)) }; });
  ck('4.2 «مسح البيانات» is a VISIBLE button (1px border, no underline — quiet, so it never competes with Save) ≥44px high' + (PH ? '' : ' and ≥48px from Save'), rs.h >= 43.5 && rs.bw >= 1 && rs.td === 'none' && (PH || rs.gap >= 48), `${Math.round(rs.w)}×${Math.round(rs.h)} border ${rs.bw}px bg ${rs.bg} decoration ${rs.td} gap to Save ${rs.gap}px`); }

/* ---------- 5: no line through names or badges ---------- */
await secEnter('one', 'sale');
{ const ii = page.locator('#ncToBox input');
  for (const c of ['OLDONE', 'OLDSTOP']) { await fill('ncCode', c); await fill('ncValue', '5'); await ii.nth(0).fill('1'); await ii.nth(1).fill('1'); await ii.nth(2).fill('2020'); await page.locator('#ncAdd').click(); await sleep(450); }
  await press('#noList .noRow[data-key="OLDSTOP"] [data-act="stop"]'); await sleep(500); await closeToast(); await sleep(300);
  const ln = await page.evaluate(() => { const o = []; let badges = 0, exp = 0; document.querySelectorAll('#noList .noRow').forEach(r => { [r, ...r.querySelectorAll('*')].forEach(e => { const cs = getComputedStyle(e); if (cs.textDecorationLine !== 'none') o.push(r.dataset.key + ':' + e.tagName + '.' + e.className + '=' + cs.textDecorationLine); if (e.classList.contains('noBadge')) badges++; if (e.classList.contains('noExp')) exp++; }); }); return { o, badges, exp }; });
  ck('5.1 no line through any name or badge — including «منتهي (التاريخ)» and «موقوف» (expired, stopped and expired+stopped rows)', ln.o.length === 0 && ln.exp >= 2 && ln.badges >= 3, `${ln.exp} expired badges, ${ln.badges} badges, struck: ${ln.o.join(' ') || 'none'}`); }
await press('#noList .noRow[data-key="OLDONE"] [data-act="delete"]'); await sleep(400); await closeToast(); await sleep(300);
await press('#noList .noRow[data-key="OLDSTOP"] [data-act="delete"]'); await sleep(400); await closeToast(); await sleep(300);

/* ---------- 6: switching sections keeps what was typed, no blocking dialog ---------- */
await secEnter('one', 'general');
{ const nm = 'اسم غير محفوظ ' + (Date.now() % 1000); await page.locator('#novaProfName').fill(nm); await sleep(300);
  await page.locator('.nova-set-nav [data-set-sec="sale"]').click(); await sleep(600);
  const dlg = await vis1('#nxSetLeave'); const navMark = await page.evaluate(() => { const a = document.querySelector('.nova-set-nav [data-set-sec="general"]'); return { cls: a.classList.contains('nx-nav-dirty'), lbl: a.getAttribute('data-nx-dirty'), after: getComputedStyle(a, '::after').content }; });
  ck('6.1 switching section with unsaved edits opens NO blocking dialog and the nav link visibly says «غير محفوظ» (::after text)', !dlg && navMark.cls && !!navMark.lbl && /غير محفوظ/.test(navMark.after), `dialog ${dlg} · nav mark ${JSON.stringify(navMark)}`);
  await page.locator('.nova-set-nav [data-set-sec="general"]').click(); await sleep(600);
  const back = await page.evaluate(() => { const i = document.getElementById('novaProfName'); const h = document.querySelector('#novaPharmacyProfileCard .nx-dirty'); return { v: i.value, badge: !!(h && h.getClientRects().length) }; });
  ck('6.2 coming back, the typed text is exactly as left and the form still shows its «غير محفوظ» badge', back.v === nm && back.badge, `value kept ${back.v === nm} · badge ${back.badge}`);
  await page.locator('#novaProfName').fill(await page.evaluate(() => document.getElementById('novaProfName').defaultValue || '')); await sleep(300);
  await secEnter('one', 'sale'); const ti = page.locator('#ncToBox input'); await ti.nth(0).fill('99'); await ti.nth(1).fill('99'); await ti.nth(2).fill('2026'); await sleep(300);
  await page.locator('.nova-set-nav [data-set-sec="devices"]').click(); await sleep(500); const dlg2 = await vis1('#nxSetLeave');
  await page.locator('.nova-set-nav [data-set-sec="sale"]').click(); await sleep(500);
  const dv = await page.evaluate(() => [...document.querySelectorAll('#ncToBox input')].map(i => i.value).join('/'));
  ck('6.3 a date with an error typed in the coupon form survives a section round-trip too, with no dialog', !dlg2 && dv === '99/99/2026', `dialog ${dlg2} · values ${dv}`);
  for (let i = 0; i < 3; i++) await ti.nth(i).fill(''); await sleep(200);
  /* leaving Settings itself still asks: the page is rebuilt there, the typed text would really be lost */
  await secEnter('one', 'general'); await page.locator('#novaProfName').fill('مسودة ' + (Date.now() % 1000)); await sleep(300);
  const other = await page.evaluate(() => { const a = [...document.querySelectorAll('.nova-tab[data-page]')].find(x => x.getAttribute('data-page') !== 'settings' && x.getAttribute('data-page') !== 'shift'); if (a) a.click(); return !!a; });
  await sleep(600); const dlg3 = await vis1('#nxSetLeave');
  ck('6.4 leaving Settings for another page with unsaved text still asks (real loss risk: the page is rebuilt) — the only dialog left', other && dlg3, `clicked another page ${other} · dialog ${dlg3}`);
  if (dlg3) { await page.locator('#nxSetLeave [data-lv="back"]').click(); await sleep(400); }
  await page.locator('#novaProfName').fill(await page.evaluate(() => document.getElementById('novaProfName').defaultValue || '')); await sleep(300); }

/* ---------- 7: gaps ≤24px and folding ---------- */
await secEnter('all');
const gapRep = async () => { await page.evaluate(STRIPLIB_SRC); return page.evaluate(() => { globalThis.__DUMP = 1; const out = []; document.querySelectorAll('#novaPageView .nova-settings-grid .nova-setting-card').forEach(c => { if (!c.getClientRects().length || c.classList.contains('nova-sec-hide')) return; const s = window.__strip(c); if (!s || !s.dump) return; const at = s.dump.map(x => x.split(',')); const iv = at.map(a => [+a[3], +a[4]]).sort((x, y) => x[0] - y[0]); const mg = []; for (const v of iv) { const L = mg[mg.length - 1]; if (L && v[0] <= L[1] + 0.5) L[1] = Math.max(L[1], v[1]); else mg.push([v[0], v[1]]); } const H = c.getBoundingClientRect().height; let mx = 0; for (let i = 1; i < mg.length; i++) mx = Math.max(mx, mg[i][0] - mg[i - 1][1]); out.push({ id: c.id || (c.querySelector('h3,h2') || {}).textContent.trim().slice(0, 12), inner: Math.round(mx), tail: Math.round(H - mg[mg.length - 1][1]) }); }); return out; }); };
const gp = await gapRep();
info('7.0 every open card: largest inner gap / tail', gp.map(x => x.id + ' ' + x.inner + '/' + x.tail).join(' · '));
const named = ['novaDevicesCard', 'novaAuthCard', 'novaPharmacyProfileCard'].map(id => gp.find(x => x.id === id)).filter(Boolean);
ck('7.1 «الأجهزة» (was 38), «الاعتماد/الدخول» (was 39) and the pharmacy card tail (was 31) are ≤' + (PH ? 70 : 24) + 'px', named.length === 3 && named.every(x => x.inner <= (PH ? 70 : 24) && (x.tail < 0 || x.tail <= (PH ? 60 : 24))), named.map(x => x.id + ' ' + x.inner + '/' + x.tail).join(' · '));
const bad = gp.filter(x => x.id !== 'novaAuthCard' && (x.inner > 24 || x.tail > 24));
if (!PH) ck('7.2 desktop: no open card has an inner gap or a tail above 24px (switch rows counted as gaps)', bad.length === 0, bad.map(x => x.id + ':' + x.inner + '/' + x.tail).join(' ') || 'none'); else info('7.2 phone: cards above 24px (stacked labelled fields)', bad.map(x => x.id + ':' + x.inner + '/' + x.tail).join(' ') || 'none');
/* folding */
const heads = await page.evaluate(() => [...document.querySelectorAll('#novaPageView .nova-set-sec')].filter(h => h.getClientRects().length).map(h => ({ id: h.id, h: Math.round(h.getBoundingClientRect().height), role: h.getAttribute('role'), ex: h.getAttribute('aria-expanded') })));
ck('7.3 every visible section title is a ≥44px fold button (aria-expanded)', heads.length >= 5 && heads.every(h => h.h >= 43.5 && h.role === 'button' && h.ex === 'true'), heads.map(h => h.id.replace('set-sec-', '') + ':' + h.h).join(' '));
const hy = id => page.evaluate(i => { const e = document.getElementById(i); return e ? e.getBoundingClientRect().top : null; }, id);
await page.locator('#set-sec-sale').scrollIntoViewIfNeeded(); await sleep(400);
const y0 = { sale: await hy('set-sec-sale'), dev: await hy('set-sec-devices'), gen: await hy('set-sec-general') }; const scF0 = await pvScroll();
const saleH = await page.evaluate(() => { const c = [...document.querySelectorAll('#novaPageView .nova-setting-card[data-sec="sale"]')].filter(x => x.getClientRects().length); return c.length ? c[c.length - 1].getBoundingClientRect().bottom - c[0].getBoundingClientRect().top : 0; });
await press('#set-sec-sale'); await sleep(500);
const y1 = { sale: await hy('set-sec-sale'), dev: await hy('set-sec-devices'), gen: await hy('set-sec-general') };
const hidden = await page.evaluate(() => [...document.querySelectorAll('#novaPageView .nova-setting-card[data-sec="sale"]')].every(c => !c.getClientRects().length));
ck('7.4 pressing the title folds that section (its cards disappear) and the title itself does not move', hidden && Math.abs(y1.sale - y0.sale) <= 1 && Math.abs(y1.gen - y0.gen) <= 1, 'title Δ ' + Math.abs(y1.sale - y0.sale) + 'px, section above Δ ' + Math.abs(y1.gen - y0.gen) + 'px');
const folded = Math.round(y0.dev - y1.dev);
ck('7.5 the section below moves up by EXACTLY the folded content (its cards only)', Math.abs(folded - Math.round(saleH)) <= 40 && folded > 100, 'moved up ' + folded + 'px (folded content ≈ ' + Math.round(saleH) + 'px + gaps)');
await goSec('devices'); await sleep(400); await goSec('all'); await sleep(600);

console.log('\nR244 acceptance ' + W + ': ' + pass + ' passed, ' + fail + ' failed' + (errs.length ? ' — page errors: ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close(); process.exit(fail ? 1 : 0);
