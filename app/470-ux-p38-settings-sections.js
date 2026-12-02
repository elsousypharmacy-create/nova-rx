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
 var activeSec='general';
 function applyView(g,nav,qStr){
  if(!g)return;
  var q=norm(qStr);
  var cards=[].filter.call(g.children,function(c){return c.classList.contains('nova-setting-card')});
  var heads=[].filter.call(g.children,function(c){return c.classList.contains('nova-set-sec')});
  if(q){
   g.dataset.secMode='all';
   var shownSecs={};
   cards.forEach(function(c){
    var match=norm(c.textContent).indexOf(q)>=0;
    c.classList.toggle('nova-sec-hide',!match);
    if(match)shownSecs[c.getAttribute('data-sec')]=1;
   });
   heads.forEach(function(h){
    var k=h.id.replace('set-sec-','');
    h.classList.toggle('nova-sec-hide',!shownSecs[k]);
   });
   return;
  }
  g.dataset.secMode=activeSec==='all'?'all':'one';
  var cnt=0;
  cards.forEach(function(c){
   var k=c.getAttribute('data-sec'),show=activeSec==='all'||k===activeSec;
   if(show&&activeSec!=='all')cnt++;
   c.classList.toggle('nova-sec-hide',!show);
  });
  heads.forEach(function(h){
   var k=h.id.replace('set-sec-','');
   h.classList.toggle('nova-sec-hide',activeSec!=='all'&&(k!==activeSec||cnt<=1));
  });
 }
 function enhance(){var g=document.querySelector('#novaPageView .nova-settings-grid');if(!g||g.getAttribute('data-secs'))return;g.setAttribute('data-secs','1');
  var cards=[].filter.call(g.children,function(c){return c.classList.contains('nova-setting-card')}),groups={};
  cards.forEach(function(c){var s=secOf(c);c.setAttribute('data-sec',s);(groups[s]=groups[s]||[]).push(c)});
  var wrap=document.createElement('div');wrap.className='nova-set-layout';g.parentNode.insertBefore(wrap,g);
  var rail=document.createElement('div');rail.className='nova-set-rail';
  var swrap=document.createElement('div');swrap.className='nova-set-search-wrap';
  var sinp=document.createElement('input');sinp.type='search';sinp.id='novaSetSearch';sinp.className='nova-page-search';
  sinp.placeholder=T('ابحث في الإعدادات…','Search settings…');
  sinp.setAttribute('aria-label',T('ابحث في الإعدادات','Search settings'));
  swrap.appendChild(sinp);
  var nav=document.createElement('nav');nav.className='nova-set-nav';nav.setAttribute('aria-label',T('أقسام الإعدادات','Settings sections'));
  var seenGrp={};
  SECS.forEach(function(s){var k=s[0],gr=s[3];if(!groups[k])return;
   if(!seenGrp[gr]){seenGrp[gr]=1;var ge=mkGrp(gr);if(ge)nav.appendChild(ge)}
   groups[k].sort(function(a,b){return cardOrd(a)-cardOrd(b)});
   var hd=document.createElement('h2');hd.className='nova-set-sec';hd.id='set-sec-'+k;hd.textContent=T(s[1],s[2]);g.appendChild(hd);groups[k].forEach(function(c){g.appendChild(c)});
   var a=document.createElement('a');a.href='#set-sec-'+k;a.setAttribute('data-set-sec',k);a.textContent=T(s[1],s[2]);nav.appendChild(a)});
  var allLink=document.createElement('a');allLink.href='#set-sec-all';allLink.className='nova-set-all';allLink.setAttribute('data-set-sec','all');allLink.textContent=T('عرض كل الأقسام','All sections');nav.appendChild(allLink);
  rail.appendChild(swrap);rail.appendChild(nav);
  wrap.appendChild(rail);wrap.appendChild(g);
  if(!SECS.some(function(s){return s[0]===activeSec&&groups[s[0]]}))activeSec=groups.general?'general':(SECS.find(function(s){return groups[s[0]]})||['all'])[0];
  var curLink=nav.querySelector('[data-set-sec="'+activeSec+'"]')||nav.querySelector('[data-set-sec]');
  if(curLink)curLink.setAttribute('aria-current','true');
  sinp.addEventListener('input',function(){applyView(g,nav,sinp.value)});
  nav.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-set-sec]');if(!a)return;e.preventDefault();
   activeSec=a.getAttribute('data-set-sec')||'general';
   if(sinp.value)sinp.value='';
   [].forEach.call(nav.querySelectorAll('[data-set-sec]'),function(x){x.removeAttribute('aria-current')});a.setAttribute('aria-current','true');try{a.scrollIntoView({inline:'nearest',block:'nearest'})}catch(_){}
   applyView(g,nav,'');
   var sc=document.getElementById('novaPageView');if(sc)sc.scrollTo({top:0});
   var t=activeSec==='all'?g.querySelector('.nova-set-sec'):g.querySelector('.nova-setting-card:not(.nova-sec-hide)');if(t){t.setAttribute('tabindex','-1');t.focus({preventScroll:true})}
  });
  applyView(g,nav,'');
 }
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
  applyView(g,nav,sinp?sinp.value:'');
  if(gObs&&window.MutationObserver)gObs.observe(g,{childList:true});
 }
 var gObs=null,hookPend=false;function hookNow(){hookPend=false;enhance();var g=document.querySelector('#novaPageView .nova-settings-grid[data-secs]');if(!g&&gObs){gObs.disconnect();gObs=null;hookNow.g=null}if(g&&window.MutationObserver&&g!==hookNow.g){hookNow.g=g;if(gObs)gObs.disconnect();gObs=new MutationObserver(function(){if(document.querySelector('#novaPageView .nova-settings-grid[data-secs]> .nova-setting-card:not([data-sec])'))place()});gObs.observe(g,{childList:true})}place()}
 function hook(){if(hookPend)return;hookPend=true;Promise.resolve().then(hookNow)}
 var v=document.getElementById('novaPageView');if(v&&window.MutationObserver)new MutationObserver(hook).observe(v,{childList:true});hook();
 /* direct open on #settings: the card fillers load after the first render, so redraw once everything is loaded */
 window.addEventListener('load',function(){if(document.body.dataset.activePage!=='settings')return;var c=document.getElementById('novaAuthCard');if(c&&c.children.length)return;var tb=document.querySelector('.nova-tab[data-page=settings]');if(tb)tb.click()});
})();