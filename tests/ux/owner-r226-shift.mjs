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
const unlockAs = async who => { await dismissAp(); if (!(await page.locator('button:visible:has-text("اعتماد صاحب / مدير")').count())) return; await page.locator('button:visible:has-text("اعتماد صاحب / مدير")').first().click({ timeout: 8000 }); await sleep(800); await approve(who, null); await sleep(1800); };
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
  const lines = drawer.filter(r => r.dk && r.dk !== 'dtot'), tot = drawer.find(r => r.dk === 'dtot');
  const sales = byLab(rows, 'مبيعات بعد الخصم'), before = byLab(rows, 'إجمالي قبل الخصم'), disc = byLab(rows, 'خصومات'), ret = rows.find(r => r.lab === 'مرتجعات'), net = byLab(rows, 'صافي المبيعات');
  const meth = rows.filter(r => r.k === 's');
  const r2 = v => Math.round(v * 100) / 100;
  K(item, tag + ': the day\'s drawer lines add up to their total literally (' + lines.length + ' lines)', !!tot && r2(lines.reduce((a, r) => a + r.amt, 0)) === tot.amt, { sum: r2(lines.reduce((a, r) => a + r.amt, 0)), tot: tot && tot.amt });
  K(item, tag + ': total before discount + discounts = sales after discount; the payment-method lines add up to the sales; sales − returns = net', !!sales && r2(before.amt + disc.amt) === sales.amt && r2(meth.reduce((a, r) => a + r.amt, 0)) === sales.amt && r2(sales.amt + ret.amt) === net.amt, { before: before.amt, disc: disc.amt, sales: sales.amt, meth: meth.map(m => m.amt), ret: ret.amt, net: net.amt });
};
const signedZero = rows => rows.filter(r => /^[+−-]\s?0\.00/.test(r.val)).map(r => r.lab + ' = ' + r.val);

/* ===== R226 acceptance: 9 items on the shift screen — day net cash (movement only), as-of reprint, unsigned zero, interim title, nowrap card + sign order, clarifying lines, one approval row / no empty rows, one-click print after an approved close, 12 h notice (harness-seeded, two cases) ===== */
const addSaleD = (id, num, amt, pay, disc) => ev(`window.novaSales.add({id:arg[0],number:arg[1],at:new Date().toISOString(),total:arg[2],subtotal:arg[2]+arg[4],discount:arg[4],payment:arg[3],tenders:[{method:arg[3],amount:arg[2]}],lines:[],vat:0},{skipSync:true}); return 1`, [id, num, amt, pay, disc]);
const seedVoids = () => ev(`const a=JSON.parse(localStorage.getItem('nova-rx-voids-v1')||'[]'); a.push({at:Date.now(),total:15,name:'x'},{at:Date.now(),total:15,name:'y'}); localStorage.setItem('nova-rx-voids-v1',JSON.stringify(a)); return a.length`);
const repInfo = () => ev(`const r=document.getElementById('novaDayReport'); if(!r) return null; const h=r.querySelector('h1'); const rows=[...r.querySelectorAll('tr')].map(t=>({l:t.cells[0]?t.cells[0].innerText.replace(/\\s+/g,' ').trim():'', v:t.cells[1]?t.cells[1].innerText.replace(/\\s+/g,' ').trim():'', n:t.cells.length})); const ap=[...r.querySelectorAll('.nova-dr-ap')].map(e=>e.innerText.replace(/\\s+/g,' ').trim()); return {h1:h?h.innerText.trim():'', rows, ap, txt:r.innerText.replace(/\\s+/g,' ')}`);
const zeroScan = () => ev(`const t=document.body.innerText; const m=[]; const re=/(^|[^\\d.\\w])[−+\\-]\\s?0\\.00(?!\\d)/g; let x; while((x=re.exec(t))) m.push(t.slice(Math.max(0,x.index-28),x.index+x[0].length+6).replace(/\\s+/g,' ')); return m`);
const signScan = () => ev(`const out=[]; const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())){const v=n.nodeValue; if(!v||!/[−+]\\d/.test(v)) continue; const p=n.parentElement; if(!p||!p.getClientRects().length) continue; const cs=getComputedStyle(p); if(cs.visibility==='hidden'||cs.display==='none') continue; const re=/[−+](?=\\d)/g; let m; while((m=re.exec(v))){const a=document.createRange(); a.setStart(n,m.index); a.setEnd(n,m.index+1); const b=document.createRange(); b.setStart(n,m.index+1); b.setEnd(n,m.index+2); const ra=a.getBoundingClientRect(), rb=b.getBoundingClientRect(); if(!ra.width||!rb.width) continue; if(ra.left>rb.left) out.push(v.slice(Math.max(0,m.index-18),m.index+10).replace(/\\s+/g,' '))}} return out`);
const r2 = v => Math.round(v * 100) / 100;
const noHdr = rows => rows.filter(r => r.k !== 'h');
const emptyRows = info => info.rows.filter(r => r.n === 2 && (r.v === '' || r.v === '—')).map(r => r.l + ' = «' + r.v + '»');
const dayChecks = (item, tag, rows, exp) => {
  const drawer = rows.slice(rows.findIndex(r => r.k === 'h' && /حركة النقدية/.test(r.lab)) + 1);
  const lines = drawer.filter(r => r.dk && !/^(dtot|float0)$/.test(r.dk) && r.k === 'r'), tot = drawer.find(r => r.dk === 'dtot'), f0 = drawer.find(r => r.dk === 'float0');
  K(item, tag + ': «صافي نقدية اليوم» = ' + exp.net.toFixed(2) + ' and it is the literal sum of its ' + lines.length + ' movement lines (no opening float inside)', !!tot && tot.amt === exp.net && r2(lines.reduce((a, r) => a + r.amt, 0)) === tot.amt && !lines.some(r => /float/.test(r.dk)), { tot: tot && tot.amt, lines: lines.map(r => r.lab + '=' + r.amt) });
  K(item, tag + ': the opening float of the FIRST shift is its own separate line «رصيد افتتاح أول وردية» = 100.00, not in the sum, and it is the only float line', !!f0 && f0.amt === 100 && /رصيد افتتاح أول وردية/.test(f0.lab) && rows.filter(r => /رصيد أول الوردية/.test(r.lab)).length === 0, f0);
  K(item, tag + ': the old «صافي النقدية في الدرج» label is gone', !rows.some(r => /صافي النقدية في الدرج/.test(r.lab)), null);
};
const eqChecks = (item, tag, rows) => {
  const eq = rows.find(r => r.dk === 'eq'), vd = rows.find(r => r.dk === 'void');
  K(6, tag + ': the equation line «المعادلة: 154.00 − 5.10 = 148.90» is there and adds up by hand', !!eq && /154\.00 − 5\.10 = 148\.90/.test(eq.lab), eq && eq.lab);
  K(6, tag + ': the removed-before-sale line (2 items, 30.00) says it is OUTSIDE the 154.00 gross and in no sum', !!vd && /\(2\)/.test(vd.lab) && /30\.00/.test(vd.val) && /بر(ا|ّ)ه إجمالي 154\.00/.test(vd.lab) && /مش داخلة/.test(vd.lab), vd && vd.lab);
};

await page.goto(BASE + 'index.html'); await sleep(2500);
await openShiftFirst(); await sleep(800);
await tapNav('shift'); await sleep(1000);
await unlockAs('هاني فتحي');

/* ---- the seeded day: gross 154.00, discount 5.10, net 148.90 (cash 50 + 67.90, card 20 + 11), 4 invoices, 2 voids of 15 = 30, deposits 10 + 10, expense 10, vault transfer 105 ---- */
await addSaleD('Q226A', 'S-000901', 50, 'cash', 0); await addSaleD('Q226B', 'S-000902', 67.9, 'cash', 5.1); await addSaleD('Q226C', 'S-000903', 20, 'card', 0); await addSaleD('Q226D', 'S-000904', 11, 'card', 0); await seedVoids(); await sleep(600);
await ev(`window.dispatchEvent(new StorageEvent('storage',{key:'nova-rx-sales-v1'})); return 1`); await sleep(600);
await move('#nxMvIn', 10, 'عهدة 1'); await move('#nxMvIn', 10, 'عهدة 2'); await move('#nxMvOut', 105, 'توريد'); await expense(10, 'سكر'); await sleep(500);
const exp1 = await ev(`return Number(window.novaDrawerExpected().expected)`);
K(1, 'setup: the drawer expects 122.90 = 100 + 117.90 + 20 − 10 − 105', Math.abs(exp1 - 122.9) < 0.005, exp1);

/* ---- 8 (same session): no approval dialog while the manager approval is active ---- */
const ap8 = [];
M('sign order on the open shift screen', await signScan());
await page.locator('#novaShiftPrint').click(); await sleep(1800); ap8.push(await approvalUp()); const I1 = await repInfo(); const D1 = await daySec(); const zs1 = await zeroScan(); await shot('1-interim-print'); await closeRep();
await histOpen(); ap8.push(await approvalUp()); M('sign order in the history dialog', await signScan()); await shot('8-history-in-session'); await page.keyboard.press('Escape'); await sleep(500); await closeRep();
K(8, 'inside one approved session: interim print and the history open with NO second approval gate (dialogs seen: ' + ap8.filter(Boolean).length + ')', ap8.every(x => !x) && I1 && I1.rows.length > 10, ap8);

/* ---- 4: an open shift is «تقرير وردية مؤقت», never «تقرير تقفيل الوردية» ---- */
K(4, 'open shift print: title «تقرير وردية مؤقت», the box «تقرير مؤقت — الوردية لسه مفتوحة» is there, and «تقرير تقفيل الوردية» appears nowhere in it', !!I1 && I1.h1 === 'تقرير وردية مؤقت' && /تقرير مؤقت — الوردية لسه مفتوحة/.test(I1.txt) && !/تقرير تقفيل الوردية/.test(I1.txt), I1 && I1.h1);

/* ---- 1 / 6: day section of the interim print ---- */
const F = k => byLab(D1, k);
K(1, 'interim: gross 154.00, discounts −5.10, sales after discount 148.90, cash 117.90, card 31.00, 4 invoices', F('إجمالي قبل الخصم').amt === 154 && F('خصومات').amt === -5.1 && F('مبيعات بعد الخصم').amt === 148.9 && D1.filter(r => r.k === 's' && /نقدي/.test(r.lab))[0].amt === 117.9 && D1.filter(r => r.k === 's' && /بطاقة/.test(r.lab))[0].amt === 31 && /4/.test(F('عدد الفواتير').val), D1.map(r => r.lab + '=' + r.val));
dayChecks(1, 'interim print', D1, { net: 22.9 });
K(1, 'interim: every component is its own line — cash sales +117.90, deposits +10.00 ×2, paid out −10.00, vault/transfer −105.00 — so 117.90 + 20.00 − 10.00 − 105.00 = 22.90 by hand', D1.filter(r => r.dk === 'cash')[0].amt === 117.9 && D1.filter(r => r.dk === 'mvin').length === 2 && D1.filter(r => r.dk === 'mvin').every(r => r.amt === 10 && r.val.startsWith('+10.00')) && D1.filter(r => r.dk === 'out')[0].amt === -10 && D1.filter(r => r.dk === 'mvout')[0].amt === -105, D1.filter(r => r.dk).map(r => r.dk + ':' + r.amt));
eqChecks(6, 'interim', D1);
const zScreen = await zeroScan();
K(3, 'interim print: no «−0.00» / «+0.00» in its text (hits ' + zs1.length + ')', zs1.length === 0, zs1);
M('screen zero scan (shift screen, open)', zScreen);
K(3, 'shift screen (open): no «−0.00» / «+0.00» anywhere on the screen (hits ' + zScreen.length + ')', zScreen.length === 0, zScreen);

/* ---- close under the manager approval: counted 105.90 vs expected 122.90 = −17.00 with a reason; then ONE click prints ---- */
await page.locator('#novaShiftCount').fill('105.90'); await sleep(500);
await page.locator('button:visible:has-text("سبب الفرق")').first().click().catch(() => {}); await sleep(400); await page.locator('#novaShiftNote').fill('فرق −17.00 ج.م').catch(() => {}); await sleep(300);
await page.locator('#novaShiftDo').click(); await sleep(800);
if (await page.locator('#nxShConfirm [data-ok]').count()) await page.locator('#nxShConfirm [data-ok]').click(); await sleep(2500);
const c1 = (await closingsLs()).slice(-1)[0]; M('closing 1', { at: c1.at, counted: c1.counted, expected: c1.expected, diff: c1.diff, ap: c1.closeAp });
const apBefore = await approvalUp(); const pbtn = await ev(`const b=document.querySelector('#novaShiftPrintAfter, #nxShPrintRep'); return b?{dis:b.disabled||b.getAttribute('aria-disabled')==='true', cls:b.className}:null`);
await printNow(); const apAfter = await approvalUp(); const modalN = await page.locator('#novaDayReportModal').count(); const I2 = await repInfo(); const D2 = await daySec(); const zs2 = await zeroScan(); await shot('8-immediate-print');
K(8, 'after a close made UNDER approval, ONE click on the print button opens the report — the button is enabled, no approval dialog before or after, the report modal is open', !!pbtn && !pbtn.dis && !apBefore && !apAfter && modalN === 1 && !!I2 && I2.rows.length > 10, { pbtn, apBefore, apAfter, modalN });
K(4, 'the closed shift\'s print is titled «تقرير تقفيل الوردية» (not the interim title)', !!I2 && /تقرير تقفيل الوردية/.test(I2.h1) && !/مؤقت/.test(I2.h1), I2 && I2.h1);
K(1, 'immediate print after the close: the day section is the SAME numbers as the interim print (sales 148.90, net 122.90 − 100 = 22.90), line by line', sig(noHdr(D2)) === sig(noHdr(D1)), { a: D2.length, b: D1.length });
dayChecks(1, 'immediate print', D2, { net: 22.9 }); eqChecks(6, 'immediate print', D2);
/* ---- 7: one approval line, nothing empty ---- */
const nAp = I2.rows.filter(r => /^(اعتمد التقرير|معتمد التقفيل)$/.test(r.l));
K(7, 'closed print: ONE approval row «معتمد التقفيل» with name + time (no «اعتمد التقرير» twin): ' + JSON.stringify(nAp.map(r => r.l + ' = ' + r.v)), nAp.length === 1 && nAp[0].l === 'معتمد التقفيل' && /هاني فتحي/.test(nAp[0].v) && /\d{1,2}:\d{2}/.test(nAp[0].v), nAp);
K(7, 'closed print: no «ملاحظة: —» and no empty/«—» value row at all (' + emptyRows(I2).length + ' found)', !I2.rows.some(r => r.l === 'ملاحظة' && /^(—|)$/.test(r.v)) && emptyRows(I2).length === 0, emptyRows(I2));
K(7, 'closed print: the approver signature block is printed once', I2.ap.length === 1 && /هاني فتحي/.test(I2.ap[0]), I2.ap);
K(3, 'closed print: no «−0.00» / «+0.00» (hits ' + zs2.length + ') — including the custody summary «حركات العهدة»', zs2.length === 0, zs2);
const cm = I2.rows.find(r => /حركات العهدة/.test(r.l)); M('custody row in the closed print', cm);
await closeRep();
/* the same closing on the screen */
const zScr2 = await zeroScan(); K(3, 'shift screen after the close: no «−0.00» / «+0.00» (hits ' + zScr2.length + ')', zScr2.length === 0, zScr2);

/* ---- next shift (second cashier): card under the approval ---- */
await lockApproval(); await tapNav('sale'); await tapNav('shift'); await sleep(1200); await dismissAp();
const gate = await ev(`return !!document.querySelector('#novaSaleApproval')`);
await openNew('سلمى خالد', 50); await sleep(800); await tapNav('shift'); await sleep(900); await unlockAs('هاني فتحي'); await sleep(900);
await move('#nxMvIn', 5, 'عهدة تانية'); await addSaleD('Q226E', 'S-000905', 40, 'cash', 0); await sleep(700);

/* ---- 5: the previous-closing card — each pair on one line, sign before the number ---- */
const CARD = `const sel=arg; const e=document.querySelector(sel); if(!e) return null; const out={pairs:[]}; const box=e.getBoundingClientRect(); const lhOf=n=>{const cs=getComputedStyle(n); return parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.4}; e.querySelectorAll('.nx226-p, .r b, .r span').forEach(p=>{const r=p.getBoundingClientRect(); if(!r.width) return; out.pairs.push({t:p.innerText.replace(/\\s+/g,' ').trim(), h:Math.round(r.height), lh:Math.round(lhOf(p)), one:r.height<=lhOf(p)*1.6, inside:r.left>=box.left-1&&r.right<=box.right+1})}); const bd=[...e.querySelectorAll('bdi')].map(b=>{const tn=b.firstChild; if(!tn||tn.nodeType!==3||tn.nodeValue.length<2) return null; const a=document.createRange(); a.setStart(tn,0); a.setEnd(tn,1); const c=document.createRange(); c.setStart(tn,1); c.setEnd(tn,2); const ra=a.getBoundingClientRect(), rc=c.getBoundingClientRect(); const all=[]; for(let i=0;i<Math.min(tn.nodeValue.length,8);i++){const q=document.createRange(); q.setStart(tn,i); q.setEnd(tn,i+1); all.push(tn.nodeValue[i]+':'+Math.round(q.getBoundingClientRect().left))}; return {t:tn.nodeValue, first:tn.nodeValue[0], left1:Math.round(ra.left), left2:Math.round(rc.left), all:all.join(' '), dir:getComputedStyle(b).direction, ub:getComputedStyle(b).unicodeBidi}}).filter(Boolean); out.bdi=bd; out.txt=e.innerText.replace(/\\s+/g,' ').trim(); out.clipX=e.scrollWidth>e.clientWidth+1; return out`;
let card;
if (PHONE) { await page.locator('#nxPrevM summary').scrollIntoViewIfNeeded(); await page.locator('#nxPrevM summary').click(); await sleep(500); await ev(`document.getElementById('nxPrevM').scrollIntoView({block:'center',behavior:'instant'}); return 1`); await sleep(300); card = await ev(CARD, '#nxPrevM'); await shot('5-phone-card'); }
else { await ev(`const e=document.getElementById('nxShLastR'); if(e) e.scrollIntoView({block:'center',behavior:'instant'}); return 1`); await sleep(400); card = await ev(CARD, '#nxShLastR'); await shot('5-rail-card'); }
M('card', card);
K(5, 'width ' + W + ': the card shows counted 105.90, expected 122.90 and difference −17.00', !!card && /المعدود 105\.90/.test(card.txt) && /المتوقع 122\.90/.test(card.txt) && /الفرق −17\.00/.test(card.txt), card && card.txt);
K(5, 'width ' + W + ': counted / expected / difference each sit on ONE line (no wrap of «الفرق» from «17.00»), inside the card, nothing clipped (' + (card ? card.pairs.length : 0) + ' parts measured)', !!card && card.pairs.length >= 3 && card.pairs.every(p => p.one && p.inside) && !card.clipX, card && card.pairs.filter(p => !p.one || !p.inside));
K(5, 'width ' + W + ': the difference reads «−17.00» — the minus is LEFT of the digits (not «17.00-»)', !!card && card.bdi.some(b => b.first === '−' && b.left1 < b.left2 && /17\.00/.test(b.t)) && !/17\.00\s?-/.test(card.txt) && !/17\.00−/.test(card.txt), card && card.bdi);
await clipCheck(5, 'open shift with the previous-closing card');

/* ---- 2: as-of reprint: shift 1's closing, printed AFTER shift 2 added a sale (40) and a deposit (5) and a float (50) ---- */
await page.locator('#novaShiftPrint').click(); await sleep(1800); const I4 = await repInfo(); const D4 = await daySec(); const zs4 = await zeroScan(); await shot('1-second-shift-interim'); await closeRep();
K(4, 'second shift (open) interim print: «تقرير وردية مؤقت», header WITHOUT «لحد وقت التقفيل»', !!I4 && I4.h1 === 'تقرير وردية مؤقت' && !D4.some(r => /لحد وقت التقفيل/.test(r.lab)), I4 && I4.h1);
K(1, 'second shift interim: the day now includes its own sale 40.00 and deposit 5.00 — net cash of the day = 117.90 + 40.00 + 25.00 − 10.00 − 105.00 = 67.90 (its 50.00 float is NOT added; only the first shift\'s 100.00 float is shown, apart)', byLab(D4, 'مبيعات بعد الخصم').amt === 188.9 && byLab(D4, 'صافي نقدية اليوم').amt === 67.9 && D4.filter(r => r.dk === 'float0').length === 1 && D4.filter(r => r.dk === 'mvin').length === 3, D4.filter(r => r.dk).map(r => r.dk + ':' + r.amt));
dayChecks(1, 'second shift interim', D4, { net: 67.9 });
K(3, 'second shift interim print: no signed zero (hits ' + zs4.length + ')', zs4.length === 0, zs4);
await unlockAs('هاني فتحي'); await histOpen();
const so2 = (await signScan()).filter(x => !/^\+\d+$/.test(x) && !/فرق −17\.00 ج\.م/.test(x)); K(5, 'history dialog with closings: every signed number our code prints (difference line, period net) has its sign LEFT of the digits (quick-count chips «+50» and the typed reason text excluded) — violations ' + so2.length, so2.length === 0, so2);
const reprint = async () => { await page.locator('#nxHistList [data-hid]').last().locator('[data-hp]').click(); await sleep(1700); const i = await repInfo(), dd = await daySec(), z = await zeroScan(); await closeRep(); return { i, dd, z }; };
const R1 = await reprint(); await shot('2-reprint-asof'); const R2 = await reprint();
await page.keyboard.press('Escape'); await sleep(500);
const hh = (() => { const x = new Date(c1.at); return String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0'); })();
const hdr = R1.dd.find(r => r.k === 'h');
K(2, 'reprint of closing 1: the day section is titled «… لحد وقت التقفيل ' + hh + '» (its own closing time)', !!hdr && new RegExp('لحد وقت التقفيل ' + hh).test(hdr.lab), hdr && hdr.lab);
K(2, 'reprint of closing 1 carries NOTHING after its closing: sales 148.90 (4 invoices, not the 40.00 sale), 2 deposits of 10.00 (not the 5.00), one float line (100.00, not 50.00), net 22.90', byLab(R1.dd, 'مبيعات بعد الخصم').amt === 148.9 && /4/.test(byLab(R1.dd, 'عدد الفواتير').val) && R1.dd.filter(r => r.dk === 'mvin').length === 2 && !R1.dd.some(r => /5\.00/.test(r.val) && r.dk === 'mvin') && R1.dd.filter(r => /float/.test(r.dk)).length === 1 && byLab(R1.dd, 'صافي نقدية اليوم').amt === 22.9, R1.dd.filter(r => r.dk || r.k === 'b').map(r => r.lab + '=' + r.val));
const stampRow = r => /^أعيدت طباعته$/.test(r.l); /* the reprint-audit stamp (when THIS copy was reprinted) is the one line that is meant to differ per copy — flagged as an open question */
K(2, 'reprinting twice gives IDENTICAL output (title, day section and every row except the reprint-audit stamp «أعيدت طباعته HH:MM», which is the time of that copy)', sig(R1.dd) === sig(R2.dd) && JSON.stringify(R1.i.rows.filter(r => !stampRow(r))) === JSON.stringify(R2.i.rows.filter(r => !stampRow(r))) && R1.i.h1 === R2.i.h1, { a: R1.dd.length, b: R2.dd.length, diff: R1.i.rows.map((r, i) => JSON.stringify(r) !== JSON.stringify(R2.i.rows[i]) ? [r, R2.i.rows[i]] : null).filter(Boolean).slice(0, 4), h: [R1.i.h1, R2.i.h1] });
K(2, 'the reprint equals the immediate print of the same closing line by line (only the «as of» header differs)', sig(noHdr(R1.dd)) === sig(noHdr(D2)), null);
K(4, 'the reprint of a closed shift is titled «تقرير تقفيل الوردية»', /تقرير تقفيل الوردية/.test(R1.i.h1), R1.i.h1);
const nAp2 = R1.i.rows.filter(r => /^(اعتمد التقرير|معتمد التقفيل)$/.test(r.l));
K(7, 'reprint: ONE approval row (name + time) and no empty rows', nAp2.length === 1 && nAp2[0].l === 'معتمد التقفيل' && /هاني فتحي/.test(nAp2[0].v) && emptyRows(R1.i).length === 0 && !R1.i.rows.some(r => r.l === 'ملاحظة' && /^(—|)$/.test(r.v)), { nAp2, e: emptyRows(R1.i) });
K(3, 'reprint: no signed zero (hits ' + R1.z.length + ')', R1.z.length === 0, R1.z);
dayChecks(2, 'reprint', R1.dd, { net: 22.9 }); eqChecks(6, 'reprint', R1.dd);

/* ---- 9: the >12 h notice — the harness seeds localStorage (NO production seed): closings/opens/undo/countlock removed, shift.openedAt = now − age, reload ---- */
const seedAge = async ms => { await ev(`['nova-rx-shift-closings-v1','nova-rx-shift-opens-v1','nova-rx-shift-undo-v1','nova-rx-shift-countlock-v1'].forEach(k=>localStorage.removeItem(k)); return 1`); const s = await lsj('nova-rx-shift-v1'); s.openedAt = Date.now() - ms; await ev(`localStorage.setItem('nova-rx-shift-v1', JSON.stringify(arg)); return 1`, s); await page.goto(BASE + 'index.html'); await sleep(3200); await tapNav('shift'); await sleep(1200); };
const cash2 = (await lsj('nova-rx-shift-v1')).cashier || 'سلمى خالد';
await seedAge(12 * 36e5 + 60000);
await ev(`const e=document.querySelector('[data-age]'); if(e) e.scrollIntoView({block:'center',behavior:'instant'}); return 1`); await sleep(500);
const n12 = await ev(`const e=document.querySelector('[data-age]'); if(!e) return null; const b=e.querySelector('[data-age-go]'); const r=e.getBoundingClientRect(), br=b&&b.getBoundingClientRect(); return {txt:e.innerText.replace(/\\s+/g,' ').trim(), vis:r.width>0&&r.height>0, btn:b?b.innerText.trim():null, btnH:br?Math.round(br.height):0, btnVis:!!br&&br.width>0, inView:r.left>=0&&r.right<=innerWidth}`); await shot('9-notice-12h01'); M('notice 12:01', n12);
K(9, 'case B — 12 h 01 min: a visible notice with the cashier name «' + cash2 + '» and the open duration («12 ساعة و… دقيقة») and the action button ≥44 px', !!n12 && n12.vis && n12.inView && /الوردية مفتوحة من 12 ساعة و\d+ دقيقة/.test(n12.txt) && n12.txt.includes(cash2) && /سلّم \/ اقفل الوردية دلوقتي/.test(n12.btn || '') && n12.btnH >= 44, n12);
await seedAge(11 * 36e5 + 59 * 60000);
const n11 = await page.locator('[data-age]').count(); await shot('9-notice-none-11h59');
K(9, 'case A — 11 h 59 min: NO notice', n11 === 0, n11);
await seedAge(13 * 36e5 + 5 * 60000);
const n13 = await ev(`const e=document.querySelector('[data-age]'); return e?e.innerText.replace(/\\s+/g,' ').trim():null`);
K(9, 'extra — 13 h 05 min: the notice follows the age («13 ساعة و… دقيقة») and keeps the cashier name', !!n13 && /الوردية مفتوحة من 13 ساعة و\d+ دقيقة/.test(n13) && n13.includes(cash2), n13);

/* ---- 3 / 7 / 8 on a ZERO-difference close (counted = expected): the custody summary has only deposits ---- */
await unlockAs('هاني فتحي'); await tapNav('shift'); await sleep(900);
const exp3 = await ev(`return Number(window.novaDrawerExpected().expected)`);
await page.locator('#novaShiftCount').fill(String(exp3)); await sleep(500); await page.locator('#novaShiftDo').click(); await sleep(800);
if (await page.locator('#nxShConfirm [data-ok]').count()) await page.locator('#nxShConfirm [data-ok]').click(); await sleep(2500);
const c3 = (await closingsLs()).slice(-1)[0]; M('closing (zero diff)', { counted: c3.counted, expected: c3.expected, diff: c3.diff });
await printNow(); const apZ = await approvalUp(); const I5 = await repInfo(); const zs5 = await zeroScan(); await shot('3-zero-diff-print'); await closeRep();
K(8, 'second close under approval (zero difference): again ONE click prints, no approval gate', !apZ && !!I5 && /تقرير تقفيل الوردية/.test(I5.h1), { apZ, h: I5 && I5.h1 });
K(3, 'zero-difference closed print: «الفرق» reads 0.00 unsigned, the custody row has no «−0.00» (hits ' + zs5.length + ')', zs5.length === 0 && I5.rows.some(r => r.l === 'الفرق' && /^0\.00/.test(r.v)), { z: zs5, diff: I5.rows.filter(r => r.l === 'الفرق'), cm: I5.rows.filter(r => /حركات العهدة/.test(r.l)) });
K(7, 'zero-difference print: one approval row, no empty rows', I5.rows.filter(r => /^(اعتمد التقرير|معتمد التقفيل)$/.test(r.l)).length <= 1 && emptyRows(I5).length === 0, { e: emptyRows(I5), a: I5.rows.filter(r => /^(اعتمد التقرير|معتمد التقفيل)$/.test(r.l)) });
const zRail = await zeroScan(); K(3, 'shift screen after the zero-difference close: no signed zero (hits ' + zRail.length + ')', zRail.length === 0, zRail);

/* ---- 4: an OPEN shift printed moments after a closing is NOT a closing report (the 15-second clause): a new shift opened right after closing 2, the closing stamped 0.5 s before its opening ---- */
await openNew('وردية سريعة', 10); await sleep(600); await tapNav('shift'); await sleep(900); await unlockAs('هاني فتحي'); await sleep(600);
await ev(`const s=JSON.parse(localStorage.getItem('nova-rx-shift-v1')); const cl=JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1')); cl[cl.length-1].at=Number(s.openedAt)-500; localStorage.setItem('nova-rx-shift-closings-v1',JSON.stringify(cl)); return Date.now()-cl[cl.length-1].at`);
await page.locator('#novaShiftPrint').click(); await sleep(1800); const I6 = await repInfo(); await shot('4-open-after-close'); await closeRep();
K(4, 'an OPEN shift printed <15 s after the previous closing (opened after it) is titled «تقرير وردية مؤقت», never «تقرير تقفيل الوردية»', !!I6 && I6.h1 === 'تقرير وردية مؤقت' && !/تقرير تقفيل الوردية/.test(I6.txt), I6 && I6.h1);

/* ---- 8b: the activity log stays approval-gated ---- */
await page.goto(BASE + 'index.html'); await sleep(2500); await tapNav('shift'); await sleep(1200); await dismissAp();
if (await page.locator('#nxActLogBtn').count() && (await seen('#nxActLogBtn')).ok) { await page.locator('#nxActLogBtn').click(); await sleep(1200); K(8, 'the activity log is still approval-gated (no session: clicking it raises the approval dialog)', await approvalUp(), null); await dismissAp(); }
else console.log('  (8b) NOT TESTED at this width: «سجل النشاط» is not on the shift screen here');
console.log(errors.length ? 'PAGE ERRORS ' + JSON.stringify(errors.slice(0, 5)) : 'no page errors');
console.log(fails ? `FAILS ${fails} (passes ${passes})` : `ALL PASS ${passes}`);
await browser.close();
process.exit(fails ? 1 : 0);
