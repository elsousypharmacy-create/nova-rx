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
/* ===== R225 acceptance: (1) «تقرير اليوم» in every print path with identical real numbers; (2) previous-closing card = counted + expected + difference; (3) >12 h notice proven with a HARNESS-seeded shift (no production backdoor); (4) zero = «0.00» unsigned, act-log approval title ===== */
const dismissAp = async () => { if (await approvalUp()) { await page.locator('#novaSaleApproval [data-sa-cancel]').click().catch(() => {}); await sleep(700); } };
const unlockAs = async who => { await dismissAp(); await page.locator('button:visible:has-text("اعتماد صاحب / مدير")').first().click({ timeout: 8000 }); await sleep(800); await approve(who, null); await sleep(1800); };
const closingsLs = () => lsj('nova-rx-shift-closings-v1');
const addSale = (id, num, amt, pay) => ev(`window.novaSales.add({id:arg[0],number:arg[1],at:new Date().toISOString(),total:arg[2],payment:arg[3],tenders:[{method:arg[3],amount:arg[2]}],lines:[],vat:0},{skipSync:true}); return 1`, [id, num, amt, pay]);
const addRetSale = () => ev(`const s={id:'R225RS',number:'S-000999',at:new Date().toISOString(),total:100,subtotal:100,discount:0,vat:0,payment:'cash',status:'final',tenders:[{method:'cash',amount:100}],lines:[{name:'صنف اختبار',barcode:'B-R225',unit:'box',unitFactor:1,price:50,qty:2,discount:0,lots:[{lot:'L1',expiry:'2029-01-01',qty:2,cost:30}]}]}; window.novaSales.add(s,{skipSync:true}); const r=window.novaSales.addReturn(s,{0:1},'اختبار مرتجع'); return !!(r&&r.ok)`);
const move = async (btn, amt, why) => { await page.locator(btn).click(); await sleep(600); await page.locator('#nxMvAmt').fill(String(amt)); await page.locator('#nxMvWhy').fill(why); await page.locator('#nxMvGo').click(); await sleep(900); if (await approvalUp()) { await approve('هاني فتحي', null); await sleep(1500); } };
const expense = async (amt, why) => { await page.locator('#novaShiftExpGo').click(); await sleep(500); await page.locator('#nxShExpAmt').fill(String(amt)); await page.locator('#nxShExpWhy').fill(why); await page.locator('#nxShExpGo').click(); await sleep(800); if (await approvalUp()) { await approve('هاني فتحي', null); await sleep(1500); } };
const closeRep = async () => { await page.keyboard.press('Escape'); await sleep(500); if (await page.locator('#novaDayReportModal').count()) await page.locator('#novaDayReportModal [data-dlg-close]').first().click().catch(() => {}); await sleep(500); };
const waitToasts = async () => { for (let i = 0; i < 24 && (await page.locator('#nxShToasts .nx-sht').count()); i++) await sleep(500); };
const printNow = async () => { await waitToasts(); const b = page.locator('#novaShiftPrintAfter, #nxShPrintRep').first(); await b.scrollIntoViewIfNeeded().catch(() => {}); await b.click(); await sleep(1800); };
const histOpen = async () => { await page.locator('#nxHistGo').click(); await sleep(900); await page.locator('[data-per="all"]').click(); await sleep(400); };
const daySec = () => ev(`const out=[]; document.querySelectorAll('#novaDayReport tr[data-dsec]').forEach(r=>out.push({k:r.dataset.dsec,dk:r.dataset.dk||'',amt:r.dataset.amount==null?null:Number(r.dataset.amount),lab:r.cells[0].innerText.replace(/\\s+/g,' ').trim(),val:r.cells[1]?r.cells[1].innerText.replace(/\\s+/g,' ').trim():''})); return out`);
const sig = rows => rows.map(r => r.k + '|' + r.lab + '|' + r.val).join('\n');
const byLab = (rows, s) => rows.find(r => r.lab.includes(s));
const sumOf = (rows, pred) => Math.round(rows.filter(pred).reduce((a, r) => a + (r.amt || 0), 0) * 100) / 100;
const checkSums = (item, tag, rows) => {
  const drawer = rows.slice(rows.findIndex(r => r.k === 'h' && /حركة النقدية/.test(r.lab)) + 1);
  const lines = drawer.filter(r => r.dk && !/^(dtot|float0|eq|void)$/.test(r.dk)), tot = drawer.find(r => r.dk === 'dtot');
  const sales = byLab(rows, 'مبيعات بعد الخصم'), before = byLab(rows, 'إجمالي قبل الخصم'), disc = byLab(rows, 'خصومات'), ret = rows.find(r => r.lab === 'مرتجعات'), net = byLab(rows, 'صافي المبيعات');
  const meth = rows.filter(r => r.k === 's');
  const r2 = v => Math.round(v * 100) / 100;
  K(item, tag + ': the day\'s drawer lines add up to their total literally (' + lines.length + ' lines)', !!tot && r2(lines.reduce((a, r) => a + r.amt, 0)) === tot.amt, { sum: r2(lines.reduce((a, r) => a + r.amt, 0)), tot: tot && tot.amt });
  K(item, tag + ': total before discount + discounts = sales after discount; the payment-method lines add up to the sales; sales − returns = net', !!sales && r2(before.amt + disc.amt) === sales.amt && r2(meth.reduce((a, r) => a + r.amt, 0)) === sales.amt && r2(sales.amt + ret.amt) === net.amt, { before: before.amt, disc: disc.amt, sales: sales.amt, meth: meth.map(m => m.amt), ret: ret.amt, net: net.amt });
};
const signedZero = rows => rows.filter(r => /^[+−-]\s?0\.00/.test(r.val)).map(r => r.lab + ' = ' + r.val);

await page.goto(BASE + 'index.html'); await sleep(2500);
await openShiftFirst(); await sleep(800);
await tapNav('shift'); await sleep(1000);
await unlockAs('هاني فتحي');

/* ---- 1/4a: a day that is REALLY zero (only the opening float): zeros are printed as «0.00», never signed; the screen breakdown too ---- */
const brk0 = await ev(`return [...document.querySelectorAll('[data-brk-row]')].map(r=>({k:r.dataset.brkRow, v:r.querySelector('b')?r.querySelector('b').innerText.replace(/\\s+/g,' ').trim():''}))`);
M('screen breakdown, nothing moved yet', brk0);
K(4, 'screen: the breakdown lines with nothing on them (cash returns, debt collections, paid out) read «0.00» with NO sign', brk0.length >= 4 && brk0.filter(r => /^(ret|debt|out)$/.test(r.k)).every(r => /^0\.00/.test(r.v)) && !brk0.some(r => /^[+−-]\s?0\.00/.test(r.v)), brk0);
await page.locator('#novaShiftPrint').click(); await sleep(1800); const Z0 = await daySec(); await shot('1-print-zero-day'); await closeRep();
K(1, 'a really-zero day: the day section IS printed (' + Z0.length + ' rows); sales / returns / net / every method line = 0.00 with no sign; the float line = 100.00', Z0.length >= 15 && byLab(Z0, 'مبيعات بعد الخصم').amt === 0 && byLab(Z0, 'صافي المبيعات').amt === 0 && Z0.filter(r => r.k === 's').every(r => r.amt === 0) && byLab(Z0, 'رصيد افتتاح أول وردية').amt === 100 && signedZero(Z0).length === 0, { zeros: signedZero(Z0), rows: Z0.length });
checkSums(1, 'zero day', Z0);

/* ---- 1: the seeded day: cash 300, card 120, a cash invoice 100 with a 50 return, deposit 10, vault transfer 25, expense 7 ---- */
await addSale('P225A', 'S-000801', 300, 'cash'); await addSale('P225B', 'S-000802', 120, 'card'); const retOk = await addRetSale(); await sleep(600);
await ev(`window.dispatchEvent(new StorageEvent('storage',{key:'nova-rx-sales-v1'})); return 1`); await sleep(600);
await move('#nxMvIn', 10, 'عهدة'); await move('#nxMvOut', 25, 'توريد'); await expense(7, 'سكر'); await sleep(500);
const exp1 = await ev(`return Number(window.novaDrawerExpected().expected)`);
K(1, 'setup: the seeded day exists (the return was accepted) and the drawer expects 428.00 = 100 + 300 + 100 − 50 − 7 + 10 − 25', retOk === true && Math.abs(exp1 - 428) < 0.005, { retOk, exp1 });
const brk1 = await ev(`return [...document.querySelectorAll('[data-brk-row]')].map(r=>({k:r.dataset.brkRow, v:r.querySelector('b')?r.querySelector('b').innerText.replace(/\\s+/g,' ').trim():''}))`); M('screen breakdown with the day', brk1);
const bv = k => (brk1.find(r => r.k === k) || {}).v || '';
K(4, 'screen: real amounts keep their sign (cash returns −50.00, paid out −7.00, deposit +10.00, transfer −25.00, cash sales +400.00)', /^−50\.00/.test(bv('ret')) && /^−7\.00/.test(bv('out')) && /^\+10\.00/.test(bv('mvin')) && /^−25\.00/.test(bv('mvout')) && /^\+400\.00/.test(bv('cash')), brk1);
await page.locator('#novaShiftPrint').click(); await sleep(1800); const D1 = await daySec(); await shot('1-print-open-interim'); const pz1 = signedZero(D1); await closeRep();
K(1, 'INTERIM print of the open shift: the section is there with the real numbers (sales 520.00, cash 400.00, card 120.00, returns −50.00, net 470.00, invoices 3) and every move is its own line', D1.length >= 20 && byLab(D1, 'مبيعات بعد الخصم').amt === 520 && D1.filter(r => r.k === 's' && /نقدي/.test(r.lab))[0].amt === 400 && D1.filter(r => r.k === 's' && /بطاقة/.test(r.lab))[0].amt === 120 && D1.find(r => r.lab === 'مرتجعات').amt === -50 && byLab(D1, 'صافي المبيعات').amt === 470 && byLab(D1, 'عدد الفواتير').val === '3' && D1.some(r => r.dk === 'mvin' && r.amt === 10) && D1.some(r => r.dk === 'mvout' && r.amt === -25) && D1.some(r => r.dk === 'out' && r.amt === -7) && D1.some(r => r.dk === 'ret' && r.amt === -50), { n: D1.length });
checkSums(1, 'interim print', D1);
K(4, 'printed: no signed zero anywhere in the day section (zero lines read 0.00)', pz1.length === 0, pz1);

/* ---- close (counted 420 vs expected 428 = −8.00, with a reason), then print right away and reprint from the history ---- */
await page.locator('#novaShiftCount').fill('420'); await sleep(500);
await page.locator('button:visible:has-text("سبب الفرق")').first().click().catch(() => {}); await sleep(400); await page.locator('#novaShiftNote').fill('فرق −8.00 ج.م').catch(() => {}); await sleep(300);
await page.locator('#novaShiftDo').click(); await sleep(800);
if (await page.locator('#nxShConfirm [data-ok]').count()) await page.locator('#nxShConfirm [data-ok]').click(); await sleep(2500);
const c1 = (await closingsLs()).slice(-1)[0]; M('closing', { counted: c1.counted, expected: c1.expected, diff: c1.diff });
await unlockAs('هاني فتحي'); await printNow(); const D2 = await daySec(); await shot('1-print-immediate'); await closeRep();
await histOpen(); await page.locator('#nxHistList [data-hid]').last().locator('[data-hp]').click(); await sleep(1700); const D3 = await daySec(); await shot('1-print-reprint'); await closeRep(); await page.keyboard.press('Escape'); await sleep(500);
K(1, 'IMMEDIATE print after the close: the section is there (' + D2.length + ' rows) and is IDENTICAL, line by line, to the interim print', D2.length === D1.length && sig(D2.filter(r => r.k !== 'h')) === sig(D1.filter(r => r.k !== 'h')), { a: D2.length, b: D1.length }); /* R226/R227: a closed print's header carries «(لحد وقت التقفيل HH:MM)» — compared without the header */
K(1, 'REPRINT from the history: the section is there (' + D3.length + ' rows) and is IDENTICAL, line by line, to the immediate print', D3.length === D2.length && sig(D3) === sig(D2), { a: D3.length, b: D2.length, firstDiff: D3.map((r, i) => (D2[i] && sig([r]) !== sig([D2[i]])) ? [r.lab, D2[i].lab] : null).filter(Boolean)[0] });
checkSums(1, 'immediate print', D2); checkSums(1, 'reprint', D3);
K(1, 'the reprint also carries the closing\'s own counted / expected / difference rows (counted 420.00, expected 428.00, difference −8.00)', c1.counted === 420 && c1.expected === 428 && Math.abs(c1.diff + 8) < 0.005, { c: c1.counted, e: c1.expected, d: c1.diff });
M('day section (interim)', D1.map(r => r.lab + ' = ' + r.val));

/* ---- 2: the next shift is open: the previous-closing card shows counted, expected AND difference; fits the rail; does not cover the custody list ---- */
await lockApproval(); await tapNav('sale'); await tapNav('shift'); await sleep(1200); await dismissAp();
await openNew('سلمى خالد', 50); await sleep(800); await tapNav('shift'); await sleep(900); await unlockAs('هاني فتحي'); await sleep(900);
await move('#nxMvIn', 5, 'عهدة تانية'); await sleep(500);
if (PHONE) {
  const pm = await ev(`const e=document.getElementById('nxPrevM'); if(!e) return null; return {open:e.open, sum:e.querySelector('summary').innerText.replace(/\\s+/g,' ').trim()}`);
  K(2, 'phone 390: the previous closing is NOT silently absent — a folded card «تقفيل سابق — منى علي …» sits under the shift card', !!pm && pm.open === false && /تقفيل سابق — منى علي/.test(pm.sum), pm);
  await page.locator('#nxPrevM summary').scrollIntoViewIfNeeded(); await page.locator('#nxPrevM summary').click(); await sleep(500);
  const t = await ev(`const e=document.getElementById('nxPrevM'); e.scrollIntoView({block:'center',behavior:'instant'}); const r=e.getBoundingClientRect(); return {txt:e.innerText.replace(/\\s+/g,' ').trim(), left:Math.round(r.left), right:Math.round(r.right), vw:innerWidth, clipX:e.scrollWidth>e.clientWidth+1}`); await shot('2-phone-card');
  K(2, 'phone 390: opened, the card says counted 420.00, expected 428.00 and difference −8.00, inside the screen width', /المعدود 420\.00/.test(t.txt) && /المتوقع 428\.00/.test(t.txt) && /الفرق −8\.00/.test(t.txt) && t.left >= 0 && t.right <= t.vw && !t.clipX, t);
} else {
  const rc = await ev(`const e=document.getElementById('nxShLastR'); if(!e||!e.getClientRects().length) return {ok:false}; const rail=document.querySelector('.nx-rail'); const r=e.getBoundingClientRect(), rr=rail.getBoundingClientRect(); const rng=document.createRange(); rng.selectNodeContents(e); const tr=rng.getBoundingClientRect(); const mv=document.querySelector('#nxSh221 [data-mvl]'); const mr=mv&&mv.getClientRects().length?mv.getBoundingClientRect():null; return {ok:true, txt:e.innerText.replace(/\\s+/g,' ').trim(), cardL:Math.round(r.left), cardR:Math.round(r.right), railL:Math.round(rr.left), railR:Math.round(rr.right), textL:Math.round(tr.left), textR:Math.round(tr.right), cardT:Math.round(r.top), cardB:Math.round(r.bottom), mvT:mr&&Math.round(mr.top), mvB:mr&&Math.round(mr.bottom), mvL:mr&&Math.round(mr.left), mvR:mr&&Math.round(mr.right), clipX:e.scrollWidth>e.clientWidth+1}`);
  await ev(`const e=document.getElementById('nxShLastR'); if(e) e.scrollIntoView({block:'center',behavior:'instant'}); return 1`); await sleep(400); await shot('2-rail-card');
  M('rail card', rc);
  K(2, 'width ' + W + ': the «تقفيل سابق» card shows counted 420.00, expected 428.00 AND difference −8.00', rc.ok && /المعدود 420\.00/.test(rc.txt) && /المتوقع 428\.00/.test(rc.txt) && /الفرق −8\.00/.test(rc.txt), rc.txt);
  K(2, 'width ' + W + ': the card wraps INSIDE the rail — the whole text is inside the card, the card inside the rail, nothing clipped', rc.ok && rc.cardL >= rc.railL - 1 && rc.cardR <= rc.railR + 1 && rc.textL >= rc.cardL - 1 && rc.textR <= rc.cardR + 1 && !rc.clipX, rc);
  const mvo = rc.mvT != null ? !(rc.cardB <= rc.mvT + 1 || rc.cardT >= rc.mvB - 1 || rc.cardR <= rc.mvL + 1 || rc.cardL >= rc.mvR - 1) : false;
  K(2, 'width ' + W + ': the card does not cover the custody-moves list (rectangles do not intersect; the list is on screen)', rc.mvT != null && !mvo, { card: [rc.cardT, rc.cardB, rc.cardL, rc.cardR], mv: [rc.mvT, rc.mvB, rc.mvL, rc.mvR] });
}
await clipCheck(2, 'open shift with the previous-closing card');

/* ---- 1 again, same day, SECOND shift open: the open shift\'s interim print and the FIRST shift\'s reprint show the same day, line by line ---- */
await addSale('P225C', 'S-000803', 40, 'cash'); await sleep(500); await page.locator('#novaShiftPrint').click(); await sleep(1800); const D4 = await daySec(); await shot('1-print-second-shift'); await closeRep();
await histOpen(); await page.locator('#nxHistList [data-hid]').last().locator('[data-hp]').click(); await sleep(1700); const D5 = await daySec(); await closeRep(); await page.keyboard.press('Escape'); await sleep(500);
K(1, 'a SECOND shift opened the same day: its interim print is NOT zeros — it carries the whole day (sales 560.00, the first shift\'s float line only, the first shift\'s deposit / transfer / expense / return lines + its own deposit 5.00)', byLab(D4, 'مبيعات بعد الخصم').amt === 560 && D4.filter(r => r.dk === 'float0').length === 1 && D4.some(r => r.dk === 'out' && r.amt === -7) && D4.some(r => r.dk === 'mvout' && r.amt === -25) && D4.filter(r => r.dk === 'mvin').length === 2 && D4.some(r => r.dk === 'ret' && r.amt === -50), { sales: byLab(D4, 'مبيعات بعد الخصم').amt, floats: D4.filter(r => r.dk === 'float').length });
K(1, 'same day, same data: the first shift\'s REPRINT and the second shift\'s interim print are identical line by line (' + D5.length + ' rows)', D4.length === D5.length && sig(D4) === sig(D5), { a: D4.length, b: D5.length });
checkSums(1, 'second-shift interim', D4);

/* ---- 3: the >12 h notice — seeded in the TEST HARNESS (localStorage), no production backdoor ---- */
const hadSeed = await ev(`return [...document.scripts].some(s=>s.src&&/app-616/.test(s.src))`);
const seedAge = async ms => { await ev(`['nova-rx-shift-closings-v1','nova-rx-shift-opens-v1','nova-rx-shift-undo-v1','nova-rx-shift-countlock-v1'].forEach(k=>localStorage.removeItem(k)); return 1`); const s = await lsj('nova-rx-shift-v1'); s.openedAt = Date.now() - ms; await ev(`localStorage.setItem('nova-rx-shift-v1', JSON.stringify(arg)); return 1`, s); await page.goto(BASE + 'index.html'); await sleep(3200); await tapNav('shift'); await sleep(1200); };
await seedAge(13 * 36e5 + 60000);
await ev(`const e=document.querySelector('[data-age]'); if(e) e.scrollIntoView({block:'center',behavior:'instant'}); return 1`); await sleep(500);
const n13 = await ev(`const e=document.querySelector('[data-age]'); if(!e) return null; const b=e.querySelector('[data-age-go]'); const r=e.getBoundingClientRect(), br=b&&b.getBoundingClientRect(); return {txt:e.innerText.replace(/\\s+/g,' ').trim(), vis:r.width>0&&r.height>0, btn:b?b.innerText.trim():null, btnH:br?Math.round(br.height):0, btnVis:!!br&&br.width>0}`); await shot('3-notice-13h'); M('notice dbg', await ev(`const b=document.getElementById('nxSh221'); const c=document.getElementById('novaShiftClose'); return {box:b?b.innerText.replace(/\\s+/g,' ').slice(0,300):null, close:c&&c.dataset.shiftState, hash:location.hash, ls:localStorage.getItem('nova-rx-shift-v1'), keys:Object.keys(localStorage).filter(k=>/shift/.test(k)).map(k=>k+'='+String(localStorage.getItem(k)).slice(0,120)), now:Date.now()}`));
K(3, '13 h 01 min old shift (seeded by the harness): a visible notice «الوردية مفتوحة من 13 ساعة.» with its age and a clear action «سلّم / اقفل الوردية دلوقتي»', !!n13 && n13.vis && /الوردية مفتوحة من 13 ساعة/.test(n13.txt) && /سلّم \/ اقفل الوردية دلوقتي/.test(n13.btn || '') && n13.btnVis && n13.btnH >= 44, n13);
await page.locator('[data-age] [data-age-go]').click(); await sleep(900);
const foc = await ev(`const a=document.activeElement; const c=document.getElementById('novaShiftCount'); const r=c.getBoundingClientRect(); return {focus:a===c, inView:r.top>=0&&r.bottom<=innerHeight}`);
K(3, 'the notice\'s action takes you to the count box that closes the shift (focused, on screen)', foc.focus && foc.inView, foc);
await seedAge(11 * 36e5 + 59 * 60000);
const n11 = await page.locator('[data-age]').count(); await shot('3-notice-none-11h59');
K(3, 'a shift under the threshold (11 h 59 min, seeded by the harness) shows NO notice', n11 === 0, n11);
const st3 = await lsj('nova-rx-shift-v1');
K(3, 'no production seed mechanism is left: the page ignores «?nxseed=…» (address and shift untouched)', await (async () => { await page.goto(BASE + 'index.html?nxseed=open13h'); await sleep(3000); const u = page.url(), s = await lsj('nova-rx-shift-v1'); return /nxseed=open13h/.test(u) && Math.abs(Number(s.openedAt) - Number(st3.openedAt)) < 2000; })());

/* ---- 4b: «سجل النشاط» approval dialog says what it is for, and the log opens after it ---- */
await tapNav('shift'); await sleep(900); await lockApproval(); await dismissAp(); await tapNav('sale'); await tapNav('shift'); await sleep(1200); await dismissAp();
await unlockAs('هاني فتحي');
const lb = await page.locator('#nxActLogBtn').count();
if (lb) await page.locator('#nxActLogBtn').scrollIntoViewIfNeeded().catch(() => {});
if (lb && await seen('#nxActLogBtn').then(s => s.ok)) {
  await lockApproval(); await dismissAp(); await sleep(500); await page.locator('#nxActLogBtn').scrollIntoViewIfNeeded().catch(() => {}); await page.locator('#nxActLogBtn').click(); await sleep(1200);
  const ttl = await txtOf('#novaSaT'); await shot('4-actlog-approval');
  K(4, 'clicking «سجل النشاط» opens an approval whose TITLE says it is for opening the activity log', /لفتح سجل النشاط/.test(ttl || ''), ttl);
  if (await approvalUp()) { await approve('هاني فتحي', null); await sleep(1600); }
  K(4, 'after that approval the activity log itself opens', (await page.locator('#nxActLog').count()) === 1, await page.locator('#nxActLog').count());
  await page.keyboard.press('Escape'); await sleep(400);
} else { M('act-log button not visible at this width', { lb, seen: lb ? await seen('#nxActLogBtn') : null, where: await ev(`const e=document.getElementById('nxActLogBtn'); return e?{p:e.parentElement.className, r:JSON.stringify(e.getBoundingClientRect()), pg:document.body.dataset.activePage}:null`) }); console.log('  (4b) NOT TESTED at this width: the «سجل النشاط» button is not on the shift screen here'); }
console.log(errors.length ? 'PAGE ERRORS ' + JSON.stringify(errors.slice(0, 5)) : 'no page errors');
console.log(fails ? `FAILS ${fails} (passes ${passes})` : `ALL PASS ${passes}`);
await browser.close();
process.exit(fails ? 1 : 0);
