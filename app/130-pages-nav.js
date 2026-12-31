

(function(){
 const _gi=id=>document.getElementById(id); const nav=document.querySelector('.nova-nav'),view=document.getElementById('novaPageView'),pos=document.querySelector('.pos-root');
 const tabs=[...document.querySelectorAll('.nova-tab')];
 /* Q21-2: «الوردية» and a single tool are views of the reports/stock page. Cards that wait for '.nova-tab.active[data-page=reports|products]' still find one: a hidden host marker (after the real tabs). */
 const hosts={};['reports','products'].forEach(p=>{const h=document.createElement('span');h.className='nova-hostmark';h.dataset.page=p;h.hidden=true;h.setAttribute('aria-hidden','true');nav.appendChild(h);hosts[p]=h});
 const data=()=>window.NOVA_DEMO||{products:[],customers:[]};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const tr=(ar,en)=>localStorage.getItem('nova-rx-language')==='en'?en:ar;
 const _OV='position:fixed;inset:0;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;z-index:9999;font-family:Cairo,sans-serif',_OV6='position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px',_RS='display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #2a3139',_INP='background:#0b0e11;color:#e8eef3;border:1px solid #2a3139;border-radius:8px',_DH='margin:0 0 12px;font-size:18px;padding-inline-start:52px;min-height:44px;box-sizing:border-box',_FL8='display:flex;gap:8px;margin-top:8px',_MH4='min-height:44px;min-width:44px',_MHS='min-height:44px;margin-inline-start:8px',_FX1='flex:1;padding:6px 8px;border-radius:8px;text-align:center;font-weight:700;background:#1e262e',_DLG='background:#14181d;border:1px solid #2a3139;border-radius:12px;padding:20px;max-height:90vh;overflow:auto;color:#e8eef3;position:relative;',_DX=s=>'<button type="button" class="nova-dlg-x" aria-label="'+(s||'إغلاق')+'" data-dlg-close>✕</button>',_rest=r=>{if(!r)return;const tok=window.__novaRowFillTok,items=r.items,tbId=r.tbId||'novaRows';let i=0;const idle=window.requestIdleCallback||(f=>setTimeout(()=>f({timeRemaining:()=>8}),16)),step=()=>{if(tok!==window.__novaRowFillTok)return;const tb=_gi(tbId);if(!tb)return;const t0=performance.now();do{tb.insertAdjacentHTML('beforeend',items.slice(i,i+15).map(r.fn).join(''));i+=15}while(i<items.length&&performance.now()-t0<12);if(i<items.length)idle(step,{timeout:200});else tb.setAttribute('data-rows-complete','1')};idle(step,{timeout:200})};
 const money=n=>(Number(n)||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+(localStorage.getItem('nova-rx-language')==='en'?' EGP':' ج.م');
 const saleDisc=window.novaSaleDisc=x=>(Number(x.discount)||0)+(x.lines||[]).reduce((b,l)=>b+(Number(l.discount)||0),0);
 const invoiceCode=value=>String(value??'').trim().replace(/^\*|\*$/g,'').replace(/[٠-٩۰-۹]/g,d=>String(d.charCodeAt(0)-(d<'۰'?0x660:0x6f0))).toUpperCase();

 const invoiceKey=value=>{const c=invoiceCode(value),m=/^S-?0*(\d+)$/.exec(c);return m?'S-'+(m[1]||'0'):c};
 const invoicePhone=value=>invoiceCode(value).replace(/[^0-9]/g,'');
 const payLbl=m=>m==='cash'?tr('نقدي','Cash'):m==='credit'?tr('آجل','Credit'):m==='mixed'?tr('مشترك','Mixed'):m==='card'?tr('بطاقة','Card'):m==='wallet'?tr('محفظة موبايل','Mobile wallet'):m==='instapay'?tr('إنستاباي','InstaPay'):m==='fawry'?tr('فوري','Fawry'):'—';
 const RET_REASONS=[['رجوع العميل',tr('رجوع العميل','Customer return')],['عيب/تالف',tr('صنف تالف','Damaged item')],['خطأ في الصرف',tr('خطأ في البيع','Sale mistake')],['انتهاء صلاحية',tr('منتهي الصلاحية','Expired')]];
 const retCat=t=>{const k=String(t||'').trim();const h=RET_REASONS.find(r=>r.includes(k));return h?h[0]:'__other'};
 const retHistory=(sid,saleLines,rsList)=>{const rs=rsList||(window.novaSales?window.novaSales.returns():[]).filter(r=>r.saleId===sid);if(!rs.length)return '';return '<details class="nova-ret-history" data-ret-history="'+esc(sid)+'" style="margin-top:6px"><summary style="cursor:pointer;min-height:32px" title="'+tr('سجل المرتجعات','Return history')+'">'+tr('السجل','History')+' ('+rs.length+')</summary><div style="overflow:auto">'+rs.map(r=>'<div data-ret-entry style="padding:6px 0;border-top:1px solid #2a3139;font-size:13px;line-height:1.7"><div><span dir="ltr">'+esc(window.NovaFmt.formatDateTime(r.at))+'</span>'+(r.kind==='cancel'?' <b>'+tr('إلغاء','Void')+'</b>':'')+'</div><div data-ret-items>'+r.lines.map(l=>{const sl=saleLines&&saleLines[l.idx];return esc((l.name||(sl&&sl.name)||'')+' ×'+l.qty)}).join('، ')+'</div><div>'+tr('المبلغ','Amount')+': <b>'+money(r.amount)+'</b> — '+tr('طريقة الرد','Refund method')+': <span data-ret-method>'+esc(payLbl(r.method))+'</span></div><div>'+tr('السبب','Reason')+': <span data-ret-reason>'+esc(r.reason||'—')+'</span></div></div>').join('')+'</div></details>'};
 const head=(title,subtitle,search=false)=>'<div class="nova-page-header"><div><h1>'+title+'</h1><p>'+subtitle+'</p></div>'+(search?'<input class="nova-page-search" id="novaFilter" placeholder="بحث بالاسم أو الرقم أو الباركود" aria-label="بحث في الصفحة">':'')+'</div>';
 const kpi=(label,val)=>'<div class="nova-kpi"><small>'+label+'</small><strong>'+val+'</strong></div>';
 const expInfo=p=>{try{const L=window.novaStock.hasLots(p)?window.novaStock.lots(p).filter(l=>l.onHand>0&&!l.unknownExpiry):[];if(!L.length)return null;const n=L[0],d=n.daysLeft;return{lots:L.length,expiry:n.expiry,days:d,st:d<0?'expired':d<=30?'d30':d<=90?'d90':'ok'};}catch(_){return null;}};
 const expBadge=p=>{const e=expInfo(p);if(!e)return '<td class="pc-exp" data-label="أقرب صلاحية"><span class="nova-muted">—</span></td>';const t={expired:'منتهي',d30:'ينتهي خلال '+e.days+' يوم',d90:'قريب الانتهاء ('+e.days+' يوم)',ok:'ساري'}[e.st];return '<td class="pc-exp" data-label="أقرب صلاحية" data-exp-state="'+e.st+'"><span dir="ltr" class="nova-exp-date" title="'+t+'">'+esc(/^(\d{4})-(\d{2})/.test(String(e.expiry))?String(e.expiry).replace(/^(\d{4})-(\d{2}).*/,'$2/$1'):e.expiry)+'</span> <span class="nova-exp-badge nova-exp-'+e.st+'" data-exp-badge="'+e.st+'">'+t+'</span> <span class="nova-muted" data-lot-count="'+e.lots+'">'+(e.lots===1?'تشغيلة':e.lots===2?'تشغيلتين':e.lots+(e.lots<=10?' تشغيلات':' تشغيلة'))+'</span></td>';};
 const nearKpi=ps=>!ps.some(p=>expInfo(p))?'':'<div class="nova-kpi" id="novaNearExpiryKpi"><small>قريب الانتهاء</small><strong>'+ps.filter(p=>{const e=expInfo(p);return e&&e.st!=='ok';}).length+'</strong></div>';
 const cards=(h,r)=>table(h,r).replace('<table class="nova-data-table">','<table class="nova-data-table nova-cards">');
 const table=(headers,rows)=>'<div class="nova-panel"><div class="nova-panel-title">البيانات التجريبية</div><div class="nova-tbl-scroll" style="overflow:auto"><table class="nova-data-table"><thead><tr>'+headers.map(x=>{const m=/data-sort="(\w+)" data-sort-dir="(\w+)"/.exec(x);return m?'<th aria-sort="'+({asc:'ascending',desc:'descending'}[m[2]]||'none')+'">'+x+'</th>':'<th>'+x+'</th>'}).join('')+'</tr></thead><tbody id="novaRows">'+rows+'</tbody></table></div>'+(rows?'':'<div class="nova-empty" role="status">لا توجد نتائج مطابقة</div>')+'</div>';
 const rows=(items,fn)=>items.map(fn).join('');

 const ledger=()=>window.NovaCredit?window.NovaCredit.createCreditLedger(localStorage,'nova.credit'):null;
 const debtOf=id=>{try{const l=ledger();return l?l.balance(String(id)):0}catch(e){return 0}};
 /* R118 (Nova, accounts cashier): every sum paid on the accounts screens (customer debt, supplier, drawer expense) can be taken back in ONE press — a «تراجع» button on the success toast AND Ctrl+Z, which keeps working after the toast is gone (30 min). The activity log keeps the payment and an opposite line for the undo; nothing is edited silently. */
 /* R118 (Nova): a phone number held by two customers is never resolved silently */
 const phoneKeyOf=c=>{let d=String(c&&c.phone!=null?c.phone:'').replace(/[٠-٩]/g,x=>x.charCodeAt(0)-0x660).replace(/[۰-۹]/g,x=>x.charCodeAt(0)-0x6f0).replace(/[^0-9]/g,'').replace(/^00/,'');if(d.length>=11&&d.startsWith('20'))d=d.slice(2);return d.replace(/^0+/,'')}; /* R120: the same number written +20…, 0020…, Arabic digits or with spaces is the same number (imported data) */
 const phShow=p=>{const k=phoneKeyOf({phone:p});return /^1[0125]\d{8}$/.test(k)?'0'+k:String(p==null?'':p)}; /* R126 (Nova 5): ONE written form for every Egyptian mobile on screen (leading 0, 11 digits) */
 const phoneHolders=c=>{const k=phoneKeyOf(c);return k&&k.length>=9?data().customers.filter(x=>phoneKeyOf(x)===k):[]};
 const dupNote=c=>{const h=c?phoneHolders(c).filter(x=>String(x.id)!==String(c.id)):[];return h.length?'<div class="nova-pay-dup" role="note">'+tr('تنبيه: نفس رقم الهاتف مسجّل أيضًا على ','Warning: the same phone number is also on ')+esc(h.map(x=>x.name).join('، '))+tr(' — اتأكد إنك بتسدد للعميل الصحيح.',' — make sure you are paying the right customer.')+'</div>':''};
 /* R128: a restored (or new) row stays marked until the cashier presses / types / scrolls — the eye finds it, the focus ring stays on its button */
 window.novaMarkCust=function(id){const q='#novaPageView tr[data-cust-row="'+String(id).replace(/"/g,'')+'"]',E=['pointerdown','keydown','wheel'];let on=1;const iv=setInterval(()=>{const r=on&&document.querySelector(q);r&&r.classList.add('nx-newrow')},150),off=()=>{on=0;clearInterval(iv);const r=document.querySelector(q);r&&r.classList.remove('nx-newrow');E.forEach(k=>removeEventListener(k,off,true))};setTimeout(()=>E.forEach(k=>addEventListener(k,off,true)),500);setTimeout(off,300000)};
 window.novaAccUndo=(function(){
  /* R123 (Nova 4): the undo history keeps the last 100 actions for 30 minutes; when Ctrl+Z reaches its end it SAYS so (how many it undid, and how many older ones are out of reach and why) instead of stopping silently */
  const TTL=30*60*1000,MAX=100,ST=[];let tEl=null,tT=0,busy=false,gone=0,aged=0,did=0;
  const live=()=>{const n=Date.now();for(let i=ST.length-1;i>=0;i--)if(n-ST[i].at>TTL){ST.splice(i,1);aged++}return ST};
  const K=()=>window.__nxK;
  const logLine=(kind,o)=>{try{if(K()&&K().ev)K().ev(kind,Object.assign({scope:'customers'},o||{}))}catch(e){}};
  const hide=()=>{clearTimeout(tT);if(tEl){tEl.remove();tEl=null}};
  function toast(text,withUndo,err){
   hide();const el=document.createElement('div');el.id='nxAccToast';el.setAttribute('role',err?'alert':'status');el.dir=tr('rtl','ltr');if(err)el.className='is-err';
   el.innerHTML='<span class="nx-at-t" dir="auto"></span>'+(withUndo?'<button type="button" class="nx-at-undo" data-acc-undo>'+tr('تراجع','Undo')+' <small dir="ltr">Ctrl+Z</small></button>':'')+'<button type="button" class="nx-at-x" data-acc-x aria-label="'+tr('إغلاق','Close')+'">✕</button>';
   el.querySelector('.nx-at-t').textContent=text;document.body.appendChild(el);tEl=el;
   /* R124 (Nova 5): the toast starts just right of the approval badge, however wide the badge is (long approver name, renew button) — it can never clip the badge text */
   try{const ch=document.getElementById('nxScopeChip');if(ch&&ch.getClientRects().length&&/^(customers|reports)$/.test(document.body.dataset.activePage||'')){const r=ch.getBoundingClientRect();if(r.top>innerHeight-130){const L=Math.max(484,Math.round(r.right+12));el.style.setProperty('left',L+'px','important');el.style.setProperty('right','auto','important');el.style.setProperty('max-width',Math.max(320,Math.min(760,innerWidth-L-294))+'px','important')}}}catch(e){}
   el.addEventListener('click',e=>{if(e.target.closest('[data-acc-undo]'))run();else if(e.target.closest('[data-acc-x]'))hide()});
   tT=setTimeout(hide,withUndo?20000:7000);
  }
  /* e = {text: success line (names the person/supplier and the sum), undo: ()=>({text, log:{kind,item,amount,chg}}) } */
  function push(e){live();e.at=Date.now();ST.push(e);if(ST.length>MAX){ST.shift();gone++}did=0;toast(e.text,true);if(e.undoFocus)focusUndo()}
  /* R126 (Nova 1/7): after a cancel / delete the keyboard lands on the toast's own «تراجع» (safe, named) — never on another row's destructive button, never lost to the search box */
  function focusUndo(){window.__nxUndoFocusUntil=Date.now()+1800;[0,60,160,320,600,1000,1500].forEach(ms=>setTimeout(()=>{const b=document.querySelector('#nxAccToast [data-acc-undo]');if(!b)return;const ae=document.activeElement;if(ae===b)return;if(document.querySelector('.nsa-dialog,#novaDelDup,#novaCustDetail,#novaPayDebt,#novaSaleApproval,#novaCustImpModal'))return;if(ae&&ae!==document.body&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)&&ae.id!=='novaFilter'&&ae.id!=='nsaSupSearch'&&ae.value)return;try{b.focus({preventScroll:true})}catch(x){b.focus()}},ms))}
  /* R124 (Nova 7): after an undo the keyboard goes back to the restored row's own opener button (same rule as Esc), not to the search field */
  function focusBack(sel){
   if(!sel)return;const go=()=>{try{const el=[].slice.call(document.querySelectorAll(sel)).filter(x=>x.getClientRects().length)[0];if(el&&document.activeElement!==el){el.focus();try{el.scrollIntoView({block:'nearest',inline:'nearest'})}catch(z){}}rv(el);if(el){el.setAttribute('data-nx-refocus','');if(!el.__nxRf){el.__nxRf=1;el.addEventListener('blur',()=>el.removeAttribute('data-nx-refocus'))}}return !!el}catch(x){return false}};
   /* R127: in the customers list the sticky header and the late row fill hide an end-of-list row by a few px — keep it inside the list box for a moment */
   const rv=el=>{const sc=el&&el.closest('.nova-tbl-scroll');if(!sc)return;const q=sc.getBoundingClientRect(),r=el.getBoundingClientRect();if(r.bottom>q.bottom-2)sc.scrollTop+=r.bottom-q.bottom+8};
   [700,1500].forEach(ms=>setTimeout(()=>{const e=document.activeElement;e&&e.hasAttribute('data-nx-refocus')&&rv(e)},ms));
   let ok=go();setTimeout(()=>{ok=go()||ok},90);setTimeout(()=>{const a=document.activeElement;if(!a||a===document.body||a.id==='novaFilter'||a.id==='nsaSupSearch')ok=go()||ok},260);
   /* the restored row is not on screen (a filter hides it): the keyboard goes to the section title, never to another row's button */
   setTimeout(()=>{if(ok)return;const h=document.querySelector('#novaExpensesSection .nsa-title,#novaSupplierAccountsSection .nsa-title,#novaPageView .nx-top h1,#novaPageView h1,#novaPageView h2');if(h){h.setAttribute('tabindex','-1');try{h.focus({preventScroll:true})}catch(x){h.focus()}}},420);
  }
  function run(){
   if(busy)return false;const e=live().pop();if(!e){const out=gone+aged;toast(did||out?tr('وصلت لآخر عملية تتراجع'+(did?' (اتراجع عن '+did+')':'')+'.'+(out?' فاضل '+out+' عملية أقدم برّه الحد'+(aged?' (أكتر من 30 دقيقة'+(gone?'، أو فوق آخر 100 عملية':'')+')':' (فوق آخر 100 عملية)')+' — دي مش بتتراجع من هنا؛ عدّلها يدويًا.':' مفيش حاجة تانية في الجلسة.'),'You reached the last action that can be undone'+(did?' (undid '+did+')':'')+'.'+(out?' '+out+' older action(s) are out of reach ('+(aged?'older than 30 minutes':'')+(aged&&gone?' or ':'')+(gone?'beyond the last 100':'')+') and cannot be undone here; correct them by hand.':' Nothing else in this session.')):tr('مفيش حاجة تتراجع عنها دلوقتي.','Nothing to undo right now.'),false);return false}
   busy=true;try{const r=e.undo()||{};did++;focusBack(e.focus);if(e.mark)window.novaMarkCust(e.mark);if(r.log)logLine(r.log.kind,r.log);toast((r.text||tr('تم التراجع.','Undone.'))+(ST.length?' · '+tr('فاضل '+ST.length+' للتراجع','undo left: '+ST.length):''),false)}catch(err){ST.push(e);toast(tr('تعذّر التراجع: ','Could not undo: ')+(err&&err.message||err),false,true)}finally{busy=false}
   return true;
  }
  document.addEventListener('keydown',e=>{
   if(!(e.ctrlKey||e.metaKey)||e.shiftKey||e.altKey||!(e.code==='KeyZ'||String(e.key).toLowerCase()==='z'))return;
   const ap=document.body.dataset.activePage||'';if(!live().length&&!(did||gone||aged))return;if(ap!=='customers'&&ap!=='reports')return;
   if(document.getElementById('novaPayDebt')||document.querySelector('.nsa-dialog,#nxActLog,#novaSaleApproval'))return;
   const t=e.target;if(t&&/^(INPUT|TEXTAREA)$/.test(t.tagName)&&String(t.value||'').trim())return; /* Ctrl+Z inside a field with text undoes the typing */
   e.preventDefault();e.stopImmediatePropagation();run();
  },true);
  /* R119 (Nova 7): an undo toast lives its full 20 s — Escape (used to close windows) no longer takes it away; only its ✕ or the next toast does */
  return {push,run,toast,count:()=>live().length,lost:()=>gone+aged,peek:()=>live().slice(-1)[0]||null,log:logLine};
 })();
 window.novaDrawerExpected=function(opts){
  opts=opts||{};
  const nowMs=Number.isFinite(opts.nowMs)?opts.nowMs:Date.now();
  const d0=new Date(nowMs);
  const dayStart=new Date(d0.getFullYear(),d0.getMonth(),d0.getDate()).getTime();
  const dayEnd=dayStart+864e5;
  let st={};try{st=JSON.parse(localStorage.getItem('nova-rx-shift-v1')||'{}')||{}}catch(e){}
  const openedAt=Number(st.openedAt)||0,flt=Number(st.float);
  const shiftFloat=Number.isFinite(flt)?flt:0;
  let lastCloseAt=0;try{const cls=JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1')||'[]');if(Array.isArray(cls)&&cls.length)lastCloseAt=Number(cls[cls.length-1].at)||0}catch(e){}
  const closedAt=Math.max(Number(st.closedAt)||0,lastCloseAt);
  const isOpen=openedAt>0&&!(closedAt>=openedAt);
  const from=isOpen?openedAt:dayStart;
  const inWin=ms=>Number.isFinite(ms)&&(isOpen?(ms>=openedAt):(ms>=dayStart&&ms<dayEnd));
  const toMs=v=>{if(typeof v==='number')return Number.isFinite(v)?v:NaN;if(typeof v==='string'&&v){const n=Number(v);if(Number.isFinite(n)&&n>1e11)return n;const p=Date.parse(v);return Number.isFinite(p)?p:NaN}return NaN};
  const hasSales=!!(window.novaSales&&typeof window.novaSales.list==='function');
  const sales=Array.isArray(opts.sales)?opts.sales:(hasSales?(window.novaSales.uiList?window.novaSales.uiList(from):window.novaSales.list()):[]);
  const rets=Array.isArray(opts.returns)?opts.returns:(window.novaSales?(window.novaSales.uiReturns?window.novaSales.uiReturns():window.novaSales.returns()):[]);
  let salesById=null;
  const getById=()=>{if(salesById)return salesById;salesById=Object.create(null);for(let i=0;i<sales.length;i++){const s=sales[i];if(s&&s.id!=null)salesById[String(s.id)]=s}return salesById};
  let cashSales=0,cardSales=0,walletSales=0,count=0,vat=0;
  for(let i=0;i<sales.length;i++){
   const x=sales[i];if(!x||!inWin(toMs(x.at)))continue;count++;vat+=Number(x.vat)||0;
   if(Array.isArray(x.tenders)&&x.tenders.length){
    for(let j=0;j<x.tenders.length;j++){const t=x.tenders[j];if(!t)continue;const a=Number(t.amount)||0;if(t.method==='cash')cashSales+=a;else if(t.method==='card')cardSales+=a;else if(t.method==='wallet'||t.method==='instapay'||t.method==='fawry')walletSales+=a}
   }else{
    const a=Number(x.total)||0;
    if(x.payment==='cash')cashSales+=a;else if(x.payment==='card')cardSales+=a;else if(x.payment==='wallet'||x.payment==='instapay'||x.payment==='fawry')walletSales+=a;
   }
  }
  let cashReturns=0;
  for(let i=0;i<rets.length;i++){
   const r=rets[i];if(!r)continue;
   const linked=(r.at===undefined||!r.method)&&r.saleId!=null?getById()[String(r.saleId)]:null;
   const rAt=toMs(r.at!==undefined?r.at:(linked?linked.at:NaN));
   if(!inWin(rAt))continue;
   if(Array.isArray(r.tenders)&&r.tenders.length){for(let j=0;j<r.tenders.length;j++){const t=r.tenders[j];if(t&&t.method==='cash')cashReturns+=Number(t.amount)||0}}else if(r.method==='cash'||(!r.method&&linked&&linked.payment==='cash'))cashReturns+=Number(r.amount)||0;
  }
  let cashDebt=0;
  try{const lg=JSON.parse(localStorage.getItem('nova.credit')||'null');if(lg&&Array.isArray(lg.moves)){const rv=new Set();for(let i=0;i<lg.moves.length;i++){const m=lg.moves[i];if(m&&m.type==='reversal'&&m.target)rv.add(m.target)}for(let i=0;i<lg.moves.length;i++){const m=lg.moves[i];if(m&&m.type==='collection'&&!rv.has(m.id)&&inWin(toMs(m.at)))cashDebt+=m.parts?(Number(m.parts.cash)||0):(m.method||'cash')==='cash'?(Number(m.cents)||0)/100:0}}}catch(e){}
  let cashOut=0,hasCashOut=false;
  try{const rawCo=localStorage.getItem('nova-rx-cash-out-v1'),co=rawCo?JSON.parse(rawCo):null;if(Array.isArray(co)){hasCashOut=true;for(let i=0;i<co.length;i++){const x=co[i];if(!x||!inWin(toMs(x.at)))continue;const a=Number(x.amount);if(Number.isFinite(a)&&a>0)cashOut+=Math.round(a*100)}cashOut/=100}}catch(e){}
  let vaultOut=0,hasVaultOut=false;
  try{const rawVm=localStorage.getItem('nova-rx-vault-moves-v1'),vm=rawVm?JSON.parse(rawVm):null;if(Array.isArray(vm)){hasVaultOut=true;for(let i=0;i<vm.length;i++){const m=vm[i];if(!m||m.type!=='drawer_in'||!inWin(toMs(m.at)))continue;const vc=(typeof m.amountCents==='number'&&Number.isFinite(m.amountCents))?Math.max(0,Math.round(m.amountCents)):Math.max(0,Math.round((Number(m.amount)||0)*100));vaultOut+=vc}vaultOut/=100}}catch(e){}
  const drawer=cashSales-cashReturns;
  const expected=Math.round((shiftFloat+drawer+cashDebt-cashOut-vaultOut)*100)/100;
  return {isOpen,openedAt,from,float:shiftFloat,count,vat:Math.round(vat*100)/100,cashSales,cardSales,walletSales,cashReturns,cashDebt,cashOut,vaultOut,drawer,expected,available:hasSales||hasCashOut||hasVaultOut};
 };
 window.novaWantCard=function(id){
  var b=typeof document!=='undefined'&&document.body,d=b&&b.dataset;if(!d)return false;
  var vw=d.novaView||'';
  if(vw==='shift')return id==='novaShiftClose'||id==='novaShiftExpBar';
  if(/^tool:/.test(vw))return vw.slice(5).split('+').indexOf(id)>=0;
  if(d.activePage!=='reports')return false;
  var v=_gi('novaPageView');
  var sec=(v&&v.dataset&&v.dataset.rsec)||window.__novaRepSec||'sum';
  if(sec==='export')sec='sales';
  var map={novaProfitSlow:'profit',novaExpensesSection:'exp',novaSupplierAccountsSection:'sup',novaIncomeCard:'inc',novaPharmacySwaps:'swap',novaExcelExport:'sales'};
  return !!map[id]&&sec===map[id];
 };

 function dlgA11y(ov,close0,focusEl){
  const prev=document.activeElement,ob=document.body.style.overflow;document.body.style.overflow='hidden';
  const fs=()=>[...ov.querySelectorAll('button,input,select,summary,a[href],[tabindex]:not([tabindex="-1"])')].filter(e=>!e.disabled&&e.offsetParent!==null);
  const tab=e=>{if(e.key!=='Tab')return;const f=fs();if(!f.length)return;const a=document.activeElement,i=f.indexOf(a);if(e.shiftKey&&(i<=0)){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&(i===f.length-1||i<0)){e.preventDefault();f[0].focus()}};
  document.addEventListener('keydown',tab,true);
  return ()=>{document.removeEventListener('keydown',tab,true);document.body.style.overflow=ob;ov.remove();try{if(prev&&prev.isConnected)prev.focus()}catch(e){}};
 }
 function openPayDebt(id){
  const bal=debtOf(id);if(!(bal>0))return;const c=data().customers.find(x=>String(x.id)===String(id));const opener=document.activeElement; /* R123: Esc / close gives the keyboard back to the button that opened it (the row's «سداد»; when it was opened from «تفاصيل», that row's button) */
  const ov=document.createElement('div');ov.id='novaPayDebt';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','novaPayTitle');ov.dir='rtl';
  ov.style.cssText=_OV;
  ov.innerHTML='<div style="max-width:94vw;box-sizing:border-box;background:#14181d;border:1px solid #2a3139;border-radius:var(--r-2);padding:20px;min-width:300px;color:#e8eef3;position:relative"><button type="button" class="nova-dlg-x" aria-label="إغلاق" data-dlg-close>✕</button><h2 id="novaPayTitle" style="'+(_DH)+'">سداد مديونية — '+esc(c?c.name:id)+'</h2>'+dupNote(c)+'<label for="novaPayAmt" style="display:block;margin-bottom:6px">المبلغ</label><input id="novaPayAmt" aria-describedby="novaPayErr novaPayPreview" type="number" min="0.01" step="0.01" value="'+bal+'" style="width:100%;min-height:44px;padding:0 10px;background:#0b0e11;color:inherit;border:1px solid #2a3139;border-radius:8px;box-sizing:border-box"><div style="'+(_FL8)+'" role="group" aria-label="'+tr('اختيار المبلغ','Amount shortcut')+'"><button type="button" class="btn btn-secondary nova-return-btn" data-pay-chip="half" aria-pressed="false" style="min-height:44px;flex:1">نصف</button><button type="button" class="btn btn-secondary nova-return-btn" data-pay-chip="all" aria-pressed="true" style="min-height:44px;flex:1">الكل</button></div><div id="novaPayPreview" aria-live="polite" style="margin-top:8px;color:#9fb0bf"></div><label for="novaPayMethod" style="display:block;margin:10px 0 6px">طريقة الدفع</label><select id="novaPayMethod" style="width:100%;min-height:44px;background:#0b0e11;color:inherit;border:1px solid #2a3139;border-radius:8px"><option value="cash" selected>نقدي</option><option value="card">بطاقة</option></select><div id="novaPayErr" role="alert" style="color:#ff5d5d;min-height:20px;margin-top:6px"></div><div style="'+(_FL8)+'"><button type="button" id="novaPayOk" class="btn btn-primary nova-return-btn" style="min-height:44px;flex:1">تأكيد السداد</button></div></div>';
  document.body.appendChild(ov);const amt=ov.querySelector('#novaPayAmt');
  let rel=dlgA11y(ov);const close=()=>{rel();document.removeEventListener('keydown',key,true);const f=_gi('novaFilter'),pg=document.body.dataset.activePage,sid=String(id).replace(/"/g,'');const back=(opener&&opener!==document.body&&document.contains(opener)&&opener.closest&&!opener.closest('#novaCustDetail')&&opener)||document.querySelector('[data-pay-debt="'+sid+'"]')||document.querySelector('[data-cust-detail="'+sid+'"]');if(back&&back.focus){try{back.focus({preventScroll:true})}catch(e){back.focus()}}else if(f&&pg==='customers'){try{f.focus({preventScroll:true})}catch(e){f.focus()}} /* R123 (Nova 2): back to the opener (R119 sent it to the search) */};
  const errEl=ov.querySelector('#novaPayErr'),pv=ov.querySelector('#novaPayPreview');
  const check=()=>{const v=Number(amt.value);let m='';if(!(v>0)||amt.value==='')m='مبلغ غير صحيح';else if(v>bal+1e-9)m='المبلغ أكبر من المديونية';if(m){amt.setAttribute('aria-invalid','true');errEl.textContent=m;pv.textContent=''}else{amt.removeAttribute('aria-invalid');errEl.textContent='';pv.textContent='المتبقي بعد السداد: '+money(Math.round((bal-v)*100)/100)}return !m};
  amt.addEventListener('input',check);check();amt.focus();amt.select();
  let paid=false,sel='all';
  const okBtn=ov.querySelector('#novaPayOk'),chipEls=[...ov.querySelectorAll('[data-pay-chip]')];
  const paintSel=()=>chipEls.forEach(ch=>{const on=ch.getAttribute('data-pay-chip')===sel;ch.setAttribute('aria-pressed',on?'true':'false');ch.classList.toggle('is-on',on)});paintSel();
  amt.addEventListener('input',()=>{sel='';paintSel()}); /* R118: a typed sum switches the shortcut off at once */
  const ok=()=>{if(paid)return;if(!check()){amt.focus();return}try{const v=Number(amt.value),pid='pay-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),nm=c?c.name:String(id);const r=ledger().collect({id:pid,customerId:String(id),amount:v,method:ov.querySelector('#novaPayMethod').value});paid=true;if(okBtn)okBtn.disabled=true;close();
   window.novaAccUndo.log('cpay',{item:tr('سداد من ','Payment from ')+nm+' ('+r.receiptNo+')',amount:r.amount,chg:tr('المتبقي ','Remaining ')+money(r.balanceAfter)});
   window.novaAccUndo.push({focus:'[data-pay-debt="'+String(id).replace(/"/g,'')+'"],[data-cust-detail="'+String(id).replace(/"/g,'')+'"]',text:tr('تم سداد ','Paid ')+money(r.amount)+tr(' من ',' by ')+nm+tr(' — المتبقي ',' — remaining ')+money(r.balanceAfter),undo:()=>{const l=ledger();l.reverse('co-'+pid,'تراجع من شاشة الحسابات');const nowBal=l.balance(String(id));const f=_gi('novaFilter');if(document.body.dataset.activePage==='customers')render('customers',f?f.value:'');return {text:tr('اتراجع عن سداد ','Undone: payment of ')+money(r.amount)+tr(' من ',' from ')+nm+tr(' — الدين رجع ',' — the debt is back to ')+money(nowBal),log:{kind:'cpayundo',item:tr('تراجع عن سداد ','Undo payment ')+nm+' ('+r.receiptNo+')',amount:r.amount,chg:tr('الدين رجع ','Debt back to ')+money(nowBal)}}}});
   const f=_gi('novaFilter');render('customers',f?f.value:'');}catch(e){amt.setAttribute('aria-invalid','true');errEl.textContent=e.code==='exceeds-balance'?'المبلغ أكبر من المديونية':'مبلغ غير صحيح'}};
  function key(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}else if(e.key==='Enter'){e.preventDefault();e.stopPropagation();if(!e.repeat)ok()}}
  document.addEventListener('keydown',key,true);ov.querySelector('#novaPayOk').addEventListener('click',ok);chipEls.forEach(ch=>ch.addEventListener('click',()=>{sel=ch.getAttribute('data-pay-chip');amt.value=sel==='half'?String(Math.round(bal*100/2)/100):String(bal);check();paintSel();amt.focus();amt.select()}));ov.querySelector('[data-dlg-close]').addEventListener('click',close);ov.addEventListener('mousedown',e=>{if(e.target===ov)close()});
 }
 document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pay-debt]');if(b)openPayDebt(b.getAttribute('data-pay-debt'))});

 /* R127 (Nova 3): a new customer lands at the list end — the list goes to his row, marks it for a moment and focuses his «تفاصيل»; the search / filter in force is kept, and if it hides him the toast says so */
 function revealNewCust(c){
  const sid=String(c.id).replace(/"/g,''),nm=c.name,tw=m=>window.novaToast&&window.novaToast(m);let n=0;
  const tick=()=>{n++;const r=document.querySelector('#novaPageView tr[data-cust-row="'+sid+'"]');
   if(r){const sc=r.closest('.nova-tbl-scroll');if(sc){const th=sc.querySelector('th'),hh=th?th.getBoundingClientRect().height:0,q=sc.getBoundingClientRect(),rr=r.getBoundingClientRect();sc.scrollTop+=rr.top-q.top-hh-Math.max(0,(q.height-hh-rr.height)/2)}
    const b=r.querySelector('[data-cust-detail]');if(b){b.focus({preventScroll:true});b.setAttribute('data-nx-refocus','');b.addEventListener('blur',()=>b.removeAttribute('data-nx-refocus'),{once:true})}
    r.classList.add('nx-newrow');setTimeout(()=>r.classList.remove('nx-newrow'),4000);tw(tr('تمت إضافة العميل\u00a0','Customer added\u00a0')+nm);return}
   if((!window.__novaRowRest&&n>6)||n>50){const f=_gi('novaFilter'),q=f&&f.value.trim(),cf=window.__novaCustFilter&&window.__novaCustFilter!=='all';tw(tr('اتحفظ العميل\u00a0','Customer\u00a0')+nm+tr('\u00a0لكنه مش ظاهر لأن '+(q?'البحث':'الفلتر')+' شغال'+(q&&cf?' والفلتر':'')+' — امسحه عشان تشوفه.',' was saved but is hidden by the active '+(q?'search':'filter')+'.'));return}
   setTimeout(tick,100)};
  tick();
 }
 function openCustAdd(){
  const old=_gi('novaCustAddDlg');if(old)old.remove();
  const ov=document.createElement('div');ov.id='novaCustAddDlg';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','novaCustAddT');ov.dir='rtl';
  ov.style.cssText=_OV;
  const inp='width:100%;box-sizing:border-box;min-height:44px;padding:8px 10px;background:#0d1014;border:1px solid #2a3139;border-radius:8px;color:#e8eef3;font:inherit';
  ov.innerHTML='<div style="max-width:94vw;box-sizing:border-box;'+_DLG+'width:min(400px,94vw)">'+_DX()+'<h2 id="novaCustAddT" style="'+(_DH)+'">إضافة عميل</h2>'
   +'<label for="novaCaName" style="display:block;margin-bottom:4px">الاسم (مطلوب)</label><input id="novaCaName" required autocomplete="name" aria-describedby="novaCaNameErr" style="'+inp+'"><div id="novaCaNameErr" role="alert" style="color:#ff8a8f;min-height:18px;font-size:13px"></div>'
   +'<label for="novaCaPhone" style="display:block;margin:8px 0 4px">رقم الهاتف (مطلوب)</label><p id="novaCaPhoneHelp" style="font-size:13px;color:#a7b3bd">من 9 إلى 15 رقمًا؛ الأرقام العربية مقبولة، ولا يمكن تكرار رقم مسجّل.</p><input id="novaCaPhone" required type="tel" inputmode="tel" dir="ltr" autocomplete="tel" aria-describedby="novaCaPhoneHelp novaCaPhoneErr" style="'+inp+';text-align:left"><div id="novaCaPhoneErr" role="alert" style="color:#ff8a8f;min-height:18px;font-size:13px"></div>'
   +'<label for="novaCaLimit" style="display:block;margin:8px 0 4px">حد الائتمان بالجنيه (اختياري)</label><p id="novaCaLimitHelp" style="font-size:13px;color:#a7b3bd">أقصى مديونية آجل للعميل؛ لو الفاتورة هتعدّيه البيع بيقف لحد موافقة مدير. الافتراضي صفر — أي حد ائتمان باعتماد صاحب.</p><input id="novaCaLimit" type="number" min="0" step="0.01" inputmode="decimal" dir="ltr" aria-describedby="novaCaLimitHelp novaCaLimitErr" style="'+inp+';text-align:left"><div id="novaCaLimitErr" role="alert" style="color:#ff8a8f;min-height:18px;font-size:13px"></div>'
   +'<div style="display:flex;gap:8px;margin-top:14px"><button type="button" class="btn btn-primary" id="novaCaOk" style="min-height:44px;flex:1">حفظ العميل</button><button type="button" class="btn btn-secondary nova-return-btn" id="novaCaCancel" style="min-height:44px;min-width:96px;padding:0 18px;flex:0 0 auto">إلغاء</button></div></div>';
  document.body.appendChild(ov);
  const nm=ov.querySelector('#novaCaName'),ph=ov.querySelector('#novaCaPhone'),ne=ov.querySelector('#novaCaNameErr'),pe=ov.querySelector('#novaCaPhoneErr');
  const rel=dlgA11y(ov);const close=()=>{rel();document.removeEventListener('keydown',key,true)};
  const digits=v=>String(v||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[^0-9]/g,'');
  const dup=()=>{const k=phoneKeyOf({phone:ph.value});return k.length>=9?data().customers.find(c=>phoneKeyOf(c)===k):null}; /* R122: the same normal form as the shared-number badge (no 0 / +20 / spaces) */
  const check=(strict)=>{let ok=true;const n=nm.value.trim(),p=digits(ph.value);
   if(!n){if(strict)ne.textContent='اكتب اسم العميل';nm.setAttribute('aria-invalid','true');ok=false}else{ne.textContent='';nm.removeAttribute('aria-invalid')}
   const d=dup();
   if(!p||p.length<9||p.length>15){if(strict||p)pe.textContent='رقم الهاتف من 9 إلى 15 رقمًا';ph.setAttribute('aria-invalid','true');ok=false}
   else if(d){pe.textContent='هذا الرقم مسجّل بالفعل للعميل: '+d.name;ph.setAttribute('aria-invalid','true');ok=false}
   else{pe.textContent='';ph.removeAttribute('aria-invalid')}
   return ok};
  nm.addEventListener('input',()=>{if(nm.value.trim())check(false)});ph.addEventListener('input',()=>check(false));
  const ok=()=>{if(!check(true)){(nm.getAttribute('aria-invalid')?nm:ph).focus();return}
   const lm=ov.querySelector('#novaCaLimit'),le=ov.querySelector('#novaCaLimitErr'),lv=lm.value.trim();
   if(lv!==''&&!(Number(lv)>=0)){le.textContent='حد الائتمان لازم يكون رقم صفر أو أكتر';lm.setAttribute('aria-invalid','true');lm.focus();return}le.textContent='';lm.removeAttribute('aria-invalid');
   const c={id:'DEMO-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),name:nm.value.trim(),phone:digits(ph.value),tier:'جديد',points:0,visits:0,pastInvoices:[]};
   const list=data().customers;list.push(c);
   try{localStorage.setItem('nova-rx-demo-customers-v1',JSON.stringify(list.filter(x=>String(x.id).startsWith('DEMO-'))))}catch(e){list.pop();pe.textContent='تعذر حفظ العميل على هذا المتصفح.';return}
   close();const f=_gi('novaFilter');window.__novaKeep=null;window.__novaLastRender=null;window.__nxUndoFocusUntil=Date.now()+3500;render('customers',f?f.value:'');
   revealNewCust(c);
   if(lv!=='')(window.novaCreditLimit?Promise.resolve():(window.novaLazy?window.novaLazy.load():Promise.resolve())).then(()=>window.novaCreditLimit.setLimit(c.id,lv,'إضافة العميل')).catch(()=>{if(typeof window.novaToast==='function')window.novaToast('العميل اتضاف لكن حد الائتمان ما اتحفظش (محتاج صلاحية مدير)')})};
  function key(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}else if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();e.stopPropagation();ok()}}
  document.addEventListener('keydown',key,true);
  ov.querySelector('#novaCaOk').addEventListener('click',ok);ov.querySelector('#novaCaCancel').addEventListener('click',close);ov.querySelector('[data-dlg-close]').addEventListener('click',close);ov.addEventListener('mousedown',e=>{if(e.target===ov)close()});
  nm.focus();
 }
 /* R121 (Nova 4): removing a customer that only exists because the number was imported twice. Only a customer with NO balance, NO ledger move, NO invoice, NO chronic list and NOT part of the base data can go; anything else says why. */
 const CUST_KEY='nova-rx-demo-customers-v1';
 const saveCusts=()=>{try{localStorage.setItem(CUST_KEY,JSON.stringify(data().customers.filter(x=>String(x.id).startsWith('DEMO-'))));return true}catch(e){return false}};
 const delCheck=c=>{const id=String(c.id);
  if(!/^DEMO-/.test(id))return{ok:false,why:tr('عميل من بيانات النظام الأساسية — مش بيتحذف من هنا.','A base-data customer — cannot be removed here.')};
  const dd=debtOf(id);if(Math.abs(dd)>0.004)return{ok:false,why:tr('عليه رصيد ','He has a balance of ')+money(dd)+tr(' — سدّده الأول.',' — settle it first.')};
  let mv=0;try{const l=ledger();mv=l?l.statement(id).length:0}catch(e){}
  if(mv)return{ok:false,why:tr('له '+mv+' حركة في حساب الآجل — مش بيتحذف.',mv+' ledger movement(s) — cannot be removed.')};
  let inv=0;try{inv=(window.novaSales&&window.novaSales.list?window.novaSales.list():[]).filter(x=>x&&String(x.customerId)===id).length}catch(e){}
  if(!inv&&Array.isArray(c.pastInvoices))inv=c.pastInvoices.length;
  if(inv)return{ok:false,why:tr('مرتبط بـ '+inv+' فاتورة — مش بيتحذف.','Linked to '+inv+' invoice(s) — cannot be removed.')};
  let ch=0;try{ch=window.novaChronic?window.novaChronic.list(c).length:0}catch(e){}
  if(ch)return{ok:false,why:tr('عنده أدوية مزمنة مسجلة — مش بيتحذف.','He has chronic medicines on file — cannot be removed.')};
  return{ok:true}};
 function openDelDup(c,after){
  const oth=phoneHolders(c).filter(x=>String(x.id)!==String(c.id)),dupe=oth.length>0; /* R123 (Nova 4): ANY customer that has nothing behind him can be removed (not only a duplicate) — same confirmation, same undo */
  const old=_gi('novaDelDup');if(old)old.remove();const prev=document.activeElement;
  const ov=document.createElement('div');ov.id='novaDelDup';ov.setAttribute('role','alertdialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','novaDelDupT');ov.dir='rtl';ov.style.cssText=_OV.replace('z-index:9999','z-index:100000');
  ov.innerHTML='<div style="'+_DLG+'width:min(460px,94vw)"><h2 id="novaDelDupT" style="margin:0 0 10px;font-size:18px">'+(dupe?tr('حذف العميل المكرر؟','Remove the duplicate customer?'):tr('حذف العميل؟','Remove the customer?'))+'</h2><p style="margin:0 0 8px;line-height:1.7">'+tr('هتحذف\u00a0','You are removing\u00a0')+'<b>'+esc(c.name)+'</b>\u00a0'+tr('(رقم\u00a0','(number\u00a0')+'<bdi dir="ltr">'+esc(phShow(c.phone))+'</bdi>)'+(dupe?'\u00a0'+tr('لأنه مكرر مع\u00a0','because it duplicates\u00a0')+oth.map(x=>'<b>'+esc(x.name)+'</b>').join('، '):'')+'.</p><p style="margin:0 0 14px;color:#9eacb9;font-size:14px">'+tr('رصيده صفر ومالوش حركات ولا فواتير. تقدر تتراجع (Ctrl+Z) لمدة 30 دقيقة.','His balance is zero with no movements or invoices. You can undo (Ctrl+Z) for 30 minutes.')+'</p><div style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" class="nova-return-btn btn btn-secondary" style="min-height:44px" data-dd-no>'+tr('إلغاء','Cancel')+'</button><button type="button" class="nova-return-btn btn btn-secondary nova-dd-yes" style="min-height:44px" data-dd-yes>'+(dupe?tr('حذف المكرر','Remove duplicate'):tr('حذف العميل','Remove customer'))+'</button></div></div>';
  document.body.appendChild(ov);
  const close=()=>{ov.remove();document.removeEventListener('keydown',key,true);if(prev&&document.contains(prev)&&prev.focus)prev.focus()};
  function key(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}else if(e.key==='Tab'){const f=Array.from(ov.querySelectorAll('button'));const i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&(i===-1||i===f.length-1)){e.preventDefault();f[0].focus()}}}
  document.addEventListener('keydown',key,true);
  ov.querySelector('[data-dd-no]').addEventListener('click',close);ov.addEventListener('mousedown',e=>{if(e.target===ov)close()});
  ov.querySelector('[data-dd-yes]').addEventListener('click',()=>{
   const chk=delCheck(c);if(!chk.ok){close();if(typeof window.novaToast==='function')window.novaToast(chk.why);return}
   const list=data().customers,idx=list.indexOf(c);if(idx<0){close();return}
   list.splice(idx,1);if(!saveCusts()){list.splice(idx,0,c);close();if(typeof window.novaToast==='function')window.novaToast(tr('تعذر الحذف على هذا المتصفح.','Could not save on this browser.'));return}
   const who=oth.map(x=>x.name).join('، ');
   window.novaAccUndo.log('custdel',{item:(dupe?tr('حذف عميل مكرر ','Removed duplicate customer '):tr('حذف عميل ','Removed customer '))+c.name+' ('+c.phone+')',amount:0,chg:dupe?tr('مكرر مع ','Duplicate of ')+who:tr('رصيده صفر ومالوش حركات','Zero balance, no movements')});
   window.novaAccUndo.push({undoFocus:true,mark:c.id,focus:'[data-cust-del="'+String(c.id).replace(/"/g,'')+'"]',text:dupe?tr('اتحذف العميل المكرر\u00a0','Removed duplicate customer\u00a0')+c.name+tr('\u00a0(مكرر مع\u00a0','\u00a0(duplicate of\u00a0')+who+')':tr('اتحذف العميل\u00a0','Removed customer\u00a0')+c.name+'\u00a0('+phShow(c.phone)+')',undo:()=>{const l=data().customers;if(!l.includes(c))l.splice(Math.min(idx,l.length),0,c);saveCusts();const f=_gi('novaFilter');if(document.body.dataset.activePage==='customers')render('customers',f?f.value:'');return{text:tr('اتراجع عن الحذف — العميل\u00a0','Undone: customer\u00a0')+c.name+tr('\u00a0رجع','\u00a0is back'),log:{kind:'custdelundo',item:tr('تراجع عن حذف عميل ','Undo customer removal ')+c.name+' ('+c.phone+')',amount:0,chg:tr('رجع العميل','Customer restored')}}}});
   ov.remove();document.removeEventListener('keydown',key,true);const det=_gi('novaCustDetail');if(det)det.remove();
   const f=_gi('novaFilter');render('customers',f?f.value:'');
   if(after)after();
  });
  ov.querySelector('[data-dd-no]').focus();
 }
 function openCustDetail(id){
  const c=data().customers.find(x=>String(x.id)===String(id));if(!c)return;
  const prev=document.activeElement,d=debtOf(c.id);
  const old=_gi('novaCustDetail');if(old)old.remove();
  const ov=document.createElement('div');ov.id='novaCustDetail';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','novaCustDetailT');ov.dir='rtl';
  ov.style.cssText=_OV;
  const row=(l,v,x)=>'<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #2a3139"><span style="color:#9eacb9">'+l+'</span><strong'+(x||'')+'>'+v+'</strong></div>';
  ov.innerHTML='<div style="'+_DLG+'width:min(420px,94vw)">'+_DX()+'<h2 id="novaCustDetailT" style="margin:0 0 12px;font-size:18px;padding-inline-start:48px">'+(n=>{const m=/^(.*?)\s*\(([^()]*[A-Za-z][^()]*)\)\s*$/.exec(String(n||''));return m?'<bdi>'+esc(m[1])+'</bdi><span style="display:block;font-size:13px;font-weight:500;color:#9eacb9;margin-top:2px"><bdi dir="ltr">'+esc(m[2])+'</bdi></span>':'<bdi>'+esc(n)+'</bdi>'})(c.name)+'</h2>'
   +row('الهاتف',esc(phShow(c.phone)),' dir="ltr"')+(()=>{const oth=phoneHolders(c).filter(x=>String(x.id)!==String(c.id));if(!oth.length)return '';const nm=x=>{const dd=debtOf(x.id);return '<b>'+esc(x.name)+'</b>'+(dd>0?' ('+tr('عليه ','owes ')+money(dd)+')':'')};return '<div class="nova-cd-dup" id="novaCdDup" role="alert"><span class="nova-dup-chip nova-chip">'+tr('رقم مكرر','Shared number')+'</span> '+tr('نفس الرقم مسجّل أيضًا على: ','The same number is also on: ')+oth.map(nm).join('، ')+'</div>'})()+row('المديونية',money(d),d>0?' style="color:#ff5d5d"':'')
   +(()=>{const ch=window.novaChronic?window.novaChronic.list(c):[];if(!ch.length)return '';return '<section id="novaCustChronic" aria-label="أدوية مزمنة" style="margin-top:12px"><h3 style="margin:0 0 6px;font-size:15px">أدوية مزمنة</h3>'+ch.map(x=>'<div data-chronic-row="'+esc(x.productId)+'" style="padding:6px 0;border-bottom:1px solid #2a3139;font-size:13px"><strong dir="auto">'+esc(x.name)+'</strong> <span style="color:#9eacb9">— آخر صرف: <bdi dir="ltr">'+esc(x.lastDate)+'</bdi> · الصرف القادم: <bdi dir="ltr">'+esc(x.nextDue)+'</bdi></span>'+(x.due?' <span class="nova-chip" style="color:#ffcf6b">مستحقة للصرف</span>':'')+'</div>').join('')+'<p style="color:#9eacb9;font-size:12px;margin:6px 0 0">تذكير يدوي فقط — بدون رسائل تلقائية.</p><button type="button" class="nova-return-btn btn btn-secondary" style="min-height:44px;margin-top:8px" data-cd-refill>إعادة صرف</button></section>'})()
   +(()=>{let rs=[];try{rs=(window.novaSales&&window.novaSales.list?window.novaSales.list():[]).filter(x=>x&&x.source!=='DEMO'&&String(x.customerId)===String(c.id)).sort((a,b)=>(Date.parse(b.at)||b.at||0)-(Date.parse(a.at)||a.at||0)).slice(0,5)}catch(_){rs=[]}if(!rs.length)return '<p class="nova-cd-none" style="margin:12px 0 0;font-size:14px;color:#525c68">مفيش فواتير متسجلة للعميل ده لسه.</p>';const dt=a=>{try{return window.NovaFmt&&window.NovaFmt.formatDateTime?window.NovaFmt.formatDateTime(a):String(a).slice(0,10)}catch(_){return ''}};return '<section id="novaCustRecent" aria-label="آخر الفواتير" style="margin-top:12px"><h3 style="margin:0 0 6px;font-size:16px">آخر الفواتير</h3>'+rs.map(x=>'<button type="button" class="nova-cd-inv" data-cd-inv="'+esc(x.id!=null?x.id:x.number)+'" style="display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;min-height:44px;padding:6px 0;background:none;border:0;border-bottom:1px solid #e2e6ec;font:inherit;font-size:14px;cursor:pointer;text-align:start"><span><bdi dir="ltr" style="font-weight:700">'+esc(x.number||'')+'</bdi> <span style="color:#525c68">· <bdi dir="ltr">'+esc(dt(x.at))+'</bdi> · '+((x.lines||[]).length)+' صنف</span></span><strong style="white-space:nowrap">'+money(Number(x.total)||0)+'</strong></button>').join('')+'</section>'})()
   +'<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px">'+(hasStmt(c.id)?'<button type="button" class="nova-return-btn btn btn-secondary" style="min-height:44px" data-cd-stmt>كشف حساب</button>':'')+(d>0?'<button type="button" class="nova-return-btn btn btn-primary" style="min-height:44px" data-cd-pay>سداد</button>':'')+'<button type="button" class="nova-return-btn btn btn-secondary" style="min-height:44px" data-cd-wa>واتساب</button>'+(()=>{const dp=phoneHolders(c).length>=2,k=delCheck(c);return k.ok?'<button type="button" class="nova-return-btn btn btn-secondary nova-cd-deldup" style="min-height:44px" data-cd-deldup>'+(dp?tr('حذف المكرر','Remove duplicate'):tr('حذف العميل','Remove customer'))+'</button>':'<p class="nova-cd-nodel" id="novaCdNoDel" style="flex:1 1 100%;margin:4px 0 0;font-size:13px;color:#9eacb9">'+(dp?tr('حذف المكرر غير متاح: ','Removing the duplicate is not available: '):tr('حذف العميل غير متاح: ','Removing the customer is not available: '))+esc(k.why)+'</p>'})()+'</div></div>';
  document.body.appendChild(ov);
  const close=(restore=true)=>{ov.remove();document.removeEventListener('keydown',key,true);if(restore){const sid=String(id).replace(/"/g,''),r=document.querySelector('[data-cust-detail="'+sid+'"]')||document.querySelector('tr[data-cust-row="'+sid+'"]')||prev;if(r&&r.focus)r.focus()}}; /* R121: back to the row's «تفاصيل» button */
  const foc=()=>Array.from(ov.querySelectorAll('button')).filter(b=>!b.disabled);
  function key(e){if(_gi('novaDelDup'))return; /* R121: the confirmation on top owns the keyboard (Esc closes only it) */if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}else if(e.key==='Tab'){const f=foc();if(!f.length)return;const i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&(i===-1||i===f.length-1)){e.preventDefault();f[0].focus()}}}
  document.addEventListener('keydown',key,true);
  ov.querySelector('[data-dlg-close]').addEventListener('click',()=>close());ov.addEventListener('mousedown',e=>{if(e.target===ov)close()});
  const sb=ov.querySelector('[data-cd-stmt]');if(sb)sb.addEventListener('click',()=>{close(false);openStatement(c.id)});
  ov.querySelectorAll('[data-cd-inv]').forEach(b=>b.addEventListener('click',()=>{close(false);try{(window.novaOpenInvoiceDetails||openInvoiceDetails)(b.dataset.cdInv,null)}catch(_){}}));
  const rb=ov.querySelector('[data-cd-refill]');if(rb)rb.addEventListener('click',()=>{close(false);window.novaChronic.refill(c.id)});
  const pb=ov.querySelector('[data-cd-pay]');if(pb)pb.addEventListener('click',()=>{close(false);openPayDebt(c.id)});
  const dd=ov.querySelector('[data-cd-deldup]');if(dd)dd.addEventListener('click',()=>openDelDup(c));
  ov.querySelector('[data-cd-wa]').addEventListener('click',()=>{close(false);const w=_gi('novaWaBtn');if(w)w.click()});
  const first=foc();first[0].focus(); /* R121: the safe action («إغلاق» ✕) has the focus — Enter on opening never starts WhatsApp or any outside action */
 }
 /* R122: the one-line shared-number warning opens its full text as an overlay (no layout change) */
 document.addEventListener('click',e=>{const t=e.target,w=t&&t.closest&&t.closest('.nova-dup-in');/* R128: the banner stays as the cashier left it (search, chips, buttons never close it); only a press inside the list it covers folds it */document.querySelectorAll('.nova-dup-in.open').forEach(x=>{if(x!==w&&t&&t.closest&&t.closest('.nova-tbl-scroll')){x.classList.remove('open');x.setAttribute('aria-expanded','false');window.__novaDupOpen=false}});if(w){const o=!w.classList.contains('open');w.classList.toggle('open',o);w.setAttribute('aria-expanded',String(o));window.__novaDupOpen=o}window.novaFitCust&&window.novaFitCust()});
 document.addEventListener('keydown',e=>{const w=document.querySelector('.nova-dup-in.open');if(e.target&&e.target.classList&&e.target.classList.contains('nova-dup-in')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.target.click();return}if(w&&e.key==='Escape'&&!document.querySelector('#novaCustDetail,#novaPayDebt,#novaDelDup,#novaCustAddDlg,#novaCustImpModal,#novaMergeDlg')){e.preventDefault();e.stopPropagation();w.classList.remove('open');w.setAttribute('aria-expanded','false');window.__novaDupOpen=false;w.focus();window.novaFitCust&&window.novaFitCust()}},true);
 document.addEventListener('click',e=>{const t=e.target;/* R126 (Nova 7): «حذف» on the row itself — press it, then confirm (2 presses) */const dl=t.closest&&t.closest('[data-cust-del]');if(dl){const c=data().customers.find(x=>String(x.id)===dl.getAttribute('data-cust-del'));if(c){const k=delCheck(c);if(!k.ok){if(typeof window.novaToast==='function')window.novaToast(k.why)}else openDelDup(c)}return}const db=t.closest&&t.closest('[data-cust-detail]');if(db){openCustDetail(db.getAttribute('data-cust-detail'));return}if(!t.closest||t.closest('button,a,input,select'))return;const r=t.closest('tr[data-cust-row]');if(r)openCustDetail(r.getAttribute('data-cust-row'))});

 const hasStmt=id=>{try{const l=ledger();return !!l&&l.statement(String(id)).length>0}catch(e){return false}};
 function openStatement(id){
  const l=ledger();if(!l)return;const c=data().customers.find(x=>String(x.id)===String(id));
  const w=(()=>{try{return localStorage.getItem('nova-rx-receipt-width-v1')==='58mm'?'58mm':'80mm'}catch(e){return '80mm'}})();
  let run=0;const lines=[];
  l.statement(String(id)).forEach(m=>{
   if(m.type==='reversal')return;
   const isPay=m.type==='collection';const amt=m.amount;
   if(!m.reversed)run+=isPay?-amt:amt;
   const lbl=m.type==='charge'?'بيع آجل':m.type==='opening'?'رصيد افتتاحي':'سداد'+(m.receiptNo?' '+m.receiptNo:'');
   lines.push({at:m.at,lbl:lbl+(m.reversed?' (ملغى)':''),debit:isPay?0:amt,credit:isPay?amt:0,bal:run,rev:m.reversed});
  });
  const dt=t=>{try{return window.NovaFmt.formatDateTime(new Date(t))}catch(e){return new Date(t).toLocaleString('ar-EG')}};
  const tbl='<table class="nova-stmt-table" style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr><th>التاريخ</th><th>البيان</th><th>مدين</th><th>دائن</th><th>الرصيد</th></tr></thead><tbody>'+lines.map(r=>'<tr'+(r.rev?' style="opacity:.5;text-decoration:line-through"':'')+'><td>'+esc(dt(r.at))+'</td><td>'+esc(r.lbl)+'</td><td>'+(r.debit?money(r.debit):'')+'</td><td>'+(r.credit?money(r.credit):'')+'</td><td>'+money(r.bal)+'</td></tr>').join('')+'</tbody></table>';
  const ov=document.createElement('div');ov.id='novaStatement';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','novaStmtTitle');ov.dir='rtl';
  ov.style.cssText=_OV;
  ov.innerHTML='<div style="'+_DLG+'width:min(560px,94vw)">'+_DX()+'<h2 id="novaStmtTitle" style="'+(_DH)+'">كشف حساب — '+esc(c?c.name:id)+'</h2><div style="overflow:auto">'+tbl+'</div><div id="novaStmtBal" style="margin-top:12px;font-weight:700;font-size:16px">الرصيد الحالي: <span data-stmt-balance>'+money(run)+'</span></div><div style="display:flex;gap:8px;margin-top:12px"><button type="button" id="novaStmtPrint" class="btn btn-primary nova-return-btn" style="min-height:44px;flex:1">طباعة</button></div></div>';
  document.body.appendChild(ov);
  const rel=dlgA11y(ov);const close=()=>{rel();document.removeEventListener('keydown',key,true)};ov.querySelector('[data-dlg-close]').focus();
  function key(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}}
  document.addEventListener('keydown',key,true);ov.querySelector('[data-dlg-close]').addEventListener('click',close);ov.addEventListener('mousedown',e=>{if(e.target===ov)close()});
  ov.querySelector('#novaStmtPrint').addEventListener('click',()=>{
   const old=_gi('novaStmtDoc');if(old)old.remove();
   const el=document.createElement('div');el.id='novaStmtDoc';el.setAttribute('dir','rtl');el.style.setProperty('--stmt-w',w);
   el.innerHTML='<h1>كشف حساب — '+esc(c?c.name:id)+'</h1><p>'+esc(dt(Date.now()))+'</p>'+tbl+'<p><b>الرصيد الحالي: '+money(run)+'</b></p>';
   document.body.appendChild(el);document.body.classList.add('nova-printing-stmt');
   const done=()=>{document.body.classList.remove('nova-printing-stmt');el.remove();window.removeEventListener('afterprint',done)};
   window.addEventListener('afterprint',done);window.print();
  });
 }
 document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-stmt]');if(b)openStatement(b.getAttribute('data-stmt'))});
window.novaStockNow=(()=>{let c=null;return p=>{const k=(window.novaStock&&window.novaStock.keyOf)?window.novaStock.keyOf(p):String((p&&(p.barcode||p.name))||'');if(!p)return 0;if(!c){c=new Map();setTimeout(()=>{c=null},0)}if(c.has(k))return c.get(k);let n=p.stock;try{if(window.novaStock&&window.novaStock.hasLots&&window.novaStock.hasLots(k)){const v=window.novaStock.available(k);if(Number.isFinite(v))n=Math.round(v*100)/100}else if(p.stock!=null&&Number.isFinite(Number(p.stock))){const v=window.novaStock&&window.novaStock.available(k);n=Number.isFinite(v)?Math.round(v*100)/100:Number(p.stock)}}catch(e){}c.set(k,n);return n}})();/* PHASE3: shortage = under own min, else 7 days of 30-day sales (archive too) */
window.novaReorderMin=(()=>{let c=null;const K=x=>String(window.novaStock&&novaStock.keyOf?novaStock.keyOf(x):x&&x.barcode||'');return p=>{if(!c){c={s:{},l:{}};setTimeout(()=>{c=null});try{c.l=JSON.parse(localStorage.getItem('nova-rx-item-limits-v1'))||{}}catch(e){}const cut=Date.now()-2592e6;try{for(const s of novaSales.uiList(cut)){if(!s||s.status==='cancelled'||!(Date.parse(s.at)>=cut))continue;for(const l of s.lines||[]){let q=+(l&&l.qty)||0;if(l&&l.unit==='strip')q/=+l.unitFactor||1;const k=q>0&&K(l);if(k)c.s[k]=(c.s[k]||0)+q}}}catch(e){}}const k=K(p),o=c.l[k]||{},d=(c.s[k]||0)/30,N=v=>typeof v==='number';return{min:N(o.min)?o.min:d?Math.max(1,Math.ceil(d*7)):null,max:N(o.max)?o.max:d?Math.max(1,Math.ceil(d*21)):null,daily:d,own:N(o.min)}}})();
window.novaIsShort=(p,n)=>{if(n==null||!isFinite(n))return false;const m=novaReorderMin(p).min;return m!=null&&n<m};
/* UI-BATCH1: one stock number for the list, its filters and the item card */
function novaStockChip(n,prod){const out=n<=0,low=!out&&!!prod&&novaIsShort(prod,n),st=out?'out':low?'low':'ok',en=localStorage.getItem('nova-rx-language')==='en',lb=en?(out?'Out':low?'Low':'In stock'):(out?'نفد':low?'منخفض':'متوفر'),ic=out?'\u2715':low?'\u26A0':'\u2713';return '<td class="pc-stock"'+(low||out?' data-low="1"':'')+' data-stock-state="'+st+'" data-label="'+(en?'Stock':'الرصيد')+'"><span class="nova-stock nova-stock-'+st+(low||out?' nova-low-badge':'')+'" role="img" aria-label="'+lb+': '+esc(n)+'" title="'+lb+'"><span class="nova-stock-ic" aria-hidden="true">'+ic+'</span><span class="nova-stock-n">'+esc(prod&&window.novaStockBoxes?window.novaStockBoxes(prod,n):n)+'</span><span class="nova-stock-t">'+lb+'</span></span></td>'}window.novaStockChip=novaStockChip;
 let novaStockFilter='all',novaStockLimit=100;window.__nxLim=n=>{novaStockLimit=n};window.__nxStockAll=()=>{const c=novaStockFilter!=='all';novaStockFilter='all';novaStockLimit=100;return c};
 function render(page,filter=''){const _pr=window.__novaLastRender,_ks=page==='customers'&&_pr&&_pr.page==='customers'&&_pr.filter===filter?document.querySelector('#novaPageView .nova-tbl-scroll'):null,_kp0=_ks?_ks.scrollTop:0,_kk=window.__novaKeep,_kp=_ks&&_kk&&Date.now()-_kk.t<1500?Math.max(_kp0,_kk.kp):_kp0;if(_kp>0)window.__novaKeep={kp:_kp,t:Date.now()};window.__novaLastRender={page,filter}; /* R125 (Nova 2): a re-draw of the same customers list (delete / undo / pay) keeps the place — scroll is restored, never reset to the top */
 if(page==='tools'){const H=window.novaToolsHub;if(H)H.render(view);else{view.innerHTML='<p data-tools-loading style="padding:24px">'+tr('جاري تحميل الأدوات…','Loading tools…')+'</p>';if(window.novaLazy)window.novaLazy.load().then(()=>{/* 2026-12-01: activePage stays «sale» for this page, so it waited forever — draw if the placeholder is still on screen */if(view.querySelector('[data-tools-loading]')&&window.novaToolsHub)window.novaToolsHub.render(view)},()=>{view.innerHTML='<p style="padding:24px">'+tr('تعذر تحميل الأدوات','Could not load the tools')+'</p>'})}return}
 if(page==='receiving'){if(window.novaReceiving)window.novaReceiving.render(view);else{view.innerHTML='<p style="padding:24px">'+tr('جاري تحميل شاشة الاستلام…','Loading receiving…')+'</p>';if(window.novaLazy)window.novaLazy.load().then(()=>{if(document.body.dataset.activePage==='receiving'&&window.novaReceiving)window.novaReceiving.render(view)},()=>{view.innerHTML='<p style="padding:24px">'+tr('تعذر تحميل صفحة الاستلام','Could not load receiving')+'</p>'})}return}
 const nAr=window.novaNormAr||(window.novaNormAr=x=>String(x==null?'':x).toLowerCase().replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'').replace(/[\u0622\u0623\u0625\u0671]/g,'\u0627').replace(/\u0649/g,'\u064A').replace(/\u0629/g,'\u0647').replace(/\u0624/g,'\u0648').replace(/\u0626/g,'\u064A').replace(/[\u0660-\u0669]/g,d=>String(d.charCodeAt(0)-0x660)).replace(/[\u06F0-\u06F9]/g,d=>String(d.charCodeAt(0)-0x6F0)));
 const hl=(txt,nq)=>{txt=String(txt==null?'':txt);if(!nq)return esc(txt);let f='';const map=[];for(let i=0;i<txt.length;i++){const c=nAr(txt[i]);for(let j=0;j<c.length;j++){f+=c[j];map.push(i)}}const at=f.indexOf(nq);if(at<0)return esc(txt);const a=map[at],b=map[at+nq.length-1]+1;return esc(txt.slice(0,a))+'<mark class="nova-hl">'+esc(txt.slice(a,b))+'</mark>'+esc(txt.slice(b))};
 const {products,customers}=data();const q=nAr(filter).trim();
 let _inv=null;const getInv=()=>_inv||(_inv=customers.flatMap(c=>(c.pastInvoices||[]).map(i=>({...i,customer:c.name}))).sort((a,b)=>b.date.localeCompare(a.date)));
 const filtered=(arr,keys)=>arr.filter(x=>keys.some(k=>nAr(x[k]).includes(q)));
 const title={invoices:'الفواتير',products:'المنتجات والمخزون',customers:'العملاء',reports:'الحسابات',settings:'الإعدادات'}[page];
 let content='';
 const subBar=p=>'<div class="nova-subpage-bar" role="region" aria-label="'+tr('التنقل السريع','Quick navigation')+'"><button type="button" class="btn btn-secondary nova-subback" data-back-sale><svg class="nova-subback-ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg><span>'+tr('رجوع للبيع','Back to Sale')+'</span></button><div class="nova-subpills"><button type="button" class="nova-tab nova-subpill'+(p==='invoices'?' active':'')+'" data-page="invoices">'+tr('الفواتير','Invoices')+'</button><button type="button" class="nova-tab nova-subpill'+(p==='customers'?' active':'')+'" data-page="customers">'+tr('العملاء','Customers')+'</button></div></div>';
 if(page==='products'){
 const cat=window.novaCatalog||{},real=cat.source==='STOCK LIVE',fold=window.novaFold||(x=>String(x).toLowerCase());
 const catAr={Topical:'موضعي',ENT:'أنف وأذن وحنجرة',Chronic:'مزمن',Analgesic:'مسكنات',Antibiotic:'مضاد حيوي',Lipid:'دهون','GI Care':'جهاز هضمي',Vitamins:'فيتامينات',Antihistamine:'مضاد هيستامين'};
 const catLbl=c=>catAr[c]?tr(catAr[c],c):esc(c);window.__invCatLbl=c=>catAr[c]?tr(catAr[c],c):String(c);
 const supDat=(()=>{const fn=()=>{const m=Object.create(null),s=new Set();try{JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]').forEach(r=>{if(!r||!r.supplier)return;s.add(r.supplier);(r.lines||[]).forEach(l=>{const k=String(l.key||l.code||'');if(k)(m[k]=m[k]||new Set()).add(r.supplier)})})}catch(_){}try{const mm=JSON.parse(localStorage.getItem('nova-rx-item-meta-v1')||'{}');for(const k in mm){const v=mm[k]&&mm[k].supplier;if(v){s.add(v);(m[k]=m[k]||new Set()).add(v)}}}catch(_){}return {map:m,sups:[...s].sort((x,y)=>x.localeCompare(y,'ar'))}};return window.novaMemo?window.novaMemo('invSupMap',fn,['nova-rx-receipts-v1','nova-rx-item-meta-v1']):fn()})();
 const supMap=supDat.map;
 if(!window.__invCatsSig||window.__invCatsSig!==products.length+'|'+(products[0]&&products[0].category)){window.__invCatsSig=products.length+'|'+(products[0]&&products[0].category);window.__invCats=[...new Set(products.map(p=>p.category).filter(Boolean))]}
 window.__invSups=supDat.sups;
 // Keep expiry coverage beside the existing hit set; opening lots have unknown expiry.
 const nearMeta=(()=>{const fn=()=>{const near=new Set(),known=new Set();try{
  const ks=new Set();['nova-rx-lots-v1','nova-rx-lot-frac-v1'].forEach(key=>JSON.parse(localStorage.getItem(key)||'[]').forEach(x=>x&&x.key&&ks.add(String(x.key))));
  ks.forEach(k=>{if(!window.novaStock.hasLots(k))return;const ls=window.novaStock.lots(k),live=ls.filter(l=>l.onHand>0);
   if(live.some(l=>l.nearExpiry&&!l.expired))near.add(k);
   if(ls.length&&live.every(l=>!l.unknownExpiry&&Number.isFinite(l.daysLeft)))known.add(k);
  });
 }catch(_){near.clear();known.clear()}return {near,known}};
 return window.novaMemo?window.novaMemo('invNearMeta',fn,['nova-rx-lots-v1','nova-rx-sales-v1','nova-rx-sales-fold-v1','nova-rx-returns-v1','nova-rx-lot-frac-v1','nova-rx-recalls-v1','nova-rx-near-expiry-days-v1']):fn()})();
 const nearSet=nearMeta.near;
 const isCtrl=p=>{try{return !!(window.novaControlled&&typeof window.novaControlled.isControlled==='function'&&window.novaControlled.isControlled(p))}catch(_){return false}};
 const stockOf=p=>{const n=window.novaStockNow?window.novaStockNow(p):p.stock;if(n!=null&&n!==''&&Number.isFinite(Number(n)))return Number(n);try{const k=(window.novaStock&&window.novaStock.keyOf)?window.novaStock.keyOf(p):String(p.barcode||'');if(window.novaStock&&window.novaStock.hasLots(k)){const v=window.novaStock.available(k);if(Number.isFinite(v))return v}}catch(e){}return null};
 const fTests={all:()=>true,low:p=>{const n=stockOf(p);return n!=null&&(real||n>0)&&novaIsShort(p,n)},out:p=>{const n=stockOf(p);return n!=null&&n<=0},near:p=>nearSet.has(String(p.barcode)),controlled:isCtrl};
 window.__nxTI=()=>{let s;try{const P=(window.NOVA_DEMO||{}).products||[],full=localStorage.getItem('nova-rx-test-mig')!=='3',R=/\[\s*(اختبار|تجريبي)[^\]]*\]|^\s*صنف اختبار|(^|\s)تجريبي(\s|$)|فحص\s*\d+/;s=new Set(JSON.parse(localStorage.getItem('nova-rx-test-ids')||'[]'));const n=s.size;P.forEach(p=>{if(p&&(full||p.custom)&&R.test(String(p.name||''))&&!(window.__nxKept&&window.__nxKept(p)))s.add(String(p.id))});if(s.size!==n||full){localStorage.setItem('nova-rx-test-ids',JSON.stringify([...s]));localStorage.setItem('nova-rx-test-mig','3')}P.forEach(p=>{if(p)p.isTest=s.has(String(p.id))&&!(window.__nxKept&&window.__nxKept(p))})}catch(e){s=window.__nxTS||new Set}return window.__nxTS=s};
 window.__nxIsT=p=>!!p&&(p.isTest===true||p.test===true);
 window.__nxTI();
 const chipKeys=real?['all','low','near','controlled']:['all','low','out','near','controlled'];
 const fLbl={all:tr('الكل','All'),low:tr('نواقص','Low'),out:tr('خلصانين','Out'),near:tr('قريب الانتهاء','Near expiry'),controlled:tr('مراقب','Controlled')}; // Low / Controlled
 const fEmpty={low:tr('لا توجد نواقص مطابقة','No matching low-stock items'),out:tr('لا توجد أصناف خلصانة','No out-of-stock items'),near:tr('لا توجد أصناف قريبة الانتهاء','No near-expiry items'),controlled:tr('لا توجد أصناف مراقبة مطابقة','No matching controlled items'),all:tr('لا توجد نتائج مطابقة','No matching results')}; // No matching controlled items
 const chipInfo=(r,k)=>{
  const total=r.counts.all,u=r.unknown[k]||0,n=r.counts[k];
  const state=u?(u===total&&!n?'unknown':'partial'):'known';
  const text=state==='unknown'?'—':n.toLocaleString('en-US');
  const title=u?tr('بيانات غير معروفة لـ '+u+' من '+total+' صنف؛ العدد يشمل الحالات المعروفة فقط','Unknown data for '+u+' of '+total+' items; count includes known matches only'):'';
  return {state,text,title};
 };
 const emptyStock=r=>{
  if(!r.unknown[r.fAct])return fEmpty[r.fAct];
  return r.fAct==='near'?tr('لا توجد حالات قريبة الانتهاء مؤكدة؛ توجد صلاحية غير معروفة','No confirmed near-expiry matches; some expiry data is unknown'):tr('لا توجد حالات مؤكدة؛ يوجد رصيد غير محسوب','No confirmed matches; some stock is not counted yet');
 };
 const packOf=p=>p.pack||(p.packaging&&p.packaging.stripsPerBox&&p.packaging.unitsPerStrip?p.packaging.stripsPerBox+' × '+p.packaging.unitsPerStrip:'');
 const buildProd=flt=>{
  const fq=nAr(flt).trim(),trm=String(flt||'').trim();
  const hlq=(txt,nq)=>hl(txt,nq);
  let list;
  if(!trm)list=products;
  else if(/^\d+$/.test(fq))list=products.filter(p=>String(p.barcode||'').includes(fq)||(Array.isArray(p.barcodes)&&p.barcodes.some(b=>String(b).includes(fq))));
  else if(window.novaSearch&&typeof window.novaSearch.search==='function')list=typeof window.__nxSearchSet==='function'?window.__nxSearchSet(trm,products.length):window.novaSearch.search(trm,products.length);
  else if(real){const toks=fold(flt).split(' ').filter(Boolean);list=toks.length?products.filter(p=>nAr(p.barcode).includes(fq)||toks.every(t=>fold(p.name+' '+(p.pack||'')).includes(t))):products}
  else{list=products.filter(x=>['name','barcode','generic','category'].some(k=>nAr(x[k]).includes(fq)))}
  const invCat=window.__invCat||'',invSup=window.__invSup||'';
  const listX0=(invCat||invSup)?list.filter(p=>(!invCat||(invCat==='~none'?!p.category:p.category===invCat))&&(!invSup||(invSup==='~none'?!(supMap[String(p.barcode)]&&supMap[String(p.barcode)].size):supMap[String(p.barcode)]&&supMap[String(p.barcode)].has(invSup)))):list,xq=window.__nxXQ,listX=listX0.filter(p=>!window.__nxIsT(p)),testRows=((window.__nxXF?window.__nxXF({isTest:true}):localStorage.getItem('nx-show-test')==='1')?listX0.filter(window.__nxIsT):[]);/* R72 (Nova #2): ONE basis for every counter, chip, header figure and filter — the test items are never in it; they get their own counter, and with the switch on they are only appended to the plain «all» list */if(!window.__nxSettledOnce){document.documentElement.classList.add('nx-calc');setTimeout(()=>{document.documentElement.classList.remove('nx-calc');window.__nxSettledOnce=1},3000)}
  window.__nxSL=listX;window.__nxSQ=fq;const fAct=chipKeys.includes(novaStockFilter)?novaStockFilter:'all';
  const counts=Object.create(null);chipKeys.forEach(k=>{counts[k]=0});
  let cachedMeta=null,filteredList=[],withS=null,noS=null;
  const stValOf=stockOf;
  const scanAll=(arr,keepAct)=>{
   const c=Object.create(null);chipKeys.forEach(k=>{c[k]=0});
   let boxes=0,val=0,hasStock=false,hasExp=false,nearKpiCnt=0;
   const unknown={low:0,out:0,near:0};
   const ws=[],ns=[],hasLotsFn=window.novaStock&&window.novaStock.hasLots;
   for(let i=0;i<arr.length;i++){
    const p=arr[i],n=stValOf(p);
    if(n!=null){hasStock=true;boxes+=n;val+=n*(Number(p.price)||0);if((real||n>0)&&novaIsShort(p,n))c.low++;if(!real&&n<=0)c.out++}
    if(n==null){unknown.low++;unknown.out++}
    const pk=window.novaStock&&window.novaStock.keyOf?window.novaStock.keyOf(p):String(p.barcode);
    if(!nearMeta.known.has(pk))unknown.near++;
    if(nearSet.has(String(p.barcode)))c.near++;
    if(isCtrl(p))c.controlled++;
    c.all++;
    if(real){if(n!=null)ws.push(p);else ns.push(p)}
    if(!real&&!keepAct&&hasLotsFn&&hasLotsFn(p)){const ei=expInfo(p);if(ei){hasExp=true;if(ei.st!=='ok')nearKpiCnt++}}
    if(keepAct){const ok=fAct==='all'||(fAct==='low'?(n!=null&&(real||n>0)&&novaIsShort(p,n)):fAct==='out'?(n!=null&&n<=0):fAct==='near'?nearSet.has(String(p.barcode)):isCtrl(p));if(ok&&(!xq||xq(p)))filteredList.push(p)}
   }
   return {counts:c,unknown,boxes,val,hasStock,hasExp,nearKpiCnt,ws,ns};
  };
  if(false&&window.novaMemo){
   const sig=products.length+'|'+(products[0]&&products[0].stock)+'|'+(real?1:0);
   cachedMeta=window.novaMemo('invChipsAll',()=>scanAll(listX,false),['nova-rx-lots-v1','nova-rx-sales-v1','nova-rx-returns-v1','nova-rx-lot-frac-v1','nova-rx-recalls-v1','nova-rx-sales-fold-v1','nova-rx-near-expiry-days-v1','nova-rx-custom-items-v1','nova-rx-item-overrides-v1','nova-rx-controlled-items-v1',sig]);
   chipKeys.forEach(k=>{counts[k]=cachedMeta.counts[k]});
   if(fAct==='all'){filteredList=listX;withS=cachedMeta.ws;noS=cachedMeta.ns}
   else{for(let i=0;i<listX.length;i++){const p=listX[i];if(fTests[fAct](p))filteredList.push(p)}}
  }else{
   const res=scanAll(listX,true);
   chipKeys.forEach(k=>{counts[k]=res.counts[k]});
   cachedMeta=res;withS=res.ws;noS=res.ns;
  }
  const ss=(window.__novaSort&&(window.__novaSort.page||'products')==='products')?window.__novaSort:{};
  if(real&&!ss.key&&fAct==='all'&&!xq&&!(trm&&window.__nxSearchSet)&&withS&&withS.length)filteredList=withS.concat(noS);
  if(xq&&window.__nxXO)filteredList=window.__nxXO(filteredList);
  if(testRows.length&&fAct==='all'&&!xq)filteredList=filteredList.concat(testRows);
  const _lim=typeof novaStockLimit==='number'?novaStockLimit:100,_of=window.__nxOff||0;const shown=filteredList.slice(_of,_of+_lim);
  const nameOf=p=>{const n=String(p.name||''),m=/^(.*?)\s*\(([^()\u0600-\u06FF]*[A-Za-z][^()\u0600-\u06FF]*)\)\s*$/.exec(n);return m&&/[\u0600-\u06FF]/.test(m[1])?'<span dir="rtl" class="nova-product-full-name">'+hlq(m[1],fq)+'</span><span dir="ltr" class="nova-product-en-name">('+hlq(m[2],fq)+')</span>':'<span dir="auto" class="nova-product-full-name">'+hlq(n,fq)+'</span>'};
  const cols=[['الصنف',p=>'<td class="pc-name" data-label="الصنف">'+nameOf(p)+'</td>'],['الباركود',p=>'<td dir="ltr" class="pc-bar" data-label="الباركود">'+hlq(p.barcode,fq)+'</td>'],['السعر',p=>'<td class="pc-price" data-label="السعر">'+money(p.price)+'</td>']];
  if(real||shown.some(p=>packOf(p)))cols.push(['العبوة',p=>'<td data-pack class="pc-pack" data-label="العبوة">'+(packOf(p)?esc(packOf(p)):'<span class="nova-muted" title="'+tr('غير متوفر من المصدر','Not available from the source')+'">'+'—</span>')+'</td>']);
  const showStockCol=real||(fAct==='all'&&!invCat&&!invSup&&!fq&&cachedMeta?cachedMeta.hasStock:shown.some(p=>stockOf(p)!=null));
  const showExpCol=real||shown.some(p=>expInfo(p)!=null);
  if(showStockCol)cols.push(['الرصيد',p=>{const n=stockOf(p);return n==null?'<td class="pc-stock" data-stock-state="unknown" data-label="الرصيد"><span class="nova-muted" title="'+tr('ما اتعدّش لسه — اعمل جرد أو استلام','Not counted yet — do a stock count or receive it')+'">—</span></td>':window.novaStockChip(n,p)}]);
  if(showExpCol)cols.push(['أقرب صلاحية',expBadge]);(window.__nxXC||[]).forEach(c=>cols.push(c));
  if(!real)cols.push(['التصنيف',p=>'<td class="pc-cat" data-label="التصنيف">'+catLbl(p.category)+'</td>']);
  const SK={'الصنف':'name','السعر':'price','الرصيد':'stock','أقرب صلاحية':'ex'},sorted=ss.key?filteredList.slice().sort((a,b)=>{if(ss.key==='stock'){const sx=stockOf(a),sy=stockOf(b);if(sx==null&&sy==null)return 0;if(sx==null)return 1;if(sy==null)return -1;return ss.dir==='desc'?sy-sx:sx-sy}const x=a[ss.key],y=b[ss.key],r=ss.key==='name'?String(x).localeCompare(String(y),'ar'):(Number(x)||0)-(Number(y)||0);return ss.dir==='desc'?-r:r}):null,sh=sorted?sorted.slice(0,_lim):shown;
  const rowFn=p=>'<tr tabindex="0" class="nova-row-focus">'+cols.map(c=>c[1](p)).join('')+'</tr>';
  const hd=cols.map(c=>{const k=SK[c[0]];if(!k)return c[0];const on=ss.key===k,d=on?ss.dir:'none';return '<button type="button" class="nova-sort-btn" data-sort="'+k+'" data-sort-dir="'+d+'"><span>'+c[0]+'</span><svg class="nova-sort-ico" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(d==='asc'?'<path d="M12 19V5M5 12l7-7 7 7"/>':d==='desc'?'<path d="M12 5v14M19 12l-7 7-7-7"/>':'<path d="M8 9l4-4 4 4M8 15l4 4 4-4"/>')+'</svg></button>'});
  window.__nxFL=filteredList;return {fq,fAct,counts,unknown:cachedMeta.unknown,list,filteredList,shown,sh,hd,rowFn,cachedMeta};
 };
 const pr=buildProd(filter),fAct=pr.fAct,list=pr.list,filteredList=pr.filteredList,shown=pr.shown,sh=pr.sh,hd=pr.hd,rowFn=pr.rowFn;
 if(real&&!pr.fq){try{const sig=[localStorage.getItem('nova-rx-lots-v1'),localStorage.getItem('nova-rx-sales-v1'),localStorage.getItem('nova-rx-returns-v1'),localStorage.getItem('nova-rx-lot-frac-v1'),localStorage.getItem('nova-rx-recalls-v1'),localStorage.getItem('nova-rx-sales-fold-v1'),localStorage.getItem('nova-rx-item-limits-v1')].map(v=>(v||'').length).join('|')+'|'+products.length;if(window.__novaLowSyncSig!==sig){window.__novaLowSyncSig=sig;const lowOut=[];let tracked=0;for(let i=0;i<products.length;i++){const p=products[i],n=stockOf(p);if(n!=null&&Number.isFinite(n)){tracked++;const r=novaReorderMin(p);if(r.min!=null&&n<r.min)lowOut.push({id:String(p.barcode||p.key||p.id||p.name||''),code:String(p.barcode||p.key||p.id||''),name:String(p.name||''),unit:'pack',stock:n,minStock:r.min,idealStock:r.max,dailySales:r.daily,observedDays:30,price:Number(p.price)||null})}}localStorage.setItem('nova-rx-device-low-v1',JSON.stringify({at:Date.now(),items:lowOut,tracked}))}}catch(e){}}
 const chipBar='<div class="nova-stock-chips" id="novaStockChips" role="group" title="'+tr('نواقص: تحت الحد الأدنى · قريب الانتهاء: ضمن مهلة التحذير · مراقب: أدوية جدول','Low: below minimum · Near expiry: within warning window · Controlled: scheduled drugs')+'" aria-label="'+tr('تصفية المخزون','Stock filter')+'">'+chipKeys.map(k=>'<button type="button" class="nova-stock-chip'+(fAct===k?' active':'')+'" data-stock-filter="'+k+'" aria-pressed="'+(fAct===k)+'">'+fLbl[k]+' <b data-chip-count="'+k+'" data-chip-state="'+chipInfo(pr,k).state+'" title="'+esc(chipInfo(pr,k).title)+'">'+chipInfo(pr,k).text+'</b></button>').join('')+'<span class="nova-stock-legend" title="'+tr('نواقص: تحت الحد الأدنى. قريب الانتهاء: تشغيلة منتهية أو ضمن مهلة التحذير','Low: below minimum. Near expiry: a lot expired or within the warning window')+'">'+tr('نواقص = تحت الحد الأدنى (حدك أو بيع 7 أيام) · قريب الانتهاء = ضمن '+window.novaStock.nearExpiryDays()+' يومًا','Low = below its minimum (yours, or 7 days of sales) · Near expiry = within '+window.novaStock.nearExpiryDays()+' days')+'</span></div>';
 const dupLate=!!window.novaDuplicates&&products.length>500;const dups=window.novaDuplicates&&!dupLate?window.novaDuplicates(products):[];
 const mkDup=dups=>dups.length?'<details class="nova-panel" id="novaDupes"><summary>'+tr('مكرر محتمل ','Possible duplicates ')+'<b>'+dups.length+'</b></summary><p style="color:#9eacb9;font-size:13px">'+tr('للمراجعة فقط — لا يتم دمج أي صنف تلقائيًا.','Review only — nothing is merged automatically.')+'</p>'+dups.slice(0,50).map(g=>'<div data-dupe-group="'+g.reason+'" style="padding:6px 0;border-top:1px solid #2a3139"><small style="color:#9eacb9">'+(g.reason==='barcode'?tr('نفس الباركود ','Same barcode '):tr('نفس الاسم والعبوة ','Same name and pack '))+(g.reason==='barcode'?'<span dir="ltr">'+esc(g.key)+'</span>':'')+'</small>'+g.items.map(p=>'<div>'+esc(p.name)+' — <span dir="ltr">'+esc(p.barcode)+'</span> — '+money(p.price)+'</div>').join('')+'</div>').join('')+(dups.length>50?'<div class="nova-empty">'+tr('يعرض أول 50 مجموعة','Showing first 50 groups')+'</div>':'')+'</details>':'';
 const dupBlock=dupLate?'<div id="novaDupSlot" hidden></div>':mkDup(dups);
 const noticeTxt=tr('الأسعار من قائمة أسعار الصيدلية · الرصيد وأقرب صلاحية بيظهروا هنا بعد أول جرد أو استلام بضاعة','Prices from STOCK LIVE · stock and expiry appear here after your first stock count or receiving');
 const invMg='<details class="inv-mg" id="novaInvMg"><summary>'+tr('إدارة المخزون','Stock management')+'</summary><div class="inv-links">'+[['novaStockCount','الجرد','Stock count'],['novaItemLimits','الحدود ومكان الرف','Limits & shelf'],['novaInternalBarcodes+novaAltBarcodesCard','الباركود','Barcodes'],['','ملصقات الرف','Shelf labels'],['novaControlledRegister','دفتر المراقبة','Controlled register']].map(x=>'<button type="button" class="inv-link" '+(x[0]?'data-inv-tool="'+x[0]+'"':'id="novaInventoryLabels"')+'>'+tr(x[1],x[2])+'</button>').join('')+'</div></details>';
 if(dupLate)window.__novaDupLate=()=>{const sl=_gi('novaDupSlot');if(sl){const d=window.novaDuplicates(products),sm=document.querySelector('.nova-inv-more>summary');sl.outerHTML=mkDup(d);if(sm&&d.length){let nn=d.length;try{if(window.novaStockTools&&window.novaStockTools.dupGroups)nn=window.novaStockTools.dupGroups().length}catch(e){}if(nn)sm.insertAdjacentHTML('beforeend','<b class="inv-n">'+nn+'</b>')}}};
 const trfOn=(()=>{try{return localStorage.getItem('nova.flags.transfers')==='1'}catch(e){return false}})()&&!real&&window.novaTransfers;
 const trfIco='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h14l-3-3M21 17H7l3 3"/></svg>';
 const trfSt={requested:'مطلوب','in-transit':'في الطريق',received:'تم الاستلام','received-diff':'استُلم بفرق'};
 const trfBlock=trfOn?'<section class="nova-panel" id="novaTransfers" aria-label="تحويلات المخزون" style="padding:12px 18px"><div class="nova-panel-title" style="display:flex;align-items:center;gap:var(--sp-2)">'+trfIco+'تحويلات المخزون</div><p style="color:#9eacb9;font-size:13px;margin:4px 0 8px">محفوظة على هذا الجهاز فقط — لا تُزامَن مع أي فرع أو جهاز آخر.</p><button type="button" id="novaTrfNew" class="btn btn-primary" style="'+(_MH4)+'">طلب تحويل جديد</button>'
  +'<div style="overflow:auto;margin-top:8px"><table class="nova-data-table"><thead><tr><th>الصنف</th><th>الفرع</th><th>الاتجاه</th><th>الكمية</th><th>الحالة</th><th>الفرق</th><th>إجراء</th></tr></thead><tbody id="novaTrfRows">'
  +(window.novaTransfers.list().map(t=>'<tr data-trf="'+esc(t.id)+'"><td>'+esc(t.name||t.key)+'</td><td>'+esc(t.branch)+'</td><td>'+(t.direction==='out'?'صادر':'وارد')+'</td><td>'+esc(t.sentQty!==undefined?t.sentQty:t.qty)+'</td><td data-status="'+esc(t.status)+'">'+esc(trfSt[t.status]||t.status)+'</td><td>'+(t.diff?esc(t.diff):'—')+'</td><td>'+(t.status==='requested'?'<button type="button" class="btn btn-secondary" data-trf-send="'+esc(t.id)+'" style="'+(_MH4)+'">إرسال</button>':t.status==='in-transit'?'<button type="button" class="btn btn-secondary" data-trf-recv="'+esc(t.id)+'" style="'+(_MH4)+'">استلام</button>':'')+'</td></tr>').join('')||'<tr><td colspan="7" class="nova-muted">لا توجد تحويلات</td></tr>')
  +'</tbody></table></div></section>':'';
 const _pu=localStorage.getItem('nova-rx-price-upd-v1'),when=real&&(_pu||cat.exportedAt)?window.NovaFmt.formatDateTime(_pu||cat.exportedAt):'';
 const startRest=_rest;
 window.__novaProdInc=nextFlt=>{
  const r2=buildProd(nextFlt);window.__novaRowFillTok=(window.__novaRowFillTok||0)+1;
  const tb=_gi('novaRows'),pnl=tb&&tb.closest('.nova-prod-panel');
  if(tb){tb.removeAttribute('data-rows-complete');tb.innerHTML=rows(r2.sh.slice(0,40),r2.rowFn)}
  if(pnl){let em=pnl.querySelector(':scope > .nova-empty');if(!r2.sh.length){if(!em){em=document.createElement('div');em.className='nova-empty';em.setAttribute('role','status');pnl.appendChild(em)}em.textContent=emptyStock(r2);em.hidden=false}else if(em){em.hidden=true}}
  chipKeys.forEach(k=>{const b=document.querySelector('#novaStockChips [data-chip-count="'+k+'"]');if(b){const info=chipInfo(r2,k);b.textContent=info.text;b.setAttribute('data-chip-state',info.state);b.setAttribute('title',info.title)}});
  const kp=_gi('novaProductsKpis');if(kp&&real)kp.innerHTML=r2.fq?kpi('نتيجة البحث',r2.list.length):'';
  const clrB=_gi('novaFilterClear');if(clrB)clrB.hidden=!nextFlt;
  let mb=view.querySelector('.nova-stock-more-bar');
  if(r2.filteredList.length>r2.shown.length){
   const mbHtml=tr('يعرض أول '+r2.shown.length+' من '+r2.filteredList.length+' صنف','Showing the first '+r2.shown.length+' of '+r2.filteredList.length+' items')+' <button type="button" id="novaStockMore" class="btn btn-secondary nova-return-btn" style="'+(_MHS)+'">'+tr('عرض المزيد 300','Show 300 more')+'</button>';
   if(!mb&&pnl){mb=document.createElement('div');mb.className='nova-stock-more-bar';pnl.after(mb)}
   if(mb){mb.innerHTML=mbHtml;const bn=document.getElementById('novaStockMore');if(bn)bn.onclick=()=>{novaStockLimit+=100;const f=document.getElementById('novaFilter');window.__novaProdInc(f?f.value:'')}}
  }else if(mb)mb.remove();
  if(r2.sh.length>40)startRest({items:r2.sh.slice(40),fn:r2.rowFn});
 };
 content=head(tr('المخزون','Stock'),real?tr('قائمة أسعار الصيدلية','Pharmacy price list')+(when?' ('+tr('آخر تحديث ','Last updated ')+when+')':tr(' — وقت التحديث غير متاح',' — Update time unavailable')):'قائمة الأصناف المتاحة في بيانات العرض — بدون تعديل المخزون الحقيقي',false).replace(/<\/div>$/,'<div class="nova-products-toolbar nova-inv-tools"><span class="nova-search-wrap"><input class="nova-page-search" id="novaFilter" placeholder="ابحث بالاسم أو الباركود…" aria-label="بحث في المخزون"><button type="button" id="novaFilterClear" class="nova-search-clear" aria-label="'+tr('مسح البحث','Clear search')+'" title="'+tr('مسح البحث','Clear search')+'" hidden>×</button></span><button type="button" id="novaAddProductBtn" class="nova-inventory-action secondary" style="min-height:44px"><span>'+tr('+ أضِف صنف','+ Add product')+'</span></button><button type="button" id="novaManualReceive" class="nova-inventory-action secondary"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg><span>'+tr('إدخال بضاعة سريعة','Quick receive')+'</span></button><details class="nova-kebab nova-inv-more"><summary aria-label="'+tr('استيراد وفواتير','Import & invoices')+'" title="'+tr('استيراد وفواتير','Import & invoices')+'">⋯'+(dups.length?'<b class="inv-n">'+dups.length+'</b>':'')+'</summary><div class="nova-kebab-pop"><button type="button" id="novaImportProductsBtn" class="nova-inventory-action secondary" style="min-height:44px"><span>'+tr('استيراد أصناف','Import products')+'</span></button><button type="button" id="novaInventoryPurchase" class="nova-inventory-action"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2"/><path d="M8 9h8M8 12h8M8 15h5"/></svg><span>قراءة فاتورة مشتريات</span></button>'+dupBlock+'</div></details>'+invMg+'</div></div>')
 +(real?'<div class="nova-inv-meta"><div class="nova-kpis nova-kpis-compact" id="novaProductsKpis">'+(pr.fq?kpi('نتيجة البحث',list.length):'')+'</div><span class="nova-stock-notice nx-src" id="novaStockNotice" role="note">'+noticeTxt+'</span></div>'
 :(()=>{const pm=!pr.fq&&!window.__invCat&&!window.__invSup&&pr.cachedMeta;const boxes=pm?pm.boxes:products.reduce((s,p)=>s+(Number(window.novaStockNow(p))||0),0);const lowCnt=pm?pr.counts.low:products.filter(fTests.low).length;const val=pm?pm.val:products.reduce((s,p)=>s+window.novaStockNow(p)*p.price,0);const nk=pm?(!pm.hasExp?'':'<div class="nova-kpi" id="novaNearExpiryKpi"><small>قريب الانتهاء</small><strong>'+pm.nearKpiCnt+'</strong></div>'):nearKpi(products);return '<div class="nova-kpis nova-kpis-prod">'+kpi('عدد الأصناف',products.length)+kpi('إجمالي العلب',(Math.round(boxes*100)/100).toLocaleString('en-US',{maximumFractionDigits:2}))+'<button type="button" id="novaLowKpi" class="nova-kpi nova-kpi-btn'+(fAct==='low'?' active':'')+'" aria-pressed="'+(fAct==='low')+'" title="'+tr('نقص مسجّل','Logged shortages')+': '+window.novaShortages.list().length+' — '+tr('تحت الحد الأدنى؛ اضغط للتصفية','below minimum; click to filter')+'"><small>'+tr('تحت الحد الأدنى','Below minimum')+'</small><strong>'+lowCnt+'</strong>'+(fAct==='low'?'<span class="nova-chip">'+tr('عرض الكل','Show all')+'</span>':'')+'</button>'+kpi('قيمة المخزون بسعر البيع',money(val))+nk+'</div>';})())
 +chipBar+trfBlock+(()=>{window.__novaRowRest=sh.length>40?{items:sh.slice(40),fn:rowFn}:null;return cards(hd,rows(sh.slice(0,40),rowFn)).replace('nova-data-table nova-cards','nova-data-table nova-cards nova-prod-cards').replace('class="nova-panel"','class="nova-panel nova-prod-panel"').replace('لا توجد نتائج مطابقة',emptyStock(pr));})().replace('البيانات التجريبية',real?'الأسعار':'الأصناف <span class="nova-demo-chip">عرض تجريبي</span>')+(filteredList.length>shown.length?'<div class="nova-stock-more-bar">'+tr('يعرض أول '+shown.length+' من '+filteredList.length+' صنف','Showing the first '+shown.length+' of '+filteredList.length+' items')+' <button type="button" id="novaStockMore" class="btn btn-secondary nova-return-btn" style="'+(_MHS)+'">'+tr('عرض المزيد 300','Show 300 more')+'</button></div>':''); // Show 300 more
 }else if(page==='customers'){
 const qNs=q.replace(/\s+/g,''),qPk=phoneKeyOf({phone:q}),custAll=qNs?customers.filter(x=>['name','phone'].some(k=>nAr(x[k]).replace(/\s+/g,'').includes(qNs))||(qPk.length>=7&&phoneKeyOf(x).includes(qPk))):customers; /* R120: a number typed in any form (0…, +20…, 0020…, Arabic digits) also finds the same number written in another form */
 const debtMap={},overdueMap={},stmtSet=new Set();let ledgerCust=[];try{const l=ledger();if(l){ledgerCust=l.customers();ledgerCust.forEach(x=>{debtMap[x.customerId]=x.balance;try{const g=l.aging(x.customerId);overdueMap[x.customerId]=(g.total-g.current)>0.005}catch(e){}})}const cr=JSON.parse(localStorage.getItem('nova.credit')||'null');if(cr&&Array.isArray(cr.moves))for(let i=0;i<cr.moves.length;i++){const m=cr.moves[i];if(m&&m.customerId!=null&&m.type!=='reversal')stmtSet.add(String(m.customerId))}}catch(e){}
 const debtors=ledgerCust.filter(x=>x.balance>0);const debtTotal=Math.round(debtors.reduce((t,x)=>t+x.balance,0)*100)/100;
 const dupPhone=new Set(),_pc={};customers.forEach(x=>{const k=phoneKeyOf(x);if(k&&k.length>=9)_pc[k]=(_pc[k]||0)+1});Object.keys(_pc).forEach(k=>{if(_pc[k]>1)dupPhone.add(k)});
 const cf=window.__novaCustFilter||'all',cfTests={all:()=>true,debtors:c=>(debtMap[String(c.id)]||0)>0,late:c=>(debtMap[String(c.id)]||0)>0&&overdueMap[String(c.id)],refill:c=>!!(window.novaChronic&&window.novaChronic.dueList(c).length)};
 const cfLbl={all:tr('الكل','All'),debtors:tr('مدينون','Debtors'),late:tr('متأخرون','Overdue'),refill:tr('مستحقة للصرف','Refill due')};
 const list=custAll.filter(cfTests[cf]||cfTests.all).sort((x,y)=>(debtMap[String(y.id)]||0)-(debtMap[String(x.id)]||0));
 const cs=(window.__novaSort&&window.__novaSort.page==='customers')?window.__novaSort:{},cv={name:c=>c.name,debt:c=>debtMap[String(c.id)]||0},csl=cs.key&&cv[cs.key]?list.slice().sort((a,b)=>{const x=cv[cs.key](a),y=cv[cs.key](b),r=cs.key==='name'?String(x).localeCompare(String(y),'ar'):(Number(x)||0)-(Number(y)||0);return cs.dir==='desc'?-r:r}):list,csb=(l,k)=>{const d=cs.key===k?cs.dir:'none';return '<button type="button" class="nova-sort-btn" data-sort="'+k+'" data-sort-dir="'+d+'"><span>'+l+'</span><svg class="nova-sort-ico" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(d==='asc'?'<path d="M12 19V5M5 12l7-7 7 7"/>':d==='desc'?'<path d="M12 5v14M19 12l-7 7-7-7"/>':'<path d="M8 9l4-4 4 4M8 15l4 4 4-4"/>')+'</svg></button>'};
 const custRowFn=c=>{const idStr=String(c.id),d=debtMap[idStr]||0;return '<tr tabindex="0" class="nova-row-focus" data-cust-row="'+esc(c.id)+'" aria-haspopup="dialog"><td data-label="الاسم" class="nova-cust-name">'+(()=>{const m=/^(.*?)\s*\(([A-Za-z][A-Za-z0-9 .%\/+'-]*)\)\s*$/.exec(String(c.name==null?'':c.name));return '<div class="nova-cust-namebox">'+(m&&/[\u0600-\u06FF]/.test(m[1])?'<span class="nova-cust-ar" dir="rtl">'+esc(m[1])+'</span><span class="nova-cust-en" dir="ltr">'+esc(m[2])+'</span>':'<span class="nova-cust-ar" dir="auto">'+esc(c.name)+'</span>')+'</div>'})()+((window.novaChronic&&window.novaChronic.dueList(c).length)?' <span class="nova-chip" data-refill-badge="'+esc(c.id)+'" style="color:#ffcf6b">'+tr('مستحقة للصرف','Refill due')+'</span>':'')+'</td><td dir="ltr" class="nova-num nova-cust-phone" data-label="الهاتف">'+'<span class="nova-phone-row">'+esc(phShow(c.phone))+(dupPhone.has(phoneKeyOf(c))?'<span class="nova-chip nova-dup-chip" title="'+esc(tr('نفس الرقم مسجّل على أكتر من عميل','The same number is on more than one customer'))+'">'+tr('رقم مكرر','Shared number')+'</span>':'')+'</span></td><td class="nova-num" data-label="المديونية" data-debt="'+esc(c.id)+'" data-has-debt="'+(d>0?'1':'0')+'"'+(d>0?' style="color:#ff8a8f;font-weight:700"':'')+'>'+money(d)+'</td><td class="nova-cust-acts">'+(d>0?'<button type="button" class="btn btn-secondary nova-pay-btn" data-pay-debt="'+esc(c.id)+'" aria-label="'+esc(tr('سداد مديونية — ','Pay debt — ')+c.name)+'">'+tr('سداد','Pay')+'</button>':'')+'<button type="button" class="btn btn-secondary nova-detail-btn" data-cust-detail="'+esc(c.id)+'" aria-label="'+esc(tr('تفاصيل العميل — ','Customer details — ')+c.name)+'">'+tr('تفاصيل','Details')+'</button>'+(/^DEMO-/.test(idStr)&&!(d>0)&&!(Array.isArray(c.pastInvoices)&&c.pastInvoices.length)?'<button type="button" class="btn btn-secondary nova-del-btn" data-cust-del="'+esc(c.id)+'" aria-label="'+esc(tr('حذف العميل — ','Remove customer — ')+c.name)+'">'+tr('حذف','Remove')+'</button>':'')+'</td></tr>'};
 window.__novaRowRest=csl.length>14?{tbId:'novaRows',items:csl.slice(14,50),fn:custRowFn}:null;window.__nxCA=csl;window.__nxCF=custRowFn;
 const dupAll=[...dupPhone].map(k=>({k,who:customers.filter(x=>phoneKeyOf(x)===k)})),dupGroups=dupAll.slice(0,3),dupMore=dupAll.length-dupGroups.length; /* R119: the warning is there from the first screen and never changes with the search (zero motion) */
 const shPh=ph=>'<bdi dir="ltr">'+esc(phShow(ph))+'</bdi>';
 const dupBanner=dupGroups.length?'<div class="nova-dup-slot nova-dup-banner" id="novaDupBanner" role="alert"><div class="nova-dup-in'+(window.__novaDupOpen?' open':'')+'" tabindex="0" role="button" aria-expanded="'+!!window.__novaDupOpen+'" title="'+tr('اضغط لعرض التحذير كله','Press to show the whole warning')+'"><span class="nova-dup-txt"><b>'+tr('تنبيه — رقم مكرر: ','Shared number: ')+'</b><span class="nova-dup-s">'+shPh((dupGroups[0].who[0]||{}).phone)+tr(' على ',' on ')+dupGroups[0].who.length+tr(' عملاء',' customers')+(dupGroups.length+dupMore>1?tr(' — +'+(dupGroups.length+dupMore-1)+' أرقام مكررة تانية',' — +'+(dupGroups.length+dupMore-1)+' more numbers'):'')+'</span><span class="nova-dup-f">'+dupGroups.map(g=>shPh((g.who[0]||{}).phone)+' '+tr('مسجّل على ','is on ')+g.who.length+tr(' عملاء: ',' customers: ')+g.who.map(x=>esc(x.name)+((debtMap[String(x.id)]||0)>0?' ('+money(debtMap[String(x.id)])+')':'')).join('، ')).join(' — ')+(dupMore>0?' — +'+dupMore:'')+'. '+tr('اختار العميل بالاسم قبل السداد؛ Enter ما بيختارش لوحده.','Pick the customer by name before paying; Enter does not choose for you.')+'</span></span><span class="nova-dup-more" aria-hidden="true"><span class="nova-dup-m1">'+tr('اضغط لعرض الكل','Press to see all')+' ▾</span><span class="nova-dup-m2">'+tr('إخفاء','Hide')+' ▴</span></span></div></div>':'<div class="nova-dup-slot" id="novaDupSlot" aria-hidden="true"></div>'; /* R122: the warning always owns the same 44px slot (one line, the whole text opens as an overlay), so it appearing or disappearing never moves the list */
 const custChipKeys=['all','debtors','late'].concat((cf==='refill'||custAll.some(cfTests.refill))?['refill']:[]);
 const custChips='<div class="nova-stock-chips" id="novaCustChips" role="group" aria-label="'+tr('تصفية العملاء','Customer filter')+'">'+custChipKeys.map(k=>'<button type="button" class="nova-stock-chip'+(cf===k?' active':'')+'" data-cust-filter="'+k+'" aria-pressed="'+(cf===k)+'">'+cfLbl[k]+' <b data-cust-count="'+k+'">'+customers.filter(cfTests[k]).length+'</b></button>').join('')+'</div>';
 content=subBar('customers')+head(title,tr('عملاء هذا الجهاز؛ تذكير إعادة الصرف بعد 30 يومًا من آخر صرف مسجّل، وليس وصفة أو موافقة للصرف.','Customers on this device; refill reminders start 30 days after the last recorded supply and are not a prescription or approval.'),true).replace(/<input class="nova-page-search" id="novaFilter"[^>]*>/,m=>'<span class="nova-search-wrap">'+m+(qNs?'<span class="nova-search-count" id="novaSearchCount" aria-live="polite">'+tr('نتائج البحث: ','Search results: ')+list.length+tr(' من ',' of ')+customers.length+'</span>':'')+'<button type="button" id="novaFilterClear" class="nova-search-clear" aria-label="'+tr('مسح البحث','Clear search')+'" title="'+tr('مسح البحث','Clear search')+'" hidden>×</button></span>')
 .replace(/<\/div>$/,'<button type="button" class="btn btn-primary" id="novaCustAdd" style="min-height:44px">'+tr('إضافة عميل','Add customer')+'</button></div>')
 +('<div class="nova-kpis">'+kpi('العملاء',customers.length)+kpi(tr('إجمالي المديونية','Total debt'),'<span id="novaDebtTotal"'+(Math.round(debtTotal*100)>0?' style="color:#ff8a8f"':'')+'>'+money(debtTotal)+'</span>')+kpi(tr('عدد المدينين','Debtors'),'<span id="novaDebtorCount">'+debtors.length+'</span>')+'</div>')+custChips+'<button type="button" class="btn btn-secondary" id="novaCustReqGo" data-tool-go="novaCustomerRequests">'+tr('طلبات العملاء ←','Customer requests →')+'</button>'
 +dupBanner+(list.length?cards([csb('الاسم','name'),'الهاتف',csb('المديونية','debt'),''],rows(csl.slice(0,14),custRowFn)):(!list.length&&filter.trim()?'<div class="nova-panel nova-empty-card" id="novaCustEmpty" role="status"><strong>'+tr('لا توجد نتائج لـ «','No results for “')+esc(filter.trim())+tr('»','”')+'</strong><span>'+tr('جرّب اسمًا أو رقم هاتف آخر.','Try a different name or phone number.')+'</span><button type="button" class="btn btn-secondary nova-return-btn" id="novaCustClear" style="min-height:44px">'+tr('مسح البحث','Clear search')+'</button></div>':(!customers.length?'<div class="nova-panel nova-empty-card" id="novaCustEmpty" role="status"><strong>'+tr('لا يوجد عملاء بعد','No customers yet')+'</strong><span>'+tr('أضف عميلًا لتتبّع المديونية وسجل الفواتير.','Add a customer to track balance due and invoice history.')+'</span><button type="button" class="btn btn-secondary nova-return-btn" id="novaCustAddEmpty" style="min-height:44px">'+tr('إضافة عميل','Add customer')+'</button></div>':tr('لا يوجد عملاء ضمن هذا الفلتر','No customers match this filter')))).replace('البيانات التجريبية',tr('عملاء هذا الجهاز','Customers on this device'));
 }else if(page==='invoices'){
 const fTrim=String(filter||'').trim();
 const invPer=window.__novaInvPer||'today',effPer=fTrim?'all':invPer,invNow=new Date();
 const dayOf=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime();
 const today0=dayOf(invNow),yday0=new Date(invNow.getFullYear(),invNow.getMonth(),invNow.getDate()-1).getTime(),week0=new Date(invNow.getFullYear(),invNow.getMonth(),invNow.getDate()-6).getTime(),month0=new Date(invNow.getFullYear(),invNow.getMonth(),1).getTime();
 const pStart=effPer==='today'?today0:effPer==='yday'?yday0:effPer==='week'?week0:effPer==='month'?month0:effPer==='range'&&/^\d{4}-\d{2}-\d{2}$/.test(window.__novaInvFrom||'')?new Date(window.__novaInvFrom+'T00:00:00').getTime():null;
 const pEnd=effPer==='today'?today0+864e5:effPer==='yday'?today0:effPer==='week'?today0+864e5:effPer==='month'?new Date(invNow.getFullYear(),invNow.getMonth()+1,1).getTime():effPer==='range'&&/^\d{4}-\d{2}-\d{2}$/.test(window.__novaInvTo||'')?new Date(window.__novaInvTo+'T00:00:00').getTime()+864e5:null;
 const invStateKey=effPer+'|'+(window.__novaInvFrom||'')+'|'+(window.__novaInvTo||'')+'|'+fTrim;
 if(window.__novaInvStateKey!==invStateKey){window.__novaInvStateKey=invStateKey;window.__novaInvLimit=50}
 const archOn=!!(window.novaArchive&&window.novaArchive.ready);
 const deviceRecords=window.novaSales?(window.novaSales.uiList?window.novaSales.uiList(pStart===null&&archOn?0:pStart):window.novaSales.list()):[];
 /* ARCH-02: an invoice number that is not here may be in the archive */ {const fc=invoiceCode(fTrim);if(fc&&/\d{2,}/.test(fc)&&window.novaArchive&&window.novaArchive.lookup&&archOn&&window.__novaArchLooked!==fc&&!deviceRecords.some(x=>invoiceCode(x.number)===fc)){window.__novaArchLooked=fc;window.novaArchive.lookup(fc).then(s=>{if(!s&&/^\d+$/.test(fc))return window.novaArchive.lookup('S-'+fc.padStart(6,'0'));return s})}}
 const demoDeviceRecords=deviceRecords.filter(x=>x.source==='DEMO');
 const realRecs=deviceRecords.filter(x=>x.source!=='DEMO');
 const hasAnySaved=realRecs.length>0||(window.novaSales&&window.novaSales.list().some(x=>x.source!=='DEMO'))||(archOn&&window.novaArchive.cache&&window.novaArchive.cache.sales.some(x=>x.source!=='DEMO'))||!!window.__novaArchHasAny;
 if(!hasAnySaved&&window.novaArchive&&window.novaArchive.available&&!window.__novaArchCounted&&typeof window.novaArchive.count==='function'){window.__novaArchCounted=true;window.novaArchive.count().then(c=>{window.__novaArchHasAny=c>0;if(c>0&&document.body&&document.body.dataset&&document.body.dataset.activePage==='invoices')render('invoices',filter)}).catch(()=>{})}
 const per=effPer;
 const inPerMs=at=>{if(per==='all')return true;const t=typeof at==='number'?at:Date.parse(at);if(!Number.isFinite(t))return false;return (pStart===null||t>=pStart)&&(pEnd===null||t<pEnd)};
 const fCode=fTrim?invoiceCode(fTrim):'',fKey=fTrim&&/^S-?\d+$/.test(fCode)?invoiceKey(fTrim):'';
 const exact=fTrim?realRecs.filter(x=>invoiceCode(x.number)===fCode||(fKey&&invoiceKey(x.number)===fKey)):[];
 let sl=exact;
 if(!sl.length){
  const phoneQuery=fTrim&&/^[+٠-٩۰-۹0-9 ()-]+$/.test(fTrim)?invoicePhone(fTrim):'';
  const phoneByCustomer=q?new Map(customers.map(c=>[String(c.id),invoicePhone(c.phone)])):null;
  sl=realRecs.filter(x=>{
   if(!inPerMs(x.at))return false;
   if(!q)return true;
   const cust=x.customer||tr('عميل نقدي','Walk-in Customer');
   if(nAr(x.number).includes(q)||nAr(cust).includes(q)||nAr(window.NovaFmt.formatDateTime(x.at)).includes(q))return true;
   if(x.lines&&x.lines.some(l=>nAr(l.name).includes(q)))return true;
   if(phoneQuery){const ph=x.phone?invoicePhone(x.phone):(phoneByCustomer.get(String(x.customerId))||'');if(ph.includes(phoneQuery))return true}
   return false;
  });
 }
 const lim=window.__novaInvLimit||50,shownRecs=sl.slice(0,lim);window.__nxInvSl=sl;
 const allRets=window.novaSales?(window.novaSales.uiReturns?window.novaSales.uiReturns():window.novaSales.returns()):[];
 const retsBySale=new Map();
 if(shownRecs.length&&allRets.length){
  const shownIds=new Set(shownRecs.map(x=>x.id));
  for(let i=0;i<allRets.length;i++){const r=allRets[i];if(r&&shownIds.has(r.saleId)){let a=retsBySale.get(r.saleId);if(!a){a=[];retsBySale.set(r.saleId,a)}a.push(r)}}
 }
 const saved=shownRecs.map(x=>{
  const rs=retsBySale.get(x.id)||[];
  let retAmt=0,cx=false;const rq={};
  for(let i=0;i<rs.length;i++){const r=rs[i];retAmt+=Number(r.amount)||0;if(r.kind==='cancel')cx=true;if(Array.isArray(r.lines))for(let j=0;j<r.lines.length;j++){const l=r.lines[j];rq[l.idx]=(rq[l.idx]||0)+l.qty}}
  const L=x.lines||[],full=L.length>0&&L.every((l,k)=>l.qty-(rq[k]||0)<=0);
  return {at:x.at,sid:x.id,ret:Math.round(retAmt*100)/100,cx,id:x.number,date:window.NovaFmt.formatDateTime(x.at),customer:x.customer||tr('عميل نقدي','Walk-in Customer'),total:x.total,pay:payLbl(x.payment),items:L.map(l=>l.name+' ×'+l.qty).join('، '),hist:retHistory(x.id,L,rs),full};
 });
 const perBar=hasAnySaved?'<div class="nova-inv-per" role="group" aria-label="'+tr('الفترة','Period')+'">'+[['all',tr('الكل','All')],['today',tr('اليوم','Today')],['month',tr('الشهر','This month')]].map(p=>'<button type="button" class="chip" data-inv-per="'+p[0]+'" aria-pressed="'+(per===p[0])+'">'+p[1]+'</button>').join('')+'<span data-inv-range></span></div>':'';
 const compactItems=t=>{const p=String(t||'').split('، ').map(x=>x.replace(/\s*\([A-Za-z0-9 .,&\/%+-]+\)/g,'').trim()).filter(Boolean);return p.length>2?p.slice(0,2).join('، ')+tr(' +'+(p.length-2)+' أصناف',' +'+(p.length-2)+' more'):p.join('، ')};
 const invRowFn=i=>'<tr class="nova-invoice-row"><td dir="ltr" data-label="رقم الفاتورة"><button type="button" class="nova-invoice-number" data-invoice-details="'+esc(i.sid)+'" aria-label="'+tr('افتح فاتورة ','Open invoice ')+esc(i.id)+'">'+esc(i.id)+'</button></td><td dir="ltr" data-label="التاريخ">'+esc(i.date)+'</td><td data-label="العميل">'+esc(i.customer)+'</td><td data-label="الدفع">'+esc(i.pay)+'</td><td data-label="القيمة">'+money(i.total)+'</td><td data-label="المرتجع">'+(i.ret>0?money(i.ret):'—')+(i.cx?' <span class="nova-ret-badge nova-ret-cx" data-ret-status="cancelled">'+tr('ملغاة','Cancelled')+'</span>':i.full?' <span class="nova-ret-badge nova-ret-full" data-ret-status="full">'+tr('مرتجع بالكامل','Fully returned')+'</span>':i.ret>0?' <span class="nova-ret-badge nova-ret-part" data-ret-status="partial">'+tr('مرتجع جزئي','Partially returned')+'</span>':'')+i.hist+'</td><td data-label="الأصناف" title="'+esc(i.items)+'">'+esc(compactItems(i.items))+'</td><td class="nova-actions" data-label="إجراء">'+(i.full?'<button type="button" class="nova-return-btn nova-act-return nova-act-done" data-return-done="'+esc(i.sid)+'" aria-disabled="true" disabled title="'+(i.cx?tr('الفاتورة ملغاة — لا يوجد ما يُرجع','Invoice cancelled — nothing left to return'):tr('تم إرجاع كل الأصناف — لا يوجد ما يُرجع','All items returned — nothing left to return'))+'">'+tr('تم الإرجاع بالكامل','Fully returned')+'</button>':'<button type="button" class="nova-return-btn nova-act-return" data-return="'+esc(i.sid)+'" title="'+tr('مرتجع / إلغاء','Return / Void')+'">'+tr('مرتجع','Return')+'</button>')+'<button type="button" class="nova-return-btn nova-act-ghost" data-reprint="'+esc(i.sid)+'" title="'+tr('إعادة طباعة نسخة','Reprint Copy')+'">'+tr('نسخة','Copy')+'</button></td></tr>';
 if(saved.length>20)window.__novaRowRest={tbId:'novaInvRows',items:saved.slice(20),fn:invRowFn};
 const savedBlock=hasAnySaved?perBar+'<div class="nova-kpis">'+kpi(tr('فواتير محفوظة','Saved invoices'),sl.length.toLocaleString('en-US'))+'</div>' // TOUR-FIX: the money totals live in «الحسابات»
  +'<div class="nova-panel nova-inv-panel"><div style="overflow:auto"><table class="nova-data-table nova-cards"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>العميل</th><th>الدفع</th><th>القيمة</th><th>المرتجع</th><th>الأصناف</th><th>إجراء</th></tr></thead><tbody id="novaInvRows">'+rows(saved.slice(0,20),invRowFn)+(sl.length?'':'<tr><td colspan="8" role="status">'+(!fTrim&&per==='today'?tr('مفيش فواتير النهارده','No invoices today')+' <button type="button" class="btn btn-secondary nova-return-btn" data-inv-per="all" style="'+(_MHS)+'">'+tr('اعرض كل الفواتير','Show all invoices')+'</button>':tr('لا توجد فواتير مطابقة للبحث','No invoices match your search'))+'</td></tr>')+'</tbody></table></div></div>'+(sl.length>saved.length?'<div class="nova-stock-more-bar" id="novaInvMoreBar">'+tr('يعرض أول '+saved.length.toLocaleString('en-US')+' من '+sl.length.toLocaleString('en-US')+' فاتورة','Showing the first '+saved.length+' of '+sl.length+' invoices')+' <button type="button" id="novaInvMore" class="btn btn-secondary nova-return-btn" style="'+(_MHS)+'">'+tr('عرض المزيد 50','Show 50 more')+'</button></div>':'')
  :(!hasAnySaved&&demoDeviceRecords.length?'<div class="nova-panel nova-empty-card" role="status"><strong>'+tr('فواتير مسجّلة على أصناف العرض التجريبي','Recorded invoices for demo items')+' ('+demoDeviceRecords.length+')</strong><span>'+tr('هذه الفواتير محفوظة على جهازك لأصناف العرض التجريبي.','These invoices are saved on your device for demo items.')+'</span></div>':'<div class="nova-panel nova-empty-card" role="status"><strong>'+tr('لسه مفيش فواتير','No saved invoices yet')+'</strong><span>'+tr('أول ما تبيع، الفاتورة هتظهر هنا.','Complete a sale to save its invoice on this device.')+'</span><button type="button" class="btn btn-primary" id="novaInvStartSale">'+tr('ابدأ فاتورة','Start an invoice')+'</button></div>');
 const list=filtered(getInv(),['id','customer','date','branch']);
 content=subBar('invoices')+head(title,tr('فواتير محفوظة على هذا الجهاز؛ بيانات العرض منفصلة. تتزامن مع الأجهزة الأخرى عند تفعيل المزامنة.','Invoices saved on this device; demo records are separate. Synced to other devices when sync is on.')).replace(/<\/div>$/,'<details class="nova-kebab"><summary aria-label="'+tr('المزيد','More')+'">⋯</summary><div class="nova-kebab-pop"><button type="button" id="novaSalesExport" class="btn btn-secondary nova-return-btn">'+tr('تصدير نسخة احتياطية (JSON)','Export backup (JSON)')+'</button></div></details></div>')
  +'<form id="novaInvoiceSearch" role="search" class="nova-invoice-search"><input class="nova-page-search" id="novaFilter" type="search" dir="auto" autocomplete="off" enterkeyhint="search" aria-label="'+tr('بحث عن فاتورة','Find invoice')+'" placeholder="'+tr('العميل، الموبايل، رقم الفاتورة أو الباركود','Customer, phone, invoice no. or barcode')+'"><span id="novaInvoiceSearchStatus" class="nova-invoice-search-status" role="status"></span></form>'+savedBlock
 +(demoDeviceRecords.length?'<details class="nova-demo-wm" open><summary>'+tr('فواتير مسجّلة لأصناف العرض التجريبي','Saved demo-item invoices')+' ('+demoDeviceRecords.length+')</summary><p>'+tr('هذه الفواتير مسجّلة محليًا على أصناف العرض التجريبي.','These sales were recorded locally for demo catalog items.')+'</p>'+demoDeviceRecords.map(x=>'<div style="padding:8px"><bdi dir="ltr">'+esc(x.number)+'</bdi> · '+esc(window.NovaFmt.formatDateTime(x.at))+' · '+money(x.total)+' · '+tr('تجريبي','Demo')+'</div>').join('')+'</details>':'')
  +(window.NOVA_DEMO_MODE&&getInv().length?'<details class="nova-demo-wm"><summary>'+tr('فواتير تجريبية — منفصلة عن فواتير الجهاز','Demo invoices — separate from device invoices')+'</summary>'+'<div class="nova-kpis">'+kpi('عدد الفواتير',getInv().length)+kpi('إجمالي القيمة',money(getInv().reduce((s,i)=>s+i.total,0)))+kpi('متوسط الفاتورة',money(getInv().length?getInv().reduce((s,i)=>s+i.total,0)/getInv().length:0))+kpi('الأصناف المباعة',getInv().reduce((s,i)=>s+(i.items||[]).reduce((n,x)=>n+x.qty,0),0))+'</div>'
 +cards(['رقم الفاتورة','التاريخ','العميل','القيمة','الأصناف'],rows(list,i=>'<tr><td dir="ltr" data-label="رقم الفاتورة">'+esc(i.id)+'</td><td dir="ltr" data-label="التاريخ">'+esc(i.date)+'</td><td data-label="العميل">'+esc(i.customer)+'</td><td data-label="القيمة">'+money(i.total)+'</td><td data-label="الأصناف">'+esc((i.items||[]).length)+'</td></tr>'))+'</details>':'');
 }else if(page==='reports'){
 const isShiftView=!!(document.body&&document.body.dataset&&document.body.dataset.novaView==='shift');
 const sum=isShiftView?0:getInv().reduce((s,i)=>s+i.total,0);
 const nowD=new Date(),sod=new Date(nowD.getFullYear(),nowD.getMonth(),nowD.getDate()).getTime();
 const per=isShiftView?'day':(window.__novaRepPeriod||'day');
 const plOf=p=>p==='yesterday'?tr('أمس','Yesterday'):p==='sinceclose'?tr('من آخر إقفال','Since last close'):p==='custom'?(()=>{const dm=x=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(x||'');return m?(+m[3])+'/'+(+m[2]):''},f=window.__novaRepFrom||'',t=window.__novaRepTo||'';return f&&f===t?tr('يوم ','Day ')+dm(f):f||t?tr('من ','From ')+dm(f)+tr(' إلى ',' to ')+dm(t):tr('نطاق مخصص','Custom range')})():p==='day'?tr('اليوم','Today'):p==='week'?tr('آخر 7 أيام','Last 7 days'):tr('الشهر','This month');
 const pl=plOf(per);
 let svAny=isShiftView?1:0,sv=[],today=[],rets=[],retTotal=0,retToday=0,roundToday=0,by={},byRev={},split={cash:0,card:0,credit:0,wallet:0,instapay:0,fawry:0},dr;
 const tot=a=>a.reduce((s,x)=>s+(Number(x.total)||0),0),rnd=a=>Math.round(a.reduce((s,x)=>s+(Number(x.rounding)||0),0)*100)/100,from7=new Date(nowD.getFullYear(),nowD.getMonth(),nowD.getDate()-6).getTime(),mStart=new Date(nowD.getFullYear(),nowD.getMonth(),1).getTime();
 if(isShiftView){
  dr=window.novaDrawerExpected({nowMs:nowD.getTime()});
  split.cash=dr.cashSales;split.card=dr.cardSales;split.wallet=dr.walletSales;
  const g=dr.cashSales+dr.cardSales+dr.walletSales;
  window.__novaRepData={per,vat:dr.vat||0,sales:g,returns:dr.cashReturns,net:g-dr.cashReturns,count:dr.count||0,split,shiftCashSales:dr.cashSales,shiftCardSales:dr.cardSales,shiftWalletSales:dr.walletSales,cashReturns:dr.cashReturns,drawer:dr.drawer,cashDebt:dr.cashDebt,cashOut:dr.cashOut,vaultOut:dr.vaultOut||0,float:dr.float,expected:dr.expected,counted:null,shiftClosedNow:!dr.isOpen};
 }else{
  const sv0=window.novaSales?(window.novaSales.listRO?window.novaSales.listRO():window.novaSales.list()):[];svAny=sv0.length||(window.novaStock&&window.novaStock._fold&&window.novaStock._fold.state().count)||0;
  const lastClose=(()=>{try{const a=JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1')||'[]');return Array.isArray(a)&&a.length?Number(a[a.length-1].at)||0:0}catch(e){return 0}})();
  const parseD=v=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||'');return m?new Date(+m[1],+m[2]-1,+m[3]).getTime():NaN};
  const cFrom=parseD(window.__novaRepFrom),cTo=parseD(window.__novaRepTo),nowMs=nowD.getTime(),mEnd=new Date(nowD.getFullYear(),nowD.getMonth()+1,1).getTime();
  const perFrom=per==='day'?sod:per==='yesterday'?sod-864e5:per==='sinceclose'?lastClose:per==='week'?from7:per==='custom'?(isNaN(cFrom)?-Infinity:cFrom):mStart;
  const perTo=per==='day'?sod+864e5:per==='yesterday'?sod:per==='sinceclose'||per==='week'?nowMs+1:per==='custom'?(isNaN(cTo)?Infinity:cTo+864e5):mEnd;
  var inPer=t=>{const ms=typeof t==='number'?t:Date.parse(t);return per==='sinceclose'?(ms>perFrom&&ms<perTo):(ms>=perFrom&&ms<perTo)};
  const repFrom=per==='day'?sod:per==='yesterday'?sod-864e5:per==='week'?from7:per==='sinceclose'?(lastClose||null):per==='custom'?(isNaN(cFrom)?null:cFrom):new Date(nowD.getFullYear(),nowD.getMonth(),1).getTime();
  let shOpen0=0;try{shOpen0=Number((JSON.parse(localStorage.getItem('nova-rx-shift-v1')||'{}')||{}).openedAt)||0}catch(e){}
  sv=window.novaSales&&window.novaSales.uiList?window.novaSales.uiList(repFrom==null?null:(shOpen0?Math.min(repFrom,shOpen0):repFrom)):sv0;
  today=sv.filter(x=>inPer(x.at));
  rets=window.novaSales?(window.novaSales.uiReturns?window.novaSales.uiReturns():window.novaSales.returns()):[];retTotal=rets.reduce((s,r)=>s+(Number(r.amount)||0),0);retToday=rets.filter(r=>inPer(r.at)).reduce((s,r)=>s+(Number(r.amount)||0),0);
  const repRq=new Map();for(let i=0;i<rets.length;i++){const r=rets[i];if(!r||r.saleId==null)continue;let m=repRq.get(r.saleId);if(!m){m=Object.create(null);repRq.set(r.saleId,m)}if(r.kind==='cancel')m.__cx=1;else if(Array.isArray(r.lines))for(let j=0;j<r.lines.length;j++){const l=r.lines[j];m[l.idx]=(m[l.idx]||0)+l.qty}}
  today.forEach(x=>{const rq=repRq.get(x.id);(x.lines||[]).forEach((l,ix)=>{const q=rq&&rq.__cx?0:l.qty-((rq&&rq[ix])||0);if(q<=0)return;by[l.name]=(by[l.name]||0)+q;byRev[l.name]=(byRev[l.name]||0)+(l.qty?((l.price*l.qty)-(l.discount||0))*q/l.qty:0)})});
  today.forEach(x=>{if(Array.isArray(x.tenders)&&x.tenders.length)x.tenders.forEach(t=>{if(split[t.method]!==undefined)split[t.method]+=Number(t.amount)||0});else if(split[x.payment]!==undefined)split[x.payment]+=Number(x.total)||0});
  roundToday=rnd(today);
  dr=window.novaDrawerExpected({nowMs:nowD.getTime(),sales:sv,returns:rets});
  window.__novaRepData={per,disc:today.reduce((a,x)=>a+saleDisc(x),0),vat:today.reduce((a,x)=>a+(Number(x.vat)||0),0),sales:tot(today),rounding:roundToday,returns:retToday,net:Math.round((tot(today)+roundToday-retToday)*100)/100,count:today.length,split,shiftCashSales:dr.cashSales,shiftCardSales:dr.cardSales,shiftWalletSales:dr.walletSales,cashReturns:dr.cashReturns,drawer:dr.drawer,cashDebt:dr.cashDebt,cashOut:dr.cashOut,vaultOut:dr.vaultOut||0,float:dr.float,expected:dr.expected,counted:null,shiftClosedNow:!dr.isOpen};
 }
 const shiftFloat=dr.float,shiftClosedNow=!dr.isOpen,shiftCashSales=dr.cashSales,cashRet=dr.cashReturns,drawer=dr.drawer,cashDebt=dr.cashDebt,cashOut=dr.cashOut,vaultOut=dr.vaultOut||0,shiftExpected=dr.expected;
 const shiftAllowed=!(window.novaPerms&&window.novaAuth&&window.novaAuth.hasAccounts&&window.novaAuth.hasAccounts()&&window.novaAuth.current&&window.novaAuth.current()&&!window.novaPerms.can('shift.close'));
 const perBar=isShiftView?'':'<div class="nova-rep-bar"><div class="nova-rep-seg" role="group" aria-label="'+tr('الفترة','Period')+'">'+[['day',tr('اليوم','Today')],['yesterday',tr('أمس','Yesterday')],['sinceclose',tr('من آخر إقفال','Since last close')],['week',tr('آخر 7 أيام','Last 7 days')],['month',tr('الشهر','This month')],['custom',tr('نطاق مخصص','Custom range')]].map(p=>'<button type="button" data-rep-period="'+p[0]+'" aria-pressed="'+(per===p[0])+'" class="'+(per===p[0]?'active':'')+'">'+p[1]+'</button>').join('')+'</div>'+(per==='custom'?'<div id="novaRepRange" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><label for="novaRepFrom">'+tr('من','From')+'</label><input id="novaRepFrom" type="date" value="'+esc(window.__novaRepFrom||'')+'" style="min-height:44px;padding:8px;'+(_INP)+'"><label for="novaRepTo">'+tr('إلى','To')+'</label><input id="novaRepTo" type="date" value="'+esc(window.__novaRepTo||'')+'" style="min-height:44px;padding:8px;'+(_INP)+'"></div>':'')+'<button type="button" id="novaPrintDay" class="btn btn-secondary nova-return-btn">🖨 '+(per==='day'?tr('طباعة تقرير نهاية اليوم','Print end-of-day report'):per==='month'?tr('طباعة تقرير الشهر','Print month report'):tr('طباعة تقرير الفترة','Print period report'))+'</button></div>';

 const repKpiHtml=()=>{if(isShiftView)return '';const pvFrom=per==='day'?sod-864e5:per==='week'?from7-7*864e5:new Date(nowD.getFullYear(),nowD.getMonth()-1,1).getTime(),pvTo=per==='day'?sod:per==='week'?from7:mStart,inPrev=t=>{const x=typeof t==='number'?t:Date.parse(t);return x>=pvFrom&&x<pvTo};
 const prevS=sv.filter(x=>inPrev(x.at)),prevR=rets.filter(r=>inPrev(r.at)).reduce((s,r)=>s+(Number(r.amount)||0),0);
 const cur={sales:tot(today),ret:retToday,net:Math.round((tot(today)+roundToday-retToday)*100)/100,inv:today.length},prv={sales:tot(prevS),ret:prevR,net:Math.round((tot(prevS)+rnd(prevS)-prevR)*100)/100,inv:prevS.length};
 const delta=k=>{const p=prv[k],c=cur[k];if(!(p>0))return '<span class="nova-kpi-delta" data-delta="'+k+'" data-dir="none" hidden></span>';/* NUM-04: nothing to compare → say nothing (was the same sentence on 4 cards) */if(!(cur.sales>0||cur.ret>0||cur.inv>0))return '<span class="nova-kpi-delta" data-delta="'+k+'" data-dir="none">'+tr('لسه مفيش حركة في الفترة دي','No activity yet in this period')+'</span>';const pc=Math.round((c-p)/p*100),good=k==='ret'?pc<0:pc>0,bad=k==='ret'?pc>0:pc<0,dir=good?'up':bad?'down':'flat';return '<span class="nova-kpi-delta" data-delta="'+k+'" data-dir="'+dir+'" dir="ltr">'+(pc>0?'+':'')+pc+'% '+tr('عن الفترة السابقة','vs previous')+'</span>'};
 const pk=(k,l,v)=>'<div class="nova-kpi nova-kpi-period" data-kpi="'+k+'"><small>'+l+'</small><strong>'+v+'</strong>'+delta(k)+'</div>';
 const periodGrp='<section class="nova-kpi-group" id="novaKpiPeriod" aria-label="'+tr('الفترة','Period')+' — '+pl+'"><div class="nova-kpis nova-kpis-period">'+pk('sales',tr('مبيعات','Sales'),money(cur.sales))+pk('ret',tr('مرتجعات','Returns'),money(cur.ret))+pk('net',tr('صافي','Net'),money(cur.net))+pk('inv',tr('فواتير','Invoices'),cur.inv.toLocaleString('en-US'))+'</div></section>';
 const shown=new Set([money(cur.sales),money(cur.ret),money(cur.net)]),allT=[['all',tr('كل المبيعات المحفوظة','All saved sales'),tot(sv)],['ret',tr('إجمالي المرتجعات','Total returns'),retTotal],['net',tr('صافي المبيعات','Net sales'),Math.round((tot(sv)+rnd(sv)-retTotal)*100)/100],['avg',tr('متوسط الفاتورة','Average invoice'),tot(sv)/sv.length]];
 const keep=[];allT.forEach(t=>{const m=money(t[2]);if(!(Math.abs(t[2])>0.004)||shown.has(m))return;shown.add(m);keep.push('<div class="nova-kpi nova-kpi-total" data-kpi-total="'+t[0]+'"><small>'+t[1]+'</small><strong>'+m+'</strong></div>')});
 return periodGrp+(keep.length?'<section class="nova-kpi-group nova-kpi-group-quiet" id="novaKpiTotals" aria-label="'+tr('الإجمالي على هذا الجهاز','Totals on this device')+'"><h3 class="nova-kpi-group-title">'+tr('الإجمالي على هذا الجهاز','Totals on this device')+'</h3><div class="nova-kpis nova-kpis-totals">'+keep.join('')+'</div></section>':'')};
 const top=isShiftView?[]:Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,10);
 const bentoHtml=isShiftView?'':'<div class="nova-rep-bento">'
  +'<div class="nova-panel" id="novaPayBreakdown"><div class="nova-panel-title">'+tr('تقسيم طرق الدفع','Payment-method breakdown')+' — '+pl+'</div>'+(()=>{const payTot=split.cash+split.card+split.credit+split.wallet+split.instapay+split.fawry;window.__novaPayTot=payTot;return [['cash',tr('نقدي','Cash'),split.cash],['card',tr('بطاقة','Card'),split.card],['credit',tr('آجل','Credit'),split.credit],['wallet',tr('محفظة موبايل','Mobile wallet'),split.wallet],['instapay',tr('إنستاباي','InstaPay'),split.instapay],['fawry',tr('فوري','Fawry'),split.fawry],['rounding',tr('تقريب نقدي','Cash rounding'),roundToday],['returns',tr('مرتجعات','Returns'),-retToday]]})().filter(t=>t[0]==='returns'?retToday>0:t[0]==='rounding'?Math.abs(roundToday)>=0.005:(['cash','card','credit'].includes(t[0])||t[2]>0)).map(t=>{const payTot=window.__novaPayTot||0;const pc=t[0]==='returns'||t[0]==='rounding'||!payTot?'':' <small data-pay-share style="color:#9eacb9">('+Math.round(t[2]/payTot*100)+'%)</small>';return '<div data-pay-row="'+t[0]+'" data-amount="'+t[2].toFixed(2)+'" style="'+(_RS)+'"><span>'+t[1]+pc+'</span><strong>'+money(t[2])+'</strong></div>'}).join('')+'</div>'
  +(()=>{const pr=rets.filter(r=>inPer(r.at)),g={};pr.forEach(r=>{const k=retCat(r.reason);g[k]=g[k]||{n:0,amt:0};g[k].n++;g[k].amt+=Number(r.amount)||0});const cats=RET_REASONS.concat([['__other',tr('أخرى','Other')]]);return '<div class="nova-panel" id="novaRetReasons"><div class="nova-panel-title">'+tr('أسباب المرتجعات','Return reasons')+' — '+pl+'</div>'+(pr.length?cats.filter(c=>g[c[0]]).map(c=>'<div data-ret-reason-row="'+(c[0]==='__other'?'other':esc(c[0]))+'" data-count="'+g[c[0]].n+'" data-amount="'+g[c[0]].amt.toFixed(2)+'" style="display:flex;justify-content:space-between;gap:var(--sp-2);padding:6px 0;border-bottom:1px solid #2a3139"><span>'+esc(c[1])+' ('+g[c[0]].n+')</span><strong>'+money(g[c[0]].amt)+'</strong></div>').join(''):'<div data-ret-reasons-empty style="color:#9eacb9">'+tr('لا مرتجعات في هذه الفترة','No returns in this period')+'</div>')+'</div>'})()
  +'<div class="nova-panel" id="novaTopSellers"><div class="nova-panel-title">'+tr('الأكثر مبيعًا','Top sellers')+' — '+pl+'</div>'+(top.length?'<div data-top-head style="display:flex;gap:var(--sp-2);padding:6px 0;border-bottom:1px solid #2a3139;color:#9eacb9;font-size:13px"><span style="flex:1">'+tr('الصنف','Item')+'</span><span style="min-width:64px;text-align:end">'+tr('الكمية','Qty')+'</span><span style="min-width:96px;text-align:end">'+tr('الإيراد','Revenue')+'</span></div>'+top.map(t=>'<div data-top-row="'+esc(t[0])+'" data-qty="'+t[1]+'" data-revenue="'+(byRev[t[0]]||0).toFixed(2)+'" style="padding:6px 0;border-bottom:1px solid #2a3139"><div style="display:flex;gap:var(--sp-2)"><span style="flex:1">'+esc(t[0])+'</span><strong style="min-width:64px;text-align:end">'+t[1]+'</strong><strong style="min-width:96px;text-align:end">'+money(byRev[t[0]]||0)+'</strong></div><div aria-hidden="true" style="background:#29313a;height:5px;border-radius:3px;margin-top:5px;overflow:hidden"><div style="background:#76b8d5;height:100%;width:'+Math.round(t[1]/top[0][1]*100)+'%"></div></div></div>').join(''):'<div style="color:#9eacb9">'+tr('لا مبيعات في هذه الفترة','No sales in this period')+'</div>')+'</div>'
  +'</div>';
 const realBlock=(isShiftView&&!shiftAllowed)
  ?'<div class="nova-panel" id="novaShiftDenied" role="alert"><div class="nova-panel-title">'+tr('الوردية','Shift')+'</div><p>'+tr('ليس لديك صلاحية لفتح أو تقفيل الوردية.','Your role is not allowed to open or close shifts.')+'</p></div>'
  :(svAny||isShiftView)?perBar+repKpiHtml()+bentoHtml
   +'<div class="nova-panel" id="novaShiftClose" data-shift-state="'+(shiftClosedNow?'closed':'open')+'"><div class="nova-panel-title">'+tr('تقفيل الوردية','Close shift')+' — '+pl+'</div><div id="novaShiftOpenBody">'
   +'<label for="novaShiftFloat" style="display:block;margin-bottom:6px">'+tr('رصيد افتتاح الدرج','Opening float')+'</label><input id="novaShiftFloat" type="number" min="0" step="0.01" inputmode="decimal" value="'+(shiftFloat||'')+'" placeholder="0.00" style="width:100%;min-height:44px;padding:8px;margin-bottom:10px;'+(_INP)+'">'
   +[['card',tr('مبيعات فيزا','Card sales'),dr.cardSales],['wallet',tr('محافظ إلكترونية','E-wallets'),dr.walletSales]].map(t=>'<div data-shift-sale="'+t[0]+'" data-amount="'+t[2].toFixed(2)+'" style="'+(_RS)+'"><span>'+t[1]+'</span><strong>'+money(t[2])+'</strong></div>').join('')
   +[['cash',tr('مبيعات نقدية','Cash sales'),shiftCashSales],['ret',tr('مرتجعات نقدية','Cash returns'),-cashRet],['debt',tr('تحصيل مديونيات نقدًا','Cash debt collections'),cashDebt]].concat(cashOut?[['out',tr('مصروفات وسداد موردين من الدرج','Paid out of the drawer'),-cashOut]]:[]).concat(vaultOut?[['vault',tr('توريد للخزنة من الدرج','Transferred to vault'),-vaultOut]]:[]).map(t=>'<div data-shift-row="'+t[0]+'" data-amount="'+t[2].toFixed(2)+'" style="'+(_RS)+'"><span>'+t[1]+'</span><strong>'+money(t[2])+'</strong></div>').join('')
   +'<div id="novaShiftExpected" data-amount="'+shiftExpected.toFixed(2)+'" style="display:flex;justify-content:space-between;padding:8px 0"><span>'+tr('المتوقع في الدرج','Expected in drawer')+'</span><strong>'+money(shiftExpected)+'</strong></div>'
   +'<div id="novaShiftFormula" data-formula="'+[shiftFloat,shiftCashSales,-cashRet,cashDebt].concat(cashOut?[-cashOut]:[]).concat(vaultOut?[-vaultOut]:[]).map(n=>n.toFixed(2)).join('|')+'" style="color:#9eacb9;font-size:13px;padding-bottom:6px">'+tr('الصيغة: افتتاح + مبيعات نقدية − مرتجعات نقدية + تحصيل','Formula: opening + cash sales − cash returns + collections')+' = '+money(shiftFloat)+' + '+money(shiftCashSales)+' − '+money(cashRet)+' + '+money(cashDebt)+(cashOut?' − '+money(cashOut)+' '+tr('(مصروفات وسداد)','(paid out)'):'')+(vaultOut?' − '+money(vaultOut)+' '+tr('(توريد خزنة)','(to vault)'):'')+'</div>'
  +'<label for="novaShiftCount" style="display:block;margin:6px 0">'+tr('النقدي المعدود','Counted cash')+'</label><input id="novaShiftCount" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0.00" style="width:100%;min-height:44px;padding:8px;margin-bottom:10px;'+(_INP)+'">'
  +'<div id="novaShiftCountErr" role="alert" hidden style="color:#ff8a8a;font-weight:700;padding:0 0 8px"></div>'
  +'<div id="novaShiftDiff" role="status" aria-live="polite" data-diff="" data-state="" style="padding:8px 0;font-weight:700">'+tr('الفرق: أدخل المبلغ المعدود','Difference: enter counted cash')+'</div>'
  +'<label for="novaShiftNote" style="display:block;margin:6px 0">'+tr('ملاحظة الفرق','Difference note')+' <span id="novaShiftNoteReq" hidden>('+tr('مطلوبة','required')+')</span></label><textarea id="novaShiftNote" rows="2" maxlength="300" style="width:100%;min-height:44px;padding:8px;margin-bottom:6px;'+(_INP)+'"></textarea><div id="novaShiftNoteErr" role="alert" hidden style="color:#ff8a8a;font-weight:700;padding:0 0 8px"></div>'
  +'<div id="novaShiftMsg" role="alert" style="color:#ff5d5d;min-height:0"></div><div class="nova-shift-acts" style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" id="novaShiftDo" class="btn btn-primary nova-return-btn"'+(shiftClosedNow?' disabled aria-disabled="true"':'')+' style="min-height:44px;font-weight:700"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'+tr('تقفيل الوردية','Close shift')+'</button><button type="button" id="novaShiftPrint" class="btn btn-secondary nova-return-btn" style="min-height:44px">'+tr('طباعة تقرير الوردية','Print shift report')+'</button></div></div><div id="novaShiftLast" role="status" aria-live="polite" style="margin-top:10px;color:#9eacb9;font-size:13px"></div></div>'
  :'<div class="nova-panel nova-empty-card" id="novaRepEmpty" role="status"><svg class="nova-empty-ico" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg><strong>'+tr('لسه مفيش مبيعات','No saved sales yet')+'</strong><span>'+tr('الحسابات هتظهر هنا بعد أول بيعة.','Real reports appear after the first sale.')+'</span><button type="button" class="btn btn-primary nova-return-btn" id="novaRepStartSale" style="min-height:44px">'+tr('ابدأ بيع','Start a sale')+'</button></div>'
  +'<div class="nova-rep-example" id="novaRepSkeleton" role="note"><strong>'+tr('مثال ثابت لشكل التقرير — ليس تحميلًا ولا بيانات فعلية','Static report example — not loading or real data')+'</strong><div class="nova-kpis">'+[[tr('مبيعات مثال','Example sales'),'100.00'],[tr('مرتجعات مثال','Example returns'),'20.00'],[tr('صافي مثال','Example net'),'80.00']].map(v=>'<div class="nova-kpi"><small>'+v[0]+'</small><strong>'+v[1]+' EGP</strong></div>').join('')+'</div></div>';
 content=head(title,tr('حسابات هذا الجهاز فقط — الفترة: ','Reports from this device only — period: ')+pl)+realBlock+(svAny?'':'<p class="nova-rep-locked" id="novaRepLocked" role="note">'+tr('طباعة تقرير اليوم وتقفيل الوردية غير متاحين حتى تُسجَّل أول عملية بيع على هذا الجهاز.','Print and shift close are unavailable until the first sale is recorded on this device.')+'</p>')+(window.NOVA_DEMO_MODE&&!svAny?'<details id="novaDemoData" class="nova-demo-wm" data-demo="1" style="margin-top:18px"><summary style="cursor:pointer;min-height:44px;font-size:15px;color:#9eacb9">'+tr('بيانات تجريبية (للعرض فقط) — ليست مبيعاتك الفعلية','Demo data (display only) — not your actual sales')+'</summary>'
 +'<span class="nova-demo-badge" role="note">'+tr('تجريبي — أرقام وهمية وليست مبيعاتك','DEMO — fake numbers, not your sales')+'</span><div class="nova-kpis">'+kpi('مبيعات تجريبية',money(sum))+kpi('فواتير تجريبية',getInv().length)+kpi('متوسط الفاتورة',money(getInv().length?sum/getInv().length:0))+kpi('العملاء',customers.length)+'</div>'
 +'<div class="nova-panel"><div class="nova-panel-title">توزيع قيمة الفواتير التجريبية حسب العميل</div>'+rows(customers,c=>{const amount=(c.pastInvoices||[]).reduce((s,i)=>s+i.total,0);const width=sum?Math.round(amount/sum*100):0;return '<div style="padding:13px 18px;border-bottom:1px solid #2a3037"><div style="display:flex;justify-content:space-between;gap:var(--sp-2);font-size:12px;margin-bottom:8px"><span>'+esc(c.name)+'</span><strong>'+money(amount)+'</strong></div><div style="background:#29313a;height:7px;border-radius:var(--r-1);overflow:hidden"><div style="background:#76b8d5;height:100%;width:'+width+'%"></div></div></div>'})+'</div></details>':'');
 }else if(page==='settings'){
 content=head(title,tr('بيانات الصيدلية والبيع والأجهزة والحسابات والنسخ الاحتياطي','Pharmacy profile, sales, devices, accounts & backup'))
 +'<div class="nova-settings-grid"><div class="nova-setting-card"><h3>لغة الواجهة</h3><p>اختر لغة العرض</p><div class="nova-lang-switch" role="group" aria-label="Language"><button type="button" data-lang="ar" class="nova-lang-btn">عربي</button><button type="button" data-lang="en" class="nova-lang-btn">English</button></div></div>'+(()=>{const pf=window.novaPharmacyProfile?window.novaPharmacyProfile.get():{name:'صيدليتك',owner:'',branch:'الفرع الرئيسي',phone:'',address:'',receiptFooter:''};const dis=(window.novaCatalogApi&&typeof window.novaCatalogApi.canEdit==='function'&&!window.novaCatalogApi.canEdit())?' disabled':'';return '<div class="nova-setting-card nova-card-wide" id="novaPharmacyProfileCard"><h3>'+tr('بيانات الصيدلية','Pharmacy profile')+'</h3><p>'+tr('تظهر في الشريط العلوي وإيصالات البيع وتقارير اليوم واستيكرات الأدوية.','Shown on the top bar, sale receipts, day reports, and medicine labels.')+'</p><div class="nova-prof-grid"><label for="novaProfName">'+tr('اسم الصيدلية','Pharmacy name')+'<input id="novaProfName" class="form-control" maxlength="80" placeholder="'+tr('مثال: صيدلية الشفاء','e.g. Al-Shifa Pharmacy')+'" value="'+esc(pf.name)+'"'+dis+'></label><label for="novaProfOwner">'+tr('اسم الصيدلي / المالك','Pharmacist / Owner')+'<input id="novaProfOwner" class="form-control" maxlength="80" placeholder="'+tr('اختياري','Optional')+'" value="'+esc(pf.owner)+'"'+dis+'></label><label for="novaProfBranch">'+tr('اسم الفرع','Branch name')+'<input id="novaProfBranch" class="form-control" maxlength="80" value="'+esc(pf.branch)+'"'+dis+'></label><label for="novaProfPhone">'+tr('رقم الهاتف','Phone number')+'<input id="novaProfPhone" class="form-control" dir="ltr" maxlength="30" placeholder="01000000000" value="'+esc(pf.phone)+'"'+dis+'></label><label for="novaProfTaxId">'+tr('الرقم الضريبي (اختياري)','Tax ID (optional)')+'<input id="novaProfTaxId" class="form-control" dir="ltr" maxlength="40" placeholder="123-456-789" value="'+esc(pf.taxId||'')+'"'+dis+'></label><label for="novaProfAddress" class="nova-prof-wide">'+tr('العنوان (اختياري)','Address (optional)')+'<input id="novaProfAddress" class="form-control" maxlength="160" value="'+esc(pf.address)+'"'+dis+'></label><label for="novaProfFooter" class="nova-prof-wide">'+tr('رسالة أسفل الإيصال (اختياري)','Receipt footer note (optional)')+'<input id="novaProfFooter" class="form-control" maxlength="160" placeholder="'+tr('مثال: نتمنى لكم الشفاء العاجل','e.g. Wishing you a speedy recovery')+'" value="'+esc(pf.receiptFooter)+'"'+dis+'></label></div><div class="nova-prof-acts"><button type="button" id="novaProfSave" class="btn btn-primary"'+dis+'>'+tr('حفظ بيانات الصيدلية','Save pharmacy profile')+'</button><button type="button" id="novaProfReset" class="btn btn-secondary"'+dis+'>'+tr('استعادة الافتراضي','Restore defaults')+'</button></div><div id="novaProfMsg" role="status" aria-live="polite" style="font-size:13px;margin-top:8px;min-height:18px"></div></div>'})()+'<div class="nova-setting-card" id="novaPushCard"><h3>'+tr('إشعارات واتساب','WhatsApp notifications')+'</h3><p id="novaPushState" role="status" aria-live="polite">…</p><div class="nova-lang-switch" role="group" aria-label="'+tr('إشعارات واتساب','WhatsApp notifications')+'"><button type="button" class="nova-lang-btn" data-nova-push="renew">'+tr('تفعيل / إعادة تفعيل','Enable / renew')+'</button><button type="button" class="nova-lang-btn" data-nova-push="test">'+tr('إشعار تجريبي','Test notification')+'</button></div></div><div class="nova-setting-card" id="novaAboutCard"><h3>'+tr('عن النظام','About')+'</h3><dl class="nova-about">'+(()=>{const c=window.novaCatalog||{},real=c.source==='STOCK LIVE',n=(window.NOVA_DEMO&&window.NOVA_DEMO.products||[]).length,cust=!!(window.novaPharmacyProfile&&window.novaPharmacyProfile.isCustomized()),hasLocal=n>12||(()=>{try{const x=JSON.parse(localStorage.getItem('nova-rx-custom-items-v1')||'[]');return Array.isArray(x)&&x.length>0}catch(e){return false}})(),row=(k,v)=>'<div><dt>'+k+'</dt><dd><bdi>'+v+'</bdi></dd></div>';return row(tr('النسخة','Version'),(cust||real)?'NOVA Rx · v1.0':'NOVA Rx · '+tr('معاينة','Preview'))+row(tr('الاتصال','Connection'),(typeof navigator!=='undefined'&&navigator.onLine===false)?'<span class="nova-about-off">'+tr('غير متصل — الشغل محفوظ على الجهاز','Offline — work is kept on this device')+'</span>':'<span class="nova-about-on">'+tr('متصل','Online')+'</span>')+row(tr('الأصناف','Items'),real?tr('قائمة أسعار الصيدلية','Pharmacy price list')+' · '+n.toLocaleString('en-US')+tr(' صنف',' items'):(hasLocal?tr('كتالوج الصيدلية المحلي','Local pharmacy catalog')+' · '+n.toLocaleString('en-US')+tr(' صنف',' items'):tr('بيانات تجريبية','Demo data')))+row(tr('آخر تحديث للأصناف','Items updated'),real&&c.exportedAt&&window.NovaFmt?window.NovaFmt.formatDateTime(c.exportedAt):'—')+row(tr('البيانات','Data'),tr('الفواتير والعملاء محفوظين على الجهاز ده','Invoices and customers are saved on this device'))})()+'</dl></div><div class="nova-setting-card"><h3>الربط بالخدمات</h3><p>ربط الصيدلية بواتساب والخدمات التانية من مكان واحد. البيانات السرية مش بتتحفظ في المتصفح.</p><button type="button" class="nova-page-btn" onclick="window.novaOpenSecrets()">إدارة الربط</button></div><div class="nova-setting-card"><h3>'+tr('نسبة ضريبة القيمة المضافة (%)','VAT rate (%)')+'</h3><p>'+tr('تُستخدم في إجمالي البيع والإيصال وتقرير اليوم (ضريبة متضمنة في السعر). راجع المحاسب قبل التغيير.','Used in sale totals, receipt and day report (VAT included in price). Consult your accountant before changing.')+'</p><div class="nova-vat-row"><input id="novaVatRate" class="nova-field" type="number" min="0" max="100" step="0.01" inputmode="decimal" dir="ltr" value="'+window.novaVat.get()+'" aria-label="'+tr('نسبة ضريبة القيمة المضافة','VAT rate')+'"><span class="nova-unit" aria-hidden="true">%</span></div></div><div class="nova-setting-card" id="novaAuthCard"></div><div class="nova-setting-card nova-card-wide" id="novaBackendCard"></div><div class="nova-setting-card nova-card-wide" id="novaSetupCard"></div><div class="nova-setting-card nova-card-wide" id="novaDevicesCard"></div><div class="nova-setting-card nova-card-wide" id="novaOnboardingCard" hidden></div><div class="nova-setting-card nova-card-wide"><h3>'+tr('التشغيلات والصلاحية','Lots & Expiry')+'</h3><p>'+tr('حظر بيع الصنف المنتهي تلقائيًا وتنبيه قرب انتهاء الصلاحية حسب المدة المحددة.','Block selling expired stock by default and warn before expiry within the configured window.')+'</p><label for="novaNearExpiryDays" style="display:block;font-size:13px;color:#e7ebf0;margin-bottom:6px">'+tr('تنبيه قرب الانتهاء (بالأيام)','Near-expiry warning (days)')+'</label><input type="number" id="novaNearExpiryDays" min="0" max="3650" step="1" value="'+(window.novaStock?window.novaStock.nearExpiryDays():90)+'" style="min-height:38px;width:110px;padding:6px 10px;background:#0e1419;color:#e7ebf0;border:1px solid #303841;border-radius:var(--r-1);font-size:14px"></div></div>';
 }
 window.__novaRowFillTok=(window.__novaRowFillTok||0)+1;
 const rest=(page==='products'||page==='invoices'||page==='customers')?window.__novaRowRest:null;window.__novaRowRest=null;
 view.innerHTML=content;window.__nxPost&&window.__nxPost(page,view);
 const bx=document.getElementById('novaSalesExport');if(bx)bx.onclick=()=>{if(window.novaAuthUI&&!window.novaAuthUI.allow('data.export'))return;const run=async()=>{try{if(window.novaArchive?.ready)await window.novaArchive.ensure?.(0)}catch(e){}const blob=new Blob([window.novaSales?window.novaSales.exportBackup():'{}'],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='nova-rx-sales-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};if(window.novaAuthUI)window.novaAuthUI.guard(run);else run()};
 if(page==='reports'&&document.body&&document.body.dataset&&document.body.dataset.novaView==='shift'){const scEl=_gi('novaShiftClose');if(scEl)view.dataset.shiftState=scEl.dataset.shiftState||'closed'}else{if(view&&view.dataset)delete view.dataset.shiftState;if(page==='reports'&&!(document.body&&document.body.dataset&&document.body.dataset.novaView)&&view&&view.dataset)view.dataset.rsec=window.__novaRepSec==='export'?'sales':(window.__novaRepSec||'sum')}
 const late=page==='products'?window.__novaDupLate:null;window.__novaDupLate=null;
 if(late){const tk=window.__novaRowFillTok;setTimeout(()=>{(window.requestIdleCallback||(f=>f()))(()=>{if(tk===window.__novaRowFillTok)late()},{timeout:1500})},600)}
 _rest(rest);
 if(window.novaAuthUI)window.novaAuthUI.mount();
 document.querySelectorAll('[data-rep-period]').forEach(b=>b.onclick=()=>{window.__novaRepPeriod=b.dataset.repPeriod;render(page,filter)});
 ['From','To'].forEach(k=>{const el=_gi('novaRep'+k);if(el)el.addEventListener('change',()=>{window['__novaRep'+k]=el.value;render(page,filter)})});
 const sf=_gi('novaShiftFloat'),sc=_gi('novaShiftCount'),sd=_gi('novaShiftDiff');
 if(sc&&sd){const ce=_gi('novaShiftCountErr'),sn=_gi('novaShiftNote'),ne2=_gi('novaShiftNoteErr'),nr=_gi('novaShiftNoteReq'),TH=10;const noteOk=()=>{const d=window.__novaRepData;const need=d.counted!=null&&Math.abs(d.counted-d.expected)>TH;nr.hidden=!need;if(need&&!sn.value.trim()){sn.setAttribute('aria-invalid','true');ne2.hidden=false;ne2.textContent=tr('الفرق أكبر من 10 ج.م — اكتب سبب الفرق في الملاحظة عشان تكمّل تقفيل الوردية','Large difference — add a note before closing the shift');return false}sn.removeAttribute('aria-invalid');ne2.hidden=true;ne2.textContent='';return true};window.__novaShiftNoteOk=noteOk;const upd=()=>{const d=window.__novaRepData;if(!d)return;const raw=sc.value;sc.removeAttribute('aria-invalid');ce.hidden=true;ce.textContent='';sd.dataset.state='';if(raw===''&&!sc.validity.badInput){d.counted=null;sd.dataset.diff='';sd.style.color='';sd.textContent=tr('الفرق: أدخل المبلغ المعدود','Difference: enter counted cash');noteOk();return}const n=Number(raw);if(!/^\d+(\.\d{1,2})?$/.test(raw)||!isFinite(n)||n>1e7){d.counted=null;sd.dataset.diff='';sd.style.color='';sd.textContent=tr('الفرق: أدخل المبلغ المعدود','Difference: enter counted cash');sc.setAttribute('aria-invalid','true');ce.hidden=false;ce.textContent=raw.trim().charAt(0)==='-'?tr('المبلغ المعدود لا يمكن أن يكون سالبًا','Counted cash cannot be negative'):tr('أدخل مبلغًا صحيحًا (أرقام فقط، حتى خانتين عشريتين)','Enter a valid amount (digits only, up to 2 decimals)');noteOk();return}const diff=Math.round((n-d.expected)*100)/100;d.counted=n;sd.dataset.diff=diff.toFixed(2);const st=diff>0?'over':diff<0?'short':'match';sd.dataset.state=st;sd.style.color=st==='over'?'#ffb020':st==='short'?'#ff6b6b':'#3ddc84';const w=st==='over'?tr('زيادة','Overage'):st==='short'?tr('عجز','Shortage'):tr('مطابق','Match');sd.textContent=w+' — '+tr('الفرق','Difference')+': '+(diff>0?'+':diff<0?'−':'')+Math.abs(diff).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});noteOk()};window.__novaShiftUpd=upd;if(sn)sn.addEventListener('input',noteOk)}
 const shiftDiffUpd=()=>{if(window.__novaShiftUpd)window.__novaShiftUpd()};
 if(sf)sf.addEventListener('change',()=>{const v=Math.max(0,Number(sf.value)||0);try{const o=JSON.parse(localStorage.getItem('nova-rx-shift-v1')||'{}')||{};o.float=v;localStorage.setItem('nova-rx-shift-v1',JSON.stringify(o))}catch(e){}const d=window.__novaRepData;if(!d)return;d.float=v;d.expected=Math.round((v+d.drawer+d.cashDebt-(d.cashOut||0)-(d.vaultOut||0))*100)/100;const csVal=Number(d.shiftCashSales!=null?d.shiftCashSales:d.split.cash)||0;const ex=_gi('novaShiftExpected');if(ex){ex.dataset.amount=d.expected.toFixed(2);const st=ex.querySelector('strong');if(st)st.textContent=money(d.expected)}const fm=_gi('novaShiftFormula');if(fm){fm.dataset.formula=[v,csVal,-d.cashReturns,d.cashDebt].concat(d.cashOut?[-d.cashOut]:[]).concat(d.vaultOut?[-d.vaultOut]:[]).map(n=>n.toFixed(2)).join('|');fm.textContent=tr('الصيغة: افتتاح + مبيعات نقدية − مرتجعات نقدية + تحصيل','Formula: opening + cash sales − cash returns + collections')+' = '+money(v)+' + '+money(csVal)+' − '+money(d.cashReturns)+' + '+money(d.cashDebt)+(d.cashOut?' − '+money(d.cashOut)+' '+tr('(مصروفات وسداد)','(paid out)'):'')+(d.vaultOut?' − '+money(d.vaultOut)+' '+tr('(توريد خزنة)','(to vault)'):'')}shiftDiffUpd()});
 if(sc&&sd){
  const applyCount=shiftDiffUpd;
  const shiftSt=()=>{try{return JSON.parse(localStorage.getItem('nova-rx-shift-v1')||'{}')||{}}catch(e){return {}}};
  const shiftClosings=()=>{try{const a=JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1')||'[]');return Array.isArray(a)?a:[]}catch(e){return []}};
  const showLast=()=>{const el=_gi('novaShiftLast');if(!el)return;const l=shiftClosings().slice(-1)[0];el.textContent=l?tr('آخر تقفيل','Last closing')+': '+window.NovaFmt.formatDateTime(new Date(l.at))+' — '+l.periodLabel+' — '+tr('المعدود','Counted')+' '+Number(l.counted).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' — '+tr('الفرق','Difference')+' '+Number(l.diff).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):tr('مفيش تقفيل قبل كده — أول تقفيل هيظهر هنا','No previous closing');el.dataset.last=l?l.id:''};
  const st0=shiftSt(),d0=window.__novaRepData;if(!(d0&&d0.shiftClosedNow)&&st0.counted!=null&&st0.counted!==''){sc.value=String(st0.counted);applyCount()}
  sc.addEventListener('input',()=>{applyCount();try{const o=shiftSt();const dd=window.__novaRepData;if(sc.value===''||!dd||dd.counted==null)delete o.counted;else o.counted=dd.counted;localStorage.setItem('nova-rx-shift-v1',JSON.stringify(o))}catch(e){}});
  const isShiftAlreadyClosed=()=>{const stNow=shiftSt(),lastRec=shiftClosings().slice(-1)[0],openedAt=Number(stNow.openedAt)||0,closedAt=Math.max(Number(stNow.closedAt)||0,lastRec?(Number(lastRec.at)||0):0);return !openedAt||(!!(stNow.closedId||lastRec)&&closedAt>=openedAt)};
  const bd=_gi('novaShiftDo');
  const shSum=(rec,prev)=>{let box=_gi('novaShiftSummary');if(!box){box=document.createElement('div');box.id='novaShiftSummary';box.setAttribute('role','status');box.style.cssText='margin-top:10px;padding:10px;border:1px solid #3ddc84;border-radius:8px';_gi('novaShiftClose').insertBefore(box,_gi('novaShiftLast'))}
   box.dataset.closingId=rec.id;box.innerHTML='<strong style="color:#3ddc84">'+tr('تم تقفيل الوردية','Shift closed')+'</strong>'+[[tr('الفترة','Period'),esc(rec.periodLabel)],[tr('رصيد الافتتاح','Opening float'),money(rec.float)],[tr('المتوقع في الدرج','Expected in drawer'),money(rec.expected)],[tr('النقدي المعدود','Counted cash'),money(rec.counted)],[tr('الفرق','Difference'),rec.diff.toFixed(2)],[tr('الوقت','Time'),esc(window.NovaFmt.formatDateTime(new Date(rec.at)))]].concat(rec.cashier?[[tr('الكاشير','Cashier'),esc(rec.cashier)]]:[]).concat(prev?[[tr('التقفيل السابق','Previous closing'),esc(window.NovaFmt.formatDateTime(new Date(prev.at)))+' — '+Number(prev.diff).toFixed(2)]]:[]).map(r=>'<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0"><span>'+r[0]+'</span><span>'+r[1]+'</span></div>').join('')+'<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px"><button type="button" id="novaShiftOpenNew" class="btn btn-primary nova-return-btn" style="min-height:44px">'+tr('افتح وردية جديدة','Open new shift')+'</button><button type="button" id="novaShiftPrintAfter" class="btn btn-secondary nova-return-btn" style="min-height:44px">'+tr('طباعة تقرير الوردية','Print shift report')+'</button></div>';
   document.getElementById('novaShiftOpenNew').onclick=()=>window.novaShiftOpen.openDialog();
   document.getElementById('novaShiftPrintAfter').onclick=()=>{Object.assign(window.__novaRepData,{float:rec.float,expected:rec.expected,counted:rec.counted});openDayReportPreview()};};
  const doClose=()=>{const d=window.__novaRepData,msg=_gi('novaShiftMsg');if(msg)msg.textContent='';
   if(window.novaPerms&&!window.novaPerms.require('shift.close')){if(msg)msg.textContent=tr('ليس لديك صلاحية لتقفيل الوردية','Your role is not allowed to close shifts');return}
   if(isShiftAlreadyClosed()){if(msg)msg.textContent=tr('هذه الوردية مقفلة بالفعل','This shift is already closed');if(bd)bd.disabled=true;return}
   applyCount();if(d.counted==null){if(sc.value===''&&msg)msg.textContent=tr('اكتب المبلغ المعدود في الدرج قبل التقفيل','Enter the counted cash before closing');sc.focus();return}
   {const sn0=_gi('novaShiftNote');if(window.__novaShiftNoteOk&&!window.__novaShiftNoteOk()){if(sn0)sn0.focus();return}}
   let cashier='';try{const u=window.novaAuth&&(window.novaAuth.current?window.novaAuth.current():(window.novaAuth.user&&window.novaAuth.user()));cashier=JSON.parse(localStorage.getItem('nova-rx-shift-v1')||'{}').cashier||u&&(u.name||u.email||u.username)||''}catch(e){}
   const rec={id:(window.NovaShiftSync?window.NovaShiftSync.newClosingId(Date.now()):'SC'+Date.now()),at:Date.now(),period:d.per,periodLabel:(typeof plOf==='function'?plOf(d.per):({yesterday:tr('أمس','Yesterday'),sinceclose:tr('من آخر إقفال','Since last close'),custom:tr('نطاق مخصص','Custom range'),day:tr('اليوم','Today'),week:tr('آخر 7 أيام','Last 7 days')}[d.per]||tr('الشهر','This month'))),float:d.float,expected:d.expected,counted:d.counted,diff:Math.round((d.counted-d.expected)*100)/100,cashier:String(cashier),note:String((_gi('novaShiftNote')||{}).value||'').trim()};
   const prev=shiftClosings().slice(-1)[0];
   try{const a=shiftClosings();a.push(rec);localStorage.setItem('nova-rx-shift-closings-v1',JSON.stringify(a.slice(-200)))}catch(e){if(msg)msg.textContent=tr('تعذّر حفظ الإقفال على هذا الجهاز','Could not save the closing on this device');return}
   try{const o=shiftSt();o.closedId=rec.id;o.closedAt=rec.at;localStorage.setItem('nova-rx-shift-v1',JSON.stringify(o))}catch(e){}
   const panel=_gi('novaShiftClose');if(panel)panel.dataset.shiftState='closed';if(view&&view.dataset&&document.body&&document.body.dataset&&document.body.dataset.novaView==='shift')view.dataset.shiftState='closed';window.__novaShiftSum=rec.id;shSum(rec,prev);
   setTimeout(()=>{const r=view.querySelector(':scope>.nx-rail'),ac=document.querySelector('.nova-shift-acts');if(r&&ac){ac.prepend(bd);r.remove()}},700);if(sf)sf.value='';sc.value='';const snClear=_gi('novaShiftNote');if(snClear)snClear.value='';applyCount();showLast();if(bd)bd.disabled=true;
   // UX2 1212 (owner: the preview hung after a real close): closing opens the report preview with «طباعة» ready; printing waits for the cashier's own press (a print dialog the script opens by itself can freeze the page)
   };
  if(bd){const dis=isShiftAlreadyClosed();bd.disabled=dis;bd.setAttribute('aria-disabled',String(dis));bd.addEventListener('click',doClose)}
  sc.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();doClose()}});
  showLast();{const a=shiftClosings(),l=a[a.length-1];if(l&&l.id===window.__novaShiftSum&&isShiftAlreadyClosed())shSum(l,a[a.length-2])}
 }
 const openDayReportPreview=()=>(window.novaLazy?window.novaLazy.load():Promise.resolve()).then(()=>window.novaDayReport&&window.novaDayReport({tr,esc,money,dlgA11y}));
 const sp=_gi('novaShiftPrint');if(sp)sp.addEventListener('click',()=>{if(window.__novaShiftNoteOk&&!window.__novaShiftNoteOk()){const n=_gi('novaShiftNote');if(n)n.focus();return}openDayReportPreview()});
 const pd=document.getElementById('novaPrintDay');if(pd)pd.onclick=openDayReportPreview;
 if(window.novaBackendFlag)window.novaBackendFlag.mount(_gi('novaBackendCard'));
 const dvc=_gi('novaDevicesCard');if(dvc&&window.novaDevicePrint){dvc.innerHTML=window.novaDevicePrint.devicesHtml(localStorage.getItem('nova-rx-language')==='en'?'en':'ar');const sel=_gi('novaInvoicePrinter');if(sel)sel.onchange=()=>window.novaDevicePrint.setPrinter(sel.value)}
 var _onbEl=_gi('novaOnboardingCard');
if(window.novaOnboarding)window.novaOnboarding.mount(_onbEl);
else if(_onbEl)_onbEl.hidden=true;
if(window.novaSetup)window.novaSetup.mount(_gi('novaSetupCard'));
 const vr=_gi('novaVatRate');if(vr)vr.onchange=()=>{if(!window.novaVat.set(vr.value))vr.value=window.novaVat.get();else if(window.novaRecalc)window.novaRecalc()};
 const ne=_gi('novaNearExpiryDays');if(ne)ne.oninput=ne.onchange=()=>{if(window.novaStock)window.novaStock.setNearExpiryDays(Number(ne.value))};
 const pSave=_gi('novaProfSave'),pReset=_gi('novaProfReset'),pMsg=_gi('novaProfMsg');
 if(pSave&&window.novaPharmacyProfile){
  const syncProfLock=()=>{const c=_gi('novaPharmacyProfileCard');if(!c||!window.novaCatalogApi)return;const locked=!window.novaCatalogApi.canEdit();c.querySelectorAll('input,button').forEach(el=>{el.disabled=locked})};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',syncProfLock,{once:true});else setTimeout(syncProfLock,0);
  if(!window.__novaProfStaffHook){window.__novaProfStaffHook=1;window.addEventListener('nova-staff-change',syncProfLock)}
  const gv=id=>(_gi(id)||{}).value||'';
  pSave.onclick=()=>{
   if(window.novaCatalogApi&&!window.novaCatalogApi.canEdit()){if(pMsg){pMsg.style.color='#ff8a8f';pMsg.textContent=tr('التغيير للمدير أو المالك بس.','Only a manager or owner can change this.')}return}
   const r=window.novaPharmacyProfile.save({name:gv('novaProfName'),owner:gv('novaProfOwner'),branch:gv('novaProfBranch'),phone:gv('novaProfPhone'),taxId:gv('novaProfTaxId'),address:gv('novaProfAddress'),receiptFooter:gv('novaProfFooter')});
   if(!r||!r.ok){if(pMsg){pMsg.style.color='#ff8a8f';pMsg.textContent=(r&&r.message)||tr('تعذر الحفظ','Save failed')}return}
   if(pMsg){pMsg.style.color='#7fd3ac';pMsg.textContent=tr('تم حفظ بيانات الصيدلية وتحديث الهوية.','Pharmacy profile saved and branding updated.')}
  };
  if(pReset)pReset.onclick=()=>{
   if(window.novaCatalogApi&&!window.novaCatalogApi.canEdit()){if(pMsg){pMsg.style.color='#ff8a8f';pMsg.textContent=tr('التغيير للمدير أو المالك بس.','Only a manager or owner can change this.')}return}
   const r=window.novaPharmacyProfile.reset();const pf=r.profile;
   const sv=(id,v)=>{const el=_gi(id);if(el)el.value=v||''};
   sv('novaProfName',pf.name);sv('novaProfOwner',pf.owner);sv('novaProfBranch',pf.branch);sv('novaProfPhone',pf.phone);sv('novaProfTaxId',pf.taxId);sv('novaProfAddress',pf.address);sv('novaProfFooter',pf.receiptFooter);
   if(pMsg){pMsg.style.color='#7fd3ac';pMsg.textContent=tr('تمت استعادة البيانات الافتراضية.','Default pharmacy profile restored.')}
  };
  const qBtn=document.getElementById('novaOpenQuickSetupBtn');if(qBtn)qBtn.onclick=()=>{if(typeof window.novaOpenQuickSetup==='function')window.novaOpenQuickSetup()};
 }

 {const ir=document.querySelector('[data-inv-range]');if(ir&&window.novaPerRangeBtn){const on=(window.__novaInvPer||'all')==='range',dm=x=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(x||'');return m?(+m[3])+'/'+(+m[2]):''};const f=window.__novaInvFrom||'',t=window.__novaInvTo||'';ir.replaceWith(window.novaPerRangeBtn(on,f===t?tr('يوم ','Day ')+dm(f):tr('من ','From ')+dm(f)+tr(' إلى ',' to ')+dm(t),[f,t],(a,b)=>{window.__novaInvPer='range';window.__novaInvFrom=a;window.__novaInvTo=b;const tb=document.querySelector('.nova-tab[data-page=invoices]');if(tb)tb.click();else if(window.novaSwitchPage)window.novaSwitchPage('invoices')}))}} /* PER-ONE */
function novaReturnNotice(sale,ret,canUndo,rerender){
 const am=money(ret.amount),m=sale.payment;
 const hasCredAcct=!!(sale.customerId&&window.NovaCredit);
 const tLabel=t=>{const x=t&&t.method,amt=money(Number(t&&t.amount)||0);return x==='cash'?tr('نقديًا '+amt,'cash '+amt):x==='credit'?(hasCredAcct?tr('خصم من الآجل '+amt,'credit '+amt):tr('آجل بدون عميل: ما اتخصمش من حساب','Credit without a customer: no account changed')):x==='card'?tr('على البطاقة '+amt,'card '+amt):tr(x+' '+amt,x+' '+amt)};
 const ts=Array.isArray(ret.tenders)?ret.tenders:[];
 const how=(m==='credit'&&!hasCredAcct)?tr('آجل بدون عميل: ما اتخصمش من حساب','Credit without a customer: no account changed'):ts.length>1?ts.map(tLabel).join(' + '):(ts[0]?tLabel(ts[0]):(m==='cash'?tr('ردّ المبلغ نقدًا','Hand back cash'):m==='credit'?tr('خصم من الآجل','Deducted from credit'):tr('ردّ المبلغ على البطاقة','Refund to card')));
 let host=_gi('novaRetToast');if(host)host.remove();
 const hasOv=!!document.querySelector('.nova-return-overlay,.modal-backdrop.active');
 host=document.createElement('div');host.id='novaRetToast';host.className='nova-ret-toast';host.setAttribute('role','status');host.setAttribute('aria-live','polite');host.dir='rtl';
 host.style.cssText='position:fixed;'+(hasOv?'top:12px;bottom:auto;':'bottom:20px;')+'inset-inline:0;margin:0 auto;width:fit-content;max-width:92vw;z-index:100000;background:#14181d;color:#e7ebf0;border:1px solid #c9a54a;border-radius:var(--r-2);padding:12px 16px;display:flex;gap:12px;align-items:center;font-weight:700';
 const tx=document.createElement('span');tx.textContent=tr('تم تسجيل مرتجع بقيمة '+am+' — '+how,'Return recorded: '+am+' — '+how);host.appendChild(tx);
 let tm;const kill=()=>{clearTimeout(tm);host.remove()};
 if(canUndo){const u=document.createElement('button');u.type='button';u.className='btn btn-secondary nova-return-btn';u.setAttribute('data-ret-undo','');u.textContent=tr('تراجع','Undo');
  u.onclick=()=>{const ok=window.novaSales.removeReturn(ret.id);tx.textContent=ok?tr('تم التراجع عن المرتجع','Return undone'):tr('تعذر التراجع','Could not undo');u.remove();tm=setTimeout(kill,3000);if(ok)rerender()};host.appendChild(u)}
 document.body.appendChild(host);tm=setTimeout(kill,20000);
 const row=document.querySelector('[data-return="'+String(sale.id).replace(/["\\]/g,'')+'"]');const tr_=row&&row.closest('tr');
 if(tr_){tr_.setAttribute('data-ret-flash','');tr_.style.outline='2px solid #c9a54a';tr_.style.outlineOffset='-2px';
  const calm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!calm)tr_.animate([{backgroundColor:'rgba(201,165,74,.35)'},{backgroundColor:'transparent'}],{duration:1600});
  setTimeout(()=>{tr_.removeAttribute('data-ret-flash');tr_.style.outline=''},2500)}
}
 const invTb=view.querySelector('.nova-inv-panel tbody');
 if(invTb)invTb.addEventListener('click',e=>{
  const rep=e.target.closest&&e.target.closest('[data-reprint]');if(rep){if(window.novaReceipt)window.novaReceipt.reopenSale(rep.dataset.reprint,{copy:true});return}
  const ret=e.target.closest&&e.target.closest('[data-return]');if(ret){openInvoiceReturn(ret.dataset.return,ret);return}
  const det=e.target.closest&&e.target.closest('[data-invoice-details]');if(det){openInvoiceDetails(det.dataset.invoiceDetails,det);return}
  if(!e.target.closest('button,summary,details,a,input,select')&&!window.getSelection()?.toString()){const row=e.target.closest&&e.target.closest('tr.nova-invoice-row');const b=row&&row.querySelector('[data-invoice-details]');if(b)openInvoiceDetails(b.dataset.invoiceDetails,b)}
 });
 const invMoreBtn=document.getElementById('novaInvMore');if(invMoreBtn)invMoreBtn.onclick=()=>{window.__novaInvLimit=(window.__novaInvLimit||50)+50;const f=document.getElementById('novaFilter');render(page,f?f.value:'')};
 window.novaOpenInvoiceDetails=(id,opener)=>openInvoiceDetails(id,opener||null);
 function openInvoiceDetails(id,opener){
  const sale=(()=>{const x=window.novaSales&&(window.novaSales.findSale?window.novaSales.findSale(id):window.novaSales.list().find(y=>y.id===id));return x&&x.source!=='DEMO'?x:null})();
  if(!sale||_gi('novaInvoiceDetails'))return;
  const returned=window.novaSales.returnedQty(id);
  const canReturn=sale.lines.some((line,i)=>line.qty>(returned[i]||0))&&!window.novaSales.isCancelled(id);
  const ov=document.createElement('div');ov.id='novaInvoiceDetails';ov.className='nova-invoice-detail-overlay';ov.dir=tr('rtl','ltr');
  const amounts=(line,i)=>tr('المُباع ','Sold ')+line.qty+' · '+tr('المرتجع ','Returned ')+(returned[i]||0)+' · '+tr('المتاح للإرجاع ','Can return ')+Math.max(0,line.qty-(returned[i]||0));
  ov.innerHTML='<section class="nova-invoice-detail" role="dialog" aria-modal="true" aria-labelledby="novaInvoiceTitle"><header><h2 id="novaInvoiceTitle">'+tr('فاتورة ','Invoice ')+'<bdi>'+esc(sale.number)+'</bdi></h2><button type="button" class="nova-dlg-x" data-dlg-close aria-label="'+tr('إغلاق','Close')+'">×</button></header>'
   +'<div class="nova-invoice-detail-body"><div class="nova-invoice-summary"><strong dir="auto">'+esc(sale.customer||tr('عميل نقدي','Walk-in Customer'))+'</strong><bdi>'+money(sale.total)+'</bdi></div><p class="nova-muted"><bdi>'+esc(window.NovaFmt.formatDateTime(sale.at))+'</bdi> · '+payLbl(sale.payment)+'</p>'
   +(sale.creditApproval&&sale.creditApproval.reason?'<p class="nova-muted" data-inv-cr>'+tr('تجاوز حد الائتمان بموافقة ','Credit limit override approved by ')+'<span dir="auto">'+esc(sale.creditApproval.approvedBy||'')+'</span> · '+tr('السبب: ','Reason: ')+'<span dir="auto">'+esc(sale.creditApproval.reason)+'</span></p>':'')
+(sale.discountReason?'<p class="nova-muted" data-inv-disc>'+tr('خصم ','Discount ')+'<bdi>'+money(saleDisc(sale))+'</bdi> · '+tr('السبب: ','Reason: ')+'<span dir="auto">'+esc(sale.discountReason)+'</span> · '+tr('الكاشير: ','Cashier: ')+'<span dir="auto">'+esc(sale.discountBy||sale.cashier||'')+'</span></p>':'')
   +'<ul>'+sale.lines.map((line,i)=>'<li><strong dir="auto">'+novaNameHtml(line.name,esc)+'</strong><small>'+amounts(line,i)+'</small></li>').join('')+'</ul>'+retHistory(id,sale.lines)+'</div>'
   +'<footer><button type="button" class="btn btn-primary nova-return-btn" data-detail-return'+(canReturn?'':' disabled')+'>'+tr('عمل مرتجع','Start return')+'</button><button type="button" class="btn btn-secondary nova-return-btn" data-detail-print>'+tr('إعادة الطباعة','Reprint')+'</button>'
   +(canReturn?'<details><summary>'+tr('المزيد','More')+'</summary><button type="button" class="btn btn-secondary nova-return-btn" data-detail-cancel>'+tr('إلغاء الفاتورة','Cancel invoice')+'</button></details>':'')+'</footer></section>';
  document.body.appendChild(ov);
  const release=dlgA11y(ov);
  const close=()=>{window.removeEventListener('keydown',key,true);release();opener?.focus()};
  ov._novaClose=close;
  const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}};
  window.addEventListener('keydown',key,true);
  const closeButton=ov.querySelector('[data-dlg-close]');
  closeButton.onclick=close;
  ov.onclick=e=>{if(e.target===ov)close()};
  ov.querySelector('[data-detail-print]').onclick=()=>{close();window.novaReceipt?.reopenSale(id,{copy:true})};
  ov.querySelector('[data-detail-return]').onclick=()=>{close();openInvoiceReturn(id,opener,'return')};
  const cancel=ov.querySelector('[data-detail-cancel]');
  if(cancel)cancel.onclick=()=>{close();openInvoiceReturn(id,opener,'cancel')};
  closeButton.focus();
 }
 function openInvoiceReturn(id,b,mode='both'){
  const cancel=mode==='cancel';if(document.querySelector('.nova-return-overlay'))return;
  const sale=(()=>{const x=window.novaSales&&(window.novaSales.findSale?window.novaSales.findSale(id):window.novaSales.list().find(y=>y.id===id));return x&&x.source!=='DEMO'?x:null})();if(!sale)return;
  const done=window.novaSales.returnedQty(sale.id);
  const nothingLeft=sale.lines.every((l,k)=>l.qty-(done[k]||0)<=0);
  const prevRetToast=_gi('novaRetToast');if(prevRetToast){prevRetToast.style.top='12px';prevRetToast.style.bottom='auto';}
  const ov=document.createElement('div');ov.className='nova-return-overlay';ov.style.cssText=_OV6;
  const box=document.createElement('div');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.style.cssText='background:#14181d;color:#e7ebf0;border:1px solid #303841;border-radius:var(--r-2);max-width:560px;width:100%;max-height:90vh;overflow:hidden;padding:0;position:relative;display:flex;flex-direction:column';box.className='nova-ret-box';
  box.innerHTML='<div class="nova-ret-body"><div class="nova-ret-head"><h3 id="novaRetTitle">'+(cancel?tr('إلغاء الفاتورة ','Cancel invoice '):mode==='return'?tr('مرتجع فاتورة ','Return for invoice '):tr('مرتجع / إلغاء — فاتورة ','Return / Void — Invoice '))+esc(sale.number)+'</h3><button type="button" class="nova-dlg-x" aria-label="إغلاق" data-dlg-close>✕</button></div><p class="nova-ret-instructions" style="margin:0 0 10px;color:#9eacb9;font-size:13px">اختر الكمية المرتجعة لكل صنف. '+(sale.payment==='credit'?tr('المبلغ يُخصم من مديونية العميل (آجل).','The amount is deducted from the customer\'s balance (credit).'):'المبلغ يرجع بنفس طريقة الدفع الأصلية ('+(sale.payment==='cash'?tr('نقدي','cash'):sale.payment==='mixed'?tr('مشترك','mixed'):tr('بطاقة','card'))+').')+'</p>'
   +(nothingLeft?'<div id="novaRetNone" role="status" style="margin:0 0 8px;padding:8px 10px;border:1px solid #8f6b1e;border-radius:var(--r-1);background:#1f1a0e;color:#e9c46a;font-weight:700;font-size:13px">'+tr('تم إرجاع كل أصناف هذه الفاتورة — لا توجد كميات متاحة للإرجاع.','All items on this invoice were returned — nothing is available to return.')+'</div>':'')
   +'<div style="margin:0 0 8px"><button type="button" id="novaRetAll" class="btn btn-secondary nova-return-btn" style="font-weight:700"'+(nothingLeft?' disabled aria-disabled="true"':'')+'>إرجاع كل الأصناف</button></div>'
   +sale.lines.map((l,i)=>{const left=l.qty-(done[i]||0);return '<div style="display:flex;justify-content:space-between;gap:var(--sp-2);align-items:center;padding:6px 0;border-bottom:1px solid #2a3139"><span dir="auto">'+novaNameHtml(l.name,esc)+' <small style="display:block;color:#9eacb9">'+tr('المُباع ','Sold ')+l.qty+' · '+tr('المرتجع ','Returned ')+(done[i]||0)+' · '+tr('المتاح للإرجاع ','Can return ')+left+'</small><small data-ret-err="'+i+'" role="alert" style="display:block;color:#ffb4a8;font-size:12px;min-height:0"></small></span><input type="number" inputmode="numeric" aria-label="'+tr('الكمية المرتجعة: ','Return qty: ')+esc(l.name)+'" min="0" max="'+left+'" step="1" value="0" data-ret-idx="'+i+'" '+(left?'':'disabled')+' style="width:80px;padding:6px;background:#0e1419;color:#e7ebf0;border:1px solid #303841;border-radius:var(--r-1)"></div>'}).join('')
   +'<label for="novaRetReason" style="display:block;margin:10px 0 4px;font-size:13px">سبب المرتجع (مطلوب)</label><input type="text" id="novaRetReason" maxlength="200" style="width:100%;padding:8px;background:#0e1419;color:#e7ebf0;border:1px solid #303841;border-radius:var(--r-1)">'
   +'<div id="novaRetChips">'+RET_REASONS.map(r=>'<button type="button" class="nova-chip" data-ret-chip="'+r[0]+'">'+r[1]+'</button>').join('')+'</div>'
   +'<div id="novaRetAmount" style="margin:10px 0;font-weight:700;min-height:22px"></div>'
   +'<style>#novaCancelBox{margin:6px 0;border:1px solid #303841;border-radius:var(--r-1);background:#0e1419}#novaCancelBox>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px;padding:8px 10px;font-weight:700;font-size:13px;color:#ffb4a8}#novaCancelBox>summary::-webkit-details-marker{display:none}#novaCancelBox>summary::before{content:"";width:8px;height:8px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(-45deg);transition:transform .15s;flex:none}#novaCancelBox[open]>summary::before{transform:rotate(45deg)}@media (prefers-reduced-motion:reduce){#novaCancelBox>summary::before{transition:none}}#novaCancelBox .nova-cx-body{display:grid;gap:var(--sp-2);padding:0 10px 10px}#novaCancelBox label{font-size:13px;color:#9eacb9}#novaCancelBox input,#novaCancelBox select{width:100%;padding:8px;background:#0e1419;color:#e7ebf0;border:1px solid #303841;border-radius:var(--r-1);font:inherit}#novaCancelBox #novaCxOk.nova-return-btn{background:#3a1512!important;color:#ffb4a8!important;border:1px solid #8f3a2e!important}#novaCancelBox #novaCxOk.nova-return-btn:hover{background:#4d1c17!important}</style><details id="novaCancelBox"><summary>'+tr('إلغاء الفاتورة بالكامل (يحتاج صلاحية واعتماد)','Cancel the whole invoice (needs permission and approval)')+'</summary><div class="nova-cx-body">'+window.__novaCxBody()+'</div></details></div>'
   +'<div class="nova-ret-foot"><div id="novaRetMsg" role="alert" style="color:#ffb4a8;min-height:36px;font-size:13px"></div><div class="nova-ret-actions"><button type="button" id="novaRetCancel" class="btn btn-secondary nova-return-btn">إغلاق</button><button type="button" id="novaRetOk" class="btn btn-primary nova-return-btn" style="font-weight:700"'+(nothingLeft?' disabled aria-disabled="true"':'')+'>تأكيد المرتجع</button></div></div>';

  ov.appendChild(box);document.body.appendChild(ov);
  const qtys=()=>{const o={};box.querySelectorAll('[data-ret-idx]').forEach(i=>{o[i.dataset.retIdx]=Number(i.value)||0});return o};
  const clearRetMsg=()=>{box.querySelector('#novaRetMsg').textContent=''};
  const qtyCheck=i=>{const raw=i.value,v=Number(raw),max=Number(i.max);let m='';if(raw!==''&&Number.isFinite(v)){if(v<0)m='لا يمكن أن تكون الكمية سالبة';else if(!Number.isInteger(v))m='أدخل عددًا صحيحًا';else if(v>max)m='الحد الأقصى '+max}
   const e=box.querySelector('[data-ret-err="'+i.dataset.retIdx+'"]');if(e)e.textContent=m;if(m)i.setAttribute('aria-invalid','true');else i.removeAttribute('aria-invalid');return m};
  const upd=()=>{box.querySelectorAll('[data-ret-idx]').forEach(qtyCheck);const q=window.novaSales.quoteReturn(sale,qtys());box.querySelector('#novaRetAmount').textContent=q.ok?'مبلغ الإرجاع: '+money(q.amount):''};
  box.addEventListener('input',()=>{clearRetMsg();upd()});
  box.addEventListener('focusout',e=>{const i=e.target;if(!i.matches||!i.matches('[data-ret-idx]'))return;const v=Number(i.value),max=Number(i.max);i.value=String(Number.isFinite(v)?Math.min(max,Math.max(0,Math.floor(v))):0);upd()});
  box.querySelector('#novaRetAll').onclick=()=>{box.querySelectorAll('[data-ret-idx]:not([disabled])').forEach(i=>{i.value=i.max});clearRetMsg();upd()};
  box.querySelectorAll('[data-ret-chip]').forEach(c=>c.onclick=()=>{const r=box.querySelector('#novaRetReason');r.value=c.textContent;clearRetMsg();r.focus()});
  box.querySelector('#novaRetReason').addEventListener('keydown',e=>{if(!cancel&&e.key==='Enter'&&e.target.value.trim()&&!(window.novaScanEnter&&window.novaScanEnter(e))){e.preventDefault();box.querySelector('#novaRetOk').click()}});
  const opener=b,prevOverflow=document.body.style.overflow;document.body.style.overflow='hidden';
  const hh=box.querySelector('h3');hh.id='novaRetTitle';box.setAttribute('aria-labelledby','novaRetTitle');
  const closeRet=()=>{if(!ov.isConnected)return;ov.remove();document.removeEventListener('keydown',retKey,true);document.body.style.overflow=prevOverflow;
   const back=()=>{const t=opener?.isConnected?opener:_gi('novaFilter');if(t)t.focus()};back();setTimeout(back,0)};
  function retKey(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeRet();return}
   if(e.key!=='Tab')return;
   const f=[...box.querySelectorAll('button,input,select,textarea,summary,[tabindex]')].filter(x=>!x.disabled&&x.tabIndex>=0&&x.getClientRects().length);
   if(!f.length)return;const first=f[0],last=f[f.length-1],cur=document.activeElement;
   if(!box.contains(cur)){e.preventDefault();(e.shiftKey?last:first).focus()}
   else if(e.shiftKey&&cur===first){e.preventDefault();last.focus()}
   else if(!e.shiftKey&&cur===last){e.preventDefault();first.focus()}}
  document.addEventListener('keydown',retKey,true);
  box.querySelector('[data-dlg-close]').onclick=closeRet;let t0=Date.now();const early=()=>Date.now()-t0<400;box.addEventListener('input',()=>{t0=0});let busy=0;   /* QA item 4: a double press on «مرتجع» must not act inside the new dialog; one confirm = one return */
  ov.addEventListener('click',e=>{if(early()&&!(e.target&&e.target.closest&&e.target.closest('[data-dlg-close],#novaRetCancel'))){e.stopPropagation();e.preventDefault()}},true);ov.addEventListener('mousedown',e=>{if(e.target===ov&&!early())closeRet()});
  box.querySelector('#novaRetCancel').onclick=closeRet;
  box.querySelector('#novaCxOk').onclick=async()=>{if(mode==='return')return;if(window.novaAuthUI&&!window.novaAuthUI.allow('sale.cancel'))return;const g=id=>{const e=box.querySelector(id);return e?e.value:''};const cxErr=m=>{const e=box.querySelector('#novaCxErr');if(e)e.textContent=m||''};cxErr('');if(busy)return;busy=1;const payload=await window.__novaCxPayload(box,g('#novaRetReason'),cxErr);busy=0;if(!payload)return;const res=window.novaSales.cancelSale(sale,payload);busy=res.ok;
   if(!res.ok){box.querySelector('#novaRetMsg').textContent={reason:'اكتب سبب الإلغاء',permission:'ليس لديك صلاحية إلغاء الفاتورة (مدير أو مالك فقط)',approval:'اكتب اسمك واسم المعتمد','self-approval':'المعتمد لازم يكون شخصًا آخر','already-cancelled':'الفاتورة ملغاة بالفعل',empty:'لا توجد كميات متاحة للإلغاء','too-many':'لا توجد كميات متاحة للإلغاء',storage:'تعذر حفظ الإلغاء على هذا الجهاز'}[res.error]||'تعذر تنفيذ الإلغاء';return}
   closeRet();render(page,filter)};
  box.querySelector('#novaRetOk').onclick=()=>{if(cancel||busy)return;if(window.novaAuthUI&&!window.novaAuthUI.allow('sale.return'))return;const res=window.novaSales.addReturn(sale,qtys(),box.querySelector('#novaRetReason').value);busy=res.ok;
   if(!res.ok){box.querySelector('#novaRetMsg').textContent={reason:'اكتب سبب المرتجع',empty:'اختر كمية واحدة على الأقل','too-many':'الكمية أكبر من المتاح للإرجاع',invalid:'كمية غير صالحة',storage:'تعذر حفظ المرتجع على هذا الجهاز'}[res.error]||'تعذر تنفيذ المرتجع';return}
   const credited=!!(res.ret&&Array.isArray(res.ret.tenders)&&res.ret.tenders.some(t=>t.method==='credit'&&t.amount>0));
   closeRet();render(page,filter);novaReturnNotice(sale,res.ret,!credited,()=>render(page,filter))};
  if(mode==='return')box.querySelector('#novaCancelBox').hidden=true;
  if(cancel){
   box.querySelector('#novaCancelBox').open=true;
   box.querySelector('.nova-ret-instructions').hidden=true;
   box.querySelector('#novaRetAll').parentElement.hidden=true;
   box.querySelectorAll('[data-ret-idx]').forEach(input=>{input.parentElement.hidden=true});
   box.querySelector('#novaRetOk').hidden=true;
   box.querySelector('[for="novaRetReason"]').textContent=tr('سبب الإلغاء (مطلوب)','Cancellation reason (required)');
   box.querySelector('#novaRetReason').focus();
  }else{
   (box.querySelector('#novaRetAll')||box.querySelector('input:not([disabled])'))?.focus();
  }
 }
 const addProdBtn=document.getElementById('novaAddProductBtn');if(addProdBtn)addProdBtn.onclick=()=>{
  if(_gi('novaProductModal'))return;
  if(window.novaCatalogApi&&typeof window.novaCatalogApi.canEdit==='function'&&!window.novaCatalogApi.canEdit()){
   const msg=tr('إضافة الأصناف متاحة للمدير أو المالك فقط.','Adding items is available to managers or owners only.');
   if(typeof window.novaToast==='function')window.novaToast(msg,'error');
   else{const t=_gi('toastContainer');if(t){t.innerHTML='<div class="toast error" role="alert"><span dir="auto">'+esc(msg)+'</span></div>';setTimeout(()=>t.replaceChildren(),3500)}}
   return;
  }
  const ov=document.createElement('div');ov.id='novaProductModal';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','novaProdDlgTitle');ov.dir=tr('rtl','ltr');
  ov.style.cssText=_OV+';padding:16px';
  const fs='width:100%;min-height:44px;padding:8px 10px;'+(_INP)+';box-sizing:border-box;margin-bottom:8px;font:inherit';
  ov.innerHTML='<div class="nova-prod-dlg-card" style="'+_DLG+'width:min(480px,95vw)">'+_DX(tr('إغلاق','Close'))+'<h2 id="novaProdDlgTitle" style="'+(_DH)+'">'+tr('إضافة صنف جديد','Add new product')+'</h2>'
   +'<label for="novaNpName">'+tr('اسم الصنف (مطلوب)','Product name (required)')+'</label><input id="novaNpName" type="text" maxlength="160" placeholder="'+tr('مثال: بنادول إكسترا 24 قرص','e.g. Panadol Extra 24 Tabs')+'" style="'+fs+'">'
   +'<label for="novaNpBarcode">'+tr('الباركود (اختياري — يُنشأ تلقائيًا لو فارغ)','Barcode (optional — auto-generated if blank)')+'</label><input id="novaNpBarcode" type="text" dir="ltr" maxlength="64" placeholder="622..." style="'+fs+'">'
   +'<label for="novaNpPrice">'+tr('سعر البيع ج.م (مطلوب)','Selling price EGP (required)')+'</label><input id="novaNpPrice" type="number" min="0.01" step="0.01" dir="ltr" placeholder="0.00" style="'+fs+'">'
   +'<label for="novaNpPack">'+tr('العبوة (اختياري)','Packaging (optional)')+'</label><input id="novaNpPack" type="text" maxlength="80" placeholder="'+tr('مثال: 2 شريط × 12 قرص','e.g. 2 strips × 12 tabs')+'" style="'+fs+'">'
   +'<label for="novaNpCat">'+tr('التصنيف / الرف (اختياري)','Category / Shelf (optional)')+'</label><input id="novaNpCat" type="text" maxlength="80" placeholder="'+tr('مثال: مسكنات — رف A1','e.g. Analgesics — Shelf A1')+'" style="'+fs+'">'
   +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'
   +'<div><label for="novaNpQty">'+tr('رصيد أول المدة (اختياري)','Opening stock (optional)')+'</label><input id="novaNpQty" type="number" min="0" step="1" dir="ltr" placeholder="0" style="'+fs+'"></div>'
   +'<div><label for="novaNpExp">'+tr('تاريخ الانتهاء (لو فيه رصيد)','Expiry month (if opening stock)')+'</label><input id="novaNpExp" type="month" dir="ltr" style="'+fs+'"></div>'
   +'</div>'
   +'<div id="novaNpErr" role="alert" style="color:#ff8a8f;min-height:20px;font-size:14px"></div>'
   +'<div style="'+(_FL8)+'"><button type="button" id="novaNpOk" class="btn btn-primary nova-return-btn" style="min-height:44px;flex:1">'+tr('حفظ الصنف','Save product')+'</button><button type="button" class="btn btn-secondary nova-return-btn" data-dlg-close style="min-height:44px;flex:1">'+tr('إلغاء','Cancel')+'</button></div></div>';
  document.body.appendChild(ov);
  const q=s=>ov.querySelector(s),err=q('#novaNpErr');
  const close=()=>{ov.remove();document.removeEventListener('keydown',key,true);if(addProdBtn&&addProdBtn.isConnected)addProdBtn.focus()};
  const ok=()=>{
   err.textContent='';
   const api=window.novaCatalogApi;
   if(!api||typeof api.addItem!=='function'){err.textContent=tr('إضافة الأصناف غير متاحة حاليًا','Catalog API unavailable');return}
   const qtyRaw=q('#novaNpQty').value.trim(),expM=q('#novaNpExp').value.trim();
   const hasQty=qtyRaw!=='',qtyVal=hasQty?Number(qtyRaw):null;
   if(hasQty&&(!Number.isFinite(qtyVal)||qtyVal<0)){err.textContent=tr('رصيد أول المدة لازم يكون 0 أو أكبر','Opening stock must be 0 or greater');q('#novaNpQty').focus();return}
   if(expM&&(!hasQty||!Number.isInteger(qtyVal)||qtyVal<=0)){err.textContent=tr('مع تاريخ الانتهاء لازم رصيد أول المدة يكون رقم صحيح أكبر من صفر','With expiry date, opening stock must be a whole number greater than 0');q('#novaNpQty').focus();return}
   let expDate='';
   if(qtyVal>0&&expM){
    if(!/^\d{4}-\d{2}$/.test(expM)){err.textContent=tr('اختر شهر انتهاء صحيح','Choose a valid expiry month');q('#novaNpExp').focus();return}
    const y=+expM.slice(0,4),mo=+expM.slice(5),last=new Date(Date.UTC(y,mo,0)),now=new Date(),today=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
    if(last.getTime()<today){err.textContent=tr('تاريخ الانتهاء منتهي — اختر شهرًا قادمًا','Expiry date is in the past — choose a future month');q('#novaNpExp').focus();return}
    expDate=expM+'-'+String(last.getUTCDate()).padStart(2,'0');
   }
   const res=api.addItem({
    name:q('#novaNpName').value,
    barcode:q('#novaNpBarcode').value,
    price:q('#novaNpPrice').value,
    pack:q('#novaNpPack').value,
    category:q('#novaNpCat').value,
    stock:(hasQty&&!expDate)?qtyVal:null
   });
   if(!res||!res.ok){err.textContent=(res&&res.message)||tr('تعذر حفظ الصنف','Could not save product');return}
   if(qtyVal>0&&expDate&&window.novaStock&&typeof window.novaStock.addLot==='function'){
    const lotRes=window.novaStock.addLot({key:window.novaStock.keyOf(res.item),lot:'OPEN-'+new Date().toISOString().slice(0,7),expiry:expDate,qty:Math.floor(qtyVal)});
    if(!lotRes||!lotRes.ok){err.textContent=tr('تمت إضافة الصنف لكن تعذر حفظ التشغيلة','Item added but opening lot failed');return}
   }
   close();
   if(document.body.dataset.activePage==='products'&&!document.body.dataset.novaView){const f=_gi('novaFilter');render('products',f?f.value:'')}
   const msg=tr('تمت إضافة الصنف: ','Product added: ')+res.item.name;
   if(typeof window.novaToast==='function')window.novaToast(msg);
   else{const t=_gi('toastContainer');if(t){t.innerHTML='<div class="toast" role="status"><span dir="auto">'+esc(msg)+'</span></div>';setTimeout(()=>t.replaceChildren(),3500)}}
  };
  function key(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}else if(e.key==='Enter'&&!(e.target.closest&&e.target.closest('[data-dlg-close]'))&&e.target.id!=='novaNpOk'){e.preventDefault();e.stopPropagation();ok()}}
  document.addEventListener('keydown',key,true);q('#novaNpOk').addEventListener('click',ok);ov.querySelectorAll('[data-dlg-close]').forEach(x=>x.addEventListener('click',close));ov.addEventListener('mousedown',e=>{if(e.target===ov)close()});q('#novaNpName').focus();
 };
 const impProdBtn=document.getElementById('novaImportProductsBtn');if(impProdBtn){openingImportReady().then(({api})=>api.status()).then(rows=>{if(!impProdBtn.isConnected)return;const n=rows.filter(r=>r.status==='pending').length;if(n){const label=impProdBtn.querySelector('span')||impProdBtn;label.textContent=tr('استيراد CSV · معلّق ','CSV import · pending ')+n;impProdBtn.setAttribute('title',tr('افتح لمراجعة الاستلامات المعلقة','Open to review pending receipts'))}}).catch(()=>{});}if(impProdBtn)impProdBtn.onclick=()=>{
  if(window.novaCatalogApi&&typeof window.novaCatalogApi.canEdit==='function'&&!window.novaCatalogApi.canEdit()){
   const msg=tr('استيراد الأصناف متاح للمدير أو المالك فقط.','Importing items is available to managers or owners only.');
   if(typeof window.novaToast==='function')window.novaToast(msg,'error');
   return;
  }
  if(typeof window.novaOpenCatalogImport==='function')window.novaOpenCatalogImport(impProdBtn);
 };
 const purchaseBtn=document.getElementById('novaInventoryPurchase');if(purchaseBtn)purchaseBtn.onclick=()=>document.getElementById('novaAiPanel').classList.add('open');
 const recvBtn=document.getElementById('novaManualReceive');if(recvBtn)recvBtn.onclick=()=>{
  if(_gi('novaManualRecv'))return;
  const ov=document.createElement('div');ov.id='novaManualRecv';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label',tr('استلام بضاعة','Receive goods'));ov.dir=tr('rtl','ltr');
  ov.style.cssText=_OV;
  const fs='width:100%;min-height:44px;padding:0 10px;background:#0b0e11;color:inherit;border:1px solid #2a3139;border-radius:8px;box-sizing:border-box;margin-bottom:8px';
  ov.innerHTML='<div style="'+_DLG+'width:min(460px,94vw)">'+_DX()+'<h2 style="'+(_DH)+'">استلام بضاعة</h2>'
   +'<label>الصنف</label><input id="novaRcvSearch" type="search" autocomplete="off" placeholder="'+tr('ابحث بالاسم أو الباركود','Search by name or barcode')+'" style="'+fs+'"><div id="novaRcvList" role="listbox" style="max-height:150px;overflow:auto;margin-bottom:8px"></div><div id="novaRcvPicked" style="color:#9eacb9;margin-bottom:8px"></div>'
   +'<label>الكمية (علب)</label><input id="novaRcvQty" type="number" min="1" step="1" inputmode="numeric" style="'+fs+'">'
   +'<label>رقم التشغيلة</label><input id="novaRcvLot" maxlength="40" dir="ltr" style="'+fs+'">'
   +'<label>تاريخ الانتهاء</label><input id="novaRcvExp" type="month" dir="ltr" style="'+fs+'">'
   +'<label>سعر التكلفة (اختياري)</label><input id="novaRcvCost" type="number" min="0" step="0.01" style="'+fs+'">'
   +'<div id="novaRcvErr" role="alert" style="color:#ff8a80;min-height:20px;font-size:14px"></div>'
   +'<div style="'+(_FL8)+';position:sticky;bottom:-20px;background:#14181d;padding:8px 0 20px"><button type="button" id="novaRcvOk" class="btn btn-primary nova-return-btn" style="min-height:44px;flex:1">تأكيد الاستلام</button><button type="button" class="btn btn-secondary nova-return-btn" data-dlg-close style="min-height:44px;flex:1">إلغاء</button></div></div>';
  document.body.appendChild(ov);
  const q=id=>ov.querySelector(id),srch=q('#novaRcvSearch'),list=q('#novaRcvList'),err=q('#novaRcvErr');let picked=null,found=[];
  const close=()=>{ov.remove();document.removeEventListener('keydown',key,true)};
  const pick=p=>{picked=p;q('#novaRcvPicked').textContent='✓ '+window.novaDispName(p.name);list.innerHTML='';err.textContent='';q('#novaRcvQty').focus()};
  const find=()=>{const t=srch.value.trim();found=t&&window.novaSearch?window.novaSearch.search(t,6):[];list.innerHTML=found.map((p,i)=>'<button type="button" role="option" data-rcv-pick="'+i+'" class="btn btn-secondary nova-return-btn" style="display:block;width:100%;min-height:40px;text-align:start;margin-bottom:4px">'+esc(window.novaDispName(p.name))+'</button>').join('');picked=null;q('#novaRcvPicked').textContent=''};
  srch.addEventListener('input',find);
  list.addEventListener('click',e=>{const b=e.target.closest('[data-rcv-pick]');if(b)pick(found[+b.getAttribute('data-rcv-pick')])});
  const fail=m=>{err.textContent=m};
  const ok=()=>{
   if(!picked&&found.length&&document.activeElement===srch){pick(found[0]);return}
   if(!picked)return fail('اختر الصنف أولاً');
   const n=Number(q('#novaRcvQty').value),lot=q('#novaRcvLot').value.trim(),m=q('#novaRcvExp').value,cost=q('#novaRcvCost').value;
   if(!Number.isInteger(n)||n<=0)return fail('اكتب كمية صحيحة بالعلب');
   if(!lot)return fail('اكتب رقم التشغيلة');
   if(!/^\d{4}-\d{2}$/.test(m))return fail('اختر تاريخ الانتهاء');
   const y=+m.slice(0,4),mo=+m.slice(5),last=new Date(Date.UTC(y,mo,0)),now=new Date(),today=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
   if(last.getTime()<today)return fail('تاريخ الانتهاء منتهي — اختر شهراً قادماً');
   const exp=m+'-'+String(last.getUTCDate()).padStart(2,'0');
   const r=window.novaStock.addLot({key:window.novaStock.keyOf(picked),lot,expiry:exp,qty:n,cost:cost===''?undefined:Number(cost)});
   if(!r||!r.ok)return fail('تعذر حفظ التشغيلة على هذا الجهاز');
   close();if(document.body.dataset.activePage==='products'&&!document.body.dataset.novaView){const f=_gi('novaFilter');render('products',f?f.value:'')}const msg='تم استلام '+n+' — تشغيلة '+lot+' تنتهي '+m.slice(5)+'/'+m.slice(0,4);
   if(typeof window.novaToast==='function')window.novaToast(msg);else{const t=_gi('toastContainer');if(t){t.innerHTML='<div class="toast" role="status"><span dir="auto">'+esc(msg)+'</span></div>';setTimeout(()=>t.replaceChildren(),4000)}}
  };
  function key(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}else if(e.key==='Enter'&&!(e.target.closest&&e.target.closest('[data-rcv-pick],[data-dlg-close]'))){e.preventDefault();e.stopPropagation();ok()}}
  document.addEventListener('keydown',key,true);q('#novaRcvOk').addEventListener('click',ok);ov.querySelectorAll('[data-dlg-close]').forEach(x=>x.addEventListener('click',close));ov.addEventListener('mousedown',e=>{if(e.target===ov)close()});srch.focus();
 };
 const labelBtn=document.getElementById('novaInventoryLabels');if(labelBtn)labelBtn.onclick=()=>window.novaTools&&window.novaTools.open('novaShelfLabels');   // owner 2026-12-01: stock stickers = shelf price labels (usage stickers stay on the sale screen)
 const invStart=document.getElementById('novaInvStartSale');if(invStart)invStart.onclick=()=>switchPage('sale');
 const repStart=document.getElementById('novaRepStartSale');if(repStart)repStart.onclick=()=>switchPage('sale');
 document.querySelectorAll('[data-cust-filter]').forEach(b=>{b.onclick=()=>{const k=b.getAttribute('data-cust-filter');window.__novaCustFilter=k;const f=document.getElementById('novaFilter');render(page,f?f.value:'');const n=document.querySelector('[data-cust-filter="'+k+'"]');if(n)n.focus()}});
 document.querySelectorAll('#novaCustAdd,#novaCustAddEmpty').forEach(b=>{b.onclick=()=>openCustAdd()});
 const setStockFilter=(k,fs)=>{novaStockFilter=k;novaStockLimit=100;const f=_gi('novaFilter');if(page==='products'&&window.__novaProdInc){window.__novaProdInc(f?f.value:'');document.querySelectorAll('[data-stock-filter]').forEach(x=>{const on=x.dataset.stockFilter===k;x.classList.toggle('active',on);x.setAttribute('aria-pressed',on)});const lk=_gi('novaLowKpi');if(lk){lk.classList.toggle('active',k==='low');lk.setAttribute('aria-pressed',k==='low')}}else render(page,f?f.value:'');const b=document.querySelector(fs);if(b)b.focus()};
 const lowBtn=document.getElementById('novaLowKpi');if(lowBtn)lowBtn.onclick=()=>setStockFilter(novaStockFilter==='low'?'all':'low','#novaLowKpi');
 document.querySelectorAll('[data-stock-filter]').forEach(b=>{b.onclick=()=>{const k=b.getAttribute('data-stock-filter');setStockFilter(k,'[data-stock-filter="'+k+'"]')}});
 const moreBtn=document.getElementById('novaStockMore');if(moreBtn)moreBtn.onclick=()=>{novaStockLimit+=100;const f=document.getElementById('novaFilter');render(page,f?f.value:'')};
 if(_gi('novaTransfers')){
  const T=window.novaTransfers,errs={invalid:'بيانات غير صالحة','bad-status':'حالة التحويل لا تسمح بهذا الإجراء',storage:'تعذر الحفظ على هذا الجهاز',unknown:'تحويل غير معروف',insufficient:'الرصيد الصالح غير كافٍ',short:'الرصيد الصالح غير كافٍ'};
  const inp='style="width:100%;min-height:44px;padding:8px;background:#0e1419;color:#e7ebf0;border:1px solid #303841;border-radius:var(--r-1)"';
  const dlg=(title,body,okLabel,onOk)=>{const ov=document.createElement('div');ov.className='nova-return-overlay';ov.style.cssText=_OV6;
   const bx=document.createElement('div');bx.setAttribute('role','dialog');bx.setAttribute('aria-modal','true');bx.dir='rtl';bx.style.cssText='background:#14181d;color:#e7ebf0;border:1px solid #303841;border-radius:var(--r-2);max-width:460px;width:100%;max-height:90vh;overflow:auto;padding:16px';
   bx.innerHTML='<h3 style="margin:0 0 8px">'+title+'</h3><div style="display:grid;gap:var(--sp-2)">'+body+'</div><div class="trf-msg" role="alert" style="color:#ffb4a8;min-height:18px;font-size:13px;margin-top:6px"></div><div style="display:flex;gap:var(--sp-2);justify-content:flex-end;margin-top:8px"><button type="button" class="btn btn-secondary trf-cancel" style="'+(_MH4)+'">إغلاق</button><button type="button" class="btn btn-primary trf-ok" style="'+(_MH4)+'">'+okLabel+'</button></div>';
   ov.appendChild(bx);document.body.appendChild(ov);const close=()=>{ov.remove();document.removeEventListener('keydown',kd,true)};function kd(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}}document.addEventListener('keydown',kd,true);
   bx.querySelector('.trf-cancel').onclick=close;ov.addEventListener('mousedown',e=>{if(e.target===ov)close()});
   bx.querySelector('.trf-ok').onclick=()=>{const r=onOk(bx);if(r&&r.ok){close();render(page,filter)}else bx.querySelector('.trf-msg').textContent=errs[r&&r.error]||'تعذر تنفيذ العملية'};
   const f=bx.querySelector('input,select');if(f)f.focus()};
  const get=id=>T.list().find(t=>t.id===id);
  document.getElementById('novaTrfNew').onclick=()=>dlg('طلب تحويل جديد','<label>الاتجاه<select id="trfDir" '+inp+'><option value="out">صادر (نرسل من هذا الفرع)</option><option value="in">وارد (نطلب من فرع آخر)</option></select></label><label>الفرع<input id="trfBranch" maxlength="60" '+inp+'></label><label>الصنف<select id="trfItem" '+inp+'>'+products.map(p=>'<option value="'+esc(p.barcode)+'" data-n="'+esc(p.name)+'">'+esc(p.name)+'</option>').join('')+'</select></label><label>الكمية<input id="trfQty" type="number" min="1" step="1" value="1" '+inp+'></label>','طلب',bx=>{const o=bx.querySelector('#trfItem');return T.request({direction:bx.querySelector('#trfDir').value,branch:bx.querySelector('#trfBranch').value,key:o.value,name:o.selectedOptions[0].dataset.n,qty:Number(bx.querySelector('#trfQty').value)})});
  document.querySelectorAll('[data-trf-send]').forEach(b=>b.onclick=()=>{const t=get(b.dataset.trfSend);if(t)dlg('إرسال التحويل — '+esc(t.name||t.key),(t.direction==='out'?'<p style="margin:0;color:#9eacb9;font-size:13px">يُخصم من دفعات هذا الجهاز بالأقدم صلاحية أولًا.</p>':'')+'<label>الكمية المُرسلة<input id="trfSQty" type="number" min="1" step="1" value="'+esc(t.qty)+'" '+inp+'></label>','تأكيد الإرسال',bx=>T.send(t.id,{qty:Number(bx.querySelector('#trfSQty').value)}))});
  document.querySelectorAll('[data-trf-recv]').forEach(b=>b.onclick=()=>{const t=get(b.dataset.trfRecv);if(t)dlg('استلام التحويل — '+esc(t.name||t.key),'<p style="margin:0;color:#9eacb9;font-size:13px">المُرسل: '+esc(t.sentQty)+' — أي نقص أو زيادة يُسجَّل كفرق.</p><label>الكمية المستلمة فعليًا<input id="trfRQty" type="number" min="0" step="1" value="'+esc(t.sentQty)+'" '+inp+'></label>'+(t.direction==='in'?'<label>رقم التشغيلة<input id="trfRLot" maxlength="40" '+inp+'></label><label>تاريخ الانتهاء<input id="trfRExp" type="date" '+inp+'></label>':''),'تأكيد الاستلام',bx=>{const g=s=>bx.querySelector(s);return T.receive(t.id,Number(g('#trfRQty').value),t.direction==='in'?{lot:g('#trfRLot').value,expiry:g('#trfRExp').value}:undefined)})});
 }
 document.querySelectorAll('th [data-sort]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.sort,c=window.__novaSort||{};const same=c.key===k&&(c.page||'products')===page;window.__novaSort=same&&c.dir==='desc'?{}:{page:page,key:k,dir:same?'desc':'asc'};const f=_gi('novaFilter');render(page,f?f.value:'');const nb=document.querySelector('th [data-sort="'+k+'"]');if(nb)nb.focus()}));
 const nrows=_gi('novaRows');if(nrows&&!nrows.__kb){nrows.__kb=1;nrows.addEventListener('keydown',e=>{if((e.key==='Enter'||(e.key===' '&&e.target.hasAttribute&&e.target.hasAttribute('data-cust-row')))&&e.target.tagName==='TR'){e.preventDefault();e.target.click()}})}
 const input=_gi('novaFilter');
 const invoiceSearch=_gi('novaInvoiceSearch');
 if(invoiceSearch)invoiceSearch.onsubmit=async e=>{
  e.preventDefault();
  const code=invoiceCode(input.value);
  if(!code||!/^(?:S-?)?\d+$/i.test(code))return;
  const pool=(window.novaSales?.uiList?window.novaSales.uiList(0):window.novaSales?.list()||[]);
  let matches=pool.filter(x=>x.source!=='DEMO'&&(invoiceCode(x.number)===code||(/^S-?\d+$/.test(code)&&invoiceKey(x.number)===invoiceKey(code))));
  if(!matches.length&&window.novaArchive?.lookup){const hit=await window.novaArchive.lookup(code);if(hit&&hit.source!=='DEMO')matches=[hit];}
  if(matches.length===1){input.select();openInvoiceDetails(matches[0].id,input)}
  else if(/^S-/.test(code)&&!matches.length){
   _gi('novaInvoiceSearchStatus').textContent=tr('الفاتورة مش موجودة','Invoice not found');
   input.focus();input.select();
  }
 };
 /* R119 (Nova 5): the customers search has the keyboard as soon as the page is on screen (and after any pay / add window closes) — never the page body */
 if(page==='customers'){/* R124: entry always starts at the top — heading, search and first row together */const pv0=_gi('novaPageView');if(pv0)pv0.scrollTop=0;if(_kp>0){let n=0,lastN=-1,calm=0,stop=false;const back=()=>{const sc=document.querySelector('#novaPageView .nova-tbl-scroll');if(!sc)return;try{window.novaFitCust&&window.novaFitCust()}catch(e){}const tb=sc.querySelector('tbody'),cnt=tb?tb.rows.length:0,tg=Math.min(_kp,sc.scrollHeight-sc.clientHeight);if(Math.abs(sc.scrollTop-tg)>1.5)sc.scrollTop=tg;calm=cnt===lastN?calm+1:0;lastN=cnt;if(!stop&&!(tb&&tb.hasAttribute('data-rows-complete'))&&!(cnt<40&&calm>=2)&&++n<90)setTimeout(back,40)};back();requestAnimationFrame(back);const sc0=document.querySelector('#novaPageView .nova-tbl-scroll');if(sc0)['wheel','touchstart','keydown','mousedown'].forEach(ev=>sc0.addEventListener(ev,()=>{stop=true},{once:true,passive:true}))}try{document.scrollingElement.scrollTop=0}catch(e){}}
 if(page==='customers'&&input&&!window.__novaFocusWait){let n=0;window.__novaFocusWait=setInterval(()=>{n++;const f=_gi('novaFilter'),ae=document.activeElement,busy=document.getElementById('novaSaleApproval')||document.querySelector('#novaPayDebt,#novaCustAddDlg,#novaCustDetail,.nova-return-overlay,#novaDayReportModal,#novaImportModal,#novaQuickReg');if(document.body.dataset.activePage!=='customers'||!f||n>25){clearInterval(window.__novaFocusWait);window.__novaFocusWait=null;return}if(busy)return;if(window.__nxUndoFocusUntil>Date.now()){clearInterval(window.__novaFocusWait);window.__novaFocusWait=null;return}if(ae&&ae!==document.body&&ae!==f&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)){clearInterval(window.__novaFocusWait);window.__novaFocusWait=null;return}if(ae!==f)try{f.focus({preventScroll:true})}catch(e){f.focus()}clearInterval(window.__novaFocusWait);window.__novaFocusWait=null},80)}
 if(input){input.value=filter;const clr=document.getElementById('novaFilterClear');if(clr){clr.hidden=!filter;clr.onclick=()=>{if(page==='products'&&window.__novaProdInc){input.value='';input.focus();window.__novaLastRender={page:'products',filter:''};window.__novaProdInc('')}else{render(page,'');const n=document.getElementById('novaFilter');if(n)n.focus()}}}const cc=document.getElementById('novaCustClear');if(cc)cc.onclick=()=>{render(page,'');const n=document.getElementById('novaFilter');if(n)n.focus()};if(page==='customers')input.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.repeat||e.isComposing)return;const rs=[...document.querySelectorAll('#novaPageView [data-cust-row]')];if(rs.length!==1)return;const b=rs[0].querySelector('[data-pay-debt]');if(!b||rs[0].querySelector('.nova-dup-chip'))return;e.preventDefault();openPayDebt(b.getAttribute('data-pay-debt'))});input.addEventListener('input',e=>{const v=e.target.value;if(page==='products'&&window.__novaProdInc){window.__novaLastRender={page:'products',filter:v};window.__novaProdInc(v)}else{render(page,v);const next=document.getElementById('novaFilter');next.focus();next.setSelectionRange(v.length,v.length)}})}
 }
 function switchPage(page,vw){vw=vw||'';try{document.querySelectorAll('#novaInvoiceDetails,.nova-return-overlay,#novaPayDebt,#novaDayReportModal,#novaImportModal').forEach(el=>{if(el._novaClose)el._novaClose();else el.remove()})}catch(e){}try{const tc=_gi('toastContainer');if(tc)tc.replaceChildren()}catch(e){}try{const ib=_gi('novaInboxView'),it=_gi('novaInboxTab'),pn=_gi('novaPurchasesNav');if(ib)ib.hidden=true;if(it)it.classList.remove('active');if(pn){pn.classList.remove('active');pn.removeAttribute('aria-current');if(document.activeElement===pn)pn.blur();}if(window.novaDelivery&&typeof window.novaDelivery.hide==='function')window.novaDelivery.hide();if(window.novaPurShell&&typeof window.novaPurShell.isOpen==='function'&&window.novaPurShell.isOpen())window.novaPurShell.close();}catch(e){}if(page==='shift'){page='reports';vw='shift'}if(!['sale','invoices','products','customers','reports','settings','receiving','tools'].includes(page)){page='sale';vw=''}const key=vw==='shift'?'shift':page;if(!document.documentElement.classList.contains('nova-embed'))try{localStorage.setItem('nova.activePage',key)}catch(e){};const subMode=(page==='invoices'||page==='customers');if(!subMode)view.querySelectorAll('.nova-subpage-bar').forEach(el=>el.remove());const bi=_gi('btnSaleInvoices');if(bi)bi.classList.toggle('nova-tab',!subMode);tabs.forEach(t=>t.classList.toggle('active',t.dataset.page===(subMode?'reports':key)));Object.keys(hosts).forEach(p=>hosts[p].classList.toggle('active',!!vw&&vw!=='shift'&&p===page));document.body.dataset.novaView=vw;if(window.matchMedia&&matchMedia('(max-width:780px)').matches){const at=tabs.find(t=>t.dataset.page===page),nv=at&&at.offsetParent&&at.closest('.nova-nav');if(nv)try{const r=at.getBoundingClientRect(),nr=nv.getBoundingClientRect();nv.scrollTo({left:nv.scrollLeft+(r.left-nr.left)-(nr.width-r.width)/2,behavior:'smooth'})}catch(e){}}/* UI-BATCH1: scrollIntoView on the hidden «العمليات» item scrolled the receiving page under the top bar on phones */const sale=page==='sale';window.__novaRowFillTok=(window.__novaRowFillTok||0)+1;if(sale)window.__novaLastRender=null;document.body.dataset.activePage=page;pos.hidden=!sale;pos.style.display=sale?'flex':'none';view.hidden=sale;if(!sale){try{render(page)}catch(e){window.__novaRenderErr=e+'';console.error(e);view.innerHTML='<div class="nova-panel nx-fail" role="alert"><b>'+tr('الصفحة ما فتحتش','Page did not open')+'</b><p>'+tr('حصل خطأ وهي بتتجهّز، والبيانات محفوظة.','Something failed while loading; your data is safe.')+'</p><button type="button" class="btn btn-primary" onclick="novaSwitchPage(\''+key+'\')">'+tr('حاول تاني','Try again')+'</button></div>'}try{window.scrollTo(0,0)}catch(e){}}if(page==='invoices')requestAnimationFrame(()=>{if(document.body.dataset.activePage==='invoices')_gi('novaFilter')?.focus()});history.replaceState(null,'','#'+key)}
 window.novaSwitchPage=switchPage;
 /* ARCH-02: archived invoices arrived for the page on screen → draw it again */
 window.addEventListener('nova-archive-loaded',()=>{const r=window.__novaLastRender;if(!r||!/^(invoices|reports|products)$/.test(r.page))return;const f=_gi('novaFilter'),hadFocus=f&&document.activeElement===f,val=f?f.value:r.filter,pos=hadFocus?f.selectionStart:null;try{render(r.page,val);if(hadFocus){const nf=_gi('novaFilter');if(nf){nf.focus();if(pos!=null)nf.setSelectionRange(pos,pos);}}}catch(e){}});
 function openingImportReady(){return window.__novaOpeningReady||(window.__novaOpeningReady=import('/opening-stock-import.mjs').then(m=>({api:m.installBrowser(window),template:m.templateCsv})).catch(e=>{window.__novaOpeningReady=null;throw e}));}
 window.addEventListener('DOMContentLoaded',()=>{openingImportReady().catch(()=>{})});
 window.addEventListener('nova-opening-import-updated',()=>{const r=window.__novaLastRender;if(r&&r.page==='products')render('products',r.filter||'')});
 window.novaOpenCatalogImport=function(opener){
  const exist=_gi('novaImportModal');if(exist)exist.remove();
  const ov=document.createElement('div');ov.id='novaImportModal';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','novaImpTitle');ov.dir=tr('rtl','ltr');
  ov.style.cssText=_OV+';padding:16px';const fs='width:100%;min-height:44px;padding:8px 10px;'+(_INP)+';box-sizing:border-box;font:inherit';
  ov.innerHTML='<div class="nova-prod-dlg-card" style="'+_DLG+'width:min(600px,96vw);max-height:92vh">'+_DX(tr('إغلاق','Close'))+'<h2 id="novaImpTitle" style="margin:0 0 6px;font-size:18px;padding-inline-start:52px;min-height:36px">'+tr('استيراد أصناف ورصيد افتتاحي','Import catalog and opening stock')+'</h2>'
   +'<p class="nova-imp-lead">'+tr('اختار ملف الأصناف، راجع المعاينة، وبعدين أكّد. مفيش حاجة بتتغيّر قبل التأكيد.','Pick your items file, check the preview, then confirm. Nothing changes before you confirm.')+'</p>'
   +'<details class="nova-imp-rules"><summary>'+tr('شروط الملف','File rules')+'</summary><p>'+tr('معاينة ثم تأكيد. الباركود أرقام عربية أو إنجليزية دون مسافات. الاسم وسعر البيع مطلوبان للكتالوج، ويُحفظان منفصلين عن الرصيد. الكمية عدد عبوات صحيح موجب، ومعها الصلاحية YYYY-MM-DD أو DD/MM/YYYY (سنة 2000–2199). التكلفة للوحدة الأساسية اختيارية (0 عند تركها فارغة). لا يُستبدل رصيد سابق؛ الاستلام يُضاف مرة واحدة لكل باركود وصلاحية.','Preview then confirm. Barcode contains Arabic or English digits without spaces. Name and sale price are required for the catalog and are saved separately from stock. Stock is positive whole boxes with expiry YYYY-MM-DD or DD/MM/YYYY (year 2000–2199). Cost per base unit is optional (blank = 0). Receipts add once per barcode and expiry; existing stock is never replaced.')+'</p></details>'
   +'<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px"><label class="nova-imp-pick" for="novaImpFile"><span class="nova-imp-pick-btn">'+tr('اختار ملف','Choose file')+'</span><span id="novaImpFileName" class="nova-imp-pick-name">'+tr('لم يتم اختيار ملف','No file chosen')+'</span><input id="novaImpFile" type="file" accept=".xlsx,.csv,.tsv,.txt,text/csv"></label><button type="button" id="novaImpSample" class="btn btn-secondary">'+tr('تحميل قالب جاهز','Download CSV template')+'</button></div>'
   +'<label for="novaImpText" class="nova-imp-lbl">'+tr('أو الصق البيانات هنا','Or paste the data here')+'</label>'
   +'<textarea id="novaImpText" rows="5" dir="auto" style="'+fs+';resize:vertical"></textarea><div id="novaImpPreview" style="margin:8px 0;font-size:12px;overflow:auto"></div><div id="novaImpErr" role="alert" style="color:#ff8a8f;min-height:20px;font-size:13px"></div><div id="novaImpState" role="status" aria-live="polite" style="font-size:13px;margin:8px 0"></div>'
   +'<div style="display:flex;gap:8px"><button type="button" id="novaImpOk" class="btn btn-primary nova-return-btn" style="min-height:44px;flex:1" disabled>'+tr('تأكيد الاستيراد','Confirm import')+'</button><button type="button" id="novaImpRetry" class="btn btn-secondary">'+tr('مزامنة المعلّق','Sync pending')+'</button><button type="button" class="btn btn-secondary" data-dlg-close>'+tr('إغلاق','Close')+'</button></div></div>';
  document.body.appendChild(ov);const q=s=>ov.querySelector(s),txt=q('#novaImpText'),prev=q('#novaImpPreview'),err=q('#novaImpErr'),ok=q('#novaImpOk'),status=q('#novaImpState');let seq=0,model=null;
  const messages={NUMBER_TOO_LARGE:'القيمة الرقمية أكبر من الحد المدعوم.',QUANTITY_REQUIRED:'وجود صلاحية أو تكلفة يتطلب كمية صحيحة.',NAME_INVALID:'اسم الصنف فارغ أو طويل أو يحتوي رموز تحكم.',CATALOG_TEXT_INVALID:'العبوة أو التصنيف أطول من 80 حرفًا أو يحتوي رموز تحكم.',IMPORT_BUSY:'عملية تأكيد أخرى جارية؛ انتظر اكتمالها.',LOCAL_QUANTITY_INVALID:'رصيد الجهاز أو تحويل وحداته يحتاج مراجعة قبل الاستيراد.',PACKAGING_INVALID:'إعداد وحدات العبوة غير صالح؛ راجعه قبل الاستيراد.',SYNC_OPENING_INVALID:'الخادم رفض بيانات الرصيد أو الصلاحية؛ يظل الاستلام معلّقًا.','http-401':'انتهت جلسة الخادم؛ سجّل الدخول ثم زامن المعلّق.','http-403':'حساب الخادم لا يملك صلاحية الاستيراد؛ العمليات المعلقة محفوظة.',SYNC_OPENING_DISABLED:'تسجيل الاستلام غير مفعّل بالخادم؛ يظل الاستلام معلّقًا.',IMPORT_LOCK_REQUIRED:'هذا المتصفح لا يدعم تأكيد الاستيراد الآمن؛ استخدم متصفحًا محدثًا.',LEGACY_OPENING_RECONCILIATION_REQUIRED:'الصنف له رصيد ومبيعات مؤرشفة دون تشغيلات؛ طابق الرصيد السابق أولًا. لم يُنشأ استلام جديد.',FILE_TOO_LARGE:'الحد الأقصى 5000 صف في الملف',EXPIRY_FORMAT:'الصلاحية مطلوبة بصيغة YYYY-MM-DD أو DD/MM/YYYY',EXPIRY_DATE:'تاريخ صلاحية غير صالح',QUANTITY_POSITIVE:'الكمية يجب أن تكون عددًا صحيحًا أكبر من صفر',QUANTITY_INTEGER:'الكمية يجب أن تكون عددًا صحيحًا بلا فواصل',NAME_PRICE_PAIR:'الاسم وسعر البيع مطلوبان معًا لتحديث الكتالوج',PRICE_POSITIVE:'سعر البيع يجب أن يكون أكبر من صفر',BARCODE_REQUIRED:'الباركود مطلوب',HEADERS:'عمود غير مدعوم أو مكرر',STOCK_EXPIRY_COLUMNS:'استخدم عمودي الكمية والصلاحية معًا',DUPLICATE_BARCODE_EXPIRY:'الباركود والصلاحية مكرران داخل الملف',CATALOG_CONFLICT:'اسم أو سعر مختلف لنفس الباركود داخل الملف',MONEY_FORMAT:'السعر والتكلفة رقمان غير سالبين بمنزلتين عشريتين كحد أقصى',COLUMN_COUNT:'عدد الخانات لا يطابق الأعمدة',CSV_MULTILINE_UNSUPPORTED:'الحقول متعددة الأسطر غير مدعومة',CSV_QUOTES:'علامات اقتباس غير صالحة',EMPTY_FILE:'الملف فارغ',BACKEND_LOGIN_REQUIRED:'فعّل اتصال الخادم وسجّل الدخول أولًا',CONNECT_TO_VERIFY_PHARMACY:'اتصل مرة واحدة للتحقق من الصيدلية قبل الاستيراد أوفلاين',DEVICE_OTHER_PHARMACY:'هذا الملف المحلي مرتبط بصيدلية أخرى؛ استخدم ملف متصفح مستقلًا',OPENING_ALREADY_DIFFERENT:'نفس الباركود والصلاحية له استلام مختلف؛ راجع الرصيد بدل إعادة إضافته',LOCAL_STOCK_RECONCILIATION_REQUIRED:'الخادم أكد الاستلام لكن رصيد الجهاز يحتاج مطابقة؛ التحديث المحلي معلّق',SYNC_OPENING_STOCK_CHANGED:'الاستلام معلّق: رصيد الجهاز والخادم يحتاج مطابقة',SYNC_OPENING_MISMATCH:'الاستلام مسجل بمحتوى مختلف؛ لن يُضاف الرصيد مرة أخرى',IMPORT_PERMISSION_REQUIRED:'حساب الخادم يجب أن يكون مديرًا أو مالكًا',CATALOG_ITEM_REQUIRED:'الصنف مؤكد بالخادم، وأضف اسمه وسعره في الكتالوج لتحديث الجهاز',CATALOG_PERMISSION:'الاستيراد للمدير أو المالك',LOCAL_RECEIPT_SAVE_FAILED:'تعذر حفظ الاستلام محليًا؛ سيُعاد دون تكرار'};
  const message=e=>messages[e]||tr('لم يكتمل الاستيراد؛ راجع حالة الاستلام قبل إعادة المحاولة.','Import is incomplete; review receipt status before retrying.');
  async function showState(api){try{const states=await api.status();const pending=states.filter(r=>r.status==='pending');status.textContent=pending.length?tr('عمليات استيراد معلّقة: ','Pending imports: ')+pending.length+' · '+pending.map(r=>(r.payload?.lines[0].code||r.catalog?.barcode||'')+' '+(r.payload?.lines[0].expiry||'')+': '+(r.server==='synced'?message(r.error||'LOCAL_RECEIPT_SAVE_FAILED'):message(r.error||'PENDING'))).join(' · '):tr('لا توجد عمليات استيراد معلّقة محفوظة.','No saved pending imports.');}catch(e){status.textContent=message(e.message)}}
  const refresh=async()=>{const id=++seq;ok.disabled=true;model=null;err.textContent='';try{const {api}=await openingImportReady();const next=await api.preview(txt.value);if(id!==seq||!ov.isConnected)return;model=next;
    err.innerHTML=next.issues.length?(next.rows.length?'<b>'+tr('الصفوف دي هتتخطى، والباقي هيدخل:','These rows will be skipped; the rest go in:')+'</b>':'')+'<ul class="nova-imp-errs">'+next.issues.slice(0,12).map(i=>'<li><b>'+tr('صف ','Row ')+esc(String(i.row))+'</b> '+esc(message(i.code))+'</li>').join('')+(next.issues.length>12?'<li>'+tr('و ','and ')+(next.issues.length-12)+tr(' أخطاء كمان',' more')+'</li>':'')+'</ul>':'';
    prev.innerHTML=next.rows.length?'<p>'+tr('معاينة أول 20 صفًا فقط — لم يتغير الكتالوج أو المخزون. الإجمالي: ','Preview of first 20 rows — catalog and stock are unchanged. Total: ')+next.rows.length+(next.ignored&&next.ignored.length?' · '+tr('أعمدة مش هتتستخدم: ','Unused columns: ')+esc(next.ignored.join('، ')):'')+'</p><table style="width:100%;font-size:12px"><thead><tr><th>'+tr('الصنف','Item')+'</th><th>'+tr('الباركود','Barcode')+'</th><th>'+tr('سعر البيع','Sale price')+'</th><th>'+tr('تكلفة الوحدة الأساسية','Base-unit cost')+'</th><th>'+tr('العبوات','Boxes')+'</th><th>'+tr('الصلاحية','Expiry')+'</th></tr></thead><tbody>'+next.rows.slice(0,20).map(r=>'<tr><td>'+esc(r.name||'—')+'</td><td dir="ltr">'+esc(r.barcode)+'</td><td>'+esc(r.price??'—')+'</td><td>'+esc(r.stock!==null?r.cost:'—')+'</td><td>'+esc(r.stock??'—')+'</td><td dir="ltr">'+esc(r.expiry||'—')+'</td></tr>').join('')+'</tbody></table>':'';ok.disabled=!next.rows.length;await showState(api);
   }catch(e){err.textContent=message(e.message)}};
  txt.addEventListener('input',refresh);q('#novaImpFile').addEventListener('change',async e=>{const f=e.target.files?.[0];if(f){try{q('#novaImpFileName').textContent=f.name;const {api}=await openingImportReady();txt.value=await api.readFile(f);await refresh()}catch(e){++seq;model=null;ok.disabled=true;prev.innerHTML='';err.textContent=e.message==='XLS_OLD_FORMAT'?tr('الملف ده Excel قديم (xls). افتحه في Excel واحفظه xlsx أو CSV.','Old Excel file (xls). Save it as xlsx or CSV.'):tr('تعذر قراءة الملف؛ لم يتغير شيء.','Could not read the file; nothing changed.')}}});
  q('#novaImpSample').addEventListener('click',async()=>{try{const {template}=await openingImportReady();const blob=new Blob([template(localStorage.getItem('nova-rx-language')==='en')],{type:'text/csv;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='nova-rx-opening-template.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}catch(e){err.textContent=message(e.message)}});
  ok.addEventListener('click',async()=>{ok.disabled=true;txt.disabled=true;q('#novaImpFile').disabled=true;err.textContent='';try{const {api}=await openingImportReady();model=await api.preview(txt.value);if(!model.rows.length)throw Error('PREVIEW_HAS_ERRORS');const result=await api.confirm(model);await showState(api);status.textContent=(result.some(r=>r.catalog&&!r.catalogDone)?tr('حفظ الكتالوج معلّق. ','Catalog save is pending. '):tr('الكتالوج محفوظ بصورة مستقلة. ','Catalog is saved separately. '))+status.textContent;}catch(e){err.textContent=message(e.message);}finally{txt.disabled=false;q('#novaImpFile').disabled=false;ok.disabled=!model||!model.rows.length}});
  q('#novaImpRetry').addEventListener('click',async()=>{const b=q('#novaImpRetry');b.disabled=true;err.textContent='';try{const {api}=await openingImportReady();await api.retry();await showState(api)}catch(e){err.textContent=message(e.message)}finally{b.disabled=false}});
  const stateChanged=()=>{openingImportReady().then(({api})=>showState(api)).catch(()=>{})};window.addEventListener('nova-opening-import-updated',stateChanged);
  const close=()=>{window.removeEventListener('nova-opening-import-updated',stateChanged);ov.remove();document.removeEventListener('keydown',key,true);if(opener?.isConnected)opener.focus()};
  function key(e){if(e.key==='Escape'){e.preventDefault();close()}}document.addEventListener('keydown',key,true);ov.querySelectorAll('[data-dlg-close]').forEach(x=>x.addEventListener('click',close));ov.addEventListener('mousedown',e=>{if(e.target===ov)close()});txt.focus();stateChanged();
 };
 window.novaOpenQuickSetup=function(opener){
  const exist=_gi('novaQuickSetupModal');if(exist)exist.remove();
  const pf=window.novaPharmacyProfile?window.novaPharmacyProfile.get():{name:'',owner:'',branch:'',phone:''};
  const ov=document.createElement('div');ov.id='novaQuickSetupModal';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','novaQsTitle');ov.dir=tr('rtl','ltr');
  ov.style.cssText=_OV+';padding:16px';
  const fs='width:100%;min-height:44px;padding:8px 10px;'+(_INP)+';box-sizing:border-box;margin-bottom:8px;font:inherit';
  ov.innerHTML='<div class="nova-prod-dlg-card" style="'+_DLG+'width:min(520px,95vw);max-height:92vh">'+_DX(tr('إغلاق','Close'))+'<h2 id="novaQsTitle" style="margin:0 0 8px;font-size:18px;padding-inline-start:52px;min-height:36px;box-sizing:border-box">'+tr('معالج البدء السريع (3 خطوات)','Quick setup wizard (3 steps)')+'</h2>'
   +'<div id="novaQsPills" style="display:flex;gap:6px;margin-bottom:14px;font-size:12px"><span data-qs-pill="1" style="flex:1;padding:6px 8px;border-radius:8px;text-align:center;font-weight:700;background:#16a34a;color:#fff">1. '+tr('هوية الصيدلية','Identity')+'</span><span data-qs-pill="2" style="'+(_FX1)+';color:#9eacb9">2. '+tr('الأمان','Security')+'</span><span data-qs-pill="3" style="'+(_FX1)+';color:#9eacb9">3. '+tr('الأصناف والبيع','Catalog & POS')+'</span></div>'
   +'<div data-qs-step="1">'
   +'<label for="novaQsName">'+tr('اسم الصيدلية','Pharmacy name')+'</label><input id="novaQsName" maxlength="80" value="'+esc(pf.name)+'" style="'+fs+'">'
   +'<label for="novaQsOwner">'+tr('اسم الصيدلي / المالك','Pharmacist / Owner')+'</label><input id="novaQsOwner" maxlength="80" value="'+esc(pf.owner)+'" style="'+fs+'">'
   +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label for="novaQsBranch">'+tr('الفرع','Branch')+'</label><input id="novaQsBranch" maxlength="80" value="'+esc(pf.branch)+'" style="'+fs+'"></div><div><label for="novaQsPhone">'+tr('الهاتف','Phone')+'</label><input id="novaQsPhone" dir="ltr" maxlength="30" value="'+esc(pf.phone)+'" style="'+fs+'"></div></div>'
   +'<div style="'+(_FL8)+'"><button type="button" id="novaQsStep1Next" class="btn btn-primary nova-return-btn" style="min-height:44px;flex:1">'+tr('حفظ ومتابعة ←','Save & next')+'</button></div></div>'
   +'<div data-qs-step="2" hidden></div>'
   +'<div data-qs-step="3" hidden>'
   +'<p style="margin:0 0 12px;font-size:14px;color:#cbd5e1">'+tr('صيدليتك جاهزة! تقدر تستورد قائمة أصنافك من ملف جدول أو تبدأ البيع فورًا على الكاشير.','Your pharmacy is ready! Import your price list from CSV or start selling right away.')+'</p>'
   +'<div style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" id="novaQsImportBtn" class="btn btn-secondary nova-return-btn" style="min-height:44px;flex:1">'+tr('استيراد جدول أصناف','Import CSV/Excel catalog')+'</button><button type="button" id="novaQsStartSale" class="btn btn-primary nova-return-btn" style="min-height:44px;flex:1">'+tr('ابدأ البيع الآن','Start selling now')+'</button></div></div>'
   +'<div id="novaQsErr" role="alert" style="color:#ff8a8f;min-height:20px;font-size:13px;margin-top:8px"></div></div>';
  document.body.appendChild(ov);
  const q=s=>ov.querySelector(s),err=q('#novaQsErr');
  const setStep=n=>{err.textContent='';[1,2,3].forEach(i=>{const d=q('[data-qs-step="'+i+'"]');if(d)d.hidden=i!==n;const p=q('[data-qs-pill="'+i+'"]');if(p){p.style.background=i<=n?'#16a34a':'#1e262e';p.style.color=i<=n?'#fff':'#9eacb9'}});
   if(n===2){
    const s2=q('[data-qs-step="2"]'),hasAcc=window.novaAuth&&window.novaAuth.hasAccounts&&window.novaAuth.hasAccounts();
    if(hasAcc){
     s2.innerHTML='<p style="margin:0 0 12px;font-size:14px;color:#7fd3ac">'+tr('✓ حساب المالك مفعّل بالفعل على هذا الجهاز ('+window.novaAuth.accounts().length+' حساب).','✓ Owner security account is already configured ('+window.novaAuth.accounts().length+' account).')+'</p><div style="display:flex;gap:8px"><button type="button" id="novaQsStep2Next" class="btn btn-primary nova-return-btn" style="min-height:44px;flex:1">'+tr('التالي ←','Next')+'</button></div>';
     q('#novaQsStep2Next').onclick=()=>setStep(3);
    }else{
     s2.innerHTML='<p style="margin:0 0 10px;font-size:13px;color:#9eacb9">'+tr('أنشئ حساب المالك على هذا الجهاز لحماية الإعدادات والحسابات (كلمة مرور 6 أحرف فأكثر).','Create the owner account on this device to protect settings and reports (min 6 characters).')+'</p>'
      +'<label for="novaQsAdminName">'+tr('اسم المالك','Owner name')+'</label><input id="novaQsAdminName" maxlength="60" value="'+esc((q('#novaQsOwner').value||'').trim()||'Owner')+'" style="'+fs+'">'
      +'<label for="novaQsAdminPw">'+tr('كلمة المرور (6 أحرف+)','Password (6+ chars)')+'</label><input id="novaQsAdminPw" type="password" autocomplete="new-password" style="'+fs+'">'
      +'<div style="'+(_FL8)+'"><button type="button" id="novaQsStep2Ok" class="btn btn-primary nova-return-btn" style="min-height:44px;flex:1">'+tr('إنشاء حساب المالك والمتابعة','Create owner & continue')+'</button><button type="button" id="novaQsStep2Skip" class="btn btn-secondary nova-return-btn" style="min-height:44px">'+tr('تخطي','Skip')+'</button></div>';
     q('#novaQsStep2Skip').onclick=()=>setStep(3);
     q('#novaQsStep2Ok').onclick=async()=>{
      err.textContent='';
      const an=(q('#novaQsAdminName').value||'').trim(),ap=q('#novaQsAdminPw').value||'';
      if(!an){err.textContent=tr('اكتب اسم المالك','Enter owner name');return}
      if(ap.length<6){err.textContent=tr('كلمة المرور لازم 6 أحرف على الأقل','Password must be at least 6 characters');return}
      if(!window.novaAuth||typeof window.novaAuth.createAccount!=='function'){err.textContent=tr('وحدة الحسابات غير متاحة','Auth module unavailable');return}
      try{
       await window.novaAuth.createAccount({name:an,role:'owner',password:ap});
       await window.novaAuth.signIn(an,ap);
       if(window.novaAuthUI&&typeof window.novaAuthUI.mount==='function')window.novaAuthUI.mount();
       setStep(3);
      }catch(e){err.textContent=tr('تعذر إنشاء الحساب: ','Could not create account: ')+((e&&e.code)||'error')}
     };
    }
   }
  };
  const close=()=>{ov.remove();document.removeEventListener('keydown',key,true);if(opener&&opener.isConnected)opener.focus()};
  q('#novaQsStep1Next').onclick=()=>{
   err.textContent='';
   const nm=(q('#novaQsName').value||'').trim(),ow=(q('#novaQsOwner').value||'').trim(),br=(q('#novaQsBranch').value||'').trim(),ph=(q('#novaQsPhone').value||'').trim();
   if(!nm){err.textContent=tr('اكتب اسم الصيدلية','Enter pharmacy name');q('#novaQsName').focus();return}
   if(window.novaPharmacyProfile&&typeof window.novaPharmacyProfile.save==='function'){
    const r=window.novaPharmacyProfile.save({name:nm,owner:ow,branch:br,phone:ph});
    if(!r||!r.ok){err.textContent=(r&&r.message)||tr('تعذر حفظ البيانات','Could not save profile');return}
    const sv=(id,v)=>{const el=_gi(id);if(el)el.value=v||''};
    sv('novaProfName',r.profile.name);sv('novaProfOwner',r.profile.owner);sv('novaProfBranch',r.profile.branch);sv('novaProfPhone',r.profile.phone);
   }
   setStep(2);
  };
  q('#novaQsImportBtn').onclick=()=>{close();window.novaOpenCatalogImport()};
  q('#novaQsStartSale').onclick=()=>{close();switchPage('sale');if(typeof window.novaToast==='function')window.novaToast(tr('أهلاً بك — النظام جاهز للبيع!','Welcome — your pharmacy POS is ready!'))};
  function key(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}}
  document.addEventListener('keydown',key,true);ov.querySelectorAll('[data-dlg-close]').forEach(x=>x.addEventListener('click',close));ov.addEventListener('mousedown',e=>{if(e.target===ov)close()});q('#novaQsName').focus();
 };
 window.addEventListener('nova-catalog',()=>{if(document.body.dataset.activePage==='products'&&!document.body.dataset.novaView){const f=_gi('novaFilter');render('products',f?f.value:'')}});
 window.addEventListener('storage',e=>{const k=e&&e.key;if(!k||!/^(nova\.credit|nova\.supplierAccounts|nova-rx-sales-v1|nova-rx-returns-v1|nova-rx-shift-v1|nova-rx-cash-out-v1|nova-rx-vault-moves-v1|nova-rx-lots-v1|nova-rx-lot-frac-v1|nova-rx-demo-customers-v1|nova-rx-shift-closings-v1|nova-rx-custom-items-v1|nova-rx-item-overrides-v1|nova-rx-pharmacy-profile-v1)$/.test(k))return;if(k==='nova-rx-demo-customers-v1'){try{const arr=JSON.parse(localStorage.getItem(k)||'[]'),cs=data().customers;if(Array.isArray(arr)&&Array.isArray(cs))arr.forEach(c=>{if(c&&c.id&&!cs.some(x=>String(x.id)===String(c.id)))cs.push({...c,pastInvoices:Array.isArray(c.pastInvoices)?c.pastInvoices:[]})})}catch(_){}}const ap=document.body.dataset.activePage;if(window.__nxHold&&window.__nxHold())return;if(['customers','products','invoices','reports','settings'].includes(ap)){const f=_gi('novaFilter');render(ap,f?f.value:'')}});
 nav.addEventListener('click',e=>{if(e.target.closest('[data-nav-receive]')){e.preventDefault();switchPage('products');openReceive();return}const tab=e.target.closest('[data-page]');if(tab)switchPage(tab.dataset.page,tab.classList.contains('nova-hostmark')?document.body.dataset.novaView:'')});
 const qt=_gi('btnQuickTheme');
 if(qt){const syncQt=()=>{const lt=document.documentElement.dataset.novaTheme==='light';const lbl=lt?tr('الوضع الليلي','Switch to dark mode'):tr('الوضع النهاري','Switch to light mode');qt.title=lbl;qt.setAttribute('aria-label',lbl);qt.innerHTML=lt?'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>':'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'};syncQt();qt.onclick=()=>{const lt=document.documentElement.dataset.novaTheme==='light';const next=lt?'dark':'light';if(window.NovaTheme&&typeof window.NovaTheme.set==='function')window.NovaTheme.set(next);else{document.documentElement.dataset.novaTheme=next;try{localStorage.setItem('nova-theme',next)}catch(e){}}syncQt()};window.addEventListener('nova-theme',syncQt);if(window.MutationObserver)new MutationObserver(syncQt).observe(document.documentElement,{attributes:true,attributeFilter:['data-nova-theme']})}
 document.addEventListener('click',e=>{if(e.target.closest('.nova-nav'))return;const back=e.target.closest('[data-back-sale]');if(back){switchPage('sale');_gi('mainSearchInput')?.focus();return}const sc=e.target.closest('.nova-sale-shortcut[data-page],.nova-subpill[data-page]');if(sc)switchPage(sc.dataset.page)});
 document.addEventListener('keydown',e=>{if(e.key!=='Escape'||e.defaultPrevented)return;const ap=document.body.dataset.activePage;if(ap!=='invoices'&&ap!=='customers')return;const hasOpen=[...document.querySelectorAll('.nova-dlg-ov,.nova-return-overlay,.nova-modal.active,.modal-overlay.active,.modal-backdrop.active,.rcv-overlay,#novaMoreSheet[data-open],#novaAiPanel.open,#novaLabelsPanel.open,[role="dialog"]:not([hidden]),[role="alertdialog"]:not([hidden]),[aria-modal="true"]:not([hidden])')].some(el=>{const st=getComputedStyle(el);return st.display!=='none'&&st.visibility!=='hidden'&&el.getClientRects().length>0});if(hasOpen)return;const ae=document.activeElement;if(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)&&(ae.value||'').length)return;e.preventDefault();switchPage('sale');_gi('mainSearchInput')?.focus()},true);
 const hashPage=()=>location.hash.slice(1).split('&')[0];
 const wantReceive=()=>/[#&]receive=1(&|$)/.test(location.hash);
 const openReceive=(n=0)=>{const b=_gi('novaInventoryPurchase'),pn=_gi('novaAiPanel');if(b&&pn)pn.classList.add('open');else if(n<50)setTimeout(()=>openReceive(n+1),100)};
 window.addEventListener('hashchange',()=>{const r=wantReceive();switchPage(hashPage()||'sale');if(r)openReceive()});
 const initReceive=wantReceive();

 if(hashPage()==='wa'){const ow=()=>window.NovaOpenInbox&&window.NovaOpenInbox();document.readyState==='complete'?ow():addEventListener('load',ow,{once:true})}
 switchPage(hashPage()||'sale');
 if(initReceive)openReceive();
 else if((hashPage()||'sale')==='sale'){const ms=_gi('mainSearchInput');if(ms)try{ms.focus()}catch(e){}}
})();

(function () {
  'use strict';
  var en = function () { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } };
  var T = function (ar, e) { return en() ? e : ar; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); };
  var auth = function () { var a = window.novaAuth; return a && typeof a.hasAccounts === 'function' && a.hasAccounts() ? a : null; };
  var lbl = 'display:block;margin:6px 0 4px;font-size:13px';
  var err = '<div id="novaCxErr" role="alert" style="color:#ff9b9b;font-size:13px;min-height:18px;margin:4px 0"></div>';
  var ok = function () { return '<button type="button" id="novaCxOk" class="btn btn-secondary nova-return-btn" style="font-weight:700">' + T('تأكيد الإلغاء', 'Confirm cancellation') + '</button>'; };   // built per render: follows a language switch
  var roleAr = { owner: 'المالك', manager: 'مدير', pharmacist: 'صيدلي', cashier: 'كاشير', store: 'مخزن', accountant: 'محاسب', delivery: 'توصيل' };
  var roleName = function (r) { return en() ? r : (roleAr[r] || r); };
  window.__novaCxBody = function () {
    var A = auth();
    if (!A) {
      return '<p id="novaCxNoAccNote" style="font-size:12px;color:#f0d9a0;margin:0 0 6px">' + T('فعّل الحسابات من الإعدادات عشان الإلغاء يبقى باعتماد حقيقي', 'Enable accounts in Settings so cancellations need a real approval') + '</p>'
        + '<label for="novaCxBy" style="' + lbl + '">' + T('اسم المنفذ', 'Your name') + '</label><input id="novaCxBy" maxlength="60">'
        + '<label for="novaCxRole" style="' + lbl + '">' + T('الدور', 'Role') + '</label><select id="novaCxRole"><option value="cashier">' + T('كاشير', 'Cashier') + '</option><option value="pharmacist">' + T('صيدلي', 'Pharmacist') + '</option><option value="manager">' + T('مدير', 'Manager') + '</option><option value="owner">' + T('المالك', 'Owner') + '</option></select>'
        + '<label for="novaCxApprover" style="' + lbl + '">' + T('اسم المعتمد (شخص آخر)', 'Approver name (another person)') + '</label><input id="novaCxApprover" maxlength="60">' + err + ok();
    }
    var me = A.current();
    var list = A.accounts().filter(function (a) { return (a.role === 'manager' || a.role === 'owner') && (!me || a.id !== me.id); });
    return '<div id="novaCxExec" style="font-size:13px;margin-bottom:6px"><strong>' + T('المنفّذ:', 'Executor:') + '</strong> <span class="cust-name">' + (me ? esc(me.name) + ' (' + esc(roleName(me.role)) + ')' : T('مش مسجّل دخول', 'Not signed in')) + '</span></div>'
      + '<label for="novaCxApprover" style="' + lbl + '">' + T('المعتمد (مدير أو مالك تاني)', 'Approver (another manager or owner)') + '</label>'
      + '<select id="novaCxApprover">' + (list.length ? list.map(function (a) { return '<option value="' + esc(a.name) + '">' + esc(a.name) + ' (' + esc(roleName(a.role)) + ')</option>'; }).join('') : '<option value="">' + T('مفيش حساب مدير أو مالك تاني', 'No other manager or owner account') + '</option>') + '</select>'
      + '<label for="novaCxPw" style="' + lbl + '">' + T('كلمة سر المعتمد', 'Approver password') + '</label><input id="novaCxPw" type="password" autocomplete="off">' + err + ok();
  };
  window.__novaCxPayload = async function (box, reason, setErr) {
    var g = function (id) { var e = box.querySelector(id); return e ? String(e.value || '') : ''; };
    var A = auth();
    if (!A) return { reason: reason, by: g('#novaCxBy'), role: g('#novaCxRole'), approvedBy: g('#novaCxApprover') };
    var me = A.current();
    if (!me) { setErr(T('لازم تسجّل دخول الأول', 'Sign in first')); return null; }
    var name = g('#novaCxApprover').trim(), pwEl = box.querySelector('#novaCxPw'), pw = pwEl ? pwEl.value : '';
    if (!name) { setErr(T('لازم يكون فيه حساب مدير أو مالك تاني', 'Another manager or owner account is needed')); return null; }
    if (name.toLowerCase() === String(me.name).trim().toLowerCase()) { setErr(T('المعتمد لازم يكون شخص تاني', 'The approver must be another person')); return null; }
    if (!pw) { setErr(T('اكتب كلمة سر المعتمد', 'Type the approver password')); return null; }
    var btn = box.querySelector('#novaCxOk'); if (btn) btn.disabled = true;
    var v = null;
    try { v = typeof A.verifyAccount === 'function' ? await A.verifyAccount(name, pw) : null; } catch (e) { v = null; } finally { if (btn) btn.disabled = false; }
    if (pwEl) pwEl.value = '';
    if (!v) { setErr(T('كلمة سر المعتمد غلط', 'Wrong approver password')); return null; }
    if (v.id === me.id) { setErr(T('المعتمد لازم يكون شخص تاني', 'The approver must be another person')); return null; }
    if (v.role !== 'manager' && v.role !== 'owner') { setErr(T('المعتمد لازم يكون مدير أو مالك', 'The approver must be a manager or owner')); return null; }
    return { reason: reason, by: me.name, role: me.role, approvedBy: v.name, approverId: v.id };
  };
})();

(function () {
  var HIDE = { reports: ['novaVaultCard', 'novaIncomeCard', 'novaSupplierAccountsSection', 'novaSupplierCheques', 'novaSupplierNotes', 'novaPharmacySwaps', 'novaCorporate',
    'novaDoctorRx', 'novaLicenseReminders', 'novaSensitiveLogSection', 'novaStaffStatsCard', 'novaPayroll', 'novaExpiryClearance', 'novaFridgeLog', 'novaControlledRegister',
    'novaShiftNotes', 'novaCashDrawerCard', 'novaExpensesSection', 'novaShiftClose'],
    products: ['novaStockCount', 'novaItemLimits', 'novaDestruction', 'novaCustomerRequests', 'novaShelfLabels', 'novaFamilyAccounts', 'novaInternalBarcodes', 'novaOfficialPrices',
    'novaAltBarcodesCard', 'novaGs1Card'] };
  var SHIFT = ['novaShiftClose', 'novaShiftExpBar'];   // SHIFT-SIMPLE (2026-11-29): only close + expenses; attendance opens from the header; the controlled register from «المخزون»
  var HEAD = 'novaViewHead', busy = false, queued = false, waiting = 0;
  function en() { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } }
  function T(a, e) { return en() ? e : a; }
  function accountsOnDevice() {
    var A = window.novaAuth;
    if (A && typeof A.hasAccounts === 'function') { try { return !!A.hasAccounts(); } catch (e) { return true; } }
    try { var v = localStorage.getItem('nova.auth.accounts'); if (v == null) return false; var a = JSON.parse(v); return !Array.isArray(a) || a.length > 0; } catch (e) { return true; }
  }
  function can(action) {
    if (window.__novaNavOpen && window.__novaNavOpen()) return true;   // NAV-OPEN (app/562): nobody signed in = owner view for now
    var P = window.novaPerms;
    if (P && typeof P.can === 'function') { try { return !!P.can(action); } catch (e) { return false; } }
    if (!accountsOnDevice()) return true;   // a single-user device (no accounts) is the owner
    waiting = waiting || 1; return false;   // fail closed until the permissions load, then apply() runs again
  }
  function hostOf(id) { return HIDE.products.indexOf(id) >= 0 || id === 'novaControlledRegister' ? 'products' : 'reports'; }
  function titleOf(el) { var h = el && el.querySelector('h1,h2,h3,.nova-panel-title,summary'); return h ? h.textContent.trim().replace(/\s+/g, ' ') : ''; }
  function apply() {
    queued = false;
    var view = document.getElementById('novaPageView'), body = document.body;
    if (!view || busy) return;
    var page = body.dataset.activePage, v = body.dataset.novaView || '';
    var head = document.getElementById(HEAD);
    if (page !== 'reports' && page !== 'products') { view.classList.remove('nova-rtabs-on'); view.removeAttribute('data-view'); if (head) head.remove(); return; }
    busy = true;
    try {
      var wasWaiting = waiting; waiting = 0;
      if (page === 'reports' && !v && !can('reports.view')) v = 'shift';   // no owner numbers: the reports page is the shift page
      // CASHIER-SHIFT: make it the real shift view (body.dataset.novaView drives the close card and the expenses bar), once the
      // permissions are known — not while they are still loading (fail-closed waiting would trap the owner on the shift page)
      if (v === 'shift' && !body.dataset.novaView && window.novaPerms && typeof window.novaPerms.can === 'function' && window.novaSwitchPage) setTimeout(function () { if (document.body.dataset.activePage === 'reports' && !document.body.dataset.novaView) window.novaSwitchPage('reports', 'shift'); }, 0);
      var mode = page === 'reports' && v === 'shift' ? 'shift' : /^tool:/.test(v) ? 'tool' : '';
      var keep = mode === 'shift' ? SHIFT : mode === 'tool' ? v.slice(5).split('+') : null, hide = HIDE[page];
      view.classList.add('nova-rtabs-on');
      view.setAttribute('data-view', mode);
      if (mode) {
        if (!head) { head = document.createElement('div'); head.id = HEAD; head.className = 'nova-page-header nova-view-head'; }
        var card = mode === 'tool' ? document.getElementById(keep[0]) : null;
        var ttl = mode === 'tool' && keep.length > 1 && window.novaTools ? window.novaTools.title(v.slice(5)) : (card ? titleOf(card) : '');
        var staff = mode === 'shift' && can('reports.view'), sig = mode + '|' + ttl + '|' + (en() ? 'en' : 'ar') + (staff ? '|s' : '');
        if (head.getAttribute('data-sig') !== sig) {
          head.setAttribute('data-sig', sig);
          head.innerHTML = mode === 'shift'
            ? '<div><h1>' + T('الوردية', 'Shift') + '</h1></div>'
            + (staff ? '<button type="button" class="btn btn-secondary" data-tool-go="novaStaffStatsCard">' + T('الحضور ومبيعات الموظفين', 'Attendance & staff sales') + '</button>' : '')
            : '<div><h1>' + (ttl || T('جاري التحميل…', 'Loading…')) + '</h1></div><button type="button" class="btn btn-secondary nova-view-back" data-view-back>' + T('→ رجوع', '← Back') + '</button>';
        }
        if (head.parentNode !== view) view.insertBefore(head, view.firstChild);   // CSS order puts it on top: never fight other cards for the first slot
      } else if (head) head.remove();
      Array.prototype.forEach.call(view.children, function (el) {
        if (el.id === HEAD || el.className === 'nx-rail') return;
        var off = keep ? keep.indexOf(el.id) < 0 : hide.indexOf(el.id) >= 0;
        if (off) { if (!el.hasAttribute('data-rtab-off')) el.setAttribute('data-rtab-off', ''); }
        else if (el.hasAttribute('data-rtab-off')) el.removeAttribute('data-rtab-off');
        var o = keep ? String(keep.indexOf(el.id) + 1) : '';
        if (el.style.order !== o) el.style.order = o;
      });
      if (waiting) { waiting = wasWaiting + 1; if (waiting < 100) setTimeout(schedule, 150); }   // re-check until permissions load (~15 s)
    } finally { busy = false; }
  }
  function schedule() { if (queued) return; queued = true; Promise.resolve().then(apply); }
  function init() {
    var view = document.getElementById('novaPageView'); if (!view) return;
    new MutationObserver(function () { if (!busy) schedule(); }).observe(view, { childList: true, subtree: false });
    new MutationObserver(schedule).observe(document.body, { attributes: true, attributeFilter: ['data-active-page', 'data-nova-view', 'class'] });
    new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'dir'] });
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.nova-lang-btn')) setTimeout(schedule, 0);
      if (e.target.closest && e.target.closest('[data-view-back]')) { if (window.novaTools) window.novaTools.back(); else if (window.novaSwitchPage) window.novaSwitchPage('tools'); }
      var tg = e.target.closest && e.target.closest('[data-tool-go]');
      if (tg && window.novaTools) { window.novaTools.open(tg.getAttribute('data-tool-go')); return; }
      var go = e.target.closest && e.target.closest('[data-shift-go]');
      if (go) {
        var k = go.getAttribute('data-shift-go');
        var el = k === 'count' ? document.getElementById('novaShiftDenomBtn') : k === 'expense' ? (document.getElementById('novaShiftExpGo') || document.querySelector('#novaExpensesSection [data-nsa-act=addexp]')) : document.getElementById('novaShiftCount');
        if (!el) return;
        if (k === 'close') { try { el.scrollIntoView({ block: 'center' }); } catch (x) {} el.focus(); } else el.click();
      }
    });
    window.novaPageViews = { apply: apply, HIDE: HIDE, SHIFT: SHIFT, hostOf: hostOf, openTool: function (id) { if (window.novaSwitchPage) window.novaSwitchPage(hostOf(id), 'tool:' + id); } };
    schedule();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* INV-RAIL (owner 2026-11-29) */
(function () {
  function txt(el) { return el ? el.textContent.trim() : ''; }
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function layout() {
    var v = document.getElementById('novaPageView');
    if (!v) return;
    if (document.body.dataset.activePage !== 'products' || innerWidth < 801 || !v.querySelector(':scope > .nova-page-header .nova-inv-tools')) { if (!v.querySelector(':scope > .inv-rail')) v.classList.remove('nova-inv2'); return; }
    if (v.querySelector(':scope > .inv-rail')) return;
    var hdr = v.querySelector(':scope > .nova-page-header'), chips = document.getElementById('novaStockChips'), tb = v.querySelector('.nova-inv-tools');
    if (!hdr || !chips || !tb) return;
    var k = {};
    v.querySelectorAll('.nova-kpis .nova-kpi').forEach(function (el) { k[txt(el.querySelector('small'))] = txt(el.querySelector('strong')); });
    var value = k['قيمة المخزون بسعر البيع'], units = k['إجمالي العلب'];
    var EN = (function(){try{return localStorage.getItem('nova-rx-language')==='en'}catch(e){return false}})();
    var rail = document.createElement('aside');
    rail.className = 'inv-rail'; rail.setAttribute('aria-label', (function(){try{return localStorage.getItem('nova-rx-language')==='en'}catch(e){return false}})() ? 'Stock totals & filters' : 'إجماليات وتصفية المخزون');
    rail.innerHTML = !(value || units) ? '' : '<div class="inv-sum">' +
      (value ? '<div class="big"><small>قيمة المخزون بسعر البيع</small><b dir="ltr">' + esc(value) + '</b></div>' : '') +
      (units ? '<div class="row"><span>إجمالي العلب</span><b>' + esc(units) + '</b></div>' : '') + '</div>';
    var hd = function (t) { var e = document.createElement('h3'); e.className = 'inv-h'; e.textContent = t; return e; };
    rail.appendChild(hd('الحالة'));
    rail.appendChild(chips);
    // INV-DEDUP (owner 2026-11-29): «نواقص» chosen → one step to order them in الطلبيات
    var purl = (document.querySelector('.nova-topbar a[href*="purchases"], nav a[href*="purchases"]') || {}).getAttribute ? document.querySelector('.nova-topbar a[href*="purchases"], nav a[href*="purchases"]').getAttribute('href') : '/purchases';
    purl = String(purl || '/purchases').split('#')[0];
    var lowOn = chips.querySelector('.nova-stock-chip.active[data-stock-filter="low"]'), lowN = +txt(chips.querySelector('[data-chip-count="low"]')).replace(/,/g, '') || 0;
    if (lowOn && lowN) { var ord = document.createElement('a'); ord.className = 'inv-order'; ord.href = purl + '#needs'; ord.textContent = 'اطلب الناقص (' + lowN + ')'; rail.appendChild(ord); }
    // INV-FILTERS: category + supplier (44px boxes like «المورد» in receiving); re-render through the active chip
    var rerender = function () { var c = document.querySelector('#novaStockChips .nova-stock-chip.active') || document.querySelector('#novaStockChips .nova-stock-chip'); if (c) c.click(); };
    var lbl = window.__invCatLbl || String;
    var grp = document.createElement('div'); grp.className = 'inv-group';
    [['التصنيف', '__invCat', window.__invCats || [], lbl], ['المورد', '__invSup', window.__invSups || [], String]].forEach(function (f) {
      var box = document.createElement('label'); box.className = 'inv-sel' + (window[f[1]] ? ' on' : '');
      box.innerHTML = '<span>' + f[0] + '</span><select aria-label="' + f[0] + '"><option value="">' + (EN ? 'All' : 'الكل') + '</option>' + f[2].map(function (x) { return '<option value="' + esc(x) + '"' + (window[f[1]] === x ? ' selected' : '') + '>' + esc(f[3](x)) + '</option>'; }).join('') + '</select>';
      box.querySelector('select').onchange = function (e) { window[f[1]] = e.target.value; rerender(); };
      grp.appendChild(box);
    });
    if (grp.children.length) { rail.appendChild(hd((function(){try{return localStorage.getItem('nova-rx-language')==='en'}catch(e){return false}})() ? 'Filters' : 'تصفية')); rail.appendChild(grp); }
    // STOCK-MGMT (Jobs batch 4 #3): filters, then «إدارة المخزون» (the same section the phone opens), then the action
    var mg = document.getElementById('novaInvMg'); if (mg) { mg.open = true; mg.firstElementChild.addEventListener('click', function (e) { e.preventDefault(); }); rail.appendChild(mg); }
    var acts = document.createElement('div'); acts.className = 'inv-acts';
    var add = document.getElementById('novaAddProductBtn'); if (add) acts.appendChild(add);
    rail.appendChild(acts);
    // receiving lives in الطلبيات: a word link (not an icon) opens «استلام» there; the quick-receive button is phone-only
    var recv = document.getElementById('novaManualReceive'), more = tb.querySelector('.nova-inv-more');
    var go = document.createElement('a'); go.className = 'inv-go-receive'; go.href = purl + '#receive'; go.textContent = EN ? 'Receive order →' : 'استلام طلبية ←';
    tb.insertBefore(go, more); if (recv) recv.classList.add('inv-hide');
    v.insertBefore(rail, v.firstChild);
    v.classList.add('nova-inv2');
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-inv-tool]'); if (b && window.novaTools) window.novaTools.open(b.getAttribute('data-inv-tool')); });
  function init() {
    var v = document.getElementById('novaPageView'); if (!v) return;
    new MutationObserver(layout).observe(v, { childList: true });
    new MutationObserver(layout).observe(document.body, { attributes: true, attributeFilter: ['data-active-page'] });
    layout();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* NX-FRAME (owner 2026-11-29) */
(function () {
  function txt(el) { return el ? el.textContent.trim() : ''; }
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function kpis(v) { var k = {}; v.querySelectorAll(':scope > .nova-kpis .nova-kpi').forEach(function (el) { k[txt(el.querySelector('small'))] = txt(el.querySelector('strong')); }); return k; }
  function sum(big, rows) {
    var h = '';
    if (big && big[1]) h += '<div class="big"><small>' + esc(big[0]) + '</small><b dir="auto">' + esc(big[1]) + '</b></div>';
    rows.forEach(function (r) { if (r[1]) h += '<div class="row"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; });
    if (!h) return null;
    var d = document.createElement('div'); d.className = 'nx-sum'; d.innerHTML = h; return d;
  }
  function list(el, itemSel) {
    if (!el) return null;
    el.classList.add('nx-list');
    el.querySelectorAll(itemSel).forEach(function (b) { b.classList.add('nx-item'); });
    return el;
  }
  function acts(nodes) {
    var d = document.createElement('div'); d.className = 'nx-acts';
    nodes.forEach(function (n) { if (n) { n.classList.add('nx-act'); d.appendChild(n); } });
    return d.children.length ? d : null;
  }
  function subTabs(v) {
    var bar = v.querySelector(':scope > .nova-subpage-bar'); if (!bar) return [null, null];
    var pills = bar.querySelector('.nova-subpills'), back = bar.querySelector('.nova-subback');
    if (pills) pills.classList.add('nx-seg');
    bar.classList.add('nx-gone');
    return [pills, back];
  }
  function jump(sections) {
    var d = document.createElement('div'); d.className = 'nx-list nx-jump';
    sections.forEach(function (s) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'nx-item'; b.textContent = s[1];
      b.addEventListener('click', function () { var el = document.querySelector(s[0]); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      d.appendChild(b);
    });
    return d.children.length ? d : null;
  }

  function T(a, e) { try { return localStorage.getItem('nova-rx-language') === 'en' ? e : a; } catch (x) { return a; } } /* REP-EN: English labels in English mode */
  function repMoney(n) { return (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ج.م'; } // NUM-03: same 1,234.50 ج.م as the summary
  function repGo(page, after) { if (window.novaSwitchPage) window.novaSwitchPage(page); if (after) setTimeout(after, 60); }
  function repGoPur(hash) { if (window.novaPurShell && innerWidth >= 801) window.novaPurShell.open(hash); else location.href = repPurl(hash); }
  function repPurl(hash) { var a = document.querySelector('a[href*="purchases"]'); return (a ? a.getAttribute('href').split('#')[0] : '/purchases') + hash; }
  function repChart(v) {
    if (v.querySelector(':scope > #novaRepHours') || !window.novaSales || !v.querySelector(':scope > #novaKpiPeriod')) return;
    // PER-ONE: drawn from the same range as the numbers (repRange), archived invoices included (was list(): recent only)
    var per = window.__novaRepPeriod || 'day', now = new Date(), sod = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    var day0 = function (iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : NaN; };
    var rr = repRange(), f0 = day0(rr[0]), t0 = day0(rr[1]); if (isNaN(t0)) t0 = sod; if (isNaN(f0)) return;
    var hourly = f0 === t0, b = [], lab = [], i, from = f0, n, end = new Date(new Date(t0).setDate(new Date(t0).getDate() + 1)).getTime();
    var h0 = 8; /* FIX-ALL (Ive #7): the hour axis starts at 8 but stretches back to the earliest sale — a 02:59 sale was invisible */
    if (hourly) { /* bars are built after the list is read, below */ }
    else { n = Math.round((t0 - f0) / 864e5) + 1; if (n > 62) return; for (i = 0; i < n; i++) { var dd = new Date(f0); dd.setDate(dd.getDate() + i); b.push(0); lab.push(dd.getDate()); } }
    var list = []; try { list = (window.novaSales.uiList ? window.novaSales.uiList(from) : window.novaSales.list()) || []; } catch (e) {}
    if (hourly) {
      list.forEach(function (x) { var t = Date.parse(x.at); if (t >= from && t < end) h0 = Math.min(h0, new Date(t).getHours()); });
      for (i = h0; i < 24; i++) { b.push(0); lab.push(i); }
    }
    list.forEach(function (x) {
      var t = Date.parse(x.at); if (!(t >= from && t < end)) return;
      var k = hourly ? new Date(t).getHours() - h0 : Math.round((new Date(new Date(t).setHours(0, 0, 0, 0)).getTime() - from) / 864e5);
      if (k >= 0 && k < b.length) b[k] += Number(x.total) || 0;
    });
    var mx = Math.max.apply(null, b), nowK = hourly ? (f0 === sod ? now.getHours() - h0 : -1) : (t0 === sod ? b.length - 1 : -1);
    var d = document.createElement('section'); d.id = 'novaRepHours'; d.className = 'rep-card';
    d.innerHTML = '<div class="rep-h">' + (hourly ? T('المبيعات بالساعة', 'Sales by hour') : T('المبيعات باليوم', 'Sales by day')) + '</div><div class="rep-bars" role="img" aria-label="' + (hourly ? T('المبيعات بالساعة', 'Sales by hour') : T('المبيعات باليوم', 'Sales by day')) + '">'
      + b.map(function (x, k) { return '<i title="' + lab[k] + (hourly ? ':00' : '') + ' — ' + repMoney(x) + '" class="' + (k === nowK ? 'now' : '') + '" style="height:' + (mx > 0 ? Math.max(x > 0 ? 4 : 0, Math.round(x / mx * 100)) : 0) + '%"></i>'; }).join('')
      + '</div><div class="rep-ax"><span>' + ax(lab[0]) + '</span><span>' + ax(lab[Math.floor(lab.length / 2)]) + '</span><span>' + ax(lab[lab.length - 1]) + '</span></div>';
    /* Ive re-check: 12-hour labels with ص/م on every hour label (was «2 ص · 13 · 23 م», 24-hour mixed with ص/م) */
    function ax(x) { return hourly ? ((x % 12) || 12) + (x < 12 ? T(' ص', ' am') : T(' م', ' pm')) : x; }
    var k0 = v.querySelector(':scope > #novaKpiPeriod'); k0.after(d);
  }
  function repFill(v) {
    repChart(v);
    var bt = v.querySelector(':scope > .nova-rep-bento'), kt = v.querySelector(':scope > #novaKpiTotals');
    if (bt && kt && (kt.compareDocumentPosition(bt) & 4)) bt.after(kt);
    repShare(v);
    var D = window.novaOwnerDash; if (!D || typeof D.compute !== 'function' || v.querySelector(':scope > #novaRepActs')) return;
    var d; try { d = D.compute(Date.now()); } catch (e) { return; }
    var rows = [];
    if (d.lowStock && d.lowStock.available && d.lowStock.count > 0) rows.push(['warn', d.lowStock.count + T(' صنف تحت الحد الأدنى', ' items below minimum') + (d.lowStock.outOfStock ? ' (' + d.lowStock.outOfStock + T(' رصيدهم صفر)', ' out of stock)') : ''), T('اطلبها', 'Order'), function () { repGoPur('#needs'); }]);
    if (d.expiring && d.expiring.available && d.expiring.expiredCount > 0) rows.push(['bad', d.expiring.expiredCount + T(' صنف منتهي الصلاحية في المخزن', ' expired items in stock'), T('شوفهم', 'View'), function () { repGo('products', function () { var c = document.querySelector('[data-stock-filter=near]'); if (c) c.click(); }); }]);
    else if (d.expiring && d.expiring.available && d.expiring.count > 0) rows.push(['warn', d.expiring.count + T(' تشغيلة قربت تنتهي (', ' batches expiring soon (') + repMoney(d.expiring.valueAtCost) + ')', T('شوفهم', 'View'), function () { repGo('products', function () { var c = document.querySelector('[data-stock-filter=near]'); if (c) c.click(); }); }]);
    if (d.credit && d.credit.available && d.credit.overdue > 0) rows.push(['bad', T('مديونيات متأخرة ', 'Overdue credit ') + repMoney(d.credit.overdue), T('العملاء', 'Customers'), function () { repGo('customers'); }]);
    if (d.shiftDiffToday !== null && d.shiftDiffToday !== undefined && Math.abs(d.shiftDiffToday) >= 0.01) rows.push(['warn', T('فرق تقفيل الوردية النهارده ', 'Shift close difference today ') + repMoney(d.shiftDiffToday), T('الوردية', 'Shift'), function () { if (window.novaSwitchPage) window.novaSwitchPage('reports', 'shift'); }]);
    if (d.backup && (!d.backup.available || d.backup.isRed)) rows.push(['bad', window.__nxBk ? window.__nxBk().text : d.backup.available ? T('آخر نسخة احتياطية أقدم من 24 ساعة (الحد المقبول)', 'Last backup is older than 24 h (the limit)') : T('مفيش نسخة احتياطية متسجلة — المطلوب كل 24 ساعة', 'No backup recorded — one is needed every 24 h'), T('اعمل نسخة', 'Back up'), function () { var t = document.querySelector('.nova-tab[data-page="settings"]'); if (t) t.click(); var n = 0; (function sec() { var b = document.querySelector('[data-set-sec="backup"]'); if (b) b.click(); else if (++n < 30) setTimeout(sec, 100); })(); }]);   // SET-SPLIT: backup has its own section
    var a = document.createElement('section'); a.id = 'novaRepActs'; a.className = 'rep-card';
    a.innerHTML = '<div class="rep-h">' + T('محتاج متابعة', 'To do') + '</div>';
    if (!rows.length) rows.push(['ok', T('كله تمام — مفيش حاجة محتاجة تصرف دلوقتي', 'All good — nothing needs action now'), '', null]);
    if (window.__nxBk && window.__nxBk().has && !window.__nxBk().old) rows.push(['ok', window.__nxBk().text, '', null]);
    rows.forEach(function (r) {
      var row = document.createElement('div'); row.className = 'rep-act'; row.dataset.state = r[0];
      var t = document.createElement('span'); t.className = 'rep-act-t'; t.textContent = r[1]; row.appendChild(t);
      if (r[3]) { var b = document.createElement('button'); b.type = 'button'; b.className = 'rep-act-go'; b.textContent = r[2] + ' ←'; b.addEventListener('click', r[3]); row.appendChild(b); }
      a.appendChild(row);
    });
    var m = document.createElement('section'); m.id = 'novaRepMoney'; m.className = 'rep-money';
    var cards = [
      [T('المتوقع في الدرج', 'Expected in drawer'), d.cashDrawer && d.cashDrawer.available ? repMoney(d.cashDrawer.expected) : '—', d.cashDrawer && d.cashDrawer.available ? T('مبيعات نقدي ', 'Cash sales ') + repMoney(d.cashDrawer.cashSales) + T(' · مصروفات وسداد ', ' · Paid out ') + repMoney(d.cashDrawer.cashOuts) + (d.cashDrawer.vaultOut > 0 ? T(' · توريد خزنة ', ' · To vault ') + repMoney(d.cashDrawer.vaultOut) : '') : '', '', null],
      [T('الآجل برا', 'Credit outstanding'), d.credit && d.credit.available ? repMoney(d.credit.totalOutstanding) : '—', d.credit && d.credit.overdue > 0 ? T('متأخر ', 'Overdue ') + repMoney(d.credit.overdue) : T('مفيش متأخرات', 'No overdue'), T('العملاء', 'Customers'), function () { repGo('customers'); }],
      [T('مستحقات الموردين', 'Supplier dues'), d.supplierDues && d.supplierDues.available ? repMoney(d.supplierDues.total) : '—', T('فواتير مفتوحة', 'Open invoices'), T('حسابات الموردين', 'Supplier accounts'), function () { var b = document.querySelector('.rep-secs [data-rsec="sup"]'); if (b) b.click(); else if (window.novaTools) window.novaTools.open('novaSupplierAccountsSection'); }]
    ];
    cards.forEach(function (c) {
      var el = document.createElement('div'); el.className = 'rep-card rep-mc';
      el.innerHTML = '<small></small><b dir="auto"></b><span></span>';
      el.children[0].textContent = c[0]; el.children[1].textContent = c[1]; el.children[2].textContent = c[2];
      if (c[4]) { var b = document.createElement('button'); b.type = 'button'; b.className = 'rep-act-go'; b.textContent = c[3] + ' ←'; b.addEventListener('click', c[4]); el.appendChild(b); }
      m.appendChild(el);
    });
    var anchor = v.querySelector(':scope > #novaRepHours') || v.querySelector(':scope > #novaKpiPeriod') || v.querySelector(':scope > #novaRepEmpty');
    if (anchor) { anchor.after(a); a.after(m); } else { v.appendChild(a); v.appendChild(m); }
    repShare(v);
  }

  var REP_SEC_ICO = { sum: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>', sales: '<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>', profit: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>', money: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M16 14.5h2"/>',
    /* ACCT-01 (owner 2026-12-01 «اعمل كله»): the money tools live here as sections of «الحسابات» */
    exp: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>', sup: '<path d="M3 7h11v10H3zM14 10h4l3 3v4h-7"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>', inc: '<path d="M5 3h14v18H5z"/><path d="M8 8h8M8 12h8M8 16h5"/>', swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>' };
  var REP_ICO_CAL = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
  var REP_ICO_SHARE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
  function repIso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function repRange() {
    var per = window.__novaRepPeriod || 'day', n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate());
    if (per === 'yesterday') { var y = new Date(t.getTime() - 864e5); return [repIso(y), repIso(y)]; }
    if (per === 'week') return [repIso(new Date(t.getTime() - 6 * 864e5)), repIso(t)];
    if (per === 'month') return [repIso(new Date(n.getFullYear(), n.getMonth(), 1)), repIso(t)];
    if (per === 'custom') return [window.__novaRepFrom || '', window.__novaRepTo || ''];
    if (per === 'sinceclose') { var lc = 0; try { var a = JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1') || '[]'); lc = a.length ? Number(a[a.length - 1].at) || 0 : 0; } catch (e) {} return [lc ? repIso(new Date(lc)) : '', repIso(t)]; }
    return [repIso(t), repIso(t)];
  }
  function repDm(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? (+m[3]) + '/' + (+m[2]) : ''; }
  function repPerLabel() {
    var per = window.__novaRepPeriod || 'day';
    if (per === 'custom') { var r = repRange(); return r[0] && r[1] ? (r[0] === r[1] ? T('يوم ', 'Day ') + repDm(r[0]) : T('من ', 'From ') + repDm(r[0]) + T(' إلى ', ' to ') + repDm(r[1])) : r[0] ? T('من ', 'From ') + repDm(r[0]) : r[1] ? T('لحد ', 'Until ') + repDm(r[1]) : T('كل المدة', 'All time'); }
    return { day: T('اليوم', 'Today'), yesterday: T('أمس', 'Yesterday'), sinceclose: T('من آخر إقفال', 'Since last close'), week: T('آخر 7 أيام', 'Last 7 days'), month: T('الشهر', 'Month') }[per] || T('اليوم', 'Today');
  }

  function perRangeBtn(on, label, range, onApply) {
    var wrap = document.createElement('div'); wrap.className = 'rep-per';
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'rep-pill rep-per-btn' + (on ? ' active' : ''); btn.setAttribute('aria-haspopup', 'true'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-pressed', String(!!on));
    btn.innerHTML = REP_ICO_CAL + '<span></span>'; var dmy = function (x) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(x || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }; // R125 (Nova 4): the full words «اختار تاريخ», or the chosen days as يوم/شهر/سنة
    btn.querySelector('span').textContent = on && range[0] ? (range[0] === range[1] || !range[1] ? dmy(range[0]) : dmy(range[0]) + ' – ' + dmy(range[1])) : T('اختار تاريخ', 'Pick a date');
    btn.setAttribute('aria-label', on ? label : T('اختار تاريخ', 'Pick a date'));
    var pop = document.createElement('div'); pop.className = 'rep-per-pop'; pop.hidden = true; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', T('اختار المدة', 'Choose the period'));
    var rng = document.createElement('div'); rng.className = 'rep-per-range';
    /* R125 (Nova 4): day/month/year typed in the order the screen reads (the browser's own date box follows the browser language: 12/25/2026) */
    rng.innerHTML = ['from', 'to'].map(function (k) { return '<label><span>' + (k === 'from' ? T('من', 'From') : T('إلى', 'To')) + '</span><input type="text" inputmode="numeric" autocomplete="off" dir="ltr" maxlength="10" placeholder="' + T('يوم/شهر/سنة', 'dd/mm/yyyy') + '" data-rep-' + k + '></label>'; }).join('');
    var fi = rng.querySelector('[data-rep-from]'), ti = rng.querySelector('[data-rep-to]'), today = repIso(new Date());
    var toDmy = function (iso) { return dmy(iso); };
    /* R126 (Nova 6): any known way of writing a day is understood (2026-12-01 · 1/12/2026 · 01-12-2026 · 01122026 · 20261201 · Arabic digits); anything else gets a plain Arabic message on the field */
    var parseDay = function (raw) {
      var v = String(raw || '').replace(/[٠-٩]/g, function (x) { return x.charCodeAt(0) - 0x660; }).replace(/[۰-۹]/g, function (x) { return x.charCodeAt(0) - 0x6f0; }).trim(), y, m, d, mm;
      if ((mm = /^(\d{4})[-\/. ](\d{1,2})[-\/. ](\d{1,2})$/.exec(v))) { y = +mm[1]; m = +mm[2]; d = +mm[3]; }
      else if ((mm = /^(\d{1,2})[-\/. ](\d{1,2})[-\/. ](\d{4})$/.exec(v))) { d = +mm[1]; m = +mm[2]; y = +mm[3]; }
      else if ((mm = /^(\d{8})$/.exec(v))) { var a = +v.slice(0, 4), mid = +v.slice(4, 6); if (a >= 1900 && a <= 2100 && mid >= 1 && mid <= 12) { y = a; m = mid; d = +v.slice(6); } else { d = +v.slice(0, 2); m = +v.slice(2, 4); y = +v.slice(4); } }
      else return { err: T('اكتب التاريخ يوم/شهر/سنة، مثال 25/12/2026', 'Write the date as day/month/year, e.g. 25/12/2026') };
      var dt = new Date(y, m - 1, d);
      if (m < 1 || m > 12 || d < 1 || d > 31 || dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return { err: T('التاريخ ده مش موجود — الشهر من 1 لـ 12 واليوم على قد الشهر', 'That date does not exist — month 1-12, day within the month') };
      var iso = y + '-' + ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2);
      if (iso > today) return { err: T('التاريخ ده لسه ما جاش — اختار يوم لحد النهارده', 'That day has not come yet — pick a day up to today') };
      return { iso: iso };
    };
    var msg = document.createElement('span'); msg.className = 'rep-per-err'; msg.setAttribute('role', 'alert'); msg.hidden = true;
    var fail = function (el, text) { el.setAttribute('aria-invalid', 'true'); msg.textContent = text; msg.hidden = false; try { el.focus(); el.select(); } catch (e) {} };
    var clearErr = function () { fi.removeAttribute('aria-invalid'); ti.removeAttribute('aria-invalid'); msg.hidden = true; msg.textContent = ''; };
    [fi, ti].forEach(function (el) {
      el.addEventListener('paste', function (e) { var cd = e.clipboardData, raw = cd ? cd.getData('text') : ''; if (!raw) return; e.preventDefault(); var r = parseDay(raw); el.value = r.iso ? toDmy(r.iso) : raw.trim().slice(0, 10); clearErr(); if (r.err) fail(el, r.err); });
      el.addEventListener('input', function () { clearErr(); var v = el.value; if (/^\d{4}[^\d]/.test(v) || /[^\d\/]/.test(v)) return; var d = v.replace(/\D/g, '').slice(0, 8); el.value = d.length > 4 ? d.slice(0, 2) + '/' + d.slice(2, 4) + '/' + d.slice(4) : d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; });
    });
    fi.value = toDmy(range[0] || today); ti.value = toDmy(range[1] || today);
    var ok = document.createElement('button'); ok.type = 'button'; ok.className = 'btn btn-primary rep-per-ok'; ok.textContent = T('اعرض', 'Show');
    ok.addEventListener('click', function () { clearErr(); var rf = parseDay(fi.value); if (rf.err) { fail(fi, T('«من»: ', 'From: ') + rf.err); return; } var rt = ti.value.trim() ? parseDay(ti.value) : rf; if (rt.err) { fail(ti, T('«إلى»: ', 'To: ') + rt.err); return; } if (rf.iso > rt.iso) { fail(ti, T('«من» بعد «إلى» — صحّح التاريخين', '«From» is after «To» — fix the two days')); return; } close(); onApply(rf.iso, rt.iso); });
    pop.appendChild(rng); pop.appendChild(ok); pop.appendChild(msg);
    function close() { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', esc, true); }
    function outside(e) { if (!wrap.contains(e.target)) close(); }
    function esc(e) { if (e.key === 'Escape') { close(); btn.focus(); } else if (e.key === 'Enter' && pop.contains(e.target)) { e.preventDefault(); ok.click(); } }
    btn.addEventListener('click', function () {
      if (!pop.hidden) { close(); return; }
      pop.hidden = false; btn.setAttribute('aria-expanded', 'true'); setTimeout(function () { try { fi.focus(); } catch (e) {} }, 0);
      document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', esc, true);
    });
    wrap.appendChild(btn); wrap.appendChild(pop);
    return wrap;
  }
  window.novaPerRangeBtn = perRangeBtn;

  (function () { var last = ''; new MutationObserver(function () { var p = document.body.dataset.activePage || ''; if (p && p !== last) { if (last === 'reports' && p !== 'reports') { window.__novaRepPeriod = 'day'; window.__novaRepFrom = window.__novaRepTo = ''; } last = p; } }).observe(document.body, { attributes: true, attributeFilter: ['data-active-page'] }); })();
  window.novaRepRange = function () { return document.querySelector('#novaPageView.nx-rep') ? repRange() : null; };
  var REP_SHARE = [['#novaRepHours', T('المبيعات بالساعة', 'Sales by hour')], ['#novaPayBreakdown', T('طرق الدفع', 'Payment methods')], ['#novaRetReasons', T('أسباب المرتجعات', 'Return reasons')],
    ['#novaTopSellers', T('الأكثر مبيعًا', 'Top sellers')], ['#novaKpiTotals', T('الإجمالي على الجهاز', 'Device totals')], ['#novaProfitSlow', T('الربح والأصناف الراكدة', 'Profit & idle items')], ['#novaRepMoney', T('الفلوس والموردين', 'Cash & suppliers')]];
  function repT(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function repRows(card) {
    var rows = [], tb = card.querySelector('table');
    if (tb && card.offsetParent !== null) {
      var vis = [].slice.call(card.querySelectorAll('table')).filter(function (t) { return t.offsetParent !== null; });
      (vis.length ? vis : [tb]).forEach(function (t) { t.querySelectorAll('tr').forEach(function (tr) { rows.push([].map.call(tr.children, repT)); }); rows.push([]); });
      return rows;
    }
    var k = card.querySelectorAll('.nova-kpi');
    if (k.length) { k.forEach(function (e) { rows.push([repT(e.querySelector('small')), repT(e.querySelector('strong')), repT(e.querySelector('.nova-kpi-delta'))]); }); return rows; }
    var m = card.querySelectorAll('.rep-mc');
    if (m.length) { m.forEach(function (e) { rows.push([repT(e.querySelector('small')), repT(e.querySelector('b')), repT(e.querySelector('span'))]); }); return rows; }
    var bars = card.querySelectorAll('.rep-bars i');
    if (bars.length) { bars.forEach(function (i) { var p = (i.getAttribute('title') || '').split(' — '); rows.push([p[0], p[1] || '']); }); return rows; }
    var tops = card.querySelectorAll('[data-top-row]');
    if (tops.length) { rows.push(['الصنف', 'الكمية', 'الإيراد']); tops.forEach(function (e) { rows.push([e.getAttribute('data-top-row'), Number(e.getAttribute('data-qty')), Number(e.getAttribute('data-revenue'))]); }); return rows; }
    card.querySelectorAll(':scope > div:not(.nova-panel-title):not(.rep-share)').forEach(function (e) { var c = [].map.call(e.children, repT).filter(Boolean); if (c.length) rows.push(c); });
    return rows;
  }
  function repCell(v) {
    var s = v == null ? '' : typeof v === 'number' ? (isFinite(v) ? String(v) : '') : String(v);
    if (typeof v !== 'number' && /^\s*[=+\-@]|^[\t\r\n]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function repAllowed() { return !window.novaAuthUI || typeof window.novaAuthUI.allow !== 'function' || window.novaAuthUI.allow('data.export'); }
  function repExcel(card, title) {
    if (!repAllowed()) return;
    var r = repRange(), rows = [[title], ['الفترة', repPerLabel()], []].concat(repRows(card));
    var csv = '﻿' + rows.map(function (row) { return row.map(repCell).join(','); }).join('\r\n');
    var a = document.createElement('a'), url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.href = url; a.download = 'nova-' + (card.id || 'report').replace(/^nova/, '').toLowerCase() + '-' + (r[0] || 'all') + (r[1] && r[1] !== r[0] ? '_' + r[1] : '') + '.csv';
    a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  function repPdf(card, title) {
    var box = document.createElement('div'); box.id = 'novaRepPrint'; box.dir = 'rtl';
    var name = repT(document.querySelector('.nova-nav-brand .pharmacy-banner-copy strong')) || 'NOVA Rx';
    var h = document.createElement('div'); h.className = 'rep-pr-head';
    h.innerHTML = '<b></b><span></span>'; h.children[0].textContent = title; h.children[1].textContent = name + ' — ' + repPerLabel() + ' — اتطبع ' + new Date().toLocaleString('ar-EG');
    var c = card.cloneNode(true); c.querySelectorAll('.rep-share,button').forEach(function (b) { b.remove(); }); c.removeAttribute('id');
    box.appendChild(h); box.appendChild(c); document.body.appendChild(box);
    document.documentElement.classList.add('rep-printing');
    var done = function () { document.documentElement.classList.remove('rep-printing'); box.remove(); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(function () { try { window.print(); } catch (e) {} setTimeout(function () { if (document.getElementById('novaRepPrint')) done(); }, 1500); }, 50);
  }
  function repShare(v) {
    REP_SHARE.forEach(function (s) {
      var card = v.querySelector(':scope > ' + s[0]) || v.querySelector(':scope > .nova-rep-bento > ' + s[0]);
      if (!card || card.querySelector(':scope > .rep-share')) return;
      var w = document.createElement('div'); w.className = 'rep-share';
      var b = document.createElement('button'); b.type = 'button'; b.className = 'rep-share-btn'; b.title = T('مشاركة / تصدير', 'Share / export'); b.setAttribute('aria-label', T('مشاركة ', 'Share ') + s[1]); b.setAttribute('aria-haspopup', 'true'); b.innerHTML = REP_ICO_SHARE;
      var m = document.createElement('div'); m.className = 'rep-share-pop'; m.hidden = true;
      [['PDF', 'pdf'], ['Excel', 'xls']].forEach(function (o) {
        var x = document.createElement('button'); x.type = 'button'; x.dataset.repShare = o[1]; x.textContent = o[0];
        x.addEventListener('click', function () { m.hidden = true; if (o[1] === 'pdf') repPdf(card, s[1]); else repExcel(card, s[1]); });
        m.appendChild(x);
      });
      function off(e) { if (!w.contains(e.target)) { m.hidden = true; document.removeEventListener('pointerdown', off, true); } }
      b.addEventListener('click', function () { m.hidden = !m.hidden; if (!m.hidden) document.addEventListener('pointerdown', off, true); });
      w.appendChild(b); w.appendChild(m); card.appendChild(w);
    });
  }

  /* SHIFT-RAIL (Jobs b4 #1) */
  function shiftRail() {
    var pn = document.getElementById('novaShiftClose'), bd = document.getElementById('novaShiftDo'); if (!pn || !bd) return null;
    var on = pn.dataset.shiftState === 'open', at = 0, P = window.novaPerms, d = function (c, h) { var e = document.createElement('div'); e.className = c; e.innerHTML = h; return e; };
    try { at = +JSON.parse(localStorage.getItem('nova-rx-shift-v1')).openedAt || 0; } catch (e) {}
    var row = function (k, a, e) { return '<button type="button" class="nx-item" ' + k + '>' + T(a, e) + '</button>'; };
    var ob = document.getElementById('novaShiftOpenBtn'); if (ob) ob.remove();
    var a = d('nx-acts', on ? '' : '<button type="button" id="novaShiftOpenBtn" class="btn btn-primary" onclick="novaLazy.load().then(()=>novaShiftOpen.openDialog())">' + T('افتح الوردية', 'Open shift') + '</button>'), nw = document.getElementById('novaShiftOpenNew'); if (on || nw) a.replaceChildren(on ? bd : nw);
    var l = d('nx-list', (on ? row('id="novaShiftExpGo"', 'أضف مصروف', 'Add expense') : '')
      + (!P || !P.can || P.can('reports.view') ? row('data-tool-go="novaStaffStatsCard"', 'الحضور ومبيعات الموظفين', 'Attendance & staff sales') : ''));
    /* SHIFT-BACK (owner 2026-12-07): on wide screens «الوردية» is the first entry of الحسابات, so its rail leads back there
       (only for a role that sees «الحسابات»; 525 CSS hides it below 1200 where «الوردية» is its own tab) */
    /* review: a role without reports.view lands back on the shift page from #reports (dead click), and roles can change after
       the rail is built → one listener re-checks every back row on 'nova-nav-roles' */
    var canBack = function () { var t = document.querySelector('.nova-nav .nova-tab[data-page="reports"]'), Q = window.novaPerms; return !!t && !t.hidden && (!Q || !Q.can || Q.can('reports.view')); };
    if (!window.__nxShiftBackL) { window.__nxShiftBackL = 1; window.addEventListener('nova-nav-roles', function () { var ok = canBack(); document.querySelectorAll('.nx-shift-back').forEach(function (e) { e.hidden = !ok; }); }); }
    var bk = null;
    { bk = d('nx-list nx-shift-back','<button type="button" class="nx-item" data-shift-back><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg><span></span></button>'); bk.querySelector('span').textContent = T('الحسابات', 'Accounts'); bk.firstChild.addEventListener('click', function () { if (window.novaSwitchPage) window.novaSwitchPage('reports'); }); bk.hidden = !canBack(); }
    return { rail: [bk, d('nx-sum', '<div class="big"><small>' + T('الوردية', 'Shift') + '</small><b><span class="sh-o">' + T('مفتوحة', 'Open') + '</span><span class="sh-c">' + T('مقفولة', 'Closed') + '</span></b></div>'
      + (on && at ? '<div class="row sh-o"><span>' + T('من', 'Since') + '</span><b>' + new Date(at).toTimeString().slice(0, 5) + '</b></div>' : '') + (on && window.__novaRepData && isFinite(window.__novaRepData.expected) ? '<div class="row sh-o"><span>' + T('المتوقع في الدرج', 'Expected drawer') + '</span><b dir="ltr">' + repMoney(window.__novaRepData.expected) + '</b></div>' : '')),
      l.children.length ? l : null, a] };
  }
  var PAGES = {
    /* RCV-RAIL (2026-12-06): «الطلبيات» gets the same frame as every other p */
    receiving: function (v) {
      var root = v.querySelector(':scope > .rcv'); if (!root || root.classList.contains('rcv-ws')) return null;
      var hdr = root.querySelector(':scope > .rcv-head'), ks = root.querySelectorAll(':scope > .rcv-kpis .rcv-kpi');
      if (!hdr || ks.length < 3) return null;
      var kv = function (i) { var k = ks[i]; return [txt(k.querySelector('small')), txt(k.querySelector('strong')), txt(k.querySelector('span'))]; };
      var a = kv(2), b = kv(0), c = kv(1);
      var s = sum([a[0], a[1]], [[T('فواتير الشهر', 'Invoices this month'), a[2].replace(/[^0-9,]/g, '')], [b[0], b[1]], [c[0], c[1]]]);
      var proxy = function (sel, cls) {
        var src = hdr.querySelector(sel); if (!src) return null;
        var x = document.createElement('button'); x.type = 'button'; x.className = cls; x.innerHTML = src.innerHTML;
        x.addEventListener('click', function () { var o = v.querySelector('.rcv-head ' + sel); if (o) o.click(); });
        return x;
      };
      var l = document.createElement('div'); l.className = 'nx-list';
      /* «مرتجع للمورد» is mounted into .rcv-actions later by app/552-supplier-returns.js, so this row is always built and
         clicks whatever [data-sret-open] is there at click time */
      var ret = document.createElement('button'); ret.type = 'button'; ret.className = 'nx-item'; ret.textContent = T('مرتجع للمورد', 'Supplier return');
      ret.addEventListener('click', function () { var s = window.novaSupplierReturns; if (s && s.open) { s.open(); return; } var o = v.querySelector('[data-sret-open]'); if (o) o.click(); });
      [proxy('[data-rcv=photo]', 'nx-item'), ret].forEach(function (x) { if (x) l.appendChild(x); });
      hdr.classList.add('nx-gone'); root.querySelector(':scope > .rcv-kpis').classList.add('nx-gone');
      return { rail: [s, l.children.length ? l : null, acts([proxy('[data-rcv=new]', 'btn btn-primary')])] };
    },
    customers: function (v) {
      var hdr = v.querySelector(':scope > .nova-page-header'), chips = document.getElementById('novaCustChips');
      if (!hdr || !chips || !hdr.querySelector('#novaFilter')) return null;
      var st = subTabs(v), k = kpis(v);
      v.classList.add('nx-kpis-moved');
      var rq = document.createElement('div'), h = document.createElement('h3'); rq.className = 'nx-list'; h.className = 'nx-rail-h'; h.textContent = T('تصفية', 'Filters');
      rq.appendChild(document.getElementById('novaCustReqGo')).className = 'nx-item';   /* Jobs b4 #4: a plain row (a link, not a filter), green «إضافة عميل» alone at the bottom */
      return { top: hdr, rail: [st[0], sum(['إجمالي المديونية', k['إجمالي المديونية']], window.__nxSumRows||[]), h, list(chips, '.nova-stock-chip'), rq, acts([document.getElementById('novaCustAdd'), st[1]])], fill: v.querySelector(':scope > .nova-panel') };
    },
    invoices: function (v) {
      var hdr = v.querySelector(':scope > .nova-page-header'), form = document.getElementById('novaInvoiceSearch');
      if (!hdr || !form) return null;
      var st = subTabs(v), per = list(v.querySelector(':scope > .nova-inv-per'), '.chip'), more = hdr.querySelector('.nova-kebab');
      form.classList.add('nx-top-search');
      if (more) { more.classList.add('nx-tool-more'); var mS = more.querySelector('summary'); if (mS && /^\s*[⋯…]+\s*$/.test(mS.textContent)) mS.textContent = T('المزيد', 'More'); }
      hdr.classList.add('nx-gone');
      if (per) per.querySelectorAll('[aria-pressed=true]').forEach(function (b) { b.classList.add('active'); });
      var h = document.createElement('h3'); h.className = 'nx-rail-h'; h.textContent = T('الفترة', 'Period');
      /* RCV-RAIL batch: the «فواتير محفوظة» count moves into the rail like «إجمالي المديونية» on customers */
      var k = kpis(v), kk = Object.keys(k)[0], s = kk ? sum([kk, k[kk]], []) : null; if (s) v.classList.add('nx-kpis-moved');
      return { rail: [st[0], s, per && h, per, acts([more, st[1]])] };
    },
    tools: function (v) {
      var hdr = v.querySelector(':scope > .nova-page-header'), cats = document.getElementById('novaToolsCats');
      if (!hdr || !cats || !document.getElementById('novaToolsSearch')) return null;
      return { top: hdr, rail: [list(cats, '.nth-cat')] };
    },
    reports: function (v) {
      /* REP-C (owner 2026-11-29) */
      var nv = document.body.dataset.novaView; if (nv) return nv === 'shift' && innerWidth > 800 ? shiftRail() : null;
      var bar = v.querySelector(':scope > .nova-rep-bar'), seg = bar && bar.querySelector('.nova-rep-seg');
      if (!seg && !document.getElementById('novaRepEmpty')) return null;
      var hdr = v.querySelector(':scope > .nova-page-header'); if (hdr) hdr.classList.add('nx-gone');
      var print = document.getElementById('novaPrintDay');
      var h = document.createElement('h3'); h.className = 'nx-rail-h'; h.textContent = 'الفترة';
      var h2 = document.createElement('h3'); h2.className = 'nx-rail-h'; h2.textContent = 'الأقسام';
      var cur = window.__novaRepSec === 'export' ? 'sales' : (window.__novaRepSec || 'sum');
      var secs = document.createElement('div'); secs.className = 'nx-list rep-secs';
      [['grp', 'الأداء والمبيعات', 'Performance & sales'], ['sum', 'الملخص', 'Summary'], ['sales', 'المبيعات', 'Sales'], ['profit', 'الربح والراكد', 'Profit & idle'], ['inc', 'قائمة الدخل', 'Income statement'], ['grp', 'الخزنة والالتزامات', 'Cash & obligations'], ['money', 'الفلوس', 'Cash'], ['exp', 'المصروفات', 'Expenses'], ['sup', 'الموردين', 'Suppliers'], ['swap', 'الاستلاف والتبديل', 'Pharmacy swaps']].forEach(function (s) {
        if (s[0] === 'grp') { var gd = document.createElement('div'); gd.className = 'rep-grp'; gd.textContent = T(s[1], s[2]); secs.appendChild(gd); return; }
        var b = document.createElement('button'); b.type = 'button'; b.className = 'nx-item' + (s[0] === cur ? ' active' : ''); b.dataset.rsec = s[0]; b.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + REP_SEC_ICO[s[0]] + '</svg><span></span>'; b.lastChild.textContent = T(s[1], s[2]);
        b.setAttribute('aria-pressed', String(s[0] === cur));
        b.addEventListener('click', function () {
          window.__novaRepSec = s[0]; v.dataset.rsec = s[0];
          secs.querySelectorAll('button').forEach(function (x) { var on = x === b; x.classList.toggle('active', on); x.setAttribute('aria-pressed', String(on)); });
          try { window.dispatchEvent(new Event('nova-rsec-change')); } catch (e) {}
          try { v.scrollTop = 0; window.scrollTo(0, 0); } catch (e) {}
        });
        secs.appendChild(b);
      });
      v.dataset.rsec = cur; v.classList.add('nx-rep');
      /* SALE-CLEAN (owner 2026-12-07): «الوردية» left the top bar on wide screens; it is the first entry here (525 CSS shows it
         only there). It opens the same shift page as the hidden tab, so permissions stay the tab's (hidden tab = no entry). */
      var shTab = document.querySelector('.nova-nav .nova-tab[data-page="shift"]');
      if (shTab) {
        var shb = document.createElement('button'); shb.type = 'button'; shb.className = 'nx-item nx-rep-shift'; shb.hidden = shTab.hidden;
        /* review #4: roles can change after the rail is built */
        window.addEventListener('nova-nav-roles', function () { var t = document.querySelector('.nova-nav .nova-tab[data-page="shift"]'); shb.hidden = !t || t.hidden; });
        shb.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span></span>';
        shb.lastChild.textContent = T('الوردية', 'Shift');
        shb.addEventListener('click', function () { var t = document.querySelector('.nova-nav .nova-tab[data-page="shift"]'); if (t) t.click(); });
        secs.insertBefore(shb, secs.firstChild);
      }
      /* SALE-BAR (owner 2026-12-08 «خلي الفواتير والعملاء في الحسابات»): «الفو */
      [['btnSaleInvoices', 'الفواتير والمرتجعات', 'Invoices & returns'], ['', 'العملاء والمديونيات', 'Customers & debts']].forEach(function (e, i) {
        var src = e[0] ? document.getElementById(e[0]) : null; if (e[0] && !src) return;
        var xb = document.createElement('button'); xb.type = 'button'; xb.className = 'nx-item nx-rep-link'; xb.hidden = !!src && src.hidden;
        xb.innerHTML = (src ? (src.querySelector('svg') ? src.querySelector('svg').outerHTML : '') : '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>') + '<span></span>';
        xb.lastChild.textContent = T(e[1], e[2]);
        if (src) window.addEventListener('nova-nav-roles', function () { xb.hidden = src.hidden; });
        xb.addEventListener('click', function () { if (!src) { window.novaSwitchPage('customers'); return; } var t = document.getElementById(e[0]); if (t) t.click(); });
        secs.insertBefore(xb, secs.querySelector('.rep-grp'));
      });
      repFill(v);
      // REP-DASH (owner 2026-11-29, like his pharmacy dashboard): period pills on the first line of the page, «…» opens the
      // other periods + custom range; the rail keeps the four sections and the green print button.
      if (seg) {
        var top = document.createElement('div'); top.className = 'rep-top'; top.setAttribute('role', 'group'); top.setAttribute('aria-label', T('الفترة', 'Period'));
        var perNow = window.__novaRepPeriod || 'day';
        [['day', T('اليوم', 'Today')], ['month', T('الشهر', 'Month')]].forEach(function (p) {
          var pb = document.createElement('button'); pb.type = 'button'; pb.className = 'rep-pill' + (perNow === p[0] ? ' active' : ''); pb.textContent = p[1];
          pb.setAttribute('aria-pressed', String(perNow === p[0]));
          pb.addEventListener('click', function () { var t = seg.querySelector('[data-rep-period=' + p[0] + ']'); if (t) t.click(); });
          top.appendChild(pb);
        });
        var more = perRangeBtn(!/^(day|month)$/.test(perNow), repPerLabel(), repRange(), function (f, t) {
          window.__novaRepFrom = f; window.__novaRepTo = t;
          var c = seg.querySelector('[data-rep-period=custom]'); if (c) c.click(); else { window.__novaRepPeriod = 'custom'; if (window.novaSwitchPage) window.novaSwitchPage('reports'); }
        });
        top.appendChild(more);
        var oldTop = v.querySelector(':scope > .rep-top'); if (oldTop) oldTop.remove();
        v.insertBefore(top, v.firstChild);
      }
      return { rail: seg ? [secs, acts([print])] : [secs] };
    },
    settings: function (v) {
      var lay = v.querySelector(':scope > .nova-set-layout'); if (!lay || !lay.querySelector('.nova-set-rail')) return null;
      var hdr = v.querySelector(':scope > .nova-page-header'); if (hdr) hdr.classList.add('nx-gone');
      return { css: 'nx-settings' };
    }
  };

  function layout0() {
    var v = document.getElementById('novaPageView'); if (!v) return;
    var page = document.body.dataset.activePage, fn = PAGES[page];
    var old = v.querySelector(':scope > .nx-rail');
    if (old) { var sv = document.body.dataset.novaView, same = old.dataset.page === page && (innerWidth >= 801 || (page === 'reports' && !sv));   /* PHONE-REP: «الحسابات» keeps its sections on a phone too */ v.classList.toggle('nx-frame', same); v.classList.toggle('nx-kpis-moved', same && old.dataset.kpis === '1'); if (same && page === 'reports' && !sv) { v.classList.add('nx-rep'); repFill(v); } else v.classList.remove('nx-rep'); return; }
    if (v.classList.contains('nx-settings') && fn === PAGES.settings && v.querySelector(':scope > .nova-set-layout')) return;
    v.classList.remove('nx-frame', 'nx-settings', 'nx-kpis-moved', 'nx-rep');
    if (!fn || (innerWidth < 801 && page !== 'reports')) return;
    var spec = fn(v); if (!spec) return;
    if (spec.css) { v.classList.add('nx-frame', spec.css); return; }
    var rail = document.createElement('aside'); rail.className = 'nx-rail'; rail.dataset.page = page; if (v.classList.contains('nx-kpis-moved')) rail.dataset.kpis = '1'; rail.setAttribute('aria-label', (function(){try{return localStorage.getItem('nova-rx-language')==='en'}catch(e){return false}})() ? 'Totals & filters' : 'إجماليات وتصفية');
    spec.rail.forEach(function (n) { if (n) rail.appendChild(n); });
    if (spec.top) {
      spec.top.classList.add('nx-top');
      var tools = document.createElement('div'); tools.className = 'nx-tools'; spec.top.appendChild(tools);
    }
    if (spec.fill) spec.fill.classList.add('nx-fill');
    v.insertBefore(rail, v.firstChild);
    v.classList.add('nx-frame');
  }
  /* R120 (Nova 2): a reload returns to the SAME accounts section (suppliers, expenses…), not the summary — the section is remembered for the tab session and restored once, only after a reload */
  var SEC_KEY = 'nx-acc-sec', secPending = false;
  try { var nv = performance.getEntriesByType && performance.getEntriesByType('navigation')[0], sv0 = JSON.parse(sessionStorage.getItem(SEC_KEY) || 'null'); secPending = !!(nv && nv.type === 'reload' && /^#reports/.test(location.hash) && sv0 && sv0.label && Date.now() - sv0.at < 10 * 60 * 1000); } catch (e) { secPending = false; }
  document.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('#novaPageView .rep-secs .nx-item:not(.nx-rep-link)'); if (!b) return; try { sessionStorage.setItem(SEC_KEY, JSON.stringify({ label: (b.textContent || '').trim(), at: Date.now() })); } catch (x) {} secPending = false; }, true);
  function restoreSec() {
    if (!secPending || document.body.dataset.activePage !== 'reports') return;
    var v = document.getElementById('novaPageView'); if (!v || document.getElementById('novaSaleApproval')) return;
    var saved = null; try { saved = JSON.parse(sessionStorage.getItem(SEC_KEY) || 'null'); } catch (e) {}
    var items = [].slice.call(v.querySelectorAll('.rep-secs .nx-item:not(.nx-rep-link)')); if (!saved || items.length < 2) return;
    secPending = false;
    var b = items.filter(function (x) { return (x.textContent || '').trim() === saved.label; })[0];
    if (b) setTimeout(function () { if (document.body.dataset.activePage === 'reports') b.click(); }, 0);
  }
  /* R124 (Nova 5/6): the customers list always ends on a WHOLE row (no half-cut «تفاصيل» at the bottom) and ends above the 66px chip/stamp/toast strip, whatever the banner above it measures (open warning = in-flow, the list shrinks instead of being covered) */
  function fitCust() {
    try {
      if (document.body.dataset.activePage !== 'customers') return;
      var v = document.getElementById('novaPageView'), p = v && v.querySelector(':scope>.nova-panel.nx-fill'); if (!p || p.classList.contains('nova-empty-card')) return;
      var sc = p.querySelector('.nova-tbl-scroll'), th = sc && sc.querySelector('thead'), tr = sc && sc.querySelector('tbody tr'); if (!sc || !th || !tr) return;
      var thh = th.getBoundingClientRect().height, tr0 = tr.getBoundingClientRect(), rh = tr0.height; if (!(rh > 20)) return;
      var spt = Math.max(0, Math.round(tr0.top - sc.getBoundingClientRect().top - sc.clientTop + sc.scrollTop)) + 'px', extra = p.offsetHeight - sc.clientHeight, top = p.getBoundingClientRect().top, avail = innerHeight - top - 150;
      var k = Math.max(3, Math.floor((avail - extra - thh) / rh)), hh = Math.round(extra + thh + k * rh) + 'px';
      if (p.style.getPropertyValue('height') !== hh) p.style.setProperty('height', hh, 'important'); if (sc.style.scrollPaddingTop !== spt) sc.style.scrollPaddingTop = spt; /* R149: reads first, writes only when the value changed (no layout churn) */
    } catch (e) { /* kept */ }
  }
  window.novaFitCust = fitCust; addEventListener('resize', function () { fitCust(); });
  var fq = 0; function layout() { layout0(); try { restoreSec(); } catch (e) {} fq || (fq = requestAnimationFrame(function () { fq = 0; fitCust(); })); }
  function init() {
    var v = document.getElementById('novaPageView'); if (!v) return;
    new MutationObserver(layout).observe(v, { childList: true });
    new MutationObserver(layout).observe(document.body, { attributes: true, attributeFilter: ['data-active-page'] });
    layout();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
/* PUR-SHELL (owner 2026-11-29) */
(function () {
  if (document.documentElement.classList.contains('nova-embed') || window.parent !== window) return;
  var nav = document.getElementById('novaPurchasesNav'); if (!nav) return;
  var frame = null, open = false, lang = '';
  function wide() { return innerWidth >= 801; }
  function cur() { try { return localStorage.getItem('nova-rx-language') || ''; } catch (e) { return ''; } }
  function make() {
    if (frame) return frame;
    frame = document.createElement('iframe'); frame.id = 'novaPurFrame'; frame.title = 'الطلبيات'; frame.setAttribute('aria-hidden', 'true'); frame.tabIndex = -1;
    lang = cur(); frame.src = '/purchases?shell=1' + (window.__novaPurHash || '');
    document.body.appendChild(frame);
    return frame;
  }
  function rdy(f) { try { return !!f.contentWindow.__purReady; } catch (e) { return false; } }
  function watch(f) { /* R105/R106 (Nova 4): a first open is never a silent empty frame — the count + a visible bar are drawn in the SAME tick as the click, ONE automatic retry at 6 s, then a message with «إعادة المحاولة» */
    var b = document.getElementById('novaPurWait'), t0 = Date.now(), tried = 0;
    if (!b) { b = document.createElement('div'); b.id = 'novaPurWait'; b.setAttribute('role', 'status'); b.style.cssText = 'position:fixed;top:130px;left:50%;transform:translateX(-50%);z-index:61;min-width:300px;max-width:92vw;padding:14px 20px;border:1px solid #c9d2dc;border-radius:12px;background:#fff;box-shadow:0 6px 24px #0003;text-align:center;font:700 16px Cairo,sans-serif;color:#1f2933'; b.addEventListener('click', function (e) { if (e.target.id === 'novaPurRetry') { tried = 1; t0 = Date.now(); f.src = '/purchases?shell=1' + (window.__novaPurHash || '') + '&r=' + t0; paint(); } }); document.body.appendChild(b); }
    function paint() {
      var n = Math.round((Date.now() - t0) / 1000);
      b.innerHTML = (tried && n >= 8 ? 'الطلبيات اتأخرت (' + n + ' ث) — <button type="button" id="novaPurRetry" style="pointer-events:auto;min-height:44px;padding:0 16px;font:inherit">إعادة المحاولة</button>' : (tried ? 'بنعيد تحميل الطلبيات… ' : 'جارٍ تحميل الطلبيات… ') + n + ' ث') + '<div style="margin:8px auto 0;width:220px;height:8px;border-radius:4px;background:#d5dbe2;overflow:hidden"><i style="display:block;height:100%;width:' + Math.max(8, Math.min(95, n * 12)) + '%;background:#2f9e6f"></i></div>';
    }
    clearInterval(window.__purWT); paint();
    window.__purWT = setInterval(function () {
      if (rdy(f) || !open || !f.isConnected) { clearInterval(window.__purWT); b.remove(); return; }
      if (Math.round((Date.now() - t0) / 1000) >= 6 && !tried) { tried = 1; t0 = Date.now(); f.src = '/purchases?shell=1' + (window.__novaPurHash || '') + '&r=' + t0; }
      paint();
    }, 400);
  }
  function syncTheme() { try { var t = document.documentElement.getAttribute('data-nova-theme'); if (t) frame.contentDocument.documentElement.setAttribute('data-nova-theme', t); } catch (e) {} }
  function show(hash) {
    if (lang && lang !== cur() && frame) { frame.remove(); frame = null; }
    var fresh = !frame; if (fresh) window.__novaPurHash = hash || '';
    var f = make();
    if (hash && !fresh) { try { if (f.contentWindow.location.pathname === '/purchases') f.contentWindow.location.hash = hash; } catch (e) {} }
    open = true; try { scrollTo(0, 0); } catch (e) {} document.documentElement.classList.add('nova-pur-open'); f.removeAttribute('aria-hidden'); f.tabIndex = 0;
    document.querySelectorAll('.nova-nav .nova-tab').forEach(function (t) { t.classList.toggle('active', t === nav); });
    nav.setAttribute('aria-current', 'page');
    try { history.replaceState(null, '', '#purchases'); } catch (e) {}
    syncTheme(); if (!rdy(f)) watch(f);
    try { f.contentWindow.dispatchEvent(new Event('nova:shell-show')); f.contentWindow.focus(); } catch (e) {}
  }
  function hide() {
    if (!open) return; open = false;
    document.documentElement.classList.remove('nova-pur-open'); nav.classList.remove('active'); nav.removeAttribute('aria-current');
    if (frame) { frame.setAttribute('aria-hidden', 'true'); frame.tabIndex = -1; }
  }
  function go(h){var p=novaPurShell;p.__nx33&&self.novaSaleApproval?p.open(h):setTimeout(go,9,h)} /* R215: gated open; waits until app/606 has wrapped it */
  window.novaPurShell = {
    open: show,
    close: hide, /* DLV-02: another screen (التوصيل) takes over without changing the page */
    leave: function (hash) {
      var page = String(hash || '').replace(/^#/, '').split(/[&:]/)[0] || 'sale';
      hide(); if (window.novaSwitchPage) window.novaSwitchPage(page); else location.hash = '#' + page;
    },
    isOpen: function () { return open; }
  };
  // «الطلبيات» in the bar: opens the shell; when it is already open it opens the purchases sections window (طلب / استلام / سجل)
  // R102 (Nova): «الطلبيات» always opens on «طلب»; waiting orders show as a count on «استلام»
  function waiting() { try { var a = JSON.parse(localStorage.getItem('nova.purchase.orders') || '[]'); return Array.isArray(a) && a.some(function (p) { return p && Array.isArray(p.lines) && ['sent', 'accepted', 'partial'].indexOf(p.state) >= 0; }); } catch (er) { return false; } }
  window.novaPurWaiting = waiting;
  nav.addEventListener('click', function (e) {
    if (!open) nav.setAttribute('href', '/purchases');
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1 || (!wide() && !open)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (open) { try { frame.contentWindow.__purShellToggleNav(); } catch (er) {} return; }
    show('');
  }, true);
  // any other app tab closes it (the app's own handler then switches the page)
  var bar = nav.closest('.nova-nav') || nav.parentNode;
  bar.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-page],[data-nav-receive]'); if (t && open) hide(); }, true);
  // links to /purchases anywhere in the app («اطلب الناقص», «استلام» …) open the shell on that section
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || a === nav || a.target === '_blank' || e.ctrlKey || e.metaKey) return;
    var u; try { u = new URL(a.getAttribute('href'), location.href); } catch (er) { return; }
    if (wide() && u.origin === location.origin && /^\/purchases(\.html)?$/.test(u.pathname)) { e.preventDefault(); go(u.hash); }
  }, true);
  window.addEventListener('hashchange', function () { if (open && !/^#purchases/.test(location.hash)) hide(); else if (!open && /^#purchases/.test(location.hash) && wide()) { var sub = location.hash.split(':')[1]; go(sub ? '#' + sub : ''); } });
  new MutationObserver(function () { if (frame) syncTheme(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-nova-theme'] });
  function warm() { make(); }
  addEventListener('resize', function () { if (open && !wide()) hide(); });
  var start = function () { var pur = /[?&]pur=([a-z]+)/.exec(location.search); if (!wide()) { if (pur) location.replace('/purchases?standalone=1#' + pur[1]); return; } if (pur) { try { history.replaceState(null, '', location.pathname); } catch (e) {} go('#' + pur[1]); return; } if (/^#purchases/.test(location.hash)) { var sh = location.hash.split(':')[1]; go(sh ? '#' + sh : ''); return; } warmWhenQuiet(); };
  // UX-STD perf: the hidden purchases page used to load ~5 s after start, right when the first customer is served (≈1 s of
  // page work). Now it loads only after 15 s with no key / click / scan, and never while an invoice has lines.
  function warmWhenQuiet() { var t = 0, done = false; var ev = ["keydown", "pointerdown", "input"]; function off() { ev.forEach(function (e) { removeEventListener(e, kick, true); }); } function fire() { if (done) return; var ar = document.querySelector("#novaPageView .nx-rail"); if (document.querySelector("#invoiceTableBody tr[data-id]") || (ar && ar.offsetParent)) { kick(); return; } done = true; off(); (window.requestIdleCallback || function (f) { setTimeout(f, 50); })(warm, { timeout: 3000 }); } function kick() { if (done) return; clearTimeout(t); t = setTimeout(fire, 15000); } ev.forEach(function (e) { addEventListener(e, kick, true); }); kick(); }
  if (document.readyState === 'complete') setTimeout(start, 600); else window.addEventListener('load', function () { setTimeout(start, 600); }, { once: true });
})();

/* TOOLS-PAL (owner 2026-11-29) */
(function () {
  if (document.documentElement.classList.contains('nova-embed') || window.parent !== window) return;
  var TOOLS = window.NOVA_TOOLS = [
    ['novaVaultCard', 'acct', 'الخزنة والبنك', 'Vault & bank', 'رصيد الخزنة الرئيسية والإيداع في البنك'],
    ['novaIncomeCard', 'acct', 'قائمة الدخل الشهرية', 'Monthly income statement', 'المبيعات والتكلفة والمصروفات والصافي'],
    ['novaExpensesSection', 'acct', 'المصروفات والاعتماد', 'Expenses & approvals', 'اعتماد المصروفات الكبيرة وسجلها'],
    ['novaStockCount', 'stock', 'الجرد', 'Stock count', 'عدّ الرف ومقارنته بالرصيد'],
    ['novaItemLimits', 'stock', 'الحدود ومكان الرف', 'Limits & shelf place', 'أقل كمية ومكان الصنف'],
    ['novaExpiryClearance', 'stock', 'تصفية قريب الانتهاء', 'Near-expiry clearance', 'خصم مخطط على الأصناف اللي قربت تنتهي'],
    ['novaShelfLabels', 'stock', 'ملصقات أسعار الرف', 'Shelf price labels', 'طباعة سعر الصنف للرف'],
    ['novaInternalBarcodes+novaAltBarcodesCard', 'stock', 'الباركود', 'Barcodes', 'باركود داخلي لصنف ملوش، وأكتر من باركود لنفس الصنف'],
    ['novaOfficialPrices', 'stock', 'الأسعار الرسمية', 'Official prices', 'تحديث الأسعار من قائمة هيئة الدواء'],
    ['novaSupplierAccountsSection', 'acct', 'حسابات الموردين', 'Supplier accounts', 'المستحقات والدفعات'],
    ['novaSupplierCheques', 'acct', 'الشيكات الآجلة', 'Post-dated cheques', 'شيكات الموردين ومواعيدها'],
    ['novaSupplierNotes', 'acct', 'إشعارات الخصم والإضافة', 'Debit / credit notes', 'تسويات مع الموردين'],
    ['novaPharmacySwaps', 'acct', 'الاستلاف والتبديل', 'Pharmacy swaps', 'مع الصيدليات المجاورة'],
    ['novaCustomerRequests', 'customers', 'طلبات العملاء', 'Customer requests', 'صنف مطلوب لعميل'],
    ['novaControlledRegister', 'stock', 'دفتر الأدوية المراقبة', 'Controlled drugs register', 'القيود والطباعة'],
    ['novaDestruction', 'stock', 'محضر إعدام المنتهي', 'Destruction record', 'الأدوية المنتهية'],
    ['novaFridgeLog', 'stock', 'حرارة التلاجة', 'Fridge temperature', 'تسجيل الحرارة كل يوم'],
    ['novaLicenseReminders', 'shift', 'تجديد الرخص', 'Licence renewals', 'الرخص والشهادات ومواعيدها'],
    ['novaSensitiveLogSection', 'shift', 'سجل العمليات الحساسة', 'Sensitive operations log', 'مين عمل إيه وإمتى'],
    ['novaShiftNotes', 'shift', 'دفتر تسليم الوردية', 'Shift handover notes', 'ملاحظة للوردية الجاية'],
    ['novaCashDrawerCard', 'shift', 'درج الكاش', 'Cash drawer', 'فتح الدرج وسجل الفتح'],
    ['novaStaffStatsCard', 'shift', 'الحضور ومبيعات الموظفين', 'Attendance & staff sales', 'حضور وانصراف ومبيعات كل موظف']
  ];
  /* essentials only */
  var OFF = { novaVaultCard: 1, novaSupplierCheques: 1, novaSupplierNotes: 1, novaExpiryClearance: 1, novaDestruction: 1,
    novaFridgeLog: 1, novaLicenseReminders: 1, novaSensitiveLogSection: 1, novaCashDrawerCard: 1, novaShiftNotes: 1,
    novaOfficialPrices: 1 };   // 2026-12-01 «حاجات متكررة»: the tool only said «التسعير مش متاح من هنا»
  TOOLS = window.NOVA_TOOLS = TOOLS.filter(function (t) { return !OFF[t[0]]; });
  var GROUPS = { acct: ['الحسابات', 'Accounts'], stock: ['المخزون', 'Stock'], customers: ['العملاء', 'Customers'], shift: ['الوردية', 'Shift'] };   // TOOLS-HOME
  var FIRST = { products: ['stock'], purchases: ['acct'], reports: ['acct', 'shift'], shift: ['shift', 'acct'], customers: ['customers'] };
  var HOST_PRODUCTS = { novaStockCount: 1, novaItemLimits: 1, novaDestruction: 1, novaCustomerRequests: 1, novaShelfLabels: 1, novaFamilyAccounts: 1, novaInternalBarcodes: 1, novaOfficialPrices: 1, novaAltBarcodesCard: 1, novaGs1Card: 1, novaControlledRegister: 1 };
  var ICO = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
  function en() { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } }
  function norm(x) { return (window.novaNormAr ? window.novaNormAr(x) : String(x || '').toLowerCase().replace(/[ً-ٰٟـ]/g, '').replace(/[آأإٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')).trim(); }   // FIND-ALL: «اعدادات» finds «الإعدادات» before any page defined novaNormAr
  function here() { return window.novaPurShell && window.novaPurShell.isOpen() ? 'purchases' : (document.body.dataset.activePage || 'sale'); }
  function tab() { return document.querySelector('.nova-nav-row .nova-tab[data-page="tools"]'); }
  function allowed() { var t = tab(); return !!t && !t.hidden; }

  var ACCT = { novaExpensesSection: 'exp', novaSupplierAccountsSection: 'sup', novaIncomeCard: 'inc', novaPharmacySwaps: 'swap' };
  function open(id) {
    var canRep = !window.novaPerms || typeof window.novaPerms.can !== 'function' || window.novaPerms.can('reports.view');
    if (ACCT[id] && canRep && window.novaSwitchPage) {   // PHONE-REP: the phone has the sections too
      window.__novaRepSec = ACCT[id];
      if (window.novaPurShell && window.novaPurShell.isOpen()) window.novaPurShell.leave('#reports');
      window.novaSwitchPage('reports');
      setTimeout(function () { var b = document.querySelector('.rep-secs [data-rsec="' + ACCT[id] + '"]'); if (b && !b.classList.contains('active')) b.click(); }, 80);
      return;
    }
    var f = { page: here(), view: document.body.dataset.novaView || '' };
    if (/^tool:/.test(f.view)) f = window.__novaToolFrom || { page: 'sale', view: '' };
    window.__novaToolFrom = f;
    var host = HOST_PRODUCTS[id.split('+')[0]] ? 'products' : 'reports';
    if (window.novaPurShell && window.novaPurShell.isOpen()) window.novaPurShell.leave('#' + host);
    if (window.novaSwitchPage) window.novaSwitchPage(host, 'tool:' + id);
  }
  function back() {
    var f = window.__novaToolFrom || { page: document.body.dataset.activePage === 'products' ? 'products' : 'reports', view: '' };
    if (f.page === 'purchases' && window.novaPurShell) { window.novaPurShell.open(''); return; }
    if (!window.novaSwitchPage) return;
    if (f.view) window.novaSwitchPage(f.page, f.view); else window.novaSwitchPage(f.page);
  }
  var dlg = null, inp = null, box = null, sel = 0;

  var GO = [
    ['go:sale', 'go', 'البيع', 'Sale', 'شاشة البيع والفاتورة'], ['go:shift', 'go', 'الوردية', 'Shift', 'افتح واقفل الوردية وسجّل مصروف'],
    ['go:purchases', 'go', 'الطلبيات', 'Orders', 'اطلب الناقص واستلم الفواتير'], ['go:products', 'go', 'المخزون', 'Stock', 'الأصناف والأرصدة والصلاحية'],
    ['go:invoices', 'go', 'الفواتير', 'Invoices', 'الفواتير القديمة والمرتجع'], ['go:customers', 'go', 'العملاء والمديونيات', 'Customers', 'العملاء والآجل'],
    ['go:reports:sum', 'go', 'الحسابات — الملخص', 'Accounts — summary', 'مبيعات وصافي الفترة'], ['go:reports:sales', 'go', 'الحسابات — المبيعات', 'Accounts — sales', 'طرق الدفع والأكثر مبيعًا'],
    ['go:reports:profit', 'go', 'الحسابات — الربح والراكد', 'Accounts — profit', 'ربح كل صنف والأصناف الراكدة'], ['go:reports:money', 'go', 'الحسابات — الفلوس', 'Accounts — cash', 'الدرج والآجل ومستحقات الموردين'],
    ['go:settings', 'go', 'الإعدادات', 'Settings', 'بيانات الصيدلية والبيع والطابعات والحسابات والنسخ الاحتياطي']
  ];
  GROUPS.go = ['انتقل', 'Go to'];
  function goOk(t) { var p = t[0].split(':')[1], tb = document.querySelector('.nova-nav [data-page="' + p + '"]'); return !tb || !tb.hidden; }
  function itemOf(id) { return TOOLS.concat(GO).filter(function (x) { return x[0] === id; })[0]; }
  function rows() {
    var nq = norm(inp.value), first = FIRST[here()] || [];
    var hits = TOOLS.concat(nq ? GO.filter(goOk) : []).filter(function (t) { return !nq || norm(t[2] + ' ' + t[3] + ' ' + t[4] + ' ' + GROUPS[t[1]][0]).indexOf(nq) >= 0; });
    var order = (nq ? ['go'] : []).concat(first, Object.keys(GROUPS).filter(function (g) { return g !== 'go' && first.indexOf(g) < 0; }));
    return order.map(function (g) { return [g, hits.filter(function (t) { return t[1] === g; })]; }).filter(function (x) { return x[1].length; });
  }
  function draw() {
    var E = en(), mine = FIRST[here()] || [], n = 0, h = '';
    rows().forEach(function (gr) {
      var me = mine.indexOf(gr[0]) >= 0;
      h += '<div class="ntp-g' + (me ? ' here' : '') + '" role="presentation"><h4>' + GROUPS[gr[0]][E ? 1 : 0] + (me ? '<i>' + (E ? 'this page' : 'الصفحة دي') + '</i>' : '') + '</h4>';
      gr[1].forEach(function (t) { h += '<button type="button" role="option" class="ntp-i' + (n === sel ? ' on' : '') + '" data-tool="' + t[0] + '" aria-selected="' + (n === sel) + '"><b></b>' + (E ? '' : '<small></small>') + '</button>'; n++; });
      h += '</div>';
    });
    box.innerHTML = h || '<p class="ntp-none" role="status">' + (E ? 'No tool with that name' : 'مفيش أداة بالاسم ده') + '</p>';   // (tests read this sentence)
    box.querySelectorAll('.ntp-i').forEach(function (b) {
      var t = itemOf(b.dataset.tool);
      b.querySelector('b').textContent = E ? t[3] : t[2]; var sm = b.querySelector('small'); if (sm) sm.textContent = t[4];
    });
    var on = box.querySelector('.ntp-i.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
  }
  function close() { if (dlg && dlg.open) dlg.close(); }
  function go(id) {
    var a = id.split(':'), p = a[1];
    if (p === 'purchases') { if (window.novaPurShell && innerWidth >= 801) window.novaPurShell.open(''); else location.href = '/purchases'; return; }
    if (window.novaPurShell && window.novaPurShell.isOpen()) window.novaPurShell.leave('#' + p);
    if (p === 'reports' && a[2]) window.__novaRepSec = a[2];
    if (window.novaSwitchPage) window.novaSwitchPage(p);
    if (p === 'reports' && a[2]) setTimeout(function () { var b = document.querySelector('.rep-secs [data-rsec="' + a[2] + '"]'); if (b && !b.classList.contains('active')) b.click(); }, 80);
  }
  function pick(id) { close(); if (/^go:/.test(id)) go(id); else open(id); }
  function build() {
    dlg = document.createElement('dialog'); dlg.id = 'novaToolsPal'; dlg.className = 'ntp'; dlg.setAttribute('aria-label', 'بحث'); dlg.dir = 'rtl';
    dlg.innerHTML = '<div class="ntp-top">' + ICO + '<input type="search" autocomplete="off" aria-label="بحث"><kbd>Esc</kbd></div><div class="ntp-list" role="listbox"></div>';
    inp = dlg.querySelector('input'); box = dlg.querySelector('.ntp-list');
    inp.addEventListener('input', function () { sel = 0; draw(); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      var all = box.querySelectorAll('.ntp-i');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!all.length) return; sel = (sel + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length; draw(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (all[sel]) pick(all[sel].dataset.tool); }
    });
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-tool]'); if (b) pick(b.dataset.tool); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && dlg.open) { e.preventDefault(); close(); } }, true);   // the app's own Esc handlers swallow it
    document.body.appendChild(dlg);
  }
  function palette() {
    if (!allowed()) return;
    if (!dlg) build();
    if (dlg.open) { close(); return; }
    inp.placeholder = en() ? 'Search pages and tools… (Ctrl+K)' : 'دوّر على صفحة أو أداة… (Ctrl+K)';
    inp.value = ''; sel = 0; draw(); dlg.showModal(); inp.focus();
  }
  function title(id) { var t = TOOLS.filter(function (x) { return x[0] === id; })[0]; return t ? (en() ? t[3] : t[2]) : ''; }
  window.novaTools = { open: open, back: back, palette: palette, title: title, TOOLS: TOOLS };
  function arrange() {
    var t = tab(), tools = document.querySelector('.nova-nav-row .nova-top-tools'), gear = tools && tools.querySelector('.nova-tab-gear');
    if (!t || !tools || innerWidth < 781) return;
    if (!t.id) t.id = 'novaToolsTab'; /* SALE-CLEAN: the «⋯» menu item clicks it */
    if (!t.classList.contains('nova-tab-tools')) { t.classList.add('nova-tab-tools'); t.innerHTML = ICO; t.title = en() ? 'Search (Ctrl+K)' : 'بحث'; t.setAttribute('aria-label', en() ? 'Search' : 'بحث'); t.setAttribute('aria-haspopup', 'dialog'); }
    if (t.parentElement !== tools) tools.insertBefore(t, gear || null);
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.nova-tab[data-page="tools"]');
    if (!t) return;
    e.preventDefault(); e.stopImmediatePropagation(); palette();
  }, true);
  document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.code === 'KeyK' || e.key === 'k')) { e.preventDefault(); palette(); } });
  var n = 0, iv = setInterval(function () { arrange(); if (++n > 40) clearInterval(iv); }, 250);
  addEventListener('resize', arrange);
  // an old link / bookmark to #tools opens the window over the sale page
  function legacy() { if (document.body.dataset.activePage === 'tools') { if (window.novaSwitchPage) window.novaSwitchPage('sale'); setTimeout(palette, 50); } }
  new MutationObserver(legacy).observe(document.body, { attributes: true, attributeFilter: ['data-active-page'] });
  if (document.readyState === 'complete') legacy(); else addEventListener('load', legacy, { once: true });
})();

(function () {
  var home = null, next = null;
  function move() {
    var dot = document.querySelector('.nova-top-tools > .pharmacy-banner-live, .nova-nav-row .pharmacy-banner-live');
    var name = document.querySelector('.nova-nav-brand .pharmacy-banner-identity');
    if (!dot || !name) return false;
    if (innerWidth >= 801) {
      if (dot.parentNode !== name) { home = dot.parentNode; next = dot.nextSibling; name.insertBefore(dot, name.firstChild); }
    } else if (dot.parentNode === name && home) { home.insertBefore(dot, next && next.parentNode === home ? next : null); } /* phones keep the header icon row */
    return true;
  }
  if (!move()) { var n = 0, t = setInterval(function () { if (move() || ++n > 40) clearInterval(t); }, 250); }
  addEventListener('resize', move);
})();

