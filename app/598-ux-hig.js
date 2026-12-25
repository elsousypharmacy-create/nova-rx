/* UX-HIG round 3 (4 Dec 2026, owner «نفذ» on: phone toolbar into «المزيد», bigger table text, no refresh button, use the
   empty sale rail). Three small, independent pieces; every original button stays in the DOM and keeps its own handler.
   1. «⋯» menu items that click the original buttons: invoices, hold, held (with count), shift (phone only, where those
      buttons are hidden by app/599-ux-hig.css) and «تحديث التطبيق» (everywhere; it clicks the hidden #btnRefreshApp, which
      also re-reads the price list).
   2. Quiet automatic update: the service worker is checked every 30 min and when the tab comes back; when a NEW worker takes
      over, the page reloads only when it is safe (sale screen, empty cart, no open window, no typing for 60 s).
   3. Sale rail summary card (landscape rail only, cart not empty): lines, pieces, before discount, discount. Values are read
      from the existing totals DOM, so the numbers can never disagree with the footer. */
(function () {
  'use strict';
  var en = function () { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } };
  var tr = function (ar, e) { return en() ? e : ar; };

  /* ---------- 1. «⋯» menu ---------- */
  var ITEMS = [
    { id: 'higMoreInvoices', src: 'btnSaleInvoices', ar: 'الفواتير والمرتجعات', en: 'Invoices & returns', phone: true },
    /* TOPBAR-1 (owner 2026-12-06): on wide screens stickers leave the top bar for this menu (525 CSS shows the item only at >=1200px; below, the header button stays) */
    { id: 'higMoreLabels', src: 'btnSaleLabels', ar: 'استيكرات الأدوية', en: 'Medicine stickers', phone: false },
    { id: 'higMoreHold', src: 'holdCurrentInvoice', ar: 'تعليق الفاتورة', en: 'Hold invoice', phone: true },
    { id: 'higMoreHeld', src: 'btnHeldInvoices', ar: 'الفواتير المعلقة', en: 'Held invoices', phone: true, count: 'heldInvoiceCount' },
    { id: 'higMoreShift', src: 'novaShiftClock', ar: 'الوردية', en: 'Shift', phone: true },
    { id: 'higMoreRefresh', src: 'btnRefreshApp', ar: 'تحديث التطبيق والأسعار', en: 'Update app & prices', phone: false },
    /* SALE-CLEAN (owner 2026-12-07): the top-bar search icon left; its pages-and-tools search (Ctrl+K) is here (525 CSS: wide screens) */
    { id: 'higMoreTools', src: 'novaToolsTab', ar: 'بحث في الصفحات والأدوات (Ctrl+K)', en: 'Search pages & tools (Ctrl+K)', phone: false }
  ];
  function label(it) {
    var b = document.getElementById(it.id); if (!b) return;
    var t = b.querySelector('.hig-t'); if (t) t.textContent = tr(it.ar, it.en);
    if (it.count) {
      var c = document.getElementById(it.count), n = c ? parseInt(c.textContent, 10) || 0 : 0, k = b.querySelector('.hig-n');
      if (k) { k.textContent = String(n); k.hidden = n < 1; }
      var more = document.getElementById('btnSaleMore'); if (more) more.dataset.higHeld = n > 0 ? String(n) : '';
      document.body.classList.toggle('hig-has-held', n > 0); // review fix (Torvalds): a class instead of a body :has() rule, cheaper on every DOM change
    }
  }
  function buildMenu() {
    var menu = document.getElementById('novaSaleMoreMenu'); if (!menu) return;
    ITEMS.forEach(function (it) {
      var src = document.getElementById(it.src); if (!src || document.getElementById(it.id)) return;
      var b = document.createElement('button');
      b.type = 'button'; b.id = it.id; b.className = 'nova-more-item hig-more-item' + (it.phone ? ' hig-phone-only' : '');
      var svg = src.querySelector('svg'); b.innerHTML = svg ? svg.outerHTML : '';
      var t = document.createElement('span'); t.className = 'hig-t'; b.appendChild(t);
      if (it.count) { var n = document.createElement('span'); n.className = 'hig-n'; n.hidden = true; b.appendChild(n); }
      /* run after the menu closes and after this tap finishes bubbling, so an outside-click handler of the window it
         opens (held invoices) does not close it again at once */
      b.addEventListener('click', function (ev) { ev.stopPropagation(); var m = document.getElementById('novaSaleMoreMenu'), t = document.getElementById('btnSaleMore'); if (m) m.hidden = true; if (t) t.setAttribute('aria-expanded', 'false'); setTimeout(function () { var s = document.getElementById(it.src); if (s) s.click(); }, 0); });
      menu.appendChild(b); label(it);
      if (it.count) {
        var c = document.getElementById(it.count);
        if (c && window.MutationObserver) new MutationObserver(function () { label(it); }).observe(c, { childList: true, characterData: true, subtree: true });
      }
    });
  }
  window.addEventListener('nova:lang-change', function () { setTimeout(function () { ITEMS.forEach(label); renderSummary(); }, 0); });

  /* R128: ONE test for «a newer build exists»: the page asks the network (the service worker's cache is bypassed by the query) and a different entry script (app-605: it carries the build stamp, so it changes with every build) than the running one must be named twice, 8 s apart. '' = no, a path = yes, null = could not ask. */
  function nwr() { var s = [].map.call(document.querySelectorAll('script[src*="app-605-"]'), function (x) { return x.src; }); return fetch('/index.html?nxv=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : null; }).then(function (h) { var m = h && h.match(/\/assets\/app-605-[^"']+/); return m && s.length ? (s.indexOf(location.origin + m[0]) >= 0 ? '' : m[0]) : null; }, function () { return null; }); }
  window.__nxNewer = function () { return nwr().then(function (a) { return a ? new Promise(function (r) { setTimeout(function () { nwr().then(function (b) { r(b === a ? a : ''); }); }, 8000); }) : a; }); };
  /* ---------- 2. quiet update bar ---------- */
  /* R54 (Nova): the page NEVER reloads by itself (a cashier's work is never cut). When a new version is ready a calm fixed bar says so; its one button reloads once and lands on the new build */
  function initAutoUpdate() {
    if (!('serviceWorker' in navigator)) return;
    var sw = navigator.serviceWorker, hadController = !!sw.controller;
    function bar() {
      if (document.getElementById('novaUpdBar')) return;
      var b = document.createElement('div'); b.id = 'novaUpdBar'; b.setAttribute('role', 'status');
      b.innerHTML = '<span>' + tr('فيه نسخة جديدة', 'A new version is ready') + '</span><button type="button">' + tr('حدّث', 'Update') + '</button>';
      b.querySelector('button').addEventListener('click', function (e) { e.currentTarget.disabled = true; e.currentTarget.textContent = '…'; location.reload(); });
      (document.body || document.documentElement).appendChild(b);
    }
    sw.addEventListener('controllerchange', function () { if (!hadController) { hadController = true; return; }window.__nxNewer().then(n => { if (n) bar(); }); });
    function check() { try { sw.getRegistration().then(function (r) { if (r) r.update(); }).catch(function () {}); } catch (e) { /* no SW */ } }
    setInterval(check, 30 * 60 * 1000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') check(); });
  }

  /* ---------- 3. sale rail summary ---------- */
  function txt(id) { var e = document.getElementById(id); return e ? e.textContent.trim() : ''; }
  function renderSummary() {
    var box = document.querySelector('.customer-sidebar .nova-rail-box'), head = box && box.querySelector('.nova-rail-held-head');
    if (!box || !head) return;
    var card = document.getElementById('higRailSummary');
    if (!card) {
      card = document.createElement('section'); card.id = 'higRailSummary'; card.className = 'hig-rail-sum';
      card.setAttribute('aria-live', 'polite');
      head.parentNode.insertBefore(card, head.nextSibling);
    }
    var lines = [];
    try { lines = window.novaCartItems ? window.novaCartItems() : []; } catch (e) { lines = []; }
    card.hidden = !lines.length;
    if (!lines.length) return;
    var discRow = document.getElementById('discountRow');
    var hasDisc = !!(discRow && discRow.style.display !== 'none'); /* QA2 #4: the rail hides that row by CSS (total once), so only its own on/off state counts */
    /* SALE-CLEAN (owner 2026-12-07): on wide screens no «الأصناف · القطع» row (the table shows the lines); the card is only for a
       discount there. Tablets keep the row (review #6). */
    var wide = !!(window.matchMedia && window.matchMedia('(min-width:1000px)').matches);
    if (wide && !hasDisc) { card.hidden = true; return; }
    /* SALE-APPLE (owner 2026-12-08): on wide screens the discount breakdown sits right above the total it explains, not at the top */
    var foot = wide && box.querySelector('.nova-rail-foot');
    if (foot && foot.parentNode === box && card.nextSibling !== foot) box.insertBefore(card, foot);
    else if (!wide && card.previousSibling !== head) head.parentNode.insertBefore(card, head.nextSibling);
    card.classList.toggle('hig-rs-at-total', !!foot);
    var pieces = lines.reduce(function (s, l) { var q = Number(l.qty); return s + (isFinite(q) ? q : 0); }, 0);
    var rows = wide ? [] : [[tr('الأصناف · القطع', 'Lines · Pieces'), String(lines.length) + ' · ' + String(Math.round(pieces * 100) / 100), document.documentElement.dir === 'ltr' ? 'ltr' : 'rtl']];
    // v3: «قبل الخصم» only when there is a discount — otherwise it repeats the total under it
    if (hasDisc) { rows.push([tr('قبل الخصم', 'Before discount'), txt('displaySubtotal')]); rows.push([tr('الخصم', 'Discount'), txt('displayDiscount')]); }
    var h = '<h3 class="hig-rail-sum-t">' + tr('ملخص الفاتورة', 'Invoice summary') + '</h3><dl>';
    rows.forEach(function (r, i) { h += '<div class="hig-rs-row' + (i === rows.length - 1 && hasDisc ? ' hig-rs-disc' : '') + '"><dt>' + r[0] + '</dt><dd dir="' + (r[2] || 'ltr') + '">' + r[1] + '</dd></div>'; });
    card.innerHTML = h + '</dl>';
  }
  var sumTimer = 0;
  function queueSummary() { clearTimeout(sumTimer); sumTimer = setTimeout(renderSummary, 30); }
  function watchTotals() {
    if (!window.MutationObserver) return;
    var mo = new MutationObserver(queueSummary);
    ['displaySubtotal', 'displayDiscount', 'totalItemsCount', 'discountRow', 'invoiceTableBody'].forEach(function (id) {
      var e = document.getElementById(id); if (e) mo.observe(e, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['style'] });
    });
  }

  /* held-invoices window: its static title (Held Invoices) was missed by the language pass because the window is hidden at
     load; set it each time it opens */
  function watchHeld() {
    var p = document.getElementById('heldInvoicePanel'); if (!p || !window.MutationObserver) return;
    var fix = function () { var h = p.querySelector('.nova-held-heading strong'); if (h) { var t = tr('الفواتير المعلقة', 'Held Invoices'); if (h.textContent !== t) h.textContent = t; } };
    new MutationObserver(fix).observe(p, { attributes: true, attributeFilter: ['hidden'] }); fix();
  }

  /* «⋯» → keyboard shortcuts: static English label, also missed by the language pass (menu hidden at load) */
  function fixShortcutLabel() { var b = document.getElementById('btnHelpShortcuts'); if (!b) return; var t = tr('اختصارات الكيبورد (F1)', 'Keyboard Shortcuts (F1)'); if (b.textContent.trim() !== t) b.textContent = t; }
  window.addEventListener('nova:lang-change', function () { setTimeout(fixShortcutLabel, 0); });

  function init() {
    fixShortcutLabel();
    watchHeld();
    buildMenu(); initAutoUpdate(); renderSummary(); watchTotals();
    /* some source buttons (the shift clock) are added by later scripts */
    [800, 2500, 6000].forEach(function (ms) { setTimeout(buildMenu, ms); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
