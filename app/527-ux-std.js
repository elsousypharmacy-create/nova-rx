/* UX-STD (owner «كلهم», 30 Nov 2026): calmer sale screen. The stickers button (a frozen feature) moves from the sale toolbar
   into «المزيد» — same button, same click handler, one less thing for the eye while selling. */
(function () {
  function move() {
    var b = document.getElementById('btnSaleLabels'), menu = document.getElementById('novaSaleMoreMenu');
    if (!b || !menu || menu.contains(b)) return;
    b.className = 'nova-more-item nova-more-labels'; b.removeAttribute('title');
    b.textContent = b.getAttribute('aria-label') || 'طباعة استيكرات الأدوية';
    menu.insertBefore(b, menu.firstChild);
  }
  function fastTab() {
    ['#activeSaleNumber', '#btnSaleInvoices', '#btnSaleCustomers', '#btnNewSale', '#holdCurrentInvoice', '#btnHeldInvoices', '#btnClearInvoice', '#btnSaleMore', '#novaShiftClock'].forEach(function (sel) {
      var el = document.querySelector(sel);
      if (el) el.setAttribute('tabindex', '-1');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { move(); fastTab(); }); else { move(); fastTab(); }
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
  function nameOf(tr) { var td = tr && tr.querySelector('td'); return td ? (td.innerText || '').split('\n')[0].trim().slice(0, 60) : ''; }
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
/* NAV-WA (Jobs batch 4 #2): WhatsApp left the top bar; ⋯ opens it (phone: «المزيد»); the hidden #novaWaBtn keeps the click */
(function () {
  function init() {
    var m = document.getElementById('novaSaleMoreMenu'), w = document.getElementById('novaWaBtn');
    if (!m || !w || m.querySelector('.ux-wa-item')) return;
    var it = document.createElement('button');
    it.type = 'button'; it.className = 'nova-more-item ux-wa-item'; it.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.3z"/></svg>المحادثات (واتساب)';
    it.onclick = function () { w.click(); var o = new MutationObserver(function () { var i = document.getElementById('novaInboxTab'); if (i && i.classList.contains('active')) { o.disconnect(); document.querySelector('.nova-tab[data-page="sale"]').classList.add('active'); } }); o.observe(document.querySelector('.nova-nav'), { subtree: true, attributes: true, attributeFilter: ['class'] }); setTimeout(function () { o.disconnect(); }, 5000); };
    m.append(it);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
