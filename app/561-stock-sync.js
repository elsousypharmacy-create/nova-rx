/* NOVA Rx — PHASE1-SS one stock source (lazy). The counter device is the stock truth during the pilot. Sales, returns and
   receipts already reach the server, but stock counts, manual lots, adjustments, supplier returns, open-box parts and
   opening stock lived only here, so the server drifted. This module sends the device's on-hand per product to the server
   (outbox op 'stock' -> ledger 'stock_set'); the server appends one movement per product that brings its total to it.
   When: after any change to the lot stores (3 s after the last write, changed products only), after every shift closing and
   once a day (every product), and once on the first run. Only while the server link is on for this device (novaBackend).
   Numbers: on-hand of every lot (expired and recalled included: they are on the shelf) in BASE units (tablet > strip > box,
   the same rule as the sale sync). Ops still waiting in this device's outbox are listed as `pending` and their effect is
   taken out of the number, so the server lands on the device's on-hand whether they apply before or after this op.
   Reason is always 'snapshot' (the device's own count of itself): the detailed why stays in the local adjustment / count
   records and in the full backup. Never blocks selling; any error waits for the next trigger. Exposes window.novaStockSync. */
(function (root) {
  'use strict';

  var STATE_KEY = 'nova-rx-stock-sync-v1';
  var LOTS_KEY = 'nova-rx-lots-v1', FRAC_KEY = 'nova-rx-lot-frac-v1', TX_KEY = 'nova.receipt-transaction-v1';
  var WATCH = { 'nova-rx-lots-v1': 1, 'nova-rx-lot-frac-v1': 1, 'nova-rx-stock-adjust-v1': 1, 'nova-rx-packaging-v1': 1 };
  var CLOSINGS_KEY = 'nova-rx-shift-closings-v1';
  var CHUNK = 200, DEBOUNCE_MS = 3000, DAY_MS = 24 * 60 * 60 * 1000;
  var timer = null, wantFull = false, busy = false;

  function rd(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function enabled() { try { return localStorage.getItem('novaBackend.enabled') === 'true'; } catch (e) { return false; } }
  function state() { var s = rd(STATE_KEY, null); return s && s.v === 1 && s.sent && typeof s.sent === 'object' ? s : { v: 1, sent: {}, fullAt: '', closings: 0, n: 0 }; }
  function save(s) { try { localStorage.setItem(STATE_KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
  function outbox() { return root.NovaOutbox && root.NovaOutbox.createOutbox(localStorage, 'nova.outbox'); }
  function deviceId() { var v = ''; try { v = localStorage.getItem('nova.device.id') || ''; } catch (e) {} return String(v).replace(/[^A-Za-z0-9_\-]/g, '') || 'dev'; }

  function products() { return (root.NOVA_DEMO && root.NOVA_DEMO.products) || []; }
  function prodIndex() {
    var m = Object.create(null);
    products().forEach(function (p) { if (!p) return; [p.key, p.barcode, p.name, p.id].forEach(function (k) { if (k != null && k !== '' && !(String(k) in m)) m[String(k)] = p; }); });
    return m;
  }
  function codeOf(p, key) { return String((p && (p.barcode || p.name)) || key || '').trim(); }
  function basePerBox(item) {
    try {
      var U = root.novaUnits, v = U && U.validatePackaging(U.getPackaging(item));
      var pb = v && v.ok && v.perBox ? v.perBox : { box: 1 };
      var n = Number(pb.tablet || pb.strip || 1);
      return { n: Number.isSafeInteger(n) && n > 0 ? n : 1, unit: pb.tablet ? 'tablet' : (pb.strip ? 'strip' : 'box') };
    } catch (e) { return { n: 1, unit: 'box' }; }
  }

  /* The device's on-hand per server code, in base units. Lot items: every lot. Items without lots: catalog stock minus sold. */
  function snapshot() {
    var S = root.novaStock, idx = prodIndex(), out = Object.create(null), keys = Object.create(null);
    if (!S || typeof S.lots !== 'function') return null;
    rd(LOTS_KEY, []).forEach(function (x) { if (x && typeof x.key === 'string' && x.key) keys[x.key] = 1; });
    rd(FRAC_KEY, []).forEach(function (x) { if (x && typeof x.key === 'string' && x.key) keys[x.key] = 1; });
    Object.keys(keys).forEach(function (k) {
      var p = idx[k], code = codeOf(p, k), boxes = 0;
      (S.lots(k) || []).forEach(function (l) { boxes += Number(l.onHand) || 0; });
      var b = basePerBox(p || k);
      out[code] = { code: code, name: String((p && p.name) || code).slice(0, 200), qty: Math.max(0, Math.round(boxes * b.n)), unit: b.unit, perBox: b.n };
    });
    var held = Object.create(null); // held for an open invoice is still on the shelf
    (S.holds ? S.holds() : []).forEach(function (h) { if (h && h.key) held[h.key] = (held[h.key] || 0) + (Number(h.qty) || 0); });
    products().forEach(function (p) {
      var k = S.keyOf(p), code = codeOf(p, k);
      if (!code || keys[k] || out[code] || !Number.isFinite(Number(p.stock))) return;
      var a = Number(S.available(k, '__stock_sync__')) + (held[k] || 0);
      if (!Number.isFinite(a)) return;
      var b = basePerBox(p);
      out[code] = { code: code, name: String(p.name || code).slice(0, 200), qty: Math.max(0, Math.round(a * b.n)), unit: b.unit, perBox: b.n };
    });
    return out;
  }

  /* Effect of this device's ops still waiting to be sent (or held for review): sales -qty, returns and receipts +qty. */
  function pendingEffects(ob) {
    var list = [];
    (ob ? ob.all() : []).forEach(function (e) {
      if (!e || (e.status !== 'pending' && e.status !== 'review') || !e.payload) return;
      var p = e.payload, sign = !p.op ? -1 : (p.op === 'return' || p.op === 'receipt' ? 1 : 0);
      if (!sign || !Array.isArray(p.lines)) return;
      p.lines.forEach(function (l) { var q = Number(l && l.qty); if (l && typeof l.code === 'string' && Number.isSafeInteger(q) && q > 0) list.push({ key: e.key, code: l.code.trim(), delta: sign * q }); });
    });
    return list;
  }

  function run(full) {
    if (busy || !enabled()) return { ok: false, skipped: true };
    try { if (localStorage.getItem(TX_KEY)) { schedule(full); return { ok: false, skipped: true }; } } catch (e) { return { ok: false }; }
    var ob = outbox(); if (!ob) return { ok: false, error: 'no-outbox' };
    busy = true;
    try {
      var st = state(), snap = snapshot();
      if (!snap) return { ok: false, error: 'no-stock' };
      full = full || !st.fullAt;
      Object.keys(st.sent).forEach(function (c) { if (!snap[c]) snap[c] = { code: c, name: c, qty: 0 }; }); // gone from the device = 0
      // Diff: what moved since the last send (an item never sent counts as 0, so empty catalog items are skipped).
      // Full: everything on the shelf, plus anything that was on it at the last send.
      var was = function (c) { return Number(st.sent[c]) || 0; };
      var changed = Object.keys(snap).filter(function (c) { return full ? (snap[c].qty > 0 || was(c) !== 0) : was(c) !== snap[c].qty; });
      var pend = pendingEffects(ob), shift = Object.create(null);
      pend.forEach(function (x) { shift[x.code] = (shift[x.code] || 0) + x.delta; });
      var rows = [];
      changed.forEach(function (c) {
        var q = snap[c].qty - (shift[c] || 0);
        if (q >= 0) rows.push({ code: c, name: snap[c].name, qty: q, unit: snap[c].unit, perBox: snap[c].perBox, dev: snap[c].qty });
      });
      var at = new Date().toISOString(), queued = 0;
      for (var i = 0; i < rows.length; i += CHUNK) {
        var part = rows.slice(i, i + CHUNK), codes = Object.create(null);
        part.forEach(function (r) { codes[r.code] = 1; });
        st.n = (st.n || 0) + 1;
        var id = 'stk:' + deviceId() + ':' + Date.now().toString(36) + '-' + st.n.toString(36);
        ob.enqueue({ id: id, op: 'stock', reason: 'snapshot', at: at,
          products: part.map(function (r) { return { code: r.code, name: r.name, qty: r.qty, unit: r.unit || 'box', perBox: r.perBox || 1 }; }),
          pending: pend.filter(function (x) { return codes[x.code]; }) });
        part.forEach(function (r) { if (r.dev === 0) delete st.sent[r.code]; else st.sent[r.code] = r.dev; }); // 0 = never sent
        queued++;
        save(st); // after each enqueue: a crash re-sends at most one part (same numbers, harmless)
      }
      if (full) { st.fullAt = at; st.closings = closingsCount(); }
      save(st);
      return { ok: true, queued: queued, products: rows.length, full: !!full };
    } catch (e) {
      return { ok: false, error: String(e && e.message || e) };
    } finally { busy = false; }
  }

  function closingsCount() { var a = rd(CLOSINGS_KEY, []); return Array.isArray(a) ? a.length : 0; }
  function schedule(full) {
    if (full) wantFull = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () { timer = null; var f = wantFull; wantFull = false; run(f); }, DEBOUNCE_MS);
  }
  function due() {
    var st = state();
    if (!st.fullAt) return true;
    if (closingsCount() !== (st.closings || 0)) return true; // a shift was closed since the last full copy
    var t = Date.parse(st.fullAt); return !isFinite(t) || Date.now() - t >= DAY_MS;
  }

  // Watch the stock stores: any write there (this tab) schedules a run. Writers go through Storage.prototype.setItem.
  try {
    var S0 = root.Storage && root.Storage.prototype;
    if (S0 && !S0.__novaStockSync) {
      var set0 = S0.setItem;
      S0.setItem = function (k, v) { var r = set0.apply(this, arguments); try { if (this === root.localStorage && enabled()) { if (WATCH[k]) schedule(false); else if (k === CLOSINGS_KEY) schedule(true); } } catch (e) {} return r; };
      S0.__novaStockSync = true;
    }
  } catch (e) {}

  root.novaStockSync = { run: run, snapshot: snapshot, due: due, _state: state };

  if (typeof document !== 'undefined') {
    var start = function () { if (enabled()) schedule(due()); setInterval(function () { if (enabled() && due()) schedule(true); }, 10 * 60 * 1000); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }
})(typeof window !== 'undefined' ? window : this);
