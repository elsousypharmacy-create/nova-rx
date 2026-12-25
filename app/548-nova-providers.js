/* AUDIT-03: data providers for screens built on the logic modules (written by Claude; screens are reviewed Gemini drafts).
   window.__novaSupplierProvider → app/550-supplier-accounts-ui.js (suppliers, current user, approver check, cash out).
   window.novaCashOut → cash leaving the drawer (supplier payments / expenses); the shift close subtracts it (app/130). */
(function () {
  'use strict';
  var SUP_KEY = 'nova-rx-suppliers-v1', CASH_KEY = 'nova-rx-cash-out-v1';
  var read = function (k) { try { var v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  var write = function (k, v) { localStorage.setItem(k, JSON.stringify(v)); };
  var norm = function (s) { return String(s == null ? '' : s).trim(); };
  var err = function (code) { var e = new Error(code); e.code = code; return e; };
  var rid = function (p) { return p + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); };

  window.novaCashOut = {
    list: function () { return read(CASH_KEY); },
    /* R118: a payment / expense taken back in one press removes ITS OWN drawer line (nothing else); the activity log keeps both the entry and the reversal */
    remove: function (id) { var all = read(CASH_KEY), n = all.length; all = all.filter(function (x) { return !x || x.id !== id; }); if (all.length === n) return false; write(CASH_KEY, all); try { window.dispatchEvent(new StorageEvent('storage', { key: CASH_KEY })); } catch (e) { /* kept */ } return true; },
    add: function (amount, note, by, kind) {
      var n = Math.round(Number(amount) * 100) / 100;
      if (!Number.isFinite(n) || !(n > 0)) throw err('bad-amount');
      var nt = norm(note).slice(0, 200);
      var k = (kind === 'supplier' || kind === 'expense') ? kind : (/^(سداد مورد|Supplier payment)/.test(nt) ? 'supplier' : 'expense');
      var all = read(CASH_KEY);
      var entry = { id: rid('co'), at: Date.now(), amount: n, note: nt, by: norm(by), kind: k };
      all.push(entry);
      write(CASH_KEY, all);   // never truncate: older periods' shift reports depend on it
      this.lastId = entry.id;
      // the shift close on the reports page computed its expected drawer at render: re-render so it includes this cash-out
      setTimeout(function () { if (/^tool:/.test(document.body.dataset.novaView || '')) return; /* 2026-12-01: inside a tool (supplier payment / expense) stay put — the reports page renders fresh when opened */ var tab = document.querySelector('.nova-tab.active[data-page="reports"],.nova-tab.active[data-page="shift"],.nova-hostmark.active[data-page="reports"]'); if (tab) tab.click(); }, 0);
      return n;
    }
  };

  var auth = function () { var a = window.novaAuth; return a && typeof a.hasAccounts === 'function' && a.hasAccounts() ? a : null; };

  var noSup = function (n) { return /^\s*(?:—|–|-|بدون مورد.*|من غير مورد.*|لسه من غير مورد.*|مورد غير (?:محدد|معروف|معين)|غير محدد|no supplier|unassigned)\s*$/i.test(String(n == null ? '' : n)); };
  window.__novaSupplierProvider = {
    suppliers: function () { return read(SUP_KEY).filter(function (s) { return s && !noSup(s.name); }).map(function (s) { return { id: s.id, name: s.name, phone: s.phone || '' }; }); }, /* R107: «no supplier» wording is a state of an order line, never a supplier — no account, no card, no count */
    addSupplier: function (o) {
      var name = norm(o && o.name), phone = norm(o && o.phone);
      if (!name) throw err('missing-supplier');
      if (noSup(name)) throw err('missing-supplier');
      var all = read(SUP_KEY);
      if (all.some(function (s) { return norm(s.name).toLowerCase() === name.toLowerCase(); })) throw err('duplicate-supplier');
      var s = { id: rid('sup'), name: name.slice(0, 80), phone: phone.slice(0, 20) };
      all.push(s); write(SUP_KEY, all);
      return { id: s.id, name: s.name };
    },
    renameSupplier: function (id, name) {
      name = norm(name); if (!name) throw err('missing-supplier');
      var all = read(SUP_KEY), hit = false;
      all.forEach(function (s) { if (String(s.id) === String(id)) { s.name = name.slice(0, 80); hit = true; } });
      if (!hit) throw err('unknown-supplier');
      write(SUP_KEY, all);
    },
    /* the signed-in account; without accounts on this device there is nobody to approve, so expenses stay disabled */
    currentUser: function () { var A = auth(); var me = A && A.current(); return me ? { id: me.id, name: me.name, role: me.role } : null; },
    /* Q21-2g: with no accounts on this device the one user is the owner (small drawer expenses only; approvals still need accounts) */
    deviceOwner: function () { var A = auth(); return A ? null : { id: 'device-owner', name: 'صاحب الجهاز', role: 'owner' }; },
    verifyApprover: function (name, password) {
      var A = auth();
      if (!A || typeof A.verifyAccount !== 'function') return Promise.resolve(null);
      return A.verifyAccount(name, password).then(function (v) { return v && (v.role === 'manager' || v.role === 'owner') ? v : null; });
    },
    cashOut: function (amount, note, kind) { var me = this.currentUser(); window.novaCashOut.add(amount, note, me ? me.name : '', kind); }
  };

  /* RCV01 lazy screens: index.html lists the supplier accounts / supplier returns code as
     <link rel="prefetch" as="script" data-nova-lazy href=...> — the browser downloads it in the background (and the service
     worker keeps it for offline use) but nothing runs at startup, so the sale screen opens lighter. It runs, in order, when
     the reports / receiving / products / customers page opens, or once the app is idle a few seconds after loading. */
  var lazyPromise = null;
  /* startup diet CSS: styles used only by lazy screens (sticker studio 180/200, WA KPI 320, setup 450, receiving 480,
     supplier-lookup.css) are prefetch links; each becomes a stylesheet right beside its link (same cascade order) and
     the lazy scripts run only after they loaded, failed, or 4 s passed (offline) — no unstyled flash. */
  function loadLazyCss() {
    return Promise.all([].slice.call(document.querySelectorAll('link[rel="prefetch"][as="style"][data-nova-lazy-css]')).map(function (l) {
      return new Promise(function (ok) {
        var done = false, timer = 0, el = document.createElement('link');
        var finish = function (v) { if (done) return; done = true; clearTimeout(timer); ok(v); };
        el.rel = 'stylesheet';
        el.href = l.getAttribute('href');
        el.setAttribute('data-nova-lazy-css-loaded', '1');
        if (l.id) { el.id = l.id; l.removeAttribute('id'); }
        el.onload = function () { finish(true); };
        el.onerror = function () { finish(false); };
        l.parentNode.insertBefore(el, l.nextSibling);
        timer = setTimeout(function () { finish(false); }, 4000);
      });
    }));
  }
  function loadLazy() {
    if (lazyPromise) return lazyPromise;
    lazyPromise = loadLazyCss().then(function () {
      var links = [].slice.call(document.querySelectorAll('link[rel="prefetch"][as="script"][data-nova-lazy]'));
      return Promise.all(links.map(function (l) {
        return new Promise(function (ok) {
          var s = document.createElement('script');
          s.src = l.getAttribute('href');
          s.async = false;             // dynamic scripts with async=false run in insertion order
          s.onload = function () { ok(true); };
          s.onerror = function () { ok(false); };
          document.body.appendChild(s);
        });
      }));
    });
    return lazyPromise;
  }
  var LAZY_PAGES = { reports: 1, receiving: 1, products: 1, customers: 1, invoices: 1, settings: 1, inbox: 1, wa: 1, tools: 1, shift: 1 };
  var inboxOpenPending = false;
  if (!window.NovaOpenInbox) {
    window.NovaOpenInbox = function () {
      if (inboxOpenPending) return true;
      inboxOpenPending = true;
      loadLazy().then(function () {
        inboxOpenPending = false;
        if (window.NovaOpenInbox && !window.NovaOpenInbox._stub) window.NovaOpenInbox();
      }, function () { inboxOpenPending = false; });
      return true;
    };
    window.NovaOpenInbox._stub = true;
  }
  if (!window.novaReceiving) {
    window.novaReceiving = {
      _stub: true,
      render: function (v) { var onRcv = document.body.dataset.activePage === 'receiving'; if (v) v.innerHTML = '<p style="padding:24px">جاري تحميل صفحة الاستلام…</p>'; loadLazy().then(function () { if (onRcv && document.body.dataset.activePage !== 'receiving') return; if (window.novaReceiving && !window.novaReceiving._stub && (!v || !v.querySelector('.rcv'))) window.novaReceiving.render(v); }, function () { if (v && (!onRcv || document.body.dataset.activePage === 'receiving')) v.innerHTML = '<p style="padding:24px">تعذر تحميل صفحة الاستلام</p>'; }); },
      open: function (p) { loadLazy().then(function () { if (window.novaReceiving && !window.novaReceiving._stub) window.novaReceiving.open(p); }, function () {}); },
      openOrder: function (id) { loadLazy().then(function () { if (window.novaReceiving && !window.novaReceiving._stub) window.novaReceiving.openOrder(id); }, function () {}); }
    };
  }
  /* /#wa (a click on a new-message notification, UX406): run the lazy WhatsApp code right away so the conversations button
     answers at once. app/130 rewrites the hash to #sale while the page is still parsing, so read the launch URL from the
     navigation entry. (app/130 then opens the inbox on load: tests/ux/wa-app-mode.mjs, lazy-inbox.mjs.) */
  var bootWa = false;
  try { var navE = performance.getEntriesByType && performance.getEntriesByType('navigation')[0]; bootWa = !!navE && /#wa(?:[&?]|$)/.test(String(navE.name || '')); } catch (e) {}
  function isWaApp() {
    var path = String(location.pathname || '').replace(/\/+$/, '') || '/';
    return path === '/whatsapp' || path === '/wa' || /(?:^|[?&])app=whatsapp(?:&|$)/.test(String(location.search || ''));
  }
  function lazyPageOpen() {
    var a = document.querySelector('.nova-tab.active[data-page]');
    var p = (document.body && document.body.dataset.activePage) || (a && a.getAttribute('data-page')) || '';
    var h = String(location.hash || '').replace(/^#/, '').split(/[&?]/)[0];
    return !!(LAZY_PAGES[p] || LAZY_PAGES[h] || bootWa || isWaApp());
  }
  function checkLazy() { if (!lazyPromise && lazyPageOpen()) loadLazy(); }
  window.novaLazy = { load: loadLazy };
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('#novaAiLaunch, #btnSaleLabels');
    if (t && !t.onclick) {
      var p = document.getElementById('novaLabelsPanel');
      if (p) p.classList.add('open');
      loadLazy();
      return;
    }
    if (!window.novaItemCard && e.target && e.target.closest && !e.target.closest('button,input,select,a')) {
      var row = e.target.closest('.nova-prod-panel tr.nova-row-focus');
      var bar = row && row.querySelector('td.pc-bar');
      if (bar) loadLazy().then(function () { if (window.novaItemCard) window.novaItemCard.open(bar.textContent.trim()); });
    }
  });
  window.addEventListener('nova:invoice-completed', function (e) {
    if (window.__nova190Ready || !e.detail) return;
    window.__nova190LastInv = e.detail;
    try { var q = JSON.parse(localStorage.getItem('nova.label.invoices.v1') || '[]'); if (!Array.isArray(q)) q = []; q.unshift(e.detail); localStorage.setItem('nova.label.invoices.v1', JSON.stringify(q.slice(0, 40))); } catch (_) {}
  });
  (function (p, mo) {
    if (p) (mo = new MutationObserver(function () { if (p.classList.contains('open') && !window.__nova190Ready) { mo.disconnect(); loadLazy(); } })).observe(p, { attributes: true, attributeFilter: ['class'] });
  })(document.getElementById('novaLabelsPanel'));
  /* WA-PREWARM (owner 2026-12-01): hovering or touching the WhatsApp icon starts the download before the click lands */
  ['pointerover', 'pointerdown', 'focusin'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (!lazyPromise && e.target && e.target.closest) { var tb; if (e.target.closest('#novaWaBtn')) loadLazy(); else if (e.target.closest('#btnCheckout,#btnOpenCheckout')) loadLazy(); else if ((tb = e.target.closest('.nova-tab[data-page]')) && LAZY_PAGES[tb.getAttribute('data-page')]) loadLazy(); } }, { capture: true, passive: true }); });
  document.addEventListener('keydown', function (e) { if (!lazyPromise && e.key === 'F9') loadLazy(); }, true);
  window.addEventListener('hashchange', checkLazy);
  document.addEventListener('click', function (e) { var t = e.target && e.target.closest && e.target.closest('.nova-tab[data-page]'); if (t && LAZY_PAGES[t.getAttribute('data-page')]) loadLazy(); }, true);
  function boot() {
    checkLazy();
    if (document.body && window.MutationObserver) {
      var mo = new MutationObserver(function () { if (lazyPromise) { mo.disconnect(); return; } checkLazy(); });
      mo.observe(document.body, { attributes: true, attributeFilter: ['data-active-page'] });
    }
    var g = document.querySelector('link[data-nx-guard]'); if (g) setTimeout(function () { document.head.appendChild(document.createElement('script')).src = g.href; }, 300); /* R131: the old-build guard loads alone and early */
    var idle = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 1); })(function () { loadLazy(); }, { timeout: 1800 }); };
    if (document.readyState === 'complete') setTimeout(idle, 1800);
    else window.addEventListener('load', function () { setTimeout(idle, 1800); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
