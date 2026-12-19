/* SALE-BAR trial (owner 2026-12-08, desktop >=1000, LOCAL ONLY until «تمام»): no side rail. The rail's parts are MOVED, so keys/totals/rules stay.
   Customer → line above the invoice (shown once chosen) + «+ عميل» icon next to the search; discount → line under the items + «+ خصم»; total + «ادفع F9» + shift note → bottom bar.
   The only layout on desktop (owner 2026-12-09 «انا عايز الجديد بس الشكل القديم مش عايزه»): no switch back. Below 1000 nothing changes. */
(function () {
  'use strict';
  var html = document.documentElement, mq = window.matchMedia && window.matchMedia('(min-width:1000px)');
  var $ = function (id) { return document.getElementById(id); };
  var ws = document.querySelector('.pos-root>.main-workspace'), tc = ws && ws.querySelector('.table-container');
  if (!mq || !ws || !tc) return;
  var marks = [], bar, cust, seg, dbtn, qk, on = false;
  function wanted() { return mq.matches; }
  // move an element into the bar layout; a newer placeholder replaces an older one (app/110 may have moved it meanwhile)
  function move(el, to, before) {
    if (!el || el.parentNode === to) return;
    marks = marks.filter(function (m) { if (m[0] !== el) return true; if (m[1].parentNode) m[1].parentNode.removeChild(m[1]); return false; });
    var c = document.createComment('nx-bar'); el.parentNode.insertBefore(c, el); marks.push([el, c]); to.insertBefore(el, before || null);
  }
  function en() { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } }
  function el(tag, id, cls) { var n = document.createElement(tag); if (id) n.id = id; if (cls) n.className = cls; return n; }
  function build() {
    if (bar) return;
    cust = el('div', 'nxCustLine'); bar = el('div', 'nxSaleBar'); // owner 2026-12-18 (round 3): no green discount line under the items — the discount shows once, in the pay summary
    seg = el('div', '', 'nx-seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'نوع الخصم');
    seg.innerHTML = '<button type="button" data-k="f">جنيه</button><button type="button" data-k="p">% نسبة</button>';
    // round 3 (owner «الزراير في كل حته»): the discount field + switch stay hidden behind one quiet «+ خصم» link until wanted
    dbtn = el('button', 'nxDiscBtn'); dbtn.type = 'button'; dbtn.textContent = 'خصم';
    dbtn.addEventListener('click', function () { openDisc(true); });
    seg.addEventListener('click', function (e) {
      var b = e.target.closest('button'), i = $('uxDiscOne'); if (!b || !i) return;
      var n = i.value.replace(/[%٪\s]/g, '');
      if (n) setDisc(b.dataset.k === 'p' ? n + '%' : n);
      else { i.focus(); setDisc(b.dataset.k === 'p' ? '%' : ''); var L = i.value.length; try { i.setSelectionRange(L, L); } catch (e2) {} } // «%» first, then the number: «%7» = 7%
    });
  }
  function openDisc(open) {
    if (!bar) return; bar.classList.toggle('nx-disc-open', !!open);
    if (open) { var i = $('uxDiscOne'); if (i) { i.focus(); try { i.select(); } catch (e) {} } }
  }
  function setDisc(v) { var i = $('uxDiscOne'); if (!i) return; i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); later(); }
  function paint() {
    if (!on) return;
    var i = $('uxDiscOne'), raw = i ? i.value.trim() : '', pct = /%|٪/.test(raw), row = $('discountRow'), amt = $('displayDiscount');
    var k = pct ? 'p' : 'f';
    seg.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.k === k)); });
    // owner 2026-12-18 (round 4): the field + the ج.م / % switch sit behind ONE button «خصم»; with a discount applied the button shows its value (the amount taken off)
    var v = amt ? parseFloat(amt.textContent.replace(/[^\d.]/g, '')) || 0 : 0, has = v > 0 && !!row && row.style.display !== 'none' && !!i && i.getAttribute('aria-invalid') !== 'true', pt = has && pct ? raw.replace(/[\s٪%]/g, '') + '%' : '', key = has ? pt + '|' + v.toFixed(2) : '';
    if (dbtn.getAttribute('data-v') !== key) { dbtn.setAttribute('data-v', key); dbtn.textContent = 'خصم'; if (has) { dbtn.appendChild(document.createTextNode(' ')); var b2 = document.createElement('bdi'); b2.dir = 'ltr'; b2.textContent = (pt ? pt + ' · ' : '') + v.toFixed(2) + ' ج.م'; dbtn.appendChild(b2); } }
  }
  // the closed-shift note is created later by the shift watcher (110): take it into the bar whenever it appears
  function adopt() { var sn = $('nxShiftNote'); if (on && sn && sn.parentNode !== bar) move(sn, bar, bar.firstChild); }
  var rb = document.querySelector('.customer-sidebar .nova-rail-box');
  if (rb) new MutationObserver(adopt).observe(rb, { childList: true });
  // the trial CSS is a lazy file (prefetched, not part of the first load): link it once, move the parts when it has loaded
  var cssP;
  function css() {
    if (!cssP) cssP = new Promise(function (res) { var pf = $('SALE_BAR_CSS'); if (!pf) return res(); var l = el('link'); l.rel = 'stylesheet'; l.href = pf.getAttribute('href'); l.onload = l.onerror = function () { res(); }; document.head.appendChild(l); });
    return cssP;
  }
  function apply() { if (wanted() && !on) css().then(apply2); else apply2(); }
  function apply2() {
    var w = wanted(); if (w === on) return; on = w; html.classList.toggle('nx-sale-bar', on);
    if (on) {
      build();
      ws.insertBefore(cust, tc); ws.insertBefore(bar, tc.nextSibling);
      place(); paint();
      [].forEach.call(document.querySelectorAll('link[href*="app-60"][as=script]'), function (l) { var s = el('script'); s.src = l.href; document.body.appendChild(s); }); // the pay/last-sale parts now, not at idle
    } else {
      while (marks.length) { var m = marks.pop(); if (m[1].parentNode) m[1].parentNode.replaceChild(m[0], m[1]); }
      if (seg && seg.parentNode) seg.parentNode.removeChild(seg); if (dbtn && dbtn.parentNode) dbtn.parentNode.removeChild(dbtn); if (bar) bar.classList.remove('nx-disc-open');
      [cust, bar, qk].forEach(function (n) { if (n && n.parentNode) n.parentNode.removeChild(n); });
    }
    // the sticker button next to the search: its hover text says what it prints (owner 2026-12-08)
    var lb = $('btnSaleLabels'); if (lb) { if (on) { lb._nx = [lb.getAttribute('title'), lb.getAttribute('aria-label')]; lb.title = 'طباعة الاستعمال'; lb.setAttribute('aria-label', 'طباعة الاستعمال'); } else if (lb._nx) { lb.setAttribute('title', lb._nx[0]); lb.setAttribute('aria-label', lb._nx[1]); } }
  }
  // after the field's own handler has written the totals (this listener runs first: capture)
  function later() { setTimeout(paint, 0); }
  document.addEventListener('focusout', function (e) { if (on && e.target && e.target.closest && e.target.closest('#discountControls')) setTimeout(function () { var a = document.activeElement; if (a && a.closest && a.closest('#discountControls')) return; openDisc(false); }, 120); }, true); // focus left the discount box: it folds back into the «خصم» button
  document.addEventListener('input', function (e) { if (on && e.target && e.target.id === 'uxDiscOne') later(); }, true);
  // review: app/110 moves the same parts into the rail when the screen turns (portrait / landscape): put them back in the bar
  var rq = false;
  window.addEventListener('resize', function () {
    if (!on || rq) return; rq = true;
    requestAnimationFrame(function () { rq = false; if (!on) return; place(); });
  });
  function place() {
    move(document.querySelector('.pos-root .nova-rail-cust'),cust); move($('btnAddLoyalty'), $('btnSaleLabels').parentNode, $('btnSaleLabels')); adopt(); var mn = $('novaSaleMoreMenu'); if (mn) ['btnNewSale', 'btnClearInvoice'].forEach(function (i) { move($(i), mn); });
    move(document.querySelector('.pos-root .invoice-footer'), bar);
    var dc=$('discountControls');if(dc&&seg.parentNode!==dc)dc.appendChild(seg);if(dc&&dbtn.parentNode!==dc)dc.insertBefore(dbtn,dc.firstChild);
    var cb = $('btnCheckout'); if (cb && !(qk && qk.parentNode)) { // one-tap cash: the normal F9 path, then confirm; the customer gate / any refusal stops it
      qk = qk || el('button', 'nxQuickCash'); qk.type = 'button'; qk.textContent = 'نقدي'; cb.parentNode.appendChild(qk);
      qk.onclick = function () { window.nxQ && window.nxQ('cash'); };
    }
    var wa=$('novaWaBtn'),dl=$('novaDlvTab');if(wa&&dl)move(wa,dl.parentNode,dl.nextSibling); // WhatsApp icon next to the tabs
    else if(wa&&(place.n=(place.n||0)+1)<40)setTimeout(function(){on&&place()},250); // CLEAN-1: the «التوصيل» tab can come later — the icon stayed a «واتساب» pill on some opens

  }
  var q = false;
  new MutationObserver(function () { if (q || !on) return; q = true; requestAnimationFrame(function () { q = false; paint(); }); })
    .observe($('displayDiscount') || document.body, { childList: true, characterData: true, subtree: true });
  if (mq.addEventListener) mq.addEventListener('change', apply);
  if (wanted()) css(); // start the trial CSS now, in parallel with the core boot (was: only after the invoice footer existed)
  function boot() { if (!document.querySelector('.customer-sidebar .invoice-footer') && !on) return false; apply(); return true; }
  if (!boot()) { var n = 0, iv = setInterval(function () { if (boot() || ++n > 80) clearInterval(iv); }, 250); }
})();
