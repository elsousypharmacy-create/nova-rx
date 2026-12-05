/* UX-STD (owner 2026-12-02): #btnSaleLabels stays directly visible on the sale toolbar (not hidden in ⋯). */
(function () {
  function fastTab() {
    ['#activeSaleNumber', '#btnSaleInvoices', '#btnSaleCustomers', '#btnNewSale', '#holdCurrentInvoice', '#btnHeldInvoices', '#btnClearInvoice', '#btnSaleMore', '#novaShiftClock'].forEach(function (sel) {
      var el = document.querySelector(sel);
      if (el) el.setAttribute('tabindex', '-1');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fastTab); else fastTab();
})();

/* UX-STD touch mode: touch screens (or «كبير للمس» in settings) get 44px controls everywhere (Apple 44pt / Material 48dp).
   nova-rx-touch: 'auto' (default: on for touch screens) | 'on' | 'off'. */
(function () {
  var KEY = 'nova-rx-touch';
  function pref() { try { return localStorage.getItem(KEY) || 'auto'; } catch (e) { return 'auto'; } }
  function coarse() { try { return matchMedia('(pointer:coarse)').matches; } catch (e) { return false; } }
  function apply() { var p = pref(); document.documentElement.classList.toggle('nova-touch', p === 'on' || (p === 'auto' && coarse())); }
  apply();
  try { matchMedia('(pointer:coarse)').addEventListener('change', apply); } catch (e) {}
})();

/* UX-STD: a tool page showed its name twice (page header + the card's own title). The card title is hidden visually when it
   repeats the page header (kept for screen readers). */
(function () {
  var q = 0;
  function dedupe() {
    q = 0;
    var pv = document.getElementById('novaPageView'), head = document.getElementById('novaViewHead'); if (!pv || !head) return;
    var t = (head.textContent || '').replace(/\s+/g, ' ').trim(); if (!t) return;
    [].forEach.call(pv.querySelectorAll('section h2, section h3, .nova-card > h2, .nova-card > h3'), function (h) {
      var s = (h.textContent || '').replace(/\s+/g, ' ').trim();
      if (s && t.indexOf(s) !== -1 && s.length > 2 && !h.classList.contains('nova-ux-dup')) {
        // only the first heading of the first block (the card's own title), never a sub-section heading
        var sec = h.closest('section, .nova-card'); if (!sec || sec.querySelector('h2, h3') !== h) return;
        h.classList.add('nova-ux-dup');
      }
    });
  }
  function soon() { if (!q) q = requestAnimationFrame(dedupe); }
  function start() { var pv = document.getElementById('novaPageView'); if (!pv || !window.MutationObserver) return; new MutationObserver(soon).observe(pv, { childList: true, subtree: true }); soon(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

/* UX-STD keyboard: opening the shift page left focus on <body>. Put it on the field the cashier needs:
   shift closed → opening float; shift open → counted cash. Only when focus is nowhere (never steals it). */
(function () {
  var last = '';
  function focusShift() {
    setTimeout(function () {
      var a = document.activeElement; if (a && a !== document.body && a.closest && !a.closest('.nova-shift-clock, nav, header')) return;
      var st = null; try { st = window.novaShift && window.novaShift.state && window.novaShift.state(); } catch (e) {}
      var clk = document.getElementById('novaShiftClock'), isOpen = clk ? clk.dataset.open === '1' : !!st;
      var el = document.getElementById(isOpen ? 'novaShiftCount' : 'novaShiftFloat') || document.getElementById('novaShiftCount');
      if (el && el.offsetParent && !el.disabled) { el.focus({ preventScroll: true }); if (el.select) el.select(); }
    }, 120);
  }
  function start() { document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#novaShiftClock')) { last = ''; setTimeout(function () { last = ''; focusShift(); }, 60); } }, true); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

/* UX-STD stage 2 (owner «صلح كله», 30 Nov 2026): the + / − buttons and the quantity box of each sale line get a spoken name
   (screen readers, voice control). Nothing visible changes; the buttons stay on screen as the owner decided. */
(function () {
  function nameOf(tr) {
    var el = tr && (tr.querySelector('.item-title') || tr.querySelector('td'));
    return el ? (el.textContent || '').trim().split('\n')[0].trim().slice(0, 60) : '';
  }
  function label() {
    var body = document.getElementById('invoiceTableBody'); if (!body) return;
    [].forEach.call(body.querySelectorAll('tr'), function (tr) {
      var n = nameOf(tr);
      [].forEach.call(tr.querySelectorAll('.qty-btn'), function (b) { var inc = b.getAttribute('data-act') === 'inc'; var t = (inc ? 'زوّد كمية ' : 'قلّل كمية ') + n; if (b.getAttribute('aria-label') !== t) b.setAttribute('aria-label', t); });
      [].forEach.call(tr.querySelectorAll('input.qty-input'), function (i) { var t = 'كمية ' + n; if (i.getAttribute('aria-label') !== t) i.setAttribute('aria-label', t); });
    });
  }
  function boot() { var body = document.getElementById('invoiceTableBody'); if (!body) return; label(); if (window.MutationObserver) new MutationObserver(label).observe(body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
/* stage-2 criterion 20: while the pharmacy price list is still loading, the search box says so (search still works on what is there) */
(function () {
  function boot() {
    var inp = document.getElementById('mainSearchInput');
    if (!inp || !window.novaCatalog || window.novaCatalog.source !== 'demo') return;
    var orig = inp.getAttribute('placeholder') || '';
    var en = (document.documentElement.lang || '').indexOf('en') === 0;
    inp.setAttribute('placeholder', en ? 'Price list loading… you can search now' : 'قائمة الأسعار بتتحمّل… تقدر تبحث دلوقتي');
    inp.classList.add('ux-loading');
    var done = false;
    function end() { if (done) return; done = true; inp.classList.remove('ux-loading'); if (inp.getAttribute('placeholder') !== orig) inp.setAttribute('placeholder', orig); window.removeEventListener('nova-catalog', end); }
    window.addEventListener('nova-catalog', end);
    setTimeout(end, 6000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

/* UX-STD a11y: the sticker button is icon-only on tablets/phones, so it keeps a name for screen readers and a tooltip. */
(function () {
  function name() { var b = document.getElementById('btnSaleLabels'); if (!b) return; var t = (b.textContent || '').trim(); if (t) { if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', t); if (!b.title) b.title = t; } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', name); else name();
  setTimeout(name, 1500);
})();

/* sale toolbar: WhatsApp one tap away, with the unread count (mirrors the top-bar badge) */
(function(){
  function boot(){var b=document.getElementById('btnSaleWa');if(!b)return;
    b.addEventListener('click',function(){var w=document.getElementById('novaWaBtn');if(w)w.click()});
    var src=document.getElementById('novaWaBadge'),dst=document.getElementById('btnSaleWaBadge');if(!src||!dst)return;
    function sync(){var t=(src.textContent||'').trim();if(src.hidden||!t){dst.hidden=true;dst.textContent='';}else{dst.hidden=false;dst.textContent=t;}}
    sync();new MutationObserver(sync).observe(src,{attributes:true,childList:true,characterData:true,subtree:true});}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();

/* Apple: the top bar always says where you are. Sub-pages of Sale (invoices, customers) light «البيع»; the receiving page lights «الطلبيات». */
(function(){
  var MAP={invoices:'sale',customers:'sale',receiving:'orders'};
  function mark(page){
    var kind=MAP[page];
    if(!kind){[].slice.call(document.querySelectorAll('.nova-nav .nova-tab')).forEach(function(t){var dp=t.getAttribute('data-page'),mine=t.hasAttribute('data-ux-marked');t.removeAttribute('data-ux-marked');if(mine&&dp!==page)t.removeAttribute('aria-current');if(mine||(page!=='sale'&&dp==='sale')){if(dp!==page)t.classList.remove('active')}});return}
    var tabs=[].slice.call(document.querySelectorAll('.nova-nav .nova-tab')), target=null;
    if(kind==='sale') target=document.querySelector('.nova-nav .nova-tab[data-page="sale"]');
    else target=tabs.filter(function(t){return /^\s*الطلبيات\s*$/.test(t.textContent)&&t.getBoundingClientRect().width>0})[0]||null;
    if(!target) return;
    tabs.forEach(function(t){t.classList.toggle('active',t===target); if(t===target) t.setAttribute('data-ux-marked','1'); else {if(t.hasAttribute('data-ux-marked'))t.removeAttribute('aria-current'); t.removeAttribute('data-ux-marked')}});
    target.setAttribute('aria-current','page');
  }
  function wrap(){
    var f=window.novaSwitchPage; if(typeof f!=='function'||f.__uxMark) return false;
    var g=function(page){var r=f.apply(this,arguments);try{mark(page)}catch(e){}setTimeout(function(){try{mark(page)}catch(e){}},400);return r}; g.__uxMark=true;
    for(var k in f) try{g[k]=f[k]}catch(e){}
    window.novaSwitchPage=g; return true;
  }
  var n=0,iv=setInterval(function(){if(wrap()||++n>80)clearInterval(iv)},250);
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-page]');if(b&&MAP[b.getAttribute('data-page')])setTimeout(function(){mark(b.getAttribute('data-page'))},60)},true);
})();
/* round 5: F3 customer search reads as its own sheet — scrim + title over the search box; Esc / click outside returns to product search. Logic stays in 120-pos-core (setSearchMode). */
(function(){
  function tag(){return document.getElementById('searchModeTag')}
  function inMode(){var t=tag();return !!(t&&/\bcustomer\b/.test(t.className))}
  var scrim=null,title=null;
  function sync(){
    var on=inMode(),b=document.body;if(!b)return;
    b.classList.toggle('ux-cust-mode',on);
    var box=document.querySelector('.search-container');
    if(on){
            if(box&&!title){title=document.createElement('div');title.className='ux-cust-title';title.innerHTML='<strong>اختيار عميل</strong><span>Esc للرجوع</span>';}
      var w=box&&(box.querySelector('.search-box-wrapper')||box);if(w&&title&&!title.isConnected)w.appendChild(title);
    }else{
      if(title&&title.isConnected)title.remove();
    }
  }
  function exit(){var t=tag();if(t&&inMode())t.click();var i=document.getElementById('mainSearchInput');if(i)i.focus()}
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&inMode()){var sb=document.getElementById('suggestionsBox');e.preventDefault();e.stopPropagation();exit();if(sb)sb.classList.remove('active')}},true);
  function boot(){var t=tag();if(!t)return false;new MutationObserver(sync).observe(t,{attributes:true,attributeFilter:['class']});sync();return true}
  if(!boot()){var n=0,iv=setInterval(function(){if(boot()||++n>80)clearInterval(iv)},250)}
})();
/* round 5: search results — the English trade name "(PANADOL 24TAB)" moves to a quiet LTR line under the Arabic name (bidi-safe). Runs once per render; cheap regex on a few rows. */
(function(){
  var RE=/\s*\(([A-Za-z0-9][A-Za-z0-9 .,&\/%+\-*'<>="\w]*)\)\s*$/;
  function fix(box){
    var ps=box.querySelectorAll('.sugg-primary:not([data-ux-en])');
    for(var i=0;i<ps.length;i++){
      var p=ps[i];p.setAttribute('data-ux-en','1');
      var bd=p.querySelector('bdi[dir="ltr"]');
      if(bd){var t=bd.textContent.trim();if(t.charAt(0)==='('&&t.charAt(t.length-1)===')'&&/[؀-ۿ]/.test(p.textContent.replace(t,''))){
        var f=bd.firstChild,l=bd.lastChild;
        if(f&&f.nodeType===3)f.nodeValue=f.nodeValue.replace(/^\s*\(/,'');
        if(l&&l.nodeType===3)l.nodeValue=l.nodeValue.replace(/\)\s*$/,'');
        bd.classList.add('sugg-en');}
        continue;}
      var h=p.innerHTML,m=RE.exec(h);
      if(!m||!/[؀-ۿ]/.test(h.slice(0,m.index)))continue;
      p.innerHTML=h.slice(0,m.index)+'<span class="sugg-en" dir="ltr">'+m[1]+'</span>';
    }
  }
  function boot(){var b=document.getElementById('suggestionsBox');if(!b)return false;new MutationObserver(function(){fix(b)}).observe(b,{childList:true,subtree:true});fix(b);return true}
  if(!boot()){var n=0,iv=setInterval(function(){if(boot()||++n>80)clearInterval(iv)},250)}
})();
/* round 5: bidi-safe product names in page tables — "اسم عربي (ENGLISH NAME)" keeps its brackets in place (the Latin part goes in an LTR bdi). Text nodes only, batched per frame. */
(function(){
  var RX=/^([\s\S]*?[؀-ۿ][\s\S]*?)(\s*)\(([A-Za-z0-9][^()؀-ۿ]*)\)(\s*)$/;
  function fixRoot(root){
    var cells=root.querySelectorAll('td:not([data-ux-bidi])');
    for(var i=0;i<cells.length&&i<800;i++){
      var td=cells[i];td.setAttribute('data-ux-bidi','1');
      if(td.textContent.indexOf('(')<0)continue;
      var w=document.createTreeWalker(td,NodeFilter.SHOW_TEXT,null),n,list=[];
      while((n=w.nextNode()))if(n.nodeValue.indexOf('(')>-1&&!(n.parentNode.closest&&n.parentNode.closest('bdi')))list.push(n);
      for(var j=0;j<list.length;j++){var t=list[j],m=RX.exec(t.nodeValue);if(!m)continue;
        var b=document.createElement('bdi');b.setAttribute('dir','ltr');b.textContent='('+m[3]+')';
        var f=document.createDocumentFragment();f.appendChild(document.createTextNode(m[1]+m[2]));f.appendChild(b);if(m[4])f.appendChild(document.createTextNode(m[4]));
        t.parentNode.replaceChild(f,t);}
    }
  }
  function boot(){var v=document.getElementById('novaPageView');if(!v)return false;
    var q=false;new MutationObserver(function(){if(q)return;q=true;requestAnimationFrame(function(){q=false;fixRoot(v)})}).observe(v,{childList:true,subtree:true});fixRoot(v);return true}
  if(!boot()){var k=0,iv=setInterval(function(){if(boot()||++k>80)clearInterval(iv)},250)}
})();
