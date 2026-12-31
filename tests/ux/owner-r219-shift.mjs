// R219 acceptance (shift screen, pharmacy owner member 2 of 4): only this round, real mouse, at 1366x768, 1920x959 and a phone (FB_W=390 FB_H=844).
// Run: NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r219-shift.mjs
// The server must map /purchases -> purchases.html like the Worker does (tools/delivery-dev-server.mjs does; python's http.server does not).
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url); let pw; try { pw = req('@playwright/test'); } catch { pw = req('playwright'); }
const BASE = (process.env.NOVA_URL || 'http://127.0.0.1:8767/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
const W = +(process.env.FB_W || 1920), H = +(process.env.FB_H || 959), SHOTS = process.env.SHOTS || '';
const browser = await pw.chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: W < 801, hasTouch: W < 801, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(BASE.slice(0, -1)) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
await ctx.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }));
await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; });
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
let fails = 0, passes = 0;
const K = (item, name, ok, d = '') => { if (ok) passes++; else fails++; console.log((ok ? 'PASS ' : 'FAIL ') + `[item ${item}] ` + name + (ok || !d ? '' : '  ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 800))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r219-${n}-${W}.png` }); };
const txtOf = sel => ev(`const e=document.querySelector(arg); return e? e.innerText.replace(/\\s+/g,' ').trim() : null;`, sel);
const approvalUp = () => page.locator('#novaSaleApproval').isVisible().catch(() => false);
const approve = async (who, why) => { await page.locator('#novaSaUser').waitFor({ timeout: 5000 }); await page.locator('#novaSaUser').fill(who); if (why != null && await page.locator('#novaSaWhy').count()) await page.locator('#novaSaWhy').fill(why); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1000); };
const lsj = k => ev(`try { return JSON.parse(localStorage.getItem(arg)); } catch (e) { return null; }`, k);
const gotoTab = async p => { await page.locator(`.nova-tab[data-page="${p}"], [data-page="${p}"]`).first().click(); await sleep(1100); };
/* what the eye sees of an element: it is laid out, not hidden, and the element on top at its centre is itself (nothing covers it) */
const seen = sel => ev(`const e=document.querySelector(arg); if(!e||!e.getClientRects().length) return {ok:false,why:'absent'}; const cs=getComputedStyle(e); const r=e.getBoundingClientRect(); if(cs.visibility==='hidden'||cs.display==='none'||r.width<2||r.height<2) return {ok:false,why:'hidden'}; const x=r.left+r.width/2,y=r.top+r.height/2; const t=document.elementFromPoint(x,y); return {ok: !!t&&(t===e||e.contains(t)), why: t&&(t.id||t.className)||'none', r:[Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]};`, sel);
const frameInfo = () => ev(`const f=document.getElementById('novaPurFrame'); const cs=f&&getComputedStyle(f); const r=f&&f.getBoundingClientRect(); let txt=''; try{ txt=f&&f.contentDocument? f.contentDocument.body.innerText.replace(/\\s+/g,' ').slice(0,200):'' }catch(e){} const lk=document.documentElement.classList.contains('nx-locked'); return {has:!!f, shown: !!f&&cs.visibility!=='hidden'&&cs.display!=='none'&&r.width>10&&!lk, locked:lk, open: !!(window.novaPurShell&&window.novaPurShell.isOpen()), txt};`);
const topBody = () => ev(`return document.body.innerText.replace(/\\s+/g,' ')`);
const PHONE = W < 801;
const DATA = /النواقص|أرخص مورد|جهّز طلبية|خلصانين|تحت الحد|سعر الشراء/;
const tapNav = async p => { if (PHONE) { await page.locator(`[data-bnav="${p}"]`).first().click(); await sleep(1200); } else await gotoTab(p); };
const openShiftFirst = async () => {
  await tapNav('shift');
  await page.locator('#nxShOpenNewS, #novaShiftOpenBtn').first().click(); await sleep(700);
  await page.locator('#nsoWho').fill('منى علي'); await page.locator('#nxShdAmt').fill('100'); await page.locator('#nxShOpenDlg .go').click(); await sleep(1500);
  if (await approvalUp()) { await approve('هاني فتحي', 'تسليم الدرج'); await sleep(1500); }
};
/* what a person (and an accessibility tree) meets: laid out, not hidden */
const COUNT = `
const acc = e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' && !e.hidden && e.getAttribute('aria-hidden') !== 'true' && !e.closest('[hidden],[aria-hidden=true]');
const name = e => (e.textContent || '').replace(/\\s+/g, ' ').trim() || e.getAttribute('aria-label') || '';
const btns = [...document.querySelectorAll('button,[role=button],a.btn')];
const prn = btns.filter(e => /طباعة تقرير الوردية|Print the shift report/.test(e.textContent) || /^(novaShiftPrintAfter|nxShPrintRep)$/.test(e.id) || e.hasAttribute('data-nx-print'));
const opn = btns.filter(e => /افتح وردية جديدة|Open (a )?new shift/i.test(e.textContent));
const sm = document.getElementById('novaShiftSummary');
return { printAcc: prn.filter(acc).length, printDom: document.querySelectorAll('[data-nx-print],#novaShiftPrintAfter,#nxShPrintRep').length, printIds: prn.map(e => e.id + (acc(e) ? '+' : '-')).join(','), unnamed: sm ? [...sm.querySelectorAll('button,[role=button]')].filter(e => acc(e) && !name(e)).length : 0, sumBtns: sm ? [...sm.querySelectorAll('button')].filter(acc).length : 0, openAcc: opn.filter(acc).length, openDom: document.querySelectorAll('#nxShOpenNewS,#nxShBigOpen,#novaShiftOpenNew').length, openIds: opn.map(e => e.id + (acc(e) ? '+' : '-')).join(','), openInCard: opn.filter(acc).every(e => sm && sm.contains(e)), prnDisabled: prn.filter(acc).every(e => e.disabled) };`;
const cnt = () => ev(COUNT);
const blindClose = async (count, note) => { if (note) await page.locator('#novaShiftNote').fill(note); await page.locator('#novaShiftCount').fill(String(count)); await sleep(300); await page.locator('#novaShiftDo').click(); await sleep(700); await page.locator('#nxShConfirm [data-ok]').click(); await sleep(1800); };
const away = async () => { await tapNav('sale'); await tapNav('shift'); await sleep(1300); };
const toReports = async () => { if (PHONE) { const b = page.locator('[data-bnav="reports"]'); if (await b.count()) await b.first().click(); else await ev(`window.novaSwitchPage('reports'); return 1`); } else await gotoTab('reports'); await sleep(1000); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(1000); };
const openExpenses = async () => { await ev(`window.novaTools.open('novaExpensesSection'); return 1`); await sleep(1500); };
const cashOuts = () => ev(`return (window.novaCashOut&&window.novaCashOut.list?window.novaCashOut.list():[]).length`);
const expCount = () => ev(`return window.novaExpenses.list().length`);
const OPENC = `const acc = e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' && !e.hidden && e.getAttribute('aria-hidden') !== 'true' && !e.closest('[hidden],[aria-hidden=true]'); const all = [...document.querySelectorAll('#nxShOpenNewS,#nxShBigOpen,#novaShiftOpenNew,#novaShiftOpenBtn')]; const txt = [...document.querySelectorAll('button,[role=button],a.btn')].filter(e => /افتح وردية جديدة|افتح الوردية/.test(e.textContent) && acc(e)); return { dom: all.length, ids: all.map(e => e.id).join(','), visible: txt.length };`;
const logText = async () => { await toReports(); await ev('const b=[...document.querySelectorAll("#novaPageView button")].find(x=>/الفواتير والمرتجعات/.test(x.innerText)); if(b) b.click(); return 1'); await sleep(1200); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(800); await ev(`const b=document.getElementById('nxActLogBtn') || [...document.querySelectorAll('#novaPageView button')].find(x=>x.getClientRects().length&&/^سجل النشاط/.test(x.textContent.trim())); if(b) b.click(); return !!b`); await sleep(900); const t = await ev(`const e=document.getElementById('nxActLog'); return e? e.innerText.replace(/\\s+/g,' ') : null`); await page.keyboard.press('Escape'); await sleep(400); await ev(`const e=document.getElementById('nxActLog'); if(e){const x=e.querySelector('[data-al-x]'); if(x) x.click();} return 1`); return t; };

/* ---- R219 helpers ---- */
const MASK = (t, names = []) => { let x = String(t || ''); names.forEach(n => { x = x.split(n).join('NAME'); }); return x.replace(/[\d٠-٩][\d٠-٩.,٬٫:]*/g, '#').replace(/\s+/g, ' ').trim(); };
const CLIP2 = `const vw=innerWidth; const bad=[]; const out={vw, docSW:document.scrollingElement.scrollWidth};
const vis=e=>{const cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden'||cs.opacity==='0') return false; const r=e.getBoundingClientRect(); return r.width>=2&&r.height>=2;};
const lab=e=>(e.id?'#'+e.id:'')+'.'+String(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className).slice(0,32)+' '+e.tagName;
for(const e of document.querySelectorAll('body *')){ if(!vis(e)||(e.closest('svg')&&e.tagName!=='svg')) continue; if(e.closest('[hidden],[aria-hidden=true]')) continue; const r=e.getBoundingClientRect();
  if(r.right>vw+1||r.left<-1){ bad.push('OFFSCREEN '+lab(e)+' L'+Math.round(r.left)+' R'+Math.round(r.right)+' '+(e.innerText||'').replace(/\\s+/g,' ').slice(0,30)); continue; }
  let p=e.parentElement; while(p&&p!==document.body){ const cs=getComputedStyle(p); if(/hidden|clip/.test(cs.overflowX)){ const q=p.getBoundingClientRect(); if(r.left<q.left-2||r.right>q.right+2){ bad.push('CLIPPED-BY '+lab(p)+' child '+lab(e)+' L'+Math.round(r.left)+' R'+Math.round(r.right)+' box '+Math.round(q.left)+'-'+Math.round(q.right)+' '+(e.innerText||'').replace(/\\s+/g,' ').slice(0,24)); } break; } p=p.parentElement; } }
const tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n; while(n=tw.nextNode()){ if(!n.textContent.trim()) continue; const e=n.parentElement; if(!e||e.closest('script,style,svg,[hidden],[aria-hidden=true],.nx-g,.nx-src')) continue; /* .nx-g = an icon drawn by a mask: its glyph text is pushed away on purpose */ const cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden') continue; const rg=document.createRange(); rg.selectNodeContents(n); const tr=rg.getBoundingClientRect(); if(tr.width<1) continue; if(tr.left<-1||tr.right>vw+1) bad.push('TEXT-OFFSCREEN '+lab(e)+' L'+Math.round(tr.left)+' R'+Math.round(tr.right)+' '+n.textContent.trim().slice(0,24)); else { const er=e.getBoundingClientRect(); if(er.width>2&&(tr.left<er.left-3||tr.right>er.right+3)&&/hidden|clip/.test(cs.overflowX)) bad.push('TEXT-CLIPPED '+lab(e)+' text '+Math.round(tr.left)+'-'+Math.round(tr.right)+' box '+Math.round(er.left)+'-'+Math.round(er.right)+' '+n.textContent.trim().slice(0,24)); } }
for(const e of document.querySelectorAll('body *')){ if(!vis(e)||e.closest('.nx-g,.nx-src,svg,.nova-demo-wm')) continue; /* .nova-demo-wm: the demo banner whose faded «DEMO» watermark is a decorative pseudo-element wider than its box (its text wraps and is fully shown) */ const cs=getComputedStyle(e); if(/hidden|clip/.test(cs.overflowX)&&e.clientWidth>8&&e.scrollWidth>e.clientWidth+1&&(e.innerText||'').trim()&&e.tagName!=='BODY'&&e.tagName!=='HTML'&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)) bad.push('TRUNCATED '+lab(e)+' sw'+e.scrollWidth+' cw'+e.clientWidth+' '+(e.innerText||'').replace(/\\s+/g,' ').slice(0,30)); }
for(const e of document.querySelectorAll('body *')){ if(!vis(e)) continue; const cs=getComputedStyle(e); if(/auto|scroll/.test(cs.overflowX)&&e.scrollWidth>e.clientWidth+2&&e.clientWidth>0) bad.push('HSCROLL '+lab(e)+' sw'+e.scrollWidth+' cw'+e.clientWidth); }
out.n=bad.length; out.bad=bad.slice(0,20); return out;`;
/* phone: no element/text left of 0 or right of the width, none cut by its own box, no sideways scroll anywhere. desktop: the page itself never scrolls sideways */
const clipCheck = async (item, name) => { const r = await ev(CLIP2); const ok = PHONE ? (r.docSW <= r.vw + 1 && r.n === 0) : (r.docSW <= r.vw + 1); K(item, `${name} — vw ${r.vw}, page scroll-width ${r.docSW}${PHONE ? ', clipped elements ' + r.n : ''}`, ok, r); return r; };
const blindNow = () => ev(`return document.documentElement.classList.contains('nx-blind')`);
const lockApproval = async () => { await ev(`window.__nxK && window.__nxK.lock && window.__nxK.lock(); return 1`); await sleep(1500); if (await approvalUp()) { await page.locator('#novaSaleApproval [data-sa-cancel]').click().catch(() => {}); await sleep(800); } };
const actLen = async () => ((await lsj('nova-rx-activity-v1')) || []).length;
const shotAll = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r219-${n}-${W}.png` }); };
const closeAny = async () => { for (let i = 0; i < 5 && await page.locator('#nxShFin').count(); i++) { await page.locator('#nxShFinWhy').fill('عجز طفيف راجعناه'); await page.locator('#nxShFin [data-ok]').click(); await sleep(1200); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(600); } };
const shiftTexts = () => ev(`const g=s=>{const e=document.querySelector(s); return e? e.innerText.replace(/\\s+/g,' ').trim() : '';}; return { toast:g('#nxShToasts'), card:g('#novaShiftSummary'), hint:g('#nxShHint'), printW:g('#nxShPrW'), page:g('#novaPageView') };`);
const SECRET = /سبب|الفرق|فرق|ناقص|عجز|زيادة|زياده|المتوقع/;
/* the card carries one FIXED sentence in every closing, with or without a difference («المتوقع والفرق مخفيين لحد الاعتماد»): it is cut out before looking for hints, and its sameness is checked by the masked-text comparisons below */
/* (and the owner-approval button «… — إظهار الفرق», which every closed-shift card carries too) */
const FIXED = /المتوقع والفرق مخفيين لحد الاعتماد|إظهار الفرق/g;
const NEUTRAL = /التقفيل مستني اعتماد صاحب \/ مدير/;

await page.goto(BASE + 'index.html#sale');
await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaSales, null, { timeout: 30000 });
await sleep(1500);
console.log('STAMP', await ev(`return document.documentElement.getAttribute('data-nx-build')`));

/* ================= item 3 (part 1): the shift screen with no shift open ================= */
await tapNav('shift'); await sleep(1200);
await clipCheck(3, 'shift screen with NO shift open: nothing clipped');
await shot('3-shift-none');
await openShiftFirst();
K(0, 'shift 1 opened (cashier منى علي)', (await lsj('nova-rx-shift-v1'))?.cashier === 'منى علي');
await tapNav('shift'); await sleep(1000);
await clipCheck(3, 'shift screen, shift OPEN (blind close card): nothing clipped');
await ev(`const v=document.getElementById('novaPageView'); v.scrollTop=99999; return 1`); await sleep(400);
await clipCheck(3, 'shift screen, shift OPEN, scrolled to the close button');
await shot('3-shift-open-bottom');
if (PHONE) {
  const m = await ev(`const g=id=>{const e=document.getElementById(id); if(!e) return null; const r=e.getBoundingClientRect(); return {l:Math.round(r.left), r:Math.round(r.right), w:Math.round(r.width), sw:e.scrollWidth, cw:e.clientWidth, txt:(e.innerText||e.value||'').replace(/\\s+/g,' ').slice(0,30)};}; return { close:g('novaShiftDo'), float:g('nxFloatFix'), count:g('novaShiftCount') };`);
  M('phone close controls (px)', m);
  K(3, 'phone: the close button, «تصحيح رصيد البداية» and the count field are as wide as the card (>=300px) and their text fits (scrollWidth <= clientWidth)', m.close.w >= 300 && m.float.w >= 300 && m.count.w >= 300 && m.close.sw <= m.close.cw + 1 && m.float.sw <= m.float.cw + 1, m);
}

/* ================= decision (b): the shift-screen expense cancel needs a person other than the recorder / current cashier ================= */
await ev(`document.getElementById('novaPageView').scrollTop=0; return 1`);
await page.locator('#novaShiftExpGo').click(); await sleep(500); await page.locator('#nxShExpAmt').fill('20'); await page.locator('#nxShExpWhy').fill('سكر'); await page.locator('#nxShExpGo').click(); await sleep(700); await approve('هاني فتحي', null); await sleep(1400);
K(0, 'one drawer expense (20 — سكر) recorded from the shift screen and approved', (await expCount()) === 1, await expCount());
const hasAct = () => ev(`return [...document.querySelectorAll('#nxShToasts button')].some(b=>/إلغاء المصروف/.test(b.innerText))`);
K('b', 'the expense toast offers «إلغاء المصروف»', await hasAct());
await ev(`const s=JSON.parse(localStorage.getItem('nova-rx-shift-v1')); s.cashier='سلمى خالد'; localStorage.setItem('nova-rx-shift-v1', JSON.stringify(s)); return 1`);
await ev(`[...document.querySelectorAll('#nxShToasts button')].find(b=>/إلغاء المصروف/.test(b.innerText)).click(); return 1`); await sleep(1100);
await approve('منى علي', 'اتسجل بالغلط'); await sleep(1400);
const bT = await txtOf('#nxShToasts');
K('b', 'the shift screen refuses the person who recorded the expense (منى علي) as the approver of its cancellation: clear message', /شخص تاني/.test(bT || '') && /الإلغاء ما اتمش/.test(bT || ''), bT);
K('b', 'nothing was cancelled by the refused approval (1 expense, none voided)', (await expCount()) === 1 && !Object.keys((await lsj('nova-rx-expvoid-v1')) || {}).length, { n: await expCount(), voided: await lsj('nova-rx-expvoid-v1') });
await shot('b-refused');
await ev(`const s=JSON.parse(localStorage.getItem('nova-rx-shift-v1')); s.cashier='منى علي'; localStorage.setItem('nova-rx-shift-v1', JSON.stringify(s)); return 1`);
if (await approvalUp()) { await page.locator('#novaSaleApproval [data-sa-cancel]').click().catch(() => {}); await sleep(600); }

/* an approved, not yet paid expense (250 > the 200 quick limit) waits in accounts while the shift is still open. TEST SEAM: a logged-in user and the manager-credentials check are stubbed ONLY to create and approve this one draft (real accounts/passwords are not tested); both stubs are removed right after */
await ev(`const p=window.__novaSupplierProvider; window.__origCU=p.currentUser; window.__origVA=p.verifyApprover; p.currentUser=function(){ return { id:'u-seed', name:'مدير الاختبار', role:'manager' }; }; p.verifyApprover=async function(){ return { id:'u-approver', name:'هاني فتحي' }; }; return 1`);
await toReports(); await openExpenses();
await page.locator('#novaExpensesSection [data-nsa-act="addexp"]:visible').first().click(); await sleep(800);
await page.locator('#nsaExpAmt').fill('250'); await page.locator('#nsaExpDoc').fill('فاتورة صيانة'); await sleep(300); await page.locator('#nsaExpGo').click(); await sleep(1300);
await page.locator('#novaExpensesSection [data-nsa-filter="all"]').click().catch(() => {}); await sleep(600);
await page.locator('#novaExpensesSection [data-nsa-act="approve"]:visible').first().click(); await sleep(1000);
await page.locator('#nsaAppUser').fill('هاني فتحي'); await page.locator('#nsaAppPass').fill('x'); await page.locator('[data-nsa-submit]').click(); await sleep(1300);
await ev(`const p=window.__novaSupplierProvider; p.currentUser=window.__origCU; p.verifyApprover=window.__origVA; return 1`);
const stat250 = await ev(`const x=window.novaExpenses.list().find(v=>Number(v.amount)===250); return x? x.status : 'absent'`);
K(0, 'an approved, not yet paid expense of 250 exists (waits for «صرف من الدرج»)', stat250 === 'approved', stat250);
M('expenses now', await ev(`return window.novaExpenses.list().map(x=>x.amount+':'+x.status)`));

/* ================= item 1 (part A): close WITH a difference — before any approval ================= */
await lockApproval();
await tapNav('shift'); await sleep(900);
K(0, 'before the close the cashier is blind (no owner approval)', await blindNow());
const expA = await ev(`return window.__novaRepData && window.__novaRepData.expected`);
const countA = (expA != null ? Math.round(expA) : 100) - 7;
await page.locator('#novaShiftCount').fill(String(countA)); await sleep(300); await page.locator('#novaShiftDo').click(); await sleep(700); await page.locator('#nxShConfirm [data-ok]').click(); await sleep(1500);
const D = await shiftTexts(); M('WITH difference, before approval', { toast: D.toast, card: D.card.slice(0, 300), hint: D.hint, printW: D.printW });
await shot('1-diff-before');
await clipCheck(3, 'shift screen, shift CLOSED (summary card before approval): nothing clipped');

/* ================= item 2: the shift is closed — a drawer expense is refused BEFORE any approval ================= */
await toReports(); await openExpenses(); await page.locator('#novaExpensesSection [data-nsa-filter="all"]').click().catch(() => {}); await sleep(600);
const before = { exp: await expCount(), cash: await cashOuts(), act: await actLen() }; /* taken AFTER the screen's own approval, so only what the refused attempts do is measured */
await ev(`const b=document.querySelector('#novaExpensesSection [data-nsa-act="payexp"]'); if(b) b.scrollIntoView({block:'center',behavior:'instant'}); return 1`); await sleep(300);
const hasPay = await page.locator('#novaExpensesSection [data-nsa-act="payexp"]').count();
K(2, 'the approved 250 expense shows its «صرف من الدرج» button while the shift is closed', hasPay >= 1, hasPay);
await shot('2-before-pay');
if (hasPay) { await page.locator('#novaExpensesSection [data-nsa-act="payexp"]').first().click(); await sleep(1200); }
const payMsg = await ev(`const s=document.getElementById('novaExpensesSection'); const t=s? s.innerText.replace(/\\s+/g,' '):''; const m=/الوردية مقفولة[^.]*\\./.exec(t); return m? m[0] : ''`);
K(2, 'paying it from the drawer is refused with «الوردية مقفولة» (clear message on the screen)', /الوردية مقفولة/.test(payMsg), payMsg);
K(2, 'no approval window was opened for it (refused BEFORE approval)', !(await approvalUp()), await approvalUp());
K(2, 'nothing recorded or attributed: same expense count, same drawer lines, same activity log', (await expCount()) === before.exp && (await cashOuts()) === before.cash && (await actLen()) === before.act, { exp: await expCount(), was: before.exp, cash: await cashOuts(), was2: before.cash, act: await actLen(), was3: before.act });
K(2, 'the 250 expense is still only «approved» (not paid, not attributed to anyone)', (await ev(`const x=window.novaExpenses.list().find(v=>Number(v.amount)===250); return x&&x.status`)) === 'approved');
await shot('2-pay-refused');
if (PHONE) await clipCheck(3, 'accounts › expenses with the refusal message showing: nothing clipped');
/* adding a quick (<=200) drawer expense from accounts while the shift is closed */
await page.locator('#novaExpensesSection [data-nsa-act="addexp"]:visible').first().scrollIntoViewIfNeeded(); await sleep(300);
await page.locator('#novaExpensesSection [data-nsa-act="addexp"]:visible').first().click(); await sleep(800);
await page.locator('#nsaExpAmt').fill('50'); await page.locator('#nsaExpDoc').fill('مياه'); await sleep(300); await page.locator('#nsaExpGo').click(); await sleep(1300);
const dlgTxt = await ev(`const d=document.querySelector('#nsaExpAmt'); const f=d&&d.closest('form'); const e=f&&f.closest('.nsa-dialog, [role=dialog], dialog')||f; return e? ((e.querySelector('.nsa-dialog-err')||{}).innerText||'')+' || '+e.innerText.replace(/\\s+/g,' ').slice(0,200) : 'no dialog'`);
K(2, 'a new quick expense (50) from accounts while the shift is closed is refused in its dialog: «الوردية مقفولة»', /الوردية مقفولة/.test(dlgTxt), dlgTxt.slice(0, 300));
K(2, 'no approval window for it, and nothing recorded (expenses / drawer lines / activity log unchanged)', !(await approvalUp()) && (await expCount()) === before.exp && (await cashOuts()) === before.cash && (await actLen()) === before.act, { ap: await approvalUp(), exp: await expCount(), cash: await cashOuts(), act: await actLen() });
await shot('2-add-refused');
if (PHONE) await clipCheck(3, 'accounts › the refused add-expense dialog: nothing clipped');
await page.keyboard.press('Escape'); await sleep(500);
const apiRes = await ev(`window.__nxExpOk=1; const r=window.novaExpenses.addFromDrawer(30,'سكر','other'); window.__nxExpOk=0; return r;`);
K(2, 'the shift-bar API path is refused too (ok:false with the same message)', apiRes && apiRes.ok === false && /الوردية مقفولة/.test(apiRes.error || ''), apiRes);
K(2, 'and it recorded nothing', (await expCount()) === before.exp && (await cashOuts()) === before.cash, { exp: await expCount(), cash: await cashOuts() });
{ const lg = (await lsj('nova-rx-activity-v1')) || []; K(2, 'the activity log has no drawer-expense line for 50 / 30 / 250 (clean)', !lg.some(x => /مصروف من الدرج (50|30|250)/.test(JSON.stringify(x))), lg.slice(-3)); }

/* ================= item 1 (part B): approve → reason required → recorded ================= */
await lockApproval();
await tapNav('shift'); await sleep(1100);
const D2 = await shiftTexts();
K(1, 'coming back to the closed-shift card (approval session ended, still before the card approval) the wording is the same neutral line and still no difference word', NEUTRAL.test(D2.card + ' ' + D2.page) && !SECRET.test(D2.card.replace(FIXED, '').replace(/اعتماد/g, '')), D2.card.slice(0, 300));
await page.locator('#nxShSumAp').click(); await sleep(700); await approve('هاني فتحي', null); await sleep(1800);
const afterAp = await ev(`return { fin: !!document.getElementById('nxShFin'), card: (document.getElementById('novaShiftSummary')||{innerText:''}).innerText.replace(/\\s+/g,' ') }`);
K(1, 'after the owner approves, the reason request appears (the owner sees the difference and must explain it)', afterAp.fin, afterAp.card.slice(0, 300));
K(1, 'the card now shows the difference (7)', /7/.test(afterAp.card) && /الفرق/.test(afterAp.card), afterAp.card.slice(0, 400));
await shot('1-reason-asked');
if (afterAp.fin) {
  await page.locator('#nxShFin [data-ok]').click(); await sleep(700);
  K(1, 'an EMPTY reason is not accepted (the request stays open)', (await page.locator('#nxShFin').count()) === 1);
  await page.locator('#nxShFinWhy').fill('عجز طفيف راجعناه'); await page.locator('#nxShFin [data-ok]').click(); await sleep(1300); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(800);
}
await closeAny();
const L1 = ((await lsj('nova-rx-shift-closings-v1')) || []).slice(-1)[0] || {};
K(1, 'the reason is recorded on the closing (reason text saved)', L1.reason === 'عجز طفيف راجعناه', { reason: L1.reason, needsReason: L1.needsReason });
await shot('1-reason-recorded');

/* ================= item 1 (part C): close WITHOUT a difference — same wording ================= */
await page.locator('#nxShOpenNewS').click(); await sleep(800);
await page.locator('#nsoWho').fill('سلمى خالد'); await page.locator('#nxShdAmt').fill('100'); await page.locator('#nxShOpenDlg .go').click(); await sleep(1800);
if (await approvalUp()) { await approve('هاني فتحي', 'تسليم الدرج'); await sleep(1500); }
await lockApproval();
await tapNav('shift'); await sleep(900);
K(0, 'shift 2 opened by سلمى خالد and the cashier is blind again', (await lsj('nova-rx-shift-v1'))?.cashier === 'سلمى خالد' && await blindNow(), { c: (await lsj('nova-rx-shift-v1'))?.cashier, b: await blindNow() });
const expB = await ev(`return window.__novaRepData && window.__novaRepData.expected`);
const countB = expB != null ? Math.round(expB * 100) / 100 : 100;
await page.locator('#novaShiftCount').fill(String(countB)); await sleep(300); await page.locator('#novaShiftDo').click(); await sleep(700); await page.locator('#nxShConfirm [data-ok]').click(); await sleep(1500);
const E = await shiftTexts(); M('WITHOUT difference, before approval', { toast: E.toast, card: E.card.slice(0, 300), hint: E.hint, printW: E.printW });
await shot('1-nodiff-before');
const names = ['منى علي', 'سلمى خالد'];
K(1, 'WITH a difference (before approval): the toast and card carry no hint of a difference, a reason or its direction', !SECRET.test(D.toast) && !SECRET.test(D.card.replace(FIXED, '').replace(/اعتماد/g, '')) , { toast: D.toast, card: D.card.slice(0, 300) });
K(1, 'WITHOUT a difference (before approval): the same', !SECRET.test(E.toast) && !SECRET.test(E.card.replace(FIXED, '').replace(/اعتماد/g, '')), { toast: E.toast, card: E.card.slice(0, 300) });
K(1, 'both cards say the same neutral line «التقفيل مستني اعتماد صاحب / مدير»', NEUTRAL.test(D.card) && NEUTRAL.test(E.card), { d: D.card.slice(0, 200), e: E.card.slice(0, 200) });
K(1, 'the toast wording is IDENTICAL in both (numbers masked)', MASK(D.toast, names) === MASK(E.toast, names) && D.toast.length > 0, { d: MASK(D.toast, names), e: MASK(E.toast, names) });
K(1, 'the card wording is IDENTICAL in both (numbers and names masked)', MASK(D.card, names) === MASK(E.card, names) && D.card.length > 0, { d: MASK(D.card, names), e: MASK(E.card, names) });
K(1, 'the hint and the print-button reason are IDENTICAL in both and carry no difference word', MASK(D.hint, names) === MASK(E.hint, names) && MASK(D.printW, names) === MASK(E.printW, names) && !SECRET.test(D.hint + ' ' + D.printW + ' ' + E.hint + ' ' + E.printW), { dh: D.hint, eh: E.hint, dp: D.printW, ep: E.printW });
K(1, 'the whole shift page text (names/numbers masked) has the same wording in both', MASK(D.page, names) === MASK(E.page, names), { d: MASK(D.page, names).slice(0, 400), e: MASK(E.page, names).slice(0, 400) });
await page.locator('#nxShSumAp').click(); await sleep(700); await approve('هاني فتحي', null); await sleep(1800);
K(1, 'WITHOUT a difference, after the approval NO reason is asked', (await page.locator('#nxShFin').count()) === 0);
const L2 = ((await lsj('nova-rx-shift-closings-v1')) || []).slice(-1)[0] || {};
K(1, 'and the closing is recorded with no required reason', !L2.needsReason, { needsReason: L2.needsReason, reason: L2.reason });
await shot('1-nodiff-approved');
await clipCheck(3, 'shift screen, shift CLOSED (summary card after approval): nothing clipped');

/* ================= item 3: accounts on the phone — every section by the rail, with the real closings card ================= */
await toReports(); await sleep(1200);
await clipCheck(3, 'accounts › summary: nothing clipped');
await shot('3-acc-summary');
const secs = await ev(`return [...document.querySelectorAll('#novaPageView .nx-rail .nx-item, #novaPageView .nx-rail button')].filter(b=>b.getClientRects().length).map(b=>b.innerText.replace(/\\s+/g,' ').trim()).filter(Boolean).slice(0,14)`);
M('accounts sections', secs);
let swept = 0;
for (const nm of secs) {
  const ok = await ev(`const b=[...document.querySelectorAll('#novaPageView .nx-rail .nx-item, #novaPageView .nx-rail button')].find(x=>x.innerText.replace(/\\s+/g,' ').trim()===arg && x.getClientRects().length); if(!b) return false; b.scrollIntoView({block:'center',behavior:'instant'}); b.click(); return true;`, nm);
  if (!ok) continue; await sleep(1100); if (await approvalUp()) { await approve('هاني فتحي', null); await sleep(1200); }
  const r = await ev(CLIP2); swept++;
  K(3, `accounts › «${nm}»: nothing clipped (vw ${r.vw}, page scroll-width ${r.docSW}${PHONE ? ', clipped ' + r.n : ''})`, PHONE ? (r.docSW <= r.vw + 1 && r.n === 0) : (r.docSW <= r.vw + 1), r);
}
M('sections visited', swept);
await shot('3-acc-last');
await openExpenses(); await clipCheck(3, 'accounts › expenses (with the refused and paid rows): nothing clipped'); await shot('3-acc-expenses');

/* decision 4 regression: the closings card (19 lines) still has its cap and the net equals the sum, with the real shifts */
const seeded = await ev(`const L = JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1') || '[]'); const base = L[L.length - 1]; const names = ['رنا حسن','ياسر عبد الله','دينا فؤاد','مروان سعيد','هبة نادر','سمير جابر','لبنى عادل','وائل منير','نهى سالم','طارق ياسين','إيمان رشدي','كريم هلال','جمال فوزي','رشا عوض','حسام كامل','سعاد مراد','فادي لطفي']; names.forEach((n, i) => { const d = (i % 5 === 0 ? 0 : (i % 2 ? -1 : 1) * (3 + i)); const c = Object.assign({}, base, { id: 'seed' + i, cashier: n, sid: 'seed-' + i, at: base.at - (i + 1) * 3600000, counted: 500 + i, expected: 500 + i - d, diff: d, reason: d ? 'اختبار ' + i : '', needsReason: false }); L.push(c); }); localStorage.setItem('nova-rx-shift-closings-v1', JSON.stringify(L)); return L.length;`);
M('closings in saved state', seeded);
await page.reload(); await sleep(3500);
await toReports(); await sleep(1500);
const card = await ev(`const r=[...document.querySelectorAll('#novaRepActs .rep-act-t')].find(x=>/فرق تقفيل الوردية/.test(x.textContent)); if(!r) return null; r.scrollIntoView({block:'center',behavior:'instant'}); const ul=r.querySelector('[data-sdl]'); const q=r.getBoundingClientRect(); return { n:r.querySelectorAll('li[data-sdi]').length, ch:ul&&ul.clientHeight, sh:ul&&ul.scrollHeight, left:Math.round(q.left), right:Math.round(q.right), vw:innerWidth, bottom:Math.round(q.bottom), vh:innerHeight, text:r.innerText.replace(/\\s+/g,' ').slice(0,200) };`);
M('shift-difference card', card);
K(3, 'the shift-difference card is shown IN FULL inside the screen width (left >= 0, right <= width) with all its lines (>=18) and the inner scroll cap', !!card && card.left >= 0 && card.right <= card.vw + 1 && card.n >= 18 && card.sh >= card.ch, card);
await clipCheck(3, 'accounts › summary with the 19-closings card: nothing clipped'); await shot('3-diff-card');

console.log(errors.length ? 'console/page errors: ' + JSON.stringify(errors) : 'console/page errors: []');
console.log(fails ? `FAILS ${fails} (passes ${passes})` : `ALL PASS ${passes}`);
await browser.close(); process.exit(fails ? 1 : 0);
