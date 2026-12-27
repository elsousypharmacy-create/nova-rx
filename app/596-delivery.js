/* DLV-02 «التوصيل» (owner 2026-11-30): the pharmacy side of NOVA Delivery.
   - checkout: a «توصيل» switch; the finished invoice becomes ONE delivery job on the server (idempotent on the invoice id, queued
     on this device while the server is unreachable, retried later)
   - a «التوصيل» page in the sale frame: right column = today's numbers, status filters, drivers with their cash custody;
     main = the orders with the next step for each (جاهز / تعيين طيار / إلغاء / رجع الصيدلية)
   Server: /api/v1/dlv/* (backend/src/delivery-trips.js) on nova-rx-api production (DLV-03), or the same origin on the local
   delivery server tools/delivery-dev-server.mjs (port 8780). The driver app is served by that server at /delivery/. */
(function () {
  'use strict';
  // DLV-03 (owner 2026-11-30 «اتعامل و ارفعه»): on everywhere by default; localStorage nova.delivery.on=0 hides it on one device.
  var on = function () { try { return localStorage.getItem('nova.delivery.on') !== '0'; } catch (e) { return true; } };
  if (!on()) return;
  var en = function () { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } };
  var T = function (a, e) { return en() ? e : a; };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (p) { return ((Number(p) || 0) / 100).toFixed(2) + ' ' + T('ج.م', 'EGP'); };
  // server: nova.delivery.api override > the local delivery dev server (same origin) > novaBackend.url when the device link is on > production
  var PROD = 'https://nova-rx-api.elsousypharmacy.workers.dev';
  var BASE = function () {
    var b = '';
    try { b = localStorage.getItem('nova.delivery.api') || ''; if (!b && localStorage.getItem('novaBackend.enabled') === 'true') b = localStorage.getItem('novaBackend.url') || ''; } catch (e) {}
    if (b && !/^https:\/\/[^\s/]+/i.test(b) && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/i.test(b)) b = '';
    return (b || (location.port === '8780' ? location.origin : PROD)).replace(/\/+$/, '');
  };
  var API = function () { return BASE() + '/api/v1/dlv/'; };
  var local = function () { return location.port === '8780' && BASE() === location.origin; };
  var toast = function (m, k) { if (typeof window.novaToast === 'function') window.novaToast(m, k); };
  /* sign-in: the staff session of nova-rx-api (POST /api/v1/auth/login). The access token lives in sessionStorage; the refresh
     token stays on this device (localStorage nova.dlv.rt) so the cashier is not asked every time the browser opens. The password is
     typed by the user and never stored. */
  var tok = null, RT = 'nova.dlv.rt', DEV = 'nova.dlv.dev', needLogin = false;
  var ss = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); } catch (e) {} return null; };
  var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} return null; };
  var device = function () { var d = ls(DEV); if (!d) { d = 'dlv' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36); ls(DEV, d); } return d; };
  function keep(j) { tok = j.access_token; ss('nova.dlv.token', tok); if (j.refresh_token) ls(RT, j.refresh_token); needLogin = false; return tok; }
  function post(path, body) {
    return fetch(BASE() + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; }); });
  }
  function refresh() {
    var rt = ls(RT); if (!rt) return Promise.resolve(null);
    return post('/api/v1/auth/refresh', { refresh_token: rt }).then(function (r) {
      if (r.status === 200 && r.j.access_token) return keep(r.j);
      if (r.status === 401) ls(RT, null);
      return null;
    }).catch(function () { return null; });
  }
  function token() {
    if (tok) return Promise.resolve(tok);
    tok = ss('nova.dlv.token') || ss('novaBackend.token');
    if (tok) return Promise.resolve(tok);
    if (local()) return fetch('/dev/staff-token', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      tok = j && j.token; if (tok) ss('nova.dlv.token', tok); return tok;
    }).catch(function () { return null; });
    return refresh();
  }
  function login(user, pass) {
    return post('/api/v1/auth/login', { username: user, password: pass, device_id: device(), trust_device: true }).then(function (r) {
      if (r.status === 200 && r.j.access_token) { keep(r.j); return null; }
      return r.j.message_ar || T('اسم المستخدم أو كلمة السر غلط.', 'Wrong username or password.');
    }).catch(function () { return T('مش متوصلين بالسيرفر.', 'Server unreachable.'); });
  }
  function send(method, path, body, t) {
    return fetch(API() + path, { method: method, headers: Object.assign({ 'Content-Type': 'application/json' }, t ? { Authorization: 'Bearer ' + t } : {}), body: body ? JSON.stringify(body) : undefined, cache: 'no-store' })
      .then(function (r) { return r.text().then(function (x) { var j = null; try { j = JSON.parse(x); } catch (e) {} return { status: r.status, j: j || { ok: false, code: 'DLV_OFFLINE' } }; }); });
  }
  function req(method, path, body) {
    return token().then(function (t) {
      // DLV-04: no token is fine (the server lets the NOVA page in without sign-in); the form shows only if the server still says 401
      return send(method, path, body, t).then(function (r) {
        if (r.status !== 401) { needLogin = false; return r; }
        if (!t) { needLogin = true; return r; }
        tok = null; ss('nova.dlv.token', null); // expired access token: one quiet refresh, then ask to sign in
        // DLV-04b (owner 2026-12-01 «شيل الحمايه»): a stale saved sign-in must not bring the form back — when the refresh fails, try
        // once with no token (the server lets the NOVA page in without sign-in); the form shows only if that also says 401
        return refresh().then(function (t2) { if (t2) return send(method, path, body, t2); return send(method, path, body, null).then(function (r2) { needLogin = r2.status === 401; return r2; }); });
      });
    }).catch(function () { return { status: 0, j: { ok: false, code: 'DLV_OFFLINE' } }; });
  }

  /* ---------- invoices -> jobs (outbox) ---------- */
  var OUT = 'nova.dlv.outbox';
  var readOut = function () { try { var v = JSON.parse(localStorage.getItem(OUT) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  var writeOut = function (v) { try { localStorage.setItem(OUT, JSON.stringify(v.slice(-200))); } catch (e) {} };
  var flushing = false;
  function flush() {
    if (flushing) return; var list = readOut().filter(function (x) { return !x.lastError; }); if (!list.length) return; flushing = true;
    var next = function (i) {
      if (i >= list.length) { flushing = false; if (view && !view.hidden) load(); return; }
      req('POST', 'job', list[i]).then(function (r) {
        if (r.status === 400 && r.j && r.j.code === 'DLV_BAD_WINDOW') {
          writeOut(readOut().map(function (x) { return x.invoiceId === list[i].invoiceId ? Object.assign({}, x, { lastError: r.j.message_ar || 'ميعاد التوصيل مرفوض' }) : x; }));
          toast(T('ميعاد التوصيل مرفوض؛ الفاتورة وطلب التوصيل محفوظان للمراجعة.', 'Delivery time rejected; invoice and delivery request kept for review.'), 'error');
          flushing = false; return;
        }
        if (r.status === 200 || r.status === 400 || r.status === 409) writeOut(readOut().filter(function (x) { return x.invoiceId !== list[i].invoiceId; }));
        if (r.status === 0 || r.status >= 500 || r.status === 401) { flushing = false; return; }
        next(i + 1);
      });
    };
    next(0);
  }
  setInterval(flush, 20000); window.addEventListener('online', flush); setTimeout(flush, 1500);

  var wantDelivery = false, sw = null, windowBox = null, windowPolicy = null;
  var windowReady = import('/delivery-window.mjs').then(function (api) { windowPolicy = api; return api; }).catch(function () { return null; });
  function windowError(message) { if (windowBox) windowBox.querySelector('[data-window-error]').textContent = message || ''; }
  function windowForSale() {
    if (!wantDelivery) return { ok: true, window: null };
    var mode = windowBox.querySelector('#novaDlvWhen').value;
    if (mode === 'asap') { windowError(''); return { ok: true, window: null }; }
    if (!windowPolicy) { windowError(T('تعذر التحقق من ميعاد التوصيل. حاول مرة أخرى.', 'Delivery time validation is unavailable. Try again.')); return { ok: false }; }
    try {
      var value = windowPolicy.normalizeDeliveryWindow({ mode: mode, date: windowBox.querySelector('#novaDlvDate').value,
        from: windowBox.querySelector('#novaDlvFrom').value, to: windowBox.querySelector('#novaDlvTo').value });
      windowError(''); return { ok: true, window: value };
    } catch (e) { windowError(windowPolicy.deliveryWindowError(e.code)); return { ok: false }; }
  }
  async function beforeCheckout() {
    if (wantDelivery && windowBox.querySelector('#novaDlvWhen').value !== 'asap') await windowReady;
    return windowForSale().ok;
  }

  function paintSwitch() { if (sw) { sw.setAttribute('aria-pressed', String(wantDelivery)); sw.classList.toggle('on', wantDelivery); } if (windowBox) windowBox.hidden = !wantDelivery; }
  function mountSwitch() {
    var modal = document.getElementById('checkoutModal'); if (!modal || document.getElementById('novaDlvSwitch')) return;
    var body = modal.querySelector('.modal-body'); if (!body) return;
    sw = document.createElement('button'); sw.type = 'button'; sw.id = 'novaDlvSwitch'; sw.className = 'nova-dlv-switch';
    sw.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/></svg><span></span><i aria-hidden="true"></i>';
    sw.querySelector('span').textContent = T('توصيل للعميل', 'Home delivery');
    sw.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.stopPropagation(); }); /* PAY-CALM review: Enter on the switch toggles it only, it does not also confirm the sale */
    sw.addEventListener('click', function () {
      if (!wantDelivery && !window.novaAttachedCustomer) { toast(T('اختار العميل الأول علشان نعرف العنوان والتليفون.', 'Pick the customer first (address and phone).'), 'error'); }
      wantDelivery = !wantDelivery; paintSwitch();
      if (wantDelivery && windowBox && windowBox.scrollIntoView) windowBox.scrollIntoView({ block: 'nearest' }); /* review (Hamilton #9): the time field below the switch stays in view on short windows */
    });
    windowBox = document.createElement('div'); windowBox.hidden = true;
    windowBox.innerHTML = '<label for="novaDlvWhen">' + T('ميعاد التوصيل', 'Delivery time') + '</label>' +
      '<select id="novaDlvWhen"><option value="asap">' + T('في أسرع وقت', 'As soon as possible') + '</option><option value="window">' + T('اختيار يوم وفترة', 'Choose day and window') + '</option></select>' +
      '<div id="novaDlvWindowFields" hidden><label for="novaDlvDate">' + T('اليوم', 'Day') + '</label><input id="novaDlvDate" type="date">' +
      '<label for="novaDlvFrom">' + T('من', 'From') + '</label><input id="novaDlvFrom" type="time">' +
      '<label for="novaDlvTo">' + T('إلى', 'To') + '</label><input id="novaDlvTo" type="time"><small>' + T('بتوقيت القاهرة', 'Cairo time — Africa/Cairo') + '</small></div>' +
      '<p data-window-error role="alert"></p>';
    windowBox.querySelector('#novaDlvWhen').addEventListener('change', function () {
      windowBox.querySelector('#novaDlvWindowFields').hidden = this.value !== 'window'; windowError('');
    });
    if (window.matchMedia && window.matchMedia('(min-width:1000px)').matches) { body.appendChild(sw); body.appendChild(windowBox); } else { body.insertBefore(windowBox, body.firstChild); body.insertBefore(sw, body.firstChild); } paintSwitch(); /* SALE-APPLE (owner 2026-12-08, desktop only): how the customer pays comes first; delivery is the optional last step */
  }
  mountSwitch(); // the checkout dialog is part of the page shell, so it is already there
  window.addEventListener('nova:invoice-completed', function (ev) {
    if (!wantDelivery) return;
    wantDelivery = false; windowBox.querySelector('#novaDlvWhen').value = 'asap'; windowBox.querySelector('#novaDlvWindowFields').hidden = true; windowError(''); paintSwitch();
    var no = ev && ev.detail && ev.detail.id, c = window.novaAttachedCustomer || null, sale = null;
    try { var l = window.novaSales.list() || []; for (var i = l.length - 1; i >= 0; i--) if (String(l[i].number) === String(no)) { sale = l[i]; break; } } catch (e) {}
    if (!sale) return;
    // R39: the driver collects only the door part (sale.doorDue); 0 for a fully paid or credit sale
    var toCollect = Number(sale.doorDue) || 0;
    var job = { invoiceId: sale.id, invoiceNo: String(sale.number || ''), customerId: c && c.id != null ? String(c.id) : (sale.customerId != null ? String(sale.customerId) : ''),
      customer: (c && c.name) || sale.customer || '', phone: (c && c.phone) || sale.phone || '', address: window.__nxDlvAddr || (c && (c.address || c.area)) || '', notes: (c && c.notes) || '',
      ...(sale.deliveryWindow ? { deliveryWindow: sale.deliveryWindow } : {}),
      total: Number(sale.total) || 0, collect: Math.round(toCollect * 100) / 100, ready: true };
    writeOut(readOut().filter(function (x) { return x.invoiceId !== job.invoiceId; }).concat([job]));
    window.__nxDlvAddr = ''; flush();
    toast(T('الفاتورة ' + job.invoiceNo + ' اتبعتت للتوصيل.', 'Invoice ' + job.invoiceNo + ' sent to delivery.'));
  });

  /* ---------- the page ---------- */
  var ST = { preparing: ['بيتجهز', 'Preparing'], ready: ['جاهز', 'Ready'], assigned: ['متعيّن لطيار', 'Assigned'], out: ['مع الطيار', 'Out'], delivered: ['اتسلّم', 'Delivered'], failed: ['محتاج يرجع', 'To return'], returned: ['رجع', 'Returned'], cancelled: ['اتلغى', 'Cancelled'] };
  var FILTERS = [['open', 'المفتوحة', 'Open'], ['preparing'], ['ready'], ['out'], ['failed'], ['delivered'], ['late', 'متأخر', 'Late'], ['today', 'النهارده', 'Today'], ['all', 'الكل', 'All']]; /* R78 (Nova #4): every tile has its own tab, so a tile number can always be checked against the list under it */
  function t0s() { var t = new Date(); t.setHours(0, 0, 0, 0); return t.getTime(); }
  function lateJ(j) { var now = data && data.now ? data.now : Date.now() / 1000; return j.late !== undefined ? !!j.late : ['ready', 'assigned', 'out'].indexOf(j.status) >= 0 && now - (j.readyAt || j.createdAt || now) > 45 * 60; }
  function fOk(f, j) { return f === 'all' ? true : f === 'open' ? isOpen(j) : f === 'out' ? (j.status === 'out' || j.status === 'assigned') : f === 'today' ? (j.createdAt || 0) * 1000 >= t0s() : f === 'late' ? lateJ(j) : j.status === f; }
  var FAILS = { no_answer: ['مابيردش', 'No answer'], unavailable: ['مش موجود', 'Unavailable'], wrong_address: ['العنوان غلط', 'Wrong address'], refused: ['رفض الاستلام', 'Refused'], reschedule: ['ميعاد تاني', 'Reschedule'], cancelled: ['اتلغى وهو برا', 'Cancelled while out'], other: ['سبب تاني', 'Other'] };
  var view = null, tab = null, data = null, filter = 'open', timer = 0, err = '', busy = {};
  function mountTab() {
    var nav = document.querySelector('.nova-nav'); if (!nav || document.getElementById('novaDlvTab')) return !!nav;
    tab = document.createElement('button'); tab.type = 'button'; tab.className = 'nova-tab'; tab.id = 'novaDlvTab'; tab.textContent = T('التوصيل', 'Delivery');
    var n = document.createElement('span'); n.className = 'nova-tab-badge'; n.hidden = true; n.setAttribute('data-dlv-n', ''); tab.appendChild(n);
    var anchor = document.getElementById('novaWaNavTab') || document.getElementById('novaInboxTab') || null;
    nav.insertBefore(tab, anchor || null);
    tab.addEventListener('click', show);
    nav.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('.nova-tab'); if (t && t !== tab && view && !view.hidden) hide(); }, true);
    return true;
  }
  function show() {
    if (!view) { view = document.createElement('section'); view.id = 'novaDlvView'; view.className = 'nova-dlv'; view.setAttribute('aria-label', T('التوصيل', 'Delivery')); (document.getElementById('novaPageView') || document.body).insertAdjacentElement('afterend', view); view.addEventListener('click', onClick); view.addEventListener('change', onChange); view.addEventListener('submit', onSubmit); }
    try { if (window.novaPurShell && window.novaPurShell.isOpen()) window.novaPurShell.close(); } catch (e) {}
    var pos = document.querySelector('.pos-root'), host = document.getElementById('novaPageView'), inbox = document.getElementById('novaInboxView');
    if (pos) { pos.hidden = true; pos.style.display = 'none'; } if (host) host.hidden = true; if (inbox) inbox.hidden = true;
    view.hidden = false;
    document.querySelectorAll('.nova-nav .nova-tab').forEach(function (t) { t.classList.toggle('active', t === tab); });
    try { document.body.dataset.activePage = 'delivery'; } catch (e) {}
    draw(); load(); clearInterval(timer); timer = setInterval(function () { if (!document.hidden && view && !view.hidden) load(); }, 10000);
  }
  function hide() { if (view) view.hidden = true; clearInterval(timer); if (tab) tab.classList.remove('active'); }
  function load() {
    flush();
    return req('GET', 'board').then(function (r) {
      if (r.status === 200) { data = r.j; err = ''; }
      else if (needLogin) err = 'login';
      else err = r.j.code === 'DLV_OFFLINE' || r.status === 0 ? T('التوصيل مش شغال دلوقتي. الطلبات محفوظة على الجهاز وهتتبعت لما يرجع.', 'Delivery server unreachable. Invoices are kept on this device and sent when it is back.')
        : r.j.code === 'DLV_DISABLED' || r.j.code === 'NOT_FOUND' ? T('التوصيل مش مفعّل على السيرفر.', 'Delivery is not enabled on the server.') : (r.j.message_ar || T('حصلت مشكلة. حاول تاني.', 'Something went wrong.'));
      draw(); badge();
    });
  }
  /* R68: the numbers at the top are counted from the same list the cards are drawn from, so a tile and its filter can never disagree */
  function jc(st) { return data && Array.isArray(data.jobs) ? data.jobs.filter(function (j) { return j.status === st || (st === 'out' && j.status === 'assigned'); }).length : 0; }
  function badge() { if (!tab || !data) return; var n = jc('ready') + jc('preparing'), b = tab.querySelector('[data-dlv-n]'); b.textContent = n ? String(n) : ''; b.hidden = !n; }
  var mins = function (from) { if (!from || !data) return ''; var m = Math.max(0, Math.round((data.now - from) / 60)); return m < 60 ? m + T(' د', ' min') : Math.floor(m / 60) + T(' س ', ' h ') + (m % 60) + T(' د', ' min'); };
  var drvName = function (id) { var d = data && data.drivers.find(function (x) { return x.id === id; }); return d ? d.name : ''; };
  function rail() {
    var k = data ? Object.assign({}, data.kpis, Array.isArray(data.jobs) ? { ready: jc('ready'), out: jc('out'), delivered: jc('delivered'), failed: jc('failed') } : {}) : {};
    var tiles = [[T('النهارده', 'Today'), k.today], [T('جاهز', 'Ready'), k.ready], [T('مع الطيار', 'Out'), k.out], [T('اتسلّم', 'Delivered'), k.delivered], [T('متأخر', 'Late'), k.late, k.late ? 'warn' : ''], [T('محتاج يرجع', 'To return'), k.failed, k.failed ? 'bad' : '']];
    var h = '<div class="dlv-kpis">' + tiles.map(function (t) { return '<div class="dlv-kpi ' + (t[2] || '') + '"><small>' + esc(t[0]) + '</small><b>' + (data ? (t[1] || 0) : '—') + '</b></div>'; }).join('') + '</div>';
    h += '<div class="dlv-cust"><small>' + esc(T('العهدة مع الطيارين', 'Cash with drivers')) + '</small><b dir="ltr">' + (data ? money(k.custody != null ? k.custody : data.drivers.reduce(function (s, x) { return s + ((x.custody && x.custody.outstanding) || 0); }, 0)) : '—') + '</b>' + (data && k.avgMin != null ? '<span>' + esc(T('متوسط التوصيل ', 'Avg delivery ')) + k.avgMin + T(' د', ' min') + '</span>' : '') + '</div>';
    h += '<div class="dlv-filters" role="tablist">' + FILTERS.map(function (f) {
      var lab = f[1] ? T(f[1], f[2]) : T(ST[f[0]][0], ST[f[0]][1]);
      var cnt = !data ? '' : data.jobs.filter(function (j) { return fOk(f[0], j); }).length;
      return '<button type="button" role="tab" class="dlv-f' + (filter === f[0] ? ' on' : '') + '" aria-selected="' + (filter === f[0]) + '" data-dlv-filter="' + f[0] + '"><span>' + esc(lab) + '</span><em>' + cnt + '</em></button>';
    }).join('') + '</div>';
    return h;
  }
  var isOpen = function (j) { return ['preparing', 'ready', 'assigned', 'out', 'failed'].indexOf(j.status) >= 0; };
  function drivers() {
    var ds = data ? data.drivers : [];
    var h = '<div class="dlv-sec-h"><b>' + esc(T('الطيارين', 'Drivers')) + '</b><button type="button" class="dlv-link" data-dlv-act="add-driver">+ ' + esc(T('طيار', 'Driver')) + '</button></div>';
    if (busy.addDriver) h += '<form class="dlv-form" data-dlv-form="driver"><input name="name" required maxlength="60" placeholder="' + esc(T('اسم الطيار', 'Driver name')) + '" aria-label="' + esc(T('اسم الطيار', 'Driver name')) + '"><input name="phone" inputmode="tel" maxlength="20" placeholder="' + esc(T('موبايله (اختياري)', 'Mobile (optional)')) + '" aria-label="' + esc(T('موبايله', 'Mobile')) + '"><input name="pin" required inputmode="numeric" pattern="[0-9]{4,8}" maxlength="8" placeholder="' + esc(T('رقم سري للدخول (4 أرقام أو أكتر)', 'Sign-in code (4+ digits)')) + '" aria-label="' + esc(T('الرقم السري', 'Sign-in code')) + '"><div class="dlv-row"><button type="submit" class="dlv-btn pri">' + esc(T('إضافة', 'Add')) + '</button><button type="button" class="dlv-btn" data-dlv-act="cancel-form">' + esc(T('إلغاء', 'Cancel')) + '</button></div></form>';
    if (!ds.length && !busy.addDriver) h += '<p class="dlv-empty-s">' + esc(T('مفيش طيارين لسه. أضِف أول طيار واكتبله رقم سري للدخول.', 'No drivers yet. Add one and give them the sign-in code.')) + '</p>';
    h += ds.map(function (d) {
      var state = !d.active ? T('موقوف', 'Off') : d.active_jobs ? T('في رحلة', 'On a trip') + ' · ' + d.active_jobs : T('فاضي', 'Free');
      var s = '<div class="dlv-drv' + (d.active ? '' : ' off') + '"><div class="dlv-drv-top"><b>' + esc(d.name) + '</b><span class="dlv-pill ' + (!d.active ? 'off' : d.active_jobs ? 'busy' : 'free') + '">' + esc(state) + '</span></div>' +
        '<div class="dlv-drv-meta"><span>' + esc(T('معاه', 'Holds')) + ' <b dir="ltr">' + money(d.custody.outstanding) + '</b></span><span>' + esc(T('سلّم النهارده', 'Done today')) + ' <b>' + d.doneToday + '</b></span>' + (d.avgMin != null ? '<span>' + d.avgMin + T(' د', ' min') + '</span>' : '') + '</div>';
      if (d.custody.outstanding > 0) {
        s += busy['settle:' + d.id]
          ? '<form class="dlv-form" data-dlv-form="settle" data-driver="' + esc(d.id) + '"><input name="amount" required inputmode="decimal" value="' + (d.custody.outstanding / 100).toFixed(2) + '" aria-label="' + esc(T('المبلغ المستلم', 'Amount received')) + '"><div class="dlv-row"><button type="submit" class="dlv-btn pri">' + esc(T('تأكيد الاستلام', 'Confirm received')) + '</button><button type="button" class="dlv-btn" data-dlv-act="cancel-form">' + esc(T('إلغاء', 'Cancel')) + '</button></div></form>'
          : '<button type="button" class="dlv-btn" data-dlv-act="settle" data-driver="' + esc(d.id) + '">' + esc(T('استلام نقدية من الطيار', 'Receive cash from driver')) + '</button>';
      }
      return s + '</div>';
    }).join('');
    return h;
  }
  function requests() {
    if (!data || !data.requests.length) return '';
    return '<div class="dlv-reqs">' + data.requests.map(function (r) {
      return '<div class="dlv-req"><span>' + esc(T('طلب تغيير لوكيشن عميل: ', 'Location change request: ')) + esc(r.reason) + ' — ' + esc(drvName(r.driver_id)) + '</span><a class="dlv-link" target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + r.new_lat + ',' + r.new_lng + '">' + esc(T('المكان الجديد', 'New place')) + '</a><button type="button" class="dlv-btn pri" data-dlv-act="loc-ok" data-id="' + esc(r.id) + '">' + esc(T('موافقة', 'Approve')) + '</button><button type="button" class="dlv-btn" data-dlv-act="loc-no" data-id="' + esc(r.id) + '">' + esc(T('رفض', 'Reject')) + '</button></div>';
    }).join('') + '</div>';
  }
  function jobs() {
    if (err === 'login') return '<form class="dlv-empty dlv-login" data-dlv-form="login"><b>' + esc(T('سجّل دخول سيرفر نوفا علشان تشوف طلبات التوصيل', 'Sign in to the NOVA server to see delivery orders')) + '</b>' +
      '<input name="user" required autocomplete="username" dir="ltr" value="' + esc(ls('nova.dlv.user') || 'owner') + '" aria-label="' + esc(T('اسم المستخدم', 'Username')) + '">' +
      '<input name="pass" type="password" required autocomplete="current-password" dir="ltr" placeholder="' + esc(T('كلمة السر', 'Password')) + '" aria-label="' + esc(T('كلمة السر', 'Password')) + '">' +
      (busy.loginErr ? '<span class="dlv-err">' + esc(busy.loginErr) + '</span>' : '') + (readOut().length ? '<span>' + esc(T('فواتير مستنية تتبعت: ', 'Invoices waiting: ')) + readOut().length + '</span>' : '') +
      '<button type="submit" class="dlv-btn pri">' + esc(T('دخول', 'Sign in')) + '</button></form>';
    if (err) return '<div class="dlv-empty"><b>' + esc(err) + '</b>' + (readOut().length ? '<span>' + esc(T('فواتير مستنية تتبعت: ', 'Invoices waiting: ')) + readOut().length + '</span>' : '') + '<button type="button" class="dlv-btn" data-dlv-act="reload">' + esc(T('حاول تاني', 'Try again')) + '</button></div>';
    if (!data) return '<div class="dlv-empty"><span>' + esc(T('بنحمّل الطلبات…', 'Loading orders…')) + '</span></div>';
    var list = data.jobs.filter(function (j) { return fOk(filter, j); });
    if (!list.length) return '<div class="dlv-empty"><b>' + esc(filter === 'open' ? T('مفيش طلبات توصيل مفتوحة.', 'No open delivery orders.') : T('مفيش طلبات هنا.', 'Nothing here.')) + '</b><span>' + esc(T('علّم «توصيل للعميل» في شاشة الدفع والفاتورة هتظهر هنا لوحدها.', 'Switch on «Home delivery» at checkout and the invoice appears here by itself.')) + '</span></div>';
    var active = data.drivers.filter(function (d) { return d.active; });
    return '<div class="dlv-list">' + list.map(function (j) {
      var acts = '';
      if (j.status === 'preparing') acts += '<button type="button" class="dlv-btn pri" data-dlv-act="ready" data-id="' + esc(j.id) + '">' + esc(T('جاهز', 'Ready')) + '</button>';
      if (['preparing', 'ready', 'assigned'].indexOf(j.status) >= 0 && active.length) acts += '<select class="dlv-sel" data-dlv-assign="' + esc(j.id) + '" aria-label="' + esc(T('تعيين طيار', 'Assign driver')) + '"><option value="">' + esc(j.driverId ? drvName(j.driverId) : T('تعيين طيار…', 'Assign driver…')) + '</option>' + active.filter(function (d) { return d.id !== j.driverId; }).map(function (d) { return '<option value="' + esc(d.id) + '">' + esc(d.name) + '</option>'; }).join('') + '</select>';
      if (j.status === 'failed') acts += '<button type="button" class="dlv-btn pri" data-dlv-act="returned" data-id="' + esc(j.id) + '">' + esc(T('رجع الصيدلية', 'Back in pharmacy')) + '</button><button type="button" class="dlv-btn" data-dlv-act="retry" data-id="' + esc(j.id) + '">' + esc(T('يتبعت تاني', 'Send again')) + '</button>';
      if (['preparing', 'ready', 'assigned', 'out'].indexOf(j.status) >= 0) acts += '<button type="button" class="dlv-btn ghost" data-dlv-act="cancel" data-id="' + esc(j.id) + '">' + esc(T('إلغاء', 'Cancel')) + '</button>';
      var since = j.status === 'out' ? j.pickedAt : j.status === 'ready' || j.status === 'assigned' ? j.readyAt : j.status === 'preparing' ? j.createdAt : j.doneAt;
      var late = j.late !== undefined ? j.late : ['ready', 'assigned', 'out'].indexOf(j.status) >= 0 && data.now - (j.readyAt || j.createdAt) > 45 * 60;
      var sub = [j.driverId && j.status !== 'assigned' ? T('الطيار: ', 'Driver: ') + drvName(j.driverId) : '', j.failReason ? (FAILS[j.failReason] ? T(FAILS[j.failReason][0], FAILS[j.failReason][1]) : j.failReason) : '', j.flag && j.flag.indexOf('override') === 0 ? T('اتسلّم برا النطاق (بسبب مكتوب)', 'Delivered outside range (reason given)') : ''].filter(Boolean).join(' · ');
      return '<article class="dlv-job" data-st="' + j.status + '"><div class="dlv-job-main"><div class="dlv-job-top"><b>' + esc(j.customer || T('عميل', 'Customer')) + '</b><span class="dlv-st">' + esc(T(ST[j.status][0], ST[j.status][1])) + '</span>' + (late ? '<span class="dlv-st late">' + esc(T('متأخر', 'Late')) + '</span>' : '') + '</div>' +
        '<div class="dlv-job-sub" data-delivery-window>' + esc(j.deliveryWindowLabel || 'في أسرع وقت') + '</div><div class="dlv-job-meta"><span dir="ltr">#' + esc(j.invoiceNo) + '</span>' + (j.phone ? '<a href="tel:' + esc(j.phone) + '" dir="ltr">' + esc(j.phone) + '</a>' : '') + '<span>' + esc(j.address || T('من غير عنوان', 'No address')) + '</span>' + (j.location ? '<span class="dlv-loc">' + esc(T('لوكيشن محفوظ', 'Saved location')) + '</span>' : '') + '</div>' + (sub ? '<div class="dlv-job-sub">' + esc(sub) + '</div>' : '') + '</div>' +
        '<div class="dlv-job-money"><b dir="ltr">' + money(j.status === 'delivered' ? j.collected : j.collect) + '</b><small>' + esc(j.status === 'delivered' ? T('اتحصّل', 'Collected') : j.collect ? T('يتحصّل', 'To collect') : T('مدفوعة', 'Prepaid')) + '</small><small>' + esc(mins(since)) + '</small></div>' +
        '<div class="dlv-job-acts">' + acts + '</div></article>';
    }).join('') + '</div>';
  }
  function draw() {
    if (!view || view.hidden) return;
    view.innerHTML = '<aside class="dlv-rail">' + rail() + drivers() + '</aside><div class="dlv-main"><div class="dlv-head"><h2>' + esc(T('طلبات التوصيل', 'Delivery orders')) + '</h2><span class="dlv-hint">' + '<a href="' + esc(BASE() + '/delivery/') + '" target="_blank" rel="noopener">' + esc(T('افتح تطبيق الطيار', 'Open the driver app')) + '</a></span></div>' + '<p role="status">' + readOut().filter(function (x) { return x.lastError; }).map(function (x) { return esc('#' + x.invoiceNo + ': ' + x.lastError); }).join(' · ') + '</p>' + requests() + jobs() + '</div>';
  }
  function act(path, body, okMsg) {
    return req('POST', path, body).then(function (r) {
      if (r.status === 200) { if (okMsg) toast(okMsg); }
      else toast(r.j.message_ar || T('مش متوصلين بالسيرفر. حاول تاني.', 'Server unreachable.'), 'error');
      return load();
    });
  }
  function onClick(e) {
    var b = e.target.closest && e.target.closest('[data-dlv-filter],[data-dlv-act]'); if (!b) return;
    if (b.dataset.dlvFilter) { filter = b.dataset.dlvFilter; draw(); return; }
    var a = b.dataset.dlvAct, id = b.dataset.id;
    if (a === 'reload') return load();
    if (a === 'add-driver') { busy.addDriver = true; draw(); var f = view.querySelector('[data-dlv-form=driver] input'); if (f) f.focus(); return; }
    if (a === 'settle') { busy['settle:' + b.dataset.driver] = true; draw(); return; }
    if (a === 'cancel-form') { busy = {}; draw(); return; }
    if (a === 'ready') return act('job/ready', { id: id });
    if (a === 'returned') return act('job/returned', { id: id }, T('اتسجّل إن الطلب رجع الصيدلية.', 'Marked as back in the pharmacy.'));
    if (a === 'retry') return act('job/retry', { id: id });
    if (a === 'cancel') { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = T('متأكد؟ إلغاء', 'Sure? Cancel'); setTimeout(function () { if (b.isConnected) { b.dataset.sure = ''; b.textContent = T('إلغاء', 'Cancel'); } }, 3000); return; } return act('job/cancel', { id: id }); }
    if (a === 'loc-ok' || a === 'loc-no') return act('location/decide', { id: id, approve: a === 'loc-ok' });
  }
  function onChange(e) { var s = e.target.closest && e.target.closest('[data-dlv-assign]'); if (s && s.value) act('job/assign', { id: s.dataset.dlvAssign, driverId: s.value }, T('اتعيّن الطيار.', 'Driver assigned.')); }
  function onSubmit(e) {
    var f = e.target.closest && e.target.closest('[data-dlv-form]'); if (!f) return; e.preventDefault();
    var v = function (n) { var i = f.querySelector('[name=' + n + ']'); return i ? i.value.trim() : ''; };
    if (f.dataset.dlvForm === 'login') {
      var u = v('user').toLowerCase(), pw = f.querySelector('[name=pass]'); ls('nova.dlv.user', u);
      var btn = f.querySelector('button'); if (btn) btn.disabled = true;
      return login(u, pw ? pw.value : '').then(function (e2) { if (pw) pw.value = ''; busy.loginErr = e2 || ''; if (!e2) { err = ''; flush(); } return load(); });
    }
    if (f.dataset.dlvForm === 'driver') act('driver', { name: v('name'), phone: v('phone'), pin: v('pin') }, T('اتضاف الطيار.', 'Driver added.')).then(function () { busy = {}; draw(); });
    if (f.dataset.dlvForm === 'settle') act('settle', { driverId: f.dataset.driver, amount: Number(v('amount').replace(',', '.')), key: 'st-' + f.dataset.driver + '-' + Date.now() }, T('اتسجّل استلام النقدية.', 'Cash received.')).then(function () { busy = {}; draw(); });
  }
  // any page change (top tabs, the phone bar, links, #hash) closes the delivery page
  (function wrap() {
    var f = window.novaSwitchPage; if (typeof f !== 'function') { setTimeout(wrap, 300); return; }
    if (f.__dlv) return;
    var w = function () { hide(); return f.apply(this, arguments); }; w.__dlv = true; window.novaSwitchPage = w;
  })();
  window.addEventListener('hashchange', function () { if (view && !view.hidden) hide(); });
  if (!mountTab()) { var k = 0, t = setInterval(function () { if (mountTab() || ++k > 40) clearInterval(t); }, 250); }
  window.novaDelivery = { beforeCheckout: beforeCheckout, windowForSale: windowForSale, show: show, load: load, flush: flush, outbox: readOut, board: function () { return data; }, req: req, settle: function (id, amt, note) { return act('settle', { driverId: id, amount: amt, note: note, key: 'tk-' + id + '-' + Date.now() }, T('اتسجّل التحصيل.', 'Collection recorded.')); }, assign: function (id, drv) { return act('job/assign', { id: id, driverId: drv }, T('اتعيّن الطيار.', 'Driver assigned.')); } };
})();
