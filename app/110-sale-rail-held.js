
(function(){
  'use strict';
  var mq = window.matchMedia ? window.matchMedia('(min-width: 900px) and (orientation: landscape)') : null;
  var aside = document.querySelector('.pos-root>.customer-sidebar');
  var header = document.querySelector('.nova-sale-actions');
  if (!mq || !aside || !header) return;
  var HELD_KEY = 'nova-rx-held-invoices-v1';
  var $ = function (id) { return document.getElementById(id); };
  var isEn = function () { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } };
  var SVG = {
    user: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    userAdd: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6m-3-3h6"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    clock: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    trash: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v7M14 10v7"/></svg>'
  };
  // rail skeleton (inside the aside, hidden unless body.nova-rail): customer card on top, then invoice tiles, held invoices, stickers
  var box = document.createElement('div'); box.className = 'nova-rail-box';
  box.innerHTML = '<div class="nova-rail-cust"><div class="nova-cust-card">'
    + '<button type="button" id="novaCustCard" aria-haspopup="dialog"><span class="ncc-name">' + SVG.user + '<span class="nx-rail-name" data-ncc="name"></span></span>'
    + '<span class="ncc-row"><span class="ncc-phone nx-rail-name" data-ncc="phone"></span><span class="ncc-b ncc-pts nx-rail-name" data-ncc="pts"></span></span>'
    + '<span class="ncc-badges" data-ncc="badges"></span><span class="ncc-hist" data-ncc="hist"></span></button>'
    + '<button type="button" id="novaCustCardRefill" class="ncc-refill nx-rail-name" hidden></button>'
    + '<button type="button" id="novaCustCardX">' + SVG.x + '</button></div></div>'
    + '<div class="nova-rail-tiles"></div><div class="nova-rail-held-head"></div><div class="nova-rail-held" aria-live="polite"></div><div class="nova-rail-foot"></div>';
  aside.appendChild(box);
  var custTop = box.querySelector('.nova-rail-cust'), tiles = box.querySelector('.nova-rail-tiles'), heldHead = box.querySelector('.nova-rail-held-head'), heldBox = box.querySelector('.nova-rail-held'), foot = box.querySelector('.nova-rail-foot');
  var card = $('novaCustCard'), cardRefill = $('novaCustCardRefill'), cardX = $('novaCustCardX');
  var ncc = function (k) { return card.querySelector('[data-ncc="' + k + '"]'); };
  var modal = $('novaCustModal'), modalBody = $('novaCustModalBody');
  var TILE_IDS = ['btnNewSale', 'holdCurrentInvoice', 'btnClearInvoice'];
  var KEYS = { btnNewSale: 'F2', btnAddLoyalty: 'F3', btnClearInvoice: 'F4' };
  var marks = {};   // id -> comment placeholder at the original spot
  var on = false, origAddAria = 'إضافة أو تغيير العميل', lastEn = isEn();
  function park(el) { if (!el || marks[el.id]) return; var c = document.createComment('ux-p40:' + el.id); el.parentNode.insertBefore(c, el); marks[el.id] = c; }
  function unpark(el) { var c = el && marks[el.id]; if (!c) return; if (c.parentNode) c.parentNode.replaceChild(el, c); delete marks[el.id]; }
  // the app's translator re-applies data-nova-original-* on every language pass, so keep it in step
  function setAria(el, v) { el.dataset.novaOriginalAriaLabel = v; el.setAttribute('aria-label', v); }
  function addTo(el, html, cls) { var s = document.createElement('span'); s.className = 'nx-rail-add ' + (cls || ''); s.innerHTML = html; el.appendChild(s); return s; }
  function txt(id) { var n = $(id); return n ? n.textContent.trim() : ''; }
  function shown(id) { var n = $(id); return !!n && !n.hidden; }
  function custState() {
    var b = $('customerSelectedBox');
    var attached = !!b && b.style.display !== 'none' && !!txt('custCardName');
    return { attached: attached, name: attached ? txt('custCardName') : '' };
  }
  function debtOf(c) {
    try { var l = window.NovaCredit && window.NovaCredit.createCreditLedger(localStorage, 'nova.credit'); var v = l && c && c.id != null ? Number(l.balance(String(c.id))) : 0; return v > 0.004 ? v : 0; } catch (e) { return 0; }
  }
  function money(v) { return (Math.round(v * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function renderCard(c) {
    var en = isEn(), cust = window.novaAttachedCustomer || null;
    ncc('name').textContent = c.name;
    ncc('phone').textContent = txt('custCardPhone');
    var tier = txt('custCardTier'), pts = txt('custCardPoints');
    ncc('pts').textContent = [tier, pts !== '' ? pts + (en ? ' pts' : ' نقطة') : ''].filter(Boolean).join(' · ');
    var badges = ncc('badges'), html = '', debt = debtOf(cust);
    if (debt) html += '<span class="ncc-b ncc-debt">' + (en ? 'Owes ' + money(debt) + ' EGP' : 'عليه ' + money(debt) + ' ج.م') + '</span>';
    var canRefill = shown('custRefillBox');
    var chronic = canRefill ? txt('custChronicList') : '';
    if (chronic && chronic !== 'لا يوجد' && chronic !== 'None') {
      var hint = shown('custDaysSince') ? txt('custRefillHint') : '';
      var full = (en ? 'Chronic: ' : 'مزمن: ') + chronic + (shown('custDaysSince') ? ' · ' + txt('custDaysText') : '') + (hint ? ' · ' + hint : '');
      html += '<span class="ncc-b ncc-chronic nx-rail-name" title="' + esc(full) + '">' + esc(full) + '</span>';
    }
    if (badges.innerHTML !== html) badges.innerHTML = html;
    ncc('hist').textContent = en ? 'History ›' : 'السجل ‹';
    // AUDIT-02 (Gemini Neon draft, reviewed): one-tap «إعادة صرف» on the card when the app has a refill box for this customer
    cardRefill.hidden = !canRefill;
    if (canRefill) { var refillLbl = en ? 'Refill' : 'إعادة صرف'; if (cardRefill.textContent !== refillLbl) cardRefill.textContent = refillLbl; }
    card.classList.toggle('has-refill', canRefill);
    card.removeAttribute('aria-label');   // the visible content (name, phone, points, debt, chronic, «السجل») is the accessible name
    cardX.setAttribute('aria-label', en ? 'Remove customer' : 'إزالة العميل'); cardX.title = cardX.getAttribute('aria-label');
  }
  function syncCustomer() {
    var c = custState(), add = $('btnAddLoyalty');
    custTop.classList.toggle('is-on', on && c.attached);
    if (on && c.attached) renderCard(c);
    if (add && on) {
      var lab = add.querySelector('.nx-rail-label span'), sub = add.querySelector('.nx-rail-sub');
      if (lab) lab.textContent = isEn() ? 'Choose customer' : 'اختيار عميل';
      if (sub) sub.textContent = isEn() ? 'Cash sale without a customer' : 'بيع نقدي من غير عميل';
      // no aria-label in the rail: the visible text names it and the translator has nothing to rewrite
      add.removeAttribute('aria-label');
    }
    if (!c.attached && !modal.hidden) closeModal(false);
  }
  function itemsText(n) {
    if (isEn()) return n + (n === 1 ? ' item' : ' items');
    if (window.NovaFmt && window.NovaFmt.pluralItems) return window.NovaFmt.pluralItems(n); // same wording as the receipt
    if (n === 1) return 'صنف واحد'; if (n === 2) return 'صنفان'; if (n >= 3 && n <= 10) return n + ' أصناف'; return n + ' صنفًا';
  }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); }
  function heldTime(x) { try { var d = new Date(x.created); if (isNaN(d.getTime())) return ''; return ' · ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); } catch (e) { return ''; } }
  function renderHeld() {
    if (!on) { heldBox.innerHTML = ''; return; }
    var list = [];
    try { var s = JSON.parse(localStorage.getItem(HELD_KEY) || '[]'); if (Array.isArray(s)) list = s.filter(function (x) { return x && Array.isArray(x.lines); }); } catch (e) {}
    var first = list, back = isEn() ? 'Resume' : 'استرجاع', del = isEn() ? 'Delete' : 'حذف'; // UI-BATCH1: the rail is the one held list on desktop
    var html = first.map(function (x) {
      var who = x.customerName ? ' · <span class="nx-rail-name">' + esc(x.customerName) + '</span>' : '';
      return '<div class="nova-rail-row">' + SVG.clock + '<span class="nx-meta">' + esc(x.saleNumber || x.tmp || x.id) + ' · ' + esc(itemsText(x.lines.length)) + heldTime(x) + (x.total != null ? ' · ' + money(x.total) + (isEn() ? ' EGP' : ' ج.م') : '') + (x.by ? ' · ' + esc(x.by) : '') + (x.total == null || !x.by ? ' · <b class="nx-miss">' + (isEn() ? 'amount / cashier not recorded' : x.total == null && !x.by ? 'مبلغ/كاشير غير مسجل' : x.total == null ? 'مبلغ غير مسجل' : 'كاشير غير مسجل') + '</b>' : '') + who + '</span><button type="button" data-rail-resume="' + esc(x.id) + '" aria-label="' + back + ' ' + esc(x.saleNumber || x.tmp || x.id) + '">' + back + '</button><button type="button" class="nx-del" data-rail-delete="' + esc(x.id) + '" aria-label="' + del + ' ' + esc(x.saleNumber || x.tmp || x.id) + '">' + del + '</button></div>';
    }).join('');
    heldBox.innerHTML = html;
  }
  heldBox.addEventListener('click', function (e) {
    var r = e.target.closest('[data-rail-resume]'), m = e.target.closest('[data-rail-more]'), dl = e.target.closest('[data-rail-delete]');
    if (dl) { // delegate to the app's own delete (keeps its undo toast and the cancel record)
      e.stopPropagation(); var did = dl.getAttribute('data-rail-delete'), hl = $('heldInvoiceList');
      var db = hl && Array.prototype.find.call(hl.querySelectorAll('[data-held-delete]'), function (b) { return b.getAttribute('data-held-delete') === did; });
      if (db) db.click(); return;
    }
    if (!r && !m) return;
    e.stopPropagation();   // the app closes the held panel on any outside click
    if (m) { var hb = $('btnHeldInvoices'); if (hb) hb.click(); return; }
    var id = r.getAttribute('data-rail-resume'), list = $('heldInvoiceList');
    var target = list && Array.prototype.find.call(list.querySelectorAll('[data-held-resume]'), function (b) { return b.getAttribute('data-held-resume') === id; });
    if (target) target.click(); else { var hb2 = $('btnHeldInvoices'); if (hb2) hb2.click(); }   // never a dead button: fall back to the held panel
  });
  // keep keyboard focus inside the window: the POS behind it is inert while it is open
  function setInert(v) { var root = document.querySelector('.pos-root'); if (root && !root.contains(modal)) root.inert = v; }
  function openModal() {
    if (!custState().attached) return;
    var d = $('custExtraDetails'); if (d) d.open = true;
    modal.hidden = false; setInert(true);
    var cl = $('novaCustModalClose'); if (cl) cl.focus();
  }
  function closeModal(refocus) {
    if (modal.hidden) return; modal.hidden = true; setInert(false);
    if (refocus !== false && card.offsetParent) card.focus();
  }
  card.addEventListener('click', openModal);
  cardRefill.addEventListener('click', function (e) { e.stopPropagation(); var b = $('btnRefillLast'); if (b) b.click(); });
  cardX.addEventListener('click', function () { var b = $('btnRemoveCust'); if (b) b.click(); });
  $('novaCustModalClose').addEventListener('click', function () { closeModal(); });
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', function (e) {
    if (modal.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeModal(); }
    else if (/^F\d+$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); }   // no POS shortcuts behind the history window
  }, true);
  function markKey(el, key) { var k = addTo(el, key, 'nx-k'); k.setAttribute('aria-hidden', 'true'); el.setAttribute('aria-keyshortcuts', key); }
  function enter() {
    if (on) return; on = true;
    var add = $('btnAddLoyalty');
    if (add) {
      park(add); custTop.insertBefore(add, custTop.firstChild); markKey(add, 'F3');
      // the translator re-applies aria-label from data-nova-original-aria-label: drop both while in the rail, restore on leave
      origAddAria = add.dataset.novaOriginalAriaLabel || add.getAttribute('aria-label') || origAddAria;
      delete add.dataset.novaOriginalAriaLabel; add.removeAttribute('aria-label');
      addTo(add, SVG.userAdd + '<span></span>', 'nx-rail-label'); addTo(add, '', 'nx-rail-sub');
    }
    TILE_IDS.forEach(function (id) { var el = $(id); if (!el) return; park(el); tiles.appendChild(el); if (KEYS[id]) markKey(el, KEYS[id]); });
    var clr = $('btnClearInvoice'); if (clr) { var ic = document.createElement('span'); ic.className = 'nx-rail-add'; ic.innerHTML = SVG.trash; ic.style.display = 'contents'; clr.insertBefore(ic, clr.firstChild); }
    var hb = $('btnHeldInvoices'); if (hb) { park(hb); heldHead.appendChild(hb); }
    var srch = document.querySelector('.pos-root .search-container');
    if (srch && !marks.__srch) { var cs = document.createComment('ux-p40:srch'); srch.parentNode.insertBefore(cs, srch); marks.__srch = cs; header.parentNode.insertBefore(srch, header); }
    var sn = $('activeSaleNumber'); if (sn) { park(sn); box.insertBefore(sn, box.firstChild); } // owner 2026-11-28: invoice number is a quiet line above the customer card, not a header button
    var sl = $('btnSaleLabels'); if (sl) { park(sl); header.insertBefore(sl, header.firstChild); } // owner 2026-11-28: stickers right next to the search box
    var invf = document.querySelector('.pos-root .invoice-footer');
    if (invf && !marks.__invf) { var ci = document.createComment('ux-p40:invf'); invf.parentNode.insertBefore(ci, invf); marks.__invf = ci; foot.appendChild(invf); }
    var sel = $('customerSelectedBox'); if (sel) { park(sel); modalBody.appendChild(sel); }
    document.body.classList.add('nova-rail');
    renderHeld(); syncCustomer();
  }
  function leave() {
    if (!on) return; on = false;
    closeModal(false);
    document.querySelectorAll('.nx-rail-add').forEach(function (n) { n.remove(); });
    var add = $('btnAddLoyalty'); if (add) { setAria(add, origAddAria); if (isEn()) add.setAttribute('aria-label', 'Add or change customer'); }
    ['btnAddLoyalty', 'btnNewSale', 'btnClearInvoice'].forEach(function (id) { var b = $(id); if (b) b.removeAttribute('aria-keyshortcuts'); });
    var invf = document.querySelector('.pos-root .invoice-footer');
    if (invf && marks.__invf && marks.__invf.parentNode) { marks.__invf.parentNode.replaceChild(invf, marks.__invf); delete marks.__invf; }
    var srch = document.querySelector('.pos-root .search-container');
    if (srch && marks.__srch && marks.__srch.parentNode) { marks.__srch.parentNode.replaceChild(srch, marks.__srch); delete marks.__srch; }
    ['customerSelectedBox', 'btnSaleLabels', 'activeSaleNumber', 'btnHeldInvoices'].concat(TILE_IDS.slice().reverse(), ['btnAddLoyalty']).forEach(function (id) { unpark($(id)); });
    document.body.classList.remove('nova-rail');
    heldBox.innerHTML = ''; custTop.classList.remove('is-on');
  }
  function apply() { if (mq.matches) enter(); else leave(); }
  apply();
  if (mq.addEventListener) mq.addEventListener('change', apply); else if (mq.addListener) mq.addListener(apply);
  // keep in step with the app: held list re-render, customer attach/detach/refill info, language switch
  function watch() {
    var hl = $('heldInvoiceList'); if (hl) new MutationObserver(renderHeld).observe(hl, { childList: true });
    var sb = $('customerSelectedBox'); if (sb) new MutationObserver(syncCustomer).observe(sb, { attributes: true, attributeFilter: ['style', 'hidden'], childList: true, characterData: true, subtree: true });
    // body class flips for many reasons: rebuild the held rows (and lose a focused «رجّعها») only when the language changed
    new MutationObserver(function () { if (!on) return; var en = isEn(); if (en !== lastEn) { lastEn = en; renderHeld(); } syncCustomer(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { watch(); renderHeld(); syncCustomer(); }); else watch();
  window.addEventListener('load', function () { renderHeld(); syncCustomer(); });
  window.addEventListener('storage', function (e) { if (e.key === HELD_KEY || e.key === null) renderHeld(); if (e.key === null || /credit/.test(e.key || '')) syncCustomer(); });
  window.novaSaleRail = { isOn: function () { return on; }, open: openModal, close: closeModal, refresh: syncCustomer };
})();

/* UX-APPLE1 (owner request 2026-11-29: "Apple-level" sale screen on tablet + computer).
   1) touch tablets: html.nova-touch hides keyboard hints («(F12)», «(Enter)», F-key badges); mouse/keyboard computers keep them.
   2) a new or increased invoice row glows briefly; the grand total ticks when it changes (off with prefers-reduced-motion).
   3) payment quick-cash buttons follow the amount due (exact + the next 4 natural notes), coupon box folds behind «عندك كوبون؟». */
(function () {
  var root = document.documentElement;
  var touchMq = window.matchMedia ? window.matchMedia('(hover: none) and (pointer: coarse)') : null;
  function isTouch() { return !!(touchMq && touchMq.matches); }
  function syncTouch() { root.classList.toggle('nova-touch', isTouch()); stripHints(); }
  var HINT_RX = /\s*\((?:F\d{1,2}(?:\s*\/\s*(?:F\d{1,2}|Enter))*|Enter|Esc)\)\s*$/;
  // The language overlay owns button text and puts it back if edited, so the text is never changed:
  // a touch label without the hint goes in data-nova-tl and CSS shows it instead (html.nova-touch only).
  function stripHints() {
    // AUDIT-29N: the payment window always shows the clean label (the key goes in data-nova-key as a small badge)
    var touch = root.classList.contains('nova-touch');
    var els = document.querySelectorAll(touch ? 'button, .pay-method-btn span' : '#checkoutModal button, #checkoutModal .pay-method-btn span');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], txt = '';
      var km = null;
      for (var jj = 0; jj < el.childNodes.length; jj++) if (el.childNodes[jj].nodeType === 3 && (km = HINT_RX.exec(el.childNodes[jj].nodeValue.trim()))) break;
      if (km) { var key = km[0].replace(/[()\s]/g, ''); if (el.getAttribute('data-nova-key') !== key) el.setAttribute('data-nova-key', key); }
      for (var j = 0; j < el.childNodes.length; j++) if (el.childNodes[j].nodeType === 3) txt += el.childNodes[j].nodeValue;
      txt = txt.trim();
      var tl = HINT_RX.test(txt) ? txt.replace(HINT_RX, '') : '';
      if (tl && el.children.length === 0) {
        if (el.getAttribute('data-nova-tl') !== tl) { if (!el.style.getPropertyValue('--nova-tl-fs')) el.style.setProperty('--nova-tl-fs', getComputedStyle(el).fontSize); if (!el.hasAttribute('data-nova-tl')) el.setAttribute('data-nova-tl-fs0', el.style.getPropertyValue('font-size')); el.setAttribute('data-nova-tl', tl); el.style.setProperty('font-size', '0', 'important'); }
        var aBtn = el.tagName === 'BUTTON' ? el : (el.closest && el.closest('button'));
        if (aBtn && !aBtn.getAttribute('aria-label')) aBtn.setAttribute('aria-label', tl);
      } else if (el.hasAttribute('data-nova-tl')) { el.removeAttribute('data-nova-tl'); el.style.removeProperty('font-size'); var f0 = el.getAttribute('data-nova-tl-fs0'); if (f0) el.style.fontSize = f0; el.removeAttribute('data-nova-tl-fs0'); }
    }
    var wb = document.querySelector('#checkoutModal .pay-method-btn[data-method="wallet"]');
    if (wb) wb.setAttribute('aria-label', root.dir === 'ltr' ? 'Wallet' : 'محفظة');
  }

  var NOTES = [5, 10, 20, 50, 100, 200, 500, 1000];
  function money(t) { var v = parseFloat(String(t || '').replace(/[^\d.]/g, '')); return isFinite(v) ? v : 0; }
  function syncQuickCash() {
    var dueEl = document.getElementById('modalAmountDue');
    var btns = document.querySelectorAll('#cashDetailsBox .quick-cash-btn:not([data-val="exact"])');
    if (!dueEl || !btns.length) return;
    var due = money(dueEl.textContent), seen = {}, list = [];
    var add = function (v) { if (v > due && !seen[v]) { seen[v] = 1; list.push(v); } };
    [5, 10, 50, 100, 500, 1000].forEach(function (s) { add(Math.ceil((due + 0.001) / s) * s); }); // round up to the next 5 / 10 / 50 ...
    NOTES.forEach(function (n) { if (n >= 20) add(n); }); // or one single note
    list.sort(function (a, b) { return a - b; });
    for (var k = 0; k < btns.length; k++) {
      var val = list[k] || (list.length ? list[list.length - 1] * (k + 1) : 0);
      if (btns[k].getAttribute('data-val') !== String(val)) { btns[k].setAttribute('data-val', String(val)); btns[k].textContent = String(val); }
    }
  }

  function syncCoupon() {
    var box = document.getElementById('novaCouponBox');
    if (!box) return;
    var tg = document.getElementById('novaCouponToggle');
    if (!tg) {
      tg = document.createElement('button'); tg.type = 'button'; tg.id = 'novaCouponToggle'; tg.className = 'nova-coupon-toggle';
      tg.textContent = document.body.classList.contains('lang-en') ? 'Have a coupon?' : 'عندك كوبون؟';
      tg.addEventListener('click', function () { box.classList.remove('nova-cp-folded'); var inp = document.getElementById('novaCouponInput'); if (inp) inp.focus(); });
      box.parentNode.insertBefore(tg, box);
    }
    var inp = document.getElementById('novaCouponInput');
    var hasCode = !!(inp && inp.value.trim());
    var modal = document.getElementById('checkoutModal');
    if (modal && modal.classList.contains('active') && !modal.__novaCpOpened) { modal.__novaCpOpened = true; if (!hasCode) box.classList.add('nova-cp-folded'); }
    if (modal && !modal.classList.contains('active')) modal.__novaCpOpened = false;
    if (hasCode) box.classList.remove('nova-cp-folded');
    tg.hidden = box.hidden || !box.classList.contains('nova-cp-folded');
  }

  // quiet «tick» on add (Web Audio, no file); off when localStorage nova-rx-add-sound = '0' (sale settings card)
  var actx = null;
  function addTick() {
    try {
      if (localStorage.getItem('nova-rx-add-sound') === '0') return;
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      actx = actx || new AC(); if (actx.state === 'suspended') actx.resume();
      var t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(1760, t); o.frequency.exponentialRampToValueAtTime(1320, t + 0.05);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.08);
    } catch (_) {}
  }
  window.novaAddTick = addTick;
  // UX-STD perf: building the audio engine took ~0.3 s inside the FIRST scan of the day. It is built while the app is idle
  // (it stays suspended until the first key or click, which resumes it), so the first item is added as fast as the rest.
  try { (window.requestIdleCallback || function (f) { setTimeout(f, 3000); })(function () { try { if (localStorage.getItem('nova-rx-add-sound') === '0') return; var AC = window.AudioContext || window.webkitAudioContext; if (AC && !actx) actx = new AC(); } catch (_) {} }, { timeout: 5000 }); addEventListener('pointerdown', function r() { try { if (actx && actx.state === 'suspended') actx.resume(); } catch (_) {} }, { capture: true, once: true }); } catch (_) {}
  var lastQty = null, lastTotal = null;
  function rowQty() {
    var m = {}, ins = document.querySelectorAll('#invoiceTableBody .qty-input[data-id]');
    for (var i = 0; i < ins.length; i++) m[ins[i].getAttribute('data-id')] = parseFloat(ins[i].value) || 0;
    return m;
  }
  function flashRows() {
    var now = rowQty(), ticked = false;
    if (lastQty) {
      var ins = document.querySelectorAll('#invoiceTableBody .qty-input[data-id]');
      for (var i = 0; i < ins.length; i++) {
        var id = ins[i].getAttribute('data-id');
        if (!(id in lastQty) || now[id] > lastQty[id]) {
          var tr = ins[i].closest('tr'); if (!tr) continue;
          if (tr.classList.contains('nova-row-new')) { tr.classList.remove('nova-row-new'); void tr.offsetWidth; }
          tr.classList.add('nova-row-new');
          ticked = true;
        }
      }
    }
    lastQty = now;
    if (ticked) addTick();
  }
  function tickTotal() {
    var el = document.getElementById('displayGrandTotal'); if (!el) return;
    var t = el.textContent;
    if (lastTotal !== null && t !== lastTotal) {
      if (el.classList.contains('nova-total-tick')) { el.classList.remove('nova-total-tick'); void el.offsetWidth; }
      el.classList.add('nova-total-tick');
    }
    lastTotal = t;
  }

  var queued = false;
  function run() {
    queued = false;
    var ap = document.body && document.body.dataset ? document.body.dataset.activePage : '';
    var cm = document.getElementById('checkoutModal');
    if (ap && ap !== 'sale' && !(cm && cm.classList.contains('active'))) {
      if (root.classList.contains('nova-touch')) stripHints();
      return;
    }
    stripHints(); syncQuickCash(); syncCoupon(); flashRows(); tickTotal();
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(run); } }
  function init() {
    syncTouch();
    if (touchMq) { if (touchMq.addEventListener) touchMq.addEventListener('change', syncTouch); else if (touchMq.addListener) touchMq.addListener(syncTouch); }
    lastQty = rowQty();
    var gt = document.getElementById('displayGrandTotal'); lastTotal = gt ? gt.textContent : null;
    if (window.MutationObserver) new MutationObserver(queue).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden'] });
    run();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* UX-APPLE1 success card after a sale (replaces the small «تم حفظ الفاتورة» toast): check mark, invoice number,
   big change due when cash was over the total, «الإيصال» reopens the receipt; never takes focus, leaves after 5 s or on tap. */
(function () {
  var timer = null;
  function en() { return document.body.classList.contains('lang-en'); }
  function fmt(v) { return (Math.round((Number(v) || 0) * 100) / 100).toFixed(2); }
  window.novaSaleDone = function (sale) {
    if (!sale) return;
    /* SALE-APPLE (owner 2026-12-08): one message after a sale — the card replaces «الفاتورة الجديدة جاهزة» whichever came first */
    window.__novaSaleDoneAt = Date.now();
    var tc = document.getElementById('toastContainer');
    if (tc) [].slice.call(tc.children).forEach(function (t) { if (/الفاتورة الجديدة جاهزة|New sale ready/.test(t.textContent || '')) t.remove(); });
    if (tc && !tc.__nsdObs && window.MutationObserver) { tc.__nsdObs = 1; new MutationObserver(function (m) { if (Date.now() - (window.__novaSaleDoneAt || 0) > 800 && m.some(function (r) { return r.addedNodes.length; })) hide(); }).observe(tc, { childList: true }); } /* a later message never sits under the card */
    var card = document.getElementById('novaSaleDone');
    if (!card) {
      card = document.createElement('div'); card.id = 'novaSaleDone'; card.setAttribute('role', 'status'); card.setAttribute('aria-live', 'polite');
      document.body.appendChild(card);
      card.addEventListener('click', function (e) {
        var b = e.target.closest('[data-act]');
        if (b && b.getAttribute('data-act') === 'receipt' && window.novaReceipt && card.__sale) window.novaReceipt.reopenSale(card.__sale, { copy: false });
        hide();
      });
    }
    card.__sale = sale;
    var change = Number(sale.change) || 0;
    card.innerHTML =
      '<span class="nsd-check" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>' +
      '<span class="nsd-text"><b>' + (en() ? 'Sale done' : 'تم البيع') + '</b><small dir="ltr">' + String(sale.number || '').replace(/[<>&]/g, '') + '</small></span>' +
      (change > 0.004 ? '<span class="nsd-change"><small>' + (en() ? 'Change due' : 'الباقي للعميل') + '</small><b>' + fmt(change) + ' ' + (en() ? 'EGP' : 'ج.م') + '</b></span>' : '') +
      '<button type="button" class="nsd-btn" data-act="receipt">' + (en() ? 'Receipt' : 'الإيصال') + '</button>';
    card.classList.remove('show'); void card.offsetWidth; card.classList.add('show');
    clearTimeout(timer); timer = setTimeout(hide, 5000);
  };
  function hide() { var c = document.getElementById('novaSaleDone'); if (c) c.classList.remove('show'); clearTimeout(timer); }
})();
/* AUDIT-29N top bar order: page tabs on one side, all the tools (WhatsApp, live status, theme, refresh, settings) gathered in one group on the other, the brand alone above the rail */
(function () {
  'use strict';
  var mq = window.matchMedia ? window.matchMedia('(max-width: 780px)') : null;
  function arrange() {
    var nav = document.querySelector('.nova-nav-row .nova-nav');
    var brand = document.querySelector('.nova-nav-row .nova-nav-brand');
    var tools = document.querySelector('.nova-nav-row .pharmacy-banner-right');
    if (!nav || !tools) return false;
    var gear = document.querySelector('.nova-nav-row .nova-tab-gear');
    if (mq && mq.matches) {
      if (brand && tools.parentElement !== brand) { tools.classList.remove('nova-top-tools'); brand.appendChild(tools); }
      if (gear && gear.parentElement !== nav) nav.appendChild(gear);
    } else {
      if (tools.parentElement !== nav) { tools.classList.add('nova-top-tools'); nav.appendChild(tools); }
      if (gear && gear.parentElement !== tools) tools.appendChild(gear);
    }
    return true;
  }
  if (!arrange()) {
    var n = 0, t = setInterval(function () { if (arrange() || ++n > 40) clearInterval(t); }, 250);
  }
  if (mq) {
    if (mq.addEventListener) mq.addEventListener('change', arrange);
    else if (mq.addListener) mq.addListener(arrange);
  }
  if (window.MutationObserver) {
    var row = document.querySelector('.nova-nav-row');
    if (row) new MutationObserver(function () { arrange(); }).observe(row, { childList: true, subtree: true });
  }
})();

/* SHIFT-CLOCK (owner 2026-11-29): «الوردية» left the top bar; on the sale screen it is this small clock next to ⋯ — how long the shift has been open (green) or
   «مقفولة» (grey) at a glance; a tap opens «الوردية». */
(function () {
  'use strict';
  var ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  function en() { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } }
  function state() {
    try {
      var st = JSON.parse(localStorage.getItem('nova-rx-shift-v1') || '{}') || {}, at = Number(st.openedAt);
      if (!(at > 0) || Number(st.closedAt) >= at) return null;
      var m = Math.max(0, Math.floor((Date.now() - at) / 60000));
      var d = new Date(at);
      return { txt: Math.floor(m / 60) + ':' + ('0' + (m % 60)).slice(-2), from: ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) };
    } catch (e) { return null; }
  }
  function render() {
    var s = state();
    var tip = s ? (en() ? 'Shift open since ' : 'الوردية مفتوحة من ') + s.from : (en() ? 'Shift is closed — tap to open it' : 'الوردية مقفولة — افتحها');
    /* TOPBAR-1 (owner 2026-12-06): «مقفولة» left the top bar; the «الوردية» tab carries the state as a dot (CSS) + its tip.
       Done first, so the dot does not depend on the sale header being in the page (review: Torvalds) */
    var tab = document.querySelector('.nova-nav .nova-tab[data-page="shift"]');
    if (tab) {
      var st = s ? 'open' : 'closed';
      if (tab.getAttribute('data-shift') !== st) tab.setAttribute('data-shift', st);
      if (tab.title !== tip) tab.title = tip;
    }
    /* SALE-CLEAN (owner 2026-12-07): «الوردية» left the top bar (wide screens, 525 CSS) for الحسابات; a closed shift shows one
       orange line in the sale rail that opens it. Nothing when the shift is open or the role may not open it. */
    var box = document.querySelector('.customer-sidebar .nova-rail-box'), note = document.getElementById('nxShiftNote');
    if (box) {
      if (!note) {
        note = document.createElement('button'); note.type = 'button'; note.id = 'nxShiftNote'; note.className = 'nx-shift-note';
        note.addEventListener('click', function () { var t = document.querySelector('.nova-nav .nova-tab[data-page="shift"]'); if (t) t.click(); });
        var cust = box.querySelector('.nova-rail-cust'); box.insertBefore(note, cust ? cust.nextSibling : box.firstChild);
      }
      var txt = en() ? 'Shift is closed — open it' : 'الوردية مقفولة — افتحها', hide = !!s || !tab || tab.hidden;
      if (note.textContent !== txt) note.textContent = txt;
      if (note.hidden !== hide) note.hidden = hide;
      payShift(); /* review (Torvalds #10): the pay-window line follows the shift state, not only the window opening */
    }
    var wrap = document.querySelector('.nova-more-wrap'); if (!wrap || !wrap.parentNode) return;
    var b = document.getElementById('novaShiftClock');
    if (!b) {
      b = document.createElement('button');
      b.type = 'button'; b.id = 'novaShiftClock'; b.className = 'btn nova-shift-clock'; b.innerHTML = ICON;
      b.addEventListener('click', function () { var t = document.querySelector('.nova-tab[data-page="shift"]'); if (t) t.click(); });
    }
    if (b.nextSibling !== wrap) wrap.parentNode.insertBefore(b, wrap);
    var label = s ? s.txt : (en() ? 'Closed' : 'مقفولة');
    if (b.getAttribute('data-time') !== label) b.setAttribute('data-time', label);
    var op = s ? '1' : '0'; if (b.getAttribute('data-open') !== op) b.setAttribute('data-open', op);
    if (b.title !== tip) { b.title = tip; b.setAttribute('aria-label', tip); }
  }
  /* SALE-APPLE (owner 2026-12-08): selling with the shift closed stays allowed (unchanged), but the pay window says so at the
     moment of the sale, with one tap to open the shift — the rail note alone was easy to miss. */
  function payShift() {
    var m = document.getElementById('checkoutModal'); if (!m) return;
    var body = m.querySelector('.modal-body'), note = document.getElementById('nxShiftNote'), w = document.getElementById('nxPayShift');
    var closed = !!(note && !note.hidden), act = m.classList.contains('active');
    if (!w && body) {
      w = document.createElement('div'); w.id = 'nxPayShift'; w.className = 'nx-pay-shift'; w.setAttribute('role', 'status');
      w.innerHTML = '<span></span><button type="button"></button>';
      w.querySelector('button').addEventListener('click', function () { var x = document.getElementById('btnCloseCheckout'); if (x) x.click(); var t = document.querySelector('.nova-nav .nova-tab[data-page="shift"]'); if (t) t.click(); });
      body.insertBefore(w, body.firstChild);
    }
    /* PAY-CALM review: on wide screens the methods row follows «المبلغ المستلم» in the DOM too, so Tab goes in the order you see */
    if (body && act) { var cash = document.getElementById('cashDetailsBox'), mg = body.querySelector('.pay-methods-grid'), row = mg && mg.parentNode, wide = !!(window.matchMedia && window.matchMedia('(min-width:1000px)').matches);
      if (row && cash && row.parentNode === body) { if (wide && cash.nextElementSibling !== row) body.insertBefore(row, cash.nextSibling); else if (!wide && row.nextElementSibling && row.nextElementSibling.id !== 'walletDetailsBox' && document.getElementById('walletDetailsBox')) body.insertBefore(row, document.getElementById('walletDetailsBox')); } }
    if (!w) return;
    w.querySelector('span').textContent = en() ? 'The shift is closed' : 'الوردية مقفولة';
    w.querySelector('button').textContent = en() ? 'Open shift' : 'افتح الوردية';
    w.hidden = !(closed && act);
  }
  function init() {
    render(); setInterval(render, 15000); window.__nxClk = render; // UX2 1212: app/605 redraws it the moment the shift opens or closes
    var cm = document.getElementById('checkoutModal');
    if (cm && window.MutationObserver) new MutationObserver(payShift).observe(cm, { attributes: true, attributeFilter: ['class'] });
    /* PAY-CALM (owner 2026-12-08): «الباقي» shows only when the cash received is more than the total */
    var chg = document.getElementById('displayChangeDue'), box = document.getElementById('cashDetailsBox');
    if (chg && box && window.MutationObserver) {
      var syncChange = function () { var v = parseFloat(String(chg.textContent || '').replace(/[^0-9.-]/g, '')); box.classList.toggle('nx-no-change', !(v > 0.004)); };
      new MutationObserver(syncChange).observe(chg, { childList: true, characterData: true, subtree: true }); syncChange();
    }
    window.addEventListener('storage', render);
    window.addEventListener('nova-nav-roles', render); /* review #4: the closed-shift note follows the role */
    document.addEventListener('visibilitychange', function () { if (!document.hidden) render(); });
    document.addEventListener('click', function () { setTimeout(render, 400); }, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* SALE-ALIGN (owner 2026-11-29): «العملاء والمديونيات» moves into the «⋯» menu on desktop/tablet so the sale search bar
   gets closer to the purchases one; the original button stays in the DOM (hidden by CSS) and the menu item clicks it. */
(function () {
  function init() {
    var menu = document.getElementById('novaSaleMoreMenu'), btn = document.getElementById('btnSaleCustomers');
    if (!menu || !btn || document.getElementById('novaMoreCustomers')) return;
    var it = document.createElement('button');
    it.type = 'button'; it.id = 'novaMoreCustomers'; it.className = 'nova-more-item nova-more-customers';
    it.innerHTML = btn.querySelector('svg') ? btn.querySelector('svg').outerHTML : '';
    it.appendChild(document.createTextNode(btn.getAttribute('title') || 'العملاء والمديونيات'));
    it.addEventListener('click', function () { btn.click(); });
    menu.insertBefore(it, menu.firstChild);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
