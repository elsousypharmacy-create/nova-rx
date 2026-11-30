/* NOVA Delivery — driver web app (DLV-02, owner 2026-11-30).
   The driver only: signs in once, accepts ready orders (one or many = one trip), and confirms each delivery.
   Everything else (customer, phone, address, amount, saved location) comes from the invoice through the server.
   Server: /api/v1/dlv/* (backend/src/delivery-trips.js). Offline: delivery / problem confirmations wait in a local queue with
   their idempotency key and are sent when the network is back; taking new orders always needs the server (no double pickup). */
(function () {
  'use strict';
  var $app = document.getElementById('app'), $toast = document.getElementById('toast');
  var SKEY = 'nova.drv.session', MKEY = 'nova.drv.me', QKEY = 'nova.drv.queue', RKEY = 'nova.drv.rejected';
  var API = function () { var b = ''; try { b = localStorage.getItem('nova.drv.api') || ''; } catch (e) {} return b.replace(/\/+$/, '') + '/api/v1/dlv/'; };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (p) { var n = (Number(p) || 0) / 100; return (n % 1 ? n.toFixed(2) : String(n)) + ' ج.م'; };
  var rd = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  var wr = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var key = function (p) { return p + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); };
  var S = { push: 'unknown', session: rd(SKEY, null), me: rd(MKEY, null), tab: 'orders', sel: {}, open: null, sheet: null, busy: false, net: navigator.onLine, histF: 'delivered', geo: null, err: '' };
  if (S.session && S.session.expires && S.session.expires * 1000 < Date.now()) { S.session = null; wr(SKEY, null); }

  function toast(m, kind) {
    $toast.textContent = m; $toast.className = kind || ''; $toast.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(function () { $toast.hidden = true; }, 3200);
  }
  function req(method, path, body) {
    var ac = window.AbortController ? new AbortController() : null, tm = ac ? setTimeout(function () { ac.abort(); }, 12000) : 0;
    return fetch(API() + path, { signal: ac ? ac.signal : undefined, method: method, cache: 'no-store', headers: Object.assign({ 'Content-Type': 'application/json' }, S.session ? { Authorization: 'Bearer ' + S.session.token } : {}), body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { clearTimeout(tm); return r.text().then(function (t) { var j = null; try { j = JSON.parse(t); } catch (e) {} return { status: r.status, j: j || { ok: false } }; }); })
      .catch(function () { clearTimeout(tm); return { status: 0, j: { ok: false, code: 'OFFLINE' } }; });
  }
  function expired(r) {
    if (r.status !== 401 || !S.session) return false;
    S.session = null; wr(SKEY, null); S.err = 'الجلسة خلصت. ادخل تاني.'; draw(); return true;
  }

  /* ---------- offline queue (deliver / fail only) ---------- */
  var queue = function () { return rd(QKEY, []); };
  function enqueue(path, body) { var q = queue(); q.push({ path: path, body: body }); wr(QKEY, q); }
  var flushing = false;
  function flush() {
    var q = queue(); if (flushing || !q.length || !S.session) return Promise.resolve();
    flushing = true;
    var step = function () {
      var list = queue(); if (!list.length) { flushing = false; return refresh(); }
      return req('POST', list[0].path, list[0].body).then(function (r) {
        if (r.status === 0 || r.status >= 500) { flushing = false; return; }
        if (expired(r)) { flushing = false; return; }
        if (r.status !== 200) { // never lose it silently: keep what the server refused until the driver has seen it
          var rj = rd(RKEY, []); rj.push({ id: list[0].body && list[0].body.id, kind: list[0].path, why: r.j.message_ar || 'السيرفر رفض العملية' }); wr(RKEY, rj.slice(-20));
          toast(r.j.message_ar || 'في طلب ما اتسجلش. راجع السجل.', 'bad');
        }
        wr(QKEY, queue().slice(1));
        return step();
      });
    };
    return step();
  }
  var pendingIds = function () { var m = {}; queue().forEach(function (x) { if (x.body && x.body.id) m[x.body.id] = x.path; }); return m; };

  /* ---------- data ---------- */
  function refresh() {
    if (!S.session) return Promise.resolve();
    return req('GET', 'me').then(function (r) {
      if (expired(r)) return;
      if (r.status === 200) { var prevMe = S.me; S.me = r.j; wr(MKEY, r.j); S.net = true; notices(prevMe, r.j); }
      else if (r.status === 0) S.net = false;
      else if (r.j.code === 'DLV_DRIVER_OFF') { toast(r.j.message_ar, 'bad'); logout(); return; }
      draw(true);
    });
  }
  function logout() { S.session = null; S.me = null; S.sel = {}; S.open = null; wr(SKEY, null); wr(MKEY, null); wr(QKEY, null); wr(RKEY, null); draw(); }

  /* ---------- geolocation ---------- */
  function locate() {
    return new Promise(function (res) {
      if (!navigator.geolocation) return res({ err: 'nogps' });
      navigator.geolocation.getCurrentPosition(function (p) { res({ lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy) }); },
        function (e) { res({ err: e.code === 1 ? 'denied' : 'nogps' }); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000 });
    });
  }


  /* ---------- push notifications (Web Push; in-app notices are the fallback when it is off or unsupported) ---------- */
  var u8 = function (b64) { var p = '='.repeat((4 - b64.length % 4) % 4), r = atob((b64 + p).replace(/-/g, '+').replace(/_/g, '/')), o = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; };
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent || ''), standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  function pushState() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { S.push = isIOS && !standalone ? 'ios-install' : 'unsupported'; return Promise.resolve(); }
    if (Notification.permission === 'denied') { S.push = 'denied'; return Promise.resolve(); }
    return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (sub) { S.push = sub && Notification.permission === 'granted' ? 'on' : 'off'; }).catch(function () { S.push = 'off'; });
  }
  function togglePush() {
    if (S.push === 'ios-install') return toast('على الآيفون: افتح قائمة المشاركة واختار «إضافة للشاشة الرئيسية» وافتح التطبيق منها، وبعدين فعّل الإشعارات.', 'bad');
    if (S.push === 'unsupported') return toast('الموبايل ده مابيدعمش الإشعارات. هتلاقي التنبيهات جوه التطبيق.', 'bad');
    if (S.push === 'denied') return toast('الإشعارات مقفولة من إعدادات الموبايل. افتح إعدادات الموقع وسمح بيها.', 'bad');
    navigator.serviceWorker.ready.then(function (reg) {
      if (S.push === 'on') return reg.pushManager.getSubscription().then(function (sub) {
        if (!sub) return; var ep = sub.endpoint; return sub.unsubscribe().then(function () { return req('POST', 'push/unsubscribe', { endpoint: ep }); });
      }).then(function () { S.push = 'off'; toast('الإشعارات اتقفلت.'); draw(); });
      return Notification.requestPermission().then(function (perm) {
        if (perm !== 'granted') { S.push = perm === 'denied' ? 'denied' : 'off'; draw(); return toast('ماوافقتش على الإشعارات.', 'bad'); }
        return req('GET', 'push/key').then(function (k) {
          if (!(k.j && k.j.enabled && k.j.publicKey)) { S.push = 'off'; draw(); return toast('الإشعارات مش متظبطة على سيرفر الصيدلية. التنبيهات هتظهر جوه التطبيق.', 'bad'); }
          return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(k.j.publicKey) }).then(function (sub) {
            return req('POST', 'push/subscribe', { subscription: sub.toJSON() }).then(function (r) {
              if (r.status === 200) { S.push = 'on'; toast('الإشعارات اشتغلت.'); } else { sub.unsubscribe(); S.push = 'off'; toast(r.j.message_ar || 'ماقدرناش نشغّل الإشعارات.', 'bad'); }
              draw();
            });
          });
        });
      });
    }).catch(function () { toast('ماقدرناش نظبط الإشعارات. حاول تاني.', 'bad'); });
  }
  // in-app fallback: what a push would have said, noticed from the next refresh (new assignment, edited invoice, cancellation)
  function notices(prev, next) {
    if (!prev || !next) return;
    var seen = {}; (prev.ready || []).concat(prev.trip ? prev.trip.jobs : []).forEach(function (j) { seen[j.id] = j; });
    var msg = '';
    (next.ready || []).forEach(function (j) { if (j.status === 'assigned' && !seen[j.id]) msg = 'فيه طلب اتعيّن ليك.'; });
    (next.trip ? next.trip.jobs : []).forEach(function (j) {
      var o = seen[j.id]; if (!o) return;
      if (o.version !== j.version) msg = 'فاتورة اتعدلت. راجع المبلغ قبل التسليم.';
      else if (o.status === 'out' && j.status === 'failed' && j.failReason === 'cancelled') msg = 'طلب اتلغى. رجّعه للصيدلية.';
    });
    if (msg) { toast(msg, 'bad'); try { navigator.vibrate && navigator.vibrate([60, 40, 60]); } catch (e) {} }
  }
  function openHash(h) { h = String(h || '').replace(/^.*#/, ''); if (h === 'wallet' || h === 'history' || h === 'orders') { S.tab = h; S.open = null; draw(); } }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.type === 'dlv-open') openHash(e.data.url); });
  window.addEventListener('hashchange', function () { openHash(location.hash); });

  /* ---------- views ---------- */
  var ICON = {
    orders: '<path d="M4 7h11v9H4zM15 10h3.5l2.5 2.5V16h-6"/><circle cx="8" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>',
    wallet: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M16 12.5h2M3 9.5h18"/>',
    history: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    phone: '<path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A17 17 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>',
    nav: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
    bell: '<path d="M6 17h12l-1.5-2v-4a4.5 4.5 0 0 0-9 0v4zM10 20a2 2 0 0 0 4 0"/>', back: '<path d="M9 6l6 6-6 6"/>', out: '<path d="M10 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9"/>', check: '<path d="M5 12.5l4.5 4.5L19 7"/>'
  };
  var ico = function (n, s) { return '<svg width="' + (s || 22) + '" height="' + (s || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + '</svg>'; };
  var since = function (t) { if (!t || !S.me) return ''; var m = Math.max(0, Math.round((S.me.now - t) / 60)); return m < 60 ? m + ' د' : Math.floor(m / 60) + ' س ' + (m % 60) + ' د'; };

  function loginView() {
    return '<main class="login"><div class="brand">' + '<img src="/delivery/logo-mark.png" alt="NOVA Delivery" width="88" height="88"><h1>NOVA Delivery</h1><p>تطبيق طيارين الصيدلية</p></div>' +
      '<form id="loginForm" class="card form" autocomplete="on"><label>اسمك<input name="name" required autocomplete="username" maxlength="60" placeholder="زي ما الصيدلية كتبته"></label>' +
      '<label>الرقم السري<input name="pin" required inputmode="numeric" pattern="[0-9]{4,8}" maxlength="8" autocomplete="current-password" placeholder="••••"></label>' +
      (S.err ? '<p class="err" role="alert">' + esc(S.err) + '</p>' : '') +
      '<button class="btn pri big" type="submit"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'لحظة…' : 'دخول') + '</button></form>' +
      '<p class="muted center">الحساب والرقم السري بيعملهم المدير من صفحة «التوصيل» في نوفا.</p></main>';
  }
  function header() {
    var q = queue().length;
    return '<header class="top"><div class="who"><img src="/delivery/logo-mark.png" alt="" width="28" height="28"><span class="dot ' + (S.net ? 'on' : 'off') + '" aria-hidden="true"></span><b>' + esc(S.me ? S.me.driver.name : S.session.driver.name) + '</b>' +
      '<span class="muted">' + (S.net ? (q ? 'بيبعت ' + q + '…' : 'متصل') : 'من غير نت' + (q ? ' · ' + q + ' مستني' : '')) + '</span></div>' +
      '<span class="hdr-btns"><button class="icon-btn push-' + S.push + '" data-act="push" aria-label="' + (S.push === 'on' ? 'إيقاف الإشعارات' : 'تشغيل الإشعارات') + '" aria-pressed="' + (S.push === 'on') + '">' + ico('bell') + '</button><button class="icon-btn" data-act="logout" aria-label="خروج">' + ico('out') + '</button></span></header>';
  }
  function tabs() {
    var t = [['orders', 'الطلبات'], ['wallet', 'العهدة'], ['history', 'السجل']];
    return '<nav class="tabs" aria-label="الأقسام">' + t.map(function (x) { return '<button data-tab="' + x[0] + '" class="' + (S.tab === x[0] ? 'on' : '') + '" aria-current="' + (S.tab === x[0] ? 'page' : 'false') + '">' + ico(x[0]) + '<span>' + x[1] + '</span></button>'; }).join('') + '</nav>';
  }
  function stopState(j, pend) { return pend[j.id] ? 'pending' : j.status === 'delivered' ? 'done' : j.status === 'failed' ? 'failed' : 'todo'; }
  function ordersView() {
    var me = S.me; if (!me) return '<section class="pad"><div class="skel" aria-label="بنحمّل الطلبات"><i></i><i></i><i></i></div></section>';
    var pend = pendingIds(), h = '<section class="pad">';
    var rej = rd(RKEY, []);
    if (rej.length) h += '<div class="card" role="alert"><b>فيه ' + rej.length + ' عملية الصيدلية ما قبلتهاش</b><small class="muted">' + esc(rej[rej.length - 1].why) + ' — الطلب لسه معاك، كلّم الصيدلية.</small><button class="btn ghost" data-act="dismiss-rej">تمام، شفت</button></div>';
    var cash = me.custody ? me.custody.outstanding : 0;
    h += '<div class="summary"><div><small>سلّمت النهارده</small><b>' + me.doneToday + '</b></div><div><small>معاك</small><b dir="ltr">' + money(cash) + '</b></div><div><small>جاهز للاستلام</small><b>' + me.ready.length + '</b></div></div>';
    if (me.trip) {
      var js = me.trip.jobs, left = js.filter(function (j) { return stopState(j, pend) === 'todo'; });
      var expect = js.reduce(function (a, j) { return a + j.collect; }, 0), got = js.filter(function (j) { return j.status === 'delivered'; }).reduce(function (a, j) { return a + j.collected; }, 0);
      h += '<div class="trip card"><div class="trip-h"><b>رحلتك</b><span class="muted">' + (js.length - left.length) + ' من ' + js.length + ' · ' + since(me.trip.startedAt) + '</span></div>' +
        '<div class="trip-m"><span>المطلوب تحصيله <b dir="ltr">' + money(expect) + '</b></span><span>اتحصّل <b dir="ltr">' + money(got) + '</b></span></div><ol class="stops">' +
        js.map(function (j, i) {
          var st = stopState(j, pend), cur = st === 'todo' && left[0] && left[0].id === j.id;
          return '<li><button class="stop ' + st + (cur ? ' current' : '') + '" data-open="' + esc(j.id) + '"><span class="num">' + (st === 'done' ? ico('check', 16) : i + 1) + '</span><span class="stop-t"><b>' + esc(j.customer || 'عميل') + '</b><small>' + esc(j.address || '—') + '</small></span><span class="stop-m"><b dir="ltr">' + money(j.status === 'delivered' ? j.collected : j.collect) + '</b><small>' + (st === 'pending' ? 'مستني النت' : st === 'done' ? 'اتسلّم' : st === 'failed' ? 'مشكلة' : cur ? 'الحالي' : 'لسه') + '</small></span></button></li>';
        }).join('') + '</ol></div>';
      if (!left.length) h += '<div class="dock"><button class="btn pri big" data-act="finish">إنهاء الرحلة والرجوع للصيدلية</button></div>';
    }
    var ready = me.ready;
    h += '<h2 class="sec">' + (me.trip ? 'طلبات تانية جاهزة' : 'الطلبات الجاهزة') + '</h2>';
    if (!ready.length) h += '<div class="empty"><p>' + (me.trip ? 'مفيش طلبات تانية دلوقتي.' : 'مفيش طلبات جاهزة دلوقتي.') + '</p><small class="muted">أول ما الصيدلية تجهّز طلب هيظهر هنا.</small></div>';
    else h += '<ul class="ready">' + ready.map(function (j) {
      var on = !!S.sel[j.id];
      return '<li><label class="order card' + (on ? ' on' : '') + (j.status === 'assigned' ? ' mine' : '') + '"><input type="checkbox" data-sel="' + esc(j.id) + '"' + (on ? ' checked' : '') + '><span class="box" aria-hidden="true">' + ico('check', 16) + '</span>' +
        '<span class="o-t"><b>' + esc(j.customer || 'عميل') + '</b><small>' + esc(j.area || j.address || '—') + '</small><small class="muted">#' + esc(j.invoiceNo) + ' · مستني ' + since(j.readyAt || j.createdAt) + (j.status === 'assigned' ? ' · متعيّن ليك' : '') + (j.location ? ' · لوكيشن محفوظ' : '') + '</small></span>' +
        '<span class="o-m"><b dir="ltr">' + money(j.collect) + '</b><small>' + (j.collect ? 'يتحصّل' : 'مدفوعة') + '</small></span></label></li>';
    }).join('') + '</ul>';
    var ids = Object.keys(S.sel).filter(function (k) { return S.sel[k] && ready.some(function (j) { return j.id === k; }); });
    if (ids.length) {
      var sum = ready.filter(function (j) { return S.sel[j.id]; }).reduce(function (a, j) { return a + j.collect; }, 0);
      h += '<div class="dock"><button class="btn pri big" data-act="accept"' + (S.busy ? ' disabled' : '') + '><span>استلام الطلبات وبدء الرحلة</span><small>' + ids.length + ' طلب · ' + money(sum) + '</small></button></div>';
    }
    return h + '</section>';
  }
  function walletView() {
    var c = S.me ? S.me.custody : { outstanding: 0, collectedToday: 0, settledToday: 0 };
    var h = '<section class="pad"><div class="card wallet"><small>العهدة اللي معاك دلوقتي</small><b class="huge" dir="ltr">' + money(c.outstanding) + '</b><p class="muted">بتتصفّر لما الكاشير يستلم منك الفلوس ويأكّد في نوفا.</p></div>' +
      '<div class="summary two"><div><small>حصّلت النهارده</small><b dir="ltr">' + money(c.collectedToday) + '</b></div><div><small>سلّمت للصيدلية النهارده</small><b dir="ltr">' + money(c.settledToday) + '</b></div></div><h2 class="sec">الحركة</h2>';
    var cash = S.me ? S.me.cash : [];
    if (!cash.length) return h + '<div class="empty"><p>مفيش فلوس معاك.</p></div></section>';
    return h + '<ul class="moves">' + cash.map(function (m) {
      return '<li class="card move ' + m.kind + '"><span>' + (m.kind === 'collect' ? 'تحصيل من عميل' : m.kind === 'settle' ? 'سلّمت للصيدلية' : 'تسوية') + '<small class="muted">' + new Date(m.at * 1000).toLocaleString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }) + '</small></span><b dir="ltr">' + (m.kind === 'settle' ? '−' : '+') + money(m.amount) + '</b></li>';
    }).join('') + '</ul></section>';
  }
  function historyView() {
    var all = S.me ? S.me.history : [], f = S.histF;
    var list = all.filter(function (j) { return j.status === f; });
    var h = '<section class="pad"><div class="chips" role="tablist">' + [['delivered', 'اتسلّم'], ['failed', 'مشكلة'], ['returned', 'رجع']].map(function (c) { return '<button role="tab" data-hist="' + c[0] + '" class="chip' + (f === c[0] ? ' on' : '') + '" aria-selected="' + (f === c[0]) + '">' + c[1] + '</button>'; }).join('') + '</div>';
    if (!list.length) return h + '<div class="empty"><p>مفيش حاجة هنا لسه.</p></div></section>';
    var day = '';
    return h + list.map(function (j) {
      var d = new Date((j.doneAt || j.updatedAt) * 1000), dl = d.toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' });
      var head = dl !== day ? '<h2 class="sec">' + dl + '</h2>' : ''; day = dl;
      return head + '<div class="card hist"><span><b>' + esc(j.customer || 'عميل') + '</b><small class="muted">#' + esc(j.invoiceNo) + ' · ' + d.toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit' }) + '</small></span><b dir="ltr">' + money(j.status === 'delivered' ? j.collected : j.collect) + '</b></div>';
    }).join('') + '</section>';
  }
  function findJob(id) { var me = S.me; if (!me) return null; return (me.trip ? me.trip.jobs : []).concat(me.ready).find(function (j) { return j.id === id; }) || null; }
  function sheetView() {
    var j = findJob(S.open); if (!j) { S.open = null; return ''; }
    var pend = pendingIds()[j.id], done = j.status === 'delivered' || pend, sh = S.sheet || {};
    var maps = j.location ? 'https://www.google.com/maps/dir/?api=1&destination=' + j.location.lat + ',' + j.location.lng : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(j.address || '');
    var h = '<div class="sheet" role="dialog" aria-modal="true" aria-label="تفاصيل الطلب"><header class="top"><button class="icon-btn" data-act="close" aria-label="رجوع">' + ico('back') + '</button><b>#' + esc(j.invoiceNo) + '</b><span></span></header><div class="pad sheet-body">' +
      '<h1 class="cust">' + esc(j.customer || 'عميل') + '</h1><p class="addr">' + esc(j.address || 'من غير عنوان مكتوب') + '</p>' +
      '<p class="loc ' + (j.location ? 'ok' : '') + '">' + (j.location ? 'لوكيشن العميل محفوظ — الاتجاهات هتوديك عليه' : 'أول توصيل للعميل ده: مكانك وقت التسليم هيتحفظ') + '</p>' +
      (j.notes ? '<p class="notes">' + esc(j.notes) + '</p>' : '') +
      '<div class="amount card"><small>' + (j.collect ? 'المبلغ المطلوب تحصيله' : 'الطلب مدفوع — مفيش تحصيل') + '</small><b class="huge" dir="ltr">' + money(j.collect) + '</b></div>' +
      '<div class="two-btn">' + (j.phone ? '<a class="btn" href="tel:' + esc(j.phone) + '">' + ico('phone') + '<span>اتصال</span></a>' : '<span class="btn" aria-disabled="true">' + ico('phone') + '<span>مفيش رقم</span></span>') + '<a class="btn" target="_blank" rel="noopener" href="' + maps + '">' + ico('nav') + '<span>الاتجاهات</span></a></div>';
    if (sh.msg) h += '<p class="geo ' + (sh.kind || '') + '" role="alert">' + esc(sh.msg) + '</p>';
    if (sh.partial) h += '<label class="field">المبلغ اللي حصّلته فعلاً<input id="collected" inputmode="decimal" value="' + ((j.collect || 0) / 100) + '"></label>';
    if (sh.override) h += '<label class="field">ليه بتسلّم بعيد عن المكان؟<input id="why" maxlength="200" placeholder="مثلاً: العميل قابلني على أول الشارع"></label>';
    if (sh.problem) {
      h += '<h2 class="sec">إيه المشكلة؟</h2><div class="reasons">' + [['no_answer', 'العميل مابيردش'], ['unavailable', 'العميل مش موجود'], ['wrong_address', 'العنوان غلط'], ['refused', 'رفض يستلم'], ['reschedule', 'عايز ميعاد تاني'], ['other', 'سبب تاني']].map(function (r) { return '<button class="btn" data-fail="' + r[0] + '">' + r[1] + '</button>'; }).join('') + '</div>' +
        '<button class="btn ghost" data-act="problem-cancel">رجوع</button>';
    }
    h += '</div>';
    if (!done && !sh.problem && j.status === 'out') {
      h += '<div class="dock col"><button class="btn pri big" data-act="deliver"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? (sh.locating ? 'بنحدد مكانك…' : 'بنسجّل…') : sh.override ? 'تأكيد التسليم برا النطاق' : j.collect ? 'تأكيد التسليم والتحصيل' : 'تأكيد التسليم') + '</button>' +
        '<div class="dock-row">' + (j.collect && !sh.partial ? '<button class="btn ghost" data-act="partial">حصّلت مبلغ تاني</button>' : '') + '<button class="btn ghost bad" data-act="problem">مشكلة في التوصيل</button></div></div>';
    } else if (done) h += '<div class="dock"><p class="done">' + (pend ? 'اتسجّل على الموبايل — هيتبعت أول ما النت يرجع' : 'اتسلّم ✓') + '</p></div>';
    else if (j.status !== 'out') h += '<div class="dock"><p class="muted center">استلم الطلب الأول من شاشة الطلبات.</p></div>';
    return h + '</div>';
  }
  var lastSig = '', scrolls = {};
  function draw(fromPoll) {
    var ae = document.activeElement;
    if (fromPoll && ae && ae.tagName === 'INPUT' && $app.contains(ae)) return; // never wipe what the driver is typing
    var sig = JSON.stringify([!!S.session, S.tab, S.open, S.sheet, S.sel, S.busy, S.net, S.histF, S.err, queue().length, rd(RKEY, []).length, S.push, S.me && S.me.now ? S.me : null]);
    if (fromPoll && sig === lastSig) return; // nothing changed: keep the DOM (scroll, pressed states) as it is
    lastSig = sig;
    if (!S.session) { $app.innerHTML = loginView(); return; }
    $app.innerHTML = header() + (S.net ? '' : '<p class="offline-bar" role="status">من غير نت — التسليمات بتتحفظ على الموبايل وتتبعت لوحدها</p>') + '<div class="view">' + (S.tab === 'orders' ? ordersView() : S.tab === 'wallet' ? walletView() : historyView()) + '</div>' + tabs() + (S.open ? sheetView() : '');
    document.body.classList.toggle('has-dock', !!$app.querySelector('.view .dock'));
  }

  /* ---------- actions ---------- */
  function accept() {
    var ids = Object.keys(S.sel).filter(function (k) { return S.sel[k]; });
    if (!ids.length || S.busy) return;
    if (!navigator.onLine) { toast('محتاج نت علشان تستلم طلبات جديدة.', 'bad'); return; }
    S.busy = true; draw();
    req('POST', 'accept', { ids: ids, key: key('acc') }).then(function (r) {
      S.busy = false;
      if (expired(r)) return;
      if (r.status === 200) { S.sel = {}; toast(r.j.lost && r.j.lost.length ? 'استلمت ' + r.j.taken.length + ' — و' + r.j.lost.length + ' اتاخدوا من طيار تاني.' : 'بدأت الرحلة. ربنا معاك.'); }
      else if (r.status === 0) toast('مفيش نت. حاول تاني.', 'bad');
      else { S.sel = {}; toast(r.j.message_ar || 'ماقدرناش نستلم الطلبات.', 'bad'); }
      refresh();
    });
  }
  function deliver() {
    var j = findJob(S.open); if (!j || S.busy) return;
    var sh = S.sheet || (S.sheet = {});
    var collected = sh.partial ? Number(String((document.getElementById('collected') || {}).value || '').replace(',', '.')) : undefined;
    if (sh.partial && !(collected >= 0)) { sh.msg = 'اكتب المبلغ صح.'; sh.kind = 'bad'; draw(); return; }
    var why = sh.override ? String((document.getElementById('why') || {}).value || '').trim() : '';
    if (sh.override && !why) { sh.msg = 'اكتب السبب علشان الصيدلية تعرف.'; sh.kind = 'bad'; draw(); return; }
    S.busy = true; sh.locating = true; sh.msg = ''; draw();
    locate().then(function (g) {
      sh.locating = false; draw();
      if (g.err && !sh.override) {
        S.busy = false; sh.kind = 'bad';
        sh.msg = g.err === 'denied' ? 'الموبايل مانع اللوكيشن عن التطبيق. افتح الإعدادات واسمح بالموقع، أو سلّم بسبب مكتوب.' : 'مش قادرين نحدد مكانك. اطلع مكان مفتوح وحاول تاني.';
        sh.canOverride = true; draw(); return;
      }
      sh.k = sh.k || key('dlv');
      var body = { id: j.id, lat: g.lat, lng: g.lng, acc: g.acc, version: j.version, key: sh.k };
      if (collected !== undefined) body.collected = collected;
      if (sh.override) { body.override = true; body.overrideReason = why; }
      return req('POST', 'deliver', body).then(function (r) {
        S.busy = false;
        if (expired(r)) return;
        if (r.status === 200) { try { navigator.vibrate && navigator.vibrate(35); } catch (e) {} S.open = nextStop(j.id); S.sheet = null; toast('اتسلّم ✓ ' + (j.collect ? money(r.j.job.collected) : '')); return refresh(); }
        if (r.status === 0 || r.status >= 500) { enqueue('deliver', body); S.open = nextStop(j.id); S.sheet = null; toast('اتسجّل على الموبايل — هيتبعت لما النت يرجع.'); draw(); return; }
        if (r.j.code === 'DLV_GEOFENCE') {
          var gg = r.j.geo || {};
          sh.kind = 'bad'; sh.k = null;
          sh.msg = gg.code === 'far' ? 'إنت بعيد عن لوكيشن العميل بحوالي ' + gg.dist + ' متر. قرّب وحاول تاني، أو سلّم بسبب مكتوب.' : gg.code === 'weak' ? 'إشارة الـGPS ضعيفة (± ' + gg.acc + ' متر). استنى ثواني في مكان مفتوح وحاول تاني.' : 'مش قادرين نحدد مكانك.';
          if (gg.code === 'far' || gg.code === 'nogps') sh.override = true;
          draw(); return;
        }
        if (r.j.code === 'DLV_INVOICE_CHANGED') { sh.kind = 'warn'; sh.k = null; sh.msg = 'الفاتورة اتعدلت في الصيدلية. المبلغ الجديد ' + money(r.j.job.collect) + ' — راجعه وأكّد تاني.'; return refresh(); }
        sh.kind = 'bad'; sh.msg = r.j.message_ar || 'ماقدرناش نسجّل التسليم.'; sh.k = null; draw(); refresh();
      });
    });
  }
  function nextStop(doneId) {
    var me = S.me; if (!me || !me.trip) return null; var pend = pendingIds(); pend[doneId] = 1;
    var n = me.trip.jobs.find(function (x) { return x.id !== doneId && x.status === 'out' && !pend[x.id]; });
    return n ? n.id : null;
  }
  function fail(reason) {
    var j = findJob(S.open); if (!j || S.busy) return;
    var body = { id: j.id, reason: reason, key: key('fail') };
    S.busy = true; draw();
    req('POST', 'fail', body).then(function (r) {
      S.busy = false;
      if (expired(r)) return;
      if (r.status === 0 || r.status >= 500) enqueue('fail', body);
      else if (r.status !== 200) { toast(r.j.message_ar || 'ماقدرناش نسجّل المشكلة.', 'bad'); return refresh(); }
      toast('اتسجّلت المشكلة. رجّع الطلب للصيدلية.'); S.open = nextStop(j.id); S.sheet = null; refresh(); draw();
    });
  }
  function finish() {
    S.busy = true; draw();
    req('POST', 'trip/finish', {}).then(function (r) { S.busy = false; if (expired(r)) return; if (r.status === 200) toast('الرحلة خلصت. سلّم الفلوس للكاشير.'); else toast(r.j.message_ar || 'مفيش نت.', 'bad'); refresh(); });
  }

  $app.addEventListener('submit', function (e) {
    if (e.target.id !== 'loginForm') return; e.preventDefault();
    var f = e.target, name = f.name.value.trim(), pin = f.pin.value.trim();
    S.busy = true; S.err = ''; draw();
    req('POST', 'driver/login', { name: name, pin: pin }).then(function (r) {
      S.busy = false;
      if (r.status === 200) { S.session = { token: r.j.token, driver: r.j.driver, expires: r.j.expires }; wr(SKEY, S.session); S.tab = 'orders'; draw(); pushState().then(function () { draw(true); }); return refresh(); }
      S.err = r.status === 0 ? 'مفيش اتصال بالصيدلية. اتأكد من النت.' : (r.j.message_ar || 'ماقدرناش ندخلك.'); draw();
    });
  });
  $app.addEventListener('change', function (e) { var c = e.target.closest('[data-sel]'); if (c) { S.sel[c.dataset.sel] = c.checked; draw(); } });
  $app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab],[data-act],[data-open],[data-hist],[data-fail]'); if (!b) return;
    if (b.dataset.tab) { scrolls[S.tab] = window.scrollY; S.tab = b.dataset.tab; S.open = null; draw(); window.scrollTo(0, scrolls[S.tab] || 0); return; }
    if (b.dataset.open) { S.open = b.dataset.open; S.sheet = null; draw(); return; }
    if (b.dataset.hist) { S.histF = b.dataset.hist; draw(); return; }
    if (b.dataset.fail) return fail(b.dataset.fail);
    var a = b.dataset.act;
    if (a === 'logout') { if (queue().length && !window.confirm('فيه تسليمات لسه ما اتبعتتش. لو خرجت هتضيع. تخرج؟')) return; return logout(); }
    if (a === 'dismiss-rej') { wr(RKEY, null); return draw(); }
    if (a === 'push') return togglePush();
    if (a === 'accept') return accept();
    if (a === 'deliver') return deliver();
    if (a === 'finish') return finish();
    if (a === 'close') { S.open = null; S.sheet = null; return draw(); }
    if (a === 'partial') { (S.sheet = S.sheet || {}).partial = true; return draw(); }
    if (a === 'problem') { (S.sheet = S.sheet || {}).problem = true; return draw(); }
    if (a === 'problem-cancel') { S.sheet.problem = false; return draw(); }
  });
  window.addEventListener('online', function () { S.net = true; flush().then(refresh); });
  window.addEventListener('offline', function () { S.net = false; draw(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) flush().then(refresh); });
  setInterval(function () { if (!document.hidden && S.session) flush().then(refresh); }, 15000);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('/delivery/sw.js', { scope: '/delivery/' }).catch(function () {});
  openHash(location.hash); draw(); if (S.session) { flush().then(refresh); pushState().then(function () { draw(true); }); }
})();
