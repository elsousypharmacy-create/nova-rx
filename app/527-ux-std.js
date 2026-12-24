/* UX-STD (owner 2026-12-02): #btnSaleLabels stays directly visible on the sale toolbar (not hidden in ⋯). */
(function () {
  function fastTab() {
    ['#activeSaleNumber', '#btnSaleInvoices', '#btnNewSale', '#holdCurrentInvoice', '#btnHeldInvoices', '#btnClearInvoice', '#btnSaleMore', '#novaShiftClock'].forEach(function (sel) {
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
  /* v3: the pack/strength line under a result repeats words already in the name (بانادول 24حبة / 24حبة): hide the repeats */  /* review fix (Torvalds Low): a whole-number match only — «10» must not hide because the name says «100» */
  function inName(n,t){var i=n.indexOf(t);while(i>-1){if(!/[0-9٠-٩.]/.test(n.charAt(i-1))&&!/[0-9٠-٩.]/.test(n.charAt(i+t.length)))return true;i=n.indexOf(t,i+1)}return false}
  function dedupeSub(p){var sub=p.parentNode&&p.parentNode.querySelector('.sugg-sub');if(!sub)return;var name=p.textContent.replace(/ +/g,''),kids=sub.children,left=0;    for(var j=0;j<kids.length;j++){var k=kids[j],t=(k.firstChild&&k.firstChild.nodeType===3?k.firstChild.nodeValue:k.textContent).replace(/ +/g,'');if(t&&inName(name,t))k.style.display='none';else left++}    if(!left)sub.style.display='none'}
  function fix(box){
    var ps=box.querySelectorAll('.sugg-primary:not([data-ux-en])');
    for(var i=0;i<ps.length;i++){
      var p=ps[i];p.setAttribute('data-ux-en','1');dedupeSub(p);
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
/* v2 (Hick): one discount field — «10%» = percent, «5» = pounds. It writes the two original inputs (kept, visually hidden) and fires their
   input events, so every rule listening to them (totals, approval, draft save) still runs. F7 / focus on the old inputs lands here. */
(function(){
  function boot(){
    var pc=document.getElementById('inputPercentDiscount'),fx=document.getElementById('inputFixedDiscount');
    var wrap=pc&&pc.closest('.discount-inputs');if(!pc||!fx||!wrap)return false;
    var en=function(){try{return localStorage.getItem('nova-rx-language')==='en'}catch(e){return false}};
    var box=document.createElement('div');box.className='ux-disc-one';
    var inp=document.createElement('input');inp.type='text';inp.id='uxDiscOne';inp.setAttribute('inputmode','decimal');inp.autocomplete='off';
    var kind=document.createElement('span');kind.className='ux-disc-kind';
    box.appendChild(inp);box.appendChild(kind);wrap.insertBefore(box,wrap.firstChild);document.body.classList.add('ux-disc-one-on');
    inp.placeholder=en()?'e.g. 10% or 5':'مثلًا 10% أو 5';
    inp.setAttribute('aria-label',en()?'Invoice discount: 10% for percent, 5 for pounds':'خصم الفاتورة: 10% نسبة، أو 5 بالجنيه');
    var D=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
    function digits(s){var o='';for(var i=0;i<s.length;i++){var c=s.charCodeAt(i);if(c>=0x660&&c<=0x669)o+=String.fromCharCode(c-0x630);else if(c>=0x6F0&&c<=0x6F9)o+=String.fromCharCode(c-0x6C0);else if(c===0x66B)o+='.';else if(c===0x2C||c===0x60C)o+='';else o+=s.charAt(i)}return o}
    function show(){var p=parseFloat(D.get.call(pc))||0,f=parseFloat(D.get.call(fx))||0;
      if(document.activeElement!==inp){inp.value=p>0?(Math.round(p*100)/100||p)+'%':(f>0?String(f):'');inp.setAttribute('aria-invalid','false')}
      var k=p>0?(en()?'percent':'نسبة'):f>0?(en()?'EGP':'ج.م'):'';if(kind.textContent!==k)kind.textContent=k;}
    var busy=false;
    function setBoth(p,f){busy=true;try{
        if((parseFloat(D.get.call(pc))||0)!==p){D.set.call(pc,p?String(p):'');pc.dispatchEvent(new Event('input',{bubbles:true}))}
        if((parseFloat(D.get.call(fx))||0)!==f){D.set.call(fx,f?String(f):'');fx.dispatchEvent(new Event('input',{bubbles:true}))}
      }finally{busy=false}show()}
    /* review fix (Hamilton Low): strict reading — a number with an optional % at either end («10%», «%10», «5», «1,000»);
       anything else («10%5», «1e2», «-5») applies no discount and the field turns red until it is corrected */
    inp.addEventListener('input',function(){var s=digits(inp.value).replace(/\s+/g,'').replace(/٪/g,'%'),pct=/^%|%$/.test(s),b=s.replace(/^%|%$/,'');
      var ok=s===''||s==='%'||/^[0-9]+(\.[0-9]+)?$/.test(b); /* «%» alone = waiting for the number (sale-bar switch), not an error */inp.setAttribute('aria-invalid',ok?'false':'true');
      var n=ok&&b?parseFloat(b):0;if(!isFinite(n)||n<0)n=0;if(pct){if(n>100)n=100;setBoth(n,0)}else setBoth(0,n)});
    inp.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();var m=document.getElementById('mainSearchInput');if(m)m.focus()}});
    inp.addEventListener('blur',show);
    [pc,fx].forEach(function(el){el.tabIndex=-1;
      Object.defineProperty(el,'value',{configurable:true,get:function(){return D.get.call(this)},set:function(v){D.set.call(this,v);if(!busy)show()}});
      el.addEventListener('focus',function(){inp.focus();inp.select()})});
    var tg=document.getElementById('btnDiscountToggle');
    if(tg)tg.addEventListener('click',function(){setTimeout(function(){show();if(tg.getAttribute('aria-expanded')==='true')inp.focus()},0)});
    show();return true}
  if(!boot()){var n=0,iv=setInterval(function(){if(boot()||++n>80)clearInterval(iv)},250)}
})();
/* v2 (ISMP look-alike / Tall Man): in the open search list, items of the same brand get their distinguishing words/strengths emphasised;
   only the dangerous case — same name, different strength (كونكور 5 / كونكور 10) — gets a written warning, so it does not become noise. */
(function(){
  var UNIT={'حبة':1,'حبه':1,'قرص':1,'اقراص':1,'كيس':1,'اكياس':1,'امبول':1,'امبولات':1,'شريط':1,'كبسول':1,'كبسولة':1,'لبوس':1,'حقنة':1,'سي':1,'مل':1,'جرام':1};
  var PACK=/^[0-9.]+(حبة|حبه|قرص|اقراص|كيس|اكياس|امبول|امبولات|شريط|كبسول|كبسولة|لبوس|حقنة|سي|مل)$/;
  function en(){try{return localStorage.getItem('nova-rx-language')==='en'}catch(e){return false}}
  function arName(p){var c=p.cloneNode(true);var x=c.querySelectorAll('.sugg-en,bdi[dir="ltr"]');for(var i=0;i<x.length;i++)x[i].remove();return c.textContent}
  function parse(name){
    var raw=name.replace(/[(),،]/g,' ').split(' '),t=[],i;
    for(i=0;i<raw.length;i++){var s=raw[i].replace(/[.]+$/,'');if(s)t.push(s)}
    var out=[];for(i=0;i<t.length;i++){var s2=t[i],k;
      if(PACK.test(s2)||UNIT[s2])k='p';else if(/[0-9]/.test(s2))k=(i+1<t.length&&UNIT[t[i+1]])?'p':'s';else k='w';
      out.push({t:s2,k:k})}
    return out}
  function key(list,k){return list.filter(function(o){return o.k===k}).map(function(o){return o.t}).sort().join('|')}
  function wrap(p,set,cls){
    var w=document.createTreeWalker(p,NodeFilter.SHOW_TEXT,null),n,nodes=[];
    while((n=w.nextNode())){if(n.parentNode.closest&&n.parentNode.closest('.sugg-en,bdi[dir="ltr"],.ux-diff'))continue;nodes.push(n)}
    nodes.forEach(function(node){
      var parts=node.nodeValue.split(/( +)/),hit=false,i;for(i=0;i<parts.length;i++)if(set[parts[i].replace(/[.]+$/,'')]){hit=true;break}
      if(!hit)return;var f=document.createDocumentFragment();
      parts.forEach(function(s){var c=s.replace(/[.]+$/,'');if(c&&set[c]){var sp=document.createElement('span');sp.className=set[c]===2?'ux-diff ux-diff-str':'ux-diff';sp.textContent=s;f.appendChild(sp)}else if(s)f.appendChild(document.createTextNode(s))});
      node.parentNode.replaceChild(f,node)})}
  function run(box){
    if(box.dataset.mode!=='PRODUCT')return;
    var items=box.querySelectorAll('.suggestion-item:not([data-ux-lasa])');if(!items.length)return;
    var all=box.querySelectorAll('.suggestion-item'),rows=[],groups={},i;
    for(i=0;i<all.length;i++){var p=all[i].querySelector('.sugg-primary');if(!p)continue;var tk=parse(arName(p)),b=tk.filter(function(o){return o.k==='w'})[0];
      var r={el:all[i],p:p,tk:tk,brand:b?b.t:''};rows.push(r);if(r.brand)(groups[r.brand]=groups[r.brand]||[]).push(r)}
    Object.keys(groups).forEach(function(b){var g=groups[b];if(g.length<2)return;
      var cnt={};g.forEach(function(r){var seen={};r.tk.forEach(function(o){if(o.k!=='p'&&!seen[o.t]){seen[o.t]=1;cnt[o.t]=(cnt[o.t]||0)+1}})});
      g.forEach(function(r){
        if(r.el.hasAttribute('data-ux-lasa'))return;r.el.setAttribute('data-ux-lasa','1');
        var s=key(r.tk,'s'),risky=s&&g.some(function(o){var t=key(o.tk,'s');return o!==r&&t&&t!==s});
        var set=Object.create(null);r.tk.forEach(function(o){if(o.k!=='p'&&o.t!==b&&cnt[o.t]<g.length)set[o.t]=(risky&&o.k==='s')?2:1});
        wrap(r.p,set);
        if(risky){var tx=r.el.querySelector('.sugg-product-text')||r.p.parentNode,d=document.createElement('div');d.className='ux-lasa';
          d.textContent=en()?'⚠ Same name, different strength — check the strength':'⚠ نفس الاسم بتركيز تاني — اتأكد من التركيز';tx.appendChild(d)}
      })});
    for(i=0;i<items.length;i++)items[i].setAttribute('data-ux-lasa','1');
  }
  function boot(){var b=document.getElementById('suggestionsBox');if(!b)return false;var q=false;
    new MutationObserver(function(){if(q)return;q=true;Promise.resolve().then(function(){q=false;run(b)})}).observe(b,{childList:true});run(b);return true}
  if(!boot()){var n=0,iv=setInterval(function(){if(boot()||++n>80)clearInterval(iv)},250)}
})();
/* v2 (Tognazzini — anticipation): with a customer attached, a result this customer bought before shows «آخر مرة: 2 شريط».
   A hint only: nothing is filled in for the cashier. Index built once per customer / sales count. */
(function(){
  var U={box:['علبة','box'],strip:['شريط','strip'],tablet:['قرص','tab'],piece:['قطعة','pc'],fraction:['جزء','part']};
  var cache={id:null,n:-1,map:null};
  function en(){try{return localStorage.getItem('nova-rx-language')==='en'}catch(e){return false}}
  function mapFor(c){var L;try{L=(window.novaSales.listRO||window.novaSales.list)()}catch(e){return null}
    if(!Array.isArray(L))return null;if(cache.id===c.id&&cache.n===L.length)return cache.map;
    var m=Object.create(null),id=String(c.id);
    for(var i=0;i<L.length;i++){var s=L[i];if(!s||String(s.customerId)!==id||!Array.isArray(s.lines))continue;var at=String(s.at||'');
      for(var j=0;j<s.lines.length;j++){var l=s.lines[j],k=l&&l.barcode?String(l.barcode):'';if(!k)continue;if(!m[k]||m[k].at<at)m[k]={at:at,qty:Number(l.qty)||0,unit:l.unit||'box'}}}
    cache={id:c.id,n:L.length,map:m};return m}
  function run(box){
    if(box.dataset.mode!=='PRODUCT')return;var c=window.novaAttachedCustomer;if(!c||c.id==null)return;
    var items=box.querySelectorAll('.suggestion-item:not([data-ux-last])');if(!items.length)return;var m=mapFor(c);if(!m)return;var E=en();
    for(var i=0;i<items.length;i++){var it=items[i];it.setAttribute('data-ux-last','1');
      var bc=it.querySelector('.sugg-tag[data-hl="barcode"]'),k=bc?bc.textContent.trim():'',h=k&&m[k];if(!h||!h.qty)continue;
      var u=U[h.unit]||[h.unit,h.unit],q=Math.round(h.qty*100)/100,d=h.at.slice(0,10).split('-');
      var sp=document.createElement('span');sp.className='ux-last';
      sp.textContent=(E?'Last time: ':'آخر مرة: ')+q+' '+(E?u[1]:u[0]);
      if(d.length===3)sp.title=(E?'Bought on ':'اشتراه يوم ')+d[2]+'/'+d[1]+'/'+d[0];
      var meta=it.querySelector('.sugg-meta');if(!meta)continue;var st=meta.querySelector('.sugg-stock');meta.insertBefore(sp,st||null)}
  }
  function boot(){var b=document.getElementById('suggestionsBox');if(!b)return false;var q=false;
    new MutationObserver(function(){if(q)return;q=true;Promise.resolve().then(function(){q=false;run(b)})}).observe(b,{childList:true});return true}
  if(!boot()){var n=0,iv=setInterval(function(){if(boot()||++n>80)clearInterval(iv)},250)}
})();
/* v2 (Raskin — one box, one job): choosing a customer no longer turns the product search box into a customer box. F3, «اختيار عميل» and
   «تغيير» open a customer field of its own in the side rail (same search and attach rules, via window.novaCustomerPicker). The product box
   never leaves product mode, so a barcode or a medicine name can't land in the wrong place. Falls back to the old mode when the rail is off. */
(function(){
  function en(){try{return localStorage.getItem('nova-rx-language')==='en'}catch(e){return false}}
  var wrap=null,inp=null,list=null,rows=[],sel=-1,ledger=null,opening=false;
  function api(){return window.novaCustomerPicker}
  function debt(c){try{if(!ledger)ledger=window.NovaCredit&&window.NovaCredit.createCreditLedger(localStorage,'nova.credit');var v=ledger&&c&&c.id!=null?Number(ledger.balance(String(c.id))):0;return v>0.004?v:0}catch(e){return 0}}
  function money(v){return v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(ch){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]})}
  function build(host){
    wrap=document.createElement('div');wrap.className='ux-cpick';wrap.hidden=true;
    wrap.innerHTML='<div class="ux-cpick-box"><input id="uxCustPick" type="text" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="uxCustPickList" aria-autocomplete="list"><span class="ux-cpick-k">Esc</span></div><div class="ux-cpick-list" id="uxCustPickList" role="listbox"></div>';
    host.insertBefore(wrap,host.firstChild);inp=wrap.querySelector('input');list=wrap.querySelector('.ux-cpick-list');
    inp.addEventListener('input',render);
    inp.addEventListener('keydown',function(e){
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!rows.length)return;sel=sel<0?(e.key==='ArrowDown'?0:rows.length-1):(sel+(e.key==='ArrowDown'?1:rows.length-1))%rows.length;mark();}
      else if(e.key==='Enter'){e.preventDefault();e.stopPropagation();var q=inp.value.trim();
        if(!q){close(true);return}
        if(sel>=0&&rows[sel]){pick(rows[sel]);return}
        /* review fix (Hamilton Medium): a barcode scanned while this field is open is a product, not a customer — when no
           customer matches and the digits are exactly a product barcode, hand it to the main search and add it */
        if(!rows.length&&/^[0-9]{6,14}$/.test(q)){var hit=null;try{hit=window.novaSearch&&window.novaSearch.search(q,1)[0]}catch(x){}
          if(hit&&String(hit.barcode||'')===q){close(true);var m=document.getElementById('mainSearchInput');if(m){m.value=q;m.dispatchEvent(new Event('input',{bubbles:true}));m.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))}return}}
        if(api().isNewPhone(q)||newName(q)){close(false);api().register(q);return}}
      else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true)}
    });
    list.addEventListener('mousedown',function(e){e.preventDefault()});
    list.addEventListener('click',function(e){var r=e.target.closest('[data-i]');if(r){pick(rows[Number(r.getAttribute('data-i'))]);return}
      if(e.target.closest('.ux-cpick-reg')){var q=inp.value.trim();close(false);api().register(q)}});
    wrap.addEventListener('focusout',function(e){if(!wrap.contains(e.relatedTarget))setTimeout(function(){if(!wrap.contains(document.activeElement))close(false)},0)});
  }
  /* owner 2026-12-09 «اضافه العميل خليه يقترح عليا لو مش متسجل اضيفه»: an unknown NAME (2+ letters, no digits) offers «سجّله» too; the register window opens with the name filled */
  function newName(q){return q.length>=2&&!/[0-9٠-٩۰-۹]/.test(q)&&/[A-Za-z؀-ۿ]/.test(q)}
  function mark(){var it=list.querySelectorAll('[data-i]');for(var i=0;i<it.length;i++){var on=i===sel;it[i].classList.toggle('on',on);it[i].setAttribute('aria-selected',String(on));if(on)it[i].scrollIntoView({block:'nearest'})}}
  function render(){
    var q=inp.value.trim(),E=en();ledger=null;rows=q?api().search(q).slice(0,8):[];var dupN=function(c){try{return api().holders?api().holders(c):[]}catch(x){return[]}};sel=rows.length===1&&!dupN(rows[0]).length?0:-1; /* R119: a customer whose number is shared is never picked by Enter alone */ /* review fix (Hamilton Medium): with several matches Enter waits for an arrow pick */
    var h='';
    if(!q)h=''; /* the placeholder already says it (owner 2026-12-09: no repeated hint) */
    else if(!rows.length)h=api().isNewPhone(q)?'<div class="ux-cpick-note">'+(E?'Number not registered':'الرقم ده مش مسجل')+' <button type="button" class="ux-cpick-reg">'+(E?'Register (Enter)':'سجّله (Enter)')+'</button></div>':newName(q)?'<div class="ux-cpick-note">«'+esc(q)+'» '+(E?'is not registered':'مش مسجل')+' <button type="button" class="ux-cpick-reg">'+(E?'Register (Enter)':'سجّله (Enter)')+'</button></div>':'<div class="ux-cpick-note">'+(E?'No customer with this name':'مفيش عميل بالاسم ده')+'</div>';
    else h=rows.map(function(c,i){var d=debt(c);return '<div class="ux-cpick-row" role="option" data-i="'+i+'" data-cid="'+esc(c.id)+'"><span class="ux-cpick-n">'+esc(c.name)+'</span><span class="ux-cpick-p" dir="ltr">'+esc(c.phone)+'</span>'+(dupN(c).length?'<span class="ux-cpick-dup-chip" title="'+(E?'This number is registered on more than one customer':'نفس الرقم مسجّل على أكتر من عميل')+'">'+(E?'Shared number':'رقم مكرر')+'</span>':'')+(d?'<span class="ux-cpick-d">'+(E?'Owes ':'عليه ')+money(d)+(E?' EGP':' ج.م')+'</span>':'')+'</div>'}).join('');
    if(rows.length){var seen={},warn=[];rows.forEach(function(c){var o=dupN(c);if(!o.length)return;var k=String(c.phone||'').replace(/\D/g,'');if(seen[k])return;seen[k]=1;var all=[c].concat(o);warn.push('<b dir="ltr">'+esc(c.phone)+'</b> — '+all.map(function(x){var d=debt(x);return esc(x.name)+(d?' ('+money(d)+(E?' EGP':' ج.م')+')':'')}).join(E?', ':'، '))});
      if(warn.length)h='<div class="ux-cpick-note ux-cpick-dup" role="alert">'+(E?'Shared number — pick the right customer by name (Enter does not choose for you): ':'تنبيه — رقم مكرر على أكتر من عميل؛ اختار العميل بالاسم (Enter ما بيختارش لوحده): ')+warn.join(E?'; ':'؛ ')+'</div>'+h}
    list.innerHTML=h;inp.setAttribute('aria-expanded',String(rows.length>0));mark();
  }
  function open(){
    var host=document.querySelector('body.nova-rail .nova-rail-cust');if(!host||!api())return false;
    if(!wrap||!wrap.isConnected)build(host);
    var E=en();inp.placeholder=E?'Customer name or mobile…':'اسم العميل أو رقم موبايله…';inp.setAttribute('aria-label',E?'Choose customer':'اختيار عميل');
    host.classList.add('ux-cpick-on');wrap.hidden=false;inp.value='';render();inp.focus();return true}
  function close(toSearch){if(!wrap||wrap.hidden)return;wrap.hidden=true;inp.value='';var host=wrap.parentNode;if(host)host.classList.remove('ux-cpick-on');list.innerHTML='';rows=[];
    if(toSearch){var m=document.getElementById('mainSearchInput');if(m)m.focus()}}
  function pick(c){if(!c)return;close(true);api().attach(c)}
  function onMode(t){
    if(opening||!t.classList.contains('customer'))return;
    var co=document.getElementById('checkoutModal');if(co&&co.classList.contains('active'))return;
    if(!document.body.classList.contains('nova-rail')||!api())return;
    opening=true;try{api().productMode();open()}finally{opening=false}
  }
  function boot(){var t=document.getElementById('searchModeTag');if(!t)return false;
    new MutationObserver(function(){onMode(t)}).observe(t,{attributes:true,attributeFilter:['class']});return true}
  if(!boot()){var n=0,iv=setInterval(function(){if(boot()||++n>80)clearInterval(iv)},250)}
  window.novaRailCustomerPicker={open:open,close:close};
})();
