// R221 acceptance (shift screen, pharmacy owner member 2 of 4): only this round, real mouse, at 1366x768, 1920x959 and a phone (FB_W=390 FB_H=844).
// Run: NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r221-shift.mjs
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
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r223-${n}-${W}.png` }); };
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
const tapNav = async p => { if (PHONE) { await page.mouse.move(2, 2); await sleep(150); await page.locator(`[data-bnav="${p}"]`).first().click(); await sleep(1200); } else await gotoTab(p); };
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
/* ---- R220 helpers ---- */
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

/* R220: before the approval the cashier meets none of these words anywhere */
const BAN = /الفرق|فرق|المتوقع|عجز|زيادة|زياده|Difference|Expected/;
const NEUTRAL = /التقفيل مستني اعتماد صاحب \/ مدير/;
const DETAILS = /التفاصيل مستنية اعتماد صاحب \/ مدير/;
const names = ['منى علي', 'سلمى خالد', 'هاني فتحي'];
const logLines = async since => ((await lsj('nova-rx-activity-v1')) || []).slice(0, Math.max(0, ((await lsj('nova-rx-activity-v1')) || []).length - since));
const newLog = async n0 => { const L = (await lsj('nova-rx-activity-v1')) || []; return L.slice(0, Math.max(0, L.length - n0)); }; /* the log is newest-first */
const expLines = L => L.filter(x => /^exp/.test(x.kind));
const openNew = async (who, amt) => {
  await page.locator('#nxShOpenNewS, #novaShiftOpenBtn').first().click(); await sleep(800);
  await page.locator('#nsoWho').fill(who); const pre = await page.locator('#nxShdAmt').inputValue().catch(() => ''); if (amt != null) await page.locator('#nxShdAmt').fill(String(amt)); await page.locator('#nxShOpenDlg .go').click(); await sleep(1800);
  if (await approvalUp()) { await approve('هاني فتحي', 'تسليم الدرج'); await sleep(1500); }
  return pre;
};
const closeBlind = async count => {
  await page.locator('#novaShiftCount').fill(String(count)); await sleep(300); await page.locator('#novaShiftDo').click(); await sleep(700);
  if (!(await page.locator('#nxShConfirm [data-ok]').count())) { await shot('closeblind-debug'); console.log('DEBUG no confirm; blind=' + await blindNow() + ' approval=' + await approvalUp() + ' page=' + (await pageText()).slice(0, 500)); } const dlg = await txtOf('#nxShConfirm'); await page.locator('#nxShConfirm [data-ok]').click({ timeout: 8000 }); await sleep(1500); return dlg;
};
const pageText = () => ev(`return document.body.innerText.replace(/\\s+/g,' ')`);
/* ===== R224 acceptance: (1) the closing approver / time / reason sealed on the closing record and read back identically by the immediate print, the history list and the reprint; (2) the >12 h notice checkable with the mouse (preview seed link); (3) phone: the previous closing as a folded card with its data + reprint; (4) widths ===== */
const dismissAp = async () => { if (await approvalUp()) { await page.locator('#novaSaleApproval [data-sa-cancel]').click().catch(() => {}); await sleep(700); } };
const unlockAs = async who => { await dismissAp(); await page.locator('button:visible:has-text("اعتماد صاحب / مدير")').first().click({ timeout: 8000 }); await sleep(800); await approve(who, null); await sleep(1800); };
const closingsLs = () => lsj('nova-rx-shift-closings-v1');
const rowOf = lab => ev(`const r=[...document.querySelectorAll('#novaDayReport tr')].find(x=>x.cells[0]&&x.cells[0].innerText.replace(/\\s+/g,' ').trim().startsWith(arg)); return r&&r.cells[1]? r.cells[1].innerText.replace(/\\s+/g,' ').trim() : null`, lab);
const tmOf = ms => ev(`return window.NovaFmt ? window.NovaFmt.formatDateTime(new Date(arg)) : new Date(arg).toLocaleString()`, ms);
const closeRep = async () => { await page.keyboard.press('Escape'); await sleep(500); if (await page.locator('#novaDayReportModal').count()) await page.locator('#novaDayReportModal [data-dlg-close]').first().click().catch(() => {}); await sleep(500); };
const addCash = (id, num, amt) => ev(`window.novaSales.add({id:arg[0],number:arg[1],at:new Date().toISOString(),total:arg[2],payment:'cash',tenders:[{method:'cash',amount:arg[2]}],lines:[],vat:0},{skipSync:true}); return 1`, [id, num, amt]);
const expectedNow = () => ev(`return Number(window.novaDrawerExpected().expected)`);
const printNow = async () => { for (let i = 0; i < 20 && (await page.locator('#nxShToasts .nx-sht').count()); i++) await sleep(500); const b = page.locator('#novaShiftPrintAfter, #nxShPrintRep').first(); await b.scrollIntoViewIfNeeded().catch(() => {}); await b.click({ force: true }); await sleep(1800); };
const histOpen = async () => { await page.locator('#nxHistGo').click(); await sleep(900); await page.locator('[data-per="all"]').click(); await sleep(400); };
const histClose = async () => { await page.keyboard.press('Escape'); await sleep(500); };

await page.goto(BASE + 'index.html'); await sleep(2500);
await openShiftFirst(); await sleep(800);
await addCash('S224A', 'S-000901', 447); await sleep(500);
const exp1 = await expectedNow(); K(1, 'setup: the drawer expects 547.00 (float 100 + cash sale 447)', Math.abs(exp1 - 547) < 0.005, exp1);

/* ---- 1a: the session is approved FIRST by one manager, the cashier counts 537 and closes with a reason; then ANOTHER manager is the approved session at print time ---- */
await tapNav('shift'); await sleep(1000);
await unlockAs('مدير فحص R223');
await page.locator('#novaShiftCount').fill('537'); await sleep(500);
await page.locator('button:visible:has-text("سبب الفرق")').first().click().catch(() => {}); await sleep(400); await page.locator('#novaShiftNote').fill('فرق −10.00 ج.م'); await sleep(300);
await page.locator('#novaShiftDo').click(); await sleep(800);
if (await page.locator('#nxShConfirm [data-ok]').count()) await page.locator('#nxShConfirm [data-ok]').click(); await sleep(2200);
const c1 = (await closingsLs()).slice(-1)[0]; M('closing 1 record', { closeAp: c1.closeAp, closeApAt: c1.closeApAt, reason: c1.reason, diff: c1.diff, counted: c1.counted, expected: c1.expected });
K(1, 'the closing record itself carries the approver name, the approval time and the reason (approved first, closed under that approval)', c1.closeAp === 'مدير فحص R223' && Number(c1.closeApAt) > 0 && /فرق −10\.00/.test(c1.reason || '') && Math.abs(c1.diff + 10) < 0.005 && c1.counted === 537 && Math.abs(c1.expected - 547) < 0.005, c1);
await unlockAs('ياسمين فؤاد'); await shot('1-after-close');
await printNow(); const rep1 = await txtOf('#novaDayReport'); await shot('1-print-immediate');
const I = { ap: (await rowOf('اعتمد التقرير') || await rowOf('معتمد التقفيل')), cl: await rowOf('معتمد التقفيل'), why: await rowOf('سبب الفرق'), sig: await txtOf('#novaDayReport .nova-dr-ap') };
const t1 = await tmOf(c1.closeApAt); M('immediate print rows', { ...I, t1 });
K(1, 'IMMEDIATE print (the approved session is «ياسمين فؤاد», not the closing approver): «اعتمد التقرير» = name + time from the record', !!I.ap && I.ap.includes('مدير فحص R223') && I.ap.includes(t1) && !/ياسمين/.test(I.ap), I.ap);
K(1, 'IMMEDIATE print: «معتمد التقفيل» = the same name + the same time; the reason is on the report; the reviewer signature is the recorded approver', !!I.cl && I.cl.includes('مدير فحص R223') && I.cl.includes(t1) && /فرق −10\.00/.test(I.why || '') && I.sig === 'مدير فحص R223', I);
await closeRep();
await histOpen(); const h1 = await txtOf('#nxHistList'); await shot('1-history');
K(1, 'HISTORY list: the closing line shows «اعتمد التقفيل: مدير فحص R223 · <the same time>» and «السبب: فرق −10.00 ج.م»', h1 && h1.includes('اعتمد التقفيل: مدير فحص R223 · ' + t1.replace(/،.*$/, '').split(' ')[0]) && /السبب: فرق −10\.00/.test(h1), h1);
await page.locator('#nxHistList [data-hid]').last().locator('[data-hp]').click(); await sleep(1600);
const R = { ap: (await rowOf('اعتمد التقرير') || await rowOf('معتمد التقفيل')), cl: await rowOf('معتمد التقفيل'), why: await rowOf('سبب الفرق'), sig: await txtOf('#novaDayReport .nova-dr-ap') }; await shot('1-reprint');
K(1, 'REPRINT from the history: «اعتمد التقرير» / «معتمد التقفيل» / «سبب الفرق» and the signature are IDENTICAL to the immediate print (same name, same time, same reason)', R.ap === I.ap && R.cl === I.cl && R.why === I.why && R.sig === I.sig && !/ياسمين/.test(R.ap + R.cl), { I, R });
await closeRep(); await histClose();

/* ---- 1b: a BLIND close (difference, no reason) approved AFTER the closing by someone else: the approval stamps the record; the reason dialog adds the reason ---- */
await lockApproval(); await tapNav('sale'); await tapNav('shift'); await sleep(1200); await dismissAp();
await openNew('سلمى خالد', 100); await sleep(600); await addCash('S224B', 'S-000902', 200); await sleep(400);
await tapNav('shift'); await sleep(900);
await closeBlind(290); await sleep(800);
const c2a = (await closingsLs()).slice(-1)[0]; M('closing 2 right after the blind close', { closeAp: c2a.closeAp, needsReason: c2a.needsReason });
K(1, 'blind close with a difference: no approver is invented (closeAp empty, reason still required)', !c2a.closeAp && c2a.needsReason === true, c2a);
await unlockAs('مدير تاني'); await sleep(1200);
if (await page.locator('#nxShFin').count()) { await page.locator('#nxShFinWhy').fill('عجز مراجَع مع الكاشير'); await page.locator('#nxShFin [data-ok]').click(); await sleep(1800); }
const c2 = (await closingsLs()).slice(-1)[0]; M('closing 2 record', { closeAp: c2.closeAp, closeApAt: c2.closeApAt, reason: c2.reason, reasonBy: c2.reasonBy });
K(1, 'approved AFTER the close: the approval sealed the record (name + time) and the reason dialog added the reason', c2.closeAp === 'مدير تاني' && Number(c2.closeApAt) >= Number(c2.at) && c2.reason === 'عجز مراجَع مع الكاشير', c2);
await printNow(); M('print 2 state', { rep: ((await txtOf('#novaDayReport')) || '').slice(0, 200), ap: await approvalUp(), blind: await blindNow(), fin: await page.locator('#nxShFin').count(), toast: await txtOf('#nxShToasts') }); await shot('dbg-print2');
const J2 = { ap: (await rowOf('اعتمد التقرير') || await rowOf('معتمد التقفيل')), cl: await rowOf('معتمد التقفيل'), why: await rowOf('سبب الفرق'), sig: await txtOf('#novaDayReport .nova-dr-ap') }; const t2 = await tmOf(c2.closeApAt);
K(1, 'print of closing 2: name + time + reason + signature from its own record (not closing 1\'s approver)', J2.ap.includes('مدير تاني') && J2.ap.includes(t2) && J2.cl.includes('مدير تاني') && /عجز مراجَع/.test(J2.why) && J2.sig === 'مدير تاني', J2);
await closeRep();
await histOpen(); const h2 = await txtOf('#nxHistList');
K(1, 'history shows both closings with their OWN approver lines', /اعتمد التقفيل: مدير فحص R223/.test(h2) && /اعتمد التقفيل: مدير تاني/.test(h2), h2);
await histClose();

/* ---- 1c: honesty: a zero-difference closing nobody approved says so; a closing WITH a difference and no record stays «—» ---- */
const cls0 = await closingsLs();
const base = cls0[cls0.length - 1];
await ev(`const k='nova-rx-shift-closings-v1'; const a=JSON.parse(localStorage.getItem(k)); const b=arg; a.push(Object.assign({}, b, {id:'L224Z', at:b.at+1000, diff:0, counted:b.expected, cashier:'ليلى زيرو'}), Object.assign({}, b, {id:'L224D', at:b.at+2000, diff:-5, counted:b.expected-5, cashier:'دينا فرق'})); a.forEach(x=>{ if(x.id==='L224Z'||x.id==='L224D'){ delete x.closeAp; delete x.closeApAt; delete x.reasonBy; delete x.reasonAt; delete x.reason; delete x.needsReason; } }); localStorage.setItem(k, JSON.stringify(a)); return 1`, base);
await histOpen(); const h3 = await txtOf('#nxHistList');
const z0 = (h3 || '').split('ليلى زيرو')[1] || '', d0 = (h3 || '').split('دينا فرق')[1] || '';
K(1, 'history: the zero-difference closing with no approval says «لا اعتماد مطلوب — مفيش فرق» (nothing invented)', /لا اعتماد مطلوب — مفيش فرق/.test(z0.slice(0, 260)), z0.slice(0, 260));
K(1, 'history: a closing WITH a difference and no approval on record reads «اعتمد التقفيل: بدون اعتماد» (truthful; R227 spells the «—» out)', /اعتمد التقفيل: بدون اعتماد/.test(d0.slice(0, 260)), d0.slice(0, 260));
await histClose();
await ev(`const k='nova-rx-shift-closings-v1'; const a=JSON.parse(localStorage.getItem(k)).filter(x=>x.id!=='L224Z'&&x.id!=='L224D'); localStorage.setItem(k, JSON.stringify(a)); return 1`);

/* ---- 3: a new shift is open: the previous closing on the PHONE is a folded card with its data + reprint; on the wide layouts the rail card stays ---- */
await lockApproval(); await tapNav('sale'); await tapNav('shift'); await sleep(1200); await dismissAp();
await openNew('منى علي', 100); await sleep(800); await tapNav('shift'); await sleep(900);
await unlockAs('هاني فتحي'); await sleep(900);
const pm = await ev(`const e=document.getElementById('nxPrevM'); if(!e) return null; const r=e.getBoundingClientRect(); return {open:e.open, n:e.querySelectorAll('.r').length, sum:e.querySelector('summary').innerText.replace(/\\s+/g,' ').trim(), h:Math.round(r.height), left:Math.round(r.left), right:Math.round(r.right), vw:innerWidth, btn:!!e.querySelector('[data-prev-print]')}`);
M('phone previous-closing card (folded)', pm);
if (PHONE) {
  K(3, 'phone: the previous closing is a FOLDED card under the shift card (closed by default, summary says who/when)', !!pm && pm.open === false && /تقفيل سابق — سلمى خالد/.test(pm.sum) && pm.h <= 64, pm);
  await page.locator('#nxPrevM summary').scrollIntoViewIfNeeded(); await page.locator('#nxPrevM summary').click(); await sleep(500);
  const pm2 = await ev(`const e=document.getElementById('nxPrevM'); e.scrollIntoView({block:'center',behavior:'instant'}); const r=e.getBoundingClientRect(); return {open:e.open, txt:e.innerText.replace(/\\s+/g,' ').trim(), left:Math.round(r.left), right:Math.round(r.right), vw:innerWidth, clipX:e.scrollWidth>e.clientWidth+1}`); await sleep(300); await shot('3-phone-prev-open');
  K(3, 'phone: opened, it shows the SAME facts: cashier, counted 290.00, expected 300.00, difference −10.00, closing approver + time, reason', pm2.open && /سلمى خالد/.test(pm2.txt) && /المعدود 290\.00/.test(pm2.txt) && /المتوقع 300\.00/.test(pm2.txt) && /الفرق −10\.00/.test(pm2.txt) && /اعتمد التقفيل مدير تاني ·/.test(pm2.txt) && /السبب عجز مراجَع مع الكاشير/.test(pm2.txt), pm2.txt);
  K(4, 'phone 390: the card is fully inside the screen width and nothing is cut sideways', pm2.left >= 0 && pm2.right <= pm2.vw && !pm2.clipX, pm2);
  const under = await ev(`const e=document.querySelector('#nxPrevM [data-prev-print]'); e.scrollIntoView({block:'center',behavior:'instant'}); const r=e.getBoundingClientRect(); const t=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return {h:Math.round(r.height), ok: !!t && e.contains(t)}`);
  K(3, 'phone: the «إعادة طباعة» button is reachable (nothing on top of it) and tall enough to tap (>= 44 px)', under.ok && under.h >= 44, under);
  await page.locator('#nxPrevM [data-prev-print]').click(); await sleep(1800);
  const P = { ap: (await rowOf('اعتمد التقرير') || await rowOf('معتمد التقفيل')), cl: await rowOf('معتمد التقفيل'), why: await rowOf('سبب الفرق'), sig: await txtOf('#novaDayReport .nova-dr-ap'), head: (await txtOf('#novaDayReport')) || '' }; await shot('3-phone-prev-reprint');
  K(3, 'phone: the card\'s reprint opens THAT closing\'s report (counted 290.00, approver مدير تاني with its time, the reason, signature)', /290\.00/.test(P.head) && P.ap.includes('مدير تاني') && P.cl.includes('مدير تاني') && /عجز مراجَع/.test(P.why) && P.sig === 'مدير تاني', P);
  await closeRep();
} else {
  const rl = await ev(`const e=document.getElementById('nxShLastR'); if(!e||!e.getClientRects().length) return {ok:false,why:'absent'}; const r=e.getBoundingClientRect(), cs=getComputedStyle(e); return {ok: cs.visibility!=='hidden'&&cs.display!=='none'&&r.width>100&&r.height>20&&/سلمى خالد|290/.test(e.innerText)||/تقفيل سابق|المعدود/.test(e.innerText)||e.innerText.length>5, txt:e.innerText.replace(/\\s+/g,' ').slice(0,160), rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]}`);
  M('rail hit', await ev(`const e=document.getElementById('nxShLastR'); const r=e.getBoundingClientRect(); const t=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return {hit: t&&(t.id||t.className||t.tagName), hitRect: t&&[...Object.values(t.getBoundingClientRect().toJSON()).map(Math.round)], pe:getComputedStyle(e).pointerEvents, op:getComputedStyle(e).opacity, txt:e.innerText.slice(0,80)}`)); await shot('3-wide-rail');
  const rc = await ev(`const e=document.getElementById('nxShLastR'), rail=document.querySelector('.nx-rail'); const r=e.getBoundingClientRect(), rr=rail.getBoundingClientRect(); const rng=document.createRange(); rng.selectNodeContents(e); const tr=rng.getBoundingClientRect(); return {cardL:Math.round(r.left), cardR:Math.round(r.right), railL:Math.round(rr.left), railR:Math.round(rr.right), textL:Math.round(tr.left), textR:Math.round(tr.right), sw:e.scrollWidth, cw:e.clientWidth, txt:e.innerText.replace(/\\s+/g,' ')}`);
  K(4, 'width ' + W + ': the «تقفيل سابق» card is inside the rail and its WHOLE text (counted, difference, reason) is inside the card — nothing cut at the left', rc.cardL >= rc.railL - 1 && rc.cardR <= rc.railR + 1 && rc.textL >= rc.cardL - 1 && rc.textR <= rc.cardR + 1 && rc.sw <= rc.cw + 1 && /الفرق/.test(rc.txt), rc);
  K(3, 'wide layouts keep the rail card «تقفيل سابق» (no duplicate folded card)', pm === null && rl.ok, { pm, rl });
}
/* ---- 4: no overlap / no clipping of the previous-closing card, the moves list and the bottom bar at this width ---- */
await ev(`window.scrollTo(0,0); return 1`); await sleep(300);
const ovd = await ev(`const vis=e=>e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'; const defs=[['prevm','#nxPrevM'],['prev','#nxShLastR'],['moves','#nxSh221 [data-mvl]'],['live','#nxSh221 [data-live]'],['close','#novaShiftClose'],['btns','#nxSh221 .nx221-btns'],['brk','[data-brk]'],['expbar','#novaShiftExpBar']]; const els=defs.map(([n,s])=>[n,document.querySelector(s)]).filter(([n,e])=>vis(e)); const R=els.map(([n,e])=>[n,e,e.getBoundingClientRect()]); const bad=[]; for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const [n1,e1,a]=R[i],[n2,e2,b]=R[j]; if(e1.contains(e2)||e2.contains(e1)) continue; const w=Math.min(a.right,b.right)-Math.max(a.left,b.left), h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top); if(w>3&&h>3) bad.push(n1+'×'+n2+' '+Math.round(w)+'x'+Math.round(h)); } return {bad, rects:R.map(([n,e,r])=>n+':'+Math.round(r.left)+','+Math.round(r.top)+','+Math.round(r.width)+','+Math.round(r.height)), sw:document.scrollingElement.scrollWidth, vw:innerWidth}`);
M('block rects, open shift with the previous-closing card', ovd);
K(4, 'width ' + W + ': the previous-closing card, the moves list and the other blocks never overlap; the page has no sideways scroll', ovd.bad.length === 0 && ovd.sw <= ovd.vw + 1 && /prev/.test(ovd.rects.join(' ')), ovd);
await clipCheck(4, 'open shift with the previous-closing card (nothing clipped)');

/* ---- 2: the >12 h notice, checkable with the MOUSE through the preview seed link ---- */
await page.goto(BASE + 'index.html?nxseed=open13h'); await sleep(3500);
const u1 = page.url(); const s1 = await lsj('nova-rx-shift-v1'); const age1 = Date.now() - Number(s1.openedAt);
await ev(`const e=document.querySelector('[data-age]'); if(e) e.scrollIntoView({block:'center',behavior:'instant'}); return 1`); await sleep(500);
const calm = await txtOf('[data-age]'), sn = await seen('[data-age]'); await shot('2-seed-13h');
K(2, 'preview link «?nxseed=open13h»: the page lands on the shift screen (the parameter is gone from the address), the open shift is 13 h 01 min old', /#shift$/.test(u1) && !/nxseed/.test(u1) && age1 > 13 * 36e5 && age1 < 13.2 * 36e5, { u1, age1 });
K(2, 'and the calm notice «الوردية مفتوحة من 13 ساعة.» is on the screen, visible, with no money in it', /الوردية مفتوحة من 13 ساعة/.test(calm || '') && sn.ok && !/\d+\.\d{2}/.test(calm || ''), { calm, sn });
await page.goto(BASE + 'index.html?nxseed=openNow'); await sleep(3500); await tapNav('shift'); await sleep(900);
K(2, 'preview link «?nxseed=openNow» puts the shift back to now: the notice is gone', (await page.locator('[data-age]').count()) === 0 && (Date.now() - Number((await lsj('nova-rx-shift-v1')).openedAt)) < 60000);
await ev(`localStorage.removeItem('nova-rx-shift-v1'); return 1`);
await page.goto(BASE + 'index.html?nxseed=open13h'); await sleep(3500);
const s2 = await lsj('nova-rx-shift-v1'); await ev(`const e=document.querySelector('[data-age]'); if(e) e.scrollIntoView({block:'center',behavior:'instant'}); return 1`); await sleep(400);
K(2, 'with NO shift open the seed link opens one (13 h old) and the notice shows', !!s2 && Number(s2.openedAt) > 0 && Date.now() - Number(s2.openedAt) > 13 * 36e5 && /13 ساعة/.test((await txtOf('[data-age]')) || ''), s2);
await page.goto(BASE + 'index.html?nxseed=openNow'); await sleep(3000);
/* the seed does nothing on any other host (the real pharmacy link) */
const b2 = await pw.chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--host-resolver-rules=MAP realpharm.example 127.0.0.1'] });
const c2x = await b2.newContext({ viewport: { width: W, height: H }, locale: 'ar-EG', serviceWorkers: 'block' }); const p2 = await c2x.newPage();
await p2.goto('http://realpharm.example:8767/index.html?nxseed=open13h'); await p2.waitForTimeout(3500);
const other = await p2.evaluate(() => ({ url: location.href, shift: localStorage.getItem('nova-rx-shift-v1') })); await b2.close();
K(2, 'on any other host the seed link does NOTHING (address unchanged, no shift written) — the real pharmacy link cannot be seeded', /nxseed=open13h/.test(other.url) && !/openedAt/.test(other.shift || ''), other);
console.log(errors.length ? 'PAGE ERRORS ' + JSON.stringify(errors.slice(0, 5)) : 'no page errors');
console.log(fails ? `FAILS ${fails} (passes ${passes})` : `ALL PASS ${passes}`);
await browser.close();
process.exit(fails ? 1 : 0);
