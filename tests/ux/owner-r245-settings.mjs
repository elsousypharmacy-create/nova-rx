/* R245 — Settings screen acceptance (rushed cashier, member 1 of 4; Nova 8.8 on se244r1218): gate lands on the clicked section, no line through any badge, every target ≥44px, the reserved toast line idles at ≤48px, section titles fold, «إلغاء» beside «حفظ».
   SHOTS=<dir> NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r245-settings.mjs */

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
const shot = async n => { try { await page.screenshot({ path: `${SHOTS}/r245-${n}-${W}.png` }); } catch (e) {} };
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
/* ---------- 5: approval gate lands on the clicked section (fresh locked page each time) ---------- */
const lockedFresh = async () => { await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} }); await page.goto(BASE + 'index.html'); await sleep(3200); await openSettings(); if (typeof SNAPLIB === 'string') await page.evaluate(SNAPLIB); };
const dlgOk = async (name = 'هاني فتحي') => { await page.locator('#novaSaUser').fill(name); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1700); };
const landing = () => page.evaluate(() => { const a = document.querySelector('.nova-set-nav [aria-current]'); const cards = [...document.querySelectorAll('#novaPageView .nova-setting-card')].filter(c => c.getClientRects().length && !c.classList.contains('nova-sec-hide')).map(c => c.getAttribute('data-sec')); return { cur: a ? a.getAttribute('data-set-sec') : '', secs: [...new Set(cards)].join(','), dlg: !!document.getElementById('novaSaleApproval'), open: (() => { try { return !window.__nxBlind('settings'); } catch (e) { return null; } })() }; });
const navLink = k => page.locator(`.nova-set-nav [data-set-sec="${k}"]`).first().click();
await lockedFresh();
{ const s0 = await landing(); ck('5.0 a locked Settings page opens on the only open section (printers) with approval buttons on the others', s0.cur === 'devices' && s0.open === false, JSON.stringify(s0)); }
await navLink('sale'); await sleep(700); await dlgOk(); { const l = await landing(); ck('5.1 locked → click «البيع والعروض» → approve → lands on that section', l.cur === 'sale' && l.secs === 'sale' && l.open === true && !l.dlg, JSON.stringify(l)); }
await lockedFresh(); await navLink('accounts'); await sleep(700); await dlgOk(); { const l = await landing(); ck('5.2 locked → click «الحسابات والصلاحيات» (a different section) → approve → lands on it', l.cur === 'accounts' && l.secs === 'accounts' && l.open === true && !l.dlg, JSON.stringify(l)); }
await lockedFresh(); await navLink('sale'); await sleep(600); await page.locator('#novaSaleApproval [data-sa-cancel]').first().click(); await sleep(500); await navLink('backup'); await sleep(600); await dlgOk(); { const l = await landing(); ck('5.3 click a section, cancel the dialog, click ANOTHER section, approve → lands on the last one clicked', l.cur === 'backup' && l.secs === 'backup' && l.open === true, JSON.stringify(l)); }
await lockedFresh(); await page.locator('#nxSetAp [data-nx-ask]').first().click(); await sleep(600); await dlgOk(); { const l = await landing(); ck('5.4 nothing clicked: the dock «اعتماد» → approve → lands on the FIRST section (not the locked default)', l.cur === 'general' && l.secs === 'general' && l.open === true, JSON.stringify(l)); }
await lockedFresh(); await navLink('devices'); await sleep(500); await page.locator('#nxSetAp [data-nx-ask]').first().click(); await sleep(600); await dlgOk(); { const l = await landing(); ck('5.5 printers clicked on purpose, then the dock «اعتماد» → stays on printers', l.cur === 'devices' && l.secs === 'devices' && l.open === true, JSON.stringify(l)); }
await lockedFresh(); await navLink('all'); await sleep(600); await page.locator('#nxSetAp [data-nx-ask]').first().click(); await sleep(600); await dlgOk(); { const l = await landing(); ck('5.6 «show all sections» then approve → stays in the all-sections view', l.cur === 'all' && l.open === true, JSON.stringify(l)); }
await lockedFresh(); await approve(); await sleep(400); await clearOffers(); await sleep(200);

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
const seedRows = async () => { await clearOffers(); await sleep(200); await goSec('all'); await sleep(300); await goSec('sale'); for (const [c, v] of [['SUMMER2026XY', '10'], ['ACTIVE1', '5'], ['STOP1', '15']]) { await fill('ncCode', c); await fill('ncValue', v); await page.locator('#ncAdd').click(); await sleep(400); }
  await page.evaluate(() => { window.novaOffers.addOffer({ type: 'pct', items: '1234567890123', pct: 10, name: 'عرض اختبار ثابت' }); }); await sleep(300);
  await press('#noList .noRow[data-key="STOP1"] [data-act="stop"]'); await sleep(400); await closeToast(); await sleep(300); };
await seedRows();

/* ---------- 1: no line through any badge / status label (computed styles + real pixels) ---------- */
const PIXLIB = `window.__pix=async(b64)=>{const img=new Image();img.src='data:image/png;base64,'+b64;await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');g.drawImage(img,0,0);const d=g.getImageData(0,0,c.width,c.height).data;
 /* the chip's own background = the most common colour in the crop (quantised); a strike is a pixel row where nearly the whole width differs from it */ const cnt={};for(let i=0;i<d.length;i+=4){const k=(d[i]>>3)+','+(d[i+1]>>3)+','+(d[i+2]>>3);cnt[k]=(cnt[k]||0)+1}let mk='',mv=0;for(const k in cnt)if(cnt[k]>mv){mv=cnt[k];mk=k}const bg=mk.split(',').map(v=>v*8+4);let worst=0,wrow=-1;const x0=6,x1=c.width-6;for(let y=Math.round(c.height*0.3);y<=Math.round(c.height*0.7);y++){let n=0;for(let x=x0;x<x1;x++){const i=(y*c.width+x)*4;const df=Math.abs(d[i]-bg[0])+Math.abs(d[i+1]-bg[1])+Math.abs(d[i+2]-bg[2]);if(df>70)n++}const f=n/(x1-x0);if(f>worst){worst=f;wrow=y}}return {w:c.width,h:c.height,worst:Math.round(worst*100),row:wrow}}`;
await page.evaluate(PIXLIB);
await goSec('sale'); await sleep(400);
{ const ii = page.locator('#ncToBox input');
  for (const c of ['OLDEXP', 'OLDSTOPEXP', 'JUSTSTOP']) { await fill('ncCode', c); await fill('ncValue', '5'); if (c !== 'JUSTSTOP') { await ii.nth(0).fill('1'); await ii.nth(1).fill('1'); await ii.nth(2).fill('2020'); } else { await ii.nth(0).fill(''); await ii.nth(1).fill(''); await ii.nth(2).fill(''); } await page.locator('#ncAdd').click(); await sleep(450); await closeToast(); }
  await page.evaluate(() => { window.novaOffers.addOffer({ type: 'pct', items: '1234567890123', pct: 10, name: 'عرض قديم', to: '2020-02-02' }); }); await sleep(300);
  for (const k of ['OLDSTOPEXP', 'JUSTSTOP']) { await press(`#noList .noRow[data-key="${k}"] [data-act="stop"]`); await sleep(450); await closeToast(); await sleep(250); } }
for (const mode of ['all', 'one']) {
  await secEnter(mode, 'sale');
  const scan = await page.evaluate(() => { const bad = [], seen = []; document.querySelectorAll('#novaPageView .noRow').forEach(r => { let e = r; while (e && e !== document.body) { if (getComputedStyle(e).textDecorationLine !== 'none') bad.push('anc ' + e.tagName + '.' + String(e.className).slice(0, 14)); e = e.parentElement; } r.querySelectorAll('*').forEach(c => { const cs = getComputedStyle(c); if (cs.textDecorationLine !== 'none') bad.push('child ' + c.tagName + '.' + String(c.className).slice(0, 14) + '=' + cs.textDecorationLine); ['::before', '::after'].forEach(p => { const ps = getComputedStyle(c, p); if (ps.content !== 'none' && ps.content !== 'normal' && (parseFloat(ps.height) > 0) && (ps.borderTopWidth !== '0px')) bad.push('pseudo ' + c.className + p); }); }); seen.push(r.getAttribute('data-key') + ':' + [...r.querySelectorAll('.noBadge')].map(b => b.textContent.trim()).join('|')); }); const tags = document.querySelectorAll('#novaPageView s,#novaPageView del,#novaPageView strike').length; return { bad, seen, tags }; });
  ck('1.1 (' + mode + ') no decoration line on any row, name, badge, ancestor or pseudo-element of stopped / expired / stopped+expired coupons and offers; no <s>/<del>/<strike>', scan.bad.length === 0 && scan.tags === 0 && scan.seen.some(x => /منتهي/.test(x)) && scan.seen.some(x => /موقوف/.test(x)), `rows: ${scan.seen.join(' ; ')} · offenders: ${scan.bad.length ? scan.bad.join(' ; ') : 'none'}`);
  const res = [];
  const nb = await page.evaluate(() => document.querySelectorAll('#noList .noBadge').length);
  for (let i = 0; i < Math.min(nb, 5); i++) {
    const b = await page.evaluate(i => { const e = document.querySelectorAll('#noList .noBadge')[i]; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { t: e.textContent.trim(), x: r.left, y: r.top, w: r.width, h: r.height }; }, i); await sleep(250);
    const b2 = await page.evaluate(i => { const r = document.querySelectorAll('#noList .noBadge')[i].getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, i);
    if (b2.y < 0 || b2.y + b2.h > H) continue;
    const buf = await page.screenshot({ clip: { x: Math.max(0, b2.x - 4), y: Math.max(0, b2.y - 4), width: b2.w + 8, height: b2.h + 8 } });
    const px = await page.evaluate(([s]) => window.__pix(s), [buf.toString('base64')]); res.push(b.t.slice(0, 16) + ' ' + px.worst + '%');
    if (/منتهي/.test(b.t) && !res.shot) { res.shot = 1; await page.screenshot({ path: `${SHOTS}/r245-badge-${mode}-${W}.png`, clip: { x: Math.max(0, b2.x - 420), y: Math.max(0, b2.y - 24), width: Math.min(W - Math.max(0, b2.x - 420), b2.w + 840), height: b2.h + 48 } }); }
  }
  const okPix = res.length > 0 && res.every(r => +r.split(' ').pop().replace('%', '') < 97);
  ck('1.2 (' + mode + ') real pixels: no horizontal rule across any badge (widest non-background run per pixel row, a strike is ≈100% of the chip width in its middle rows; measured on the middle 40% of the chip height, threshold 97%)', okPix, res.join(' · '));
}
await goSec('all'); await sleep(500);
{ const all = await page.evaluate(() => { const bad = []; document.querySelectorAll('#novaPageView *').forEach(e => { if (!e.childNodes.length) return; if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return; const cs = getComputedStyle(e); if (cs.textDecorationLine !== 'none' && !e.closest('a')) bad.push(e.tagName + '.' + String(e.className).slice(0, 14) + ' «' + e.textContent.trim().slice(0, 14) + '»'); }); return bad; });
  ck('1.3 whole Settings page (all sections, every list): no text with a line through it or under it, except links', all.length === 0, all.length ? all.slice(0, 5).join(' ; ') : '0 offenders'); }
await seedRows();

/* ---------- 2 + 7: every clear / close / search target and the whole screen: ≥44×44; the smallest five ---------- */
const TGT = `window.__tgt=()=>{const o=[];const sel='#novaPageView :is(button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=switch]),.nova-set-nav a,#nxSetToast button,#nxSetLeave button,#novaSaleApproval button,.nx-set-x';const seen=new Set();document.querySelectorAll(sel).forEach(e=>{if(seen.has(e))return;seen.add(e);const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.display==='none')return;let t=e;if(e.tagName==='INPUT'&&/checkbox|radio/.test(e.type)){const l=e.closest('label');if(l)t=l}const r=t.getBoundingClientRect();if(r.width<1||r.height<1)return;o.push({n:(e.id||String(e.className).split(' ')[0]||e.tagName)+':'+((e.textContent||e.value||e.placeholder||'').trim().slice(0,14)),w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10})});return o}`;
await page.evaluate(TGT);
const ALLT = []; const collect = async (tag) => { const t = await page.evaluate(() => window.__tgt()); t.forEach(x => ALLT.push({ ...x, tag })); return t; };
for (const m of ['all', 'general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about']) { await secEnter(m === 'all' ? 'all' : 'one', m); await collect(m); }
/* search states: a hit, no hit, a locked-section hit */
await secEnter('all', 'all'); const sq = page.locator('#novaSetSearch');
await sq.fill('طباعة'); await sleep(900); await collect('search-hit'); const xr = await rect('#nxSetX'); await sq.fill('zzzqqq'); await sleep(900); await collect('search-none'); const xr2 = await rect('#nxSetX');
ck('2.1 the search-clear × is a 44×44 button with hits and with no hits (measured box, not the hit area)', !!xr && !!xr2 && xr.w >= 43.5 && xr.h >= 43.5 && xr2.w >= 43.5 && xr2.h >= 43.5, `hits ${xr && Math.round(xr.w)}×${xr && Math.round(xr.h)} · none ${xr2 && Math.round(xr2.w)}×${xr2 && Math.round(xr2.h)}`);
await press('#nxSetX'); await sleep(500);
/* the edit panel, a toast, the leave dialog */
await secEnter('one', 'sale'); await press('#noList .noRow[data-key="ACTIVE1"] [data-act="edit"]'); await sleep(700); await collect('edit-panel'); await press('#ncCancel'); await sleep(500); await closeToast().catch(() => {}); await sleep(200);
await fill('ncCode', 'TGTX'); await fill('ncValue', '5'); await press('#ncAdd'); await sleep(500); await collect('toast'); const tb = await tgt(); await closeToast(); await sleep(300);
await press('#noList .noRow[data-key="TGTX"] [data-act="delete"]'); await sleep(500); await collect('undo-bar'); await closeToast(); await sleep(300);
const xsel = ['#nxSetX', '#nxSetToast .nx-st-x', '#nxSetToast .nx-st-u'];
ck('2.2 toast × and «تراجع» are ≥44px in every placement measured (form slot, in-list bar)', tb.every(s => { const m = /:(\d+)×(\d+)/.exec(s); return m && +m[1] >= 44 && +m[2] >= 44; }), tb.join(' · '));
const small = ALLT.filter(x => x.w < 43.5 || x.h < 43.5);
ck('2.3 every clear / close / search / row-action / chip / date field / select on Settings measures ≥44×44 in ' + new Set(ALLT.map(x => x.tag)).size + ' states (' + ALLT.length + ' controls)', small.length === 0, small.length ? small.slice(0, 8).map(x => `${x.tag}: ${x.n} ${x.w}×${x.h}`).join(' ; ') : 'no control under 44px');
const uniq = new Map(); ALLT.forEach(x => { const k = x.n; const v = Math.min(x.w, x.h); if (!uniq.has(k) || Math.min(uniq.get(k).w, uniq.get(k).h) > v) uniq.set(k, x); });
const five = [...uniq.values()].sort((a, b) => Math.min(a.w, a.h) - Math.min(b.w, b.h)).slice(0, 5);
info('7.1 the five smallest targets measured on Settings', five.map(x => `${x.n} [${x.tag}] ${x.w}×${x.h}`).join(' | '));
ck('7.2 the smallest of all is ≥44px', five.length > 0 && Math.min(five[0].w, five[0].h) >= 43.5, five[0] ? `${five[0].n} ${five[0].w}×${five[0].h}` : '');
{ const sm = await page.evaluate(() => { const o = []; document.querySelectorAll('#novaPageView input[type=date],#novaPageView .nx-dmy input').forEach(e => { if (e.getClientRects().length) { const r = e.getBoundingClientRect(); o.push(Math.round(r.height)); } }); return o; }); info('7.3 date field heights (every date box on the visible section)', sm.join(',') || 'none visible'); }

/* ---------- 3: the reserved toast line idles at ≤48px and the four cases still move nothing ---------- */
const bandOf = id => page.evaluate(i => { const g = document.getElementById(i), sl = g && g.querySelector(':scope>.nx-fslot'); if (!sl || !sl.getClientRects().length) return null; const sb = sl.getBoundingClientRect(); let above = -1e9; [...g.children].forEach(c => { if (c === sl || !c.getClientRects().length) return; const b = c.getBoundingClientRect(); if (b.bottom <= sb.top + 1 && b.bottom > above) above = b.bottom; }); const cs = getComputedStyle(sl); return { h: Math.round(sb.height * 10) / 10, gap: Math.round((sb.top - above) * 10) / 10, mt: parseFloat(cs.marginTop), mb: parseFloat(cs.marginBottom) }; }, id);
await secEnter('one', 'sale'); await clearOffers(); await sleep(400); await seedRows();
for (const id of ['noCouponGrid', 'noOfferGrid']) { const b = await bandOf(id); ck('3.1 idle reserved toast line «' + id + '» = its own height + the gap above it ≤ 48px', !!b && b.h + b.gap + Math.max(0, b.mb) <= 48.5, b ? `slot ${b.h}px + gap above ${b.gap}px (margins ${b.mt}/${b.mb}) = ${Math.round((b.h + b.gap + Math.max(0, b.mb)) * 10) / 10}px` : 'missing'); }
{ const b = await bandOf('noCouponGrid'); const vs = await page.evaluate(() => { const g = document.getElementById('noCouponGrid'), card = g.closest('.nova-setting-card'), sl = g.querySelector(':scope>.nx-fslot'); return Math.round((card.getBoundingClientRect().bottom - sl.getBoundingClientRect().bottom) * 10) / 10; }); info('3.2 idle line to the bottom of its card', vs + 'px (the rows list sits below the line, so this is list height, not padding)'); }
/* ---------- 1: the four toast cases, both views ---------- */
let first = true;
for (const mode of ['all', 'one']) {
  const lbl = mode === 'all' ? 'all-sections' : 'single-section';
  await secEnter(mode, 'general');
  await caseRun('3.1 pharmacy save (' + lbl + ')', 'novaPharmacyProfileCard', async () => { const f = page.locator('#novaProfName'); await f.scrollIntoViewIfNeeded(); await f.fill('صيدلية ' + (Date.now() % 1000)); await page.locator('#novaProfSave').scrollIntoViewIfNeeded(); }, async () => { await press('#novaProfSave'); }, { auto: first });
  await secEnter(mode, 'sale');
  await caseRun('3.2 date error (' + lbl + ')', 'novaOffersCard', async () => { const i = page.locator('#ncToBox input'); await i.nth(0).scrollIntoViewIfNeeded(); await i.nth(0).fill('99'); await i.nth(1).fill('99'); await i.nth(2).fill('2026'); await page.locator('#ncAdd').scrollIntoViewIfNeeded(); }, async () => { await press('#ncAdd'); }, { auto: first });
  await caseRun('3.3 add coupon (' + lbl + ') — what is below moves only by the new row\'s own height', 'novaOffersCard', async () => { const i = page.locator('#ncToBox input'); await i.nth(0).fill(''); await i.nth(1).fill(''); await i.nth(2).fill(''); await fill('ncCode', 'NEWC'); await fill('ncValue', '5'); await page.locator('#ncAdd').scrollIntoViewIfNeeded(); }, async () => { await press('#ncAdd'); }, { add: true, auto: first });
  await caseRun('3.4 delete coupon (' + lbl + ') — the bar keeps the row\'s place, closing it leaves no box and the element below does not move', 'novaOffersCard', async () => { await page.locator('#noList .noRow[data-key="NEWC"] [data-act="delete"]').scrollIntoViewIfNeeded(); }, async () => { await press('#noList .noRow[data-key="NEWC"] [data-act="delete"]'); }, { del: true });
  await caseRun('3.5 delete the ONLY stopped row (' + lbl + ') — its header goes too; nothing below moves at show or close', 'novaOffersCard', async () => { await page.locator('#noList .noRow[data-key="STOP1"] [data-act="delete"]').scrollIntoViewIfNeeded(); }, async () => { await press('#noList .noRow[data-key="STOP1"] [data-act="delete"]'); }, { del: true });
  await press('#noList .noRow[data-key="ACTIVE1"] [data-act="delete"]').catch(() => {}); await sleep(500); await closeToast(); await sleep(500);
  for (const [c, v] of [['STOP1', '15'], ['ACTIVE1', '5']]) { await fill('ncCode', c); await fill('ncValue', v); await page.locator('#ncAdd').click(); await sleep(450); }
  await press('#noList .noRow[data-key="STOP1"] [data-act="stop"]'); await sleep(500); await closeToast(); await sleep(300);
  first = false;
}


/* ---------- 4: every section title folds in «show all sections» ---------- */
await secEnter('all', 'all');
{ const keys = ['general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about']; const tY = k => page.evaluate(k => { const h = document.getElementById('set-sec-' + k); if (!h || !h.getClientRects().length) return null; const r = h.getBoundingClientRect(); return { y: Math.round(r.top * 10) / 10, h: Math.round(r.height), cls: h.classList.contains('nx-fold-h'), exp: h.getAttribute('aria-expanded'), lab: getComputedStyle(h, '::after').content, ft: h.getAttribute('data-nx-ft') }; }, k);
  const cardsShown = k => page.evaluate(k => [...document.querySelectorAll('#novaPageView .nova-setting-card[data-sec="' + k + '"]')].filter(c => c.getClientRects().length).length, k);
  const res = [];
  for (const k of keys) { const t0 = await tY(k); if (!t0) { res.push(k + ': title missing'); continue; } await page.evaluate(k => document.getElementById('set-sec-' + k).scrollIntoView({ block: 'center' }), k); await sleep(250); const a = await tY(k), sc0 = await pvScroll(), n0 = await cardsShown(k);
    await press('#set-sec-' + k); await sleep(500); const b = await tY(k), n1 = await cardsShown(k), sc1 = await pvScroll();
    await press('#set-sec-' + k); await sleep(500); const c = await tY(k), n2 = await cardsShown(k), sc2 = await pvScroll();
    res.push({ k, h: a.h, label: a.ft, folded: n1 === 0 && n0 > 0, back: n2 === n0, dy1: Math.abs(b.y - a.y), dy2: Math.abs(c.y - a.y), dsc: Math.abs(sc2 - sc0) }); }
  ck('4.1 every one of the 7 section titles: ≥44px tall, carries a visible fold label, pressing folds its cards, pressing again restores them', res.every(r => r.h >= 44 && r.folded && r.back && r.label), res.map(r => typeof r === 'string' ? r : `${r.k}: ${r.h}px «${r.label}» fold ${r.folded ? 'ok' : 'NO'} back ${r.back ? 'ok' : 'NO'}`).join(' | '));
  ck('4.2 no place loss: the pressed title stays at the same y when it folds (Δ ≤1px) and again when it unfolds, and the scroll value returns', res.every(r => typeof r !== 'string' && r.dy1 <= 1 && r.dy2 <= 1 && r.dsc <= 1), res.map(r => `${r.k}: fold Δ${r.dy1} unfold Δ${r.dy2} scroll Δ${r.dsc}`).join(' | '));
  /* unsaved edits survive folding and unfolding */
  await page.locator('#novaProfName').scrollIntoViewIfNeeded(); await page.locator('#novaProfName').fill('اسم غير محفوظ'); await sleep(300);
  const navMark0 = await page.evaluate(() => !!document.querySelector('.nova-set-nav a.nx-nav-dirty'));
  await press('#set-sec-general'); await sleep(500); const hid = await cardsShown('general'); await press('#set-sec-general'); await sleep(500);
  const v = await val('novaProfName'), navMark1 = await page.evaluate(() => !!document.querySelector('.nova-set-nav a.nx-nav-dirty')), badge = await page.evaluate(() => !!document.querySelector('#novaPharmacyProfileCard .nx-dirty'));
  ck('4.3 an unsaved edit survives folding and unfolding its section (typed text kept, «غير محفوظ» still shown)', hid === 0 && v === 'اسم غير محفوظ' && navMark0 && navMark1 && badge, `folded cards ${hid} · value «${v}» · nav mark ${navMark0}→${navMark1} · card badge ${badge}`);
  /* state remembered within the session */
  await press('#set-sec-sync'); await sleep(400); await goSec('devices'); await sleep(500); await goSec('all'); await sleep(700); const st = await page.evaluate(() => document.getElementById('set-sec-sync').getAttribute('aria-expanded'));
  ck('4.4 a folded section stays folded after leaving and re-entering «show all sections» (session)', st === 'false', 'aria-expanded=' + st);
  await press('#set-sec-sync'); await sleep(400);
  const one = await page.evaluate(() => { const g = document.querySelector('#novaPageView .nova-settings-grid'); return g ? g.dataset.secMode : ''; }); await goSec('general'); await sleep(500); const single = await page.evaluate(() => ({ heads: [...document.querySelectorAll('#novaPageView .nova-set-sec.nx-fold-h')].filter(h => h.getClientRects().length).length, cards: [...document.querySelectorAll('#novaPageView .nova-setting-card')].filter(c => c.getClientRects().length).length }));
  ck('4.5 single-section view keeps its behaviour: no fold controls, its cards shown', single.heads === 0 && single.cards > 0, JSON.stringify(single) + ' (all-view mode was ' + one + ')'); }
await press('#novaProfCancel').catch(() => {}); await sleep(300); await closeToast(); await goSec('all'); await sleep(400);

/* ---------- 6: «إلغاء» beside «حفظ» ---------- */
await secEnter('one', 'general');
{ const saved0 = await page.evaluate(() => JSON.stringify(window.novaPharmacyProfile.get()));
  const g0 = await page.evaluate(() => { const r = id => { const e = document.getElementById(id); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; }; return { save: r('novaProfSave'), cancel: r('novaProfCancel'), reset: r('novaProfReset') }; });
  const near = g0.cancel && g0.save && (PH ? Math.abs(g0.cancel.t - g0.save.t) < 6 : Math.abs(g0.cancel.t - g0.save.t) < 6 && Math.min(Math.abs(g0.cancel.l - g0.save.r), Math.abs(g0.cancel.r - g0.save.l)) <= 16);
  const fromReset = g0.cancel && g0.reset ? Math.round(Math.hypot(Math.max(0, g0.cancel.l - g0.reset.r, g0.reset.l - g0.cancel.r), Math.max(0, g0.cancel.t - g0.reset.b, g0.reset.t - g0.cancel.b))) : -1;
  ck('6.1 «إلغاء» exists right beside «حفظ» (same row, ≤16px between), ≥44×44, and is clearly separated from «مسح البيانات»', !!g0.cancel && g0.cancel.h >= 43.5 && g0.cancel.w >= 43.5 && near && fromReset >= 48, `cancel ${g0.cancel && Math.round(g0.cancel.w)}×${g0.cancel && Math.round(g0.cancel.h)} · to Save ${g0.cancel && g0.save ? Math.round(Math.min(Math.abs(g0.cancel.l - g0.save.r), Math.abs(g0.cancel.r - g0.save.l))) : '?'}px · to «مسح البيانات» ${fromReset}px`);
  const orig = { n: await val('novaProfName'), p: await val('novaProfPhone') };
  await page.locator('#novaProfName').fill('تعديل مؤقت'); await page.locator('#novaProfPhone').fill('01000000000'); await sleep(300);
  await press('#novaProfCancel'); await sleep(600);
  const dlg = await page.evaluate(() => [...document.querySelectorAll('#nxSetLeave,#novaSaleApproval,dialog[open],.modal.show,[role=dialog],[role=alertdialog]')].some(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().height > 40));
  const back = { n: await val('novaProfName'), p: await val('novaProfPhone') }; const tx = await toastTxt(); const un = await page.evaluate(() => !!document.querySelector('#nxSetToast .nx-st-u'));
  ck('6.2 press «إلغاء» with two edited fields: both go back to the last saved values, no dialog, a toast says what was cancelled and offers «تراجع»', back.n === orig.n && back.p === orig.p && !dlg && un && /اتلغت/.test(tx), `name «${orig.n}»→typed→«${back.n}» · phone «${orig.p}»→typed→«${back.p}» · dialog ${dlg} · toast «${tx.slice(0, 70)}»`);
  const dirtyAfter = await page.evaluate(() => ({ badge: !!document.querySelector('#novaPharmacyProfileCard .nx-dirty'), nav: !!document.querySelector('.nova-set-nav a.nx-nav-dirty'), note: (document.querySelector('#novaPharmacyProfileCard .nx-foot-note') || {}).textContent }));
  ck('6.3 after «إلغاء» the card is clean again («محفوظ ✓», no unsaved badge, no nav mark)', !dirtyAfter.badge && !dirtyAfter.nav && /محفوظ/.test(dirtyAfter.note || ''), JSON.stringify(dirtyAfter));
  await press('#nxSetToast .nx-st-u'); await sleep(700);
  const redo = { n: await val('novaProfName'), p: await val('novaProfPhone') }; const dirty2 = await page.evaluate(() => !!document.querySelector('#novaPharmacyProfileCard .nx-dirty'));
  ck('6.4 «تراجع» on that toast brings both edits back (still unsaved)', redo.n === 'تعديل مؤقت' && redo.p === '01000000000' && dirty2, `name «${redo.n}» · phone «${redo.p}» · unsaved badge ${dirty2}`);
  const saved1 = await page.evaluate(() => JSON.stringify(window.novaPharmacyProfile.get()));
  ck('6.5 neither «إلغاء» nor its undo saved anything (stored profile identical)', saved1 === saved0, saved1 === saved0 ? 'stored profile unchanged' : 'CHANGED');
  await press('#novaProfCancel'); await sleep(500); await closeToast(); await sleep(300);
  await press('#novaProfCancel'); await sleep(500); const t2 = await toastTxt();
  ck('6.6 «إلغاء» on a clean card says so in a toast (never a dead button)', /مفيش تعديلات/.test(t2), '«' + t2.slice(0, 60) + '»'); await closeToast(); }

console.log('\nR245 acceptance ' + W + ': ' + pass + ' passed, ' + fail + ' failed' + (errs.length ? ' — page errors: ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close(); process.exit(fail ? 1 : 0);
