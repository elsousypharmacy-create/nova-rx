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
  // the button-size choice joins the language card (both are «how the screen looks»), so the settings grid has no hole
  function relocate() { var c = document.getElementById('novaTouchCard'), lang = document.querySelector('#novaPageView .nova-setting-card .nova-lang-btn'); lang = lang && lang.closest('.nova-setting-card'); if (!c || !lang || lang === c) return; var h = c.querySelector('h3'), sw = c.querySelector('.nova-lang-switch'); if (!h || !sw) return; h.className = 'nova-ux-sub'; h.setAttribute('role', 'heading'); h.setAttribute('aria-level', '3'); lang.appendChild(h); lang.appendChild(sw); c.remove(); }
  window.novaTouchCard = function () {
    setTimeout(relocate, 0);
    var ar = (document.documentElement.lang || 'ar') !== 'en', t = function (a, e) { return ar ? a : e; }, p = pref();
    var opts = [['auto', t('تلقائي', 'Auto')], ['off', t('عادي', 'Normal')], ['on', t('كبير للمس', 'Large for touch')]];
    return '<div class="nova-setting-card" id="novaTouchCard"><h3>' + t('حجم الأزرار', 'Button size') + '</h3><p>' + t('تلقائي: كبير على شاشات اللمس وعادي مع الماوس', 'Auto: large on touch screens, normal with a mouse') + '</p><div class="nova-lang-switch" role="group" aria-label="' + t('حجم الأزرار', 'Button size') + '">' +
      opts.map(function (o) { var on = p === o[0]; return '<button type="button" class="nova-theme-btn' + (on ? ' active' : '') + '" data-nova-touch-btn="' + o[0] + '" aria-pressed="' + on + '">' + o[1] + '</button>'; }).join('') + '</div></div>';
  };
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-nova-touch-btn]'); if (!b) return;
    try { localStorage.setItem(KEY, b.getAttribute('data-nova-touch-btn')); } catch (_) {}
    apply();
    var g = b.parentNode; [].forEach.call(g.querySelectorAll('[data-nova-touch-btn]'), function (x) { var on = x === b; x.classList.toggle('active', on); x.setAttribute('aria-pressed', String(on)); });
  });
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
/* NAV-WA: the WhatsApp tab is hidden — «محادثات واتساب» is the last item of ⋯ in the sale bar, with the unread count */
(function () {
  function boot() {
    var menu = document.getElementById('novaSaleMoreMenu'); if (!menu || document.getElementById('uxWaItem')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'uxWaItem'; b.className = 'nova-more-item ux-wa-item';
    function paint() { var n = (document.getElementById('novaWaBadge') || {}).textContent || ''; var hid = (document.getElementById('novaWaBadge') || {}).hidden; b.innerHTML = 'محادثات واتساب' + (n && !hid ? '<b>' + String(n).replace(/[^\d+]/g, '') + '</b>' : ''); }
    paint();
    b.addEventListener('click', function () { menu.hidden = true; if (window.NovaOpenInbox) window.NovaOpenInbox(); });
    new MutationObserver(function () { if (b.parentNode !== menu || menu.lastElementChild !== b) menu.appendChild(b); if (!menu.hidden) paint(); }).observe(menu, { childList: true, attributes: true, attributeFilter: ['hidden'] });
    menu.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
