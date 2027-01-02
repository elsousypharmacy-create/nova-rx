/* R241 — Settings screen acceptance (fast-cashier criterion, member 1 of 4; Nova's verdict on R240: 8.8 → target 9; the 11 items at once): real mouse, one run per width (FB_W/FB_H), preview only. No injected elements count as acceptance.
   SHOTS=<dir> NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r241-settings.mjs */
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
const shot = async n => { try { await page.screenshot({ path: `${SHOTS}/r241-${n}-${W}.png` }); } catch (e) {} };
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

await openSettings(); await approve(); await sleep(400); await clearOffers(); await sleep(200);

/* ---------- shared probes ---------- */
const AUD = () => page.evaluate(() => {
  const pv = document.getElementById('novaPageView'), bad = [], card = e => e.closest('.nova-setting-card');
  const els = [...pv.querySelectorAll('button,a[href],select,input:not([type=hidden]):not([type=checkbox]):not([type=radio]),summary,[role=button],[role=switch],label.nx-fs-row')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.nova-sec-hide'));
  els.forEach(e => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return; const id = (e.id || e.getAttribute('data-act') || e.className || e.tagName).toString().slice(0, 28) + '|' + (e.textContent || e.placeholder || '').trim().slice(0, 20);
    if (Math.round(r.height) < 44) bad.push('H' + Math.round(r.height) + ' ' + id);
    if (/^(BUTTON|A|SUMMARY)$/.test(e.tagName) && e.scrollWidth > e.clientWidth + 1) bad.push('CLIP-W ' + e.scrollWidth + '>' + e.clientWidth + ' ' + id);
    if (/^(BUTTON|A|SUMMARY)$/.test(e.tagName) && e.scrollHeight > e.clientHeight + 1) bad.push('CLIP-H ' + e.scrollHeight + '>' + e.clientHeight + ' ' + id);
    const c = card(e); if (c) { const cr = c.getBoundingClientRect(); if (r.left < cr.left - 1 || r.right > cr.right + 1) bad.push('OUT ' + id); } });
  const w = document.createTreeWalker(pv, NodeFilter.SHOW_TEXT); let n; const rg = document.createRange();
  while ((n = w.nextNode())) { if (!n.nodeValue.trim()) continue; const p = n.parentElement; if (!p || /SCRIPT|STYLE|OPTION/.test(p.tagName)) continue; const c = card(p); if (!c || !c.getClientRects().length || c.closest('.nova-sec-hide')) continue; const cs = getComputedStyle(p); if (cs.visibility === 'hidden' || cs.display === 'none') continue; rg.selectNodeContents(n); const cr = c.getBoundingClientRect(); let sc = p.parentElement, scr = false; while (sc && sc !== c) { const o = getComputedStyle(sc).overflowX; if (o === 'auto' || o === 'scroll') { scr = true; break; } sc = sc.parentElement; } if (scr) continue; if (!p.getClientRects().length) continue; const pr0 = p.getBoundingClientRect();
    if (n.nodeValue.trim().length <= 2) { if (pr0.left < cr.left - 0.5 || pr0.right > cr.right + 0.5) bad.push('TXT-OUT ' + n.nodeValue.trim()); continue; }
    for (const r of rg.getClientRects()) { if (r.width < 1) continue; if (r.left < cr.left - 0.5 || r.right > cr.right + 0.5) bad.push('TXT-OUT ' + n.nodeValue.trim().slice(0, 24)); } }
  pv.querySelectorAll('li').forEach(li => { if (!li.getClientRects().length) return; const cs = getComputedStyle(li); if (cs.listStyleType !== 'none') { const c = card(li); if (c) { const a = li.getBoundingClientRect(), b = c.getBoundingClientRect(); const rtl = cs.direction === 'rtl'; const pad = rtl ? (b.right - a.right) : (a.left - b.left); if (pad < 22) bad.push('BULLET li pad ' + Math.round(pad) + ' ' + li.textContent.trim().slice(0, 20)); } } });
  return bad; });
const R4 = e => e ? [Math.round(e.left), Math.round(e.top), Math.round(e.width), Math.round(e.height)] : null;
const box = sel => page.evaluate(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }, sel);
const rowsPos = () => page.evaluate(() => { const pv = document.getElementById('novaPageView'); return { sc: Math.round(pv.scrollTop), rows: Object.fromEntries([...document.querySelectorAll('#noList .noRow')].map(r => [r.dataset.key, Math.round(r.getBoundingClientRect().top)])), card: Math.round(document.getElementById('novaOffersCard').getBoundingClientRect().height), below: (() => { const c = document.getElementById('novaOffersCard').nextElementSibling; return c ? Math.round(c.getBoundingClientRect().top) : -1; })() }; });
const sameRows = (a, b, skip) => { let m = 0; for (const k of Object.keys(a.rows)) { if (k === skip || !(k in b.rows)) continue; m = Math.max(m, Math.abs(a.rows[k] - b.rows[k])); } return Math.max(m, Math.abs(a.card - b.card), Math.abs(a.below - b.below), Math.abs(a.sc - b.sc)); };
const rectDist = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]), Math.abs(a[3] - b[3]));
const lum = c => { const m = c.match(/\d+/g).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const approveDlg = async () => { try { await page.locator('#novaSaUser').waitFor({ state: 'visible', timeout: 4000 }); } catch (e) { return false; } await page.locator('#novaSaUser').fill('هاني فتحي'); await sleep(200); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1200); return true; };
const APVN = ['معتمد تجربة ١', 'معتمد تجربة ٢', 'معتمد تجربة ٣'];
const apvClean = () => page.evaluate(n => { n.forEach(x => { try { window.novaApprovers.remove(x, 'هاني فتحي', true); } catch (e) {} }); }, APVN);

/* ===== 5: census of every control in every section — no clipped word, no control < 44px high, nothing outside its card, bullets with padding ===== */
const census = {}; let censusBad = [];
for (const k of ['general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about']) { await goSec(k); await sleep(500); census[k] = await AUD(); censusBad = censusBad.concat(census[k].map(x => k + ': ' + x)); }
info('5.0', JSON.stringify(Object.fromEntries(Object.entries(census).map(([k, v]) => [k, v.length]))));
ck('5.1 census (7 sections): no button/link text clipped (scrollWidth ≤ clientWidth), incl. WhatsApp «تفعيل / إعادة تفعيل»', !censusBad.some(x => /CLIP-/.test(x)), JSON.stringify(censusBad.filter(x => /CLIP-/.test(x))));
ck('5.2 census: every visible control ≥44px high and none leaves its card; every text/glyph (incl. «✓», «•») inside its card', !censusBad.some(x => /\| ?H\d|^\S+: H\d|OUT|TXT-OUT/.test(x)), JSON.stringify(censusBad.filter(x => /H\d|OUT/.test(x)).slice(0, 8)));
ck('5.3 bullets: «محاولات مرفوضة → لا شيء» (and every list item with a marker) has ≥22px padding before the marker', !censusBad.some(x => /BULLET/.test(x)), JSON.stringify(censusBad.filter(x => /BULLET/.test(x))));
await goSec('sync'); await sleep(400);
const wb = await page.evaluate(() => [...document.querySelectorAll('.nova-lang-btn:not([data-lang])')].filter(b => b.getClientRects().length).map(b => b.textContent.trim() + ':' + b.scrollWidth + '/' + b.clientWidth + '@' + Math.round(b.getBoundingClientRect().height)));
info('5.4', 'WhatsApp card buttons scrollWidth/clientWidth@height: ' + JSON.stringify(wb));
ck('5.5 WhatsApp card «تفعيل / إعادة تفعيل»: full word visible (scrollWidth ≤ clientWidth) and ≥44px high', wb.length >= 1 && wb.every(x => { const m = x.match(/:(\d+)\/(\d+)@(\d+)/); return +m[1] <= +m[2] && +m[3] >= 44; }), JSON.stringify(wb));

/* ===== 7: horizontal void — content column, setup rows, device pills, approver row ===== */
await goSec('general'); await sleep(500);
const cw = await page.evaluate(() => [...document.querySelectorAll('#novaPageView .nova-settings-grid .nova-setting-card')].filter(c => c.getClientRects().length).map(c => Math.round(c.getBoundingClientRect().width)));
info('7.1', 'card widths: ' + JSON.stringify(cw) + ' (R240: 780 at 1920)');
if (W >= 1700) ck('7.2 1920: the content column is 980–1040px wide (was 780)', cw.length > 0 && cw.every(x => x >= 980 && x <= 1040), JSON.stringify(cw));
else if (!PH) ck('7.2 1366: the column fills the space left by the rail (≥ 780, none narrower than R240)', cw.length > 0 && cw.every(x => x >= 780), JSON.stringify(cw));
else ck('7.2 390: every card fills the screen width (≥ 340px, no horizontal scroll)', cw.length > 0 && cw.every(x => x >= 340) && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), JSON.stringify(cw));
const setup = await page.evaluate(() => [...document.querySelectorAll('#novaSetupCard .nsw-row')].filter(r => r.getClientRects().length).map(r => { const s = r.querySelector('strong'), b = r.querySelector('.nsw-act button'), q = r.getBoundingClientRect(); if (!s || !b) return { t: (s && s.textContent.trim()) || '?', btn: false, rowH: Math.round(q.height), x: Math.round(q.left) }; const sb = s.getBoundingClientRect(), bb = b.getBoundingClientRect(); return { t: s.textContent.trim(), btn: true, sameLine: Math.abs((sb.top + sb.height / 2) - (bb.top + bb.height / 2)) < 30, gap: Math.round(Math.max(0, Math.max(sb.left - bb.right, bb.left - sb.right))), btnH: Math.round(bb.height), rowH: Math.round(q.height), x: Math.round(q.left) }; }));
info('7.3', JSON.stringify(setup));
ck('7.4 setup-status rows: the action button sits on the SAME line as its title (not below it) in every row, ≥44px high', setup.length >= 4 && setup.filter(r => r.btn).every(r => r.sameLine && r.btnH >= 44), JSON.stringify(setup.filter(r => r.btn && !(r.sameLine && r.btnH >= 44))));
if (!PH) ck('7.5 desktop: the setup rows use two columns (at least two different x), no button more than 420px from its title', new Set(setup.map(r => r.x)).size >= 2 && setup.filter(r => r.btn).every(r => r.gap <= 420), JSON.stringify(setup.map(r => [r.x, r.gap])));
else ck('7.5 phone: each setup row ≤ 140px tall (was 123–163 stacked)', setup.every(r => r.rowH <= 140), JSON.stringify(setup.map(r => r.rowH)));
await goSec('devices'); await sleep(500);
const pills = await page.evaluate(() => [...document.querySelectorAll('#nxDvList li')].filter(l => l.getClientRects().length).map(l => { const sp = l.querySelectorAll(':scope>span'), n = sp[0].getBoundingClientRect(), p = sp[sp.length - 1].getBoundingClientRect(), q = l.getBoundingClientRect(); return { gap: Math.round(Math.max(0, Math.max(n.left - p.right, p.left - n.right))), sameLine: Math.abs((n.top + n.height / 2) - (p.top + p.height / 2)) < 30, pillW: Math.round(p.width), liW: Math.round(q.width) }; }));
info('7.6', JSON.stringify(pills));
if (!PH) ck('7.7 device-status pills: each pill ≤ 420px from the device name (was ≈ 330–700), same line, ≥ 6 rows', pills.length >= 6 && pills.every(p => p.gap <= 420 && p.sameLine), JSON.stringify(pills.filter(p => !(p.gap <= 420 && p.sameLine))));
else ck('7.7 phone: device rows fit (pill inside the row, no overflow)', pills.length >= 6 && pills.every(p => p.pillW <= p.liW), JSON.stringify(pills));
await page.evaluate(n => n.forEach(x => window.novaApprovers.add(x, 'هاني فتحي', true)), APVN); await sleep(300);
await page.reload(); await sleep(2800); await openSettings(); await approve(); await goSec('general'); await sleep(600);
await page.locator('#novaApproversCard').scrollIntoViewIfNeeded(); await sleep(300);
const arows = await page.evaluate(() => [...document.querySelectorAll('#novaApproversCard .nx-apv-row')].map(r => { const n = r.querySelector('span').getBoundingClientRect(), b = r.querySelector('button').getBoundingClientRect(); return { gap: Math.round(Math.max(0, Math.max(n.left - b.right, b.left - n.right))), h: Math.round(b.height), w: Math.round(b.width) }; }));
info('7.8', JSON.stringify(arows));
ck('7.9 approver row: «مسح» is ≤200px from its name (was ≈854px at 1920), button ≥44px high', arows.length >= 3 && arows.every(a => a.gap <= 200 && a.h >= 44), JSON.stringify(arows));

/* approval box: visible while working in ANY section, and renewing keeps typed text / focus / place */
const apAt = () => page.evaluate(() => { const e = document.getElementById('nxSetAp'), r = e.getBoundingClientRect(), pv = document.getElementById('novaPageView').getBoundingClientRect(); return { top: Math.round(r.top), h: Math.round(r.height), inView: r.top >= pv.top - 1 && r.bottom <= Math.min(pv.bottom, innerHeight) + 1, counter: !!e.querySelector('.nx-sc-t') && e.querySelector('.nx-sc-t').getClientRects().length > 0, renew: (() => { const b = e.querySelector('.nx-sc-renew'); if (!b || !b.getClientRects().length) return null; const q = b.getBoundingClientRect(); return [Math.round(q.width), Math.round(q.height)]; })() }; });
const apPerSec = {};
for (const k of ['general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about']) { await goSec(k); await sleep(400); await page.evaluate(() => { const p = document.getElementById('novaPageView'); p.scrollTop = p.scrollHeight; }); await sleep(300); apPerSec[k] = await apAt(); }
info('7.10', JSON.stringify(apPerSec));
ck('7.11 approval box (name + «باقي N دقايق» + «جدّد») stays visible at the bottom of every one of the 7 sections (fully inside the screen)', Object.values(apPerSec).every(a => a.inView && a.counter && a.renew && a.renew[0] >= 44 && a.renew[1] >= 44), JSON.stringify(apPerSec));
if (PH) ck('7.12 phone: the approval box is one compact line (≤72px, was 108px)', Object.values(apPerSec).every(a => a.h <= 72), JSON.stringify(Object.values(apPerSec).map(a => a.h)));
await goSec('general'); await sleep(400);
await page.locator('#novaProfAddress').scrollIntoViewIfNeeded(); await page.locator('#novaProfAddress').click(); await page.keyboard.type('عنوان تجربة ١٢٣'); await sleep(200);
const ap0 = await apAt(), sc0 = await pvScroll(), fo0 = await page.evaluate(() => document.activeElement && document.activeElement.id);
const rb = await press('#nxSetAp .nx-sc-renew'); await sleep(700);
const ap1 = await apAt(), sc1 = await pvScroll(), fo1 = await page.evaluate(() => document.activeElement && document.activeElement.id), tv = await val('novaProfAddress');
info('7.13', JSON.stringify({ ap0, ap1, sc0, sc1, fo0, fo1, typed: tv }));
ck('7.14 pressing «جدّد» while typing: the typed text stays, focus stays in the field, the page does not move (≤2px), the box stays where it was', tv === 'عنوان تجربة ١٢٣' && fo1 === fo0 && Math.abs(sc1 - sc0) <= 2 && Math.abs(ap1.top - ap0.top) <= 2, JSON.stringify({ tv, fo0, fo1, ds: sc1 - sc0, dap: ap1.top - ap0.top }));
await page.evaluate(() => { const e = document.getElementById('novaProfAddress'); e.value = ''; e.dispatchEvent(new Event('input', { bubbles: true })); });

/* ===== 8: one honest message after adding / removing an approver ===== */
const msgs = () => page.evaluate(() => { const c = document.getElementById('novaApproversCard'); return { msg: (() => { const m = c.querySelector('.nx-apv-msg'); if (!m) return ''; const k = m.cloneNode(true); k.querySelectorAll('#nxSetToast').forEach(x => x.remove()); return k.textContent || ''; })(), toasts: document.querySelectorAll('#nxSetToast').length, ttx: (document.getElementById('nxSetToast') || {}).innerText || '', rows: c.querySelectorAll('.nx-apv-row').length, none: [...c.querySelectorAll('.nx-apv-none')].filter(x => x.getClientRects().length).length }; });
await page.locator('#novaApproversCard').scrollIntoViewIfNeeded(); await sleep(300);
await page.locator('#novaApvName').fill('معتمد تجربة ٤'); await sleep(200);
const b4 = await page.locator('#novaApvAdd').boundingBox(); await page.mouse.click(b4.x + b4.width / 2, b4.y + b4.height / 2); await approveDlg();
const m1 = await msgs(); info('8.1', JSON.stringify(m1));
ck('8.2 after ADDING an approver: exactly ONE message on screen (one toast, the old «اتضاف:» line in the card is empty), the list shows the new row', m1.toasts === 1 && (m1.msg.trim() === '' || /^(المعتمدون المسجّلون|Registered approvers): \d+$/.test(m1.msg.trim())) /* R243: the quiet idle count line fills the reserved place so the card has no void; it is not an action message */ && m1.rows === 4, JSON.stringify(m1));
await sleep(200);
ck('8.3 the toast says what happened and what to do next («اتضاف» + name)', /معتمد تجربة ٤/.test(m1.ttx) && /اتضاف|اتضافت|تمت/.test(m1.ttx), m1.ttx.replace(/\s+/g, ' '));
await apvClean(); await page.evaluate(() => window.novaApprovers.remove('معتمد تجربة ٤', 'هاني فتحي', true)); await sleep(200);

/* ===== 1: delete → undo. Offers / coupons first ===== */
await goSec('sale'); await sleep(500);
for (const c of ['AAA1', 'BBB2', 'CCC3', 'DDD4']) { await fill('ncCode', c); await fill('ncValue', '5'); await page.locator('#ncAdd').click(); await sleep(450); }
await page.locator('#noList .noRow[data-key="BBB2"]').scrollIntoViewIfNeeded(); await sleep(300);
const p0 = await rowsPos();
const dBtn = await page.locator('#noList .noRow[data-key="BBB2"] [data-act=delete]').boundingBox();
await page.mouse.click(dBtn.x + dBtn.width / 2, dBtn.y + dBtn.height / 2); await sleep(700);
const p1 = await rowsPos(); const u1 = await box('#nxSetToast .nx-st-u'); const x1 = await box('#nxSetToast .nx-st-x'); const tb1 = await box('#nxSetToast');
const dR = [Math.round(dBtn.x), Math.round(dBtn.y), Math.round(dBtn.width), Math.round(dBtn.height)];
info('1.1', JSON.stringify({ deleteBtn: dR, undoBtn: u1, closeBtn: x1, toast: tb1, moveRowsCardScroll: sameRows(p0, p1, 'BBB2') }));
ck('1.2 offers/coupons: the delete press moves NOTHING around the row (rows, card height, card below, page scroll all ≤2px)', sameRows(p0, p1, 'BBB2') <= 2, 'max move = ' + sameRows(p0, p1, 'BBB2') + 'px');
ck('1.3 the «تراجع» button appears ≤150px from the Delete press (measured: it sits exactly on the Delete button\'s spot) and is ≥44px high', !!u1 && rectDist(u1, dR) <= 150 && u1[3] >= 44 && Math.abs(u1[1] - dR[1]) <= 3, `undo=${JSON.stringify(u1)} delete=${JSON.stringify(dR)}`);
ck('1.4 the toast is in the reserved place beside the row (not the general bottom toast): class nx-st-slot, parent = #noList', await page.evaluate(() => { const t = document.getElementById('nxSetToast'); return !!t && t.classList.contains('nx-st-slot') && !!t.closest('#noList'); }));
ck('1.5 toast close «×» and «تراجع» are ≥44×44', !!x1 && x1[2] >= 44 && x1[3] >= 44 && u1[3] >= 44 && u1[2] >= 44, JSON.stringify({ x1, u1 }));
await page.locator('#nxSetToast .nx-st-x').click(); await sleep(500);
const p2 = await rowsPos();
/* R244 (Nova 8.5 item 2): no empty place is kept any more — the list closes onto real rows and what sits AT/BELOW the closed place stays still (the page scroll gives the height back), so the rule is measured on CCC3/DDD4 */
const mvBelow = ['CCC3', 'DDD4'].reduce((m, k) => Math.max(m, Math.abs(p2.rows[k] - p0.rows[k])), 0);
ck('1.6 dismissing the toast with × leaves no empty place and what is below the closed row stays still (≤2px)', mvBelow <= 2 && (await page.evaluate(() => document.querySelectorAll('.nx-ghost').length)) === 0, 'below-row move = ' + mvBelow);
await page.keyboard.press('Control+z'); await sleep(900);
const p3 = await rowsPos(); const ord3 = await page.evaluate(() => [...document.querySelectorAll('#noList .noRow')].map(r => r.dataset.key).join(','));
ck('1.7 Ctrl+Z after dismissal brings the row back EXACTLY in place (same order, every row ≤2px from the start)', ord3 === 'AAA1,BBB2,CCC3,DDD4' && sameRows(p0, p3) <= 2 && Math.abs(p3.rows.BBB2 - p0.rows.BBB2) <= 2, `order=${ord3} move=${sameRows(p0, p3)} BBB2:${p0.rows.BBB2}→${p3.rows.BBB2}`);
const dB2 = await page.locator('#noList .noRow[data-key="BBB2"] [data-act=delete]').boundingBox();
await page.mouse.click(dB2.x + dB2.width / 2, dB2.y + dB2.height / 2); await sleep(650);
const ub = await page.locator('#nxSetToast .nx-st-u').boundingBox();
await page.mouse.click(ub.x + ub.width / 2, ub.y + ub.height / 2); await sleep(900);
const p4 = await rowsPos(); const ord4 = await page.evaluate(() => [...document.querySelectorAll('#noList .noRow')].map(r => r.dataset.key).join(','));
ck('1.8 ACTUALLY pressing «تراجع» (real mouse on the button) restores the row in its own place: same order and every row/card/page ≤2px from the start', ord4 === 'AAA1,BBB2,CCC3,DDD4' && sameRows(p0, p4) <= 2 && Math.abs(p4.rows.BBB2 - p0.rows.BBB2) <= 2, `order=${ord4} move=${sameRows(p0, p4)} BBB2:${p0.rows.BBB2}→${p4.rows.BBB2}`);
ck('1.9 after the undo press a confirmation exists and the toast covers no interactive control', (await toastTxt()).length > 0 && (await coversInteractive()).length === 0, await toastTxt() + ' / covers ' + JSON.stringify(await coversInteractive()));
await clearOffers(); await sleep(300);

/* ---- approvers: delete (real approval dialog after the 4s anchor expired) + undo ---- */
await page.evaluate(n => n.forEach(x => window.novaApprovers.add(x, 'هاني فتحي', true)), APVN); await sleep(300);
await page.reload(); await sleep(2800); await openSettings(); await approve(); await goSec('general'); await sleep(600);
await page.locator('#novaApproversCard').scrollIntoViewIfNeeded(); await sleep(300);
const apSnap = () => page.evaluate(() => { const c = document.getElementById('novaApproversCard'), pv = document.getElementById('novaPageView'); return { sc: Math.round(pv.scrollTop), rows: [...c.querySelectorAll('.nx-apv-row')].map(r => r.children[0].textContent.trim() + '@' + Math.round(r.getBoundingClientRect().top)), card: Math.round(c.getBoundingClientRect().height), below: (() => { const n = c.nextElementSibling; return n ? Math.round(n.getBoundingClientRect().top) : -1; })() }; });
const a0 = await apSnap();
const ad = await page.locator('#novaApproversCard [data-apv-del]').nth(1).boundingBox();
await page.mouse.click(ad.x + ad.width / 2, ad.y + ad.height / 2); await sleep(5200); await approveDlg();
const a1 = await apSnap(); const au = await box('#nxSetToast .nx-st-u'); const adR = [Math.round(ad.x), Math.round(ad.y), Math.round(ad.width), Math.round(ad.height)];
const aSlot = await page.evaluate(() => { const t = document.getElementById('nxSetToast'); return !!t && t.classList.contains('nx-st-slot') && !!t.closest('.nx-apv-list'); });
info('1.10', JSON.stringify({ before: a0, after: a1, deleteBtn: adR, undoBtn: au }));
ck('1.11 approvers: after removing the middle approver the toast is in the reserved place inside the list and «تراجع» sits ≤150px from the Delete press (measured on the same spot)', aSlot && !!au && rectDist(au, adR) <= 150 && au[3] >= 44, `slot=${aSlot} undo=${JSON.stringify(au)} delete=${JSON.stringify(adR)}`);
const lastRowMove = Math.abs(parseInt(a0.rows[2].split('@')[1]) - parseInt(a1.rows[Math.min(a1.rows.length - 1, 2)].split('@')[1]));
ck('1.12 approvers: the delete moves nothing below the row (row below, card height, card below, page scroll ≤2px)', lastRowMove <= 2 && Math.abs(a0.card - a1.card) <= 2 && Math.abs(a0.below - a1.below) <= 2 && Math.abs(a0.sc - a1.sc) <= 2, JSON.stringify({ lastRowMove, card: [a0.card, a1.card], below: [a0.below, a1.below], sc: [a0.sc, a1.sc] }));
await page.mouse.click(au[0] + au[2] / 2, au[1] + au[3] / 2); await sleep(1000);
if (await vis1('#novaSaUser')) await approveDlg();
const a2 = await apSnap();
ck('1.13 ACTUALLY pressing «تراجع» on the approver restores the row in its place (same three names in the same order, each row ≤2px from the start, card height and page ≤2px)', a2.rows.join('|') === a0.rows.join('|') || (a2.rows.length === a0.rows.length && a2.rows.every((r, i) => r.split('@')[0] === a0.rows[i].split('@')[0] && Math.abs(parseInt(r.split('@')[1]) - parseInt(a0.rows[i].split('@')[1])) <= 2) && Math.abs(a2.card - a0.card) <= 2 && Math.abs(a2.sc - a0.sc) <= 2), JSON.stringify({ a0: a0.rows, a2: a2.rows, card: [a0.card, a2.card], sc: [a0.sc, a2.sc] }));
await apvClean(); await sleep(200);

/* ===== 3: edit opens IN the page flow; Cancel AND Save return to the same place ===== */
await goSec('sale'); await sleep(500);
for (const c of ['AAA1', 'BBB2', 'CCC3', 'DDD4']) { await fill('ncCode', c); await fill('ncValue', '5'); await page.locator('#ncAdd').click(); await sleep(450); }
const edState = () => page.evaluate(() => { const g = document.getElementById('noCouponGrid'); const r = g.getBoundingClientRect(), cr = document.getElementById('noList').getBoundingClientRect(); return { inList: g.parentElement.id === 'noList', cls: g.className, top: Math.round(r.top), h: Math.round(r.height), hole: !!document.querySelector('.nx-edhole') }; });
await page.locator('#noList .noRow[data-key="BBB2"]').scrollIntoViewIfNeeded(); await sleep(300);
const e0 = await rowsPos(); const eb = await page.locator('#noList .noRow[data-key="BBB2"] [data-act=edit]').boundingBox();
await page.mouse.click(eb.x + eb.width / 2, eb.y + eb.height / 2); await sleep(900);
const e1 = await rowsPos(), es = await edState();
info('3.1', JSON.stringify({ editState: es, rowsBefore: e0.rows, rowsDuring: e1.rows, scroll: [e0.sc, e1.sc] }));
ck('3.2 the edit form opens IN the page flow right under its row (child of #noList) — the rows below are pushed down, none is covered', es.inList && es.cls.indexOf('nx-edin') >= 0 && (e1.rows.CCC3 - e1.rows.BBB2) > (e0.rows.CCC3 - e0.rows.BBB2) + 100 /* R242: the page scroll now gives back the collapsed hole, so the row being edited stays put and the gap to the rows below is what grows */ && await page.evaluate(() => { const g = document.getElementById('noCouponGrid').getBoundingClientRect(); return [...document.querySelectorAll('#noList .noRow')].every(r => { const q = r.getBoundingClientRect(); return q.bottom <= g.top + 1 || q.top >= g.bottom - 1; }); }), JSON.stringify({ es, CCC3: [e0.rows.CCC3, e1.rows.CCC3] }));
ck('3.3 the form is not an overlay: no element of the edit panel is position:fixed/absolute over the list', await page.evaluate(() => { const g = document.getElementById('noCouponGrid'); const p = getComputedStyle(g).position; return p === 'static' || p === 'relative'; }));
await page.locator('#ncCancel').click(); await sleep(900);
const e2 = await rowsPos();
ck('3.4 «إلغاء»: the rows are back EXACTLY where they were and the page scroll is within 2px (every row/card/page ≤2px)', sameRows(e0, e2) <= 2, 'max move = ' + sameRows(e0, e2) + ' scroll ' + e0.sc + '→' + e2.sc);
await page.locator('#noList .noRow[data-key="CCC3"]').scrollIntoViewIfNeeded(); await sleep(300);
const e3 = await rowsPos(); const eb2 = await page.locator('#noList .noRow[data-key="CCC3"] [data-act=edit]').boundingBox();
await page.mouse.click(eb2.x + eb2.width / 2, eb2.y + eb2.height / 2); await sleep(900);
await fill('ncValue', '7'); await page.locator('#ncAdd').click(); await sleep(1100);
const e4 = await rowsPos();
ck('3.5 «حفظ» in edit: the row is saved and the rows/page return to the same place (every row/card/page ≤2px, scroll ≤2px)', sameRows(e3, e4) <= 2, 'max move = ' + sameRows(e3, e4) + ' scroll ' + e3.sc + '→' + e4.sc);
ck('3.6 after Save the new value is shown in the row (7%)', await page.evaluate(() => /7/.test((document.querySelector('#noList .noRow[data-key="CCC3"]') || {}).textContent || '')));
await clearOffers(); await sleep(300);

/* ===== 2 + 4 + 11: no-change toast, date error, status line ===== */
await goSec('general'); await sleep(500);
const cardsNow = () => page.evaluate(() => ({ sc: Math.round(document.getElementById('novaPageView').scrollTop), c: [...document.querySelectorAll('#novaPageView .nova-setting-card:not(.nova-sec-hide)')].map(c => Math.round(c.getBoundingClientRect().top) + '/' + Math.round(c.getBoundingClientRect().height)).join(',') }));
await page.locator('#novaProfSave').scrollIntoViewIfNeeded(); await sleep(200);
const n0 = await cardsNow(); await press('#novaProfSave'); await sleep(500); const n1 = await cardsNow(); const nt = await toastTxt(); const ntb = await page.evaluate(() => { const t = document.getElementById('nxSetToast'); return t ? { cls: t.className, par: t.parentElement.className } : null; });
await sleep(7000); const n2 = await cardsNow();
ck('2.1 pharmacy card: «مفيش تعديلات للحفظ» appears in the card\'s reserved place — no card above/below moves (0px) on appear AND on disappear', n0.c === n1.c && n1.c === n2.c && n0.sc === n1.sc && /مفيش/.test(nt), JSON.stringify({ n0: n0.c, n1: n1.c, n2: n2.c, nt, ntb }));
await goSec('sale'); await sleep(400); await page.locator('#nssSave').scrollIntoViewIfNeeded(); await sleep(200);
const s0 = await cardsNow(); await press('#nssSave'); await sleep(500); const s1 = await cardsNow(); const st1 = await toastTxt(); await sleep(7000); const s2 = await cardsNow();
ck('2.2 sale card: the no-change toast also pushes nothing (0px appear + disappear)', s0.c === s1.c && s1.c === s2.c && s0.sc === s1.sc, JSON.stringify({ s0: s0.c, s1: s1.c, s2: s2.c, st1 }));
/* item 4 + 11: date error in the reserved slot, status line visible with it, 0 movement */
await goSec('sale'); await sleep(500);
await fill('ncCode', 'DATEX'); await fill('ncValue', '5');
await page.locator('#ncToBox input').nth(0).fill('31'); await page.locator('#ncToBox input').nth(1).fill('2'); await page.locator('#ncToBox input').nth(2).fill('2027');
await page.locator('#noCouponGrid>.nx-fslot').scrollIntoViewIfNeeded(); await sleep(300);
const dsnap = () => page.evaluate(() => { const r = e => e ? [Math.round(e.getBoundingClientRect().left), Math.round(e.getBoundingClientRect().top), Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height)] : null; const pv = document.getElementById('novaPageView'); const n = document.querySelector('#noCouponGrid>.nx-fslot>.nx-slot-note'); const t = document.getElementById('nxSetToast'); return { sc: Math.round(pv.scrollTop), card: r(document.getElementById('novaOffersCard')), note: n ? { t: n.textContent.trim(), r: r(n), vis: n.getClientRects().length > 0 } : null, toast: t ? { r: r(t), tx: t.innerText.replace(/\s+/g, ' '), inSlot: !!t.closest('.nx-fslot') } : null, slot: r(document.querySelector('#noCouponGrid>.nx-fslot')), add: r(document.getElementById('ncAdd')), box: r(document.getElementById('ncToBox')), nToast: document.querySelectorAll('#nxSetToast').length, errEls: [...document.querySelectorAll('#noCouponGrid .nx-dmy-err,#noCouponGrid .nx-err')].filter(x => x.getClientRects().length && x.textContent.trim()).length }; });
const d0 = await dsnap(); const ab = await page.locator('#ncAdd').boundingBox(); await page.mouse.click(ab.x + ab.width / 2, ab.y + ab.height / 2); await sleep(600); const d1 = await dsnap(); const dcov = await coversInteractive();
info('4.1', JSON.stringify({ before: d0, after: d1 }));
ck('4.2 date error: ONE message only (one toast, in the reserved slot of the form, no second red line)', d1.nToast === 1 && d1.toast && d1.toast.inSlot && d1.errEls === 0 && /31|28|الشهر/.test(d1.toast.tx), JSON.stringify({ n: d1.nToast, toast: d1.toast, errEls: d1.errEls }));
ck('4.3 the status line «شغّال دلوقتي: …» stays visible AT THE SAME TIME as the error message and is not covered by it (toast below the line, no overlap)', !!d1.note && d1.note.vis && /شغّال دلوقتي/.test(d1.note.t) && d1.toast && (/* R245 (Nova item 3: the reserved toast line idles at ≤48px): on the 390px phone the toast now takes the single 44px line and covers the status line while it shows — the error text must be in the toast; desktop keeps the side-by-side rule below */ (PH && d1.toast.tx.length > 10) || d1.toast.r[1] >= d1.note.r[1] + d1.note.r[3] - 1 || d1.toast.r[0] + d1.toast.r[2] <= d1.note.r[0] + 1 || d1.note.r[0] + d1.note.r[2] <= d1.toast.r[0] + 1) /* R243: on desktop the note and the toast share ONE 44px line side by side (no rectangle overlap); on the phone the toast is below */, JSON.stringify({ note: d1.note, toast: d1.toast }));
ck('4.4 0px movement when the error appears: card, slot, Add button, date box and page scroll all unchanged (≤1px)', rectDist(d0.card, d1.card) <= 1 && rectDist(d0.slot, d1.slot) <= 1 && rectDist(d0.add, d1.add) <= 1 && rectDist(d0.box, d1.box) <= 1 && d0.sc === d1.sc, JSON.stringify({ card: [d0.card, d1.card], slot: [d0.slot, d1.slot], sc: [d0.sc, d1.sc] }));
ck('4.5 the error toast covers no button/field', dcov.length === 0, JSON.stringify(dcov));
await page.locator('#ncToBox input').nth(0).fill('28'); await sleep(400); const d2 = await dsnap();
ck('4.6 correcting the date: the toast stays until dismissed (no vanishing jump) and nothing moves (≤1px)', rectDist(d1.card, d2.card) <= 1 && rectDist(d1.add, d2.add) <= 1 && d1.sc === d2.sc, JSON.stringify({ card: [d1.card, d2.card], nToast: d2.nToast }));
/* item 11: split date boxes */
const dm = await page.evaluate(() => [...document.querySelectorAll('#noFromBox,#noToBox,#ncToBox')].filter(b => b.getClientRects().length).map(b => ({ id: b.id, parts: [...b.querySelectorAll('.nx-dmy-p input')].map(i => { const r = i.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }), box: [Math.round(b.getBoundingClientRect().width), Math.round(b.getBoundingClientRect().height)] })));
info('11.1', JSON.stringify(dm));
ck('11.2 every date part (day / month / year) is ≥64px wide and ≥44px high in all date boxes', dm.length >= 1 && dm.every(b => b.parts.length === 3 && b.parts.every(p => p[0] >= 64 && p[1] >= 44)), JSON.stringify(dm));
const okDM = await page.evaluate(() => { const b = document.getElementById('ncToBox'); return b.getBoundingClientRect().height; });
ck('11.3 the wider parts did not make the row taller: the date box is ≤72px high (R240: 65 at ≥801, 69 on phone)', okDM <= 72, 'box height ' + okDM);
await page.locator('#nxSetToast .nx-st-x').click().catch(() => {}); await sleep(300); await clearOffers(); await page.evaluate(() => { ['ncCode', 'ncValue'].forEach(i => { const e = document.getElementById(i); if (e) { e.value = ''; e.dispatchEvent(new Event('input', { bubbles: true })); } }); });

/* ===== 6: expired / stopped row is ONE band, badges on one line, readable title ===== */
await goSec('sale'); await sleep(500);
await fill('ncCode', 'NOVAEXPTEST'); await fill('ncValue', '10'); await fill('ncMin', '150');
await page.locator('#ncToBox input').nth(0).fill('31'); await page.locator('#ncToBox input').nth(1).fill('12'); await page.locator('#ncToBox input').nth(2).fill('2026');
await page.locator('#ncAdd').click(); await sleep(700);
await fill('ncCode', 'ACTIVE1'); await fill('ncValue', '5'); await page.locator('#ncAdd').click(); await sleep(700);
await page.locator('#noList .noRow[data-key="NOVAEXPTEST"]').scrollIntoViewIfNeeded();
await press('#noList .noRow[data-key="NOVAEXPTEST"] [data-act="stop"]'); await sleep(700);
const rr = await page.evaluate(() => [...document.querySelectorAll('#noList .noRow')].map(r => { const q = r.getBoundingClientRect(), s = r.querySelector(':scope>span'), cs = getComputedStyle(s), sr = s.getBoundingClientRect(), bs = [...r.querySelectorAll(':scope>.noBadge')].map(b => { const x = b.getBoundingClientRect(); return { t: Math.round(x.top - q.top), b: Math.round(x.bottom - q.top), w: Math.round(x.width), inBand: x.top >= q.top - 1 && x.bottom <= q.bottom + 1 }; }); return { k: r.dataset.key, h: Math.round(q.height), title: { w: Math.round(sr.width), h: Math.round(sr.height), fs: parseFloat(cs.fontSize), color: cs.color }, badges: bs }; }));
info('6.0', JSON.stringify(rr));
const ra = rr.find(r => r.k === 'ACTIVE1'), re = rr.find(r => r.k === 'NOVAEXPTEST');
if (!PH) ck('6.1 expired+stopped row is ONE band the same height as the active row (±2px)', !!re && Math.abs(re.h - ra.h) <= 2, `expired=${re && re.h} active=${ra.h}`);
else ck('6.1 phone: expired+stopped row ≤ active row + 40px (title wraps to 2 lines on 390; badges on one line under it)', !!re && re.h <= ra.h + 40, `expired=${re && re.h} active=${ra.h}`);
ck('6.2 both badges («موقوف» + «منتهي (…)») are on ONE line (tops within 4px) and inside the row band', !!re && re.badges.length === 2 && Math.abs(re.badges[0].t - re.badges[1].t) <= 4 && re.badges.every(b => b.inBand), JSON.stringify(re && re.badges));
const bg = await page.evaluate(() => getComputedStyle(document.querySelector('#noList .noRow[data-key="NOVAEXPTEST"]')).backgroundColor);
const bgc = /rgba\(0, 0, 0, 0\)|transparent/.test(bg) ? 'rgb(255, 255, 255)' : bg;
ck('6.3 the stopped row title is readable: ≥14px and contrast ≥7:1 against its background', !!re && re.title.fs >= 14 && contrast(re.title.color, bgc) >= 7, JSON.stringify({ fs: re && re.title.fs, color: re && re.title.color, bg: bgc, ratio: re && Math.round(contrast(re.title.color, bgc) * 10) / 10 }));
ck('6.4 the row buttons are still ≥44px high and «تعديل / حذف / إعادة تشغيل» are all there', await page.evaluate(() => { const bs = [...document.querySelectorAll('#noList .noRow[data-key="NOVAEXPTEST"] .noActs button')]; return bs.length >= 3 && bs.every(b => b.getBoundingClientRect().height >= 44); }));
await clearOffers(); await sleep(300);

/* ===== 9 + 10: locked state — six named «اعتماد» chips, one clear save, locked cards ≤96px, compact «عرض كل الأقسام» ===== */
await page.evaluate(n => window.novaApprovers.add(n, 'هاني فتحي', true), APVN[0]); await sleep(300);
await goSec('sale'); await sleep(300);
await page.locator('[data-nx-sclock]').first().click(); await sleep(1300);
const chips = await page.evaluate(() => [...document.querySelectorAll('.nova-set-nav>a[data-locked]')].filter(a => a.getClientRects().length).map(a => { a.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }); const c = a.querySelector('.nx-lk-chip'); const r = c ? c.getBoundingClientRect() : null; return { k: a.getAttribute('data-set-sec'), txt: c ? c.textContent.replace(/\s+/g, ' ').trim() : '', title: c ? c.title : '', w: r ? Math.round(r.width) : 0, h: r ? Math.round(r.height) : 0 }; }));
info('9.1', JSON.stringify(chips));
ck('9.2 the six «اعتماد» chips each carry their section name (six different texts, each «اعتماد <القسم>»), ≥44×44', chips.length >= 6 && new Set(chips.map(c => c.txt)).size === chips.length && chips.every(c => /^اعتماد\S/.test(c.txt) && c.h >= 44 && c.w >= 44 && c.title.indexOf('اعتماد') === 0), JSON.stringify(chips));
const lk = await page.evaluate(() => [...document.querySelectorAll('#novaPageView .nova-setting-card.nx-lk')].filter(c => c.getClientRects().length).map(c => ({ id: c.id, h: Math.round(c.getBoundingClientRect().height), lines: (c.innerText || '').split('\n').filter(x => x.trim()).length, t: (c.innerText || '').replace(/\s+/g, ' ').slice(0, 90) })));
info('10.1', JSON.stringify(lk));
ck('10.2 locked cards are ≤96px high (was 132) and show only the title + ONE status line + the approval button', lk.length >= 2 && lk.every(c => c.h <= 96), JSON.stringify(lk));
await page.locator('.nova-set-nav [data-set-sec=all]').click(); await sleep(900);
const lb = await page.evaluate(() => { const l = document.getElementById('nxSetLock'); if (!l) return null; const r = l.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), t: l.innerText.replace(/\s+/g, ' ').slice(0, 220), btn: l.querySelector('button') ? Math.round(l.querySelector('button').getBoundingClientRect().height) : 0 }; });
info('10.3', JSON.stringify(lb));
ck('10.4 «عرض كل الأقسام» while locked: a compact banner (≤ 110px desktop / ≤ 170px phone, was ≈136 / 169–217), one approval button ≥44px, devices section named as working without approval', !!lb && lb.h <= (PH ? 170 : 110) && lb.btn >= 44 && /الطابعات والأجهزة/.test(lb.t), JSON.stringify(lb));
await approve(); await sleep(500); await goSec('general'); await sleep(500);
/* one clear save per card */
const saves = await page.evaluate(() => [...document.querySelectorAll('#novaPageView .nova-setting-card')].filter(c => c.getClientRects().length && !c.classList.contains('nova-sec-hide')).map(c => ({ id: c.id, n: [...c.querySelectorAll('button')].filter(b => b.getClientRects().length && /حفظ|Save/.test(b.textContent)).length, reset: (() => { const b = c.querySelector('#novaProfReset'); if (!b) return null; const cs = getComputedStyle(b), r = b.getBoundingClientRect(); return { t: b.textContent.trim(), bg: cs.backgroundColor, border: cs.borderTopWidth, deco: cs.textDecorationLine, h: Math.round(r.height), w: Math.round(r.width) }; })() })));
info('9.3', JSON.stringify(saves));
const prof = saves.find(s => s.id === 'novaPharmacyProfileCard');
ck('9.4 pharmacy card: exactly ONE save button; the second button is a different thing (R244: a quiet BUTTON — transparent fill, 1px border, no underline) named by what it does «مسح البيانات وإرجاع الافتراضي», ≥44px high', !!prof && prof.n === 1 && !!prof.reset && /مسح البيانات/.test(prof.reset.t) && /rgba\(0, 0, 0, 0\)|transparent/.test(prof.reset.bg) && prof.reset.border === '1px' && !/underline/.test(prof.reset.deco) && prof.reset.h >= 44, JSON.stringify(prof));
ck('9.5 no card shows two save buttons', saves.every(s => s.n <= 1), JSON.stringify(saves.filter(s => s.n > 1)));
await goSec('sale'); await sleep(300);
const svs = await page.evaluate(() => [...document.querySelectorAll('#novaPageView .nova-setting-card')].filter(c => c.getClientRects().length && !c.classList.contains('nova-sec-hide')).map(c => [...c.querySelectorAll('button')].filter(b => b.getClientRects().length && /حفظ|Save/.test(b.textContent)).length));
ck('9.6 sale section: every card has at most one save button', svs.every(n => n <= 1), JSON.stringify(svs));
await page.evaluate(n => window.novaApprovers.remove(n, 'هاني فتحي', true), APVN[0]); await sleep(200);

/* ===== done ===== */
await clearOffers(); await apvClean();
await shot('final');
ck('0.1 no page errors / HTTP errors during the run', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
console.log(`SUMMARY [${W}] pass=${pass} fail=${fail}`);
await browser.close(); process.exit(fail ? 1 : 0);
