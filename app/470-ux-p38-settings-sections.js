(function(){
 var GRPS=[['ops','الصيدلية والتشغيل','Pharmacy & operations'],['conn','الأجهزة والربط','Devices & integrations'],['adm','الإدارة والأمان','Admin & security']];
 var SECS=[
  ['general','الصيدلية والعام','Pharmacy & general','ops'],
  ['sale','البيع والعروض','Sales & offers','ops'],
  ['devices','الطابعات والأجهزة','Printers and devices','conn'],
  ['sync','الربط بالخدمات','Integrations','conn'],
  ['suppliers','الموردين','Suppliers','conn'],
  ['accounts','الحسابات والصلاحيات','Accounts and permissions','adm'],
  ['backup','النسخ الاحتياطي','Backup','adm'],
  ['about','عن النظام','About','adm']
 ];
 function isEn(){try{return localStorage.getItem('nova-rx-language')==='en'}catch(e){return document.documentElement.lang==='en'}}
 function T(ar,en){return isEn()?en:ar}
 function norm(s){return (window.novaNormAr?window.novaNormAr(s):String(s||'').toLowerCase()).trim()}
 function secOf(c){var id=c.id,h=((c.querySelector('h2,h3,h4')||{}).textContent)||'';
  if(id==='novaPharmacyProfileCard'||id==='novaSetupCard'||id==='novaOnboardingCard'||c.querySelector('.nova-lang-btn[data-lang]'))return 'general';
  if(id==='novaSaleSettingsCard'||id==='novaOffersCard'||c.querySelector('#novaNearExpiryDays')||c.querySelector('#novaVatRate')||/التشغيلات|الصلاحية|Lots|Expiry|ضريبة|VAT|Tax/i.test(h))return 'sale';
  if(id==='novaDevicesCard')return 'devices';
  if(id==='novaBackendCard'||id==='novaPushCard'||/API|التكاملات|الربط بالخدمات|Integrations|واتساب|WhatsApp/i.test(h))return 'sync';
  if(/الموردين|Suppliers/i.test(h))return 'suppliers';
  if(id==='novaAuthCard')return 'accounts';if(id==='novaFullBackupCard')return 'backup';if(id==='novaAboutCard')return 'about';return 'general'}
 function cardOrd(c){var id=c.id;
  if(id==='novaPharmacyProfileCard'||id==='novaSaleSettingsCard'||c.querySelector('[onclick*="novaOpenSecrets"]'))return 10;
  if(c.querySelector('.nova-lang-btn[data-lang]')||id==='novaOffersCard'||id==='novaBackendCard')return 20;
  if(id==='novaSetupCard'||c.querySelector('#novaNearExpiryDays')||id==='novaPushCard')return 30;
  if(id==='novaOnboardingCard'||c.querySelector('#novaVatRate'))return 40;
  return 50}
 function mkGrp(gId){var gr=GRPS.find(function(x){return x[0]===gId});if(!gr)return null;var el=document.createElement('div');el.className='nova-set-grp';el.setAttribute('data-set-grp',gr[0]);el.textContent=T(gr[1],gr[2]);return el}

 /* R229: session memory of «where I am» in Settings (section, search, scroll) — survives language switch, reload and approval expiry; cleared when another page opens */
 var prevLk=null,keepLk=false,resT=[],searchTop=null,wantSec=null;
 var STK='nx-set-st',activeSec=null,userMoved=false,lastPut=0,searchFrom=null,touchSec=null,touchEl=null,keep=null;
 function $i(id){return document.getElementById(id)}
 function stLoad(){try{var o=JSON.parse(sessionStorage.getItem(STK)||'null');return o&&Date.now()-o.ts<3600000?o:null}catch(e){return null}}
 function scTop(){var sc=$i('novaPageView'),a=sc?sc.scrollTop:0,b=document.scrollingElement?document.scrollingElement.scrollTop:0;return Math.max(a,b)}
 function stSave(){if(!activeSec)return;var q=$i('novaSetSearch');try{sessionStorage.setItem(STK,JSON.stringify({sec:activeSec,q:q?q.value:'',from:searchFrom,touch:touchSec,t:scTop(),ts:Date.now()}))}catch(e){}}
 function stClear(){try{sessionStorage.removeItem(STK)}catch(e){}}
 window.__nxSetSave=stSave;
 function isLocked(){try{return typeof window.__nxBlind==='function'?!!window.__nxBlind('settings'):true}catch(e){return true}}
 /* R245 item 5: after the approval the reader lands on the section that was CLICKED (nav link, or the card whose «اعتماد» was pressed); with no click at all the first section opens — never the locked default (printers) */
 function landAfter(){var g=document.querySelector('#novaPageView .nova-settings-grid[data-secs]'),nav=document.querySelector('#novaPageView .nova-set-nav'),sinp=$i('novaSetSearch');if(!g||!nav)return;if(sinp&&sinp.value&&!wantSec)return;var t=wantSec||(activeSec==='devices'?'general':null);if(!t||t===activeSec)return;goSec(t,g,nav,sinp,true);stSave()}
 function askApproval(then){var K=window.__nxK;if(!K||!K.askOwner)return;K.askOwner(['الإعدادات','Settings'],1,'settings').then(function(ok){if(ok){syncLock();if(then)then();else landAfter();wantSec=null}})}
 /* R230: highlight the searched term with the CSS Custom Highlight API — the page text is never touched (wrapping the term in <mark> made the language layer re-translate the split text nodes and repeat the label) */
 function hiOK(){return !!(window.CSS&&CSS.highlights&&typeof Highlight==='function')}
 function clearHl(){if(hiOK())try{CSS.highlights.delete('nx-hl')}catch(e){}}
 /* R232: search across languages — Settings words come as Arabic/English groups; a query in either language also looks for the others in the CURRENT page text (the page shows one language at a time). The result is shown in the page language with its section title. */
 var GL=[['خصم','خصومات','تخفيض','discount','discounts','rebate'],['طابعة','طابعات','طباعة','print','printer','printers','printing'],['بحث','ابحث','search'],['جهاز','اجهزة','أجهزة','device','devices'],['باركود','ماسح','سكانر','barcode','scanner','scan'],['ضريبة','ضريبه','القيمة المضافة','tax','vat'],['صلاحية','صلاحيه','انتهاء','expiry','expire','expired'],['لغة','لغه','عربي','انجليزي','إنجليزي','language','arabic','english'],['صيدلية','صيدليه','pharmacy','profile','بيانات'],['عرض','عروض','offer','offers'],['كوبون','كوبونات','coupon','coupons','voucher'],['نسخ','نسخة','احتياطي','backup','restore','استرجاع'],['حساب','حسابات','account','accounts','مستخدم','user','جلسة','جلسات','session','sessions','صلاحيات','permissions'],['اشعار','إشعار','اشعارات','إشعارات','notification','notifications'],['اعتماد','معتمد','موافقة','approval','approver','approvers','approve'],['تقريب','rounding','round'],['واتساب','واتس','whatsapp'],['سيرفر','خادم','ربط','server','link','integration','integrations','sync','مزامنة'],['دعم','مساعدة','support','help'],['شاشة كاملة','fullscreen','full screen'],['فاتورة','فواتير','invoice','invoices','إيصال','ايصال','receipt'],['مورد','موردين','supplier','suppliers'],['تجريبي','تجريبية','test'],['هاتف','تليفون','موبايل','phone','mobile'],['عنوان','address'],['اسم','name'],['فرع','branch'],['بيع','مبيعات','sale','sales','selling'],['نقدي','كاش','cash'],['تنبيه','تحذير','warning','alert'],['قفل','مقفول','lock','locked'],['صنف','أصناف','اصناف','مخزون','products','stock','items','catalog'],['إصدار','اصدار','النسخة','version'],['نظام','system','about'],['سعر','اسعار','أسعار','price','prices'],['تأكيد','confirm','confirmation'],['تراجع','undo'],['حفظ','save']],GLN=null;
 function expand(qn){if(!GLN)GLN=GL.map(function(g){return g.map(function(t){return norm(t).replace(/\s+/g,' ')})});var out=[qn];if(qn.length<2)return out;GLN.forEach(function(g){if(g.some(function(t){return t.indexOf(qn)>=0||(t.length>=3&&qn.indexOf(t)>=0)}))g.forEach(function(t){if(t&&out.indexOf(t)<0)out.push(t)})});return out}
 function norm1(ch){return /\s/.test(ch)?' ':norm(ch)}
 function hl(c,qn,acc){if(!qn)return;var walker=document.createTreeWalker(c,NodeFilter.SHOW_TEXT,{acceptNode:function(n){var p=n.parentNode;if(!p||!n.nodeValue.trim())return NodeFilter.FILTER_REJECT;if(/^(SCRIPT|STYLE|TEXTAREA|SELECT|OPTION)$/.test(p.nodeName))return NodeFilter.FILTER_REJECT;return NodeFilter.FILTER_ACCEPT}}),nodes=[],n;
  while((n=walker.nextNode()))nodes.push(n);
  nodes.forEach(function(tn){var s=tn.nodeValue,out='',map=[];for(var i=0;i<s.length;i++){var x=norm1(s.charAt(i));for(var k=0;k<x.length;k++){out+=x.charAt(k);map.push(i)}}
   var at=out.indexOf(qn);while(at>=0){var a=map[at],b=map[at+qn.length-1]+1;if(b>a){try{var r=document.createRange();r.setStart(tn,a);r.setEnd(tn,b);acc.push(r)}catch(e){}}at=out.indexOf(qn,at+qn.length)}
  })}
 function paintHl(acc){if(!hiOK())return;try{if(!acc.length){CSS.highlights.delete('nx-hl');return}var H=new Highlight();acc.forEach(function(r){H.add(r)});CSS.highlights.set('nx-hl',H)}catch(e){}}
 /* a card with nothing in it (filled by another module only when it has something to say) never shows as an empty white strip */
 function emptyCard(c){if(c.classList.contains('nx-gone'))return true;if(c.querySelector('input,select,textarea,button,img,svg,canvas,table,a[href]'))return false;return !c.textContent.replace(/\s+/g,'').length}
 function nRes(n){if(isEn())return n+(n===1?' result':' results');return n===1?'نتيجة واحدة':n===2?'نتيجتين':n<=10?n+' نتائج':n+' نتيجة'}
 /* R233: the search names the matching SETTINGS (label / title / button / note), each one a row with its section, and the row takes you to it */
 function secName(k,nav){var a=nav&&nav.querySelector('[data-set-sec="'+k+'"]');if(!a)return '';var cl=a.cloneNode(true);[].forEach.call(cl.querySelectorAll('.nx-lk-chip'),function(x){x.remove()});return cl.textContent.replace(/\s+/g,' ').trim()}
 function unitTx(e){var w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT,null),n,o=[];while((n=w.nextNode())){if(n.nodeValue.trim()&&!/^(SCRIPT|STYLE|TEXTAREA|SELECT|OPTION)$/.test(n.parentNode.nodeName))o.push(n.nodeValue.trim())}return o.join(' ')}
 function nameOf(e){var cl=e.cloneNode(true);[].forEach.call(cl.querySelectorAll('small,p,.nx-src,button,.nx-i,.nx-sw-st,[hidden],input,select,textarea'),function(x){x.remove()});return unitTx(cl)||unitTx(e)}
 function shortTx(t){t=t.replace(/\s+/g,' ').trim();return t.length>58?t.slice(0,56)+'…':t}
 function collect(c,terms,ents,nav){var before=ents.length,walker=document.createTreeWalker(c,NodeFilter.SHOW_TEXT,{acceptNode:function(n){var p=n.parentNode;if(!p||!n.nodeValue.trim())return NodeFilter.FILTER_REJECT;if(/^(SCRIPT|STYLE|TEXTAREA|SELECT|OPTION)$/.test(p.nodeName)||p.closest('.nx-lkmsg'))return NodeFilter.FILTER_REJECT;return NodeFilter.FILTER_ACCEPT}}),n,seen=[],k=c.getAttribute('data-sec'),ttl=c.querySelector('h2,h3,h4'),sn=secName(k,nav);
  while((n=walker.nextNode())){var tx=norm(n.nodeValue).replace(/\s+/g,' ');if(!terms.some(function(t){return tx.indexOf(t)>=0}))continue;var un=n.parentNode.closest('label,h2,h3,h4,summary,legend,button,.noRow,li,td,th,p,small')||n.parentNode;if(!c.contains(un)||un===c)un=n.parentNode;if(/^(P|SMALL)$/.test(un.nodeName)){var up=un.parentNode&&un.parentNode.closest('label,summary,legend,.noRow,li,td,th');if(up&&c.contains(up)&&up!==c)un=up}if(seen.indexOf(un)>=0)continue;seen.push(un);
   var nm=shortTx(nameOf(un));if(!nm)continue;if(!/^(LABEL|H[234]|SUMMARY|LEGEND|BUTTON|LI|TD|TH)$/.test(un.nodeName)&&!un.classList.contains('noRow'))continue;if(/^(LI|TD|TH)$/.test(un.nodeName)&&/…$/.test(nm)&&!un.classList.contains('noRow'))continue;/* R236: a bare explanation paragraph is never a result */ents.push({el:un,ctl:un.htmlFor?document.getElementById(un.htmlFor):null,name:nm,sec:k,secName:sn,card:ttl?shortTx(ttl.textContent):'',head:/^H[234]$/.test(un.nodeName),desc:false})}
  if(ents.length===before)ents.push({el:ttl||c,ctl:null,name:ttl?shortTx(ttl.textContent):sn,sec:k,secName:sn,card:'',head:true})}
 var resHid=false,resQ='';
 function drawRes(ents,nav,q,lockedN){var rail=nav&&nav.parentNode,box=$i('nxSetRes');if(!rail)return;if(!q||!ents.length){if(box)box.remove();resT=[];return}
  if(!box){box=document.createElement('div');box.id='nxSetRes';box.className='nx-set-res';box.setAttribute('role','list');var ql=$i('nxSetQ');rail.insertBefore(box,ql?ql.nextSibling:nav)}
  var ql2=$i('nxSetQ');if(nav&&window.innerWidth<=800){box.style.setProperty('--nxrt',(nav.offsetTop+nav.offsetHeight+8)+'px')}else box.style.removeProperty('--nxrt');box.style.setProperty('--nxq',(ql2&&!ql2.hidden?ql2.offsetHeight+4:0)+'px');if(q!==resQ){resQ=q;resHid=false}box.hidden=resHid;box.textContent='';resT=ents.slice(0,8);resT.forEach(function(e,i){var b=document.createElement('button');b.type='button';b.className='nx-res-b';b.setAttribute('role','listitem');b.setAttribute('data-nx-go',i);var a=document.createElement('b');a.textContent=e.name;var c2=document.createElement('span');c2.textContent=e.secName+(e.card&&e.card!==e.name?' › '+e.card:'');b.appendChild(a);b.appendChild(c2);box.appendChild(b)});
  if(ents.length>8){var mo=document.createElement('div');mo.className='nx-res-more';mo.textContent=T('و '+(ents.length-8)+' نتيجة كمان — اكتب كلمة أدق','and '+(ents.length-8)+' more — type a more exact word');box.appendChild(mo)}}
 function flash(e){[].forEach.call(document.querySelectorAll('.nx-flash'),function(x){x.classList.remove('nx-flash')});[e.el,e.ctl].forEach(function(x){if(!x)return;x.classList.remove('nx-flash');void x.offsetWidth;x.classList.add('nx-flash');setTimeout(function(){x.classList.remove('nx-flash')},2800)})}
 function goRes(i){var e=resT[i];if(!e||!e.el||!e.el.isConnected)return;var g0=document.querySelector('#novaPageView .nova-settings-grid'),nv0=document.querySelector('#novaPageView .nova-set-nav'),si0=$i('novaSetSearch');if(g0&&activeSec!=='all'&&activeSec!==e.sec){activeSec=e.sec;userMoved=true;applyView(g0,nv0,si0?si0.value:'')}var rb=$i('nxSetRes');resHid=true;if(rb)rb.hidden=true;var qh=$i('nxSetQ');if(qh)qh.hidden=true;var pv=$i('novaPageView');if(pv){var r=e.el.getBoundingClientRect(),pr=pv.getBoundingClientRect();pvTo(pv,pv.scrollTop+r.top-pr.top-Math.round(pv.clientHeight*0.3))}touchSec=e.sec;touchEl=e.ctl||e.el;flash(e);stSave()}
 function syncLock(){var g=document.querySelector('#novaPageView .nova-settings-grid[data-secs]');if(!g)return;var nav=document.querySelector('#novaPageView .nova-set-nav'),sinp=$i('novaSetSearch'),p0=prevLk,cap=anchorCap();applyView(g,nav,sinp?sinp.value:'');syncAp();/* R240 item 8: locked cards are compact (title + lock line) and unlocking re-opens them: the reader stays ON THE SAME CARD (its top at the top of the screen) whichever way the height changed */if(prevLk!==p0&&cap&&!cap.top){cap.rel=0;keep=cap;anchorPut();keepRun()}}
 function mkBox(id,cls,g){var p=$i(id);if(!p){p=document.createElement('div');p.id=id;p.className=cls;p.setAttribute('role','status');g.insertBefore(p,g.firstChild)}return p}
 function dropBox(id){var p=$i(id);if(p)p.remove()}
 function syncAp(){var rail=document.querySelector('#novaPageView .nova-set-rail');if(!rail)return;var slot=$i('nxSetAp');if(!slot){slot=document.createElement('div');slot.id='nxSetAp';slot.className='nx-set-ap';rail.insertBefore(slot,rail.firstChild)}
  var lk=isLocked(),chip=$i('nxScopeChip');
  if(lk){if(chip&&chip.parentNode===slot)slot.removeChild(chip);var lw=slot.querySelector('.nx-ap-lk');if(!lw){slot.textContent='';lw=document.createElement('div');lw.className='nx-ap-lk';var n1=document.createElement('button');n1.type='button';n1.className='nx-lk-n';var t1=document.createElement('b');var t2=document.createElement('small');n1.appendChild(t1);n1.appendChild(t2);var n3=document.createElement('button');n3.type='button';n3.className='nx-lk-t';var bb=document.createElement('button');bb.type='button';bb.className='nx-set-ap-btn';bb.setAttribute('data-nx-ask','');lw.appendChild(n1);lw.appendChild(n3);lw.appendChild(bb);slot.appendChild(lw)}
   lw.querySelector('b').textContent=T('الإعدادات مقفولة','Settings are locked');lw.querySelector('small').textContent=T('اعتماد صاحب / مدير يفتح باقي الأقسام','An owner / manager approval opens the other sections');lw.querySelector('.nx-lk-t').textContent=T('الأجهزة شغّالة من غير اعتماد','Devices work without approval');lw.querySelector('.nx-set-ap-btn').textContent=T('اعتماد','Approve');slot.hidden=false;slot.setAttribute('data-st','locked')}
  else{var ob=slot.querySelector('.nx-ap-lk'),had=!!ob;if(ob)ob.remove();if(chip&&chip.parentNode!==slot)slot.appendChild(chip);var hold=had&&!slot.firstChild;slot.hidden=!slot.firstChild&&!hold;slot.setAttribute('data-st',slot.firstChild||hold?'open':'none');if(hold)setTimeout(syncAp,350)}
  /* nav labels: locked sections say why */
  var nav=rail.querySelector('.nova-set-nav');if(nav)[].forEach.call(nav.querySelectorAll('a[data-set-sec]'),function(a){var k=a.getAttribute('data-set-sec');var chip0=a.querySelector('.nx-lk-chip');if(lk&&k!=='devices'&&k!=='all'){a.setAttribute('data-locked',T('اعتماد','approval'));if(!chip0){chip0=document.createElement('span');chip0.className='nx-lk-chip';chip0.setAttribute('aria-hidden','true');a.appendChild(chip0)}var cn=({general:['الصيدلية','Pharmacy'],sale:['البيع','Sales'],sync:['الربط','Links'],accounts:['الحسابات','Accounts'],backup:['النسخ','Backup'],about:['النظام','About']})[k]||['',''],ct=T('اعتماد','approval')+'\n'+T(cn[0],cn[1]);if(chip0.getAttribute('data-nx-cn')!==ct){chip0.textContent='';var c1=document.createElement('b');c1.textContent=T('اعتماد','approval');var c2=document.createElement('small');c2.textContent=T(cn[0],cn[1]);chip0.appendChild(c1);chip0.appendChild(c2);chip0.setAttribute('data-nx-cn',ct)}chip0.setAttribute('title',T('اعتماد '+secName(k,nav),'Approval: '+secName(k,nav)))}else{a.removeAttribute('data-locked');if(chip0)chip0.remove()}})}
 function placePanel(){var rail=document.querySelector('#novaPageView .nova-set-rail'),sw=document.querySelector('#novaPageView .nova-set-search-wrap');if(!rail||!sw||innerWidth<801)return;var rr=rail.getBoundingClientRect(),sr=sw.getBoundingClientRect();if(!rr.width)return;var right=(rr.left+rr.right)/2>innerWidth/2,avail=right?rr.left-28:innerWidth-rr.right-28,w=Math.max(260,Math.min(460,Math.round(avail))),l=right?Math.round(rr.left-14-w):Math.round(rr.right+14);rail.style.setProperty('--nxft',Math.round(sr.top)+'px');rail.style.setProperty('--nxfl',l+'px');rail.style.setProperty('--nxfw',w+'px')}
 function phoneTop(){var r=document.querySelector('#novaPageView .nova-set-rail'),sw=document.querySelector('#novaPageView .nova-set-search-wrap');if(r&&sw)r.style.setProperty('--nxst',(sw.offsetTop+sw.offsetHeight+4)+'px');placePanel()}
 /* R243 item 3: in «show all sections» every section title folds / unfolds its cards with one press; the state lives for the whole session */
 var fold={};try{fold=JSON.parse(window.sessionStorage.getItem('nxSecFold')||'{}')||{}}catch(_){fold={}}
 function applyFold(g,all,q){var foldOn=all&&!q;[].forEach.call(g.children,function(c){if(c.classList.contains('nova-setting-card')){var k=c.getAttribute('data-sec');c.classList.toggle('nx-fold',!!(foldOn&&fold[k]&&!c.classList.contains('nova-sec-hide')))}else if(c.classList.contains('nova-set-sec')){var k2=c.id.replace('set-sec-',''),on=foldOn&&!c.classList.contains('nova-sec-hide');c.classList.toggle('nx-fold-h',on);if(on){c.setAttribute('role','button');c.setAttribute('tabindex','0');c.setAttribute('aria-expanded',fold[k2]?'false':'true');c.setAttribute('data-nx-ft',fold[k2]?T('فتح القسم','Open section'):T('طي القسم','Fold section'))}else{c.removeAttribute('role');c.removeAttribute('tabindex');c.removeAttribute('aria-expanded');c.removeAttribute('data-nx-ft')}}})}
 document.addEventListener('click',function(e){var h=e.target&&e.target.closest&&e.target.closest('.nova-set-sec.nx-fold-h');if(!h)return;var k=h.id.replace('set-sec-',''),g=h.parentNode;var pvF=document.getElementById('novaPageView'),y0=h.getBoundingClientRect().top;if(pvF)pvF.style.paddingBottom='';fold[k]=!fold[k];try{window.sessionStorage.setItem('nxSecFold',JSON.stringify(fold))}catch(_){}applyFold(g,true,'');
  /* R245: the pressed title keeps its exact place — if folding the last section shortens the page so far that the browser would clamp the scroll, a temporary bottom space keeps the scroll range (cleared when the view changes) */
  if(pvF){var d=h.getBoundingClientRect().top-y0;if(Math.abs(d)>.5){if(d>0){var pb=parseFloat(getComputedStyle(pvF).paddingBottom)||0;pvF.style.setProperty('padding-bottom',(pb+d+2)+'px','important')}pvF.scrollTop+=d;var d2=h.getBoundingClientRect().top-y0;if(Math.abs(d2)>.5)pvF.scrollTop+=d2}}},true);
 document.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.classList&&e.target.classList.contains('nx-fold-h')){e.preventDefault();e.target.click()}},true);
 function applyView(g,nav,qStr){
  if(!g)return;phoneTop();
  var q=norm(qStr),qn=q.replace(/\s+/g,' '),locked=isLocked(),cnt0=0,acc=[],terms=q?expand(q):[];
  var cards=[].filter.call(g.children,function(c){return c.classList.contains('nova-setting-card')});
  var heads=[].filter.call(g.children,function(c){return c.classList.contains('nova-set-sec')});
  var hit=0,lockedHit=0,ents=[];
  if(prevLk===false&&locked&&activeSec!=='devices')keepLk=true;if(!locked)keepLk=false;prevLk=locked;
  [].forEach.call(g.querySelectorAll('.nx-lkmsg'),function(x){x.remove()});cards.forEach(function(c){c.classList.remove('nx-lk')});
  clearHl();
  g.dataset.q='';
  if(q){
   cards.forEach(function(c){
    var k=c.getAttribute('data-sec'),emp=emptyCard(c),tx=emp?'':norm(c.textContent),match=!emp&&terms.some(function(t){return tx.indexOf(t)>=0}),lk=locked&&k!=='devices';
    if(match&&lk)lockedHit++;
    if(match&&!lk){hit++;terms.forEach(function(t){hl(c,t.replace(/\s+/g,' '),acc)});collect(c,terms,ents,nav)}
   });
   /* R239: the entry that NAMES what was typed comes first (ضريبة -> VAT), synonyms and list rows after it */var rk=function(e){var nn=norm(e.name).replace(/\s+/g,' ');return (e.head?20:e.desc?10:0)+(terms.some(function(t){return nn.indexOf(t)>=0})?0:3)+(e.el&&e.el.classList&&e.el.classList.contains('noRow')?2:0)};ents.forEach(function(e,i){e.__i=i});ents.sort(function(a,b){return rk(a)-rk(b)||a.__i-b.__i});
  }
  /* R234: typing never changes what is shown (section + place stay); only pressing a result moves */
  g.dataset.secMode=activeSec==='all'?'all':'one';
  cards.forEach(function(c){
   var k=c.getAttribute('data-sec'),lkc=locked&&k!=='devices',show=(activeSec==='all'||k===activeSec)&&(!lkc||keepLk)&&!emptyCard(c);
   if(show&&activeSec!=='all')cnt0++;
   c.classList.toggle('nova-sec-hide',!show);if(show&&lkc)c.classList.add('nx-lk');
  });
  heads.forEach(function(h){
   var k=h.id.replace('set-sec-',''),hideLock=locked&&k!=='devices'&&!keepLk;
   h.classList.toggle('nova-sec-hide',hideLock||(activeSec!=='all'&&(k!==activeSec||cnt0<=1)));
  });
  applyFold(g,activeSec==='all',q);
  paintHl(acc);
  cards.forEach(function(c){if(c.classList.contains('nx-lk')){var m=document.createElement('div');m.className='nx-lkmsg';var mi=document.createElement('div');var mb=document.createElement('b');mb.textContent=T('القسم ده مقفول','This section is locked');var ms=document.createElement('span');ms.textContent=T('محتاج اعتماد صاحب / مدير','Needs an owner / manager approval');var mk=document.createElement('button');mk.type='button';mk.setAttribute('data-nx-ask','');mk.textContent=T('اعتماد','Approve');mi.appendChild(mb);mi.appendChild(ms);mi.appendChild(mk);m.appendChild(mi);c.appendChild(m)}});
  drawRes(ents,nav,q,lockedHit);
  var tot=(q?ents.length:hit)+lockedHit;
  /* empty / locked boxes */
  var rs0=$i('novaProfReset');if(rs0){var rt0=T('مسح البيانات وإرجاع الافتراضي','Clear data and restore defaults');if(rs0.textContent!==rt0)rs0.textContent=rt0}
  var em=$i('nxSetEmpty'),lp=$i('nxSetLock');
  dropBox('nxSetEmpty');
  var needLock=locked&&activeSec!=='devices'&&!keepLk;
  if(needLock){lp=mkBox('nxSetLock','nx-set-lock',g);lp.innerHTML='';var lb=document.createElement('b');lb.textContent=(q?(hit?T('فيه '+nRes(lockedHit)+' كمان في أقسام محتاجة اعتماد صاحب / مدير','There '+(lockedHit===1?'is ':'are ')+nRes(lockedHit)+' more in sections that need owner / manager approval'):T('النتايج دي في أقسام محتاجة اعتماد صاحب / مدير','These matches are in sections that need owner / manager approval')):T('القسم ده محتاج اعتماد صاحب / مدير','This section needs an owner / manager approval'));lp.appendChild(lb);var ls=document.createElement('span');ls.textContent=T('«الطابعات والأجهزة» شغّالة من غير اعتماد.','«Printers and devices» work without approval.');lp.appendChild(ls);var lbtn=document.createElement('button');lbtn.type='button';lbtn.className='btn btn-primary';lbtn.setAttribute('data-nx-ask','');lbtn.textContent=T('اعتماد صاحب / مدير','Owner / manager approval');lp.appendChild(lbtn);if(activeSec==='all'&&!q){var nv0=document.querySelector('.nova-set-nav'),ln0=[];['general','sale','sync','accounts','backup','about'].forEach(function(k0){var n0=secName(k0,nv0);if(n0)ln0.push(n0)});if(ln0.length){var lnn=document.createElement('div');lnn.className='nx-lk-names';lnn.textContent=T('الأقسام المقفولة: ','Locked sections: ')+ln0.join(' · ');lp.appendChild(lnn)}}if(em&&em.nextSibling!==lp)g.insertBefore(lp,em?em.nextSibling:g.firstChild)}else dropBox('nxSetLock');
  /* the query line (total first; what needs approval right under it, with the approval button in the same place) + the rail marker */
  var ql=$i('nxSetQ'),xb=$i('nxSetX'),sinp=$i('novaSetSearch');
  if(xb)xb.hidden=!q;
  if(ql){ql.textContent='';if(q){ql.hidden=!!(resHid&&resQ===q);var qt=qStr.trim(),h1=document.createElement('b');h1.className='nx-q1';h1.textContent=tot?T(nRes(tot)+' لـ «'+qt+'»',nRes(tot)+' for “'+qt+'”'):T('لا توجد نتائج لـ «'+qt+'»','No results for “'+qt+'”');ql.appendChild(h1);var h0=document.createElement('span');h0.className='nx-q3';h0.textContent=tot?T('البحث شغّال عربي وإنجليزي','Search works in Arabic and English'):T('جرّب كلمة تانية، أو اضغط × وارجع للأقسام. البحث شغّال عربي وإنجليزي.','Try another word, or press × to go back. Search works in Arabic and English.');ql.appendChild(h0);
    if(lockedHit){var h2=document.createElement('span');h2.className='nx-q2';h2.textContent=hit?T('منها '+lockedHit+' في أقسام محتاجة اعتماد','of which '+lockedHit+' in sections that need approval'):T('في أقسام محتاجة اعتماد صاحب / مدير','in sections that need owner / manager approval');ql.appendChild(h2);var ab=document.createElement('button');ab.type='button';ab.className='nx-q-ask';ab.setAttribute('data-nx-ask','');ab.textContent=T('اعتماد صاحب / مدير','Owner / manager approval');ql.appendChild(ab)}
    ql.setAttribute('data-n',tot)}else{ql.hidden=true}}
  var bx=$i('nxSetRes');if(bx)bx.style.setProperty('--nxq',(ql&&!ql.hidden?ql.offsetHeight+4:0)+'px');
  if(nav){[].forEach.call(nav.querySelectorAll('[data-nx-res]'),function(x){x.remove()});
   [].forEach.call(nav.querySelectorAll('[data-set-sec]'),function(a){if(a.getAttribute('data-set-sec')===activeSec)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
   }
 }
 function goSec(k,g,nav,sinp,focus){
  try{var pvG=document.getElementById('novaPageView');if(pvG&&pvG.style.paddingBottom)pvG.style.paddingBottom=''}catch(_){}
  activeSec=k;keepLk=false;searchFrom=null;touchSec=null;touchEl=null;if(sinp&&sinp.value)sinp.value='';
  [].forEach.call(nav.querySelectorAll('[data-set-sec]'),function(x){x.removeAttribute('aria-current')});var a=nav.querySelector('[data-set-sec="'+k+'"]');if(a){a.setAttribute('aria-current','true');try{a.scrollIntoView({inline:'nearest',block:'nearest'})}catch(_){}}
  applyView(g,nav,'');userMoved=true;
  var sc=$i('novaPageView');if(sc)sc.scrollTo({top:0});
  if(focus){var t=activeSec==='all'?g.querySelector('.nova-set-sec'):g.querySelector('.nova-setting-card:not(.nova-sec-hide)');if(t){if(!t.classList.contains('nx-fold-h'))t.setAttribute('tabindex','-1');t.focus({preventScroll:true})}}
  stSave()}
 function enhance(){var g=document.querySelector('#novaPageView .nova-settings-grid');if(!g||g.getAttribute('data-secs'))return;g.setAttribute('data-secs','1');
  var cards=[].filter.call(g.children,function(c){return c.classList.contains('nova-setting-card')}),groups={};
  cards.forEach(function(c){var s=secOf(c);c.setAttribute('data-sec',s);(groups[s]=groups[s]||[]).push(c)});
  var wrap=document.createElement('div');wrap.className='nova-set-layout';g.parentNode.insertBefore(wrap,g);
  var rail=document.createElement('div');rail.className='nova-set-rail';
  var swrap=document.createElement('div');swrap.className='nova-set-search-wrap';
  var sinp=document.createElement('input');sinp.type='search';sinp.id='novaSetSearch';sinp.className='nova-page-search';
  sinp.placeholder=T('ابحث بالعربي أو English','Search in Arabic or English');
  sinp.setAttribute('aria-label',T('ابحث في الإعدادات','Search settings'));
  swrap.appendChild(sinp);
  var xb=document.createElement('button');xb.type='button';xb.id='nxSetX';xb.className='nx-set-x';xb.hidden=true;xb.setAttribute('aria-label',T('مسح البحث','Clear search'));xb.textContent='×';swrap.appendChild(xb);
  var ql=document.createElement('div');ql.id='nxSetQ';ql.className='nx-set-q';ql.hidden=true;ql.setAttribute('role','status');ql.setAttribute('aria-live','polite');
  var nav=document.createElement('nav');nav.className='nova-set-nav';nav.setAttribute('aria-label',T('أقسام الإعدادات','Settings sections'));
  var seenGrp={};
  SECS.forEach(function(s){var k=s[0],gr=s[3];if(!groups[k])return;
   if(!seenGrp[gr]){seenGrp[gr]=1;var ge=mkGrp(gr);if(ge)nav.appendChild(ge)}
   groups[k].sort(function(a,b){return cardOrd(a)-cardOrd(b)});
   var hd=document.createElement('h2');hd.className='nova-set-sec';hd.id='set-sec-'+k;hd.textContent=T(s[1],s[2]);g.appendChild(hd);groups[k].forEach(function(c){g.appendChild(c)});
   var a=document.createElement('a');a.href='#set-sec-'+k;a.setAttribute('data-set-sec',k);a.textContent=T(s[1],s[2]);nav.appendChild(a)});
  var allLink=document.createElement('a');allLink.href='#set-sec-all';allLink.className='nova-set-all';allLink.setAttribute('data-set-sec','all');allLink.textContent=T('عرض كل الأقسام','All sections');nav.appendChild(allLink);
  rail.appendChild(swrap);rail.appendChild(ql);rail.appendChild(nav);
  wrap.appendChild(rail);wrap.appendChild(g);
  var has=function(k){return k==='all'||SECS.some(function(s){return s[0]===k&&groups[k]})};
  var st=stLoad(),lk=isLocked();
  if(activeSec&&!has(activeSec))activeSec=null;
  if(!activeSec&&st&&has(st.sec))activeSec=st.sec;
  if(!activeSec)activeSec=lk&&groups.devices?'devices':(groups.general?'general':(SECS.find(function(s){return groups[s[0]]})||['all'])[0]);
  var qv=(st&&st.q)||'';if(qv){sinp.value=qv;sinp.__q=true;searchFrom=st.from&&has(st.from)?st.from:null;touchSec=st.touch&&has(st.touch)?st.touch:null}
  var curLink=nav.querySelector('[data-set-sec="'+activeSec+'"]')||nav.querySelector('[data-set-sec]');
  if(curLink)curLink.setAttribute('aria-current','true');
  var deb=null;
  /* R230: clearing the search puts the reader back in the section they were in BEFORE the search (remembered when the first letter is typed) */
  function clearQ(focus){var tgt=touchSec&&has(touchSec)?touchSec:searchFrom,te=touchEl,rTop=(!te&&!touchSec&&searchTop!=null)?searchTop:null;searchTop=null;if(tgt&&has(tgt))activeSec=tgt;searchFrom=null;touchSec=null;touchEl=null;sinp.value='';sinp.__q=false;applyView(g,nav,'');
   /* R231: what the reader touched in the results stays under their eyes */
   if(te&&te.isConnected&&te.getClientRects().length){try{te.scrollIntoView({block:'center',behavior:'instant'})}catch(x){}}else if(rTop!=null){var pvc=$i('novaPageView');if(pvc)pvTo(pvc,rTop)}
   if(focus)sinp.focus({preventScroll:true});stSave()}
  var noteTouch=function(e){if(!sinp.value)return;var c=e.target.closest&&e.target.closest('.nova-setting-card');if(c&&c.getAttribute('data-sec')&&!e.target.closest('[data-nx-ask],[data-nx-clrq]')){touchSec=c.getAttribute('data-sec');touchEl=e.target}};
  g.addEventListener('focusin',noteTouch,true);g.addEventListener('click',noteTouch,true);g.addEventListener('input',noteTouch,true);
  sinp.addEventListener('input',function(){if(sinp.value&&!sinp.__q){searchFrom=activeSec;searchTop=scTop()}sinp.__q=!!sinp.value;if(!sinp.value){clearQ(false);return}applyView(g,nav,sinp.value);clearTimeout(deb);deb=setTimeout(stSave,150)});
  sinp.addEventListener('keydown',function(e){if(e.key==='Escape'&&sinp.value){e.preventDefault();e.stopPropagation();clearQ(false)}});
  xb.addEventListener('click',function(){clearQ(true)});
  wrap.addEventListener('click',function(e){
   if(e.target.closest&&e.target.closest('[data-nx-clrq]')){clearQ(true);return}
   if(e.target.closest&&e.target.closest('[data-nx-ask]')){var ac=e.target.closest('.nova-setting-card'),ak=ac&&ac.getAttribute('data-sec');if(ak&&activeSec!=='all'&&!sinp.value)wantSec=ak;askApproval()}
   var gb=e.target.closest&&e.target.closest('[data-nx-go]');if(gb){e.preventDefault();goRes(+gb.getAttribute('data-nx-go'))}
  });
  nav.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-set-sec]');if(!a)return;e.preventDefault();
   var k=a.getAttribute('data-set-sec')||'general';wantSec=k;
   if(isLocked()&&k!=='devices'&&k!=='all'){askApproval(function(){goSec(k,g,nav,sinp,true)});return}
   goSec(k,g,nav,sinp,true);
  });
  applyView(g,nav,sinp.value);syncAp();
  /* put the reader back where they were: same scroll, same search */
  if(keep){anchorPut()}else if(st&&st.t>0&&!userMoved){var want=st.t,tries=0,put=function(){if(userMoved)return;var sc=$i('novaPageView');if(sc)pvTo(sc,want);if(document.scrollingElement&&!(sc&&sc.scrollTop))document.scrollingElement.scrollTop=want;if(++tries<4)setTimeout(put,180)};put()}
  fixNav();
 }
 /* R231: the reader's place survives a language switch: the first visible card and how far into it, restored after the page re-renders (texts change height, so a pixel offset would not do) */
 function visCards(){var gr=document.querySelector('#novaPageView .nova-settings-grid[data-secs]');return gr?[].filter.call(gr.children,function(c){return (c.classList.contains('nova-setting-card')||c.classList.contains('nova-set-sec'))&&!c.classList.contains('nova-sec-hide')&&c.getClientRects().length}):[]}
 /* R233: #novaPageView has scroll-behavior:smooth — every programmatic correction must be instant or it animates (measured 55px of transient movement) */
 function pvTo(pv,t){try{pv.scrollTo({top:t,behavior:'instant'})}catch(e){pv.scrollTop=t}}
 function anchorCap(){var pv=$i('novaPageView');if(!pv)return null;var pt=pv.getBoundingClientRect().top,L=visCards();for(var i=0;i<L.length;i++){var r=L[i].getBoundingClientRect();if(r.bottom>pt+8)return{i:i,id:L[i].id||'',rel:(pt-r.top)/Math.max(1,r.height),top:pv.scrollTop<=2,sec:activeSec}}return null}
 function anchorPut(){if(!keep)return;var pv=$i('novaPageView'),L=visCards();if(keep.sw){var se=document.querySelector('#novaPageView .nova-settings-grid .nova-lang-switch');if(pv&&se&&se.getClientRects().length){pvTo(pv,pv.scrollTop+Math.round(se.getBoundingClientRect().top-pv.getBoundingClientRect().top-keep.off));lastPut=Date.now()}return}var c=keep.id?$i(keep.id):L[keep.i];if(!pv)return;if(keep.top){pvTo(pv,0);lastPut=Date.now();return}if(!c||!c.getClientRects().length)return;var r=c.getBoundingClientRect(),pt=pv.getBoundingClientRect().top;pvTo(pv,pv.scrollTop+Math.round(r.top-pt+keep.rel*r.height));lastPut=Date.now()}
 var keepTok=0,keepOff=null;function keepRun(){var my=++keepTok,n=0;if(keepOff)keepOff();var evs=['wheel','touchstart','keydown','mousedown'],stop=function(){keep=null;keepOff&&keepOff()};keepOff=function(){evs.forEach(function(t){document.removeEventListener(t,stop,true)});keepOff=null};evs.forEach(function(t){document.addEventListener(t,stop,true)});[150,450,900,1500,2400].forEach(function(ms){setTimeout(function(){if(my!==keepTok)return;if(keep)anchorPut();if(++n===5){keep=null;keepOff&&keepOff()}},ms)})}
 function fixNav(){var dl=$i('novaDlvTab');if(dl){var t=T('التوصيل','Delivery');if(dl.textContent.trim()!==t)dl.textContent=t}}
 function place(){var g=document.querySelector('#novaPageView .nova-settings-grid[data-secs]');if(!g)return;
  var raw=[].filter.call(g.children,function(c){return c.classList&&c.classList.contains('nova-setting-card')&&!c.getAttribute('data-sec')});
  if(!raw.length)return;
  var nav=document.querySelector('#novaPageView .nova-set-nav'),allLink=nav&&nav.querySelector('[data-set-sec="all"]');
  if(gObs)gObs.disconnect();
  raw.forEach(function(c){var k=secOf(c),ord=cardOrd(c);c.setAttribute('data-sec',k);
   var hd=document.getElementById('set-sec-'+k);
   if(!hd){var idx=-1;SECS.forEach(function(s,i){if(s[0]===k)idx=i});hd=document.createElement('h2');hd.className='nova-set-sec';hd.id='set-sec-'+k;hd.textContent=T(SECS[idx][1],SECS[idx][2]);
    var next=null;for(var i=idx+1;i<SECS.length&&!next;i++)next=document.getElementById('set-sec-'+SECS[i][0]);g.insertBefore(hd,next);g.insertBefore(c,next);
    if(nav){var a=document.createElement('a');a.href='#set-sec-'+k;a.setAttribute('data-set-sec',k);a.textContent=T(SECS[idx][1],SECS[idx][2]);
     var gr=SECS[idx][3],na=null;for(var j=idx+1;j<SECS.length&&!na;j++)na=nav.querySelector('[data-set-sec="'+SECS[j][0]+'"]');
     var ref=na||allLink;
     if(!nav.querySelector('[data-set-grp="'+gr+'"]')){var ge=mkGrp(gr),gi=GRPS.findIndex(function(x){return x[0]===gr}),ng=null;for(var m=gi+1;m<GRPS.length&&!ng;m++)ng=nav.querySelector('[data-set-grp="'+GRPS[m][0]+'"]');var grpRef=na&&na.previousElementSibling&&na.previousElementSibling.classList.contains('nova-set-grp')?na.previousElementSibling:(ng||ref);if(ge)nav.insertBefore(ge,grpRef)}
     nav.insertBefore(a,ref)}
   }else{var end=hd.nextElementSibling;while(end&&!end.classList.contains('nova-set-sec')&&cardOrd(end)<=ord)end=end.nextElementSibling;g.insertBefore(c,end)}
  });
  var sinp=document.getElementById('novaSetSearch');
  applyView(g,nav,sinp?sinp.value:'');syncAp();
  if(gObs&&window.MutationObserver)gObs.observe(g,{childList:true});
 }
 var gObs=null,hookPend=false;function hookNow(){hookPend=false;enhance();var g=document.querySelector('#novaPageView .nova-settings-grid[data-secs]');if(!g&&gObs){gObs.disconnect();gObs=null;hookNow.g=null}if(g&&window.MutationObserver&&g!==hookNow.g){hookNow.g=g;if(gObs)gObs.disconnect();gObs=new MutationObserver(function(){if(document.querySelector('#novaPageView .nova-settings-grid[data-secs]> .nova-setting-card:not([data-sec])'))place()});gObs.observe(g,{childList:true})}place()}
 function hook(){if(hookPend)return;hookPend=true;Promise.resolve().then(hookNow)}
 var v=document.getElementById('novaPageView');if(v&&window.MutationObserver)new MutationObserver(hook).observe(v,{childList:true});hook();
 /* R229: language / page memory + live lock sync */
 document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('.nova-lang-btn[data-lang]')){var si=$i('novaSetSearch');if(si&&si.value){var tg=touchSec||searchFrom;if(tg)activeSec=tg;searchFrom=null;touchSec=null;touchEl=null;si.value='';si.__q=false;syncLock()}keep=anchorCap();var lsw=e.target.closest('.nova-settings-grid .nova-lang-switch'),pvv=$i('novaPageView');if(lsw&&pvv&&lsw.getClientRects().length){keep={sw:1,off:lsw.getBoundingClientRect().top-pvv.getBoundingClientRect().top}}if(keep){keepRun()}stSave();setTimeout(fixNav,250);setTimeout(fixNav,900)}},true);
 window.addEventListener('resize',placePanel);
 document.addEventListener('focusin',function(e){if(e.target&&e.target.id==='novaSetSearch')placePanel();if(e.target&&e.target.id==='novaSetSearch'&&resHid){resHid=false;var rb=$i('nxSetRes'),qr=$i('nxSetQ');if(rb)rb.hidden=false;if(qr&&qr.childNodes.length)qr.hidden=false}});
 var pv=$i('novaPageView');if(pv)pv.addEventListener('scroll',function(){if(Date.now()-lastPut>250)userMoved=true;clearTimeout(stSave.t);stSave.t=setTimeout(stSave,200)},{passive:true});
 new MutationObserver(function(){if(document.body.dataset.activePage!=='settings'){stClear();activeSec=null;userMoved=false}}).observe(document.body,{attributes:true,attributeFilter:['data-active-page']});
 window.addEventListener('nx-scope-approved',function(){setTimeout(syncLock,0)});
 var lastLk=null,lastEm='';setInterval(function(){if(document.body.dataset.activePage!=='settings')return;var lk=isLocked(),gg=document.querySelector('#novaPageView .nova-settings-grid[data-secs]'),es=gg?[].filter.call(gg.children,function(c){return c.classList.contains('nova-setting-card')&&emptyCard(c)}).length+'':'';if(lk!==lastLk||es!==lastEm){lastLk=lk;lastEm=es;syncLock()}else syncAp()},700);
 /* direct open on #settings: the card fillers load after the first render, so redraw once everything is loaded */
 window.addEventListener('load',function(){if(document.body.dataset.activePage!=='settings')return;var c=document.getElementById('novaAuthCard');if(c&&c.children.length)return;var tb=document.querySelector('.nova-tab[data-page=settings]');if(tb)tb.click()});
})();/* R229 — Settings for the rushed cashier: one save model, one-press undo (toast + Ctrl+Z), leave guard, printers & devices journey.
   Instant controls (switches, selects, numbers) save on the change itself and say so with an undo toast; form cards (profile, sale rules)
   keep one fixed Save button inside the card (Enter saves, «غير محفوظ» badge, leave-warning). */
(function(){
 if(window.__nx229)return;window.__nx229=1;
 var d=document,w=window,mute=0,UNDO=[],tTimer=null;
 function isEn(){try{return localStorage.getItem('nova-rx-language')==='en'}catch(e){return false}}
 function T(a,e){return isEn()?e:a}
 /* R231: «before → after» reads left-to-right in English; in Arabic (right-to-left) the same logical order reads «before ← after» */
 function ARW(){return isEn()?' → ':' ← '}
 function $(i){return d.getElementById(i)}
 function onSet(){return !!(d.body&&d.body.dataset.activePage==='settings')}
 function esc(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 function hm(ts){try{return new Date(ts).toLocaleTimeString(isEn()?'en-GB':'ar-EG',{hour:'2-digit',minute:'2-digit'})}catch(e){return ''}}
 /* ---- toast with «تراجع» ---- */
 function belowRef(el){var n=el.nextElementSibling;while(n&&!n.getClientRects().length)n=n.nextElementSibling;if(n)return n;var c=el.parentElement&&el.parentElement.closest('.nova-setting-card');while(c&&c.id!=='novaPageView'){var q=c.nextElementSibling;while(q&&!q.getClientRects().length)q=q.nextElementSibling;if(q)return q;c=c.parentElement}return null}
 var nxComp=null;
 function dropToast(pin){var el=$('nxSetToast'),pv=$('novaPageView'),cky=el&&el.getAttribute('data-nx-ky'),t0=pin&&pin.getBoundingClientRect?pin.getBoundingClientRect().top:null;
  /* R241 item 1: a deleted row's undo bar does not collapse when it is dismissed (×, the next press, a key): it becomes a quiet empty place of the SAME height, so nothing around the row moves when it goes. The place is released by the next list change (render / approvers redraw) or by leaving the section. */
  if(el&&el.classList.contains('nx-st-slot')&&el.parentNode){/* R244 item 2: a closed undo bar leaves NO empty dashed place behind — the list closes onto its real rows; what sits at or below the closed place stays exactly where it was (the page scroll gives the collapsed height back), so the close moves nothing below */var rf=(pin&&pin.isConnected&&pin)||belowRef(el);if(rf){pin=rf;t0=rf.getBoundingClientRect().top}else t0=null}
  if(el)el.remove();[].forEach.call(d.querySelectorAll('.nx-note-off'),function(n){n.classList.remove('nx-note-off')});var ndl=$('noList');if(ndl){ndl.style.removeProperty('min-width');[].forEach.call(ndl.querySelectorAll(':scope>p[data-nx-h]'),function(p){p.removeAttribute('data-nx-h');p.style.display=''})}[].forEach.call(d.querySelectorAll('.nx-apv-list>.nx-apv-none[data-nx-h]'),function(p){p.removeAttribute('data-nx-h');p.style.display=''});if(t0!==null&&pv&&pin.isConnected){var dl=pin.getBoundingClientRect().top-t0;if(Math.abs(dl)>0.5){pvTo2(pv,pv.scrollTop+dl);if(keepSc)keepSc.top=pv.scrollTop;if(cky)nxComp={k:cky,dl:dl,ts:Date.now()}}}if(typeof unwatch==='function')unwatch()}
 /* R231: a strip at the bottom of the page scroller is ALWAYS kept free while Settings is open (64px), so a toast appearing or going away changes nothing on the page — zero movement, and it sits over no control. On the phone the strip is the gap above the bottom bar (the bar itself stays where it is). */
 var BAND=64,bandKey='';
 function reserve(){var pv=$('novaPageView');if(!pv)return;
  if(!onSet()){if(pv.__nxBand)unband();return}
  var cs0=getComputedStyle(pv);if(!/auto|scroll/.test(cs0.overflowY))return;
  var key=w.innerWidth+'x'+w.innerHeight;if(pv.__nxBand&&key===bandKey)return;
  unband();var nav=$('novaBottomNav'),nr=nav&&nav.getClientRects().length?nav.getBoundingClientRect():null,inFlow=!!(nr&&nr.height&&getComputedStyle(nav).position!=='fixed'),cs=getComputedStyle(pv),pr=pv.getBoundingClientRect();
  var bottomEdge=inFlow?nr.top:w.innerHeight,free=Math.max(0,bottomEdge-pr.bottom),cut=Math.max(0,BAND-free);
  if(cut>0&&pr.height-cut>160){pv.style.setProperty('max-height',Math.round(pr.height-cut)+'px','important');if(inFlow)pv.style.setProperty('margin-bottom',((parseFloat(cs.marginBottom)||0)+cut)+'px','important')}
  pv.__nxBand=1;bandKey=key}
 function unband(){var pv=$('novaPageView');if(pv){pv.style.removeProperty('max-height');pv.style.removeProperty('margin-bottom');pv.__nxBand=0;bandKey=''}}
 w.addEventListener('resize',function(){bandKey='';reserve()});
 function placeToast(el){var nav=$('novaBottomNav'),nr=nav&&nav.getClientRects().length?nav.getBoundingClientRect():null;el.style.bottom=(nr&&nr.height&&w.innerWidth<801?Math.round(w.innerHeight-nr.top)+4:(BAND-56)/2)+'px'}
 /* R237 items 1,3,4: EVERY toast of Settings (desktop) is an overlay next to the control that was just pressed / changed / blamed (<=150px), and it NEVER covers another control: the best free spot is searched on a grid around the pressed control (controls and text are obstacles), and the toast moves away by itself if the page changes under it (e.g. «إلغاء التعديل» appears). Phone keeps the fixed bottom toast. */
 var offAnc=null;
 function mkAnc(el){if(!el||!el.getBoundingClientRect||!el.closest)return null;var card=el.closest('.nova-setting-card');if(!card||!card.closest('#novaPageView')||el.closest('#nxSetToast'))return null;var r=el.getBoundingClientRect(),row=el.closest('.noRow'),g=el.closest('.nx-dmy'),a={card:card,el:el,l:r.left,r:r.right,t:r.top,b:r.bottom,ts:Date.now(),row:!!row};if(g){var q=g.getBoundingClientRect();a.l=q.left;a.r=q.right;a.t=q.top;a.b=q.bottom;a.el=g}if(row){a.kd=row.getAttribute('data-kind');a.ky=row.getAttribute('data-key');var rs=[].slice.call(d.querySelectorAll('#noList .noRow')),rq=row.getBoundingClientRect(),nx=rs[rs.indexOf(row)+1];a.ri=rs.indexOf(row);a.rh=rq.height;a.rw=rq.width;a.rl=rq.left;a.rt=rq.top;a.rs=row.classList.contains('noStopped');a.rp=nx?nx.getBoundingClientRect().top-rq.top:rq.height;a.del=el.getAttribute&&el.getAttribute('data-act')==='delete';/* R244: deleting the ONLY stopped row also takes its «الموقوفة» header away — the undo bar keeps that height too (it was a 39px jump) */var hdr0=a.rs&&row.previousElementSibling&&row.previousElementSibling.classList.contains('noStopHd')&&!(nx&&nx.classList.contains('noStopped'))?row.previousElementSibling:null;a.hh=hdr0?Math.max(0,Math.round(rq.top-(hdr0.previousElementSibling?hdr0.previousElementSibling.getBoundingClientRect().bottom:$('noList').getBoundingClientRect().top))):0}
  /* R241 item 1: the approvers list works the same way — the press is measured against its row, so a removal (which waits for the approval dialog) can still put its undo bar in the row's place */
  var ar=el.closest('.nx-apv-row');if(ar&&ar.parentElement){var rs2=[].slice.call(ar.parentElement.querySelectorAll(':scope>.nx-apv-row')),rq2=ar.getBoundingClientRect(),nx2=rs2[rs2.indexOf(ar)+1];a.apv=1;a.ri=rs2.indexOf(ar);a.rh=rq2.height;a.rw=rq2.width;a.rl=rq2.left;a.rt=rq2.top;a.rs=false;a.rp=nx2?nx2.getBoundingClientRect().top-rq2.top:rq2.height;a.del=el.getAttribute&&el.getAttribute('data-apv-del')!==null}return a}
 w.__nxAnc=function(el){try{return mkAnc(el)}catch(x){return null}};
 var CTL='button,input:not([type=hidden]),select,textarea,a[href],summary,[role=button]';
 d.addEventListener('click',function(e){if(!onSet())return;var b=e.target.closest&&e.target.closest(CTL+',label');if(b&&b.tagName==='LABEL')b=b.querySelector(CTL)||b.closest('.nx-fs-row')||b;if(b)offAnc=mkAnc(b)},true);
 d.addEventListener('change',function(e){if(onSet()&&e.target)offAnc=mkAnc(e.target)},true);
 d.addEventListener('keydown',function(e){if(onSet()&&e.key==='Enter'&&e.target&&e.target.tagName!=='TEXTAREA')offAnc=mkAnc(e.target)},true);
 function freshAnc(){return offAnc&&Date.now()-offAnc.ts<4000?offAnc:null}
 function obstacles(card,win,textToo){var pv=$('novaPageView'),o=[],ov=function(r){return r.right>win.l&&r.left<win.r&&r.bottom>win.t&&r.top<win.b};
  [].forEach.call(pv.querySelectorAll(CTL),function(e){if(e.closest('#nxSetToast')||!e.getClientRects().length)return;var r=e.getBoundingClientRect();if(r.width>1&&r.height>1&&ov(r))o.push([r.left,r.top,r.right,r.bottom])});
  if(textToo){var tw=d.createTreeWalker(pv,NodeFilter.SHOW_TEXT,null),n,rg=d.createRange();while((n=tw.nextNode())){if(!n.nodeValue.trim())continue;var p=n.parentElement;if(!p||/^(SCRIPT|STYLE|OPTION)$/.test(p.tagName)||p.closest('#nxSetToast'))continue;if(textToo===2&&!p.closest('p,small,label,h2,h3,h4,.nx-foot-note,.nx-src,legend,summary,li,.nx-autosave,.nx-dmy-h,.nx-dmy,[id$=H]'))continue;var hb=p.closest('.nx-dmy-h,[id$=H]');if(hb){var r0=hb.getBoundingClientRect();if(r0.width>2&&r0.height>2&&ov(r0))o.push([r0.left,r0.top,r0.right,r0.bottom]);continue}rg.selectNodeContents(n);[].forEach.call(rg.getClientRects(),function(r){if(r.width>2&&r.height>2&&ov(r))o.push([r.left,r.top,r.right,r.bottom])})}}
  return o}
 /* R239 item 4: a DELETED row is replaced, in the same place, by its own undo bar (same height): nothing moves, the bar is 0px from the press and covers nothing; it closes with the next action */
 function placeSlot(el,a){var box=a&&a.apv?(a.card&&a.card.querySelector('.nx-apv-list')):$('noList');if(!box||!a||!a.del||!(a.ri>=0)||Date.now()-a.ts>4000)return false;var rows=box.querySelectorAll(a.apv?':scope>.nx-apv-row':'.noRow'),ref=rows[a.ri]||null;el.classList.add('nx-st-slot');el.setAttribute('data-nx-ky',(a.kd||'')+':'+(a.ky||''));var hd=ref&&!a.rs&&ref.classList.contains('noStopped')&&ref.previousElementSibling&&ref.previousElementSibling.classList.contains('noStopHd')?ref.previousElementSibling:null;if(hd)ref=hd;el.style.height=Math.round(((hd?a.rh:a.rp)||a.rh||56)+(a.hh||0))+'px';el.style.left='';el.style.top='';el.style.maxWidth='';if(a.rw&&box.getBoundingClientRect().width<a.rw-1)box.style.minWidth=Math.round(a.rw)+'px';[].forEach.call(box.querySelectorAll(':scope>p:not(.noStopHd),:scope>.nx-apv-none'),function(p){p.setAttribute('data-nx-h','1');p.style.display='none'});/* the empty-list line waits while the bar holds the row's place (nothing below moves) */box.insertBefore(el,ref||(rows.length?null:box.firstChild));
  /* R240 item 2: the undo button lands EXACTLY on the spot the pressed Delete occupied (same size, relative to the row, so scroll changes cannot shift it) — one press back, zero mouse travel; the words sit on the reading-start side and never run under it */
  var u=el.querySelector('.nx-st-u'),tx=el.querySelector('.nx-st-t');if(u&&tx&&a.r>a.l&&a.rl!==undefined){var sr=el.getBoundingClientRect(),rtl=w.getComputedStyle(box).direction==='rtl',ul=a.l-a.rl,ut=a.t-a.rt+(a.hh||0),uw=a.r-a.l,uh=a.b-a.t,UW=Math.max(uw,96),UH=Math.max(uh,44);/* R243 item 2: the Undo pill is never narrower than 96px nor shorter than 44px (the whole word shows); it grows around its centre so the centre stays on the centre of the pressed Delete */ul=ul-(UW-uw)/2;ut=ut-(UH-uh)/2;uw=UW;uh=UH;u.style.cssText='position:absolute;left:'+Math.round(ul)+'px;top:'+Math.round(ut)+'px;width:'+Math.round(uw)+'px;height:'+Math.round(uh)+'px;margin:0;box-sizing:border-box;padding:0 10px;white-space:nowrap;overflow:visible;font-size:15px';var av=rtl?sr.width-(ul+uw):ul;tx.style.maxWidth=Math.max(60,Math.round(av-16))+'px';tx.style.flex='0 1 auto';var xx=el.querySelector('.nx-st-x');if(xx)xx.style.marginInlineStart='auto'}return true}
 /* R240 item 6: editing a coupon / offer opens its form AT the edited row (inside the visible part of the screen, nothing scrolls): the form box leaves its place, a same-size hole keeps the page from jumping, and Save / Cancel put it back — the page is exactly where it was */
 var edPan=null,edPre={},edAT=0,edRowTop=null;
 /* the form is measured BEFORE the edit mode adds its «why» line + Cancel button (that growth is what used to push the list down): the hole keeps exactly the pre-edit height */
 d.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('#noList [data-act="edit"]');if(!b)return;['noOfferGrid','noCouponGrid'].forEach(function(id){var g=$(id);if(g&&g.getClientRects().length&&!g.classList.contains('nx-edpan'))edPre[id]=g.getBoundingClientRect().height});var pv=$('novaPageView'),rw0=b.closest('.noRow');edRowTop=rw0&&pv?rw0.getBoundingClientRect().top-pv.getBoundingClientRect().top:null;if(pv){clearTimeout(edAT);pv.style.setProperty('overflow-anchor','none')}},true);
 function edRelease(){clearTimeout(edAT);edAT=setTimeout(function(){var pv=$('novaPageView');if(pv&&!edPan)pv.style.removeProperty('overflow-anchor')},600)}
 function edClose(){edRelease();if(!edPan)return;var g=edPan.g,ph=edPan.ph;g.classList.remove('nx-edin');g.classList.remove('nx-edstay');if(ph&&ph.parentNode){ph.parentNode.insertBefore(g,ph);ph.remove()}edPan=null}
 /* R242 item 4: NO empty hole while editing. Deep in the list (the page is scrolled past the form's place) the form opens IN THE FLOW under the edited row, its old place collapses to nothing and the page scroll gives exactly that height back, so the edited row stays on the same screen line; near the top of the page (not enough scroll to give back) the form simply STAYS in its own place — nothing moves, no hole — and only its growth is absorbed by the scroll. Either way the edited row does not move; Save / Cancel put everything back and 580 backToRow returns the page to the row's own place. */
 function edOpen(kd){edClose();var card=$('novaOffersCard'),g=$(kd==='coupon'?'noCouponGrid':'noOfferGrid'),row=card&&card.querySelector('#noList .noEditing'),pv=$('novaPageView');if(!card||!g||!row||!pv||!g.getClientRects().length)return;
  var gr=g.getBoundingClientRect(),cs=w.getComputedStyle(g),pt=pv.getBoundingClientRect().top,rt0=edRowTop!=null?edRowTop:row.getBoundingClientRect().top-pt,hole=Math.round((edPre[g.id]||gr.height)+(parseFloat(cs.marginTop)||0)+(parseFloat(cs.marginBottom)||0)),af=d.activeElement;
  var pin=function(){var dl=row.getBoundingClientRect().top-pt-rt0;if(Math.abs(dl)>0.5)pvTo2(pv,pv.scrollTop+dl)};
  if(pv.scrollTop+24<hole){g.classList.add('nx-edstay');edPan={g:g,ph:null};pin()}
  else{var ph=d.createElement('div');ph.className='nx-edhole';ph.setAttribute('aria-hidden','true');ph.style.cssText='height:0!important;min-height:0!important;margin:0!important;padding:0!important;border:0!important;overflow:hidden!important';
   g.parentNode.insertBefore(ph,g);row.parentNode.insertBefore(g,row.nextSibling);g.classList.add('nx-edin');edPan={g:g,ph:ph};pin()}
  /* moving a node drops its focus: the field being typed in gets it back */if(af&&g.contains(af)&&d.activeElement!==af){try{af.focus({preventScroll:true})}catch(_){/* hidden */}}
  var pr=pv.getBoundingClientRect(),rr=row.getBoundingClientRect(),gb=g.getBoundingClientRect().bottom,acB=(g.querySelector('.nova-prof-ac,.nova-prof-acts')||g).getBoundingClientRect().bottom,lim=Math.min(pr.bottom,w.innerHeight)-8,nav=$('novaBottomNav');if(nav&&nav.getClientRects().length&&w.innerWidth<801)lim=Math.min(lim,nav.getBoundingClientRect().top-8);
  /* R243 item 6: only as much scrolling as Save / Cancel need to show (they sit right under the row); the rest of the form may stay partly below the fold (at most 120px extra is pulled in) */var nA=Math.max(acB-lim,0),need=nA+Math.min(Math.max(gb-lim-nA,0),120),room=rr.top-(Math.max(pr.top,0)+(w.innerWidth<801?84:8));if(need>0&&room>0)pvTo2(pv,pv.scrollTop+Math.min(need,room))}
 d.addEventListener('nova-offers-edit',function(e){var ph=e.detail&&e.detail.phase;if(ph==='start')edOpen(e.detail.kind);else edClose()});
 /* R240 items 3/5/11: a toast caused by a form (Add / Save / Reset / Enter / a date error) lives in that form's RESERVED slot: the offers / coupons grids keep a slot right under the Add row, the profile / sale cards use their save-note line. It is in the flow, so it pushes nothing, covers no text and stays inside its card. */
 function slotNotes(){var rs=d.querySelectorAll('#noList .noRow'),c={offer:[0,0],coupon:[0,0]};[].forEach.call(rs,function(r){var k=r.getAttribute('data-kind')==='coupon'?'coupon':'offer';c[k][r.classList.contains('noStopped')?1:0]++});
  [['noOfferGrid','offer',T('العروض','offers')],['noCouponGrid','coupon',T('الكوبونات','coupons')]].forEach(function(x){var g=$(x[0]),n=g&&g.querySelector(':scope>.nx-fslot>.nx-slot-note');if(n){var t=T('شغّال دلوقتي: ','Active now: ')+c[x[1]][0]+' '+x[2]+(c[x[1]][1]?T(' · موقوف: ',' · stopped: ')+c[x[1]][1]:'');if(n.textContent!==t)n.textContent=t}})}
 function mkSlots(){[].forEach.call(d.querySelectorAll('#noOfferGrid,#noCouponGrid'),function(g){if(!g.querySelector(':scope>.nx-fslot')){var s=d.createElement('div');s.className='nx-fslot';var n=d.createElement('span');n.className='nx-slot-note';s.appendChild(n);g.appendChild(s)}});var lb=$('noList');if(lb&&!lb.__nxSN&&window.MutationObserver){lb.__nxSN=1;new MutationObserver(slotNotes).observe(lb,{childList:true,subtree:true,attributes:true,attributeFilter:['class']})}slotNotes()}
 function formHost(a){mkSlots();var e=a&&a.el;if(!e||!e.isConnected)return null;var g=e.closest('#noOfferGrid,#noCouponGrid');if(g)return g.querySelector(':scope>.nx-fslot');if(e.closest('#noList'))return null;var am=e.closest('#novaApproversCard');if(am&&!e.closest('.nx-apv-row'))return am.querySelector('.nx-apv-msg');var c=e.closest('.nova-setting-card');return c&&c.querySelector('.nx-form-foot:not(.nx-facts)')||null}
 function confPlace(el,a){var host=a.apv?(a.card&&a.card.querySelector('.nx-apv-msg')):(function(){mkSlots();var g=$(a.kd==='offer'?'noOfferGrid':'noCouponGrid');return g&&g.querySelector(':scope>.nx-fslot')})();if(!host||!host.getClientRects().length)return false;var hr=host.getBoundingClientRect(),pvq=$('novaPageView'),pq=pvq?pvq.getBoundingClientRect():{top:0,bottom:w.innerHeight},lim=Math.min(pq.bottom,w.innerHeight),nv=$('novaBottomNav');if(nv&&nv.getClientRects().length&&w.innerWidth<801)lim=Math.min(lim,nv.getBoundingClientRect().top);var off=hr.top<Math.max(pq.top,0)-1||hr.bottom>lim+1;el.classList.add('nx-st-f');el.style.left=el.style.top=el.style.maxWidth='';host.appendChild(el);if(off)flashRow(a);return true}
 function flashRow(a){if(!a||!a.kd)return;var r=d.querySelector(rowSel(a.kd,a.ky));if(!r)return;r.classList.add('nx-flash');setTimeout(function(){r.classList.remove('nx-flash')},1600)}
 function placeForm(el,a){if(!a||Date.now()-a.ts>4000)return false;var host=formHost(a);if(!host)return false;/* a toast the reader cannot see is no toast: when the form's place is off-screen (Enter pressed in a field far above Save) the old bottom bar is used */var hr=host.getBoundingClientRect(),pvq=$('novaPageView'),pq=pvq?pvq.getBoundingClientRect():{top:0,bottom:w.innerHeight},lim=Math.min(pq.bottom,w.innerHeight),nv=$('novaBottomNav');if(nv&&nv.getClientRects().length&&w.innerWidth<801)lim=Math.min(lim,nv.getBoundingClientRect().top);if(hr.top<Math.max(pq.top,0)-1||hr.bottom>lim+1)return false;el.classList.add('nx-st-f');el.style.left=el.style.top=el.style.maxWidth='';host.appendChild(el);return true}
 /* R239 item 5: ONE toast at a time, and it closes with the first thing the reader does next (a press anywhere else, a key) — never lingers over a note */
 var toastBorn=0;
 function onAct(e){var t=$('nxSetToast');if(!t||!onSet()||Date.now()-toastBorn<400)return;var tg=e.target;if(tg&&tg.closest&&tg.closest('#nxSetToast'))return;if(e.type==='keydown'&&(e.ctrlKey||e.metaKey||e.altKey||/^(Control|Shift|Alt|Meta|CapsLock)$/.test(e.key)))return;var pin=tg&&tg.closest&&tg.closest('.noRow');clearTimeout(tTimer);dropToast(t.classList.contains('nx-st-slot')?pin:null)}
 d.addEventListener('click',onAct,true);d.addEventListener('keydown',onAct,true);
 function placeSide(el,a){if(!a||Date.now()-a.ts>4000||w.innerWidth<801)return false;var card=a.card;if(!card||!card.isConnected||!card.getClientRects().length)return false;var pv=$('novaPageView');if(!pv)return false;var tg=null;
  if(a.ky){var rw=d.querySelector('#noList .noRow[data-kind="'+a.kd+'"][data-key="'+a.ky+'"]');tg=rw&&(rw.querySelector('[data-act=stop],[data-act=resume]')||rw.querySelector('button'))}else if(a.el&&a.el.isConnected&&a.el.getClientRects().length)tg=a.el;
  var na=tg?mkAnc(tg):null;if(na){na.ts=a.ts;a=na}if(!card.contains(el)){el.classList.add('nx-st-side');card.appendChild(el)}
  var pr=pv.getBoundingClientRect(),cr=card.getBoundingClientRect(),X0=Math.max(pr.left,0,cr.left)+6,X1=Math.min(pr.right,w.innerWidth,cr.right)-6,Y0=Math.max(pr.top,0,cr.top)+6,Y1=Math.min(pr.bottom,w.innerHeight,cr.bottom)-6,best=null,GAP=3,STEP=6;
  el.style.left='0px';el.style.top='0px';el.style.right='auto';el.style.width='max-content';
  [[420],[300],[240],[200]].forEach(function(mw){el.style.maxWidth=mw[0]+'px';var tw=el.offsetWidth,th=el.offsetHeight;if(!tw||!th)return;
   var win={l:a.l-tw-170,r:a.r+tw+170,t:a.t-th-170,b:a.b+th+170};
   [true,2,false].forEach(function(tt,pi){var ob=obstacles(card,win,tt);
    for(var x=Math.max(X0,Math.floor(win.l));x+tw<=Math.min(X1,win.r);x+=STEP){for(var y=Math.max(Y0,Math.floor(win.t));y+th<=Math.min(Y1,win.b);y+=STEP){
     var dx=Math.max(0,a.l-(x+tw),x-a.r),dy=Math.max(0,a.t-(y+th),y-a.b),ds=Math.sqrt(dx*dx+dy*dy);if(ds<GAP+1)continue;var sc=ds+pi*60+Math.abs((x+tw/2)-(a.l+a.r)/2)*0.02+Math.abs((y+th/2)-(a.t+a.b)/2)*0.02;if(best&&sc>=best.sc)continue;
     var ok=true;for(var i=0;i<ob.length;i++){var q=ob[i];if(x<q[2]+GAP&&x+tw>q[0]-GAP&&y<q[3]+GAP&&y+th>q[1]-GAP){ok=false;break}}
     if(ok)best={sc:sc,x:x,y:y,w:tw,h:th,mw:mw[0],pass:pi,ds:ds}}}})});
  var mode='near';if(!best){el.style.maxWidth='420px';var bw=el.offsetWidth,bh=el.offsetHeight;best={x:Math.min(Math.max(X0,a.l),X1-bw),y:Math.min(a.b+GAP+2,Y1-bh),w:bw,h:bh,mw:420};mode='below'}
  else if(best.pass)mode='near-text';el.style.maxWidth=best.mw+'px';el.style.left=Math.round(best.x-cr.left-card.clientLeft)+'px';el.style.top=Math.round(best.y-cr.top-card.clientTop)+'px';el.setAttribute('data-nx-mode',mode);el.__nxA=a;return true}
 var tObs=null,tChk=[];
 function toastCovers(el){var tr=el.getBoundingClientRect(),hit=false;[].forEach.call($('novaPageView').querySelectorAll(CTL),function(e){if(hit||e.closest('#nxSetToast')||!e.getClientRects().length)return;var r=e.getBoundingClientRect();if(r.width>1&&r.height>1&&r.left<tr.right&&r.right>tr.left&&r.top<tr.bottom&&r.bottom>tr.top)hit=true});return hit}
 /* R238: a toast that the page scroll (clamped after a delete) pushed under the top bar / below the fold is unreachable: re-place it */
 function toastOut(el){var pv=$('novaPageView');if(!pv)return false;var tr=el.getBoundingClientRect(),pr=pv.getBoundingClientRect();return tr.top<Math.max(pr.top,0)-1||tr.bottom>Math.min(pr.bottom,w.innerHeight)+1}
 function unwatch(){if(tObs){tObs.disconnect();tObs=null}tChk.forEach(clearTimeout);tChk=[]}
 function watchToast(el){unwatch();var a=el.__nxA;if(!a||!el.isConnected)return;var card=a.card,pend=0,fix=function(){pend=0;if(!el.isConnected){if(!el.__gone&&a.card&&!a.card.isConnected){el.__gone=1;el.classList.remove('nx-st-side');el.style.left='';el.style.top='';el.style.maxWidth='';el.removeAttribute('data-nx-mode');d.body.appendChild(el);reserve();placeToast(el)}return}if(toastCovers(el)||toastOut(el)){a.ts=Date.now();placeSide(el,a)}};
  try{tObs=new MutationObserver(function(ms){if(pend)return;for(var i=0;i<ms.length;i++)if(!el.contains(ms[i].target)){pend=setTimeout(fix,30);return}});tObs.observe(card,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class','style','disabled','data-editing']})}catch(e){}
  [160,500,1200].forEach(function(ms){tChk.push(setTimeout(fix,ms))});d.addEventListener('click',function h(){if(!el.isConnected){d.removeEventListener('click',h,true);return}setTimeout(fix,60);setTimeout(fix,300)},true)}
 function toast(msg,entry,ms,anc){dropToast();unwatch();clearTimeout(tTimer);toastBorn=Date.now();var a=anc||freshAnc();offAnc=null;if(entry)entry.anc=a;
  var el=d.createElement('div');el.id='nxSetToast';el.setAttribute('role','status');el.setAttribute('aria-live','polite');el.dir=isEn()?'ltr':'rtl';
  var s=d.createElement('span');s.className='nx-st-t';s.textContent=msg;s.title=msg;el.appendChild(s);
  if(entry){var u=d.createElement('button');u.type='button';u.className='nx-st-u';u.textContent=T('تراجع','Undo');u.addEventListener('click',function(){runUndo(entry)});el.appendChild(u)}
  var x=d.createElement('button');x.type='button';x.className='nx-st-x';x.setAttribute('aria-label',T('إغلاق','Close'));x.textContent='×';x.addEventListener('click',function(){clearTimeout(tTimer);dropToast()});el.appendChild(x);
  if(entry&&placeSlot(el,a)){}else if(a&&a.conf){/* R244 item 3: the «undone» confirmation sits in the reserved message line of the form of its own list (covers nothing, moves nothing); when that line is off-screen the restored row itself flashes instead — nothing is ever drawn over the bottom of the screen */if(!confPlace(el,a)){flashRow(a);return}}else if(placeForm(el,a)){}else if(placeSide(el,a))watchToast(el);else{d.body.appendChild(el);reserve();placeToast(el)}if(!el.classList.contains('nx-st-slot'))tTimer=setTimeout(function(){if(el.parentNode)dropToast()},ms||(a&&el.classList.contains('nx-st-side')?30000:20000))}
 d.addEventListener('click',function(e){var n=e.target&&e.target.closest&&e.target.closest('.nova-set-nav a');if(n)[].forEach.call(d.querySelectorAll('.nx-ghost'),function(g){g.remove()})},true);
 function rec(label,undo,ul,anc){var e={label:label,undo:undo,ul:ul,ts:Date.now()};UNDO.push(e);if(UNDO.length>20)UNDO.shift();toast(label,e,0,anc);return e}
 w.__nxSetRec=rec;
 function runUndo(e){var i=UNDO.indexOf(e);if(i>=0)UNDO.splice(i,1);mute++;try{e.undo()}catch(x){}setTimeout(function(){mute=Math.max(0,mute-1)},120);var um=e.label;try{if(typeof e.ul==='function')um=e.ul()}catch(x){}var ca=e.anc?cpAnc(e.anc):null;if(ca&&(ca.kd||ca.apv))ca.conf=1;if(ca&&nxComp&&nxComp.k===(ca.kd||'')+':'+(ca.ky||'')&&Date.now()-nxComp.ts<600000){var pvc=$('novaPageView');if(pvc){pvTo2(pvc,pvc.scrollTop-nxComp.dl);if(keepSc)keepSc.top=pvc.scrollTop}nxComp=null}toast(T('تم التراجع — ','Undone — ')+um,null,8000,ca)}
 d.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.nx-lk-t');if(b){var a=d.querySelector('.nova-set-nav [data-set-sec="devices"]');if(a)a.click()}var nb=e.target.closest&&e.target.closest('.nx-lk-n');if(nb){var ab=d.querySelector('#nxSetAp .nx-set-ap-btn');if(ab)ab.click()}},true);
 d.addEventListener('change',function(e){var t=e.target;if(t&&t.id==='nxFullscreen'){var sp=d.querySelector('.nx-sw-st[data-for="nxFullscreen"]');if(sp)sp.textContent=t.checked?T('شغّال','On'):T('مقفول','Off')}},true);
 function cpAnc(x){var o={},k;for(k in x)o[k]=x[k];o.ts=Date.now();return o}
 /* R237 item 8: deleting a row (and undoing it) keeps the page scroll and the next row exactly where the eye / mouse is: when the page got shorter than the scroll position the missing room is reserved under the grid */
 var keepSc=null;
 function fixSc(){if(!keepSc||Date.now()-keepSc.ts>1800)return;var pv=$('novaPageView');if(!pv)return;var df=keepSc.top-pv.scrollTop;if(df<=1)return;var g=pv.querySelector('.nova-settings-grid');if(df>0&&g)g.style.setProperty('margin-bottom',((parseFloat(g.style.marginBottom)||0)+df)+'px','important');pvTo2(pv,keepSc.top)}
 d.addEventListener('click',function(e){if(!onSet())return;var t=e.target,b=t.closest&&t.closest('#noList [data-act="delete"],#nxSetToast .nx-st-u'),n=t.closest&&t.closest('.nova-set-nav a');if(n){var g0=d.querySelector('#novaPageView .nova-settings-grid');if(g0)g0.style.removeProperty('margin-bottom');return}if(!b)return;var pv=$('novaPageView');if(!pv)return;keepSc={top:pv.scrollTop,ts:Date.now()};[30,120,300,700,1300].forEach(function(ms){setTimeout(fixSc,ms)})},true);
 function lastUndo(){for(var i=UNDO.length-1;i>=0;i--){if(Date.now()-UNDO[i].ts<600000)return UNDO[i];UNDO.splice(i,1)}return null}
 /* ---- instant controls: commit on change, remember the value before ---- */
 function cardH(e){var c=e.closest&&e.closest('.nova-setting-card'),h=c&&c.querySelector('h3');return h?h.textContent.replace(/\s+/g,' ').trim():''}
 var INST={
  nxFullscreen:{name:function(){return T('شاشة كاملة تلقائي','Full screen automatically')},get:function(e){return !!e.checked},fmt:function(v){return v?T('شغّال','On'):T('مقفول','Off')},set:function(e,v){e.checked=!!v;var sp=document.querySelector('.nx-sw-st[data-for="nxFullscreen"]');if(sp)sp.textContent=v?T('شغّال','On'):T('مقفول','Off')}},
  novaInvoicePrinter:{name:function(){return T('طابعة الفواتير','Invoice printer')},get:function(e){return e.value},fmt:function(v,e){for(var i=0;i<e.options.length;i++)if(e.options[i].value===v)return e.options[i].textContent;return v},set:function(e,v){e.value=v}},
  novaNearExpiryDays:{name:cardH,get:function(e){return String(e.value).trim()},fmt:function(v){return v===''?T('فاضي','empty'):v},set:function(e,v){e.value=v}},
  novaVatRate:{name:cardH,get:function(e){return String(e.value).trim()},fmt:function(v){return v===''?T('فاضي','empty'):v},set:function(e,v){e.value=v}}
 };
 function cvInit(){Object.keys(INST).forEach(function(id){var e=$(id);if(e&&e.__nxcv===undefined)e.__nxcv=INST[id].get(e)})}
 d.addEventListener('change',function(ev){var t=ev.target,c=t&&INST[t.id];if(!c||!onSet())return;var prev=t.__nxcv;
  setTimeout(function(){var nx=c.get(t);if(prev===undefined){t.__nxcv=nx;return}if(nx===prev)return;t.__nxcv=nx;if(mute)return;
   var nm=typeof c.name==='function'?c.name(t):c.name;
   rec(nm+': '+c.fmt(prev,t)+ARW()+c.fmt(nx,t),function(){c.set(t,prev);t.__nxcv=prev;t.dispatchEvent(new Event('change',{bubbles:true}))},function(){return nm+': '+T('رجع لـ ','Back to ')+c.fmt(prev,t)})},0)},true);
 d.addEventListener('keydown',function(ev){var t=ev.target;if(ev.key!=='Enter'||ev.isComposing||!t||!INST[t.id]||t.tagName!=='INPUT'||t.type==='checkbox')return;ev.preventDefault();t.blur();setTimeout(function(){try{t.focus()}catch(e){}},0)},true);
 /* ---- form cards: one fixed Save button, Enter saves, «غير محفوظ» badge, baseline for before/after ---- */
 function offState(){try{return JSON.stringify(w.novaOffers.list())}catch(e){return''}}
 var FORMS=[
  {card:'novaPharmacyProfileCard',save:'novaProfSave',reset:'novaProfReset',state:function(){try{return JSON.stringify(w.novaPharmacyProfile.get())}catch(e){return''}}},
  {card:'novaSaleSettingsCard',save:'nssSave',state:function(){try{return w.novaSaleSettings.discountLimit()+'|'+w.novaSaleSettings.roundStep()}catch(e){return''}}},
  /* R230: offers and coupons use the same model: «غير محفوظ», Enter adds, a toast with «تراجع», the leave guard; nothing is added or switched on without the button (or Enter) */
  {card:'novaOffersCard',save:'noAdd',h3:0,kind:'offer',quiet:1,fields:['noType','noItems','noCats','noBuy','noGet','noPct','noFrom','noFromM','noFromY','noTo','noToM','noToY'],state:offState},
  {card:'novaOffersCard',save:'ncAdd',h3:1,kind:'coupon',quiet:1,fields:['ncCode','ncKind','ncValue','ncMin','ncTo','ncToM','ncToY','ncMax'],state:offState}
 ];
 function fieldEls(c,F){return F&&F.fields?F.fields.map($).filter(Boolean):[].slice.call(c.querySelectorAll('input,select,textarea'))}
 function h3Of(F){var c=$(F.card),hs=c?c.querySelectorAll('h3'):[];return hs[F.h3||0]||null}
 function snap(c,F){var o={};fieldEls(c,F).forEach(function(e){if(!e.id||e.type==='button')return;o[e.id]=e.type==='checkbox'?e.checked:e.value});return o}
 function setSnap(c,o){Object.keys(o).forEach(function(k){var e=$(k);if(!e)return;if(e.type==='checkbox')e.checked=!!o[k];else e.value=o[k]})}
 function diff(a,b){return Object.keys(b).filter(function(k){return a[k]!==b[k]})}
 function fdesc(c,id){var l=c.querySelector('label[for="'+id+'"]');if(!l)return id;var n=l.childNodes[0];return (n&&n.nodeType===3?n.textContent:l.textContent).replace(/\s+/g,' ').trim()}
 function fshow(c,id,v){var e=$(id);if(e&&e.tagName==='SELECT'){for(var i=0;i<e.options.length;i++)if(e.options[i].value===String(v))return e.options[i].textContent}return v===''?T('فاضي','empty'):v}
 function formOf(el){if(!el||!el.closest)return null;var c=el.closest('.nova-setting-card');if(!c)return null;for(var i=0;i<FORMS.length;i++){var F=FORMS[i];if(F.card!==c.id)continue;if(F.fields){if(F.fields.indexOf(el.id)>=0||el.id===F.save)return F}else return F}return null}
 /* R239 item 12: «unsaved» counts only a VALID change — a half-typed or impossible date is not a change yet */
 var DTRI={noFrom:['noFrom','noFromM','noFromY'],noTo:['noTo','noToM','noToY'],ncTo:['ncTo','ncToM','ncToY']};
 function dateOK(a,b,c){a=String(a||'');b=String(b||'');c=String(c||'');if(!a&&!b&&!c)return true;if(!a||!b||!c)return false;var D=+a,M=+b,Y=+c;if(!(M>=1&&M<=12)||c.length!==4||!(Y>=2000&&Y<=2100))return false;return D>=1&&D<=new Date(Y,M,0).getDate()}
 function validSnap(F,sn){var o={},k;for(k in sn)o[k]=sn[k];if(F.base)Object.keys(DTRI).forEach(function(t){var ids=DTRI[t];if(!(ids[0] in sn))return;if(!dateOK(sn[ids[0]],sn[ids[1]],sn[ids[2]]))ids.forEach(function(id){if(id in F.base)o[id]=F.base[id]})});return o}
 function isDirty(F){var c=$(F.card);return !!(c&&F.base&&diff(F.base,validSnap(F,snap(c,F))).length)}
 function dirtyForms(){return FORMS.filter(function(F){return $(F.card)&&isDirty(F)})}
 /* R240 item 7: the «unsaved» badge appears only after a VALID change — a half-typed / impossible date (99/99/2026) never raises it (the leave-warning and the note still tell the truth) */
 function formOK(F){var c=$(F.card);if(!c)return true;var sn=snap(c,F);return Object.keys(DTRI).every(function(t){var ids=DTRI[t];return !(ids[0] in sn)||dateOK(sn[ids[0]],sn[ids[1]],sn[ids[2]])})}
 function paint(F){var c=$(F.card);if(!c)return;var dt=isDirty(F),dv=dt&&formOK(F),h=h3Of(F),b=h&&h.querySelector('.nx-dirty');
  if(dv&&!b&&h){b=d.createElement('span');b.className='nx-dirty';b.textContent=T('غير محفوظ','Unsaved');h.appendChild(b)}else if(!dv&&b)b.remove();
  var sv=$(F.save),ft=sv&&sv.closest('.nx-form-foot'),ln=ft&&ft.querySelector('.nx-foot-note');if(ln){ln.textContent=dt?T('فيه تعديلات لسه ما اتحفظتش — اضغط حفظ (أو Enter).','You have unsaved edits — press Save (or Enter).'):T('محفوظ ✓','Saved ✓');ln.className='nx-foot-note '+(dt?'is-dirty':'is-ok')}markNav()}
 function markNav(){var ds=dirtyForms().map(function(F){var c=$(F.card);return c?c.getAttribute('data-sec'):''});[].forEach.call(d.querySelectorAll('.nova-set-nav a[data-set-sec]'),function(a){var k=a.getAttribute('data-set-sec'),on=k!=='all'&&ds.indexOf(k)>=0;if(a.classList.contains('nx-nav-dirty')!==on){a.classList.toggle('nx-nav-dirty',on);if(on)a.setAttribute('data-nx-dirty',T('غير محفوظ','Unsaved'));else a.removeAttribute('data-nx-dirty')}})}
 /* R245: on a phone «مسح البيانات» sits under the message line (so the message stays next to Save) — on wider screens it stays in the button row */
 function placeReset(){var r=$('novaProfReset'),sv=$('novaProfSave'),m=$('novaProfMsg');if(!r||!sv||!m||!sv.parentNode)return;var ft=sv.parentNode,ph=w.matchMedia&&w.matchMedia('(max-width:800px)').matches;if(ph){if(m.nextSibling!==r&&m.parentNode)m.parentNode.insertBefore(r,m.nextSibling)}else if(r.parentNode!==ft){var cb=$('novaProfCancel');ft.insertBefore(r,cb?cb.nextSibling:sv.nextSibling)}}
 try{var mqR=w.matchMedia('(max-width:800px)');if(mqR.addEventListener)mqR.addEventListener('change',placeReset);else if(mqR.addListener)mqR.addListener(placeReset)}catch(_){}
 function fixForms(){FORMS.forEach(function(F){var c=$(F.card),fl='__nxf_'+F.save;if(!c||c[fl])return;if(F.fields&&!F.fields.every($))return;c[fl]=1;F.base=snap(c,F);
  var sv=$(F.save),ft=F.fields?null:c.querySelector('.nova-prof-acts');
  if(!ft&&sv){if(sv.parentNode.classList&&sv.parentNode.classList.contains('nova-prof-acts'))ft=sv.parentNode;else{ft=d.createElement('div');ft.className='nova-prof-acts';sv.parentNode.insertBefore(ft,sv);ft.appendChild(sv)}}
  if(ft){ft.classList.add('nx-form-foot');var n=d.createElement('span');n.className='nx-foot-note';n.setAttribute('role','status');ft.appendChild(n);
   /* R245 item 6: «إلغاء» right beside «حفظ» puts the card back to its last saved values (no dialog; the toast has «تراجع») */
   if(F.reset&&sv&&sv.parentNode===ft&&!$('novaProfCancel')){var cb=d.createElement('button');cb.type='button';cb.id='novaProfCancel';cb.className='btn btn-secondary';cb.textContent=T('إلغاء','Cancel');cb.setAttribute('title',T('يرجّع الخانات لآخر قيم محفوظة','Puts the fields back to the last saved values'));ft.insertBefore(cb,sv.nextSibling)}
   placeReset()}
  paint(F)})}
 d.addEventListener('input',function(e){var F=formOf(e.target);if(F)paint(F)},true);
 d.addEventListener('change',function(e){var F=formOf(e.target);if(F)paint(F)},true);
 d.addEventListener('keydown',function(ev){var t=ev.target;if(ev.key!=='Enter'||ev.isComposing||!t||t.tagName!=='INPUT'||/checkbox|radio|button|submit/.test(t.type))return;
  var F=formOf(t);if(F){var b=$(F.save);if(b&&!b.disabled){ev.preventDefault();b.click()}return}
  if(t.id==='novaApvName'){var a=$('novaApvAdd');if(a){ev.preventDefault();a.click()}}},true);
 function offId(kind){try{var L=w.novaOffers.list();return kind==='coupon'?L.coupons.filter(function(x){return x.active}).map(function(x){return x.code}):L.offers.filter(function(x){return x.active}).map(function(x){return x.id})}catch(e){return[]}}
 function offUndo(kind,key){try{var L=w.novaOffers.list(),act=L.offers.filter(function(x){return x.active}).map(function(x){return{k:'offer',id:x.id}}).concat(L.coupons.filter(function(x){return x.active}).map(function(x){return{k:'coupon',id:x.code}})),ix=-1;act.forEach(function(a,n){if(a.k===kind&&a.id===key)ix=n});
  var rows=d.querySelectorAll('#noList .noRow');if(ix>=0&&rows[ix]){var bt=rows[ix].querySelector('[data-act="stop"]');if(bt)bt.click();return}w.novaOffers.stop(kind,key)}catch(e){}}
 function cancelForm(F){var c=$(F.card);if(!c||!F.base)return;var cur=snap(c,F),base=F.base,ks=Object.keys(base).filter(function(k){return cur[k]!==base[k]});
  if(!ks.length){toast(T('مفيش تعديلات تلغيها.','No edits to cancel.'),null,4000);return}
  var fire=function(){ks.forEach(function(k){var e=$(k);if(e){e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}})};
  var parts=ks.map(function(k){return fdesc(c,k)+': '+fshow(c,k,cur[k])+ARW()+fshow(c,k,base[k])});
  var pm=$('novaProfMsg');setSnap(c,base);fire();if(pm&&F.card==='novaPharmacyProfileCard')pm.textContent='';paint(F);
  rec(T('اتلغت التعديلات — ','Edits cancelled — ')+parts.slice(0,3).join(' | ')+(parts.length>3?' …(+'+(parts.length-3)+')':''),function(){setSnap(c,cur);fire();paint(F)},function(){return T('رجعت التعديلات (لسه ما اتحفظتش).','Your edits are back (not saved yet).')})}
 d.addEventListener('click',function(e){var cb=e.target.closest&&e.target.closest('#novaProfCancel');if(!cb||!onSet())return;e.preventDefault();cancelForm(FORMS[0])},true);
 d.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#novaProfSave,#nssSave,#novaProfReset,#noAdd,#ncAdd');if(!b||!onSet())return;var F=formOf(b);if(!F)return;var c=$(F.card),before=snap(c,F),base=F.base||before,st0=F.state(),isReset=b.id==='novaProfReset',ids0=F.kind?offId(F.kind):null;
  var was=isDirty(F);
  setTimeout(function(){var st1=F.state();var pm0=$('novaProfMsg');if(pm0&&F.card==='novaPharmacyProfileCard'&&/تم حفظ|saved/i.test(pm0.textContent))pm0.textContent='';
   if(st1===st0){if(!isReset&&!was&&!mute&&!F.quiet)toast(T('مفيش تعديلات للحفظ.','Nothing to save.'),null,4000);return}
   var after=snap(c,F);F.base=after;paint(F);if(mute)return;
   if(F.kind){var ids1=offId(F.kind),nw=ids1.filter(function(x){return ids0.indexOf(x)<0})[0];if(!nw)return;
    var L=w.novaOffers.list(),what='';try{if(F.kind==='coupon'){var cp=L.coupons.filter(function(x){return x.code===nw})[0];what=T('اتضاف كوبون: ','Coupon added: ')+nw+(cp?' — '+(cp.kind==='pct'?cp.value+'%':cp.value+T(' جنيه',' EGP')):'')}else{var of=L.offers.filter(function(x){return x.id===nw})[0];what=T('اتضاف عرض: ','Offer added: ')+(of?w.novaOffers.label(of):'')}}catch(x){what=T('اتضافت','Added')}
    var onm=what.replace(/^[^:]*:\s*/,'');rec(what,function(){offUndo(F.kind,nw)},function(){return T('رجع موقوف: ','Back to stopped: ')+onm});return}
   var ch=diff(base,after).filter(function(k){return base[k]!==after[k]});
   var fkeys=isReset?Object.keys(after).filter(function(k){return before[k]!==after[k]}):ch,oldOf=function(k){return base[k]!==undefined&&!isReset?base[k]:before[k]};
   var parts=fkeys.map(function(k){return fdesc(c,k)+': '+fshow(c,k,oldOf(k))+ARW()+fshow(c,k,after[k])});
   var uparts=function(){var u=fkeys.map(function(k){return fdesc(c,k)+': '+T('رجع لـ ','Back to ')+fshow(c,k,oldOf(k))});return u.length?u.slice(0,3).join(' | ')+(u.length>3?' …(+'+(u.length-3)+')':''):T('رجعت التعديلات','Changes reverted')};
   var lab=parts.length?parts.slice(0,3).join(' | ')+(parts.length>3?' …(+'+(parts.length-3)+')':''):T('اتحفظت التعديلات','Changes saved');
   var restore=isReset?before:base;
   rec((isReset?T('استعادة الافتراضي — ','Defaults restored — '):T('اتحفظ — ','Saved — '))+lab,function(){setSnap(c,restore);var sb=$(F.save);if(sb){sb.disabled=false;sb.click()}},uparts)},40)},true);
 /* R235: entering / leaving edit mode re-bases the form, so «غير محفوظ» shows only after a real change */
 d.addEventListener('nova-offers-edit',function(e){var x=e.detail||{};var run=function(){FORMS.forEach(function(F){if(F.kind!==x.kind)return;var c=$(F.card);if(!c||!F.base)return;F.base=snap(c,F);paint(F)})};if(x.phase==='end')setTimeout(run,0);else run()});
 /* R234: delete / edit of an offer or coupon: ONE toast naming it, with «تراجع» (580 hands over the undo and the «after undo» wording) */
 d.addEventListener('nova-offers-change',function(e){var x=e.detail;if(!x||!onSet())return;x.handled=true;if(mute)return;
  rec(x.label,function(){var ok=x.undo();x.failed=ok===false},function(){return x.failed?T('ما قدرتش أرجّعه — ','Could not restore — ')+x.undoLabel.replace(/^[^:]*:\s*/,''):x.undoLabel})});
 /* R232: stop / restart (and their undo) never move the page: the pressed row keeps the same place on the screen (under the mouse) after the list redraws, the scroll is pinned otherwise */
 function expiredOn(kind,key){try{var L=w.novaOffers.list(),x=(kind==='coupon'?L.coupons.filter(function(c){return c.code===key}):L.offers.filter(function(o){return o.id===key}))[0];if(x&&x.to){var t=new Date(x.to+'T23:59:59.999').getTime();if(isFinite(t)&&t<Date.now())return x.to}}catch(e){}return ''}
 function rowSel(kind,key){return '#noList .noRow[data-kind="'+kind+'"][data-key="'+key+'"]'}
 function pvTo2(pv,t){try{pv.scrollTo({top:t,behavior:'instant'})}catch(e){pv.scrollTop=t}}
 function holdFix(kind,key,rt,st){var pv=$('novaPageView');if(!pv)return;var n=d.querySelector(rowSel(kind,key));if(n&&rt!==null){var dl=n.getBoundingClientRect().top-rt;if(Math.abs(dl)>0.5)pvTo2(pv,pv.scrollTop+dl)}else if(rt===null&&pv.scrollTop!==st)pvTo2(pv,st)}
 function holdRow(kind,key,rt,st){var box=$('noList'),mo=null;if(box&&w.MutationObserver){try{mo=new MutationObserver(function(){holdFix(kind,key,rt,st)});mo.observe(box,{childList:true,subtree:true});setTimeout(function(){mo.disconnect()},700)}catch(e){}}[0,60,180,400].forEach(function(ms){setTimeout(function(){holdFix(kind,key,rt,st)},ms)})}
 /* R231: stop / restart of an offer or coupon: ONE toast with «تراجع» (undo of stop = restart, undo of restart = stop) */
 d.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#noList [data-act="stop"],#noList [data-act="resume"]');if(!b||!onSet()||mute||b.disabled)return;var row=b.closest('.noRow');if(!row)return;var kind=row.getAttribute('data-kind'),key=row.getAttribute('data-key'),act=b.getAttribute('data-act'),nm=(row.querySelector('span')||{textContent:''}).textContent.replace(/\s+/g,' ').trim(),pv0=$('novaPageView'),an0=mkAnc(b);holdRow(kind,key,row.getBoundingClientRect().top,pv0?pv0.scrollTop:0);
  setTimeout(function(){var again=d.querySelector('#noList .noRow[data-kind="'+kind+'"][data-key="'+key+'"] [data-act]');if(!again||again.getAttribute('data-act')===act)return;
   var xd=act==='resume'?expiredOn(kind,key):'';
   rec((act==='stop'?T('اتوقف: ','Stopped: '):T('اتشغّل تاني: ','Restarted: '))+nm+(xd?T(' — تنبيه: منتهي من '+xd+' فمش هيتطبّق في البيع',' — Warning: expired on '+xd+', it will not apply in sales'):''),function(){var r2=d.querySelector('#noList .noRow[data-kind="'+kind+'"][data-key="'+key+'"] [data-act="'+(act==='stop'?'resume':'stop')+'"]'),rw=r2&&r2.closest('.noRow'),pv1=$('novaPageView'),rr=rw?rw.getBoundingClientRect():null,inV=!!(rr&&pv1&&rr.bottom>pv1.getBoundingClientRect().top&&rr.top<pv1.getBoundingClientRect().bottom);holdRow(kind,key,inV?rr.top:null,pv1?pv1.scrollTop:0);mute++;try{if(r2)r2.click();else if(w.novaOffers){act==='stop'?w.novaOffers.resume(kind,key):w.novaOffers.stop(kind,key)}}catch(x){}setTimeout(function(){mute=Math.max(0,mute-1)},150)},function(){return (act==='stop'?T('رجع شغّال: ','Back to active: '):T('رجع موقوف: ','Back to stopped: '))+nm},an0)},40)},true);
 /* the sale-rules card toasts its own «saved»: the undo toast replaces it */
 /* R231: ONE toast per save — the page's own «saved / added / stopped» toasts are muted on Settings (ours carries the undo); wrapped again whenever another module redefines showToast */
 function wrapToast(){var o=w.showToast;if(typeof o!=='function'||o.__nx231)return;var f=function(m,t){var ms=String(m||'');if(onSet()&&(/^(اتحفظت قواعد البيع|Sale rules saved)/.test(ms)||/^(اتضاف العرض\.|Offer added\.|اتضاف الكوبون\.|Coupon added\.|اتوقف\.|Stopped\.|اتشغّل تاني\.|Restarted\.)$/.test(ms)))return;if(onSet()){var ae=d.activeElement,an=(t==='error'?(freshAnc()||mkAnc(ae&&ae!==d.body?ae:null)):null)||freshAnc();if(an&&(w.innerWidth>=801||formHost(an))){toast(ms,null,t==='error'?30000:8000,an);return}}return o.apply(this,arguments)};f.__nx231=1;w.showToast=f}
 wrapToast();setInterval(wrapToast,300);
 /* ---- Ctrl+Z inside Settings: undo the LAST saved change, never corrupt a field's text ---- */
 function pending(a){if(!a||!/^(INPUT|TEXTAREA)$/.test(a.tagName))return false;var c=INST[a.id];if(c)return c.get(a)!==a.__nxcv;var F=formOf(a);return !!(F&&isDirty(F))}
 d.addEventListener('keydown',function(ev){if(!(ev.ctrlKey||ev.metaKey)||ev.shiftKey||ev.altKey||!onSet())return;if((ev.key||'').toLowerCase()!=='z'&&ev.code!=='KeyZ')return;
  if(pending(d.activeElement))return;var e=lastUndo();ev.preventDefault();ev.stopImmediatePropagation();if(e)runUndo(e);else toast(T('مفيش تغيير تتراجع عنه.','Nothing to undo.'),null,3000)},true);
 d.addEventListener('beforeinput',function(ev){if(ev.inputType==='historyUndo'&&onSet()&&!pending(ev.target)){ev.preventDefault()}},true);
 /* ---- leave guard: a section / page / language switch with unsaved edits asks first ---- */
 var bypass=0;
 function leaveDlg(forms,replay){var old=$('nxSetLeave');if(old)old.remove();
  var ov=d.createElement('div');ov.id='nxSetLeave';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','nxSetLeaveT');ov.dir=isEn()?'ltr':'rtl';
  var names=forms.map(function(F){var h=h3Of(F);return h?h.firstChild.textContent.trim():''}).join('، ');
  ov.innerHTML='<div class="nx-lv-card"><h3 id="nxSetLeaveT"></h3><p></p><div class="nx-lv-acts"><button type="button" class="btn btn-primary" data-lv="save"></button><button type="button" class="btn btn-secondary" data-lv="drop"></button><button type="button" class="btn btn-secondary" data-lv="back"></button></div></div>';
  ov.querySelector('h3').textContent=T('فيه تعديلات لسه ما اتحفظتش','You have unsaved edits');ov.querySelector('p').textContent=names;
  ov.querySelector('[data-lv=save]').textContent=T('حفظ وكمّل','Save and continue');ov.querySelector('[data-lv=drop]').textContent=T('تجاهل التعديلات','Discard edits');ov.querySelector('[data-lv=back]').textContent=T('ارجع للتعديل','Back to editing');
  d.body.appendChild(ov);var close=function(){ov.remove();d.removeEventListener('keydown',esck,true)},esck=function(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}};d.addEventListener('keydown',esck,true);
  ov.querySelector('[data-lv=back]').focus();
  ov.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-lv]');if(!b)return;var k=b.getAttribute('data-lv');close();
   if(k==='back')return;
   if(k==='drop')forms.forEach(function(F){setSnap($(F.card),F.base);paint(F)});
   if(k==='save'){forms.forEach(function(F){var sb=$(F.save);if(sb)sb.click()});setTimeout(function(){if(dirtyForms().length)return;replay()},120);return}
   replay()})}
 w.addEventListener('click',function(e){if(bypass||!onSet())return;var t=e.target.closest&&e.target.closest('.nova-tab[data-page],[data-page],[data-bnav],.nova-lang-btn[data-lang],.nova-set-nav a[data-set-sec]');if(!t)return;
  var df=dirtyForms();if(!df.length)return;
  /* R244 item 6: moving between SECTIONS never asks and never loses what was typed (the section stays in the page; the nav link says «غير محفوظ» and the form keeps its own badge); only leaving Settings itself (another page / language — the page is rebuilt) still asks, because there the typed text really would be lost */
  if(t.matches('.nova-set-nav a[data-set-sec]'))return;
  if(t.matches('.nova-lang-btn[data-lang]')&&t.closest('#novaPushCard'))return;
  e.preventDefault();e.stopImmediatePropagation();leaveDlg(df,function(){bypass=1;try{t.click()}finally{bypass=0}})},true);
 w.addEventListener('beforeunload',function(e){if(onSet()&&dirtyForms().length){e.preventDefault();e.returnValue=''}});
 /* ---- language: one-press way back, same place ---- */
 var langPrev=null;
 d.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.nova-lang-btn[data-lang]');if(!b||b.closest('#novaPushCard')||!onSet())return;langPrev=isEn()?'en':'ar';var to=b.getAttribute('data-lang');if(to===langPrev)return;
  setTimeout(function(){if(mute)return;var en=to==='en',nm=function(x){return x==='en'?'English':(en?'Arabic':'عربي')};
   var e2={label:(en?'Language: ':'اللغة: ')+nm(langPrev)+ARW()+nm(to),ts:Date.now(),undo:function(){var bb=d.querySelector('.nova-lang-btn[data-lang="'+langPrev+'"]');mute++;setTimeout(function(){mute=Math.max(0,mute-1)},1200);if(bb)bb.click()},ul:function(){return T('اللغة: رجع لـ ','Language: Back to ')+(isEn()?'English':'عربي')}};UNDO.push(e2);toast(e2.label,e2)},500)},true);
 /* ---- Settings fix-ups run on every render ---- */
 function fixMisc(){
  var ph=$('novaProfPhone'),tx=$('novaProfTaxId');
  if(ph&&!/^(مثال|e\.g\.)/.test(ph.placeholder))ph.placeholder=T('مثال: 01012345678','e.g. 01012345678');
  if(tx&&!/^(مثال|e\.g\.)/.test(tx.placeholder))tx.placeholder=T('مثال: 123-456-789','e.g. 123-456-789');
  var ne=$('novaNearExpiryDays');if(ne&&ne.oninput)ne.oninput=null; /* typing never saves: the value commits on change / Enter (Ctrl+Z used to re-fire the save with a half-erased value) */
  [].forEach.call(d.querySelectorAll('#novaPageView input'),function(i){if(i.type!=='password'&&/(^|[^a-z])(pass|pw)(word)?($|[^a-z])|كلمة المرور|كلمة السر/i.test((i.id||'')+' '+(i.name||'')+' '+(i.getAttribute('aria-label')||'')+' '+(i.placeholder||''))&&i.type==='text'){i.type='password';i.autocomplete=i.autocomplete||'new-password'}});
  /* R230: «إدارة الربط» has nothing behind it (no novaOpenSecrets anywhere) — the whole card is taken off the screen until it works; a control that does nothing is worse than no control */
  var sec=d.querySelector('#novaPageView [onclick*="novaOpenSecrets"],#novaPageView .nova-setting-card.nx-gone button');
  if(sec&&typeof w.novaOpenSecrets!=='function'){var gc=sec.closest('.nova-setting-card');if(gc&&!gc.classList.contains('nx-gone')){sec.removeAttribute('onclick');gc.classList.add('nx-gone');gc.setAttribute('aria-hidden','true')}}
  /* offers / coupons: the grey numbers are examples, not values */
  [['noBuy','2'],['noGet','1'],['noPct','10'],['ncMin','0']].forEach(function(p){var e=$(p[0]);if(e&&!/^(مثال|e\.g\.)/.test(e.placeholder))e.placeholder=T('مثال: ','e.g. ')+p[1]});
  [['noItems','6221234567890, 6229876543210'],['noCats','مسكنات','Painkillers'],['ncCode','SUMMER10'],['ncValue','10'],['ncMax','50']].forEach(function(p){var e=$(p[0]);if(e&&!e.placeholder)e.placeholder=T('مثال: ','e.g. ')+(isEn()&&p[2]?p[2]:p[1])});
  /* a disabled control always says why */
  [].forEach.call(d.querySelectorAll('#novaPageView .nova-setting-card :is(button,input,select):disabled'),function(el){if(el.closest('.nx-dv'))return;var n=el.nextElementSibling;if(n&&n.classList.contains('nx-why'))return;if(el.closest('.nx-form-foot'))return;
   if(!el.type||el.type==='hidden')return;var c=el.closest('.nova-setting-card');if(!c||c.querySelector('.nx-why-card'))return;
   var why=(c.id==='novaPharmacyProfileCard'||c.id==='novaSaleSettingsCard')?T('مقفولة: التغيير للمدير أو المالك بس.','Locked: only a manager or the owner can change this.'):(el.getAttribute('title')||'');if(!why)return;var p=d.createElement('p');p.className='nx-why nx-why-card';p.textContent=why;c.appendChild(p)})}
 /* ---- printers & devices ---- */
 var PK='nx-dv-st';
 function pst(){try{return JSON.parse(localStorage.getItem(PK)||'{}')||{}}catch(e){return{}}}
 function pset(k,v){var o=pst();o[k]=v;try{localStorage.setItem(PK,JSON.stringify(o))}catch(e){}}
 function selKey(){var s=$('novaInvoicePrinter');return s&&s.value?s.value:'browser'}
 function selName(){var s=$('novaInvoicePrinter');return s&&s.options[s.selectedIndex]?s.options[s.selectedIndex].textContent:''}
 function stLine(ts,okTxt){return ts?'<span class="nx-dv-ok">'+esc(okTxt)+' · <bdi dir="ltr">'+esc(hm(ts))+'</bdi></span>':'<span class="nx-dv-no">'+T('غير مجرّب','Not tested')+'</span>'}
 function drawStates(){var ul=$('nxDvList');if(!ul)return;var o=pst(),cur=selKey(),h='';
  h+='<li><span>'+T('طابعة الفواتير (المختارة)','Invoice printer (selected)')+': <b>'+esc(selName())+'</b></span>'+stLine(o['p:'+cur],T('اتبعتت للطباعة ✓','Sent to print ✓'))+'</li>';
  h+='<li><span>'+T('ماسح الباركود','Barcode scanner')+'</span>'+stLine(o.scan,T('شغّال ✓','Working ✓'))+'</li>';
  (ul.__items||[]).forEach(function(it){if(/ماسح|scanner|barcode|wedge/i.test(it.id+' '+it.name))return;if(it.id===cur)return;h+='<li><span>'+esc(it.name)+'</span>'+stLine(o['p:'+it.id],T('اتبعتت للطباعة ✓','Sent to print ✓'))+'</li>'});
  ul.innerHTML=h}
 function receiptHtml(){var pf={};try{pf=w.novaPharmacyProfile.get()}catch(e){}var now=new Date(),dt='';try{dt=w.NovaFmt&&w.NovaFmt.formatDateTime?w.NovaFmt.formatDateTime(now):now.toLocaleString(isEn()?'en-GB':'ar-EG')}catch(e){dt=String(now)}
  return '<h1>'+esc(pf.name||'NOVA Rx')+'</h1>'+(pf.branch?'<p>'+esc(pf.branch)+'</p>':'')+'<p class="nx-tp-flag"><b>'+T('*** طباعة تجريبية — مش فاتورة حقيقية ***','*** TEST PRINT — NOT A REAL INVOICE ***')+'</b></p><p>'+esc(dt)+'</p><table><tbody><tr><td>'+T('صنف تجريبي','Test item')+'</td><td>1</td><td>0.00</td></tr><tr><td>'+T('الإجمالي','Total')+'</td><td></td><td>0.00</td></tr></tbody></table><p>'+T('الطابعة: ','Printer: ')+esc(selName())+'</p><p>'+T('لو الورقة دي طلعت سليمة ومقروءة يبقى الطابعة جاهزة. مفيش أي بيع اتسجل.','If this sheet came out complete and readable, the printer is ready. No sale was recorded.')+'</p>'}
 function testPrint(){var html=receiptHtml(),old=$('novaStmtDoc');if(old)old.remove();
  var el=d.createElement('div');el.id='novaStmtDoc';el.setAttribute('dir',isEn()?'ltr':'rtl');el.style.setProperty('--stmt-w','80mm');el.innerHTML=html;d.body.appendChild(el);d.body.classList.add('nova-printing-stmt');
  var done=function(){d.body.classList.remove('nova-printing-stmt');if(el.parentNode)el.remove();w.removeEventListener('afterprint',done)};w.addEventListener('afterprint',done);
  var pv=$('nxTestPrev');if(pv){pv.hidden=false;pv.innerHTML='<div class="nx-tp-doc">'+html+'</div>'}
  pset('p:'+selKey(),Date.now());drawStates();
  toast(T('اتبعتت طباعة تجريبية على: ','Test print sent to: ')+selName(),null,8000);
  try{w.print()}catch(e){done()}
  setTimeout(function(){if($('novaStmtDoc')&&!w.__nxPrintWait)done()},1500)}
 function scanShow(fin){var i=$('nxScanTest'),o=$('nxScanOut');if(!i||!o)return;var v=i.value.trim();
  if(!v){o.innerHTML='<span class="nx-dv-no">'+T('مستني مسح…','Waiting for a scan…')+'</span>';return}
  if(!fin){o.innerHTML=T('بيتقرأ: ','Reading: ')+'<bdi dir="ltr"><b>'+esc(v)+'</b></bdi>';return}
  pset('scan',Date.now());o.innerHTML=T('اتقرأ: ','Read: ')+'<bdi dir="ltr"><b>'+esc(v)+'</b></bdi> — <span class="nx-dv-ok">'+T('الماسح شغّال ✓','Scanner works ✓')+' · <bdi dir="ltr">'+esc(hm(Date.now()))+'</bdi></span>';i.value='';drawStates()}
 d.addEventListener('input',function(e){if(e.target.id==='nxScanTest')scanShow(false)});
 d.addEventListener('keydown',function(e){if(e.target.id==='nxScanTest'&&e.key==='Enter'){e.preventDefault();e.stopPropagation();scanShow(true)}},true);
 d.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#nxTestPrint');if(b)testPrint()});
 d.addEventListener('change',function(e){if(e.target.id==='novaInvoicePrinter')setTimeout(drawStates,0)});
 function buildDevices(){var card=$('novaDevicesCard');if(!card||card.__nxdv)return;var sel=card.querySelector('#novaInvoicePrinter');if(!sel)return;card.__nxdv=1;
  var items=[].map.call(card.querySelectorAll('li[data-device]'),function(li){return{id:li.getAttribute('data-device'),name:li.textContent.trim()}});
  var fsOn=true;try{fsOn=localStorage.getItem('nova-fullscreen')!=='off'}catch(e){}
  card.innerHTML='';var box=d.createElement('div');box.className='nova-devices-settings nx-dv';box.dir=isEn()?'ltr':'rtl';
  box.innerHTML='<h3>'+T('الطابعات والأجهزة','Printers and devices')+'</h3>'
   +'<section class="nx-dv-s" id="nxDvPrn"><label for="novaInvoicePrinter" class="nx-dv-l">'+T('طابعة الفواتير','Invoice printer')+'</label><div class="nx-dv-row"><span id="nxSelSlot"></span><button type="button" id="nxTestPrint" class="btn btn-primary">'+T('طباعة تجريبية','Test print')+'</button></div><p class="nx-dv-n">'+T('بتطبع إيصال تجريبي مكتوب عليه «طباعة تجريبية — مش فاتورة حقيقية». مفيش بيع بيتسجل. الطباعة من المتصفح (الطابعة الافتراضية للجهاز).','Prints a test receipt marked «TEST PRINT — NOT A REAL INVOICE». No sale is recorded. Printing goes through the browser (this device’s default printer).')+'</p><div id="nxTestPrev" class="nx-tp" hidden></div></section>'
   +'<section class="nx-dv-s" id="nxDvScan"><label for="nxScanTest" class="nx-dv-l">'+T('اختبر الماسح','Test the scanner')+'</label><input id="nxScanTest" class="form-control" type="text" dir="ltr" autocomplete="off" inputmode="none" placeholder="'+T('اضغط هنا وامسح أي باركود','Click here and scan any barcode')+'"><output id="nxScanOut" class="nx-dv-out" role="status" aria-live="polite"><span class="nx-dv-no">'+T('مستني مسح…','Waiting for a scan…')+'</span></output></section>'
   +'<section class="nx-dv-s"><h4 class="nx-dv-l">'+T('حالة الأجهزة','Device status')+'</h4><ul class="nx-dv-ul" id="nxDvList"></ul></section>'
   +'<section class="nx-dv-s"><label class="nx-fs-row" dir="'+(isEn()?'ltr':'rtl')+'"><span class="nx-fs-txt"><b>'+T('شاشة كاملة تلقائي','Full screen automatically')+'</b> <small>'+T('أول ضغطة بعد فتح البرنامج تخلّي الشاشة كاملة. للخروج: اضغط مطوّل على Esc. الإعداد ده للجهاز ده بس.','The first tap after the app opens makes it full screen. To leave: hold Esc. This device only.')+'</small></span><input type="checkbox" role="switch" id="nxFullscreen"'+(fsOn?' checked':'')+'><span class="nx-sw-st" data-for="nxFullscreen">'+(fsOn?T('شغّال','On'):T('مقفول','Off'))+'</span></label></section>'
   +'<section class="nx-dv-s nx-dv-auto"><div class="nx-fs-row"><span class="nx-fs-txt"><b>'+T('طباعة تلقائية بعد كل بيع','Auto-print after each sale')+'</b><small class="nx-why">'+T('مقفولة لحد تجربة طابعة الكاونتر','Locked until the counter printer is tested')+'</small></span><input type="checkbox" role="switch" id="nxAutoPrint" disabled aria-disabled="true" tabindex="-1" aria-describedby="nxAutoWhy"><span class="nx-sw-st" data-for="nxAutoPrint">'+T('مقفول','Off')+'</span></div></section>';
  box.querySelector('.nx-dv-auto small').id='nxAutoWhy';
  card.appendChild(box);box.querySelector('#nxSelSlot').replaceWith(sel);sel.classList.add('form-control');
  var ul=$('nxDvList');ul.__items=items;drawStates();cvInit()}
  /* R238 item 7: every auto-saved field says so next to its value (VAT rate, near-expiry days); the near-expiry field gets the same row shape as the VAT field (value, unit, note) */
 function decor238(){var vr=$('novaVatRate');if(vr){var row=vr.closest('.nova-vat-row');if(row&&!row.querySelector('.nx-autosave')){var n=d.createElement('span');n.className='nx-autosave';n.textContent=T('بيتحفظ تلقائيًا أول ما تغيّر القيمة','Saved automatically as soon as you change the value');row.appendChild(n)}}
  var ne=$('novaNearExpiryDays');if(ne&&!ne.closest('.nx-exp-row')){var r2=d.createElement('div');r2.className='nova-vat-row nx-exp-row';ne.parentNode.insertBefore(r2,ne);r2.appendChild(ne);var u=d.createElement('span');u.className='nova-unit';u.setAttribute('aria-hidden','true');u.textContent=T('يوم','days');r2.appendChild(u);var n2=d.createElement('span');n2.className='nx-autosave';n2.textContent=T('بيتحفظ تلقائيًا أول ما تغيّر القيمة','Saved automatically as soon as you change the value');r2.appendChild(n2)}}
 /* R243 item 3: a reserved message line never stays an empty strip — while no message lives in it, it carries a short idle sentence */
 function idleLine(el,fn){if(!el||el.__nxIdle)return;el.__nxIdle=1;var fill=function(){if(el.__nxB)return;el.__nxB=1;try{if(!el.childNodes.length){var sp=d.createElement('span');sp.className='nx-idle';sp.textContent=fn();el.appendChild(sp)}}finally{el.__nxB=0}};if(w.MutationObserver)new MutationObserver(fill).observe(el,{childList:true});fill()}
 function idleAll(){var am=d.querySelector('#novaApproversCard .nx-apv-msg');idleLine(am,function(){var n=d.querySelectorAll('#novaApproversCard .nx-apv-row').length;return T('المعتمدون المسجّلون: '+n,'Registered approvers: '+n)});var sp=d.querySelector('#nxSupport .nx-supp-s');idleLine(sp,function(){return T('بتتنسخ على الحافظة — ابعتها للدعم.','It is copied to the clipboard — send it to support.')})}
 function fixAll(){if(!onSet()){reserve();return}mkSlots();idleAll();buildDevices();fixForms();fixMisc();cvInit();try{decor238()}catch(e){}reserve()}
 var v=$('novaPageView'),pend=false;
 function hook(){if(pend)return;pend=true;Promise.resolve().then(function(){pend=false;fixAll()})}
 if(v&&w.MutationObserver){new MutationObserver(hook).observe(v,{childList:true,subtree:true})}
 setInterval(fixAll,1500);setInterval(function(){if(!onSet()&&$('nxSetToast'))dropToast()},1000);hook();reserve();
 /* ---- look ---- */
 var st=d.createElement('style');st.id='nxSet229';
 var P='body[data-active-page="settings"] ';
 st.textContent=
  '#nxSetToast{position:fixed;left:50%;transform:translateX(-50%);bottom:16px;z-index:9100;display:flex;align-items:center;gap:8px;max-width:min(580px,calc(100vw - 24px));box-sizing:border-box;padding:6px 6px 6px 14px;background:#1f2937;color:#fff;border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.28);font:600 14px/1.4 Cairo,sans-serif}'+
  '#nxSetToast .nx-st-t{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}#nxSetToast button{flex:none;min-height:44px;min-width:44px;padding:0 14px;border:1px solid rgba(255,255,255,.35);border-radius:10px;background:transparent;color:#fff;font:700 14px Cairo,sans-serif;cursor:pointer}#nxSetToast .nx-st-u{background:#fff;color:#111}#nxSetToast .nx-st-x{box-sizing:border-box;width:44px;height:44px;min-width:44px;padding:0;border:1px solid rgba(255,255,255,.55);background:rgba(255,255,255,.12);border-radius:10px;font-size:26px;line-height:1}'+
  '@media(max-width:800px){#nxSetToast{width:calc(100vw - 24px)}}'+
  P+'.nova-set-nav>a:not(#a#a#a){height:44px!important;min-height:44px!important;display:flex!important;align-items:center}'+
  P+'.nova-set-nav>a[data-locked]::after{content:attr(data-locked);margin-inline-start:auto;box-sizing:border-box;min-height:44px;display:inline-flex;align-items:center;padding:0 8px;border:13px solid transparent;border-inline-width:8px;border-radius:999px;background:rgba(127,127,127,.18);background-clip:padding-box;font-size:12px;font-weight:700;line-height:18px}'+
  P+'.nx-set-resmark{display:flex;align-items:center;min-height:44px;padding:0 12px;border-radius:10px;font-weight:700;font-size:14px;background:rgba(56,189,248,.16)}'+
  '@media(max-width:800px){'+P+'.nova-set-nav>a:not(#a#a#a){flex:none;min-height:44px!important;height:44px!important}'+P+'.nx-set-resmark{flex:none;white-space:nowrap}}'+
  'html body .nova-set-search-wrap:not(#a#a){position:relative!important}html body .nova-set-search-wrap #novaSetSearch:not(#a#a){padding-inline-end:44px!important}.nx-set-x::after{content:\'\';position:absolute;inset:0}.nx-set-x{position:absolute;z-index:3;inset-inline-end:0;top:0;box-sizing:border-box;width:44px;height:44px;min-width:44px;min-height:44px;padding:0;border:0;border-radius:10px;background:rgba(127,127,127,.14);color:inherit;font-size:26px;line-height:1;cursor:pointer}.nx-set-x[hidden]{display:none}'+
  '.nx-set-q{padding:2px 4px;min-height:20px;font-size:14px;font-weight:600}.nx-set-q[hidden]{display:none}.nova-setting-card.nx-gone{display:none!important}'+
  '::highlight(nx-hl){background:#ffe27a;color:#111}'+
  '.nx-set-q{display:flex;flex:none;flex-direction:column;gap:4px;align-items:stretch}.nx-set-rail>*{flex-shrink:0}.nx-set-q .nx-q2{font-size:13px;font-weight:600;color:#7a3b00}.nx-set-q .nx-q-ask{min-height:44px;width:100%;padding:0 10px;border:1px solid #b2bcc7;border-radius:12px;background:#fff8e6;color:#5c3500;font:700 14px Cairo,sans-serif;cursor:pointer}'+
  '.nx-set-lock,.nx-set-empty{grid-column:1/-1;display:flex;flex-direction:column;gap:8px;padding:14px 16px;border:1px dashed rgba(127,127,127,.6);border-radius:12px;background:rgba(127,127,127,.08);font-size:15px;line-height:1.6}.nx-set-lock button,.nx-set-empty button{align-self:flex-start;min-height:44px}'+
  '.nx-set-ap{height:108px;min-height:108px;display:flex;align-items:stretch;min-width:0}.nx-set-ap[hidden]{display:none}.nx-set-ap-btn{min-height:44px;min-width:76px;padding:0 14px;border:1px solid #0a5a85;border-radius:10px;background:#0a5a85;color:#fff;font:700 14px Cairo,sans-serif;cursor:pointer;white-space:nowrap}'+
  /* R232: the approval chip shows the WHOLE approver name (row 1, wraps, reserves two lines) and the time left + Lock on a fixed row 2 — nothing is cut and the rail below does not move when the name is short or long (up to two lines) */
  'html body .nx-set-ap #nxScopeChip:not(#a#a#a#a){position:static!important;left:auto!important;bottom:auto!important;max-width:none!important;width:100%;box-sizing:border-box;display:grid!important;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"n n" "t l";grid-template-rows:48px 44px;align-content:center;align-items:center;gap:2px 6px;padding:6px 6px 6px 10px;box-shadow:none;min-height:0;height:100%}'+
  'html body .nx-set-ap #nxScopeChip>span:first-child:not(#a#a#a#a){grid-area:n;min-width:0;height:48px;display:flex;align-items:center;white-space:normal!important;overflow:hidden;text-overflow:clip;overflow-wrap:anywhere;line-height:1.35}html body .nx-set-ap #nxScopeChip>span:first-child b{font-size:14px;white-space:normal;line-height:1.5;display:block;min-width:0}'+
  'html body .nx-set-ap #nxScopeChip .nx-sc-t:not(#a#a#a#a){grid-area:t;min-width:7.4em!important;width:auto;font-size:13px;text-align:start;direction:inherit}html body .nx-set-ap #nxScopeChip button{grid-area:l;flex:none;min-width:48px;padding:0 10px}'+
  '.nx-dirty{display:inline-block;margin-inline-start:10px;margin-block:-6px;padding:0 10px;line-height:20px;height:20px;border-radius:999px;background:#fff1d6;color:#7a3b00;font-size:13px;font-weight:700;vertical-align:middle}'+
  '.nx-form-foot{display:flex!important;align-items:center;gap:10px;flex-wrap:wrap;min-height:44px;margin-top:12px}.nx-form-foot .nx-foot-note{font-size:13px;color:#7a3b00;font-weight:600}'+
  '.nx-why{font-size:13px;color:#6b4a00;font-weight:600;margin:6px 0 0}small.nx-why{display:block;margin:0}'+
  '.nx-apv-msg{min-height:22px;font-size:14px}.nx-apv-msg.nx-apv-bad{color:#b42318;font-weight:700}#novaApvName[aria-invalid=true]{border-color:#b42318!important}'+
  P+':is(.btn,.nova-lang-btn,.nova-page-btn,.nova-tab,select,input:not([type=checkbox]):not([type=radio]),button:not(.nx-i)){min-height:44px}'+
  'html body #novaPageView button.nx-i:not(#a#a#a#a#a){box-sizing:border-box!important;width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;padding:0!important;border:0!important;border-radius:50%!important;margin-inline:0!important;background:radial-gradient(circle,rgba(0,113,164,.10) 0 14.5px,#0b5f8a 15px 16px,transparent 16.5px)!important;color:#0b5f8a!important;opacity:1!important;font:800 16px/1 Cairo,sans-serif!important;font-style:normal!important}'+
  /* R230: the LTR page has the rail on the right too — the divider line follows it (it used to stay 280px from the left edge, across the content) */
  /* R232: English (LTR) is the full mirror of Arabic on Settings: rail on the LEFT, content the same width, the divider line on the rail edge (the rail is right-side only in Arabic; the global RAIL-RIGHT class stays for the other screens) */
  '@media(min-width:801px){html[dir=ltr].nx-rail-right body #novaPageView.nx-settings .nova-set-rail:not(#a#a#a#a){left:0!important;right:auto!important;border-left:0!important;border-right:.8px solid #2a313a!important}html[data-nova-theme=light][dir=ltr].nx-rail-right body #novaPageView.nx-settings .nova-set-rail:not(#a#a#a#a){border-right-color:#e2e6ec!important}html[dir=ltr].nx-rail-right body #novaPageView.nx-frame.nx-settings:not(#a#a#a#a#a#a){padding:12px 14px 14px 294px!important}}'+
  '@media(min-width:801px) and (max-width:1320px){html[dir=ltr].nx-rail-right body #novaPageView.nx-frame.nx-settings:not(#a#a#a#a#a#a){padding-left:256px!important}}'+
  /* devices card */
  '.nx-dv .nx-dv-s{padding:14px 0;border-bottom:1px solid rgba(127,127,127,.25)}.nx-dv .nx-dv-s:last-child{border-bottom:0}.nx-dv .nx-dv-l{display:block;margin:0 0 8px;font-size:15px;font-weight:800}'+
  '.nx-dv .nx-dv-row{display:flex;gap:10px;align-items:stretch;flex-wrap:wrap}.nx-dv .nx-dv-row select{flex:1 1 220px;max-width:460px;min-width:0;min-height:44px}.nx-dv #nxScanTest{max-width:460px}.nx-dv .nx-dv-row .btn{flex:none;min-height:44px}.nx-dv .nx-dv-n{margin:8px 0 0;font-size:13px;color:#5b6573}'+
  '.nx-dv .nx-dv-out{display:block;margin-top:8px;min-height:24px;font-size:15px}.nx-dv-ok{color:#1b6e3c;font-weight:700}.nx-dv-no{color:#6b7280;font-weight:600}'+
  'html body #novaDevicesCard .nx-dv-ul:not(#a){list-style:none;margin:0;padding:0;display:block}html body #novaDevicesCard .nx-dv-ul li:not(#a){display:flex;justify-content:space-between;gap:12px;align-items:center;min-height:44px;padding:6px 0;margin:0;border:0;border-bottom:1px solid rgba(127,127,127,.18);border-radius:0;font-size:14px;background:none!important;box-shadow:none;cursor:default}html body #novaDevicesCard .nx-dv-ul li:last-child:not(#a){border-bottom:0}'+
  '.nx-tp{margin-top:10px}.nx-tp-doc{max-width:300px;padding:12px;border:1px dashed #6b7280;background:#fff;color:#111;font-size:13px;line-height:1.6}.nx-tp-doc h1{font-size:16px;margin:0 0 4px}.nx-tp-doc table{width:100%}.nx-tp-flag{border:2px dashed #111;padding:4px;text-align:center}'+
  'html body #novaDevicesCard .nx-fs-row:not(#a){min-height:56px}'+
  'html body #novaDevicesCard :is(#nxFullscreen,#nxAutoPrint):not(#a#a){appearance:none!important;-webkit-appearance:none!important;flex:none!important;width:64px!important;height:44px!important;min-width:64px!important;min-height:44px!important;box-sizing:border-box!important;padding:0!important;margin:0!important;border:0!important;border-radius:22px!important;background-color:#c3cad3!important;position:relative;cursor:pointer}'+
  'html body #novaDevicesCard :is(#nxFullscreen,#nxAutoPrint):not(#a#a)::after{content:"";position:absolute;top:4px;inset-inline-start:4px;width:36px;height:36px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25)}'+
  'html body #novaDevicesCard #nxFullscreen:not(#a#a):checked{background-color:#0071a4!important}html body #novaDevicesCard #nxFullscreen:not(#a#a):checked::after{inset-inline-start:24px}'+
  'html body #novaDevicesCard #nxAutoPrint:not(#a#a){opacity:.55;cursor:not-allowed}'+
  /* R232: the visible switch body is the full 64×44 (a 2px ring in the switch colours shows its real edge; the row and the layout are unchanged) */
  'html body #novaDevicesCard :is(#nxFullscreen,#nxAutoPrint):not(#a#a#a){box-shadow:inset 0 0 0 2px #56646f!important;background-color:#a9b3be!important}html body #novaDevicesCard #nxFullscreen:not(#a#a#a):checked{box-shadow:inset 0 0 0 2px #004a6e!important;background-color:#0071a4!important}'+

  /* R231: search mode — sections list stays, result cards use the width; compact language switcher; restart row; switch rows; toast × */
  'html body #novaPageView .nova-settings-grid[data-q="1"]:not(#a#a#a){grid-template-columns:minmax(0,1fr)!important;align-items:start}'+
  'html body #novaPageView .nova-settings-grid[data-q="1"]>.nova-set-sec:not(#a#a#a){grid-column:1/-1}'+
  'html body #novaPageView .nova-settings-grid[data-q="1"]>.nova-setting-card:not(#a#a#a#a#a#a#a#a){grid-column:1/-1!important;min-width:0}html body #novaPageView .nova-settings-grid[data-q="1"]>:is(#novaAuthCard,.nova-card-wide):not(#a#a#a#a#a#a#a#a){grid-column:1/-1!important}'+
  'html body #novaPageView .nova-settings-grid>.nova-setting-card>.nova-lang-switch:not(#a#a#a#a#a#a){display:inline-flex!important;width:max-content!important;max-width:100%!important;align-self:flex-start!important;flex-wrap:nowrap!important;gap:4px!important;margin-top:8px!important}'+
  'html body #novaPageView .nova-settings-grid>.nova-setting-card>.nova-lang-switch>button:not(#a#a#a#a#a#a){flex:0 0 auto!important;min-width:96px!important;min-height:44px!important;padding:0 18px!important;white-space:nowrap!important}'+
  'html body #novaPageView .nova-setting-card:has(>.nova-lang-switch):not(#a#a#a#a){min-height:132px}'+
  '.noRow{display:flex;align-items:center;gap:10px;flex-wrap:wrap;width:fit-content;max-width:100%;min-height:56px;padding:6px 0;border-bottom:1px solid rgba(127,127,127,.2)}.noRow>span{flex:1 1 220px;min-width:0}.noRow.noStopped{opacity:1}.noRow.noStopped>span{color:#5b6573;text-decoration:none}.noBadge{display:inline-block;padding:2px 10px;border-radius:999px;background:#e5e7eb;color:#374151;font-size:13px;font-weight:800}.noStopHd{margin:14px 0 2px;font-weight:800;font-size:14px;color:#5b6573}.noRow .btn{min-height:44px;flex:none}'+
  'html body #novaDevicesCard .nx-fs-row:not(#a#a){min-height:56px;padding:6px 8px;border-radius:12px}html body #novaDevicesCard label.nx-fs-row:not(#a#a){cursor:pointer}html body #novaDevicesCard label.nx-fs-row:not(#a#a):hover,html body #novaDevicesCard label.nx-fs-row:not(#a#a):focus-within{background:rgba(0,113,164,.07)}'+
  '@media(max-width:800px){#nxSetToast .nx-st-t{font-size:14px}}'+
  /* R233: one content column for every section; inputs as wide as their value; named search results; locked sections keep their place; the approval slot is always full */
  '@media(min-width:801px){html body #novaPageView.nx-settings .nova-settings-grid:not(#a#a#a){max-width:1160px;grid-template-columns:minmax(0,1fr)}html body #novaPageView.nx-settings .nova-settings-grid>.nova-setting-card:not(#a#a#a#a){grid-column:1/-1;max-width:none}}'+
  'html body #novaPageView.nx-settings .nova-setting-card :is(input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]),select):not(#a#a#a#a){max-width:420px}html body #novaPageView.nx-settings .nova-setting-card :is(input[type=number],input[type=date]):not(#a#a#a#a#a#a#a){max-width:220px}html body #novaPageView.nx-settings #nxSupport:not(#a#a#a#a#a){max-width:none!important;width:auto}html body #novaPageView.nx-settings .nova-setting-card :is(#novaProfAddress,#novaProfFooter,#noItems,#noCats,#novaApvName,#novaInvoicePrinter):not(#a#a#a#a){max-width:720px}'+
  '#noList .noBadge.noExp{background:#fde8e8!important;color:#8a1c1c!important;border:1px solid #e3a3a3;margin-inline-start:6px}.nx-set-res{display:flex;flex-direction:column;gap:4px;margin:6px 0 8px}.nx-set-res[hidden]{display:none!important}.nx-res-b{display:flex;flex-direction:column;align-items:flex-start;text-align:start;gap:2px;width:100%;min-height:52px;padding:8px 12px;border:1px solid #c9d2dc;border-radius:10px;background:#fff;color:#16212b;cursor:pointer;font:600 14px/1.3 Cairo,sans-serif}.nx-res-b b{font-weight:800;font-size:14px}.nx-res-b span{font-size:12.5px;color:#56636f}.nx-res-b:hover,.nx-res-b:focus-visible{background:#eaf4fb;border-color:#0a5a85}.nx-res-more{font-size:13px;color:#56636f;padding:4px 8px}.nx-q3{display:block;font-size:12.5px;color:#56636f;font-weight:500}'+
  '.nx-flash{outline:3px solid #f59e0b!important;outline-offset:3px;border-radius:6px;background-color:rgba(251,191,36,.2)!important;animation:nxfl 2.8s ease-out}@keyframes nxfl{0%,70%{outline-color:#f59e0b}100%{outline-color:transparent}}'+
  'html body #novaPageView .nova-setting-card.nx-lk>*:not(.nx-lkmsg):not(#a#a#a){visibility:hidden!important}.nova-setting-card.nx-lk{position:relative}.nx-lkmsg{position:absolute;inset:0;z-index:4;pointer-events:none}.nx-lkmsg>div{pointer-events:auto;position:sticky;top:64px;margin:8px 16px 0;display:flex;align-items:center;flex-wrap:wrap;gap:6px 14px;min-height:56px;padding:6px 14px;background:#fff8e6;border:1px solid #e0b24a;border-radius:10px;color:#5c3500;font:800 14.5px Cairo,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.08)}.nx-lkmsg span{font-weight:600;flex:1 1 auto}.nx-lkmsg button{min-height:44px;min-width:88px;padding:0 16px;border:0;border-radius:8px;background:#0a5a85;color:#fff;font:700 14px Cairo,sans-serif;cursor:pointer}'+
  '.nx-ap-lk{box-sizing:border-box;width:100%;min-height:106px;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"n n" "t l";grid-template-rows:48px 44px;align-content:center;height:100%;align-items:center;gap:2px 6px;padding:6px 6px 6px 10px;border:1px solid #b2bcc7;border-radius:12px;background:#fff8e6;color:#5c3500}.nx-ap-lk .nx-lk-n{grid-area:n;height:48px;overflow:hidden;display:flex;flex-direction:column;justify-content:center;line-height:1.35}.nx-ap-lk .nx-lk-n b{font:800 14px Cairo,sans-serif}.nx-ap-lk .nx-lk-n small{font:600 12.5px Cairo,sans-serif}.nx-ap-lk .nx-lk-t{grid-area:t;font-size:13px}.nx-ap-lk button{grid-area:l}'+
  'html body #novaPageView:has(>.nova-set-layout) .nova-setting-card .nx-src:not(#a#a#a#a){position:static!important;width:auto!important;height:auto!important;overflow:visible!important;clip:auto!important;white-space:normal!important;margin:2px 0 10px!important;padding:0!important;border:0!important;display:block;color:#4b5866;font:500 14px/1.6 Cairo,sans-serif}html body #novaPageView:has(>.nova-set-layout) button.nx-i:not(#a#a#a#a#a#a){display:none!important}'+
  /* R234 item 4: the approval slot is exactly 108px high in every state (open, locked, counting, long name), so the links under it never move */
  'html body .nova-set-rail .nx-set-ap:not([hidden]):not(#a#a#a){box-sizing:border-box;flex:0 0 108px;height:108px;min-height:108px;max-height:108px;overflow:hidden}html body .nx-set-ap>.nx-ap-lk:not(#a#a#a),html body .nx-set-ap>#nxScopeChip:not(#a#a#a#a#a){box-sizing:border-box;height:108px!important;min-height:108px!important;max-height:108px!important;margin:0!important}'+
  /* R234 item 7: a native checkbox in Settings is drawn at 24px but presses on a 44x44 box */
  'html body .nova-set-layout input[type=checkbox]:not([role=switch]):not(#a#a#a){-webkit-appearance:none;appearance:none;box-sizing:border-box;width:44px;height:44px;min-width:44px;margin:0;padding:0;border:0;border-radius:0;background:transparent url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Crect x=%272%27 y=%272%27 width=%2720%27 height=%2720%27 rx=%274%27 fill=%27white%27 stroke=%27%236b7280%27 stroke-width=%272%27/%3E%3C/svg%3E") no-repeat center/24px 24px!important;cursor:pointer;vertical-align:middle}html body .nova-set-layout input[type=checkbox]:not([role=switch]):checked:not(#a#a#a){background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Crect x=%271%27 y=%271%27 width=%2722%27 height=%2722%27 rx=%275%27 fill=%27%230a5a85%27/%3E%3Cpath d=%27M6 12.5l4 4 8-9%27 fill=%27none%27 stroke=%27white%27 stroke-width=%273%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E")!important}html body .nova-set-layout input[type=checkbox]:not([role=switch]):focus-visible:not(#a#a#a){outline:2px solid #0a5a85;outline-offset:-2px}'+
  /* R234 item 3 (phone): the result list floats over the page instead of pushing it, so the content under the search does not move while typing */
  '@media(max-width:800px){html body .nova-set-rail:not(#a#a#a){position:relative}}html body .nova-set-rail .nx-set-q:not(#a#a#a){position:absolute;top:var(--nxst,0px);inset-inline:0;z-index:41;background:#fff;border-radius:10px;box-sizing:border-box}html body .nova-set-rail .nx-set-res:not(#a#a#a){position:absolute;top:var(--nxst,0px);inset-inline:0;z-index:40;margin:var(--nxq,0px) 0 0;padding:8px;background:#fff;border:1px solid #b2bcc7;border-radius:12px;box-shadow:0 12px 28px rgba(0,0,0,.22);max-height:min(52vh,460px);overflow:auto}'+
  /* R236 item 1: on desktop the counter + result list float in the CONTENT area beside the rail (never over the sections list) */
  '@media(min-width:801px){html body .nova-set-rail .nx-set-q:not(#a#a#a#a),html body .nova-set-rail .nx-set-res:not(#a#a#a#a){position:fixed;inset-inline:auto;left:var(--nxfl,0px);right:auto;width:var(--nxfw,420px);top:var(--nxft,0px);box-sizing:border-box}html body .nova-set-rail .nx-set-q:not(#a#a#a#a){padding:8px 12px;border:1px solid #b2bcc7;box-shadow:0 12px 28px rgba(0,0,0,.22)}}'+
  /* R234 item 2: switch beside its title (title + switch on one line, explanation under it, one readable block); column centred; profile form in two columns with Save right under it */
  'html body #novaDevicesCard .nx-fs-row:not(#a#a#a){display:grid!important;grid-template-columns:max-content max-content;justify-content:start!important;align-items:center!important;column-gap:16px;row-gap:2px;max-width:680px}html body #novaDevicesCard .nx-fs-row:not(#a#a#a) .nx-fs-txt{display:contents}html body #novaDevicesCard .nx-fs-row:not(#a#a#a) .nx-fs-txt b{grid-column:1;grid-row:1}html body #novaDevicesCard .nx-fs-row:not(#a#a#a)>input{grid-column:2;grid-row:1}html body #novaDevicesCard .nx-fs-row:not(#a#a#a) .nx-fs-txt small{grid-column:1/-1;grid-row:2;width:0;min-width:100%;max-width:640px}'+
  '@media(min-width:801px){html body #novaPageView.nx-settings .nova-settings-grid:not(#a#a#a#a){margin-inline:auto!important}html body #novaPharmacyProfileCard:not(.nova-sec-hide):not(#a#a#a#a#a#a#a#a#a#a#a#a){display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 16px;align-items:start}html body #novaPharmacyProfileCard>:is(h3,.nx-src,#novaProfMsg):not(#a#a#a){grid-column:1/-1}html body #novaPharmacyProfileCard .nova-prof-grid:not(#a#a#a){display:contents}html body #novaPharmacyProfileCard .nova-prof-grid>label:not(#a#a#a){min-width:0;margin:0}html body #novaPharmacyProfileCard .nova-prof-grid>label:nth-child(7):not(#a#a#a){grid-column:span 2}html body #novaPharmacyProfileCard .nova-prof-grid>label:nth-child(6):not(#a#a#a){grid-column:auto}html body #novaPharmacyProfileCard .nova-prof-acts:not(#a#a#a){grid-column:auto;align-self:end;max-width:none;margin:0 0 22px;position:relative;min-height:44px}html body #novaPharmacyProfileCard .nova-prof-acts .nx-foot-note:not(#a#a#a){position:absolute;top:calc(100% + 2px);inset-inline:0;white-space:nowrap;font-size:12.5px}}'+
  /* R235: forms use the whole card: offers / coupons in grids (fields side by side, Add / Save in the same row as the last fields), rows shrink to their text, toast beside its row, cancel hidden outside edit, flash on return */
  '@media(min-width:801px){#noList .noRow{flex-wrap:nowrap}#noList .noRow>span:first-child{min-width:0;overflow-wrap:anywhere}}'+
  '#novaOffersCard{position:relative}#novaOffersCard .nx-fgrid{display:grid;grid-template-columns:1fr;gap:12px 16px;align-items:start;margin:0 0 10px}#novaOffersCard .nx-fld{min-width:0;display:flex;flex-direction:column;gap:4px}#novaOffersCard .nx-fld>label{margin:0}html body #novaOffersCard .nx-fgrid>.nx-facts:not(#a#a#a#a#a#a#a){margin:0;min-height:44px;align-self:end;gap:8px;flex-direction:row;flex-wrap:wrap;align-items:flex-end;justify-content:flex-start}#novaOffersCard .nx-fgrid>.nx-facts>.btn{margin:0!important}#novaOffersCard .nx-foot-note{display:none}'+
  '@media(min-width:801px){#novaOffersCard .nx-fgrid{grid-template-columns:repeat(auto-fit,minmax(230px,1fr))}#novaOffersCard .nx-fgrid>.nx-w2{grid-column:span 2}}'+
  /* R236 item 4: no dead space between a card's fields and its buttons (desktop only; the phone keeps its single column) */
  '@media(min-width:801px){html body #novaPageView.nx-settings #novaSaleSettingsCard:not(.nova-sec-hide):not(#a#a#a#a#a#a#a#a#a#a#a#a){display:grid!important;grid-template-columns:minmax(260px,420px) 240px;justify-content:start;column-gap:32px;row-gap:4px;align-items:start}html body #novaPageView.nx-settings #novaSaleSettingsCard>h3:not(#a#a#a#a#a#a#a#a#a#a#a#a){grid-column:1/-1}html body #novaPageView.nx-settings #novaSaleSettingsCard>label:nth-of-type(1):not(#a#a#a#a#a#a#a#a#a#a#a#a){grid-column:1;grid-row:2;margin:10px 0 0}html body #novaPageView.nx-settings #novaSaleSettingsCard>select:not(#a#a#a#a#a#a#a#a#a#a#a#a){grid-column:1;grid-row:3}html body #novaPageView.nx-settings #novaSaleSettingsCard>label:nth-of-type(2):not(#a#a#a#a#a#a#a#a#a#a#a#a){grid-column:2;grid-row:2;margin:10px 0 0}html body #novaPageView.nx-settings #novaSaleSettingsCard>input:not(#a#a#a#a#a#a#a#a#a#a#a#a){grid-column:2;grid-row:3}html body #novaPageView.nx-settings #novaSaleSettingsCard>#nssNote:not(#a#a#a#a#a#a#a#a#a#a#a#a){grid-column:1;grid-row:4;margin:20px 0 0;align-self:center}html body #novaPageView.nx-settings #novaSaleSettingsCard>.nx-form-foot:not(#a#a#a#a#a#a#a#a#a#a#a#a){grid-column:2/-1;grid-row:4;margin:20px 0 0;flex-wrap:nowrap}html body #novaPageView.nx-settings .nova-setting-card:has(.nova-lang-switch):not(.nova-sec-hide):not(#a#a#a#a#a#a#a#a#a#a#a#a){display:grid!important;grid-template-columns:max-content max-content;column-gap:40px;row-gap:2px;align-items:center;justify-content:start;padding-block:16px;min-height:0!important}html body #novaPageView.nx-settings .nova-setting-card:has(.nova-lang-switch)>h3:not(#a#a#a#a#a#a#a#a#a#a#a#a){grid-column:1;grid-row:1;margin:0!important}html body #novaPageView.nx-settings .nova-setting-card:has(.nova-lang-switch)>.nx-src:not(#a#a#a#a#a#a#a#a#a#a#a#a){grid-column:1;grid-row:2;margin:0!important}html body #novaPageView.nx-settings .nova-setting-card:has(.nova-lang-switch)>.nova-lang-switch:not(#a#a#a#a#a#a#a#a#a#a#a#a){grid-column:2;grid-row:1/3;margin:0!important}html body #novaPageView.nx-settings #noOfferGrid:not(#a#a#a#a#a#a#a#a#a#a){grid-template-columns:repeat(12,minmax(0,1fr));gap:30px 12px}html body #novaPageView.nx-settings #noOfferGrid>:nth-child(1):not(#a#a#a#a#a#a#a#a#a#a){grid-column:span 3}html body #novaPageView.nx-settings #noOfferGrid>:nth-child(2):not(#a#a#a#a#a#a#a#a#a#a){grid-column:span 5}html body #novaPageView.nx-settings #noOfferGrid>:nth-child(3):not(#a#a#a#a#a#a#a#a#a#a){grid-column:span 4}html body #novaPageView.nx-settings #noOfferGrid>:is(:nth-child(4),:nth-child(5),:nth-child(6)):not(#a#a#a#a#a#a#a#a#a#a){grid-column:span 2}html body #novaPageView.nx-settings #noOfferGrid>:is(:nth-child(7),:nth-child(8)):not(#a#a#a#a#a#a#a#a#a#a){grid-column:span 3}html body #novaPageView.nx-settings #noOfferGrid>.nx-facts:not(#a#a#a#a#a#a#a#a#a#a#a#a){grid-column:1/-1;margin-top:-28px!important}html body #novaPageView.nx-settings #noCouponGrid:not(#a#a#a#a#a#a#a#a#a#a){grid-template-columns:repeat(12,minmax(0,1fr));gap:30px 12px;margin-bottom:34px}html body #novaPageView.nx-settings #noCouponGrid>:is(:nth-child(1),:nth-child(2),:nth-child(3),:nth-child(4),:nth-child(5),:nth-child(6)):not(#a#a#a#a#a#a#a#a#a#a){grid-column:span 3}html body #novaPageView.nx-settings #noCouponGrid>.nx-facts:not(#a#a#a#a#a#a#a#a#a#a#a#a){grid-column:span 6;margin:0!important;padding-inline-start:12px;align-self:end}#novaOffersCard .nx-fgrid .nx-fld{position:relative}#novaOffersCard .nx-fgrid .nx-dmy-h:not(#a#a#a#a#a#a){position:absolute;top:100%;inset-inline:0;margin:4px 0 0;min-height:0;white-space:nowrap}}'+
  'html body #novaPageView.nx-settings #novaOffersCard .nx-fld :is(input,select):not(#a#a#a#a#a#a#a#a#a#a){max-width:none;width:100%}html body #novaPageView.nx-settings #novaOffersCard .nx-fld .nx-dmy input.nx-dmy-i:not(#a#a#a#a#a#a#a#a#a#a){width:64px!important;max-width:64px!important}html body #novaPageView.nx-settings #novaOffersCard .nx-fld .nx-dmy input:is(#noFromY,#noToY,#ncToY):not(#a#a#a#a#a#a#a#a#a#a){width:88px!important;max-width:88px!important}'+
  'html body #novaPageView.nx-settings #novaPharmacyProfileCard .nova-prof-grid :is(input,select):not(#a#a#a#a#a#a#a#a#a#a){max-width:none;width:100%}'+
  '#noCancel[hidden],#ncCancel[hidden]{display:none!important}#noList .noRow.noFlash{animation:nxRowFlash 1.8s ease-out}@keyframes nxRowFlash{0%,35%{background:rgba(245,158,11,.42)}100%{background:transparent}}'+
  '#nxSetToast.nx-st-side .nx-st-u{order:-1;min-width:64px}#nxSetToast.nx-st-side{position:absolute;left:auto;bottom:auto;transform:none;max-width:none;z-index:30;box-shadow:0 4px 14px rgba(0,0,0,.25)}'+
  
  /* R234: offers/coupons rows carry Edit / Delete / Stop-Restart at fixed widths (the pressed button never shrinks); three-box date entry */
  '#noList .noRow .noActs{display:flex;gap:8px;flex:none;align-items:center;margin-inline-start:8px}#noList .noRow .noActs .btn{box-sizing:border-box;min-height:44px;padding-inline:10px;white-space:nowrap}#noList .noRow .noActs .btn[data-act=edit],#noList .noRow .noActs .btn[data-act=delete]{width:88px}#noList .noRow .noActs .btn[data-act=stop],#noList .noRow .noActs .btn[data-act=resume]{width:128px}#noList .noRow.noEditing{background:rgba(251,191,36,.18);outline:2px solid #f59e0b;outline-offset:-2px;border-radius:8px}'+
  '.nx-dmy{display:flex;gap:10px;align-items:flex-end;margin:2px 0 0}.nx-dmy-p{display:flex;flex-direction:column;gap:2px}.nx-dmy-l{font-size:13px;font-weight:700;color:#4b5563}html body #novaPageView .nova-setting-card .nx-dmy input.nx-dmy-i:not(#a#a#a#a){width:64px!important;min-width:0;max-width:64px!important;min-height:44px;padding-inline:4px;text-align:center}html body #novaPageView .nova-setting-card .nx-dmy input#noFromY:not(#a#a#a#a),html body #novaPageView .nova-setting-card .nx-dmy input#noToY:not(#a#a#a#a),html body #novaPageView .nova-setting-card .nx-dmy input#ncToY:not(#a#a#a#a){width:88px!important;max-width:88px!important}.nx-dmy-h{display:block;min-height:20px;color:#5b6573;font-size:13px;line-height:1.5;margin:4px 0 10px}.nx-dmy.bad+.nx-dmy-h{color:#b42318;font-weight:800}.nx-dmy.bad input{border-color:#b42318!important;box-shadow:0 0 0 1px #b42318}'+
  /* leave dialog */
  '#nxSetLeave{position:fixed;inset:0;z-index:100010;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45);padding:16px}#nxSetLeave .nx-lv-card{width:min(440px,100%);background:#fff;color:#111;border-radius:14px;padding:18px;box-shadow:0 12px 40px rgba(0,0,0,.3)}#nxSetLeave h3{margin:0 0 6px;font-size:18px}#nxSetLeave p{margin:0 0 14px;font-size:14px;color:#374151}.nx-lv-acts{display:flex;flex-direction:column;gap:8px}.nx-lv-acts .btn{min-height:44px;width:100%}';
 d.head.appendChild(st);
 /* R237 items 5,6,9: ONE card width on desktop, every card's content fills it (fields stretch, buttons sit on the fields' line or <=24px from them), lock-box lines are real 44px buttons, switches say their state in a word. Phone untouched (everything below is desktop only). */
 (function(){var Z=':not(#a#a#a#a#a#a#a#a#a#a#a#a#a#a)',P='html body #novaPageView.nx-settings ',C='.nova-setting-card',css='@media(min-width:801px){'
  +P+'.nova-settings-grid'+Z+'{max-width:780px}'+P+C+Z+'{position:relative}'
  /* sale rules: the two fields and Save on ONE line */
  +P+'#novaSaleSettingsCard:not(.nova-sec-hide)'+Z+'{grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;column-gap:14px;justify-content:stretch}'
  +P+'#novaSaleSettingsCard>:is(select,input)'+Z+'{width:100%;max-width:none}'
  +P+'#novaSaleSettingsCard>#nssNote'+Z+'{grid-column:1/-1;grid-row:4;margin:14px 0 0}'
  +P+'#novaSaleSettingsCard>.nx-form-foot'+Z+'{grid-column:3;grid-row:3;margin:0;align-self:end}'
  /* language / push cards: the segmented control fills the line next to the title */
  +P+C+':has(.nova-lang-switch):not(.nova-sec-hide)'+Z+'{grid-template-columns:max-content minmax(0,1fr)!important;justify-content:stretch!important;column-gap:32px}'
  +P+C+':has(.nova-lang-switch)>.nova-lang-switch'+Z+'{display:flex!important;width:100%!important;max-width:none!important;box-sizing:border-box}'+P+C+':has(.nova-lang-switch)>.nova-lang-switch>button'+Z+'{flex:1 1 0!important;min-width:0!important}'
  +P+'#novaPharmacyProfileCard .nova-prof-grid>label:has(#novaProfFooter)'+Z+'{grid-column:1/-1!important}'+P+'#novaPharmacyProfileCard>.nova-prof-acts'+Z+'{grid-column:1/-1!important;grid-row:auto!important;display:flex!important;flex-direction:row!important;gap:12px;align-items:center;margin:0!important;width:auto!important}'+P+'#novaPharmacyProfileCard>.nova-prof-acts>.btn'+Z+'{flex:1 1 0}'
  /* offers: 12 columns, 3 rows of 4+4+4; Add sits in the last cell of the last line */
  +P+'#noOfferGrid>*'+Z+'{grid-column:span 4}'+P+'#noOfferGrid>.nx-facts'+Z+'{grid-column:span 4;margin:0!important;align-self:end;display:flex;gap:8px}'
  +P+'#noCouponGrid>*'+Z+'{grid-column:span 3}'+P+'#noCouponGrid>:is(:nth-child(5),:nth-child(6),.nx-facts)'+Z+'{grid-column:span 4}'+P+'#noCouponGrid>.nx-facts'+Z+'{margin:0!important;padding:0;align-self:end;display:flex;gap:8px}'
  +P+'#novaOffersCard .nx-facts .btn'+Z+'{flex:1 1 0;min-width:0;padding-inline:8px;white-space:nowrap}'
  +P+'#noOfferGrid'+Z+'{margin-bottom:34px}'
  +P+'#novaOffersCard .nx-fld .nx-dmy'+Z+'{gap:8px}'+P+'#novaOffersCard .nx-fld .nx-dmy input:is(#noFromY,#noToY,#ncToY)'+Z+'{width:80px!important;max-width:80px!important}'
  /* devices / server / backup / accounts / about: content fills the card */
  +P+'#nxScanTest'+Z+'{width:100%;max-width:none}'+P+'#nxDvList li'+Z+'{justify-content:flex-start;gap:14px}'
  +P+'#noList .noRow'+Z+'{display:flex!important;width:100%!important;max-width:none!important;box-sizing:border-box;align-items:center;gap:14px}'+P+'#noList .noRow>span'+Z+'{flex:0 1 auto;min-width:0;max-width:50%}'+P+'#noList .noRow>.noActs'+Z+'{flex:0 0 auto!important;display:flex!important;gap:8px}'+P+'#noList .noRow>.noActs>button'+Z+'{flex:0 0 160px!important;min-width:0;width:160px}'
  +P+'.nova-vat-row'+Z+'{display:flex;gap:10px;align-items:center;width:100%}'+P+'.nova-vat-row>:is(input,button)'+Z+'{flex:1 1 0;min-width:0;max-width:none;width:auto}'+P+'#novaNearExpiryDays'+Z+'{width:100%!important;max-width:none!important;box-sizing:border-box}'
  +P+'.nsw-row'+Z+'{display:grid;grid-template-columns:22px minmax(0,max-content) minmax(160px,1fr);column-gap:12px;align-items:center}'+P+'.nsw-row>.nsw-act'+Z+'{width:auto;min-width:0}'+P+'.nsw-row>.nsw-act .btn'+Z+'{width:100%;max-width:none}'
  +P+'.nfb-card-actions .btn'+Z+'{flex:1 1 0;min-width:0}'
  +P+'#novaAuthForm'+Z+'{max-width:none;width:100%;box-sizing:border-box}'+P+'#novaAuthForm :is(input,button)'+Z+'{max-width:none;width:100%}'+P+'#nxFirstLock'+Z+'{max-width:none!important;width:100%!important;box-sizing:border-box}'+P+'#novaPermMatrix'+Z+'{width:100%}'
  +P+'.nx-supp-a .btn'+Z+'{width:100%;max-width:none}'
  +'}'
  +'.nx-lock-why[hidden]{display:none!important}'
  /* phone: Save right under the last field, the note after it (Nova decision د) */
  +'@media(max-width:800px){html body #novaSaleSettingsCard>.nx-form-foot'+Z+'{order:1!important;margin-top:12px!important}html body #novaSaleSettingsCard>#nssNote'+Z+'{order:2!important;margin:12px 0 0!important}}'
  /* lock box: the text block and the Devices line are 44px+ pressable buttons (every width) */
  +'.nx-ap-lk button.nx-lk-n{box-sizing:border-box;border:0;background:transparent;padding:0;margin:0;text-align:start;color:inherit;cursor:pointer;width:100%;font:inherit}.nx-ap-lk button.nx-lk-t{box-sizing:border-box;align-self:stretch;min-height:44px;border:0;background:transparent;padding:0;margin:0;text-align:start;font:600 13px Cairo,sans-serif;color:#0a5a85;text-decoration:underline;cursor:pointer}'
  /* a switch says its state in a word right beside it */
  +'html body #novaDevicesCard .nx-fs-row:not(#a#a#a#a) .nx-sw-st{grid-column:3;grid-row:1;font:700 14px Cairo,sans-serif;color:#16212b;min-width:3em}html body #novaDevicesCard .nx-fs-row:not(#a#a#a#a){grid-template-columns:max-content max-content max-content}';
  var st2=d.createElement('style');st2.id='nxR237css';st2.textContent=css;d.head.appendChild(st2)})();

 /* R238: offer/coupon rows that never crush their title, error hint that cannot move anything, no empty strip inside a card (short fields + unit + save note on one line, status rows fill), Save primary / Reset secondary, 44px chips and summary, separate WhatsApp buttons, example placeholders */
 (function(){var Z=':not(#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a)',P='html body #novaPageView.nx-settings ',C='.nova-setting-card',css='@media(min-width:801px){'
  /* 1 rows: title >=180px, 1-2 lines; buttons as wide as their words (>=44 high) and wrap to a second line when the place is short */
  +P+'#noList .noRow'+Z+'{display:flex!important;flex-wrap:wrap!important;align-items:center;gap:6px 12px;width:100%!important;max-width:none!important;box-sizing:border-box;min-height:56px}'
  +P+'#noList .noRow>span'+Z+'{flex:0 1 auto!important;min-width:0!important;max-width:100%!important;overflow-wrap:break-word!important;word-break:normal!important;line-height:1.45}'
  +P+'#noList .noRow>.noBadge'+Z+'{flex:0 0 auto!important;white-space:nowrap!important;margin:0!important}'
  +P+'#noList .noRow>.noActs'+Z+'{flex:0 0 auto!important;display:flex!important;flex-wrap:nowrap;gap:8px;margin-inline-start:0!important}'
  +P+'#noList .noRow>.noActs>button'+Z+'{flex:0 0 auto!important;width:auto!important;min-width:72px!important;padding-inline:14px!important;white-space:nowrap!important}'+P+'#noList .noRow>.noActs>button:last-child'+Z+'{min-width:120px!important}'
  /* 2 the date hint/error overlays the gap under the boxes (never in the flow); a long error wraps inside its own column and the gap below the grid is reserved for 3 lines */
  +P+'#novaOffersCard .nx-fgrid .nx-dmy-h'+Z+'{white-space:normal!important;line-height:1.35!important;font-size:12.5px!important;overflow-wrap:break-word}'
  +P+'#noOfferGrid'+Z+'{margin-bottom:14px!important}'+P+'#noCouponGrid'+Z+'{margin-bottom:62px!important}'
  /* 3 profile card: 3 + 2 + 1 + 1 fields per line, the long ones fill the line */
  +P+'#novaPharmacyProfileCard:not(.nova-sec-hide)'+Z+'{grid-template-columns:repeat(12,minmax(0,1fr))!important}'+P+'#novaPharmacyProfileCard>:is(h3,p,.nova-prof-acts,#novaProfMsg)'+Z+'{grid-column:1/-1!important}'
  +P+'#novaPharmacyProfileCard .nova-prof-grid>label'+Z+'{grid-column:span 4!important}'
  +P+'#novaPharmacyProfileCard .nova-prof-grid>label:is(:has(#novaProfPhone),:has(#novaProfTaxId))'+Z+'{grid-column:span 6!important}'
  +P+'#novaPharmacyProfileCard .nova-prof-grid>label:is(:has(#novaProfAddress),:has(#novaProfFooter))'+Z+'{grid-column:1/-1!important}'
  +P+'#novaPharmacyProfileCard .nova-prof-grid :is(input,select)'+Z+'{width:100%!important;max-width:none!important;box-sizing:border-box}'
  /* 4 Save is the loud primary beside the fields; Reset is the quiet secondary 60px away */
  +P+'#novaPharmacyProfileCard>.nova-prof-acts'+Z+'{display:flex!important;flex-direction:row!important;gap:60px!important;align-items:center}'
  +P+'#novaPharmacyProfileCard #novaProfSave'+Z+'{flex:1 1 0!important;min-height:48px;font-size:16px!important;font-weight:800!important}'
  +P+'#novaPharmacyProfileCard #novaProfReset'+Z+'{flex:0 0 238px!important;min-height:44px;font-size:13px!important;font-weight:500!important;background:transparent!important;color:#56636f!important;border:1px solid #c9d2dc!important;box-shadow:none!important}'
  /* sale rules: select | number (<=220) | Save on one line */
  +P+'#novaSaleSettingsCard:not(.nova-sec-hide)'+Z+'{grid-template-columns:minmax(0,1fr) 220px max-content!important}'
  /* short numbers: <=220 with the unit and the auto-save note on the same line */
  +P+'.nova-vat-row'+Z+'{display:flex;gap:10px;align-items:center;width:100%}'
  +P+'.nova-vat-row>input[type=number]'+Z+'{flex:0 0 160px!important;width:160px!important;max-width:220px!important;min-height:44px!important;box-sizing:border-box}'
  +P+'.nova-vat-row>.nova-unit'+Z+'{flex:0 0 auto}'
  +P+'.nova-vat-row>.nx-autosave'+Z+'{flex:1 1 0;min-width:0}'
  +P+'#novaBackendCard .nova-vat-row>:is(input,button)'+Z+'{flex:1 1 0;width:auto;max-width:none}'
  /* approvers: the name field <=420, the button fills the rest */
  +P+'.nx-apv-add'+Z+'{display:flex;gap:12px;align-items:stretch}'+P+'.nx-apv-add>input'+Z+'{flex:0 1 420px;width:auto!important;max-width:420px!important}'+P+'.nx-apv-add>button'+Z+'{flex:1 1 0;width:auto;min-width:0}'
  /* accounts: name + password + Enter on one line (each field <=420) */
  +P+'#novaAuthForm'+Z+'{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr) max-content;gap:10px 12px;align-items:stretch}'
  +P+'#novaAuthForm>h4'+Z+'{grid-column:1/-1;grid-row:1}'+P+'#novaAuthForm>#novaAuthName'+Z+'{grid-column:1;grid-row:2;width:100%!important;max-width:420px!important}'+P+'#novaAuthForm>#novaAuthPw'+Z+'{grid-column:2;grid-row:2;width:100%!important;max-width:420px!important}'+P+'#novaAuthForm>#novaAuthIn'+Z+'{grid-column:3;grid-row:2;width:auto!important;padding-inline:28px}'+P+'#novaAuthForm>#novaAuthHint'+Z+'{grid-column:1/-1;grid-row:3}'
  /* devices: status rows fill the card (name, then the state in a tinted cell that takes the rest), switch rows are full-width bands */
  +P+'#novaDevicesCard .nx-dv-ul li'+Z+'{justify-content:flex-start!important;gap:12px!important}'+P+'#novaDevicesCard .nx-dv-ul li>span:first-child'+Z+'{flex:0 0 auto}'
  +P+'#novaDevicesCard .nx-dv-ul li>span:last-child'+Z+'{flex:1 1 0;min-width:0;display:flex;align-items:center;min-height:32px;padding:2px 12px;border-radius:8px;background:#f1f4f7;font-size:13px}'+P+'#novaDevicesCard .nx-dv-ul li>.nx-dv-ok:last-child'+Z+'{background:#e8f5ec}'
  +P+'#novaDevicesCard .nx-fs-row'+Z+'{display:grid!important;grid-template-columns:max-content max-content max-content minmax(0,1fr)!important;justify-content:stretch!important;align-items:center!important;column-gap:14px;max-width:none!important;width:100%!important;box-sizing:border-box;border:1px solid #d5dde5;background:#f7f9fb;padding:10px 14px}'
  +P+'#novaDevicesCard .nx-fs-row .nx-fs-txt'+Z+'{display:contents!important}'+P+'#novaDevicesCard .nx-fs-row .nx-fs-txt b'+Z+'{grid-column:1;grid-row:1;display:block;margin:0}'+P+'#novaDevicesCard .nx-fs-row .nx-fs-txt small'+Z+'{grid-column:4;grid-row:1;display:block;width:auto;min-width:0;max-width:none;margin:0}'+P+'#novaDevicesCard .nx-fs-row .nx-fs-txt small.nx-why'+Z+'{grid-column:1/-1!important;grid-row:2!important;margin-top:8px}'
  +P+'#novaDevicesCard .nx-fs-row>input'+Z+'{grid-column:2;grid-row:1}'+P+'#novaDevicesCard .nx-fs-row>.nx-sw-st'+Z+'{grid-column:3;grid-row:1}'
  /* about: each value sits right after its name, in a tinted cell that takes the line */
  +P+'.nova-about>div'+Z+'{display:flex!important;gap:12px;align-items:center}'+P+'.nova-about>div>dt'+Z+'{flex:0 0 auto}'+P+'.nova-about>div>dd'+Z+'{flex:1 1 0;min-width:0;margin:0!important;padding:3px 12px;border-radius:8px;background:#f1f4f7}'
  +'}'
  +'html body #novaPermDetails>summary'+Z+'{min-height:48px;display:flex;align-items:center;gap:10px;padding:0 14px;border:1px solid #b9c4cf;border-radius:10px;background:#f4f7fa;font-weight:700;cursor:pointer;list-style:none}'+'html body #novaPermDetails>summary::-webkit-details-marker'+Z+'{display:none}'+'html body #novaPermDetails>summary::after'+Z+'{content:"▾";margin-inline-start:auto;font-size:16px}'+'html body #novaPermDetails[open]>summary::after'+Z+'{content:"▴"}'
  +'@media(max-width:800px){html body #novaPharmacyProfileCard .nova-prof-acts'+Z+'{display:flex!important;gap:24px!important;width:100%}html body #novaPharmacyProfileCard #novaProfSave'+Z+'{flex:2 1 0!important;min-height:48px;font-size:16px!important;font-weight:800!important}html body #novaPharmacyProfileCard #novaProfReset'+Z+'{flex:1 1 0!important;min-height:44px;font-size:13px!important;font-weight:500!important;background:transparent!important;color:#56636f!important;border:1px solid #c9d2dc!important;box-shadow:none!important}}'
  +'@media(max-width:800px){html body #novaOffersCard .nx-dmy-h{min-height:56px;line-height:1.35;font-size:12.5px}}'
  /* 6 the two WhatsApp buttons are separate, bordered, >=48 high, with a clear gap (every width) */
  +'html body #novaPushCard .nova-lang-switch'+Z+'{display:flex!important;gap:14px!important;background:transparent!important;border:0!important;padding:0!important;box-shadow:none!important;align-items:stretch}'
  +'html body #novaPushCard .nova-lang-switch>button'+Z+'{flex:1 1 0!important;min-width:0!important;min-height:48px!important;border:1px solid #8d9fb0!important;border-radius:10px!important;background:#fff!important;color:#16212b!important;font-weight:700;box-shadow:none!important;margin:0!important}'
  +'@media(min-width:801px){html body #novaPageView.nx-settings #novaPushCard:not(.nova-sec-hide)'+Z+'{grid-template-columns:minmax(0,1fr) 340px!important;column-gap:32px}}'
  /* 5 the locked-section chip is a 44px-high split-button end cap (every width); the accounts drawer bar is a real button */
  +'html body #novaPageView .nova-set-nav>a[data-locked]'+Z+'{min-height:48px}'
  +'html body #novaPageView .nova-set-nav>a[data-locked]::after'+Z+'{min-height:44px!important;min-width:64px;justify-content:center;border:1px solid rgba(90,104,118,.45)!important;border-radius:10px!important;background:rgba(127,127,127,.16)!important;background-clip:border-box!important;padding:0 12px!important;font-size:13px!important;color:#16212b}'
  /* 7 auto-save note, example placeholders, label/field spacing in the approval dialog */
  +'html body #novaPageView.nx-frame .nx-dmy.bad+.nx-dmy-h'+Z+Z+Z+',html body #novaPageView .nx-dmy.bad+.nx-dmy-h'+Z+Z+Z+'{color:#b42318!important;font-weight:800!important}'
  +'.nx-autosave{display:flex;align-items:center;min-height:44px;padding:0 14px;box-sizing:border-box;background:#eef7f1;border:1px solid #cfe3d6;border-radius:8px;color:#17603a;font-size:13.5px;font-weight:700}'
  +'html body #novaPageView .nx-dmy input::placeholder,html body #novaPageView .nx-fgrid input::placeholder{color:#8a96a3;font-style:italic;opacity:1}'
  +'html body #novaSaleApproval label[for=novaSaUser],html body #novaSaleApproval label:has(+#novaSaUser){display:block;margin:0 0 12px!important;line-height:1.5}';
  var st3=d.createElement('style');st3.id='nxR238css';st3.textContent=css;d.head.appendChild(st3)})();

 /* R239: rows on ONE line (title + buttons), Add at the reading-start side, danger pairs (safe = primary, risky = quiet outline, far apart), real 44px chips, uniform setup rows, a quiet auto-save note, one toast that lives inside its card / in the deleted row's place */
 (function(){var Z=':not(#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a)',P='html body #novaPageView ',css=''
  /* 1 list rows: title, then the buttons ≤16px after it on the same line; the badges drop to a second line under the title (row ≤100px) */
  +'@media(min-width:801px){'
  +P+'#noList .noRow'+Z+'{gap:6px 16px!important;padding-block:8px!important}'
  +P+'#noList .noRow>span'+Z+'{order:1}'+P+'#noList .noRow>.noActs'+Z+'{order:2;gap:8px!important}'
  +P+'#noList .noRow:has(>.noBadge)::after{content:"";order:3;flex:0 0 100%;height:0;margin:0}'
  +P+'#noList .noRow>.noBadge'+Z+'{order:4;margin-inline-end:8px!important}'
  +P+'#noList .noRow>.noActs>button'+Z+'{min-width:0!important;padding-inline:16px!important;margin-block:0!important}'+P+'#noList .noRow>.noActs>button:last-child'+Z+'{min-width:112px!important}'
  /* R240 item 10: the R239 visual reorder of Add was removed — Add now follows the LAST field (DOM = visual = tab order) */
  +'}'
  /* 10 danger pairs: the safe action is the solid primary, the risky one is a quiet outline, 24px+ away */
  +'html body #novaPageView #noList .noActs>.noBtn-e'+Z+'{background:#157a3d!important;color:#fff!important;border:1px solid #157a3d!important;font-weight:700!important;margin-inline-end:16px!important}'
  +'html body #novaPageView #noList .noActs>.noBtn-d'+Z+'{background:transparent!important;color:#9b1c1c!important;border:1px solid #d9a5a5!important;font-weight:500!important;box-shadow:none!important}'
  +'html body #novaPageView #noList .noActs>.btn-danger'+Z+'{background:transparent!important;color:#9b1c1c!important;border:1px solid #d9a5a5!important;font-weight:500!important;box-shadow:none!important}'
  +'html body #novaPageView #noList .noActs>button:last-child:not(.btn-danger)'+Z+'{background:transparent!important;color:#2b3844!important;border:1px solid #9fb0bf!important;font-weight:600!important}'
  +'html body #novaFullBackupCard .nfb-card-actions'+Z+'{display:flex!important;flex-wrap:nowrap!important;gap:48px!important;align-items:center}'
  +'html body #novaPageView #novaFullBackupCard .nfb-card-actions>.btn:first-child'+Z+':not(#b#b#b){flex:1 1 0!important;min-height:48px!important;background:#157a3d!important;border:1px solid #157a3d!important;color:#fff!important;font-weight:800!important;font-size:16px!important}'
  +'html body #novaPageView #novaFullBackupCard .nfb-card-actions>.btn:last-child'+Z+':not(#b#b#b){flex:0 0 200px!important;min-height:48px!important;background:transparent!important;border:1px solid #d9a5a5!important;color:#9b1c1c!important;font-weight:500!important;font-size:13.5px!important}'
  +'@media(max-width:800px){html body #novaFullBackupCard .nfb-card-actions'+Z+'{gap:28px!important}html body #novaFullBackupCard .nfb-card-actions>.btn:last-child'+Z+'{flex:0 0 120px!important}}'
  /* 7 the auto-save note is quiet small text beside the field, never a coloured bar */
  +'html body .nx-autosave'+Z+','+P+'.nx-autosave'+Z+'{display:inline!important;flex:0 1 auto!important;min-height:0!important;padding:0!important;border:0!important;background:transparent!important;color:#4a5663!important;font-size:13px!important;font-weight:500!important;border-radius:0!important;width:auto!important}'
  /* 6 / 12 the save state beside Save is one honest line */
  +'.nx-form-foot .nx-foot-note.is-ok{color:#1d6b3f!important}.nx-form-foot .nx-foot-note.is-dirty{color:#7a3b00!important}'
  /* 11 readable hints and notes: 13.5px+ and a darker ink; an empty date box looks like an example, a typed one like a value */
  +P+'.nova-setting-card :is(small,.nx-src,.nsw-hint,.nx-dmy-h,.nx-lock-why,.nova-about dt)'+Z+'{font-size:13.5px!important;color:#45525f!important}'
  +P+'.nova-about dd'+Z+'{font-size:14.5px!important;color:#1f2a35!important}'
  +'html body #novaPageView .nx-dmy input:placeholder-shown,html body #novaPageView .nx-fgrid input:placeholder-shown'+Z+'{background:#f5f7f9!important}'
  +'html body #novaPageView .nx-dmy input::placeholder,html body #novaPageView .nx-fgrid input::placeholder{color:#97a2ad;font-style:italic;opacity:1}'
  +P+'.nx-foot-note'+Z+'{font-size:13.5px!important}'+P+'.nx-dv-no'+Z+'{color:#4a3b00!important}'+P+'#novaProfMsg'+Z+'{color:#1f2a35!important;opacity:1!important}'
  +P+'.nova-setting-card .btn.btn-danger,'+P+'#noList .noActs>button'+Z+'{font-size:13.5px!important}'
  /* 3 the «اعتماد» chip is a real 44px-high element (the row is 48px); about rows and device status cells are >=44 */
  +'html body #novaPageView .nova-set-nav>a[data-locked]'+Z+'{display:flex!important;align-items:center;gap:10px;min-height:48px}'
  +'html body #novaPageView .nova-set-nav>a[data-locked]'+Z+'::after{content:none!important;display:none!important}'
  +'html body #novaPageView .nova-set-nav>a .nx-lk-chip'+Z+'{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:44px;min-width:64px;padding:0 12px;margin-inline-start:auto;border:1px solid rgba(90,104,118,.45);border-radius:10px;background:rgba(127,127,127,.16);font-size:13px;font-weight:700;color:#2b3844;white-space:nowrap}'
  +P+'.nova-about>div'+Z+'{min-height:48px!important;height:auto!important;box-sizing:border-box}'+P+'.nova-about>div>dd'+Z+'{min-height:44px!important;display:flex;align-items:center}'
  +P+'#novaDevicesCard .nx-dv-ul li'+Z+'{min-height:48px}'+P+'#novaDevicesCard .nx-dv-ul li>span:last-child'+Z+'{min-height:44px!important}'
  /* 9 setup rows: one row height, the title on one line, every button the same size; the button follows its text */
  +'@media(min-width:801px){'
  +P+'.nsw-row'+Z+'{grid-template-columns:28px fit-content(440px) max-content!important;justify-content:start!important;column-gap:14px!important;align-items:center!important}'
  +P+'.nsw-row>.nsw-main>strong'+Z+'{white-space:nowrap}'
  +P+'.nsw-row>.nsw-act'+Z+'{display:flex!important;gap:8px;align-items:center;width:auto!important;min-width:0!important}'
  +P+'.nsw-row>.nsw-act .btn'+Z+'{flex:0 0 auto!important;width:172px!important;min-width:172px!important;max-width:172px!important;height:44px!important;min-height:44px!important;padding:0 10px!important;white-space:nowrap!important;justify-content:center;text-align:center}'
  +'}'
  +'@media(max-width:800px){html body .nova-set-rail .nx-set-res[style*="--nxrt"]:not(#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a){top:var(--nxrt)!important;margin-top:0!important}}'
  /* 5 a toast that replaces a deleted row takes its place, same height, in the list flow */
  +'html body #nxSetToast.nx-st-slot'+Z+'{position:static!important;transform:none!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;width:100%!important;max-width:none!important;box-sizing:border-box!important;margin:0!important;border-radius:10px!important;box-shadow:none!important}'
  /* 2 no long empty tail under the last control of a card */
  +'html body #novaAuthMsg:empty'+Z+'{display:none!important;margin:0!important;min-height:0!important}'+P+'#novaAuthForm'+Z+'{margin-top:6px!important}'
  +P+'#novaDevicesCard .nova-devices-settings>.nx-dv-s:last-child'+Z+'{padding-bottom:0!important}'+P+'#novaDevicesCard .nova-devices-settings>.nx-dv-s:last-child>:last-child'+Z+'{margin-bottom:0!important}'
  +P+'#novaDevicesCard'+Z+'{padding-bottom:12px!important}'
  +P+'.nova-setting-card:not(.nova-sec-hide)>:last-child'+Z+'{margin-bottom:0!important}'
  ;
  var st4=d.createElement('style');st4.id='nxR239css';st4.textContent=css;d.head.appendChild(st4)})();

 /* R240 (fast cashier): a stopped / expired row is ONE band like an active row (badges stacked beside the title, not a second line) */
 (function(){var Z=':not(#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a)',P='html body #novaPageView ',R=P+'#noList .noRow:has(>.noBadge)',css=''
  +'@media(min-width:801px){'
  +R+Z+'{display:grid!important;grid-template-columns:minmax(150px,max-content) max-content max-content;grid-template-rows:auto auto;justify-content:start;align-items:center;column-gap:16px!important;row-gap:2px!important;padding-block:7px!important}'
  +R+'::after'+Z+'{display:none!important;content:none!important}'
  +R+'>span'+Z+'{grid-column:1;grid-row:1/span 2;align-self:center;order:0;line-height:1.35}'
  +R+'>.noBadge'+Z+'{grid-column:2;order:0;justify-self:start;margin:0!important;padding:0 8px!important;font-size:12px!important;line-height:1.5!important;white-space:nowrap}'
  +R+'>b.noBadge:first-of-type'+Z+'{grid-row:1}'+R+'>b.noBadge:nth-of-type(2)'+Z+'{grid-row:2}'+R+'>b.noBadge:only-of-type'+Z+'{grid-row:1/span 2;align-self:center}'
  +R+'>.noActs'+Z+'{grid-column:3;grid-row:1/span 2;order:0}'
  +'}'
  +'@media(max-width:800px){'
  +R+Z+'{display:grid!important;grid-template-columns:minmax(0,1fr) max-content;grid-template-rows:auto auto auto;align-items:start;column-gap:10px!important;row-gap:2px!important}'
  +R+'::after'+Z+'{display:none!important;content:none!important}'
  +R+'>span'+Z+'{grid-column:1;grid-row:1/span 2;order:0;line-height:1.35}'
  +R+'>.noBadge'+Z+'{grid-column:2;order:0;justify-self:end;margin:0!important;padding:0 8px!important;font-size:12px!important;line-height:1.5!important;white-space:nowrap}'
  +R+'>b.noBadge:first-of-type'+Z+'{grid-row:1}'+R+'>b.noBadge:nth-of-type(2)'+Z+'{grid-row:2}'
  +R+'>.noActs'+Z+'{grid-column:1/-1;grid-row:3;order:0;margin-top:4px!important}'
  +'}'
  /* R240 item 13: the approval time is big and plain (whole minutes, turns amber in the last 2), and ONE «جدّد» press renews it in place — same 108px box, nothing else moves */
  +'html body .nx-set-ap #nxScopeChip:not(#a#a#a#a#a#a)'+'{grid-template-columns:minmax(0,1fr) auto auto!important;grid-template-areas:"n n n" "t r l"!important}'
  +'html body .nx-set-ap #nxScopeChip .nx-sc-t:not(#a#a#a#a#a#a){font-size:15px!important;font-weight:800;color:#1f2a35;min-width:0!important;white-space:nowrap}'
  +'html body .nx-set-ap #nxScopeChip .nx-sc-renew:not(#a#a#a#a#a#a){grid-area:r;min-height:44px;min-width:56px;padding:0 10px}'
  +'html body .nx-set-ap #nxScopeChip.nx-sc-low .nx-sc-t:not(#a#a#a#a#a#a){color:#8a4b00}'
  /* R240 item 8: a locked card is compact — its title and one lock line (with the approval button) — not a 300px blank */
  +'html body #novaPageView .nova-setting-card.nx-lk>:first-child'+Z+'{visibility:visible!important}'
  +'html body #novaPageView .nova-setting-card.nx-lk>*:not(.nx-lkmsg):not(:first-child)'+Z+'{display:none!important}'
  +'html body #novaPageView .nova-setting-card.nx-lk'+Z+'{min-height:0!important;height:auto!important;padding-bottom:12px!important}'
  +'html body #novaPageView .nova-setting-card.nx-lk>.nx-lkmsg'+Z+'{position:static!important;inset:auto!important;pointer-events:auto}'
  +'html body #novaPageView .nova-setting-card.nx-lk>.nx-lkmsg>div'+Z+'{position:static!important;margin:8px 0 0!important}'
  /* R240 item 6: the in-place edit form box and its hole */
  +'html body #novaOffersCard .nx-edpan'+Z+'{overflow-anchor:none;box-sizing:border-box;padding:12px!important;background:#fff;border:2px solid #157a3d;border-radius:14px;box-shadow:0 8px 28px rgba(0,0,0,.22)}'
  +'html body #novaOffersCard .nx-edhole'+Z+'{box-sizing:border-box;display:flex;align-items:center;justify-content:center;border:1px dashed #9fb0bf;border-radius:12px;color:#4a5663;font-size:13.5px;text-align:center;padding:8px}'
  +'@media(max-width:800px){html body #novaOffersCard .nx-edpan'+Z+'{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px 10px!important}html body #novaOffersCard .nx-edpan>*'+Z+'{grid-column:span 1!important}html body #novaOffersCard .nx-edpan>:is(.nx-facts,.nx-fslot,.nx-w2,:has(.nx-dmy))'+Z+'{grid-column:1/-1!important}html body #novaOffersCard .nx-edpan>.nx-fslot'+Z+'{min-height:0}}'
  /* R240 item 9: a setup row is «dot · title · its button» on one line and the explanation under the title — the button sits beside its title, no long void */
  +'@media(min-width:801px){'
  +P+'.nsw-row'+Z+'{grid-template-columns:28px max-content max-content minmax(0,1fr)!important;column-gap:14px!important;row-gap:0!important;align-items:center!important}'
  +P+'.nsw-row>.nsw-main,'+P+'.nsw-row>.nsw-main>.nsw-body'+Z+'{display:contents!important}'
  +P+'.nsw-row>.nsw-dot'+Z+'{grid-column:1;grid-row:1/span 2;align-self:start;margin-top:8px}'
  +P+'.nsw-row>.nsw-main>strong'+Z+'{grid-column:2;grid-row:1}'
  +P+'.nsw-row>.nsw-act'+Z+'{grid-column:3;grid-row:1}'
  +P+'.nsw-row .nsw-body>*'+Z+'{grid-column:2/-1;grid-row:2;margin:2px 0 0!important}'
  +'}'
  /* R240 item 4: WhatsApp pair — «تفعيل» is the one filled primary, «إشعار تجريبي» a quiet outline, 32px+ apart */
  +'html body #novaPushCard .nova-lang-switch'+Z+'{display:flex!important;flex-wrap:wrap;gap:16px 40px!important;align-items:center}'
  +'html body #novaPushCard .nova-lang-btn[data-nova-push=renew]'+Z+'{flex:0 0 auto;min-height:48px;background:#157a3d!important;border:1px solid #157a3d!important;color:#fff!important;font-weight:800!important}'
  +'html body #novaPushCard .nova-lang-btn[data-nova-push=test]'+Z+'{flex:0 0 auto;min-height:48px;background:transparent!important;border:1px solid #c5ced6!important;color:#3b4a57!important;font-weight:500!important;box-shadow:none!important}'
  +'html body #nxSetToast.nx-st-slot'+Z+'{position:relative!important}'
  /* R240: the example / error line under a date box is IN the flow (it used to hang into the row gap), so the row's bottom is its real bottom: Add sits on it and the toast slot starts right under both */
  +P+'#novaOffersCard .nx-fgrid .nx-dmy-h'+Z+'{position:static!important;margin:4px 0 0!important}'
  +P+'#noOfferGrid,'+P+'#noCouponGrid'+Z+'{row-gap:14px!important}'
  /* R240 items 3/5/11: reserved toast slots (offers / coupons grids, form save-note lines) */
  +P+'#noOfferGrid>.nx-fslot,'+P+'#noCouponGrid>.nx-fslot'+Z+'{grid-column:1/-1!important;display:flex;align-items:center;min-height:56px;margin:6px 0 0!important;padding:0}'
  +'@media(min-width:801px){'+P+'#noOfferGrid>.nx-fslot,'+P+'#noCouponGrid>.nx-fslot'+Z+'{margin-top:-6px!important;min-height:44px!important;align-items:flex-start!important}'+P+'#noOfferGrid>.nx-fslot>.nx-slot-note,'+P+'#noCouponGrid>.nx-fslot>.nx-slot-note'+Z+'{padding-top:6px}html body .nx-fslot>#nxSetToast.nx-st-f'+Z+'{height:44px!important;min-height:44px!important;max-height:44px!important;padding-block:0!important}}@media(max-width:800px){'+P+'#noOfferGrid>.nx-fslot,'+P+'#noCouponGrid>.nx-fslot'+Z+'{margin-top:-4px!important}}'
  +P+'#noOfferGrid,'+P+'#noCouponGrid'+Z+'{margin-bottom:0!important}'
  +'html body #nxSetToast.nx-st-f'+Z+'{position:static!important;transform:none!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;width:100%!important;max-width:none!important;box-sizing:border-box!important;margin:0!important;min-height:44px;max-height:56px;border-radius:10px!important;box-shadow:none!important}'
  +'@media(max-width:800px){.nx-form-foot:not(.nx-facts)>.nx-foot-note'+Z+'{flex:1 1 100%!important;min-height:56px;display:flex;align-items:center}}@media(min-width:801px){html body .nx-form-foot:not(.nx-facts)>#nxSetToast.nx-st-f'+Z+'{position:absolute!important;top:calc(100% + 2px)!important;inset-inline:0!important;width:auto!important;height:44px!important;min-height:0!important;max-height:44px!important;padding-block:0!important;z-index:3}}.nx-note-off'+Z+'{display:none!important}.nx-slot-note{font-size:13.5px;color:#4a5663}@media(min-width:801px){html body .nx-form-foot:not(.nx-facts){position:relative!important}html body .nx-form-foot:not(.nx-facts)>.nx-foot-note.nx-note-off'+Z+'{display:block!important;visibility:hidden!important}}'
  ;
  var st5=d.createElement('style');st5.id='nxR240css';st5.textContent=css;d.head.appendChild(st5)})();
 /* ================= R241 (Nova verdict on R240: 8.8 → target 9) ================= */
 (function(){var Z=':not(#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a)',P='html body #novaPageView ',css=''
  /* 7: a 1020px column on desktop (was 780) */
  +'@media(min-width:801px){html body #novaPageView.nx-settings .nova-settings-grid'+Z+'{max-width:1020px!important}}'
  /* 3: the edit form sits in the flow under its row */
  +'html body #novaOffersCard #noList>.nx-edin'+Z+'{box-sizing:border-box;margin:8px 0 10px!important;padding:12px!important;background:#fff;border:2px solid #157a3d;border-radius:14px;width:100%;position:static!important}'
  +'html body #novaOffersCard .nx-edhole'+Z+'{box-sizing:border-box;display:flex;align-items:flex-start;justify-content:flex-start;border:0;border-inline-start:3px solid #b8c4cf;background:#f6f8fa;border-radius:8px;color:#4a5663;font-size:13.5px;padding:8px 12px}'
  +'html body #novaOffersCard #noList .noRow.noEditing'+Z+'{outline:2px solid #157a3d;outline-offset:-2px}'
  /* 4: the status line and the message each have their own reserved place inside the form's slot */
  +P+'#noOfferGrid>.nx-fslot,'+P+'#noCouponGrid>.nx-fslot'+Z+'{flex-direction:column!important;align-items:stretch!important;justify-content:flex-start;gap:6px;min-height:88px!important}'
  +P+'#noOfferGrid>.nx-fslot>.nx-slot-note,'+P+'#noCouponGrid>.nx-fslot>.nx-slot-note'+Z+'{display:block!important;flex:0 0 auto;min-height:24px;padding-top:0!important}'
  +'html body .nx-fslot>#nxSetToast.nx-st-f'+Z+'{flex:0 0 44px;margin-top:0!important}'
  /* 1: the quiet place a dismissed undo bar leaves behind (same height — nothing moves) */
  +'html body .nx-ghost'+Z+'{display:block;box-sizing:border-box;width:100%;background:transparent;border:0;margin:0;padding:0;pointer-events:none}'
  /* 8: the approvers message place is reserved (one message, one place) */
  +P+'#novaApproversCard .nx-apv-msg'+Z+'{min-height:44px;display:flex;align-items:center;margin-top:6px}'
  +P+'#novaApproversCard .nx-apv-msg>#nxSetToast'+Z+'{width:100%!important}'
  /* 5: no clipped text in a button; every target ≥44px; list bullets keep clear of the card edge */
  +P+'button.nova-lang-btn:not([data-lang])'+Z+'{width:auto!important;min-width:120px!important;flex:0 0 auto!important;padding-inline:18px!important;white-space:nowrap!important;box-sizing:border-box}'
  +P+'.nova-setting-card ul:not(.nx-dv-ul):not(.nsw-list)'+Z+'{padding-inline-start:30px!important;margin-inline-start:0!important}'
  +'html body #nxSetToast .nx-st-u'+Z+'{min-height:44px;min-width:64px;padding:0 14px;box-sizing:border-box}'
  +P+'.nova-set-nav>a .nx-lk-chip'+Z+'{flex-direction:column;gap:0;line-height:1.15;min-width:72px;padding:2px 8px}'
  +P+'.nova-set-nav>a .nx-lk-chip>b'+Z+'{font-size:13px}'
  +P+'.nova-set-nav>a .nx-lk-chip>small'+Z+'{font-size:12px;font-weight:600;color:#45525f}'
  /* 6: a stopped / expired row is ONE band like an active row: the badges share one line, the title stays readable (14px, dark, struck through) */
  +'@media(min-width:801px){'
  +P+'#noList .noRow:has(>.noBadge)'+Z+'{grid-template-columns:minmax(150px,max-content) max-content max-content max-content!important;grid-template-rows:auto!important;row-gap:0!important;padding-block:8px!important}'
  +P+'#noList .noRow:has(>.noBadge)>.noBadge'+Z+'{grid-row:1!important;align-self:center!important;justify-self:start!important;font-size:13px!important}'
  +P+'#noList .noRow:has(>.noBadge)>b.noBadge:first-of-type'+Z+'{grid-column:2!important}'
  +P+'#noList .noRow:has(>.noBadge)>b.noBadge:nth-of-type(2)'+Z+'{grid-column:3!important}'
  +P+'#noList .noRow:has(>.noBadge)>.noActs'+Z+'{grid-column:4!important;grid-row:1!important}'
  +P+'#noList .noRow:has(>.noBadge)>span'+Z+'{grid-row:1!important}'
  +P+'#noList .noRow:has(>.noBadge)>b.noBadge:only-of-type'+Z+'{grid-column:2!important}'
  +P+'#noList .noRow:has(>b.noBadge:only-of-type)>.noActs'+Z+'{grid-column:3!important}'
  +'}'
  +'@media(max-width:800px){'
  +P+'#noList .noRow:has(>.noBadge)'+Z+'{grid-template-columns:max-content max-content minmax(0,1fr)!important}'
  +P+'#noList .noRow:has(>.noBadge)>span'+Z+'{grid-column:1/-1!important;grid-row:1!important}'
  +P+'#noList .noRow:has(>.noBadge)>.noBadge'+Z+'{grid-row:2!important;justify-self:start!important;font-size:13px!important}'
  +P+'#noList .noRow:has(>.noBadge)>b.noBadge:first-of-type'+Z+'{grid-column:1!important}'
  +P+'#noList .noRow:has(>.noBadge)>b.noBadge:nth-of-type(2)'+Z+'{grid-column:2!important}'
  +P+'#noList .noRow:has(>.noBadge)>.noActs'+Z+'{grid-column:1/-1!important;grid-row:3!important}'
  +'}'
  +P+'#noList .noRow.noStopped>span'+Z+'{color:#33404c!important;font-size:14px!important;text-decoration-line:none}'
  /* 7: setup rows two to a line (no 600px void), device pills at their content width, approver «مسح» right beside its name */
  +'@media(min-width:801px){'
  +P+'#novaSetupCard .nsw-list'+Z+'{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px}'
  +P+'#novaSetupCard .nsw-list>[data-nsw-slot]:empty'+Z+'{display:none}'
  +P+'#novaSetupCard .nsw-list>*'+Z+'{min-width:0}'
  +P+'#novaDevicesCard .nx-dv-ul li>span:first-child'+Z+'{flex:0 1 auto!important;min-width:0}'
  +P+'#novaDevicesCard .nx-dv-ul li>span:last-child'+Z+'{flex:0 0 auto!important;min-width:110px;justify-content:center}'
  +'}'
  +P+'.nx-apv-row'+Z+'{display:flex!important;justify-content:flex-start!important;align-items:center;gap:14px!important}'
  +P+'.nx-apv-row>span'+Z+'{flex:0 1 auto;min-width:150px;max-width:50%;overflow-wrap:anywhere}'
  +P+'.nx-apv-row>button'+Z+'{flex:0 0 auto;min-height:44px;min-width:64px}'
  /* 7 (phone): a setup row = dot · title · its button on ONE line, the explanation under the title */
  +'@media(max-width:800px){'
  +P+'#novaSetupCard .nsw-row'+Z+'{display:grid!important;grid-template-columns:28px minmax(0,1fr) max-content!important;column-gap:10px!important;row-gap:0!important;align-items:center!important}'
  +P+'#novaSetupCard .nsw-row>.nsw-main,'+P+'#novaSetupCard .nsw-row>.nsw-main>.nsw-body'+Z+'{display:contents!important}'
  +P+'#novaSetupCard .nsw-row>.nsw-dot'+Z+'{grid-column:1!important;grid-row:1/span 2!important;align-self:start;margin-top:8px}'
  +P+'#novaSetupCard .nsw-row>.nsw-main>strong'+Z+'{grid-column:2!important;grid-row:1!important;white-space:normal!important}'
  +P+'#novaSetupCard .nsw-row>.nsw-act'+Z+'{grid-column:3!important;grid-row:1!important;width:auto!important;min-width:0!important}'
  +P+'#novaSetupCard .nsw-row>.nsw-act .btn'+Z+'{width:auto!important;min-width:84px!important;max-width:none!important;padding:0 10px!important;white-space:nowrap!important}'
  +P+'#novaSetupCard .nsw-row .nsw-body>*'+Z+'{grid-column:2/-1!important;grid-row:2!important;margin:2px 0 0!important}'
  +'}'
  /* 7 (phone): the approval box is ONE 64px line that stays at the top of the page while working in any section (name · time left · renew · lock) */
  +'@media(max-width:800px){'
  +'html body #novaPageView .nova-set-rail'+Z+'{display:contents!important}'
  +'html body #novaPageView #nxSetAp:has(#nxScopeChip)'+Z+'{position:sticky!important;top:-12px!important;z-index:25;height:64px!important;min-height:64px!important;max-height:64px!important;box-sizing:border-box;margin-bottom:44px!important;padding:4px 6px!important;overflow:hidden;background:#fff}'
  +'html body #novaPageView #nxSetAp:not(:has(#nxScopeChip))'+Z+'{position:static!important;height:auto!important;max-height:none!important;overflow:visible!important}'
  +'html body .nx-set-ap #nxScopeChip'+Z+'{display:grid!important;grid-template-columns:minmax(0,1fr) auto auto auto!important;grid-template-areas:"n t r l"!important;grid-template-rows:56px!important;align-items:center;column-gap:4px;height:56px!important;min-height:56px!important;max-height:56px!important;padding:0!important}'
  +'html body .nx-set-ap #nxScopeChip>span:first-child'+Z+'{grid-area:n;min-width:0;height:56px;max-height:56px;overflow:hidden;text-overflow:clip;white-space:normal;overflow-wrap:anywhere;line-height:1.15;font-size:12.5px;display:flex;align-items:center;padding:0 4px;align-self:stretch}'
  +'html body .nx-set-ap #nxScopeChip>span:first-child b'+Z+'{font-size:12.5px!important;line-height:1.15!important;display:block;overflow-wrap:anywhere}'
  +'html body .nx-set-ap #nxScopeChip .nx-sc-t'+Z+'{grid-area:t;font-size:14px!important}'
  +'html body .nx-set-ap #nxScopeChip>button:not(.nx-sc-renew)'+Z+'{grid-area:l;min-height:44px;min-width:46px;padding:0 6px}'
  +'html body .nx-set-ap #nxScopeChip .nx-sc-renew'+Z+'{min-width:46px;padding:0 6px}'
  +'}'
  /* 5 (phone): Save is full width and never clipped; the quiet link sits under it; long button words wrap instead of being cut */
  +'@media(max-width:800px){'
  +'html body #novaPharmacyProfileCard .nova-prof-acts'+Z+'{flex-wrap:wrap!important;row-gap:6px!important}'
  +'html body #novaPharmacyProfileCard #novaProfSave'+Z+'{flex:1 1 100%!important;min-width:max-content;padding-inline:16px!important;white-space:nowrap}'
  +'html body #novaPharmacyProfileCard #novaProfReset'+Z+'{flex:1 1 100%!important;justify-content:center;min-height:44px}'
  +'html body #novaPageView #nfbCreateBtn'+Z+'{white-space:normal!important;height:auto!important;min-height:44px;line-height:1.3;padding:8px 14px!important}'
  +'}'
  /* 2 (phone): the «nothing to save» message has its own 44px place under the Save row — it appears and goes away with 0px movement (like desktop) */
  +'@media(max-width:800px){'
  +'html body .nx-form-foot:not(.nx-facts)'+Z+'{position:relative!important;padding-bottom:50px!important}'
  +'html body .nx-form-foot:not(.nx-facts)>#nxSetToast.nx-st-f'+Z+'{position:absolute!important;top:auto!important;bottom:0!important;inset-inline:0!important;width:auto!important;height:44px!important;min-height:0!important;max-height:44px!important;margin:0!important;padding-block:0!important;z-index:3}'
  +'}'
  /* R241 phone: (a) rows scrolled into view stop BELOW the sticky approval box; (b) pharmacy card foot = Save · status line · message place · quiet link, so the message is right under Save; (c) counter text 15px */
  +'@media(max-width:800px){'
  +'html body #novaPageView.nx-settings'+Z+'{scroll-padding-top:76px}'
  +'html body .nx-set-ap #nxScopeChip .nx-sc-t'+Z+'{font-size:15px!important}'
  +'html body #novaPharmacyProfileCard .nova-prof-acts.nx-form-foot'+Z+'{padding-bottom:0!important}'
  +'html body #novaPharmacyProfileCard .nova-prof-acts.nx-form-foot'+Z+'::after{content:"";order:3;flex:1 1 100%;height:44px}'
  +'html body #novaPharmacyProfileCard #novaProfSave'+Z+'{order:1}'
  +'html body #novaPharmacyProfileCard .nova-prof-acts>.nx-foot-note'+Z+'{order:2;min-height:24px!important}'
  +'html body #novaPharmacyProfileCard #novaProfReset'+Z+'{order:4}'
  +'html body #novaPharmacyProfileCard .nova-prof-acts.nx-form-foot>#nxSetToast.nx-st-f'+Z+'{bottom:50px!important}'
  +'html body #novaSaleSettingsCard .nx-form-foot>.nx-foot-note'+Z+'{min-height:24px!important}'
  +'}'
  /* 9: the pharmacy card's «restore defaults» is a quiet text-link, not a twin of the green Save */
  +P+'#novaPharmacyProfileCard #novaProfReset'+Z+'{flex:0 0 auto!important;border:0!important;background:transparent!important;color:#8a3b12!important;text-decoration:underline;text-underline-offset:3px;font-size:13.5px!important;padding:0 10px!important}'
  /* 10: a locked card = its title and ONE lock line (≤96px) */
  +'html body #novaPageView .nova-setting-card.nx-lk'+Z+'{display:flex!important;flex-direction:row!important;flex-wrap:wrap;align-items:center;column-gap:16px!important;row-gap:6px!important;padding:10px 16px!important}'
  +'html body #novaPageView .nova-setting-card.nx-lk>:first-child'+Z+'{flex:0 1 auto;margin:0!important}'
  +'html body #novaPageView .nova-setting-card.nx-lk>.nx-lkmsg'+Z+'{flex:1 1 320px;min-width:0}'
  +'html body #novaPageView .nova-setting-card.nx-lk>.nx-lkmsg>div'+Z+'{margin:0!important;padding:4px 8px!important;min-height:52px;box-sizing:border-box;display:flex;align-items:center;gap:10px;flex-wrap:wrap}'
  +'@media(max-width:800px){html body #novaPageView .nova-setting-card.nx-lk'+Z+'{padding:8px 12px!important;row-gap:0!important}html body #novaPageView .nova-setting-card.nx-lk>:first-child'+Z+'{flex:1 1 100%;line-height:1.3;font-size:16px}html body #novaPageView .nova-setting-card.nx-lk>.nx-lkmsg'+Z+'{flex:1 1 100%;margin:0!important;padding:0!important}html body #novaPageView .nova-setting-card.nx-lk>.nx-lkmsg>div'+Z+'{flex-wrap:nowrap;justify-content:space-between;min-height:44px;padding:0!important}html body #novaPageView .nova-setting-card.nx-lk>.nx-lkmsg>div>b'+Z+'{display:none}html body #novaPageView .nova-setting-card.nx-lk>.nx-lkmsg>div>span'+Z+'{flex:1 1 auto;min-width:0}}'
  +'html body #novaPageView #nxSetLock'+Z+'{display:flex!important;flex-direction:row!important;flex-wrap:wrap;align-items:center;column-gap:14px;row-gap:4px;padding:10px 14px!important}'
  +'html body #novaPageView #nxSetLock>span'+Z+'{flex:1 1 280px;min-width:0;margin:0!important}'
  +'html body #novaPageView #nxSetLock>.nx-lk-names'+Z+'{flex:1 1 100%;font-size:13.5px;color:#45525f}'
  ;
  var st6=d.createElement('style');st6.id='nxR241css';st6.textContent=css;d.head.appendChild(st6)})();

/* R242 (Settings, fourteenth round, «الكاشير المستعجل»): CSS of this round — locked setup card, row names, row buttons beside the name, edit form without hole, intentional ghost place, item 7 details */
(function(){var d=document;if(d.getElementById('nxR242css'))return;var Z=':not('+new Array(19).join('#a')+')',P='html body #novaPageView ',R=P+'#noList .noRow:has(>.noBadge)',css=''
  /* 1: EVERY locked card is the same compact row — the setup card's list (display:grid!important) no longer survives the lock */
  +P+'.nova-setting-card.nx-lk>:not(:first-child):not(.nx-lkmsg)'+Z+'{display:none!important}'
  +P+'#novaSetupCard.nx-lk .nsw-list'+Z+'{display:none!important}'
  +P+'#novaSetupCard.nx-lk'+Z+'{min-height:0!important;height:auto!important}'
  /* 3: row names — inner padding on both sides, the name wraps or is cut with clean dots (full name in the tooltip), no letter is ever clipped */
  +P+'#noList .noRow'+Z+'{padding-inline:14px!important}'
  +'@media(min-width:801px){'
  +P+'#noList .noRow>span:first-child'+Z+'{min-width:0!important;max-width:100%!important;overflow:hidden;text-overflow:ellipsis;white-space:nowrap!important;overflow-wrap:normal!important;padding-block:2px}'
  /* 5: the buttons sit right after the name in EVERY row (active, stopped, expired); the state badges follow the buttons */
  +R+Z+'{grid-template-columns:minmax(0,max-content) max-content max-content max-content!important;column-gap:16px!important}'
  +R+'>.noActs'+Z+'{grid-column:2!important;grid-row:1!important}'
  +R+'>b.noBadge:first-of-type'+Z+'{grid-column:3!important;grid-row:1!important}'
  +R+'>b.noBadge:nth-of-type(2)'+Z+'{grid-column:4!important;grid-row:1!important}'
  +R+'>b.noBadge:only-of-type'+Z+'{grid-column:3!important;grid-row:1!important}'
  +R+'>span'+Z+'{grid-column:1!important;grid-row:1!important}'
  +'}'
  +'@media(max-width:800px){'+P+'#noList .noRow'+Z+'{padding-inline:10px!important}}'
  /* 2: the place of a deleted row is an intentional quiet frame, not a broken hole */
  +'html body .nx-ghost'+Z+'{display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:100%;background:#f7f9fb;border:1px dashed #c5d0da;border-radius:10px;margin:0;padding:0 12px;pointer-events:none;color:#5b6773;font-size:13px;text-align:center;line-height:1.4}'
  +'html body .nx-ghost::before'+Z+'{content:attr(data-txt)}'
  /* 7: Save keeps a normal button width; the date boxes fill their column so «Add» sits right beside the last date field; device pills hug the name on the phone; rows scrolled to never stop under the phone's sticky approval line */
  +'@media(min-width:801px){'
  +P+'#novaPharmacyProfileCard #novaProfSave'+Z+'{flex:0 0 auto!important;width:auto!important;min-width:440px;padding-inline:32px!important}'
  +P+'#novaOffersCard .nx-fld>.nx-dmy'+Z+'{width:100%}'
  +P+'#novaOffersCard .nx-fld>.nx-dmy>.nx-dmy-p'+Z+'{flex:1 1 0;min-width:0}'
  +P+'#novaOffersCard .nx-fld>.nx-dmy>.nx-dmy-p:last-child'+Z+'{flex:1.3 1 0}'
  +P+'#novaOffersCard .nx-fld>.nx-dmy input.nx-dmy-i'+Z+'{width:100%!important;max-width:none!important;min-width:0!important}'
  +'}'
  +'@media(max-width:800px){'
  +P+'#novaDevicesCard .nx-dv-ul li'+Z+'{justify-content:flex-start!important;gap:4px 12px!important;flex-wrap:wrap!important}'
  +P+'#novaDevicesCard .nx-dv-ul li>span:last-child'+Z+'{flex:0 1 auto!important;margin-inline:0!important;min-width:0}'
  +P+'#noList .noRow'+Z+'{scroll-margin-top:84px;scroll-margin-bottom:84px}'
  +'}'
  /* 4: an edit that stays in the form's own place is only ringed (no size change) */
  +'html body #novaOffersCard .nx-edstay'+Z+'{box-shadow:0 0 0 3px #157a3d;border-radius:14px}'
  ;
  var st7=d.createElement('style');st7.id='nxR242css';st7.textContent=css;d.head.appendChild(st7)})();
/* R243 — toasts never move anything, compact gaps, foldable sections, ≥44px targets, Save / Cancel right under the edited row */
(function(){var d=document;if(d.getElementById('nxR243css'))return;var Z=':not('+new Array(21).join('#a')+')',P='html body #novaPageView ',css=''
   /* 1: an empty list keeps one row's height, so the first add / the last delete moves nothing; the struck-through name of a stopped row is plain text (its badge says «موقوفة»/«منتهية») */
   +'@media(min-width:801px){'+P+'#noList'+Z+'{min-height:61px}'+P+'#noList>p:only-child'+Z+'{min-height:61px;display:flex;align-items:center;margin:0}}'
   +'@media(max-width:800px){'+P+'#noList'+Z+'{min-height:100px}'+P+'#noList>p:only-child'+Z+'{min-height:100px;display:flex;align-items:center;margin:0}}'
   +P+'#noList .noRow>span:first-child'+Z+',html body #novaPageView #noList .noRow.noStopped>span:first-child *'+Z+'{text-decoration:none!important}'
   +P+'#noList:has(>.nx-ghost)>p:not(.noStopHd)'+Z+'{display:none!important}'
   /* 2: the toast × and the Undo pill are real targets */
   +'html body #nxSetToast .nx-st-x'+Z+'{width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important}'
   +'html body #nxSetToast .nx-st-u'+Z+'{min-width:96px!important;min-height:44px!important;font-size:15px!important;white-space:nowrap!important;padding-inline:14px!important}'
   /* 3: ONE reserved line under the Add row: the idle note and the toast share it (the toast covers the note while it lives) — no second reserved band */
   +P+'#noOfferGrid>.nx-fslot,'+P+'#noCouponGrid>.nx-fslot'+Z+'{position:relative;display:block!important;min-height:44px!important;height:44px;margin-top:0!important;padding:0}'
   +P+'#noOfferGrid>.nx-fslot>.nx-slot-note,'+P+'#noCouponGrid>.nx-fslot>.nx-slot-note'+Z+'{display:block!important;min-height:0;padding-top:10px!important;line-height:24px}'
   +'html body .nx-fslot>#nxSetToast.nx-st-f'+Z+'{position:absolute!important;inset:0 0 auto 0!important;width:auto!important;margin:0!important;height:44px!important;min-height:44px!important;max-height:44px!important;z-index:2}'
   +'@media(min-width:801px){html body .nx-fslot>#nxSetToast.nx-st-f'+Z+'{inset-inline:auto 0!important;inset-block:0 auto!important;width:calc(100% - 300px)!important}'+P+'#noOfferGrid>.nx-fslot>.nx-slot-note,'+P+'#noCouponGrid>.nx-fslot>.nx-slot-note'+Z+'{width:fit-content!important;max-width:290px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}'/* R243: desktop — the status note keeps its start of the line, the toast takes the rest of the SAME 44px line (never over the note) */
   +'@media(max-width:800px){'+P+'#noOfferGrid>.nx-fslot,'+P+'#noCouponGrid>.nx-fslot'+Z+'{min-height:72px!important;height:72px}'+P+'#noOfferGrid>.nx-fslot>.nx-slot-note,'+P+'#noCouponGrid>.nx-fslot>.nx-slot-note'+Z+'{padding-top:0!important}html body .nx-fslot>#nxSetToast.nx-st-f'+Z+'{inset:28px 0 auto 0!important}}'
   +'html body #novaPageView .nx-st-slot#nxSetToast'+Z+'{z-index:1!important}'/* R243: an in-list toast sits UNDER the sticky chip rail (z 2) — scrolled content never paints over the rail's buttons */
   +P+'#novaApproversCard.nx-lk .nx-apv-msg'+Z+',\n'+P+'#nxSupport.nx-lk .nx-supp-s'+Z+'{display:none!important}'
   +P+'#noOfferGrid,'+P+'#noCouponGrid'+Z+'{row-gap:10px!important}'
   /* 3b: compact vertical rhythm in every card (no empty strip above 24px) */
   +P+'.nova-setting-card .nx-src'+Z+'{margin-bottom:4px!important}'
   +P+'.nova-setting-card .nova-vat-row'+Z+'{margin-top:4px!important}'
   +P+'#novaSaleSettingsCard #nssNote'+Z+'{margin-top:8px!important}'
   +P+'#novaDevicesCard .nx-dv-n'+Z+'{margin-bottom:4px!important}'
   +P+'#novaDevicesCard .nx-fs-row'+Z+'{margin-block:0!important;padding-block:8px!important}'
   +P+'#novaFullBackupCard .nfb-card-meta'+Z+'{margin-block:2px 4px!important}'
   +P+'#novaFullBackupCard .nfb-card-actions'+Z+'{margin-top:4px!important}'
   +P+'#novaAuthCard .nx-src,'+P+'#novaAuthCard #nxFirstLock'+Z+'{margin-block:4px!important;padding-top:4px!important}'
   +P+'#novaAboutCard>*'+Z+'{margin-block:0!important}'
   /* 3c: «show all sections» — each section title folds / unfolds its cards (≥44px target, state kept for the session) */
   +P+'.nova-set-sec.nx-fold-h'+Z+'{display:flex!important;align-items:center;gap:10px;min-height:44px;cursor:pointer;user-select:none}'
   +P+'.nova-set-sec.nx-fold-h::before'+Z+'{content:"▾";font-size:16px;color:#4a5663;flex:none;width:20px;text-align:center}'
   +P+'.nova-set-sec.nx-fold-h[aria-expanded=false]::before'+Z+'{content:"◂"}'
   +P+'.nova-set-sec.nx-fold-h:focus-visible'+Z+'{outline:3px solid #157a3d;outline-offset:2px}'
   +P+'.nova-setting-card.nx-fold'+Z+'{display:none!important}'
   /* 4: targets ≥44px; «Clear data» is a real button far from Save */
   +'html body #novaPageView .nova-set-nav>a'+Z+'{min-height:44px!important}'
   +P+'#novaDevicesCard .nx-dv-ul li>span:last-child'+Z+'{min-height:44px!important}'
   +'@media(min-width:801px){'+P+'#novaPharmacyProfileCard #novaProfReset'+Z+'{min-height:44px!important;min-width:44px;margin-inline-start:72px!important;padding-inline:16px!important}}'
   /* 5: in the edit panel Save / Cancel come first, right under the edited row on the name's side; the note-and-message line follows them */
   +P+'#novaOffersCard .nx-fgrid:is(.nx-edin,.nx-edstay)>.nova-prof-acts'+Z+'{order:-2!important;grid-column:span 4!important;grid-row:auto!important;justify-content:flex-start!important;margin:0!important;align-self:start}'
   +P+'#novaOffersCard .nx-fgrid:is(.nx-edin,.nx-edstay)>.nx-fslot'+Z+'{order:-1!important;grid-column:span 8!important;grid-row:auto!important}'
   +P+'#novaOffersCard .nx-fgrid:is(.nx-edin,.nx-edstay)'+Z+'{padding:10px 12px!important;row-gap:8px!important}'
   /* 6: the Add button sits in the SAME line as the fields (level with the last date boxes), not under the message */
   +'@media(min-width:801px){html body #novaPageView#novaPageView#novaPageView #noOfferGrid:not(.nx-edin):not(.nx-edstay)>.nova-prof-acts,html body #novaPageView#novaPageView#novaPageView #noCouponGrid:not(.nx-edin):not(.nx-edstay)>.nova-prof-acts'+Z+'{align-self:end!important;transform:translateY(-28px)}}'
   /* 3d: the reserved message line of the approvers / support cards carries an idle sentence (no empty strip); a toast covers it and may overlap the card's own bottom padding */
   +P+'#novaApproversCard .nx-apv-msg'+Z+'{position:relative;min-height:32px!important;height:32px;margin-top:4px!important;display:block!important}'
   +P+'#novaApproversCard .nx-apv-msg>#nxSetToast'+Z+'{position:absolute!important;inset:0 0 auto 0!important;height:44px!important;min-height:44px!important;z-index:3;margin:0!important}'
   +P+'.nx-idle'+Z+'{display:block;line-height:24px;padding-top:4px;font-size:14px;color:#45525f}'
   +P+'#nxSupport .nx-supp-s'+Z+'{min-height:0!important;margin-top:4px!important}'
   /* 3e: spacing around the offers / coupons divider, setup list, about rows, devices rows */
   +P+'#noOfferGrid'+Z+'{margin-bottom:0!important}'
   +P+'#novaOffersCard>h3:nth-of-type(2)'+Z+'{padding-top:6px!important}'+P+'#novaDevicesCard .nx-dv-out'+Z+'{margin-top:0!important}'+P+'#novaAuthCard #nxFirstLock'+Z+'{padding-block:0!important;margin-block:2px!important}'
   +P+'#novaSetupCard .nsw-list'+Z+'{row-gap:0!important;margin-top:0!important}'
   +P+'#novaSetupCard .nx-src'+Z+'{margin-bottom:0!important}'
   +P+'#novaAboutCard .nova-about>div'+Z+'{min-height:40px!important}'
   +P+'#novaAboutCard .nova-about>div>dd'+Z+'{min-height:36px!important}'
   ;
   var st8=d.createElement('style');st8.id='nxR243css';st8.textContent=css;d.head.appendChild(st8)})();
/* R244 — nothing in a list row is struck through, «Clear data» is a visible 44px button, the restored-row flash, the unsaved mark on the nav link, and the last tight gaps */
(function(){var d=document;if(d.getElementById('nxR244css'))return;var Z=':not('+new Array(22).join('#a')+')',P='html body #novaPageView ',css=''
   +P+'#noList .noRow'+Z+','+P+'#noList .noRow *'+Z+'{text-decoration:none!important;text-decoration-line:none!important}'
   +P+'#novaPharmacyProfileCard #novaProfReset'+Z+'{border:1px solid #c7a98f!important;background:transparent!important;color:#8a3b12!important;text-decoration:none!important;border-radius:10px!important;min-height:44px!important;font-weight:700!important;padding-inline:18px!important}'
   +P+'#noList .noRow.nx-flash'+Z+'{background:#e8f6ec!important;box-shadow:inset 0 0 0 2px #157a3d;border-radius:8px;transition:none}'
   +'html body .nova-set-nav a.nx-nav-dirty'+Z+'{position:relative!important}'
   +'html body .nova-set-nav a.nx-nav-dirty'+Z+'::after{content:"● " attr(data-nx-dirty);position:absolute;inset-inline:0;bottom:2px;text-align:center;font-size:10.5px;line-height:11px;font-weight:700;color:#9a5b00;white-space:nowrap;pointer-events:none}'
   +P+'#novaDevicesCard .nx-dv-s'+Z+'{padding-block:6px!important}'
   +P+'#novaDevicesCard .nx-dv-s.nx-dv-auto'+Z+'{padding-bottom:0!important}'
   +P+'#novaAuthCard'+Z+'{row-gap:8px!important}'
   +P+'#novaAuthCard #novaAuthForm'+Z+'{margin-block:0!important;padding-block:8px!important}'
   +P+'#novaPharmacyProfileCard #novaProfMsg'+Z+'{margin-top:0!important}'
   +P+'#novaSetupCard .nsw-row'+Z+'{padding-bottom:6px!important}'
   +P+'#novaOffersCard'+Z+'{padding-bottom:8px!important}'
   +P+'#novaAboutCard'+Z+'{padding-bottom:8px!important}'
   ;
   var st9=d.createElement('style');st9.id='nxR244css';st9.textContent=css;d.head.appendChild(st9)})();
/* R245 — no strike-through on any badge / status label, the reserved toast line is at most 48px idle, a visible fold label on section titles, «إلغاء» beside «حفظ» */
(function(){var d=document;if(d.getElementById('nxR245css'))return;var Z=':not('+new Array(22).join('#a')+')',P='html body #novaPageView ',P3='html body #novaPageView#novaPageView#novaPageView ',SL=P+'#noOfferGrid:not(.nx-edin):not(.nx-edstay)>.nx-fslot,'+P+'#noCouponGrid:not(.nx-edin):not(.nx-edstay)>.nx-fslot',css=''
   /* 1: a badge / chip / status label is never struck through, wherever it is (a struck-through name is not used either: a stopped row says «موقوف» in its own badge) */
   +P+'.noBadge'+Z+','+P+'.noBadge *'+Z+','+P+'.nx-lk-chip'+Z+','+P+'.nx-dirty'+Z+','+P+'.nx-foot-note'+Z+','+P+'#noList :is(b,span,small,em,strong)'+Z+'{text-decoration:none!important;text-decoration-line:none!important}'
   /* 3: idle height of the reserved toast line = its own 44px + 4px (the row gap above it is pulled in by 6px) = 48px; the toast fills exactly that line */
   +'@media(min-width:801px){'+SL+Z+'{margin-top:-6px!important;margin-bottom:0!important}}'
   +'@media(max-width:800px){'+SL+Z+'{min-height:44px!important;height:44px!important;margin-top:-6px!important;margin-bottom:0!important}'
   +P+'#noOfferGrid:not(.nx-edin):not(.nx-edstay)>.nx-fslot>.nx-slot-note,'+P+'#noCouponGrid:not(.nx-edin):not(.nx-edstay)>.nx-fslot>.nx-slot-note'+Z+'{padding-top:10px!important;line-height:24px}'
   /* R245 item 7: on a phone the edit panel is ONE column — Save/Cancel and the toast line take the whole row (their desktop column spans made eight thin implicit columns, 26–37px wide inputs) */
   +'@media(max-width:800px){'+P3+'#novaOffersCard .nx-fgrid:is(.nx-edin,.nx-edstay)>.nova-prof-acts'+Z+','+P3+'#novaOffersCard .nx-fgrid:is(.nx-edin,.nx-edstay)>.nx-fslot'+Z+','+P3+'#novaOffersCard .nx-fgrid:is(.nx-edin,.nx-edstay)>.nx-w2'+Z+','+P3+'#novaOffersCard .nx-fgrid:is(.nx-edin,.nx-edstay)>.nx-facts'+Z+'{grid-column:1/-1!important}'+P3+'#novaOffersCard .nx-fgrid:is(.nx-edin,.nx-edstay)'+Z+'{grid-template-columns:minmax(0,1fr)!important}'+P3+'#novaOffersCard .nx-fgrid:is(.nx-edin,.nx-edstay) .nx-fld input:not([type=checkbox])'+Z+','+P3+'#novaOffersCard .nx-fgrid:is(.nx-edin,.nx-edstay) .nx-fld select'+Z+'{min-width:44px!important;width:100%}}'
   +'html body .nx-fslot>#nxSetToast.nx-st-f'+Z+'{inset:0 0 auto 0!important}'
   +'html body .nx-fslot>#nxSetToast.nx-st-f .nx-st-t'+Z+'{font-size:13px;line-height:17px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}}'
   /* 4: a visible fold label on every section title in «show all sections» (the whole 44px title is the target) */
   +P+'.nova-set-sec.nx-fold-h'+Z+'{padding-inline:8px!important;border-radius:10px}'
   +P+'.nova-set-sec.nx-fold-h:hover'+Z+'{background:#eef2f6}'
   +P+'.nova-set-sec.nx-fold-h'+Z+'::after{content:attr(data-nx-ft);margin-inline-start:auto;font-size:13px;font-weight:700;color:#3b4754;border:1px solid #c9d2dc;border-radius:999px;padding:3px 14px;background:#fff;white-space:nowrap}'
   /* 6: «إلغاء» right beside «حفظ» */
   +P+'#novaPharmacyProfileCard #novaProfCancel'+Z+'{flex:0 0 auto!important;min-height:44px!important;min-width:132px;padding-inline:22px!important;font-size:15px!important;font-weight:700!important;background:#fff!important;color:#243240!important;border:1px solid #8fa1b3!important;border-radius:10px!important;box-shadow:none!important}'
   +'@media(min-width:801px){'+P+'#novaPharmacyProfileCard .nova-prof-acts'+Z+'{gap:12px!important}'+P+'#novaPharmacyProfileCard #novaProfReset'+Z+'{margin-inline-start:60px!important}}'
   +'@media(max-width:800px){'+P+'#novaPharmacyProfileCard:not(.nx-lk) .nova-prof-acts'+Z+'{display:flex!important;flex-wrap:wrap!important;gap:12px!important;width:100%;align-content:flex-start!important;min-height:0!important;height:auto!important}'+P+'#novaPharmacyProfileCard:not(.nx-lk) #novaProfSave'+Z+'{flex:2 1 0!important;min-width:0!important}'+P+'#novaPharmacyProfileCard:not(.nx-lk) #novaProfCancel'+Z+'{order:2!important;flex:1 1 0!important;min-width:0!important;padding-inline:8px!important}'+P+'#novaPharmacyProfileCard:not(.nx-lk) .nx-foot-note'+Z+'{order:3;flex:1 1 100%}'+P+'#novaPharmacyProfileCard:not(.nx-lk)>#novaProfReset'+Z+'{flex:none!important;width:100%!important;margin:0!important}'+P+'#novaPharmacyProfileCard:not(.nx-lk)>#novaProfMsg:empty'+Z+'{display:none!important}'+P+'#novaPharmacyProfileCard:not(.nx-lk) .nova-prof-acts.nx-form-foot'+Z+'::after{margin-top:-12px}'+P+'#novaPharmacyProfileCard:not(.nx-lk) .nova-prof-acts.nx-form-foot>#nxSetToast.nx-st-f'+Z+'{bottom:0!important}}'
   ;
   var st10=d.createElement('style');st10.id='nxR245css';st10.textContent=css;d.head.appendChild(st10)})();
})();
