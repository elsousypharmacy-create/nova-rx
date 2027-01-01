// R228 acceptance (shift screen, member 3 of 4): only this round, real mouse, at 1366x768, 1920x959 and a phone (FB_W=390 FB_H=844).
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
const reprintA = async () => { await page.locator('#nxHistList [data-hid]').last().locator('[data-hp]').click(); await sleep(1700); const i = await repInfo(), dd = await daySecR(); await closeRep(); return { i, dd }; };/* ===== R228 acceptance: (1) print gates: a close with a difference → ONE press → at most ONE approval dialog → the preview (no reason dialog in between, no second press); (2) the card after a refresh / new tab shows the approval + saved reason; (3) one message (dialog only, no red toast), small toasts; (4) «طُبع» on the first print; (5) no approver name inside the reason line; (6) spacing, × not over text, identical header; (7) ?demo-old-shift=1 ===== */
const hdrOf = () => ev(`const r=document.getElementById('novaDayReport'); if(!r) return null; const h=r.querySelector('.nova-dr-head'); const p=r.querySelector('h1+p'); const h1=r.querySelector('h1'); return {head:h?h.innerText.replace(/\\s+/g,' ').trim():null, h1:h1?h1.innerText.trim():null, p:p?p.innerText.trim():null}`);
const stampRows = () => ev(`return [...document.querySelectorAll('#novaDayReport tr')].filter(t=>/^(طُبع|أعيدت طباعته)$/.test(t.cells[0].innerText.trim())).map(t=>({l:t.cells[0].innerText.trim(), v:t.cells[1].innerText.replace(/\\s+/g,' ').trim()}))`);
const bodyRows = () => ev(`return [...document.querySelectorAll('#novaDayReport tr')].filter(t=>!/^(طُبع|أعيدت طباعته)$/.test(t.cells[0].innerText.trim())).map(t=>[...t.cells].map(c=>c.innerText.replace(/\\s+/g,' ').trim()).join(' | '))`);
const cellText = () => ev(`return [...document.querySelectorAll('#novaDayReport tr')].map(t=>[...t.cells].map(c=>c.textContent))`);
const xOverlap = () => ev(`const ov=document.getElementById('novaSaleApproval'); if(!ov) return null; const x=ov.querySelector('.nx-sax'); if(!x) return {nox:true}; const xr=x.getBoundingClientRect(); const hit=[]; const tw=document.createTreeWalker(ov,NodeFilter.SHOW_TEXT); let n; while(n=tw.nextNode()){ if(!n.textContent.trim()||x.contains(n)) continue; const rg=document.createRange(); rg.selectNodeContents(n); for(const r of rg.getClientRects()){ if(r.width<1) continue; if(r.left<xr.right&&r.right>xr.left&&r.top<xr.bottom&&r.bottom>xr.top) hit.push(n.textContent.trim().slice(0,30)); } } return {x:[Math.round(xr.left),Math.round(xr.top),Math.round(xr.right),Math.round(xr.bottom)], hit}`);
const toastGeo = () => ev(`const out=[]; document.querySelectorAll('#nxShToasts .nx-sht').forEach(e=>{ const r=e.getBoundingClientRect(); const hit=[]; document.querySelectorAll('#novaPageView button,#novaPageView a,#nxEnd,#nxScopeChip,.nx-item').forEach(b=>{ if(e.contains(b)||b.closest('#nxShToasts')||!b.getClientRects().length) return; const q=b.getBoundingClientRect(); if(q.width<2||q.height<2) return; if(q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top) hit.push((b.id||b.className||b.tagName).toString().slice(0,24)+':'+(b.innerText||'').trim().slice(0,14)); }); out.push({w:Math.round(r.width),h:Math.round(r.height),l:Math.round(r.left),t:Math.round(r.top),b:Math.round(r.bottom),inView:r.bottom<=innerHeight&&r.right<=innerWidth&&r.left>=0,hit,txt:e.innerText.replace(/\\s+/g,' ').slice(0,60)}); }); return out`);
const cardTxt = () => ev(`const s=document.getElementById('novaShiftSummary'); return s? {inner:s.innerText.replace(/\\s+/g,' ').trim(), text:s.textContent.replace(/\\s+/g,' ').trim(), hint:(document.getElementById('nxShHint')||{}).innerText||''} : null`);
const grantExpire = () => ev(`const c=JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1')); localStorage.setItem('nova-rx-shift-pg-v1', JSON.stringify({id:c[c.length-1].id, until: Date.now()-1000})); return 1`);
const pressPrint = async () => { const b = page.locator('#novaShiftPrintAfter, #nxShPrintRep').first(); await b.scrollIntoViewIfNeeded().catch(() => {}); await b.click({ timeout: 8000 }); };
const modalN = () => page.locator('#novaDayReportModal').count();

await page.goto(BASE + 'index.html'); await sleep(2500);
await openShiftFirst(); await sleep(800);
await tapNav('shift'); await sleep(1000);
await unlockAs('هاني فتحي');
await addSaleD('Q228A', 'S-000901', 50, 'cash', 0); await addSaleD('Q228B', 'S-000902', 67.9, 'cash', 5.1); await sleep(600);
await ev(`window.dispatchEvent(new StorageEvent('storage',{key:'nova-rx-sales-v1'})); return 1`); await sleep(600);
await move('#nxMvIn', 10, 'عهدة 1'); await move('#nxMvOut', 105, 'توريد');
const tg = await toastGeo(); M('toast after a cash move', tg); await shot('toast-after-move');
K(3, 'a toast is small and short and covers nothing (' + tg.length + ' on screen): height ≤ ' + (PHONE ? 150 : 120) + ' px, width ≤ 460 px, inside the screen, over no button / footer / chip', tg.length > 0 && tg.every(x => x.h <= (PHONE ? 150 : 120) && x.w <= 460 && x.inView && x.hit.length === 0), tg);
await waitToasts();
/* the expense approval window (× must not sit on the amount / reason lines) */
await lockApproval();
await page.locator('#novaShiftExpGo').scrollIntoViewIfNeeded().catch(() => {}); await page.locator('#novaShiftExpGo').click(); await sleep(500); await page.locator('#nxShExpAmt').fill('10'); await page.locator('#nxShExpWhy').fill('سكر'); await page.locator('#nxShExpGo').click(); await sleep(900);
let xo = null; if (await approvalUp()) { xo = await xOverlap(); await shot('expense-approval'); await approve('هاني فتحي', null); await sleep(1500); }
M('expense approval dialog × vs text', xo);
K(6, 'the × of the expense approval window covers no text line (amount / reason / message)', !!xo && !xo.nox && xo.hit.length === 0, xo);
await waitToasts();
const exp0 = await ev(`return Number(window.novaDrawerExpected().expected)`); M('drawer expects', exp0);
K(0, 'setup: the drawer expects 112.90 (100 + 117.90 + 10 − 105 − 10)', Math.abs(exp0 - 112.9) < 0.005, exp0);

/* ---------- A: close BLIND (no approval) with a difference of −5.00, then the print ---------- */
await lockApproval();
await closeBlind(107.9);
const cA = (await lsj('nova-rx-shift-closings-v1')).slice(-1)[0]; M('closing A', { counted: cA.counted, expected: cA.expected, diff: cA.diff, needsReason: cA.needsReason, ap: cA.closeAp });
K(1, 'A — a blind close with a difference: counted 107.90, expected 112.90, difference −5.00 kept on the record', cA.counted === 107.9 && cA.expected === 112.9 && cA.diff === -5, cA);
await waitToasts();
let presses = 0, dialogs = 0;
const pbA = await printBtn(); presses++;
await pressPrint(); await sleep(900);
const apA = await approvalUp(), toA = await toastTxt(), finA = await page.locator('#nxShFin').count(), mA = await modalN(); if (apA) dialogs++;
await shot('A-after-press');
K(1, 'A — ONE press on «طباعة تقرير الوردية»: the button is enabled, ONE approval dialog opens, no reason window, no preview yet', !!pbA && !pbA.dis && apA && finA === 0 && mA === 0, { pbA, apA, finA, mA });
K(3, 'A — the approval dialog says it alone: NO red toast repeating «الطباعة محتاجة اعتماد…» beside it', !/محتاجة اعتماد|بتطبع بعد اعتماد|مستني اعتماد/.test(toA) && !(await page.locator('#nxShToasts .nx-sht.err').count()), toA);
await approve('هاني فتحي', null); await sleep(2600);
const mA2 = await modalN(), finA2 = await page.locator('#nxShFin').count(), apA2 = await approvalUp();
K(1, 'A — right after the approval the PREVIEW is open (no reason window, no second dialog, no second press): presses ' + presses + ', dialogs ' + dialogs, mA2 === 1 && finA2 === 0 && !apA2 && presses === 1 && dialogs === 1, { mA2, finA2, apA2 });
const PA1 = await repInfo(), HA1 = await hdrOf(), SA1 = await stampRows(), BA1 = await bodyRows(), CT1 = await cellText(); await shot('A-preview-1');
const firstAt = (await lsj('nova-rx-shift-printed-v1'))['t' + cA.id];
M('print 1 stamp rows', SA1);
K(4, 'first print: one «طُبع» row carrying the time of the first print, and NO «أعيدت طباعته»', SA1.length === 1 && SA1[0].l === 'طُبع' && !!firstAt && SA1[0].v.includes(hhmm(firstAt)), { SA1, firstAt });
const apName = 'هاني فتحي';
const whyRow = PA1.rows.find(r => r.l === 'سبب الفرق'), apRow = PA1.rows.find(r => r.l === 'معتمد التقفيل');
K(5, 'the reason line of the closing does not repeat the approver\'s name (the approval line + the signature carry it): reason line «' + (whyRow && whyRow.v) + '»', !!whyRow && !whyRow.v.includes(apName) && !!apRow && apRow.v.includes(apName), { whyRow, apRow });
const glue = CT1.map(c => c.join(' ⟂ ')).filter(s => /[\u0600-\u06ff]\d|\d[\u0600-\u06ff]/.test(s.replace(/\(\d+\)/g, '')));
const apCell = CT1.find(c => c[0] === 'معتمد التقفيل'), exCell = CT1.find(c => /^مصروف من الدرج \d\d\/\d\d\/\d{4}/.test(c[0].trim())) || CT1.find(c => /^مصروف من الدرج/.test(c[0]));
K(6, 'the preview cells do not glue: approver name + date read «هاني فتحي 01/01/2027 HH:MM», «مصروف من الدرج» + date is spaced, no Arabic letter touches a digit', !!apCell && /^هاني فتحي \d\d\/\d\d\/\d{4} \d\d:\d\d$/.test(apCell[1].trim()) && !!exCell && /^مصروف من الدرج \d\d\/\d\d\/\d{4}/.test(exCell[0].trim()) && glue.length === 0, { apCell, exCell, glue });
await closeRep(); await sleep(1500);
const finWin = await page.locator('#nxShFin').count(); await shot('A-reason-after-preview');
K(1, 'A — the reason window (the closing is not complete without it) opens AFTER the preview is closed, not before it', finWin === 1, finWin);
await page.locator('#nxShFinWhy').fill('غلطة عدّ في الفكة'); await page.locator('#nxShFin [data-ok]').click(); await sleep(1500);
const cA2 = (await lsj('nova-rx-shift-closings-v1')).slice(-1)[0]; K(1, 'A — the reason is saved on the closing and it is complete', !cA2.needsReason && cA2.reason === 'غلطة عدّ في الفكة' && cA2.closeAp === apName, { reason: cA2.reason, nr: cA2.needsReason, ap: cA2.closeAp });
await waitToasts();
/* second print of the same closing: straight away (grant), «طُبع» keeps the FIRST time, «أعيدت طباعته» is new */
await ev(`const m=JSON.parse(localStorage.getItem('nova-rx-shift-printed-v1')); const c=JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1')); const id=c[c.length-1].id; m['t'+id]=m['t'+id]-3*60000; localStorage.setItem('nova-rx-shift-printed-v1', JSON.stringify(m)); return 1`); /* the first print is moved 3 minutes back so that «not overwritten» is visible in the minutes */
const first3 = (await lsj('nova-rx-shift-printed-v1'))['t' + cA.id];
await pressPrint(); await sleep(1800); presses++;
const apB = await approvalUp(), mB = await modalN(), finB = await page.locator('#nxShFin').count();
const SA2 = await stampRows(), HA2 = await hdrOf(); await closeRep();
K(1, 'A — a SECOND press inside the 10 minutes: the preview opens at once (no approval, no reason window)', !apB && mB === 1 && finB === 0, { apB, mB, finB });
K(4, 'second print: «طُبع» still shows the FIRST print\'s time (' + hhmm(first3) + '), «أعيدت طباعته» is a new line with its own time; the stored first time is not overwritten', SA2.length === 2 && SA2[0].l === 'طُبع' && SA2[0].v.includes(hhmm(first3)) && SA2[1].l === 'أعيدت طباعته' && (await lsj('nova-rx-shift-printed-v1'))['t' + cA.id] === first3, { SA2, first3 });
/* ---------- item 2: refresh and a new tab inside the grant ---------- */
await page.reload(); await sleep(3000); await tapNav('shift'); await sleep(1500);
const cR = await cardTxt(); const apT = /معتمد التقفيل هاني فتحي · \d\d\/\d\d\/\d{4} \d\d:\d\d/.test(cR.inner);
M('card after refresh (inside the grant)', cR.inner); await shot('refresh-card');
K(2, 'after a REFRESH inside the grant: the card shows «معتمد التقفيل: هاني فتحي · date time», the saved reason, and «معتمدة — الطباعة مفتوحة لحد HH:MM» — never «مستنية اعتماد صاحب / مدير»', apT && /غلطة عدّ في الفكة/.test(cR.inner) && /معتمدة — الطباعة مفتوحة لحد \d\d:\d\d/.test(cR.inner) && !/مستني[ةه]? اعتماد/.test(cR.inner + ' ' + cR.hint), { inner: cR.inner.slice(0, 420), hint: cR.hint });
K(6, 'card text reads with real spaces in textContent too: «المعدود 107.90 ج.م», «معتمد التقفيل هاني فتحي»', /المعدود 107\.90/.test(cR.text) && /معتمد التقفيل هاني فتحي/.test(cR.text), cR.text.slice(0, 300));
await pressPrint(); await sleep(1800); const mR = await modalN(), apR = await approvalUp(), finR = await page.locator('#nxShFin').count(); await closeRep();
K(1, 'after the refresh, ONE press opens the preview (no approval, no reason window)', mR === 1 && !apR && finR === 0, { mR, apR, finR });
const p2 = await ctx.newPage(); await p2.goto(BASE + 'index.html'); await p2.waitForTimeout(3200);
if (PHONE) { await p2.mouse.move(2, 2); await p2.locator('[data-bnav="shift"]').first().click(); } else await p2.locator('.nova-tab[data-page="shift"], [data-page="shift"]').first().click();
await p2.waitForTimeout(1800);
const cT = await p2.evaluate(() => { const s = document.getElementById('novaShiftSummary'); return s ? s.innerText.replace(/\s+/g, ' ').trim() : null; }); M('card in a NEW TAB', cT);
K(2, 'in a NEW TAB inside the grant: same card — approval name + time, saved reason, «معتمدة — الطباعة مفتوحة لحد»', !!cT && /معتمد التقفيل هاني فتحي · \d\d\/\d\d\/\d{4} \d\d:\d\d/.test(cT) && /غلطة عدّ في الفكة/.test(cT) && /معتمدة — الطباعة مفتوحة لحد/.test(cT) && !/مستني[ةه]? اعتماد/.test(cT), cT && cT.slice(0, 400));
await p2.close();
/* grant over: the card says approved + locked until an approval; the press asks ONE approval and opens the preview, the reason is NOT asked again */
await grantExpire(); await page.reload(); await sleep(3000); await tapNav('shift'); await sleep(1500);
const cE = await cardTxt(); M('card after the grant ended', cE.inner); await shot('expired-card');
K(2, 'grant over: «معتمدة — الطباعة مقفولة لحد اعتماد صاحب / مدير» + the approver line, never «مستنية اعتماد»', /معتمدة — الطباعة مقفولة لحد اعتماد صاحب \/ مدير/.test(cE.inner) && /معتمد التقفيل هاني فتحي/.test(cE.inner) && !/مستني[ةه]? اعتماد/.test(cE.inner + ' ' + cE.hint), { inner: cE.inner.slice(0, 420), hint: cE.hint });
await pressPrint(); await sleep(900); const apE = await approvalUp(); if (apE) await approve('هاني فتحي', null); await sleep(2500);
const mE = await modalN(), finE = await page.locator('#nxShFin').count();
K(2, 're-approval: ONE approval, then the preview opens at once and the reason is not asked again', apE && mE === 1 && finE === 0, { apE, mE, finE });
const HB = await hdrOf(); await closeRep();

/* ---------- B: a close UNDER approval (difference −5.00): no reason gate, one press, no dialog ---------- */
await unlockAs('هاني فتحي'); 
await openNew('سلمى خالد', 50); await sleep(800);
await unlockAs('هاني فتحي');
await addSaleD('Q228C', 'S-000903', 30, 'cash', 0); await ev(`window.dispatchEvent(new StorageEvent('storage',{key:'nova-rx-sales-v1'})); return 1`); await sleep(800);
const expB = await ev(`return Number(window.novaDrawerExpected().expected)`); M('expected B', expB);
await page.locator('#novaShiftCount').fill(String(Math.round((expB - 5) * 100) / 100)); await sleep(500);
await page.locator('#novaShiftDo').click(); await sleep(800);
let rsnDlg = false; if (await page.locator('#nxShConfirm [data-ok]').count()) { const w0 = await page.locator('#nxShConfirm textarea, #nxShConfirm input[type=text]').count(); rsnDlg = w0 > 0; if (w0) await page.locator('#nxShConfirm textarea, #nxShConfirm input[type=text]').first().fill('فرق صغير راجعناه').catch(() => {}); await page.locator('#nxShConfirm [data-ok]').click(); } await sleep(1500);
const cB = (await lsj('nova-rx-shift-closings-v1')).slice(-1)[0]; M('closing B', { counted: cB.counted, expected: cB.expected, diff: cB.diff, needsReason: cB.needsReason, ap: cB.closeAp, reasonInClose: rsnDlg });
K(1, 'B — a close under approval with a −5.00 difference is complete at once: no pending reason (needsReason ' + !!cB.needsReason + '), approver ' + cB.closeAp, !cB.needsReason && cB.closeAp === 'هاني فتحي' && cB.diff === -5, cB);
await waitToasts(); const pbB = await printBtn();
await pressPrint(); await sleep(1800); const mB1 = await modalN(), apB1 = await approvalUp(), finB1 = await page.locator('#nxShFin').count(), toB = await toastTxt();
K(1, 'B — ONE press, 0 dialogs: the button is enabled (not «not-ready»), the preview is open, no approval / reason window, no error toast', !!pbB && !pbB.dis && !/nx-notready/.test(pbB.cls) && mB1 === 1 && !apB1 && finB1 === 0 && !/محتاجة|مستني|اكتب سبب/.test(toB), { pbB, mB1, apB1, finB1, toB });
const SB1 = await stampRows(); await closeRep();
K(4, 'B — first print of closing 2: «طُبع» only', SB1.length === 1 && SB1[0].l === 'طُبع', SB1);

/* ---------- header parity: main-road print of A (HA1) vs the history reprint of A ---------- */
await unlockAs('هاني فتحي'); await histOpen();
const histTxt = await ev(`const e=document.getElementById('nxHistList'); return e? {text:e.textContent.replace(/\\s+/g,' '), inner:e.innerText.replace(/\\s+/g,' ')}:null`);
M('history list', histTxt && histTxt.inner.slice(0, 300));
K(6, 'history: «الفرق −5.00» (and «المعدود» / «المتوقع») read with real spaces in textContent and innerText', !!histTxt && /المعدود 107\.90 · المتوقع 112\.90 · الفرق −5\.00/.test(histTxt.text) && /المعدود 107\.90 · المتوقع 112\.90 · الفرق −5\.00/.test(histTxt.inner), histTxt && histTxt.text.slice(0, 300));
const hi = await page.locator('#nxHistList [data-hid]').count(); await page.locator('#nxHistList [data-hid]').last().locator('[data-hp]').click(); await sleep(1700);
const HH = await hdrOf(), SH = await stampRows(), BH = await bodyRows(); await shot('history-preview'); await closeRep();
M('main header', HA1); M('history header', HH);
K(6, 'the history print has the SAME header as the main-road print: pharmacy name, branch, cashier, closing time, title, and the «أرقام الوردية اللي اتقفلت الساعة HH:MM» line', !!HH && HH.head === HA1.head && HH.h1 === HA1.h1 && HH.p === HA1.p && /اتقفلت الساعة \d\d:\d\d/.test(HH.p || ''), { HA1, HH });
const noWhy = a => a.filter(x => !/^سبب الفرق \|/.test(x)); /* the reason was written AFTER the main-road print — the only legitimate difference */
const sameBody = JSON.stringify(noWhy(BH)) === JSON.stringify(noWhy(BA1));
M('body rows main/history', { main: BA1.length, hist: BH.length });
K(6, 'one Z document: the history print\'s body rows equal the main-road print\'s (' + BA1.length + ' rows)', sameBody, sameBody ? '' : { onlyMain: BA1.filter(x => !BH.includes(x)).slice(0, 6), onlyHist: BH.filter(x => !BA1.includes(x)).slice(0, 6) });
K(4, 'history reprint (3rd print of closing 1): «طُبع» with the first time + a new «أعيدت طباعته»', SH.length === 2 && SH[0].l === 'طُبع' && SH[0].v.includes(hhmm(first3)) && SH[1].l === 'أعيدت طباعته', SH);
await page.keyboard.press('Escape'); await sleep(600);

/* ---------- zero difference reads «الفرق 0.00» ---------- */
await ev(`window.__nxK && window.__nxK.lock && window.__nxK.lock(); return 1`); await sleep(500);
await openNew('منى علي', 20); await sleep(800); await unlockAs('هاني فتحي');
const expC = await ev(`return Number(window.novaDrawerExpected().expected)`);
await page.locator('#novaShiftCount').fill(String(expC)); await sleep(500); await page.locator('#novaShiftDo').click(); await sleep(800); if (await page.locator('#nxShConfirm [data-ok]').count()) await page.locator('#nxShConfirm [data-ok]').click(); await sleep(1500);
await unlockAs('هاني فتحي'); await histOpen();
const h0 = await ev(`const e=document.getElementById('nxHistList'); return e? e.textContent.replace(/\\s+/g,' '):''`);
K(6, 'history: a zero-difference closing reads «الفرق 0.00» (spaced, unsigned)', /الفرق 0\.00/.test(h0) && !/الفرق [+−]0\.00/.test(h0), h0.slice(0, 260));
await page.keyboard.press('Escape'); await sleep(500);

/* ---------- item 7: the preview-only parameter ---------- */
const keys = ['nova-rx-shift-v1', 'nova-rx-shift-closings-v1'];
const snapKeys = () => ev(`return arg.map(k=>localStorage.getItem(k))`, keys);
await page.goto(BASE + 'index.html'); await sleep(2500); const before = await snapKeys();
await page.goto(BASE + 'index.html?demo-old-shift=1'); await sleep(3800); const u7 = page.url();
const st7 = await lsj('nova-rx-shift-v1'); const age7 = Date.now() - Number(st7.openedAt);
await tapNav('shift'); await sleep(1200);
await ev(`const e=document.querySelector('[data-age]'); if(e) e.scrollIntoView({block:'center',behavior:'instant'}); return 1`); await sleep(500);
const nD = await ev(`const e=document.querySelector('[data-age]'); if(!e) return null; const b=e.querySelector('[data-age-go]'); const r=e.getBoundingClientRect(), br=b&&b.getBoundingClientRect(); return {txt:e.innerText.replace(/\\s+/g,' ').trim(), vis:r.width>0&&r.height>0, btnH:br?Math.round(br.height):0}`); await shot('7-demo-notice'); M('demo notice', nD);
K(7, '?demo-old-shift=1: the page lands on the shift screen with the parameter gone from the address (' + u7.replace(BASE, '') + '), the open shift is 13 h 01 min old, and the notice is there with the cashier name and a ≥44 px button', !/demo-old-shift/.test(u7) && Math.abs(age7 - (13 * 36e5 + 6e4)) < 60000 && !!nD && nD.vis && /الوردية مفتوحة من 13 ساعة/.test(nD.txt) && nD.btnH >= 44 && nD.txt.includes(st7.cashier || 'كاشير المعاينة'), { u7, age7, nD });
await page.goto(BASE + 'index.html?demo-old-shift=0'); await sleep(3500); const after0 = await snapKeys();
K(7, '?demo-old-shift=0 puts back EXACTLY what the browser held before (the two shift keys, byte for byte) and the notice is gone', JSON.stringify(after0) === JSON.stringify(before) && !/demo-old-shift/.test(page.url()) && (await page.locator('[data-age]').count()) === 0, { same: JSON.stringify(after0) === JSON.stringify(before) });
await page.goto(BASE + 'index.html'); await sleep(3000); const plain = await snapKeys(); const bak = await ev(`return localStorage.getItem('nova-rx-demo-old-shift-bak')`);
K(7, 'without the parameter nothing changes: a plain visit leaves the keys untouched and no backup key exists', JSON.stringify(plain) === JSON.stringify(before) && bak === null, { bak });
console.log(errors.length ? 'PAGE ERRORS ' + JSON.stringify(errors.slice(0, 5)) : 'no page errors');
console.log(fails ? `FAILS ${fails} (passes ${passes})` : `ALL PASS ${passes}`);
await browser.close();
process.exit(fails ? 1 : 0);
