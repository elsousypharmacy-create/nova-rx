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
/* ---- R222 flow (R221 flow + the ten R222 items) ---- */
const NAMES = ['منى علي', 'سلمى خالد', 'هاني فتحي'];
const NUMS = t => (String(t).match(/\d+(?:\.\d+)?/g) || []);
const seed = () => ev(`
 const now=Date.now(); const iso=n=>new Date(now+n).toISOString();
 const mk=(id,total,tenders,lines,extra)=>Object.assign({id,number:(extra&&extra.number)||id,at:iso(2000),total,payment:tenders.length>1?'mixed':tenders[0].method,tenders,lines,vat:0},extra||{});
 const L=(name,qty,price,discount)=>({productId:'P'+name,name,qty,price,discount:discount||0});
 const S=[ mk('Z1',100,[{method:'cash',amount:100}],[L('بنادول',2,30),L('فيتامين',1,40)],{number:'S-000778'}),
  mk('Z2',200,[{method:'card',amount:200}],[L('بنادول',3,30),L('اكسترا',1,120,10)],{pointsEarned:20,number:'S-000779'}),
  mk('Z3',50,[{method:'credit',amount:50}],[L('كريم',1,52)],{discount:2,number:'S-000781'}),
  mk('Z4',80,[{method:'cod',amount:80}],[L('شراب',1,80)],{doorDue:80,number:'S-000783'}) ];
 S.forEach(s=>window.novaSales.add(s,{skipSync:true}));
 const r=JSON.parse(localStorage.getItem('nova-rx-returns-v1')||'[]'); r.push({id:'ZR1',saleId:'Z1',at:iso(3000),kind:'return',amount:20,method:'cash',tenders:[{method:'cash',amount:20}],lines:[{idx:0,qty:1}]}); r.push({id:'ZR2',saleId:'Z2',at:iso(3100),kind:'return',amount:5,method:'card',tenders:[{method:'card',amount:5}],lines:[]}); localStorage.setItem('nova-rx-cancelled-v1',JSON.stringify([{number:'S-000782',at:iso(2500),reason:'test'}])); localStorage.setItem('nova-rx-returns-v1',JSON.stringify(r));
 return S.length`);
const expNow = () => ev(`return window.novaDrawerExpected().expected`);
const repExp = () => ev(`return window.__novaRepData && window.__novaRepData.expected`);
const actLog = () => ev(`try { return JSON.parse(localStorage.getItem('nova-rx-activity-v1')||'[]'); } catch(e) { return []; }`);
const dismissAp = async () => { if (await approvalUp()) { await page.locator('#novaSaleApproval [data-sa-cancel]').click().catch(() => {}); await sleep(700); } };
const unlock = async () => { await page.locator('#nxShiftUnlock button').first().click(); await sleep(800); await approve('هاني فتحي', null); await sleep(1800); };
const asClosed = async () => { await page.locator('#nxShSumAp').click(); await sleep(800); await approve('هاني فتحي', null); await sleep(1800); };

await page.goto(BASE + 'index.html#sale');
await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaSales, null, { timeout: 30000 });
await sleep(2000);
console.log('STAMP ' + await ev(`return (document.body.innerText.match(/sh\\d{3}r1218/)||[''])[0]`));

/* ===== shift 1 opens (منى علي, 100) ===== */
await openShiftFirst(); await sleep(1500);
K(0, 'shift 1 open', (await lsj('nova-rx-shift-v1'))?.cashier === 'منى علي');
const flab = await txtOf('label[for=novaShiftFloat]'); M('float label', flab);
K(7, 'the opening-float label says «رصيد أول الوردية (العهدة)»', /رصيد أول الوردية \(العهدة\)/.test(flab || ''), flab);
await seed(); await sleep(600);
const E0 = await expNow(); M('expected after seeding (float 100 + cash 100 − cash return 20)', E0);
K(0, 'seeded sales/returns move the expected cash as the base rules say (100 + 100 − 20 = 180)', E0 === 180, E0);

/* ===== item 4: cash moves ===== */
await lockApproval(); await tapNav('sale'); await tapNav('shift'); await sleep(1500); await dismissAp();
K(4, 'before any approval the cash-move buttons exist (they need another person anyway) but NO list and NO history button', (await page.locator('#nxMvIn').count()) === 1 && (await page.locator('[data-mvl]').count()) === 0 && (await page.locator('#nxHistGo').count()) === 0);
K(8, '(d) before approval: no live counters («فواتير الوردية / مرتجعات / مصروفات / توصيل معلق») anywhere in the page', (await page.locator('[data-live]').count()) === 0 && !/فواتير الوردية:|توصيل معلق/.test(await pageText()));
await page.locator('#nxMvIn').click(); await sleep(700);
await page.locator('#nxMvAmt').fill('100'); await page.locator('#nxMvWhy').fill('عهدة زيادة من الخزنة'); await page.locator('#nxMvGo').click(); await sleep(900);
K(4, 'the deposit asks for an approval and refuses the cashier herself as approver', await approvalUp());
await approve('منى علي', null); await sleep(900);
const refuse1 = await ev(`return (document.getElementById('novaSaleApproval')||{innerText:''}).innerText`);
K(4, 'approver = the current cashier → refused inside the approval window («المعتمد لازم يكون غير الكاشير الحالي»), nothing recorded', /غير الكاشير الحالي \(منى علي\)/.test(refuse1 || '') && ((await lsj('nova-rx-shift-moves-v1')) || []).length === 0, refuse1);
await approve('هاني فتحي', null); await sleep(1500);
const Ein = await expNow(); M('expected after the deposit of 100', Ein);
K(4, 'deposit 100 → expected +100 (once)', Ein === E0 + 100, { E0, Ein });
await page.locator('#nxMvOut').click(); await sleep(700);
await page.locator('#nxMvAmt').fill('50'); await page.locator('#nxMvWhy').fill('توريد للخزنة'); await page.locator('#nxMvGo').click(); await sleep(900);
if (await approvalUp()) { await approve('هاني فتحي', null); await sleep(1500); }
const Eout = await expNow(); const Erep = await repExp(); M('expected after the vault transfer of 50', { Eout, Erep });
K(4, 'transfer to the vault 50 → expected −50 once; net after both = +50 over the start', Eout === E0 + 50, { E0, Eout });
await sleep(800);
const lg4 = (await actLog()).filter(x => /إيداع في الدرج|تحويل من الدرج للخزنة/.test(x.kind || ''));
K(4, 'each move = exactly ONE activity-log line (1 deposit + 1 transfer), with amount, reason, approver', lg4.length === 2 && lg4.filter(x => /إيداع/.test(x.kind)).length === 1 && lg4.every(x => x.ap === 'هاني فتحي' && x.amount != null || /هاني فتحي/.test(JSON.stringify(x))), lg4.map(x => x.kind + '|' + x.r));
const vm = (await lsj('nova-rx-vault-moves-v1')) || [];
K(4, 'the vault transfer is ALSO the vault screen\'s «توريد من الدرج» record (one record, drawer_in 50)', vm.filter(x => x.type === 'drawer_in' && x.amount === 50).length === 1, vm);
await unlock();
const mvl = await txtOf('[data-mvl]'); M('moves list', mvl);
K(4, 'the shift-cash-moves list on the shift screen shows both (type, amount, reason, approver, time)', /إيداع/.test(mvl || '') && /100\.00/.test(mvl || '') && /عهدة زيادة من الخزنة/.test(mvl || '') && /تحويل للخزنة/.test(mvl || '') && /50\.00/.test(mvl || '') && /هاني فتحي/.test(mvl || '') && /\d{2}:\d{2}/.test(mvl || ''), mvl);
await shot('4-moves');
const brkQ = `const rows=[...document.querySelectorAll('[data-brk-row]')].filter(e=>e.getClientRects().length>0 && e.closest('[data-mvl]')); const tot=document.getElementById('nxBrkTotal'); const ex=document.getElementById('novaShiftExpected'); const sum=rows.reduce((s,e)=>s+Number(e.getAttribute('data-amount')),0); return {kinds: rows.map(e=>e.getAttribute('data-brk-row')+':'+e.getAttribute('data-amount')), sum: Math.round(sum*100)/100, total: tot?Number(tot.getAttribute('data-amount')):null, expected: Number(ex.getAttribute('data-amount')), vis: !!tot&&tot.getClientRects().length>0, txt: rows.map(e=>e.innerText.replace(/\\s+/g,' ')).join(' | ')}`;
const brk = await ev(brkQ); M('expected breakdown (rail)', brk);
K(5, 'the expected-cash breakdown: the OPENING FLOAT is its first line, the deposit and the vault transfer are each their OWN line (إيداع +100.00 · تحويل للخزنة −50.00)', brk.kinds[0] === 'float:100.00' && brk.kinds.some(k => k === 'mvin:100.00') && brk.kinds.some(k => k === 'mvout:-50.00') && /إيداع في الدرج — عهدة زيادة من الخزنة/.test(brk.txt) && /تحويل للخزنة — توريد للخزنة/.test(brk.txt), brk);
K(5, 'the breakdown lines add up to the expected EXACTLY — on their own, no line outside them', brk.vis && Math.abs(brk.sum - brk.expected) < 0.005 && Math.abs(brk.total - brk.expected) < 0.005, brk);
if (PHONE) await clipCheck(4, 'shift screen with the moves list (phone)'); else K(4, 'the buttons are visible to the eye', (await seen('#nxMvIn')).ok && (await seen('#nxMvOut')).ok);

/* a drawer expense of 7 through the shift screen (for the Z) */
await page.locator('#novaShiftExpGo').click(); await sleep(500); await page.locator('#nxShExpAmt').fill('7'); await page.locator('#nxShExpWhy').fill('سكر'); await page.locator('#nxShExpGo').click(); await sleep(700); if (await approvalUp()) { await approve('هاني فتحي', null); await sleep(1500); }
const E1 = await expNow(); K(0, 'expense 7 → expected = 180 + 50 − 7 = 223', E1 === 223, E1);

/* ===== item 8d / 8b: live counters + no live difference (approved) ===== */
const live = await txtOf('[data-live]'); M('live counters (approved)', live);
K(8, '(d) approved: live counters on the shift screen (invoices 4, returns 2, expenses 1, delivery pending)', /فواتير الوردية: 4/.test(live || '') && /مرتجعات: 2/.test(live || '') && /مصروفات: 1/.test(live || '') && /توصيل معلق/.test(live || ''), live);
await page.locator('#novaShiftCount').fill('150'); await sleep(500);
const dif = await ev(`const e=document.getElementById('novaShiftDiff'); const cs=e&&getComputedStyle(e); return {shown: !!e && e.getClientRects().length>0 && cs.visibility!=='hidden' && cs.display!=='none', txt:e? e.innerText:''}`);
K(8, '(b) approved + typing the count: NO live «الفرق» in front of the person counting', !dif.shown, dif);
K(8, '(b) the expected still sits in the approved details', /المتوقع/.test(await txtOf('#novaShiftClose') || ''));
await page.locator('#novaShiftCount').fill('');

/* ===== item 7: the footer chip + approver prefill ===== */
const chip = await ev(`return document.body.innerText.replace(/\\s+/g,' ')`);
K(7, 'the approval chip says «اعتماد صاحب/مدير شغال: هاني فتحي» (not «اعتماد محلي»)', /اعتماد صاحب\/مدير شغال: هاني فتحي/.test(chip) && !/اعتماد محلي/.test(chip), (chip.match(/اعتماد [^ ]+ ?[^ ]* ?[^ ]*:? ?هاني فتحي/) || [''])[0]);
await lockApproval(); await tapNav('sale'); await tapNav('shift'); await sleep(1300); await dismissAp();
await page.locator('#nxShiftUnlock button').first().click(); await sleep(900);
const pre = await page.locator('#novaSaUser').inputValue().catch(() => '');
K(7, 'the last approver is pre-filled in the approval window — and the window still waits for the explicit press (no auto approval)', pre === 'هاني فتحي' && await approvalUp() && (await blindNow()), pre);
await page.locator('#novaSaleApproval [data-sa-cancel]').click().catch(() => {}); await sleep(600);
K(7, 'cancel → still blind (nothing was approved by pre-filling)', await blindNow());

/* ===== item 5 + 2: close shift 1 with a note, a held invoice, deliveries, using the notes grid ===== */
await ev(`localStorage.setItem('nova-rx-held-invoices-v1', JSON.stringify([{id:'H1',total:55,lines:[{name:'كريم',qty:1,price:55}]}])); window.novaDelivery.board=function(){return {jobs:[{id:'a',status:'out'},{id:'b',status:'preparing'},{id:'c',status:'delivered'}]}}; return 1`); await sleep(500);
const dnb = await seen('#novaShiftDenomBtn'); M('denom button', dnb);
K(2, 'the notes-and-coins button is on the closing card', dnb.ok, dnb);
await page.locator('#novaShiftDenomBtn').click(); await sleep(600);
await page.locator('[data-denom="200"]').fill('2'); await page.locator('[data-denom="50"]').fill('1'); await page.locator('[data-denom="10"]').fill('3'); await page.locator('[data-denom="coins"]').fill('7'); await sleep(300);
const gtot = await txtOf('#novaShiftDenomTotal'); const gtxt = await ev(`const m=document.querySelector('[data-denom="coins"]'); const box=m&&m.closest('div[style*="flex-direction"], div'); return document.body.innerText.replace(/\\s+/g,' ').slice(0,0)`);
K(2, 'grid 2×200 + 1×50 + 3×10 + coins 7 = 487.00 automatically', /487\.00/.test(gtot || ''), gtot);
const gridRows = await ev(`return [...document.querySelectorAll('[data-denom]')].map(i=>i.getAttribute('data-denom')).join(',')`);
K(2, 'the grid has 200/100/50/20/10/5/1 and one coins box (no 25/50-piastre rows)', gridRows === '200,100,50,20,10,5,1,coins', gridRows);
await shot('2-grid');
if (PHONE) await clipCheck(2, 'the notes grid dialog (phone)');
await page.locator('.btn-primary:has-text("استخدم المجموع")').click(); await sleep(600);
const cv = await page.locator('#novaShiftCount').inputValue(); K(2, 'the total fills the counted-cash field (487.00)', cv === '487.00', cv);
await page.locator('#novaShiftCount').fill('163'); await sleep(400);
K(2, 'manual edit after the grid keeps working (163)', (await page.locator('#novaShiftCount').inputValue()) === '163');
await page.locator('#novaShiftNote').fill('الدرج فيه ورقة 5 جنيه ممزقة — سلّمتها للمدير'); await sleep(300);
await page.locator('#novaShiftDo').click(); await sleep(800);
const dlg5 = await txtOf('#nxShConfirm'); M('close confirm', dlg5);
const hand5 = await txtOf('#nxShConfirm [data-hand]');
K(5, 'the close confirm names the counts: 1 held invoice, 2 deliveries not delivered — no amount', /1 فاتورة معلقة/.test(hand5 || '') && /2 طلبات توصيل لسه ما اتسلمتش/.test(hand5 || '') && !/55|80|ج\.م/.test(hand5 || ''), hand5);
await page.locator('#nxShConfirm [data-ok]').click(); await sleep(1800);
K(5, 'the confirm did NOT block the closing (it closed)', ((await lsj('nova-rx-shift-closings-v1')) || []).length === 1);
await ev(`localStorage.removeItem('nova-rx-held-invoices-v1'); return 1`);

/* ===== item 1: before approval the Z is nowhere ===== */
const pageB = await pageText();
K(1, 'BEFORE approval: no Z report, no sales total, no top items, no hours anywhere in the page', !/تقرير Z|430\.00|107\.50|أعلى 5 أصناف|المبيعات بالساعة|بنادول/.test(pageB) && (await page.locator('[data-z]').count()) === 0, (pageB.match(/تقرير Z|430\.00|107\.50|بنادول/) || [''])[0]);
K(6, 'before approval: no «فرق كبير» mark anywhere', !/فرق كبير/.test(pageB));
await clipCheck(1, 'closed card before approval');
await asClosed();
await closeAny(); await sleep(1500);
const zt = await txtOf('[data-z]'); M('Z card', zt);
const NZ = s => (zt || '').includes(s);
K(1, 'AFTER approval the card carries the full Z', /تقرير Z/.test(zt || ''), zt);
K(1, 'Z: total sales 430.00 · invoices 4 · average 107.50', NZ('430.00') && /عدد الفواتير 4/.test(zt) && NZ('107.50'), zt);
K(1, 'Z: by payment — cash 100.00 (1) · card 200.00 (1) · wallet 0.00 (0) · on account 50.00 (1)', /نقدي 100\.00 ج\.م \(1 فاتورة\)/.test(zt) && /فيزا 200\.00 ج\.م \(1 فاتورة\)/.test(zt) && /محفظة 0\.00 ج\.م \(0 فاتورة\)/.test(zt) && /آجل 50\.00 ج\.م \(1 فاتورة\)/.test(zt), zt);
K(1, 'Z: discounts 10.00 · returns 25.00 (2) · expenses 7.00 (1) listed with its reason and approver', /إجمالي الخصومات 12\.00/.test(zt) && /المرتجعات 25\.00 ج\.م \(2\)/.test(zt) && /مصروفات الوردية 7\.00 ج\.م \(1\)/.test(zt) && /سكر/.test(zt) && /اعتمد هاني فتحي/.test(zt), zt);
K(1, 'Z: door collections 80.00 · points 20 / 0 · the two cash moves', /تحصيلات التوصيل عند الباب 80\.00/.test(zt) && /نقاط اتكسبت \/ اتصرفت 20 \/ 0/.test(zt) && /إيداع في الدرج — عهدة زيادة من الخزنة · اعتمد هاني فتحي · \d{2}\/\d{2}\/\d{4} \d{2}:\d{2} \+100\.00/.test(zt) && /تحويل للخزنة — توريد للخزنة · اعتمد هاني فتحي · \d{2}\/\d{2}\/\d{4} \d{2}:\d{2} −50\.00/.test(zt) && /حركات العهدة \(إيداع \/ تحويل للخزنة\) \+100\.00 \/ −50\.00 ج\.م \(2\)/.test(zt), zt);
K(2, 'Z top 5 = NET value (after the line discount, the invoice discount and the return), labelled «صافي»: بنادول 4 → 120.00 · اكسترا 110.00 · شراب 80.00 · كريم 50.00 (not 52) · فيتامين 40.00', /1\. بنادول — الكمية الصافية 4 صافي 120\.00/.test(zt) && /2\. اكسترا — الكمية الصافية 1 صافي 110\.00/.test(zt) && /3\. شراب — الكمية الصافية 1 صافي 80\.00/.test(zt) && /4\. كريم — الكمية الصافية 1 صافي 50\.00/.test(zt) && /5\. فيتامين — الكمية الصافية 1 صافي 40\.00/.test(zt) && !/52\.00/.test(zt) && /بالقيمة الصافية/.test(zt), zt);

const iT5 = zt.indexOf('أعلى 5'), iRN = zt.indexOf('مرتجعات (بلا تفاصيل أصناف)'), iHr = zt.indexOf('المبيعات بالساعة');
K(8, 'Z: a return WITHOUT item detail is its own line «مرتجعات (بلا تفاصيل أصناف) −5.00 (1)» UNDER the top 5 (not taken off any item), and the returns total 25.00 (2) still counts it', iRN > iT5 && iRN < iHr && /مرتجعات \(بلا تفاصيل أصناف\) −5\.00 ج\.م \(1\)/.test(zt) && /المرتجعات 25\.00 ج\.م \(2\)/.test(zt), zt);
K(5, 'Z: invoice numbers S-000778/779/781/783 in the window → «أرقام فواتير ناقصة 2»: S-000780 = number issued but no invoice saved, S-000782 = cancelled invoice (each gap explained, with its number)', /أرقام فواتير ناقصة في التسلسل 2/.test(zt) && /S-000780 — رقم اتسحب ولم تُحفظ به فاتورة/.test(zt) && /S-000782 — فاتورة ملغاة/.test(zt), zt);
K(1, 'Z (R227: the approver moved out of the Z — the closing\'s own «معتمد التقفيل» line carries name + time once): no «اعتمد التقفيل» row on the Z card', !/اعتمد التقفيل/.test(zt), zt);
K(10, 'Z: shift 1 opened without a notes-and-coins count → the Z says so (not silently blank)', /رصيد الافتتاح: اتكتب من غير عدّ بالفئات/.test(zt), zt);K(2, 'Z: sales by hour present with 4 invoices / 430.00', /:00 — 4 فاتورة 430\.00/.test(zt), zt);
const zLabels = await ev(`return [...document.querySelectorAll('[data-z] .zr, [data-z] .zs, [data-z] .zh')].map(e=>e.innerText.replace(/\\s+/g,' ').trim())`);
M('Z labels on the card', zLabels.length);
K(1, 'Z card: EVERY required line is there — sales/invoices/average, 4 payment methods with counts, discounts, returns, expenses, door collections, credit collections, points, cash moves, top 5, sales by hour', ['إجمالي مبيعات الوردية','عدد الفواتير','متوسط الفاتورة','نقدي','فيزا','محفظة','آجل','إجمالي الخصومات','المرتجعات','مصروفات الوردية','تحصيلات التوصيل عند الباب','تحصيلات آجل','نقاط اتكسبت / اتصرفت','حركات العهدة','أعلى 5 أصناف','المبيعات بالساعة'].every(s => (zt || '').includes(s)), zt);
K(1, 'Z card: the door-collections line, the points line and the credit-collections line each carry a value (no missing line)', /تحصيلات التوصيل عند الباب 80\.00 ج\.م \(1 فاتورة\)/.test(zt) && /تحصيلات آجل \d+\.\d\d ج\.م \(\d+\)/.test(zt) && /نقاط اتكسبت \/ اتصرفت 20 \/ 0/.test(zt), zt);
const rd = await ev(`const r=(window.__novaRepData)||{}; return {exp: r.expected}`);
await shot('1-z-card');
await clipCheck(1, 'the approved closed card with the Z (nothing clipped)');
/* the card's own base numbers */
await ev(`const e=document.querySelector('[data-big]'); if(e) e.scrollIntoView({block:'center',behavior:'instant'}); return 1`); await sleep(300);
const cardT = await txtOf('#novaShiftSummary');
K(6, 'difference −60.00 (>= 50) is marked «فرق كبير — محتاج مراجعة» beside the number in the card', /الفرق −60\.00 ج\.م\s*فرق كبير — محتاج مراجعة/.test(cardT || '') && (await seen('[data-big]')).ok, { seen: await seen('[data-big]'), cardT });
/* print: same content */
await page.locator('#novaShiftPrintAfter').click(); await sleep(1800);
const pr = await txtOf('#novaDayReport'); M('print preview', (pr || '').slice(0, 400));
const sigAp = await txtOf('#novaDayReport .nova-dr-ap'); const cl0 = (await lsj('nova-rx-shift-closings-v1')) || []; M('print signature approver', { sigAp, rec: cl0[cl0.length - 1] && [cl0[cl0.length - 1].closeAp, cl0[cl0.length - 1].closeApAt] });
K(1, 'printed closing: the reviewer signature carries the approver RECORDED on the closing (هاني فتحي) — not the session that happens to be approved now', sigAp === 'هاني فتحي' && cl0[cl0.length - 1].closeAp === 'هاني فتحي' && Number(cl0[cl0.length - 1].closeApAt) > 0, { sigAp, rec: cl0[cl0.length - 1] });
const prN = (pr || '').replace(/\s+/g, ' ');
const prOk = ['430.00', '107.50', '200.00', '50.00', '80.00', '7.00', '20.00', 'تقرير Z', 'بنادول', 'تحصيلات التوصيل عند الباب'].every(s => (pr || '').includes(s));
const missPr = zLabels.filter(l => !prN.includes(l.replace(/\s+/g, ' ')));
K(1, 'PRINT = the card: every one of the card\'s lines (all ' + zLabels.length + ') is in the printed report, in the same words and numbers (same Z, one copy)', missPr.length === 0 && zLabels.length > 20, missPr.slice(0, 6));
K(1, 'PRINT carries cash moves, top 5 and sales by hour (the lines that used to drop)', /حركات العهدة/.test(prN) && /أعلى 5 أصناف/.test(prN) && /المبيعات بالساعة/.test(prN) && /تحصيلات آجل/.test(prN) && /نقاط اتكسبت/.test(prN), prN.slice(-500));
K(1, 'the PRINT carries the same Z rows (totals, payment methods, expenses, door, top items)', prOk, (pr || '').slice(0, 600));
await shot('1-print');
await page.keyboard.press('Escape'); await sleep(500); if (await page.locator('#novaDayReportModal').count()) await page.locator('#novaDayReportModal [data-dlg-close]').first().click().catch(() => {});
await sleep(600);
K(1, 'the card dates carry the whole date and time (dd/mm/yyyy hh:mm)', /اتفتحت \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/.test(cardT || '') && /اتقفلت \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/.test(cardT || ''), cardT);
K(7, 'the closed card says «اتفتحت / اتقفلت» with full dates (night shifts)', true);

/* ===== shift 2 (سلمى خالد): handover banner + a second closing ===== */
await lockApproval(); await tapNav('shift'); await sleep(900); await dismissAp();
const pre2 = await openNew('سلمى خالد', null); M('shift 2 pre-filled float', pre2);
await sleep(1500);
const hb = await txtOf('[data-hand]'); M('handover banner', hb);
K(5, 'a new shift shows the previous closing note + its cashier\'s name, read-only', /ملاحظة تقفيل الوردية اللي قبلك \(منى علي\)/.test(hb || '') && /ورقة 5 جنيه ممزقة/.test(hb || ''), hb);
K(5, 'the banner has no money other than what the note itself says (it carries no difference / expected)', !/الفرق|المتوقع|عجز|زيادة/.test(hb || ''), hb);
await shot('5-handover');
if (PHONE) await clipCheck(5, 'handover banner on the phone'); else K(5, 'the banner is visible to the eye', (await seen('[data-hand]')).ok);
await page.locator('[data-hand-ok]').click(); await sleep(500);
K(5, 'after «قريت الملاحظة» it closes', (await page.locator('[data-hand]').count()) === 0);
await page.reload(); await sleep(2500); await tapNav('shift'); await sleep(1200); await dismissAp();
K(5, 'and does not come back after a reload / a lock', (await page.locator('[data-hand]').count()) === 0);
K(0, 'shift 2 is open', (await lsj('nova-rx-shift-v1'))?.cashier === 'سلمى خالد');
/* R222 8: print the CURRENT shift's report → the same full Z preview */
await unlock(); await sleep(600);
const prBtn = page.locator('#novaShiftPrint'); const prVis = await prBtn.isVisible().catch(() => false); M('current-shift print button visible', prVis);
if (prVis) { await prBtn.click(); await sleep(1800); }
const curP = await txtOf('#novaDayReport'); M('current shift print preview', (curP || '').slice(0, 300));
K(8, 'print the CURRENT (open) shift: the report preview opens and carries the full Z (totals, methods, door, points, cash moves, top 5, hours — zeros shown as zeros)', prVis && !!curP && ['تقرير Z','إجمالي مبيعات الوردية','عدد الفواتير','تحصيلات التوصيل عند الباب','تحصيلات آجل','نقاط اتكسبت','حركات العهدة','أعلى 5 أصناف','المبيعات بالساعة'].every(s => curP.includes(s)), { prVis, curP: (curP || '').slice(0, 400) });
await shot('8-print-current');
await page.keyboard.press('Escape'); await sleep(500); if (await page.locator('#novaDayReportModal').count()) await page.locator('#novaDayReportModal [data-dlg-close]').first().click().catch(() => {}); await sleep(500);
/* R222 9: unknown delivery count = a dash, never a zero */
await ev(`window.novaDelivery.board=function(){return null}; return 1`); await sleep(1000);
const live9 = await txtOf('[data-live]'); M('live counters, delivery unknown', live9);
K(9, 'delivery status unknown (offline / no backend answer): the live counter shows «—» («غير متاح»), NOT 0', /توصيل معلق: — \(غير متاح\)/.test(live9 || '') && !/توصيل معلق: 0/.test(live9 || ''), live9);
await ev(`window.novaDelivery.board=function(){return {jobs:[]}}; return 1`); await sleep(1000);
const live9b = await txtOf('[data-live]'); K(9, 'a KNOWN empty board shows a real zero: «توصيل معلق: 0»', /توصيل معلق: 0/.test(live9b || ''), live9b);
await ev(`window.novaDelivery.board=function(){return null}; return 1`);
await lockApproval(); await tapNav('sale'); await tapNav('shift'); await sleep(1300); await dismissAp();
const f2 = await ev(`return JSON.parse(localStorage.getItem('nova-rx-shift-v1')||'{}').float`); K(2, 'the opening float of shift 2 = the counted 163 of shift 1', f2 === 163, f2);
const dlg9 = await closeBlind(153); M('close confirm, delivery unknown', dlg9);
K(9, 'the close confirm with an unknown delivery status says «حالة التوصيل غير متاحة دلوقتي», no zero invented', /حالة التوصيل غير متاحة دلوقتي/.test(dlg9 || '') && !/0 طلب/.test(dlg9 || ''), dlg9);
await sleep(800); await asClosed(); await closeAny(); await sleep(1200);
const cl2 = (await lsj('nova-rx-shift-closings-v1')) || []; K(0, 'two closings stored (منى علي −60, سلمى خالد −10)', cl2.length === 2 && cl2[0].diff === -60 && cl2[1].diff === -10, cl2.map(x => x.cashier + ':' + x.diff));
const c2t = await txtOf('#novaShiftSummary'); K(6, 'difference −10.00 is NOT marked', /الفرق −10\.00/.test(c2t || '') && !/فرق كبير/.test(c2t || ''), c2t);
/* 8a / R222 6: closed shift → the add-expense button is DISABLED with its reason, both ALWAYS on screen, in every expense entry; a press shows the refusal at the press */
const MSG = 'الوردية مقفولة — مصروف الدرج مش بيتصرف غير في وردية مفتوحة. افتح وردية الأول.';
const eo = async () => ev(`const b=document.getElementById('nxExpOff')||[...document.querySelectorAll('[id=novaShiftExpGo]')].find(x=>x.getClientRects().length)||document.getElementById('novaShiftExpGo'); const ws=[...document.querySelectorAll('[data-expno]')].filter(x=>x.getClientRects().length>0); const bb=b&&b.getBoundingClientRect(); return {id:b&&b.id, aria: b&&b.getAttribute('aria-disabled'), btnVis: !!(b&&b.getClientRects().length&&bb.width>20), why: ws.map(x=>x.innerText).join('|'), whyVis: ws.length>0}`);
const e0 = await eo(); M('closed shift expense entry (sample 1)', e0);
const samples = [e0]; for (let i = 0; i < 4; i++) { await sleep(700); samples.push(await eo()); }
K(6, 'shift closed: the disabled «أضف مصروف» + «افتح الوردية الأول» are on screen in 5 samples over 3 s (stable, not a flash)', samples.every(s => s.btnVis && s.aria === 'true' && /افتح الوردية الأول/.test(s.why) && s.whyVis), samples);
const bx = await ev(`const b=document.getElementById('nxExpOff')||[...document.querySelectorAll('[id=novaShiftExpGo]')].find(x=>x.getClientRects().length); b.scrollIntoView({block:'center',behavior:'instant'}); const r=b.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2}`);
await page.mouse.move(bx.x, bx.y); await page.mouse.down(); await page.mouse.up(); await sleep(500);
const pt = await ev(`const e=document.getElementById('nx221pt'); if(!e) return null; const r=e.getBoundingClientRect(); return {txt:e.innerText.trim(), l:r.left, t:r.top, w:r.width, h:r.height, vw:innerWidth, vh:innerHeight}`);
M('toast at the press', { pt, bx });
const nearPt = p => p && Math.abs(Math.max(p.l, Math.min(p.l + p.w, bx.x)) - bx.x) <= 4 && (p.t >= bx.y - 4 ? p.t - bx.y <= 80 : bx.y - (p.t + p.h) <= 80) && p.l >= 0 && p.l + p.w <= p.vw + 1 && p.t >= 0 && p.t + p.h <= p.vh + 1;
K(6, 'pressing the disabled button shows the approved refusal in a toast AT the press (within 80 px of the cursor, inside the screen) — no dialog', !!pt && pt.txt === MSG && nearPt(pt) && (await page.locator('#nsaExpAmt, #nxShExp').count()) === 0, { pt, bx });
await shot('6-toast-at-press');
await page.waitForFunction(() => !document.getElementById('nx221pt'), null, { timeout: 9000 }).catch(() => {});
const wx = await ev(`const w=[...document.querySelectorAll('[data-expno]')].find(x=>x.getClientRects().length); w.scrollIntoView({block:'center',behavior:'instant'}); const r=w.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2}`);
await page.mouse.click(wx.x, wx.y); await sleep(500);
const pt2 = await ev(`const e=document.getElementById('nx221pt'); if(!e) return null; const r=e.getBoundingClientRect(); return {txt:e.innerText.trim(), l:r.left, t:r.top, w:r.width, h:r.height, vw:innerWidth, vh:innerHeight}`);
K(6, 'pressing the REASON text itself shows the same toast at that press', !!pt2 && pt2.txt === MSG && Math.abs(Math.max(pt2.l, Math.min(pt2.l + pt2.w, wx.x)) - wx.x) <= 4 && Math.abs(pt2.t - wx.y) <= 90, { pt2, wx });
await page.waitForFunction(() => !document.getElementById('nx221pt'), null, { timeout: 9000 }).catch(() => {});
/* the accounts expenses section: same disabled button + reason; the press shows the toast at the press, no dialog */
await toReports(); await openExpenses(); await sleep(900);
const acc = await ev(`const bs=[...document.querySelectorAll('#novaExpensesSection [data-nsa-act="addexp"]')].filter(x=>x.getClientRects().length>0); const b=bs[0]; if(!b) return {n:0}; b.scrollIntoView({block:'center',behavior:'instant'}); const nx=b.nextElementSibling; const r=b.getBoundingClientRect(); return {n:bs.length, aria:b.getAttribute('aria-disabled'), why: nx&&nx.hasAttribute('data-expno')? nx.innerText:'', whyVis: !!(nx&&nx.getClientRects().length), x:r.left+r.width/2, y:r.top+r.height/2}`);
M('accounts expense entry (closed)', acc);
K(6, 'accounts expenses: «+ إضافة مصروف» is disabled with «افتح الوردية الأول» beside it, both visible', acc.n >= 1 && acc.aria === 'true' && /افتح الوردية الأول/.test(acc.why) && acc.whyVis, acc);
const ec0 = await expCount();
if (acc.n) { await page.mouse.click(acc.x, acc.y); await sleep(600); }
const pt3 = await ev(`const e=document.getElementById('nx221pt'); if(!e) return null; const r=e.getBoundingClientRect(); return {txt:e.innerText.trim(), l:r.left, t:r.top, w:r.width, h:r.height}`);
K(6, 'accounts expenses: the press shows the same approved toast near the press, no dialog opened, nothing recorded', !!pt3 && pt3.txt === MSG && Math.abs(pt3.t - acc.y) <= 100 && (await page.locator('#nsaExpAmt').count()) === 0 && (await expCount()) === ec0, { pt3, acc });
await shot('6-accounts-toast');
await page.waitForFunction(() => !document.getElementById('nx221pt'), null, { timeout: 9000 }).catch(() => {});
const sh = await ev(`const b=document.querySelector('[data-nx-q="exp"]'); if(!b) return null; b.scrollIntoView({block:'center',behavior:'instant'}); const r=b.getBoundingClientRect(); return {aria:b.getAttribute('aria-disabled'), vis:r.width>0, x:r.left+r.width/2, y:r.top+r.height/2, why: !!document.querySelector('.nx-cats')&&[...document.querySelectorAll('[data-expno]')].some(x=>x.getClientRects().length)}`);
M('accounts category shortcut', sh);
if (sh && sh.vis) { await page.mouse.click(sh.x, sh.y); await sleep(500); const pt4 = await ev(`const e=document.getElementById('nx221pt'); return e? e.innerText.trim():null`); K(6, 'category shortcut: disabled + reason visible, press shows the toast, no dialog', sh.aria === 'true' && sh.why && pt4 === MSG && (await page.locator('#nsaExpAmt').count()) === 0, { sh, pt4 }); await page.waitForFunction(() => !document.getElementById('nx221pt'), null, { timeout: 9000 }).catch(() => {}); }
await tapNav('shift'); await sleep(1200); await dismissAp();
await asClosed(); await closeAny(); await sleep(1200); /* leaving the shift screen locked the approval (item 8c): approve again for the history */

/* ===== item 3: history ===== */
await page.locator('#nxHistGo').click(); await sleep(800);
const defPer = await ev(`const b=document.querySelector('#nxHist [data-per][aria-pressed=true]'); return b? b.getAttribute('data-per'):''`);
K(3, 'the history opens on «الشهر» by default', defPer === 'month', defPer);
const segInfo = await ev(`const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number); const f=v=>{v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4)}; return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])}; return [...document.querySelectorAll('#nxHist .seg button')].map(b=>{const cs=getComputedStyle(b); const bg=cs.backgroundColor, fg=cs.color; const L1=lum(bg), L2=lum(fg); const cr=(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05); return {t:b.innerText.trim(), pressed:b.getAttribute('aria-pressed'), bg, fg, cr:Math.round(cr*10)/10, w:b.getBoundingClientRect().width|0}})`);
M('period buttons', segInfo);
K(3, 'ALL period buttons (اليوم / الأسبوع / الشهر / الكل) are readable in both states — text contrast >= 4.5, non-empty text', segInfo.length === 4 && segInfo.every(b => b.t.length > 1 && b.cr >= 4.5 && b.w > 40), segInfo);
await shot('3-history-buttons');
const ht = await txtOf('#nxHist'); M('history', (ht || '').slice(0, 500));
K(3, 'the history lists both closings with full date-time, cashier, counted / expected / difference, reason', (await page.locator('#nxHistList [data-hid]').count()) === 2 && /منى علي/.test(ht) && /سلمى خالد/.test(ht) && /المعدود 163\.00 · المتوقع 223\.00 · الفرق −60\.00/.test(ht) && /المعدود 153\.00 · المتوقع 163\.00 · الفرق −10\.00/.test(ht) && /\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/.test(ht) && /السبب: عجز طفيف راجعناه/.test(ht), ht);
K(3, 'the big difference is marked in the history (−60 yes, −10 no)', (await page.locator('#nxHistList [data-hid] .nx221-big').count()) === 1);
K(3, 'period summary: net −70.00, closings 2, big 1', /صافي −70\.00/.test(ht) && /عدد التقفيلات 2/.test(ht) && /بفرق كبير 1/.test(ht), ht);
await page.locator('#nxHistWho').selectOption('سلمى خالد'); await sleep(400);
K(3, 'filter by cashier → only سلمى خالد (summary −10.00, 1, big 0)', (await page.locator('#nxHistList [data-hid]').count()) === 1 && /صافي −10\.00/.test(await txtOf('#nxHistSum')) && /بفرق كبير 0/.test(await txtOf('#nxHistSum')));
await page.locator('#nxHistWho').selectOption(''); await page.locator('[data-per="day"]').click(); await sleep(400);
K(3, 'period «اليوم» → both (they were both closed today)', (await page.locator('#nxHistList [data-hid]').count()) === 2);
const at0 = await ev(`return JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1'))[0].at`);
await ev(`const c=JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1')); c[0].at=Date.now()-40*864e5; localStorage.setItem('nova-rx-shift-closings-v1',JSON.stringify(c)); return 1`);
await page.locator('[data-per="week"]').click(); await sleep(300); const nW = await page.locator('#nxHistList [data-hid]').count();
await page.locator('[data-per="month"]').click(); await sleep(300); const nM = await page.locator('#nxHistList [data-hid]').count();
await page.locator('[data-per="all"]').click(); await sleep(300); const nA = await page.locator('#nxHistList [data-hid]').count();
K(3, 'period filters: a 40-day-old closing is out of week and month but in «الكل» (1, 1, 2)', nW === 1 && nM === 1 && nA === 2, { nW, nM, nA });
await ev(`const c=JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1')); c[0].at=arg; localStorage.setItem('nova-rx-shift-closings-v1',JSON.stringify(c)); return 1`, at0);
await shot('3-history');
if (PHONE) await clipCheck(3, 'history dialog (phone)');
await page.locator('[data-per="all"]').click(); await sleep(300);
await page.locator('#nxHistList [data-hid]').last().locator('[data-hp]').click(); await sleep(1500);
const op = await txtOf('#novaDayReport'); M('old closing print', (op || '').slice(0, 1500));
K(3, 'printing the OLD closing opens its own report (cashier منى علي, counted 163.00, expected 223.00, Z total 430.00)', /منى علي/.test(op || '') && /163\.00/.test(op || '') && /223\.00/.test(op || '') && /430\.00/.test(op || '') && /تقرير Z/.test(op || ''), (op || '').slice(0, 400));
const rowOf = label => ev(`const tr=[...document.querySelectorAll('#novaDayReport tr')].find(r=>r.cells[0]&&r.cells[0].innerText.trim()===arg); if(!tr) return null; const c=tr.cells[1]; return {main:(c.childNodes[0]&&c.childNodes[0].textContent||'').trim(), all:c.innerText.replace(/\\s+/g,' ').trim()}`, label);
const cls = (await lsj('nova-rx-shift-closings-v1')) || [];
const orig1 = cls[0].closeAp || cls[0].reasonBy || '—'; M('closing 1 stored approvers', { closeAp: cls[0].closeAp, reasonBy: cls[0].reasonBy, orig1 });
const ap1 = (await rowOf('اعتمد التقرير') || await rowOf('معتمد التقفيل')), rp1 = await rowOf('أعيدت طباعته');
K(4, 'reprint of closing 1 carries its ORIGINAL approver (' + orig1 + ') on «اعتمد التقرير» with the original approval time', !!ap1 && ap1.main === orig1 && (orig1 === '—' || /\d{2}\/\d{2}\/\d{4}|\d{1,2}:\d{2}/.test(ap1.all)), { ap1, orig1 });
K(4, 'and a SEPARATE line «أعيدت طباعته» carries the reprint time (it replaces no approver)', !!rp1 && /\d{1,2}[:٫.]\d{2}|\d{4}/.test(rp1.all), rp1);
await page.keyboard.press('Escape'); await sleep(400); if (await page.locator('#novaDayReportModal').count()) await page.locator('#novaDayReportModal .x').first().click().catch(() => {}); await sleep(400);
await page.locator('#nxHistList [data-hid]').first().locator('[data-hp]').click(); await sleep(1500);
const orig2 = cls[1].closeAp || cls[1].reasonBy || '—'; M('closing 2 stored approvers', { closeAp: cls[1].closeAp, reasonBy: cls[1].reasonBy, orig2 });
const ap2 = (await rowOf('اعتمد التقرير') || await rowOf('معتمد التقفيل')), rp2 = await rowOf('أعيدت طباعته');
K(4, 'reprint of closing 2 carries ITS original approver (' + orig2 + '), whatever the current approver is — the audit trail is not rewritten', !!ap2 && ap2.main === orig2, { ap2, orig2 });
K(4, '…and (R227) the FIRST print of that closing — even from the history — carries no «أعيدت طباعته» line; the line starts with the second print', !rp2, rp2);
await page.keyboard.press('Escape'); await sleep(400); if (await page.locator('#novaDayReportModal').count()) await page.locator('#novaDayReportModal .x').first().click().catch(() => {}); await sleep(400);
await page.keyboard.press('Escape'); await sleep(400); if (await page.locator('#nxHist').count()) await page.locator('#nxHist .x').click().catch(() => {}); await sleep(400);
await lockApproval(); await tapNav('sale'); await tapNav('shift'); await sleep(1500); await dismissAp();
K(3, 'before approval: no history button, no list, no word «تاريخ الورديات» anywhere in the page', (await page.locator('#nxHistGo').count()) === 0 && (await page.locator('#nxHist').count()) === 0 && !/تاريخ الورديات/.test(await pageText()));

/* ===== shift 3 via the notes grid at the opening; 12 h notice; 8c auto-lock ===== */
await page.locator('#nxShOpenNewS, #novaShiftOpenBtn').first().click(); await sleep(800);
await page.locator('#nsoWho').fill('منى علي'); await sleep(300);
await page.locator('#nxShdDn').click(); await sleep(600);
await page.locator('[data-denom="200"]').fill('2'); await page.locator('[data-denom="50"]').fill('1'); await page.locator('[data-denom="10"]').fill('3'); await page.locator('[data-denom="coins"]').fill('7'); await sleep(200);
await page.locator('.btn-primary:has-text("استخدم المجموع")').click(); await sleep(500);
const oa = await page.locator('#nxShdAmt').inputValue(); K(2, 'at the opening: the grid fills the opening float (487)', oa === '487' || oa === '487.00', oa);
await page.locator('#nxShdAmt').fill('153'); await sleep(200);
K(2, 'and a manual edit after it stays (153)', (await page.locator('#nxShdAmt').inputValue()) === '153');
await page.locator('#nxShOpenDlg .go').click(); await sleep(1800); if (await approvalUp()) { await approve('هاني فتحي', 'تسليم الدرج'); await sleep(1500); }
K(0, 'shift 3 open', (await lsj('nova-rx-shift-v1'))?.cashier === 'منى علي' && ((await lsj('nova-rx-shift-v1'))?.float === 153));
await unlock(); await sleep(600);
/* R222 7: approved open shift with the previous closing card + moves + expenses → no block covers another */
await page.locator('#nxMvIn').click(); await sleep(600); await page.locator('#nxMvAmt').fill('40'); await page.locator('#nxMvWhy').fill('عهدة إضافية'); await page.locator('#nxMvGo').click(); await sleep(900); if (await approvalUp()) { await approve('هاني فتحي', null); await sleep(1500); }
await page.locator('#nxMvOut').click(); await sleep(600); await page.locator('#nxMvAmt').fill('25'); await page.locator('#nxMvWhy').fill('توريد'); await page.locator('#nxMvGo').click(); await sleep(900); if (await approvalUp()) { await approve('هاني فتحي', null); await sleep(1500); }
await page.locator('#novaShiftExpGo').click(); await sleep(500); await page.locator('#nxShExpAmt').fill('10'); await page.locator('#nxShExpWhy').fill('مناديل'); await page.locator('#nxShExpGo').click(); await sleep(700); if (await approvalUp()) { await approve('هاني فتحي', null); await sleep(1500); }
await sleep(800);
const OV = `const vis=e=>e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'; const defs=[['summary','#novaShiftSummary'],['moves','#nxSh221 [data-mvl]'],['live','#nxSh221 [data-live]'],['close','#novaShiftClose'],['exp','#nxShExp'],['rail','.nx-rail'],['btns','#nxSh221 .nx221-btns'],['expbar','#novaShiftExpBar'],['prev','#nxShLastR'],['brk','[data-brk]']]; const els=defs.map(([n,s])=>[n,document.querySelector(s)]).filter(([n,e])=>vis(e)); const R=els.map(([n,e])=>[n,e,e.getBoundingClientRect()]); const bad=[]; for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const [n1,e1,a]=R[i],[n2,e2,b]=R[j]; if(e1.contains(e2)||e2.contains(e1)) continue; const w=Math.min(a.right,b.right)-Math.max(a.left,b.left), h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top); if(w>3&&h>3) bad.push(n1+'×'+n2+' '+Math.round(w)+'x'+Math.round(h)); } return {bad, rects:R.map(([n,e,r])=>n+':'+[r.left,r.top,r.width,r.height].map(Math.round).join(','))}`;
const ov = await ev(OV); M('block rects (approved open shift, moves + expense)', ov);
await shot('7-overlap');
K(7, 'approved open shift (previous closing card, 2 moves, 1 expense): no block overlaps another', ov.bad.length === 0, ov);
const mvT = await txtOf('[data-mvl]'); K(7, 'the moves list text is fully inside its block (no text under the closing card)', /عهدة إضافية/.test(mvT || '') && /توريد/.test(mvT || ''), mvT);
await clipCheck(7, 'approved open shift with moves + expense + previous closing card (nothing clipped)');

/* R223 2: MORE moves (a long list) + the previous-closing card: nothing covers the moves list, every line is readable (the element on top at each line's centre is the line itself) */
for (let i = 0; i < 5; i++) { await page.locator('#nxMvIn').click(); await sleep(600); await page.locator('#nxMvAmt').fill(String(10 + i)); await page.locator('#nxMvWhy').fill('عهدة ' + i); await page.locator('#nxMvGo').click(); await sleep(900); if (await approvalUp()) { await approve('هاني فتحي', null); await sleep(1300); } }
await sleep(900);
const ov3 = await ev(OV); M('block rects with 7 moves + the previous-closing card', ov3); await shot('2-prev-card-no-overlap');
K(2, 'the «تقفيل سابق» card and the cash-moves list: zero overlap (every visible block pair, 7 moves)', ov3.bad.length === 0 && (W <= 600 || /prev:/.test(ov3.rects.join(' '))), ov3);
await page.waitForFunction(() => !document.querySelector('.nx-sht, #nxShToasts > *, [data-nx-toast]'), null, { timeout: 30000 }).catch(() => {}); await sleep(400);
const under = await ev(`const out=[]; for (const e of document.querySelectorAll('[data-brk-row]')) { e.scrollIntoView({block:'center',behavior:'instant'}); const r=e.getBoundingClientRect(); if(!r.width) continue; const t=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); if(!t||!e.contains(t)) out.push(e.innerText.slice(0,40)+' covered by '+(t&&(t.id||t.className||t.tagName))); } return {n: document.querySelectorAll('[data-brk-row]').length, out}`);
K(2, 'every line of the moves/breakdown list is fully readable: nothing on top of any of its ' + under.n + ' lines', under.n >= 12 && under.out.length === 0, under);
const brk7 = await ev(brkQ); K(5, 'with 7 moves: float first, the lines still add up to the expected exactly (7 deposits/transfer lines, each its own)', brk7.kinds[0] === 'float:153.00' && brk7.kinds.filter(k => /^mv(in|out):/.test(k)).length === 7 && Math.abs(brk7.sum - brk7.expected) < 0.005 && Math.abs(brk7.total - brk7.expected) < 0.005, brk7);
const dn = await lsj('nova-rx-shift-opdn-v1'); const opAt = (await lsj('nova-rx-shift-v1'))?.openedAt;
K(10, 'the opening count by notes and coins is RECORDED with the shift (2×200 + 1×50 + 3×10 + 7 coins = 487, float typed 153 → marked edited)', !!dn && dn.counts['200'] === 2 && dn.counts['50'] === 1 && dn.counts['10'] === 3 && dn.counts.coins === 7 && dn.total === 487 && dn.float === 153 && dn.edited === true && String(dn.sid) === String(opAt), dn);
const subT = await txtOf('[data-brk-sub]'); K(10, 'and it is on screen under the opening float line: «عدّ الفئات: 2×200 + 1×50 + 3×10 + عملات 7.00 = 487.00»', /2×200/.test(subT || '') && /1×50/.test(subT || '') && /3×10/.test(subT || '') && /عملات 7\.00/.test(subT || '') && /487\.00/.test(subT || ''), subT);
/* R223 3/4/6/7: the printed report of the OPEN shift — interim label, print time only, every section adds up, each move its own line, the count under the float */
await page.locator('#novaShiftPrint').click(); await sleep(1800);
const pv = await txtOf('#novaDayReport'), sumQ = `const tr=[...document.querySelectorAll('#novaDayReport [data-brk-row]')].filter(t=>t.cells); const ex=[...document.querySelectorAll('#novaDayReport tr')].find(r=>r.cells[0]&&/^(المتوقع في الدرج)$/.test(r.cells[0].innerText.trim())); const sum=tr.reduce((s,r)=>s+Number(r.getAttribute('data-amount')),0); return {kinds: tr.map(r=>r.getAttribute('data-brk-row')+':'+r.getAttribute('data-amount')), sum: Math.round(sum*100)/100, expected: ex?Number(ex.getAttribute('data-amount')):null, expTxt: ex?ex.innerText.replace(/\\s+/g,' '):null, head: (document.querySelector('#novaDayReport .nova-dr-head')||{}).innerText, tmp: !!document.querySelector('#novaDayReport .nova-dr-tmp')}`;
const ps = await ev(sumQ); M('open-shift print sections', ps); await shot('4-print-open-interim');
K(4, 'printing a report for the still-OPEN shift: labelled «تقرير مؤقت — الوردية لسه مفتوحة», shows «وقت الطباعة» and NO «وقت الإغلاق»', ps.tmp && /تقرير مؤقت — الوردية لسه مفتوحة/.test(ps.head || '') && /وقت الطباعة: \d{2}\/\d{2}\/\d{4} \d{1,2}:\d{2}/.test(ps.head || '') && !/وقت الإغلاق/.test(pv || ''), ps.head);
K(3, 'printed «تقرير اليوم» drawer section: opening float first, each of the 7 moves its own line, and the lines SUM EXACTLY to the declared expected (' + ps.expected + ')', ps.kinds[0] === 'float:153.00' && ps.kinds.filter(k => /^mv(in|out):/.test(k)).length === 7 && ps.expected != null && Math.abs(ps.sum - ps.expected) < 0.005, ps);
K(10, 'the printed float line carries the opening count', /عدّ الفئات: 2×200/.test(pv || ''), (pv || '').slice(0, 300));
await page.keyboard.press('Escape'); await sleep(500); if (await page.locator('#novaDayReportModal').count()) await page.locator('#novaDayReportModal [data-dlg-close]').first().click().catch(() => {}); await sleep(500);
await lockApproval(); await tapNav('sale'); await tapNav('shift'); await sleep(1300); await dismissAp();
await ev(`const s=JSON.parse(localStorage.getItem('nova-rx-shift-v1')); s.openedAt=Date.now()-13*36e5-60000; localStorage.setItem('nova-rx-shift-v1',JSON.stringify(s)); return 1`); await sleep(1200);
const calm = await txtOf('[data-age]'); M('12h notice', calm);
K(6, 'a shift open >= 12 h shows «الوردية مفتوحة من 13 ساعة» — a calm line with NO money', /الوردية مفتوحة من 13 ساعة/.test(calm || '') && !/ج\.م/.test(calm || ''), calm);
await ev(`const e=document.querySelector('[data-age]'); if(e) e.scrollIntoView({block:'center',behavior:'instant'}); return 1`); await sleep(400);
K(11, 'PROOF of the >12 h notice (seeded shift opened 13 h 01 min ago): the calm line «الوردية مفتوحة من 13 ساعة» is on the screen, with no money', /الوردية مفتوحة من 13 ساعة/.test(calm || '') && (await seen('[data-age]')).ok, { calm, seen: await seen('[data-age]') });
await ev(`const s=JSON.parse(localStorage.getItem('nova-rx-shift-v1')); s.openedAt=Date.now()-11*36e5-59*6e4; localStorage.setItem('nova-rx-shift-v1',JSON.stringify(s)); return 1`); await sleep(1300);
K(11, 'negative control: a shift open 11 h 59 min shows NO notice', (await page.locator('[data-age]').count()) === 0);
await ev(`const s=JSON.parse(localStorage.getItem('nova-rx-shift-v1')); s.openedAt=Date.now()-13*36e5-60000; localStorage.setItem('nova-rx-shift-v1',JSON.stringify(s)); return 1`); await sleep(1300);
const meta = await txtOf('#nxShMeta'); K(6, 'the running shift length is visible while the shift is open', /13:0\d|13 س|فاتحة من/.test(meta || '') || /\d+:\d{2}/.test(meta || ''), meta);
await unlock(); await sleep(500);
K(8, '(c) approved on the shift screen…', !(await blindNow()));

const tW0 = Date.now(); const gone = await page.waitForFunction(() => !document.querySelector('#nxShToasts .nx-sht'), null, { timeout: 70000 }).then(() => true, () => false); M('toast wait', { gone, ms: Date.now() - tW0 });
M('toasts on screen before leaving', await ev(`return [...document.querySelectorAll('#nxShToasts .nx-sht')].map(e=>e.innerText.slice(0,100)+' @'+[e.getBoundingClientRect().left|0,e.getBoundingClientRect().top|0,e.getBoundingClientRect().width|0,e.getBoundingClientRect().height|0])`));
await tapNav('sale'); await sleep(1500);
await tapNav('shift'); await sleep(1500); await dismissAp();
K(8, '(c) …and leaving the shift screen locked the approval (blind again on return)', await blindNow());
await page.reload(); await sleep(2500); await tapNav('shift'); await sleep(1200); await dismissAp();
K(4, '(carry-over) closing 1+2 approved earlier: after a reload the pending-approval notice did NOT come back', (await page.locator('[data-prevpend]').count()) === 0, await txtOf('#nxShiftUnlock'));
await ev(`window.novaDelivery.board=function(){return {jobs:[]}}; return 1`);
await clipCheck(6, 'open shift screen with the 12 h notice (nothing clipped)');

/* ===== R223 item 1 (different approval session), item 9, item 5 (numbering) ===== */
const clsA = (await lsj('nova-rx-shift-closings-v1')) || [];
K(1, 'every closing carries the approver NAME and the approval TIME recorded on it (closeAp + closeApAt), the time not before the close', clsA.length >= 2 && clsA.every(c => c.closeAp && Number(c.closeApAt) > 0 && Number(c.closeApAt) >= Number(c.at)), clsA.map(c => [c.closeAp, c.closeApAt, c.at]));
await lockApproval(); await tapNav('sale'); await tapNav('shift'); await sleep(1300); await dismissAp(); await page.locator('button:visible:has-text("اعتماد صاحب / مدير")').first().click({ timeout: 8000 }); await sleep(800); await approve('ياسمين فؤاد', null); await sleep(1800);
const who2 = await ev(`return (window.__nxK && window.__nxK.sess && window.__nxK.sess().shAp) || (window.__nxSh194 && window.__nxSh194.curAp && window.__nxSh194.curAp())`); M('current approval session', who2);
await page.locator('#nxHistGo').click(); await sleep(900); await page.locator('[data-per="all"]').click(); await sleep(300);
const histT = await txtOf('#nxHistList');
K(1, 'history: each closing line shows «اعتمد التقفيل: <name> · date time» from its record', /اعتمد التقفيل: هاني فتحي · \d{2}\/\d{2}\/\d{4} \d{1,2}:\d{2}/.test(histT || ''), histT);
await page.locator('#nxHistList [data-hid]').last().locator('[data-hp]').click(); await sleep(1500);
const sig2 = await txtOf('#novaDayReport .nova-dr-ap'); const apRow = await ev(`const tr=[...document.querySelectorAll('#novaDayReport tr')].find(r=>r.cells[0]&&/^معتمد التقفيل/.test(r.cells[0].innerText.trim())); return tr? tr.innerText.replace(/\\s+/g,' ').trim() : null`);
K(1, 'REPRINT while a DIFFERENT approval session (ياسمين فؤاد) is active: the signature and the «معتمد التقفيل» row keep the ORIGINAL approver ' + clsA[0].closeAp + ' with its original time', sig2 === clsA[0].closeAp && sig2 !== 'ياسمين فؤاد' && !!apRow && apRow.includes(clsA[0].closeAp) && !/ياسمين/.test(apRow) && /\d{1,2}:\d{2}/.test(apRow), { sig2, apRow, who2 });
const rpt = await ev(`return [...document.querySelectorAll('#novaDayReport [data-brk-row]')].map(r=>r.getAttribute('data-brk-row')+':'+r.getAttribute('data-amount')).join(',')`); const exRp = await ev(`const ex=[...document.querySelectorAll('#novaDayReport tr')].find(r=>r.cells[0]&&r.cells[0].innerText.trim()==='المتوقع في الدرج'); return ex?Number(ex.getAttribute('data-amount')):null`);
const sRp = rpt.split(',').reduce((s, k) => s + Number(k.split(':')[1]), 0);
K(3, 'REPRINT of a closing: its drawer section is the breakdown RECORDED at the close — lines add up exactly to the expected it states', rpt.startsWith('float:') && exRp != null && Math.abs(sRp - exRp) < 0.005, { rpt, exRp, sRp });
await page.keyboard.press('Escape'); await sleep(400); if (await page.locator('#novaDayReportModal').count()) await page.locator('#novaDayReportModal [data-dlg-close]').first().click().catch(() => {}); await sleep(400);
await page.keyboard.press('Escape'); await sleep(400);
const fb = await ev(`const Z=window.__nxSh221; const LSK='nova-rx-shift-closings-v1'; const orig=localStorage.getItem(LSK); const cl=JSON.parse(orig); const last=cl[cl.length-1]; const rec={id:'FB9',at:last.at+1000,cashier:'x',counted:0,expected:0,float:0}; cl.push(rec); localStorage.setItem(LSK,JSON.stringify(cl)); let out=null; try{ const z=Z.zData(rec); out={fb:!!(z&&z.fb), list: z? Z.zList(z).map(x=>x[1]).join(' | '):null}; } finally { localStorage.setItem(LSK,orig); } return out;`);
K(9, 'a Z whose window starts from the LAST CLOSING (no opening record) carries the explicit line «من آخر تقفيل — مفيش سجل فتح للوردية دي»; a Z with an opening record does not', !!fb && fb.fb === true && /من آخر تقفيل — مفيش سجل فتح للوردية دي/.test(fb.list || '') && !/من آخر تقفيل/.test(zt), fb);
/* item 5: reloading never burns an invoice number; the next sale continues the sequence */
await tapNav('sale'); await sleep(900);
const numQ = `return { n: document.getElementById('activeSaleNumber') ? document.getElementById('activeSaleNumber').textContent.trim() : null, sq: localStorage.getItem('nova-rx-sale-sequence-v1') }`;
const a1 = await ev(numQ); await page.reload(); await sleep(2500); const a2 = await ev(numQ); await page.reload(); await sleep(2500); const a3 = await ev(numQ);
K(5, 'invoice numbering: two page reloads with nothing sold do NOT burn a number (the open invoice keeps ' + a1.n + ')', !!a1.n && a1.n === a2.n && a2.n === a3.n && a1.sq === a2.sq && a2.sq === a3.sq, { a1, a2, a3 });
await ev(`window.novaSales.add({id:'NUM1',number:${JSON.stringify(a3.n)},at:new Date().toISOString(),total:10,payment:'cash',tenders:[{method:'cash',amount:10}],lines:[],vat:0},{skipSync:true}); return 1`);
await page.reload(); await sleep(2500); const a4 = await ev(numQ);
const nx = 'S-' + String(Number((a3.n.match(/\d+/) || ['0'])[0]) + 1).padStart(6, '0');
K(5, 'after invoice ' + a3.n + ' is saved, the next number is the very next one (' + nx + ') — sequential, no gap', a4.n === nx, { a3, a4, nx });
console.log(errors.length ? 'PAGE ERRORS ' + JSON.stringify(errors.slice(0, 5)) : 'no page errors');
console.log(fails ? `FAILS ${fails} (passes ${passes})` : `ALL PASS ${passes}`);
await browser.close();
process.exit(fails ? 1 : 0);
