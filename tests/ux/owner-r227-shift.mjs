// R227 acceptance (shift screen, pharmacy owner member 2 of 4): only this round, real mouse, at 1366x768, 1920x959 and a phone (FB_W=390 FB_H=844).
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

/* ===== R227 acceptance: (1) the print button after a close is never dead; (2) first print carries no «أعيدت طباعته», closed day section is «(لحد وقت التقفيل HH:MM)» everywhere; (3) one approval line; (4) spacing / «برّه» / «بدون اعتماد»; (5) 12 h notice seeded in the harness; (6) a toast never swallows a press ===== */
const addSaleD = (id, num, amt, pay, disc) => ev(`window.novaSales.add({id:arg[0],number:arg[1],at:new Date().toISOString(),total:arg[2],subtotal:arg[2]+arg[4],discount:arg[4],payment:arg[3],tenders:[{method:arg[3],amount:arg[2]}],lines:[],vat:0},{skipSync:true}); return 1`, [id, num, amt, pay, disc]);
const seedVoids = () => ev(`const a=JSON.parse(localStorage.getItem('nova-rx-voids-v1')||'[]'); a.push({at:Date.now(),total:15,name:'x'},{at:Date.now(),total:15,name:'y'}); localStorage.setItem('nova-rx-voids-v1',JSON.stringify(a)); return a.length`);
const repInfo = () => ev(`const r=document.getElementById('novaDayReport'); if(!r) return null; const h=r.querySelector('h1'); const p=h&&h.nextElementSibling&&h.nextElementSibling.tagName==='P'?h.nextElementSibling.innerText.trim():null; const rows=[...r.querySelectorAll('tr')].map(t=>({l:t.cells[0]?t.cells[0].innerText.replace(/\\s+/g,' ').trim():'', v:t.cells[1]?t.cells[1].innerText.replace(/\\s+/g,' ').trim():'', n:t.cells.length})); return {h1:h?h.innerText.trim():'', p, rows, txt:r.innerText.replace(/\\s+/g,' '), sig:[...r.querySelectorAll('.nova-dr-ap')].map(e=>e.innerText.replace(/\\s+/g,' ').trim())}`);
const zeroScan = () => ev(`const t=document.body.innerText; const m=[]; const re=/(^|[^\\d.\\w])[−+\\-]0\\.00(?!\\d)/g; let x; while((x=re.exec(t))) m.push(t.slice(Math.max(0,x.index-28),x.index+x[0].length+6).replace(/\\s+/g,' ')); return m`);
const hhmm = ms => { const x = new Date(ms); return String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0'); };
const printBtn = () => ev(`const b=document.querySelector('#novaShiftPrintAfter, #nxShPrintRep'); return b?{id:b.id, dis:b.disabled||b.getAttribute('aria-disabled')==='true', cls:b.className, h:Math.round(b.getBoundingClientRect().height)}:null`);
const clickPrint = async () => { const b = page.locator('#novaShiftPrintAfter, #nxShPrintRep').first(); await b.scrollIntoViewIfNeeded().catch(() => {}); await b.click({ timeout: 8000 }); await sleep(1800); };
const apMsg = () => ev(`return (document.getElementById('novaSaleApproval')&&document.getElementById('novaSaleApproval').innerText||'').replace(/\\s+/g,' ').slice(0,220)`);
const toastTxt = () => ev(`return [...document.querySelectorAll('#nxShToasts .nx-sht, .nx-sht')].map(x=>x.innerText.replace(/\\s+/g,' ')).join(' | ')`);
const daySecR = () => ev(`const out=[]; document.querySelectorAll('#novaDayReport tr[data-dsec]').forEach(r=>out.push({k:r.dataset.dsec,dk:r.dataset.dk||'',lab:r.cells[0].innerText.replace(/\\s+/g,' ').trim(),val:r.cells[1]?r.cells[1].innerText.replace(/\\s+/g,' ').trim():''})); return out`);
const apRows = info => info.rows.filter(r => /^(اعتمد التقرير|معتمد التقفيل|اعتمد التقفيل)$/.test(r.l));
const reprintA = async () => { await page.locator('#nxHistList [data-hid]').last().locator('[data-hp]').click(); await sleep(1700); const i = await repInfo(), dd = await daySecR(); await closeRep(); return { i, dd }; };

await page.goto(BASE + 'index.html'); await sleep(2500);
await openShiftFirst(); await sleep(800);
await tapNav('shift'); await sleep(1000);
await unlockAs('هاني فتحي');
await addSaleD('Q227A', 'S-000901', 50, 'cash', 0); await addSaleD('Q227B', 'S-000902', 67.9, 'cash', 5.1); await addSaleD('Q227C', 'S-000903', 20, 'card', 0); await addSaleD('Q227D', 'S-000904', 11, 'card', 0); await seedVoids(); await sleep(600);
await ev(`window.dispatchEvent(new StorageEvent('storage',{key:'nova-rx-sales-v1'})); return 1`); await sleep(600);
await move('#nxMvIn', 10, 'عهدة 1'); await move('#nxMvIn', 10, 'عهدة 2'); await move('#nxMvOut', 105, 'توريد');
/* item 6: right after a cash move the «أضف مصروف» press must open its window (the move's toast is still on screen) */
const toastUp = (await toastTxt()).length > 0;
await page.locator('#novaShiftExpGo').scrollIntoViewIfNeeded().catch(() => {}); await page.locator('#novaShiftExpGo').click(); const expOpen = await page.locator('#nxShExpAmt').waitFor({ timeout: 3500 }).then(() => true).catch(() => false);
K(6, 'right after a cash move (toast on screen: ' + toastUp + ') ONE press on «أضف مصروف» opens the expense window (the toast never swallows it)', expOpen, { toastUp });
if (expOpen) { await page.locator('#nxShExpAmt').fill('10'); await page.locator('#nxShExpWhy').fill('سكر'); await page.locator('#nxShExpGo').click(); await sleep(800); if (await approvalUp()) { await approve('هاني فتحي', null); await sleep(1500); } }
const exp1 = await ev(`return Number(window.novaDrawerExpected().expected)`);
K(0, 'setup: the drawer expects 122.90', Math.abs(exp1 - 122.9) < 0.005, exp1);

/* ---------- item 1A: approval active → close (−17.00 with a reason) → ONE press, right away, opens the preview ---------- */
await page.locator('#novaShiftCount').fill('105.90'); await sleep(500);
await page.locator('button:visible:has-text("سبب الفرق")').first().click().catch(() => {}); await sleep(400); await page.locator('#novaShiftNote').fill('فرق −17.00 ج.م').catch(() => {}); await sleep(300);
await page.locator('#novaShiftDo').click(); await sleep(800);
if (await page.locator('#nxShConfirm [data-ok]').count()) await page.locator('#nxShConfirm [data-ok]').click(); await sleep(1500);
const c1 = (await lsj('nova-rx-shift-closings-v1')).slice(-1)[0]; M('closing 1', { at: c1.at, counted: c1.counted, expected: c1.expected, diff: c1.diff, ap: c1.closeAp });
const pb1 = await printBtn(); const apB1 = await approvalUp();
await clickPrint(); const apA1 = await approvalUp(); const mN1 = await page.locator('#novaDayReportModal').count(); const P1 = await repInfo(); const PD1 = await daySecR(); await shot('1a-first-print'); await closeRep();
K(1, 'A — approval active → close → ONE press, straight away (no waiting for the toast): the button is enabled, no approval dialog, the preview is open', !!pb1 && !pb1.dis && !apB1 && !apA1 && mN1 === 1 && !!P1 && P1.rows.length > 10, { pb1, apB1, apA1, mN1 });
const hm1 = hhmm(c1.at);
K(2, 'first print of the closing: NO «أعيدت طباعته» line (R228: the first print carries its own «طُبع» row instead)', !!P1 && !P1.rows.some(r => /أعيدت طباعته/.test(r.l)) && P1.rows.filter(r => /^طُبع$/.test(r.l)).length === 1, P1 && P1.rows.filter(r => /طباعته|طُبع/.test(r.l)));
K(2, 'first print: the day section title is «تقرير اليوم — DD/MM/YYYY (لحد وقت التقفيل ' + hm1 + ')» and the description says the closing time, not «دلوقتي»', !!P1 && PD1[0] && new RegExp('^تقرير اليوم — \\d\\d/\\d\\d/\\d{4} \\(لحد وقت التقفيل ' + hm1 + '\\)$').test(PD1[0].lab) && /اتقفلت الساعة/.test(P1.p || '') && !/دلوقتي/.test(P1.txt), { t: PD1[0] && PD1[0].lab, p: P1 && P1.p });
/* second print from the main road */
await clickPrint(); const P2 = await repInfo(); const PD2 = await daySecR(); await shot('1a-second-print'); await closeRep();
const rp2 = P2 ? P2.rows.filter(r => /^أعيدت طباعته$/.test(r.l)) : [];
K(2, 'second print (main road): exactly ONE «أعيدت طباعته» line, same title and same numbers as the first print', rp2.length === 1 && PD2[0].lab === PD1[0].lab && sig(PD1.slice(1)) === sig(PD2.slice(1)) && P2.p === P1.p, { rp2, a: PD1[0], b: PD2[0] });
/* item 1C: the 10-minute grant ran out (simulated by ageing it) → the press opens the approval request with its message, never silence */
await ev(`const c=JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1')); localStorage.setItem('nova-rx-shift-pg-v1', JSON.stringify({id:c[c.length-1].id, until: Date.now()-1000})); return 1`);
await sleep(600);
const pbC = await printBtn(); await clickPrint(); const apC = await approvalUp(), msgC = await apMsg(), toC = await toastTxt(); const mC = await page.locator('#novaDayReportModal').count(); await shot('1c-expired-grant');
K(1, 'C — after the 10-minute grant: the button is enabled and ONE press raises the approval request with the reason (R228 3: the approval dialog ALONE — no toast beside it), no preview behind it', !!pbC && !pbC.dis && apC && mC === 0 && /اعتماد/.test(msgC) && !/الطباعة محتاجة اعتماد/.test(toC), { pbC, apC, mC, msgC, toC });
await dismissAp();
/* history: first and second reprint */
await unlockAs('هاني فتحي'); await histOpen();
const H1 = await reprintA(); const H2 = await reprintA(); await page.keyboard.press('Escape'); await sleep(500);
const rpH = i => i.rows.filter(r => /^أعيدت طباعته$/.test(r.l)).length;
K(2, 'history reprints (3rd and 4th print of the same closing): same title, same numbers as the first print; one «أعيدت طباعته» line each', rpH(H1.i) === 1 && rpH(H2.i) === 1 && H1.dd[0].lab === PD1[0].lab && sig(H1.dd.slice(1)) === sig(PD1.slice(1)) && sig(H2.dd.slice(1)) === sig(PD1.slice(1)), { h1: H1.dd[0], n1: rpH(H1.i), n2: rpH(H2.i) });
K(2, 'no print of a closed shift says «دلوقتي» (four prints)', ![P1, P2, H1.i, H2.i].some(i => /اللي اتقفلت دلوقتي/.test(i.txt)), null);
const nm = 'هاني فتحي';
const nmN = i => (i.txt.match(/(معتمد|اعتمد) (التقفيل|التقرير)/g) || []).length; /* closing-approval wordings in the whole print */
const nameRows = i => i.rows.filter(r => r.v.includes(nm) || r.l.includes(nm)).map(r => r.l + ' = ' + r.v.slice(0, 40));
M('rows that carry the approver name in the 1st print (approved exceptions keep their own approver; signature block is not a row)', nameRows(P1)); M('signature block names (1st print)', P1.sig);
K(3, 'approver: exactly ONE closing-approval line (name + time) + the signature — 1st print: ' + nmN(P1) + ' approval wording(s), ' + apRows(P1).length + ' approval row(s)', apRows(P1).length === 1 && apRows(P1)[0].l === 'معتمد التقفيل' && /هاني فتحي/.test(apRows(P1)[0].v) && /\d\d:\d\d/.test(apRows(P1)[0].v) && !P1.rows.some(r => r.l === 'اعتمد التقفيل') && nmN(P1) === 1 && P1.sig.length === 1 && P1.sig[0] === nm, { rows: apRows(P1), n: nmN(P1), sig: P1.sig });
K(3, 'same on the 2nd print, and on the history reprints (rows: ' + apRows(P2).length + '/' + apRows(H1.i).length + '/' + apRows(H2.i).length + ')', [P2, H1.i, H2.i].every(i => apRows(i).length === 1 && apRows(i)[0].l === 'معتمد التقفيل' && nmN(i) === 1 && i.sig.length === 1), [P2, H1.i, H2.i].map(i => ({ rows: apRows(i), n: nmN(i) })));
K(3, 'no empty rows on the closed prints', [P1, P2, H1.i, H2.i].every(i => i.rows.filter(r => r.n === 2 && (r.v === '' || r.v === '—')).length === 0), [P1, P2, H1.i, H2.i].map(i => i.rows.filter(r => r.n === 2 && (r.v === '' || r.v === '—')).map(r => r.l)));

/* ---------- item 4: spacing, «برّه», legacy approval wording ---------- */
const vd = PD1.find(r => r.dk === 'void');
K(4, 'the removed-before-sale line reads «برّه إجمالي 154.00» (spelt correctly)', !!vd && /برّه إجمالي 154\.00/.test(vd.lab) && !/براه/.test(P1.txt), vd && vd.lab);
await openNew('سلمى خالد', 50); await sleep(600); await tapNav('shift'); await sleep(900); await unlockAs('هاني فتحي'); await sleep(800);
if (PHONE) { await page.locator('#nxPrevM summary').scrollIntoViewIfNeeded(); await page.locator('#nxPrevM summary').click(); await sleep(500); }
const card = await ev(PHONE ? `const e=document.getElementById('nxPrevM'); return e?[...e.querySelectorAll('.r')].map(r=>r.innerText.replace(/\\s+/g,' ').trim()+' || '+r.textContent.replace(/\\s+/g,' ').trim()):null` : `return [...document.querySelectorAll('.nx-rail .nx226-p')].map(r=>r.innerText+' || '+r.textContent)`);
M('previous-closing card text (innerText || textContent)', card);
const wantC = /المعدود [\d.]+/, wantD = /الفرق [−+]17\.00/;
K(4, 'previous-closing card: «المعدود 105.90» and «الفرق −17.00» each with a real space after the label, in BOTH innerText and textContent', !!card && card.some(x => x.split(' || ').every(y => /المعدود [\d.]*105\.90/.test(y))) && card.some(x => x.split(' || ').every(y => /الفرق −17\.00/.test(y))) && card.every(x => !/(المعدود|المتوقع|الفرق)[\d−+]/.test(x)), card);
await histOpen();
const hn = await ev(`return [...document.querySelectorAll('#nxHistList .n')].map(n=>n.innerText.replace(/\\s+/g,' ').trim()+' || '+n.textContent.replace(/\\s+/g,' ').trim())`);
K(4, 'history dialog line: «المعدود 105.90 · المتوقع 122.90 · الفرق −17.00» with spaces, in innerText and textContent', hn.length > 0 && hn.every(x => x.split(' || ').every(y => /المعدود \d/.test(y) && /الفرق [−+]?\d/.test(y))) && hn.some(x => /الفرق −17\.00/.test(x)) && hn.every(x => !/(المعدود|المتوقع|الفرق)[\d−+]/.test(x)), hn);
await page.keyboard.press('Escape'); await sleep(500);
/* a legacy closing with a difference and NO approval record */
await ev(`const cl=JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1')); const l=cl[cl.length-1]; delete l.closeAp; delete l.closeApAt; delete l.reasonBy; delete l.reasonAt; localStorage.setItem('nova-rx-shift-closings-v1',JSON.stringify(cl)); return 1`);
await page.goto(BASE + 'index.html'); await sleep(2500); await tapNav('shift'); await sleep(1000); await unlockAs('هاني فتحي'); await histOpen();
const legacy = await ev(`return [...document.querySelectorAll('#nxHistList .y')].map(n=>n.innerText.replace(/\\s+/g,' ').trim())`);
const HL = await reprintA();
K(4, 'a legacy row with no approval record reads «اعتمد التقفيل: بدون اعتماد» (not «—»), in the history list and in the reprint body', legacy.some(x => /^اعتمد التقفيل: بدون اعتماد$/.test(x)) && !legacy.some(x => /^اعتمد التقفيل: —$/.test(x)) && HL.i.rows.some(r => r.l === 'معتمد التقفيل' && r.v === 'بدون اعتماد'), { legacy, rows: apRows(HL.i) });
await page.keyboard.press('Escape'); await sleep(500);

/* ---------- item 1B: closed with NO shift approval (custody-only approval at the opening) → the press is never dead ---------- */
await dismissAp(); await page.goto(BASE + 'index.html'); await sleep(2500); await tapNav('shift'); await sleep(1000); await dismissAp();
await page.locator('#novaShiftCount').fill('150'); await sleep(400);
await page.locator('#novaShiftDo').click(); await sleep(800);
if (await page.locator('#nxShConfirm [data-ok]').count()) await page.locator('#nxShConfirm [data-ok]').click(); await sleep(1500);
const pbB = await printBtn(); await clickPrint().catch(() => {});
const apB = await approvalUp(), msgB = await apMsg(), toB = await toastTxt();
K(1, 'B — closed with NO approval: the button is ENABLED (looks not-ready, never dead); ONE press raises the approval request and says why (R228 3: the dialog ALONE, no toast)', !!pbB && !pbB.dis && apB && /اعتماد/.test(msgB) && !/الطباعة محتاجة اعتماد/.test(toB), { pbB, apB, msgB, toB });
if (apB) { await approve('هاني فتحي', null); await sleep(2500); }
const mB = await page.locator('#novaDayReportModal').count(), finB = await page.locator('#nxShFin').count();
K(1, 'B — after the approval the press is answered: the preview opens, or the reason window asks for the reason first (never silence)', mB === 1 || finB === 1, { mB, finB });
if (finB) await closeAny().catch(() => {});
await closeRep().catch(() => {});
await sleep(1500); if (await page.locator('#nxShFin').count()) await closeAny().catch(() => {}); /* R228: after the preview closes the reason window may ask (blind close) */
await openNew('سلمى خالد', 50); await sleep(600); await tapNav('shift'); await sleep(900);

/* ---------- item 5: the >12 h notice, harness-seeded ---------- */
const seedAge = async ms => { await ev(`['nova-rx-shift-closings-v1','nova-rx-shift-opens-v1','nova-rx-shift-undo-v1','nova-rx-shift-countlock-v1'].forEach(k=>localStorage.removeItem(k)); return 1`); const s = await lsj('nova-rx-shift-v1'); s.openedAt = Date.now() - ms; await ev(`localStorage.setItem('nova-rx-shift-v1', JSON.stringify(arg)); return 1`, s); await page.goto(BASE + 'index.html'); await sleep(3200); await tapNav('shift'); await sleep(1200); };
const cash2 = (await lsj('nova-rx-shift-v1')).cashier || 'سلمى خالد';
await seedAge(12 * 36e5 + 60000);
await ev(`const e=document.querySelector('[data-age]'); if(e) e.scrollIntoView({block:'center',behavior:'instant'}); return 1`); await sleep(500);
const n12 = await ev(`const e=document.querySelector('[data-age]'); if(!e) return null; const b=e.querySelector('[data-age-go]'); const r=e.getBoundingClientRect(), br=b&&b.getBoundingClientRect(); return {txt:e.innerText.replace(/\\s+/g,' ').trim(), vis:r.width>0&&r.height>0, btn:b?b.innerText.trim():null, btnH:br?Math.round(br.height):0, inView:r.left>=0&&r.right<=innerWidth}`); await shot('5-notice-12h01'); M('notice 12:01', n12);
K(5, 'case B — 12 h 01 min: a visible notice with the cashier name «' + cash2 + '», the open duration and a button ≥44 px', !!n12 && n12.vis && n12.inView && /الوردية مفتوحة من 12 ساعة و\d+ دقيقة/.test(n12.txt) && n12.txt.includes(cash2) && n12.btnH >= 44, n12);
await seedAge(11 * 36e5 + 59 * 60000);
const n11 = await page.locator('[data-age]').count(); await shot('5-notice-none-11h59');
K(5, 'case A — 11 h 59 min: NO notice', n11 === 0, n11);
console.log(errors.length ? 'PAGE ERRORS ' + JSON.stringify(errors.slice(0, 5)) : 'no page errors');
console.log(fails ? `FAILS ${fails} (passes ${passes})` : `ALL PASS ${passes}`);
await browser.close();
process.exit(fails ? 1 : 0);
