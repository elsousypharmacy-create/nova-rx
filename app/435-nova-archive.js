/* NOVA Rx — ARCH-01: invoice archive (this device, IndexedDB).
   localStorage holds ~5 MB; at 1000 invoices a day it is full on day 3 and the old 1000-invoice cap silently dropped
   invoices (and with them their effect on stock). Invoices older than yesterday (or beyond HOT_MAX, never today's)
   move here, oldest first. Before an invoice leaves localStorage its stock effect is added to the fold
   (novaStock._fold, a small localStorage record), so stock numbers stay exactly the same.
   Order of a move: archive write (IndexedDB, committed) → fold + pending ids → remove from the list → clear pending.
   A crash at any point is safe: pending ids are skipped by stock and finished on the next run. */
(function () {
  'use strict';
  var SK = 'nova-rx-sales-v1', RK = 'nova-rx-returns-v1', LK = 'nova-rx-lots-v1', JK = 'nova.receipt-transaction-v1';
  var HOT_MAX = 2000, BATCH = 400, DAY = 86400000;
  var api = { ready: false, available: false, runs: 0, moved: 0, lastError: null };
  window.novaArchive = api;
  if (!window.indexedDB || !window.novaSales || !window.novaStock || !window.novaStock._fold) return;
  api.available = true;
  var dbp = null;
  function open() {
    return dbp || (dbp = new Promise(function (res, rej) {
      var r = indexedDB.open('nova-rx-archive', 2);
      r.onupgradeneeded = function () {
        var d = r.result, st;
        if (!d.objectStoreNames.contains('sales')) { st = d.createObjectStore('sales', { keyPath: 'id' }); st.createIndex('at', 'at'); st.createIndex('number', 'number'); }
        if (!d.objectStoreNames.contains('returns')) { st = d.createObjectStore('returns', { keyPath: 'id' }); st.createIndex('saleId', 'saleId'); st.createIndex('at', 'at'); }
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
        if (!d.objectStoreNames.contains('ledger')) d.createObjectStore('ledger', { autoIncrement: true });
        if (!d.objectStoreNames.contains('outbox')) d.createObjectStore('outbox', { keyPath: 'key' });
        if (!d.objectStoreNames.contains('outboxParked')) { st = d.createObjectStore('outboxParked', { keyPath: 'key' }); st.createIndex('queuedAt', 'queuedAt'); }
      };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { dbp = null; rej(r.error); };
    }));
  }
  function tx(stores, mode, fn) {
    return open().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(stores, mode), out;
        try { out = fn(t); } catch (e) { try { t.abort(); } catch (_) {} rej(e); return; }
        t.oncomplete = function () { res(out); };
        t.onerror = function () { rej(t.error); };
        t.onabort = function () { rej(t.error || new Error('abort')); };
      });
    });
  }
  function req(r) { return new Promise(function (res, rej) { r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); }
  function readArr(k) { try { var a = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(a) ? a : null; } catch (_) { return null; } }
  function dayStart(t) { var x = new Date(t); x.setHours(0, 0, 0, 0); return x.getTime(); }
  function foldCopy() { return JSON.parse(JSON.stringify(window.novaStock._fold.state())); }
  function c9(x) { return Math.round(x * 1e9) / 1e9; }

  // Finish a move that was interrupted after the fold was written (the archive already has these invoices).
  function recover() {
    var f = foldCopy();
    if (!f.pending || !f.pending.length) return;
    var ids = new Set(f.pending), all = readArr(SK);
    if (!all) return;
    var keep = all.filter(function (s) { return !ids.has(s.id); });
    if (keep.length !== all.length) localStorage.setItem(SK, JSON.stringify(keep));
    f.pending = [];
    localStorage.setItem(window.novaStock._fold.KEY, JSON.stringify(f));
  }

  function runOnce() {
    if (localStorage.getItem(JK)) return Promise.resolve(0); // a receiving transaction is open: never move stock data under it
    recover();
    var all = readArr(SK), rets = readArr(RK) || [];
    rets.forEach(function (r) { if (Array.isArray(r.foldRestored)) window.novaStock._fold.applyRestore(r); }); // no-op when already applied
    if (!all || !all.length) return Promise.resolve(0);
    var now = Date.now(), today0 = dayStart(now), cutoff = today0 - DAY;
    // an invoice with a return from the last 15 minutes stays (the return can still be undone); the move is always the oldest run
    var recentRet = new Set(rets.filter(function (r) { return Date.parse(r.at) >= now - 15 * 60000; }).map(function (r) { return r.saleId; }));
    // Move only when needed: more than HOT_MAX invoices here (never today's), or localStorage getting full (then older than yesterday).
    var used = 0; try { for (var j = 0; j < localStorage.length; j++) { var kk = localStorage.key(j); used += kk.length + (localStorage.getItem(kk) || '').length; } } catch (_) {}
    var pressure = used > (Number(api.pressureChars) || 3600000);
    var critical = used > (Number(api.criticalChars) || 4600000); // nearly full: saving the next invoice matters more than the open-shift rule
    // invoices of the shift that is open now always stay (the drawer count reads them)
    var shiftFrom = today0; try { var so = JSON.parse(localStorage.getItem('nova-rx-shift-v1') || '{}') || {}, oa = Number(so.openedAt) || 0, ca = Number(so.closedAt) || 0; if (oa && !(ca >= oa)) shiftFrom = Math.min(today0, oa); } catch (_) {}
    var old = [], bad = [];
    var lowCut = Math.min(shiftFrom, today0);
    // newest first in storage → walk from the end; isolate corrupt entries and skip locked recent returns instead of halting all archiving
    for (var i = all.length - 1; i >= 0 && (old.length + bad.length) < BATCH; i--) {
      var s = all[i], t = s ? Date.parse(s.at) : NaN, left = all.length - old.length - bad.length, cap = Number(api.hotMax) > 0 ? Number(api.hotMax) : HOT_MAX;
      if (!s || !Array.isArray(s.lines) || !Number.isFinite(t)) { bad.push({ idx: i, raw: s }); continue; }
      var spillSameDay = critical || left > 4500;
      if (!spillSameDay && !((t < shiftFrom) && ((left > cap && t < today0) || (pressure && t < today0)))) break;
      if (recentRet.has(s.id)) continue;
      old.push(s);
    }
    if (!old.length && !bad.length) return moveOldReturns(all, rets, cutoff);
    var snap = [localStorage.getItem(LK), localStorage.getItem(RK), localStorage.getItem(window.novaStock._fold.KEY)];
    var d = old.length ? window.novaStock._fold.delta(old) : { sold: {}, lots: {}, perSale: {} };
    var ids = new Set(old.map(function (s) { return s.id; }));
    var badCounts = Object.create(null);
    bad.forEach(function (b) { var js = JSON.stringify(b.raw); badCounts[js] = (badCounts[js] || 0) + 1; });
    // returns move only when they are old too (unless critical pressure requires spilling)
    var oldRets = rets.filter(function (r) { return ids.has(r.saleId) && (Date.parse(r.at) < cutoff || critical); });
    var at = new Date(now).toISOString();
    return tx(['sales', 'returns'], 'readwrite', function (t) {
      var ss = t.objectStore('sales'), rs = t.objectStore('returns');
      old.forEach(function (s) { ss.put(Object.assign({}, s, { _fold: d.perSale[s.id] || null, _archivedAt: at })); });
      bad.forEach(function (b) {
        var qid = (b.raw && b.raw.id != null) ? String(b.raw.id) : ('corrupt-' + now + '-' + b.idx);
        ss.put({ id: qid, at: at, number: String((b.raw && b.raw.number) || qid), _corrupt: true, raw: b.raw, _archivedAt: at });
      });
      oldRets.forEach(function (r) { rs.put(r); });
    }).then(function () {
      // something changed stock or returns while writing: drop this round (the archive copy is harmless, put is by id)
      if (snap[0] !== localStorage.getItem(LK) || snap[1] !== localStorage.getItem(RK) || snap[2] !== localStorage.getItem(window.novaStock._fold.KEY) || localStorage.getItem(JK)) return -1;
      var f = foldCopy(), k, id;
      for (k in d.sold) f.sold[k] = c9((Number(f.sold[k]) || 0) + d.sold[k]);
      for (k in d.lots) { var m = f.lots[k] || (f.lots[k] = {}); for (id in d.lots[k]) m[id] = c9((Number(m[id]) || 0) + d.lots[k][id]); }
      f.pending = Array.from(ids); f.count = (Number(f.count) || 0) + old.length; f.at = at;
      localStorage.setItem(window.novaStock._fold.KEY, JSON.stringify(f));
      var fresh = readArr(SK) || [];
      localStorage.setItem(SK, JSON.stringify(fresh.filter(function (s) {
        if (s && ids.has(s.id)) return false;
        if (bad.length && (!s || !Array.isArray(s.lines) || !Number.isFinite(Date.parse(s.at)))) {
          var js = JSON.stringify(s);
          if (badCounts[js] > 0) { badCounts[js]--; return false; }
        }
        return true;
      })));
      if (oldRets.length) {
        var rid = new Set(oldRets.map(function (r) { return r.id; })), fr = readArr(RK) || [];
        localStorage.setItem(RK, JSON.stringify(fr.filter(function (r) { return !rid.has(r.id); })));
      }
      f.pending = [];
      localStorage.setItem(window.novaStock._fold.KEY, JSON.stringify(f));
      api.moved += old.length;
      var cachedAny = false;
      old.forEach(function (s) {
        var ts = Date.parse(s.at);
        if (ts >= lowCut || (cache.from < Infinity && ts >= cache.from)) {
          addCache(Object.assign({}, s, { _fold: d.perSale[s.id] || null, _archivedAt: at }), null);
          cache.extraIds.add(s.id);
          cachedAny = true;
        }
      });
      if (cache.from < Infinity || cachedAny) {
        oldRets.forEach(function (r) { addCache(null, r); cachedAny = true; });
        if (cachedAny) changed();
      }
      return old.length + bad.length;
    });
  }

  // Returns left behind (their invoice is archived) move once they are older than yesterday.
  function moveOldReturns(all, rets, cutoff) {
    var hot = new Set(all.map(function (s) { return s.id; }));
    var mv = rets.filter(function (r) { return !hot.has(r.saleId) && Date.parse(r.at) < cutoff; });
    if (!mv.length) return Promise.resolve(0);
    var snap = localStorage.getItem(RK);
    return tx(['returns'], 'readwrite', function (t) { var rs = t.objectStore('returns'); mv.forEach(function (r) { rs.put(r); }); }).then(function () {
      if (snap !== localStorage.getItem(RK)) return -1;
      var rid = new Set(mv.map(function (r) { return r.id; }));
      localStorage.setItem(RK, JSON.stringify((readArr(RK) || []).filter(function (r) { return !rid.has(r.id); })));
      return 0;
    });
  }

  // Stock movement log (append-only): keep the newest LEDGER_KEEP in localStorage, older ones move here in order.
  var LGK = 'nova.stock.ledger', OBK = 'nova.outbox', LEDGER_MAX = 4000, LEDGER_KEEP = 3000, PEND_MAX = 1500, PEND_LOW = 500;
  function trimLedger() {
    var a = readArr(LGK);
    if (!a || a.length <= LEDGER_MAX) return Promise.resolve(0);
    var mv = a.slice(0, a.length - LEDGER_KEEP), first = JSON.stringify(mv[0]), last = JSON.stringify(mv[mv.length - 1]);
    return tx(['ledger'], 'readwrite', function (t) { var st = t.objectStore('ledger'); mv.forEach(function (m) { st.add(m); }); }).then(function () {
      var f = readArr(LGK);
      if (!f || localStorage.getItem(JK) || JSON.stringify(f[0]) !== first || JSON.stringify(f[mv.length - 1]) !== last) return -1;
      localStorage.setItem(LGK, JSON.stringify(f.slice(mv.length)));
      return mv.length;
    });
  }
  // Sync queue: sent (synced/resolved) entries older than a day move to the archive; pending entries beyond PEND_MAX are
  // parked here (oldest first) and come back when fewer than PEND_LOW are waiting. Nothing is ever dropped.
  function trimOutbox() {
    var a = readArr(OBK);
    if (!a) return Promise.resolve(0);
    var now = Date.now(), done = a.filter(function (e) { return (e.status === 'synced' || e.status === 'resolved') && now - (Date.parse(e.syncedAt) || Number(e.syncedAt) || Number(e.queuedAt) || now) > DAY; });
    var pend = a.filter(function (e) { return e.status === 'pending'; });
    var park = pend.length > PEND_MAX ? pend.slice().sort(function (x, y) { return (x.queuedAt || 0) - (y.queuedAt || 0); }).slice(0, pend.length - PEND_MAX) : [];
    if (done.length) {
      return tx(['outbox'], 'readwrite', function (t) { var st = t.objectStore('outbox'); done.forEach(function (e) { st.put(e); }); }).then(function () {
        var ks = new Set(done.map(function (e) { return e.key; })), f = readArr(OBK) || [];
        localStorage.setItem(OBK, JSON.stringify(f.filter(function (e) { return !(ks.has(e.key) && (e.status === 'synced' || e.status === 'resolved')); })));
        return done.length;
      });
    }
    if (park.length) {
      return tx(['outboxParked'], 'readwrite', function (t) { var st = t.objectStore('outboxParked'); park.forEach(function (e) { st.put(e); }); }).then(function () {
        var ks = new Set(park.map(function (e) { return e.key; })), f = readArr(OBK) || [];
        localStorage.setItem(OBK, JSON.stringify(f.filter(function (e) { return !(ks.has(e.key) && e.status === 'pending'); })));
        return park.length;
      });
    }
    if (pend.length < PEND_LOW) {
      return open().then(function (d) { return req(d.transaction(['outboxParked'], 'readonly').objectStore('outboxParked').index('queuedAt').getAll(null, PEND_LOW)); }).then(function (back) {
        if (!back.length) return 0;
        var f = readArr(OBK) || [], have = new Set(f.map(function (e) { return e.key; }));
        localStorage.setItem(OBK, JSON.stringify(f.concat(back.filter(function (e) { return !have.has(e.key); }))));
        return tx(['outboxParked'], 'readwrite', function (t) { var st = t.objectStore('outboxParked'); back.forEach(function (e) { st.delete(e.key); }); }).then(function () { return 0; });
      });
    }
    return Promise.resolve(0);
  }

  var running = null;
  function run() {
    if (running) return running;
    api.runs++;
    var total = 0;
    var loop = function (n) { return runOnce().then(function (moved) { if (moved > 0) { total += moved; if (n < 50) return loop(n + 1); } return total; }); };
    var job = function () { return loop(0).then(function (n) { return trimLedger().then(function () { return trimOutbox(); }).then(function () { return trimOutbox(); }).then(function () { return n; }); }); };
    var p = (navigator.locks && navigator.locks.request) ? navigator.locks.request('nova-archive', { ifAvailable: true }, function (lock) { return lock ? job() : 0; }) : job();
    running = p.then(function (n) { running = null; api.lastError = null; return n; }, function (e) { running = null; api.lastError = String(e && e.message || e); return 0; });
    return running;
  }
  var timer = 0;
  // at most one run per window: a pending timer is NOT pushed back by the next sale (at one invoice every few seconds a
  // reset-on-every-sale debounce never fired — found in the 1000-invoice stress day)
  function schedule(ms) { if (timer) return; timer = setTimeout(function () { timer = 0; (window.requestIdleCallback || setTimeout)(function () { run(); }, { timeout: 5000 }); }, ms); }
  var add0 = window.novaSales.add;
  window.novaSales.add = function () { var r = add0.apply(this, arguments); if (r) schedule(20000); return r; };

  // ARCH-02: screen cache — the archived invoices (and their returns) of the periods a screen asked for, plus single invoices found
  // by number. Stock never reads it. When something new lands, screens get a 'nova-archive-loaded' event and redraw.
  var cache = { sales: [], returns: [], from: Infinity, extraIds: new Set(), loading: null };
  api.cache = cache;
  function addCache(s, r) {
    if (s && !cache.sales.some(function (x) { return x.id === s.id; })) cache.sales.push(s);
    if (r && !cache.returns.some(function (x) { return x.id === r.id; })) cache.returns.push(r);
  }
  function changed() { try { if (window.novaMemo && window.novaMemo.clear) window.novaMemo.clear(); } catch (_) {} try { window.dispatchEvent(new Event('nova-archive-loaded')); } catch (_) {} }
  var pendingFrom = Infinity;
  api.ensure = function (fromMs) {
    fromMs = Number(fromMs);
    if (!Number.isFinite(fromMs) || fromMs >= cache.from) return Promise.resolve(false);
    if (cache.loading) { pendingFrom = Math.min(pendingFrom, fromMs); return cache.loading.then(function () { return fromMs < cache.from ? api.ensure(fromMs) : false; }); }
    var to = cache.from === Infinity ? '9999' : new Date(cache.from).toISOString(), from = new Date(fromMs).toISOString();
    cache.loading = open().then(function (d) {
      var t = d.transaction(['sales', 'returns'], 'readonly');
      return Promise.all([req(t.objectStore('sales').index('at').getAll(IDBKeyRange.bound(from, to, false, true))), req(t.objectStore('returns').index('at').getAll(IDBKeyRange.lowerBound(from)))]);
    }).then(function (r) {
      r[0].forEach(function (s) { addCache(s, null); }); r[1].forEach(function (x) { addCache(null, x); });
      cache.from = fromMs; cache.loading = null; changed();
      if (pendingFrom < cache.from) { var nxt = pendingFrom; pendingFrom = Infinity; api.ensure(nxt); }
      return true;
    }, function (e) { pendingFrom = Infinity; cache.loading = null; api.lastError = String(e && e.message || e); return false; });
    return cache.loading;
  };
  // One invoice by number or id (search box): adds it with its returns to the cache. Resolves the invoice or null.
  api.lookup = function (idOrNumber) {
    return api.getSale(idOrNumber).then(function (s) {
      if (!s) return null;
      return api.returnsOf(s.id).then(function (rs) { addCache(s, null); cache.extraIds.add(s.id); rs.forEach(function (x) { addCache(null, x); }); changed(); return s; });
    }).catch(function () { return null; });
  };

  // ARCH-02: backups. dump() = everything in the archive; replaceAll() puts a backup's archive back (after the localStorage keys).
  var STORES = ['sales', 'returns', 'ledger', 'outbox', 'outboxParked'];
  api.dump = function () {
    return open().then(function (d) { var t = d.transaction(STORES, 'readonly'); return Promise.all(STORES.map(function (n) { return req(t.objectStore(n).getAll()); })); })
      .then(function (r) { var o = {}; STORES.forEach(function (n, i) { o[n] = r[i]; }); return o; });
  };
  api.replaceAll = function (a) {
    return tx(STORES, 'readwrite', function (t) {
      STORES.forEach(function (n) { var st = t.objectStore(n); st.clear(); (Array.isArray(a && a[n]) ? a[n] : []).forEach(function (v) { if (n === 'ledger') st.add(v); else st.put(v); }); });
    }).then(function () { cache.sales = []; cache.returns = []; cache.from = Infinity; cache.extraIds = new Set(); changed(); return true; });
  };
  api.ids = function () { return open().then(function (d) { var t = d.transaction(['sales', 'returns'], 'readonly'); return Promise.all([req(t.objectStore('sales').getAllKeys()), req(t.objectStore('returns').getAllKeys())]); }).then(function (r) { return { sales: r[0], returns: r[1] }; }); };

  // Read side (for screens that need older invoices; newest first).
  api.run = run;
  api.count = function () { return tx(['sales'], 'readonly', function (t) { return req(t.objectStore('sales').count()); }).then(function (p) { return p; }); };
  api.getSale = function (idOrNumber) {
    var raw = String(idOrNumber || '').trim();
    var up = raw.toUpperCase();
    var pad = /^\d+$/.test(raw) ? ('S-' + raw.padStart(6, '0')) : (/^S-\d+$/.test(up) ? ('S-' + up.slice(2).padStart(6, '0')) : '');
    return open().then(function (d) {
      var t = d.transaction(['sales'], 'readonly'), st = t.objectStore('sales'), ix = st.index('number');
      return req(st.get(raw)).then(function (s) { return s || req(ix.get(raw)); })
        .then(function (s) { return s || (up && up !== raw ? req(ix.get(up)) : null); })
        .then(function (s) { return s || (pad && pad !== raw && pad !== up ? req(ix.get(pad)) : null); });
    }).then(function (s) { return s || null; });
  };
  api.salesBetween = function (fromIso, toIso) {
    return open().then(function (d) {
      var st = d.transaction(['sales'], 'readonly').objectStore('sales');
      return req(st.index('at').getAll(IDBKeyRange.bound(String(fromIso), String(toIso)))).then(function (a) { return a.reverse(); });
    });
  };
  api.returnsOf = function (saleId) { return open().then(function (d) { return req(d.transaction(['returns'], 'readonly').objectStore('returns').index('saleId').getAll(String(saleId))); }); };
  api.all = function () { return open().then(function (d) { var t = d.transaction(['sales', 'returns'], 'readonly'); return Promise.all([req(t.objectStore('sales').getAll()), req(t.objectStore('returns').getAll())]); }).then(function (r) { return { sales: r[0], returns: r[1] }; }); };
  open().then(function () { api.ready = true; schedule(8000); }, function (e) { api.available = false; api.lastError = String(e && e.message || e); });
})();
