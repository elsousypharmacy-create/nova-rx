/* #99 Offers and coupons (lazy screen). Engine used by the sale screen (app/120) + coupon box at checkout + settings card.
   Data (this device): localStorage 'nova-rx-offers-v1' = { offers: [...], coupons: [...] }.
   - offer type 'bxgy': buy X get Y free on the SAME item (every X+Y units, Y are free).
   - offer type 'pct': percent off a list of items (barcodes) and/or categories, inside a date range.
   - coupon: typed code at checkout, one use per sale, fixed or percent, minimum invoice amount, optional end date / max uses.
   Offer and coupon discounts are NOT manual discounts: the manager-approval limit only looks at manual discounts.
   Only a manager / owner may add or stop an offer (when accounts exist; fails closed if the account module is missing). */
(function () {
  'use strict';
  var KEY = 'nova-rx-offers-v1';
  function en() { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (_) { return false; } }
  function tr(a, e) { return en() ? e : a; }
  function r2(x) { return Math.round((x + Number.EPSILON) * 100) / 100; }
  function f2(x) { return Math.floor((x + 1e-9) * 100) / 100; }
  function norm(s) { return String(s == null ? '' : s).trim().toLowerCase(); }
  function canEdit() {
    var A = window.novaAuth;
    if (!A || typeof A.hasAccounts !== 'function') return false;
    try {
      if (!A.hasAccounts()) return true;
      var me = A.current && A.current();
      return !!(me && (me.role === 'manager' || me.role === 'owner'));
    } catch (_) { return false; }
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && Array.isArray(s.offers) && Array.isArray(s.coupons)) return s;
    } catch (_) { /* empty */ }
    return { offers: [], coupons: [] };
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (_) { return false; } }
  function dayStart(d) { var t = d ? new Date(d + 'T00:00:00').getTime() : NaN; return isFinite(t) ? t : null; }
  function dayEnd(d) { var t = d ? new Date(d + 'T23:59:59.999').getTime() : NaN; return isFinite(t) ? t : null; }
  function inRange(o, now) {
    var a = dayStart(o.from), b = dayEnd(o.to);
    return (a == null || now >= a) && (b == null || now <= b);
  }
  function matches(o, l) {
    var ids = o.items || [], cats = o.categories || [];
    var b = norm(l.barcode), p = norm(l.productId), c = norm(l.category);
    return (!!b && ids.indexOf(b) >= 0) || (!!p && ids.indexOf(p) >= 0) || (!!c && cats.indexOf(c) >= 0);
  }
  function offerLabel(o) {
    return o.name || (o.type === 'bxgy' ? tr('اشتري ' + o.buy + ' وخد ' + o.get, 'Buy ' + o.buy + ' get ' + o.get) : tr('خصم ' + o.pct + '%', o.pct + '% off'));
  }

  /* lines: [{barcode, productId, category, qty, gross, discount}] (gross = qty x price before any discount; discount = manual line discount)
     o: { coupon, now }  ->  { total, offerTotal, couponDiscount, lines: [null | {discount, name}], coupon: null | {code, discount}, couponError } */
  function evaluate(lines, o) {
    o = o || {};
    var s = load(), now = o.now || Date.now();
    var res = { total: 0, offerTotal: 0, couponDiscount: 0, lines: [], coupon: null, couponError: null };
    var base = 0;
    (lines || []).forEach(function (l) {
      var qty = Number(l.qty) || 0, net = Math.max(0, (Number(l.gross) || 0) - (Number(l.discount) || 0));
      var best = 0, bestOffer = null;
      if (qty > 0 && net > 0) {
        s.offers.forEach(function (of) {
          if (!of.active || !inRange(of, now) || !matches(of, l)) return;
          var d = 0;
          if (of.type === 'bxgy') {
            var free = Math.floor(qty / (of.buy + of.get)) * of.get;
            d = free > 0 ? net * free / qty : 0;
          } else if (of.type === 'pct') d = net * of.pct / 100;
          d = Math.min(f2(net), r2(d));
          if (d > best) { best = d; bestOffer = of; }
        });
      }
      res.lines.push(best > 0 ? { discount: best, name: offerLabel(bestOffer), id: bestOffer.id } : null);
      res.offerTotal = r2(res.offerTotal + best);
      base += net - best;
    });
    var code = String(o.coupon || '').trim().toUpperCase();
    if (code) {
      var c = null;
      s.coupons.forEach(function (x) { if (x.code === code) c = x; });
      if (!c) res.couponError = 'unknown';
      else if (!c.active) res.couponError = 'inactive';
      else if (!inRange(c, now)) res.couponError = 'expired';
      else if (c.maxUses && (c.uses || []).length >= c.maxUses && (c.uses || []).indexOf(o.saleId) < 0) res.couponError = 'used-up';
      else if (base <= 0 || base + 1e-9 < (Number(c.min) || 0)) res.couponError = 'below-min';
      else {
        var d = Math.min(f2(base), r2(c.kind === 'pct' ? base * c.value / 100 : c.value));
        if (d > 0) { res.couponDiscount = d; res.coupon = { code: code, discount: d, kind: c.kind, value: c.value }; }
        else res.couponError = 'below-min';
      }
    }
    res.total = r2(res.offerTotal + res.couponDiscount);
    return res;
  }

  /* Record that a coupon was used by a sale (idempotent per sale id). */
  function commit(saleId, code) {
    code = String(code || '').trim().toUpperCase();
    if (!code || !saleId) return false;
    var s = load(), hit = false;
    s.coupons.forEach(function (c) {
      if (c.code !== code) return;
      c.uses = c.uses || [];
      if (c.uses.indexOf(saleId) < 0) c.uses.push(saleId);
      hit = true;
    });
    return hit && save(s);
  }

  function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function list(l) { return String(l || '').split(/[\s,،;]+/).map(norm).filter(Boolean); }
  function fail(e) { return { ok: false, error: e }; }
  function buildOffer(d) {
    d = d || {};
    var o = { id: uid('o'), type: d.type, active: true, from: d.from || '', to: d.to || '', items: list(d.items), categories: list(d.categories), createdAt: new Date().toISOString() };
    if (o.from && dayStart(o.from) == null || o.to && dayEnd(o.to) == null) return fail('bad-date');
    if (o.from && o.to && o.to < o.from) return fail('bad-date');
    if (d.type === 'bxgy') {
      o.buy = Number(d.buy); o.get = Number(d.get); o.categories = [];
      if (!(isFinite(o.buy) && isFinite(o.get) && o.buy >= 1 && o.get >= 1 && Math.floor(o.buy) === o.buy && Math.floor(o.get) === o.get)) return fail('bad-number');
      if (!o.items.length) return fail('need-items');
    } else if (d.type === 'pct') {
      o.pct = Number(d.pct);
      if (!(o.pct > 0 && o.pct <= 100)) return fail('bad-number');
      if (!o.items.length && !o.categories.length) return fail('need-items');
    } else return fail('bad-type');
    return { ok: true, o: o };
  }
  function addOffer(d) {
    if (!canEdit()) return fail('forbidden');
    var r = buildOffer(d); if (!r.ok) return r;
    var s = load(); s.offers.push(r.o);
    return save(s) ? { ok: true, offer: r.o } : fail('storage');
  }
  function buildCoupon(d) {
    d = d || {};
    var code = String(d.code || '').trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,20}$/.test(code)) return fail('bad-code');
    var c = { code: code, kind: d.kind === 'fixed' ? 'fixed' : d.kind === 'pct' ? 'pct' : '', value: Number(d.value), min: d.min === '' || d.min == null ? 0 : Number(d.min), to: d.to || '', from: '', active: true, uses: [] };
    if (!c.kind || !(isFinite(c.value) && c.value > 0) || (c.kind === 'pct' && c.value > 100)) return fail('bad-number');
    if (c.kind === 'fixed') c.value = r2(c.value);
    if (!(isFinite(c.min) && c.min >= 0)) return fail('bad-number');
    if (c.to && dayEnd(c.to) == null) return fail('bad-date');
    if (d.maxUses !== '' && d.maxUses != null) { c.maxUses = Number(d.maxUses); if (!(isFinite(c.maxUses) && c.maxUses >= 1) || Math.floor(c.maxUses) !== c.maxUses) return fail('bad-number'); }
    return { ok: true, c: c };
  }
  function addCoupon(d) {
    if (!canEdit()) return fail('forbidden');
    var r = buildCoupon(d); if (!r.ok) return r;
    var s = load();
    if (s.coupons.some(function (x) { return x.code === r.c.code; })) return fail('duplicate');
    s.coupons.push(r.c);
    return save(s) ? { ok: true, coupon: r.c } : fail('storage');
  }
  /* R234: edit in place (same row, same id / code, active state + history kept) and permanent delete (with the removed record handed back for undo) */
  function keyOf(kind, x) { return kind === 'coupon' ? x.code : x.id; }
  function arr(s, kind) { return kind === 'coupon' ? s.coupons : s.offers; }
  function update(kind, key, d) {
    if (!canEdit()) return fail('forbidden');
    var s = load(), a = arr(s, kind), idx = -1;
    a.forEach(function (x, k) { if (keyOf(kind, x) === key) idx = k; });
    if (idx < 0) return fail('not-found');
    var old = a[idx], r;
    if (kind === 'coupon') {
      r = buildCoupon(Object.assign({}, d, { code: key })); if (!r.ok) return r;
      r.c.active = old.active; r.c.uses = old.uses || []; if (old.stoppedAt) r.c.stoppedAt = old.stoppedAt; if (old.createdAt) r.c.createdAt = old.createdAt;
      a[idx] = r.c;
    } else {
      r = buildOffer(d); if (!r.ok) return r;
      r.o.id = old.id; r.o.active = old.active; r.o.createdAt = old.createdAt; if (old.stoppedAt) r.o.stoppedAt = old.stoppedAt;
      a[idx] = r.o;
    }
    return save(s) ? { ok: true, before: old, after: a[idx], index: idx } : fail('storage');
  }
  function remove(kind, key) {
    if (!canEdit()) return fail('forbidden');
    var s = load(), a = arr(s, kind), idx = -1;
    a.forEach(function (x, k) { if (keyOf(kind, x) === key) idx = k; });
    if (idx < 0) return fail('not-found');
    var rec = a.splice(idx, 1)[0];
    return save(s) ? { ok: true, rec: rec, index: idx } : fail('storage');
  }
  /* put a record back: replace = true swaps the record with the same key (undo of an edit), false re-inserts a deleted one at its old place */
  function restore(kind, rec, index, replace) {
    if (!canEdit()) return fail('forbidden');
    var s = load(), a = arr(s, kind), key = keyOf(kind, rec), idx = -1;
    a.forEach(function (x, k) { if (keyOf(kind, x) === key) idx = k; });
    if (idx >= 0) { if (!replace) return fail('duplicate'); a[idx] = rec; }
    else a.splice(Math.min(Math.max(index | 0, 0), a.length), 0, rec);
    return save(s) ? { ok: true } : fail('storage');
  }
  function stop(kind, id) {
    if (!canEdit()) return fail('forbidden');
    var s = load(), hit = false;
    (kind === 'coupon' ? s.coupons : s.offers).forEach(function (x) { if ((kind === 'coupon' ? x.code : x.id) === id && x.active) { x.active = false; x.stoppedAt = new Date().toISOString(); hit = true; } });
    return hit && save(s) ? { ok: true } : fail('not-found');
  }
  /* R231: a stopped offer / coupon stays in the list (badge «موقوف») and one press starts it again; there is no permanent delete here */
  function resume(kind, id) {
    if (!canEdit()) return fail('forbidden');
    var s = load(), hit = false;
    (kind === 'coupon' ? s.coupons : s.offers).forEach(function (x) { if ((kind === 'coupon' ? x.code : x.id) === id && !x.active) { x.active = true; delete x.stoppedAt; hit = true; } });
    return hit && save(s) ? { ok: true } : fail('not-found');
  }
  function hasActiveCoupon() { var now = Date.now(); return load().coupons.some(function (c) { return c.active && inRange(c, now); }); }

  window.novaOffers = { evaluate: evaluate, commit: commit, addOffer: addOffer, addCoupon: addCoupon, update: update, remove: remove, restore: restore, stop: stop, resume: resume, list: load, canEdit: canEdit, label: offerLabel };

  function toast(m, t) { if (typeof window.showToast === 'function') window.showToast(m, t || 'success'); }
  var ERR = {
    forbidden: ['التغيير للمدير أو المالك بس.', 'Only a manager or the owner can change this.'],
    'bad-date': ['التاريخ مش مظبوط.', 'The date is not valid.'],
    'bad-number': ['راجع الأرقام اللي كتبتها.', 'Check the numbers you typed.'],
    'need-items': ['اكتب باركود صنف أو أكتر (أو قسم للخصم بالنسبة).', 'Type at least one item barcode (or a category for a percent offer).'],
    'bad-code': ['الكود من 3 لـ 20 حرف أو رقم من غير مسافات.', 'The code must be 3 to 20 letters or digits with no spaces.'],
    duplicate: ['الكود ده موجود قبل كده.', 'This code already exists.'],
    storage: ['تعذر الحفظ على الجهاز.', 'Could not save on this device.'],
    'bad-type': ['نوع العرض مش مظبوط.', 'The offer type is not valid.'],
    'not-found': ['مش لاقي العنصر ده (اتغيّر أو اتمسح).', 'Could not find it (it was changed or deleted).']
  };
  function errText(e) { var p = ERR[e] || ERR.storage; return tr(p[0], p[1]); }

  /* ---- checkout coupon box ---- */
  var COUPON_ERR = {
    unknown: ['الكوبون ده مش موجود.', 'This coupon does not exist.'],
    inactive: ['الكوبون ده اتوقف.', 'This coupon was stopped.'],
    expired: ['الكوبون ده انتهى.', 'This coupon has expired.'],
    'used-up': ['الكوبون ده خلص استخدامه.', 'This coupon has no uses left.'],
    'below-min': ['قيمة الفاتورة أقل من الحد الأدنى للكوبون.', 'The invoice is below the coupon minimum.'],
    'not-ready': ['الكوبونات لسه بتتحمّل. حاول تاني.', 'Coupons are still loading. Try again.']
  };
  function couponBox() {
    var host = document.getElementById('checkoutExtras') || document.querySelector('#checkoutModal .checkout-amount-display'); // UI-BATCH1: after «الباقي»
    if (!host) return null;
    var box = document.getElementById('novaCouponBox');
    if (!box) {
      box = document.createElement('div'); box.id = 'novaCouponBox'; box.style.cssText = 'margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:center';
      var inp = document.createElement('input'); inp.id = 'novaCouponInput'; inp.type = 'text'; inp.className = 'form-control'; inp.autocomplete = 'off'; inp.maxLength = 20; inp.style.cssText = 'max-width:180px;min-height:36px'; inp.setAttribute('aria-label', tr('كود الكوبون', 'Coupon code')); inp.placeholder = tr('كود الكوبون', 'Coupon code');
      var b = document.createElement('button'); b.type = 'button'; b.id = 'novaCouponApply'; b.className = 'btn btn-secondary'; b.textContent = tr('تطبيق', 'Apply');
      var m = document.createElement('div'); m.id = 'novaCouponMsg'; m.setAttribute('role', 'status'); m.style.cssText = 'flex-basis:100%;font-size:12px;text-align:center';
      box.appendChild(inp); box.appendChild(b); box.appendChild(m);
      var apply = function () {
        var C = window.novaSaleCoupon; if (!C) return;
        var r = C.set(inp.value);
        if (r.cleared) { m.textContent = ''; return; }
        if (r.ok) { inp.value = String(C.get()); m.style.color = '#86efac'; m.textContent = tr('اتطبّق الكوبون: خصم ', 'Coupon applied: discount ') + r.discount.toFixed(2); }
        else { var p = COUPON_ERR[r.error] || COUPON_ERR.unknown; m.style.color = '#fecaca'; m.textContent = tr(p[0], p[1]); }
      };
      b.addEventListener('click', apply);
      // Enter here applies the coupon; it must never reach the global "Enter = confirm the sale" handler.
      box.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); apply(); } });
      host.appendChild(box);
    }
    return box;
  }
  function syncCouponBox() {
    var modal = document.getElementById('checkoutModal');
    if (!modal || !modal.classList.contains('active')) return;
    var box = couponBox(); if (!box) return;
    var C = window.novaSaleCoupon, cur = C ? C.get() : '';
    box.hidden = !(hasActiveCoupon() || cur);
    var inp = document.getElementById('novaCouponInput'); if (inp && document.activeElement !== inp) inp.value = cur;
    var m = document.getElementById('novaCouponMsg');
    if (m) {
      if (!cur) m.textContent = '';
      else if (C) { // re-check: the cart may have changed since Apply
        var r = C.set(cur);
        if (r.ok) { m.style.color = '#86efac'; m.textContent = tr('اتطبّق الكوبون: خصم ', 'Coupon applied: discount ') + r.discount.toFixed(2); }
        else { var p = COUPON_ERR[r.error] || COUPON_ERR.unknown; m.style.color = '#fecaca'; m.textContent = tr(p[0], p[1]); if (inp) inp.value = ''; }
      }
    }
  }
  (function () {
    var modal = document.getElementById('checkoutModal');
    if (modal && window.MutationObserver && !modal.__novaCouponObs) { modal.__novaCouponObs = true; new MutationObserver(syncCouponBox).observe(modal, { attributes: true, attributeFilter: ['class'] }); }
    syncCouponBox();
  })();

  /* ---- settings card (manager / owner) ---- */
  var CARD_ID = 'novaOffersCard';
  function el(tag, props, kids) { var e = document.createElement(tag); Object.keys(props || {}).forEach(function (k) { if (k === 'text') e.textContent = props[k]; else e[k] = props[k]; }); (kids || []).forEach(function (c) { e.appendChild(c); }); return e; }
  function field(card, label, id, type, ph) {
    card.appendChild(el('label', { htmlFor: id, text: label }));
    var i = el('input', { id: id, type: type, className: 'form-control' }); if (ph) i.placeholder = ph;
    card.appendChild(i); return i;
  }
  /* R234: a date is typed as three labelled boxes (day / month / year) — never the browser's mm/dd/yyyy box — with a visible example; nonsense (month 20, 31 Feb, 2-digit year) is refused with a clear message */
  function dmy(card, label, id) {
    card.appendChild(el('label', { htmlFor: id, text: label }));
    var box = el('div', { className: 'nx-dmy', id: id + 'Box' }); box.setAttribute('role', 'group'); box.setAttribute('aria-label', label);
    var parts = [['d', tr('يوم', 'Day'), 2, id], ['m', tr('شهر', 'Month'), 2, id + 'M'], ['y', tr('سنة', 'Year'), 4, id + 'Y']], ins = {};
    parts.forEach(function (p, k) {
      var inp = el('input', { id: p[3], type: 'text', className: 'form-control nx-dmy-i' }); inp.maxLength = p[2]; inp.inputMode = 'numeric'; inp.autocomplete = 'off'; inp.placeholder = p[0] === 'y' ? '2026' : p[0] === 'd' ? '25' : '12'; inp.setAttribute('aria-label', label + ' — ' + p[1]);
      var wrap = el('span', { className: 'nx-dmy-p' }, [el('span', { className: 'nx-dmy-l', text: p[1] }), inp]); box.appendChild(wrap); ins[p[0]] = inp;
      inp.addEventListener('input', function () {
        inp.value = inp.value.replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 1632); }).replace(/\D/g, '');
        hint.textContent = ex; box.classList.remove('bad'); [ins.d, ins.m, ins.y].forEach(function (x) { x.removeAttribute('aria-invalid'); });
        if (inp.value.length >= p[2] && k < 2) { var nx = k === 0 ? ins.m : ins.y; if (nx) nx.focus(); }
      });
    });
    var ex = tr('مثال: 25 / 12 / 2026', 'Example: 25 / 12 / 2026');
    var hint = el('small', { className: 'nx-dmy-h', id: id + 'H', text: ex });
    card.appendChild(box); card.appendChild(hint);
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    function read() {
      var d = ins.d.value, m = ins.m.value, y = ins.y.value;
      if (!d && !m && !y) return { empty: true };
      var nm = label;
      if (!d || !m || !y) return { err: nm + ': ' + tr('اكتب اليوم والشهر والسنة كلهم.', 'type the day, month and year.'), bad: !d ? ins.d : !m ? ins.m : ins.y };
      var D = +d, M = +m, Y = +y;
      if (!(M >= 1 && M <= 12)) return { err: nm + ': ' + tr('الشهر لازم يكون من 1 لـ 12 (انت كاتب ' + m + ').', 'the month must be 1 to 12 (you typed ' + m + ').'), bad: ins.m };
      if (y.length !== 4 || !(Y >= 2000 && Y <= 2100)) return { err: nm + ': ' + tr('السنة 4 أرقام بين 2000 و2100، مثلًا 2026.', 'the year is 4 digits between 2000 and 2100, e.g. 2026.'), bad: ins.y };
      var dim = new Date(Y, M, 0).getDate();
      if (!(D >= 1 && D <= dim)) return { err: nm + ': ' + tr('الشهر ' + M + ' فيه ' + dim + ' يوم بس (انت كاتب ' + d + ').', 'month ' + M + ' has only ' + dim + ' days (you typed ' + d + ').'), bad: ins.d };
      return { v: Y + '-' + p2(M) + '-' + p2(D) };
    }
    var f = {
      el: box, inputs: ins,
      get value() { var r = read(); return r.v || ''; },
      set value(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); hint.textContent = ex; box.classList.remove('bad'); if (m) { ins.y.value = m[1]; ins.m.value = String(+m[2]); ins.d.value = String(+m[3]); } else { ins.y.value = ''; ins.m.value = ''; ins.d.value = ''; } },
      set disabled(b) { [ins.d, ins.m, ins.y].forEach(function (x) { x.disabled = !!b; }); },
      check: function () { var r = read(); if (!r.err) return null; box.classList.add('bad'); /* R240: the ONE message is the toast in the form's reserved slot; the example line stays an example */ r.bad.setAttribute('aria-invalid', 'true'); f.focusBad = r.bad; return r.err; }
    };
    return f;
  }
  function rowText(x) {
    var isC = !!x.code;
    return isC ? tr('كوبون ', 'Coupon ') + x.code + ' — ' + (x.kind === 'pct' ? x.value + '%' : x.value + tr(' جنيه', ' EGP')) + (x.min ? tr(' (من ', ' (min ') + x.min + ')' : '') + (x.to ? ' (' + tr('لحد ', 'until ') + x.to + ')' : '') : offerLabel(x) + (x.from || x.to ? ' (' + (x.from || '…') + ' → ' + (x.to || '…') + ')' : '');
  }
  /* tell the settings layer (470) about a delete / edit so it can show ONE undo toast; without it the page's own toast is used */
  function announce(act, kind, key, label, undo, undoLabel) {
    var d = { act: act, kind: kind, key: key, label: label, undo: undo, undoLabel: undoLabel, handled: false };
    try { document.dispatchEvent(new CustomEvent('nova-offers-change', { detail: d })); } catch (_) { /* old engines */ }
    if (!d.handled) toast(label);
  }
  function build(grid) {
    var card = el('div', { className: 'nova-setting-card', id: CARD_ID });
    card.appendChild(el('h3', { text: tr('العروض والكوبونات', 'Offers and coupons') }));
    var ro = !canEdit();
    /* R235: each form is a grid that uses the whole card width (fields side by side, Add / Save in the same row as the last fields) — no 700px empty column */
    function cell(g, cls) { var c = el('div', { className: 'nx-fld' + (cls ? ' ' + cls : '') }); g.appendChild(c); return c; }
    var og = el('div', { className: 'nx-fgrid', id: 'noOfferGrid' }); card.appendChild(og);
    var cT = cell(og);
    cT.appendChild(el('label', { htmlFor: 'noType', text: tr('نوع العرض', 'Offer type') }));
    var type = el('select', { id: 'noType', className: 'form-control' });
    [['bxgy', tr('اشتري وخد (نفس الصنف)', 'Buy and get (same item)')], ['pct', tr('خصم نسبة على أصناف أو قسم', 'Percent off items or a category')]].forEach(function (o) { type.appendChild(el('option', { value: o[0], text: o[1] })); });
    cT.appendChild(type);
    var items = field(cell(og, 'nx-w2'), tr('باركود الأصناف (افصل بفاصلة)', 'Item barcodes (comma separated)'), 'noItems', 'text');
    var cats = field(cell(og), tr('القسم (للخصم بالنسبة)', 'Category (percent offers)'), 'noCats', 'text');
    var buy = field(cell(og), tr('اشتري', 'Buy'), 'noBuy', 'number', '2');
    var get = field(cell(og), tr('وخد مجانًا', 'Get free'), 'noGet', 'number', '1');
    var pct = field(cell(og), tr('نسبة الخصم (%)', 'Discount (%)'), 'noPct', 'number', '10');
    var from = dmy(cell(og), tr('من تاريخ (اختياري)', 'From date (optional)'), 'noFrom');
    var to = dmy(cell(og), tr('لحد تاريخ (اختياري)', 'To date (optional)'), 'noTo');
    var addO = el('button', { type: 'button', id: 'noAdd', className: 'btn btn-secondary', text: tr('إضافة العرض', 'Add offer') });
    var canO = el('button', { type: 'button', id: 'noCancel', className: 'btn btn-secondary', text: tr('إلغاء التعديل', 'Cancel edit'), hidden: true });
    var aO = el('div', { className: 'nova-prof-acts nx-acts nx-facts' }, [addO, canO]); og.appendChild(aO);

    card.appendChild(el('h3', { text: tr('كوبون', 'Coupon') }));
    var cg = el('div', { className: 'nx-fgrid', id: 'noCouponGrid' }); card.appendChild(cg);
    var code = field(cell(cg), tr('كود الكوبون', 'Coupon code'), 'ncCode', 'text');
    /* R237 item 7: while editing, the locked code says WHY, right under it (absolute in the row gap: nothing moves) */
    var codeWhy = el('small', { className: 'nx-dmy-h nx-lock-why', id: 'ncCodeWhy', text: tr('الكود ما بيتغيرش بعد الإنشاء', 'The code cannot change after it is created') }); codeWhy.hidden = true; code.parentNode.appendChild(codeWhy);
    var cK = cell(cg);
    cK.appendChild(el('label', { htmlFor: 'ncKind', text: tr('نوع الخصم', 'Discount type') }));
    var kind = el('select', { id: 'ncKind', className: 'form-control' });
    [['pct', tr('نسبة %', 'Percent %')], ['fixed', tr('مبلغ ثابت بالجنيه', 'Fixed amount (EGP)')]].forEach(function (o) { kind.appendChild(el('option', { value: o[0], text: o[1] })); });
    cK.appendChild(kind);
    var val = field(cell(cg), tr('القيمة', 'Value'), 'ncValue', 'number');
    var min = field(cell(cg), tr('أقل قيمة للفاتورة', 'Minimum invoice amount'), 'ncMin', 'number', '0');
    var max = field(cell(cg), tr('أقصى عدد استخدامات (اختياري)', 'Max uses (optional)'), 'ncMax', 'number');
    /* R243: the end date is the LAST field (tab order = visual order) so Add sits level with its boxes */
    var cto = dmy(cell(cg), tr('بيخلص في (اختياري)', 'Ends on (optional)'), 'ncTo');
    var addC = el('button', { type: 'button', id: 'ncAdd', className: 'btn btn-secondary', text: tr('إضافة الكوبون', 'Add coupon') });
    var canC = el('button', { type: 'button', id: 'ncCancel', className: 'btn btn-secondary', text: tr('إلغاء التعديل', 'Cancel edit'), hidden: true });
    var aC = el('div', { className: 'nova-prof-acts nx-acts nx-facts nx-w2' }, [addC, canC]); cg.appendChild(aC);

    var note = el('p', { id: 'noNote', text: ro ? tr('التغيير للمدير أو المالك بس.', 'Only a manager or the owner can change this.') : tr('العرض بيتطبّق لوحده في البيع وبيظهر ملاحظة تحت الصنف. خصم العروض مش بيحتاج موافقة مدير.', 'Offers apply by themselves in the sale and show a note under the item. Offer discounts do not need a manager approval.') });
    card.appendChild(note);
    var listBox = el('div', { id: 'noList' }); card.appendChild(listBox);
    if (ro) [type, items, cats, buy, get, pct, from, to, addO, code, kind, val, min, cto, max, addC].forEach(function (x) { x.disabled = true; });

    var editing = null;   /* { kind, key, scroll } while a row is being edited in the creation form */
    function pvScroll(top) { var pv = document.getElementById('novaPageView'); if (pv) pv.scrollTo({ top: top, behavior: 'instant' }); }
    function endEdit(restoreScroll) {
      var e = editing; editing = null;
      [addO, addC].forEach(function (b) { b.textContent = b === addO ? tr('إضافة العرض', 'Add offer') : tr('إضافة الكوبون', 'Add coupon'); });
      canO.hidden = true; canC.hidden = true; code.disabled = ro; codeWhy.hidden = true; card.removeAttribute('data-editing');
      [].forEach.call(listBox.querySelectorAll('.noEditing'), function (r) { r.classList.remove('noEditing'); });
      if (e) editEvt('end', e.kind);
    }
    function editEvt(ph, kd) { try { document.dispatchEvent(new CustomEvent('nova-offers-edit', { detail: { phase: ph, kind: kd } })); } catch (_) { /* old engines */ } }
    /* R235: after Save / Cancel the reader lands on the SAME row at the same place on the screen (row top ±2px), the row flashes */
    function backToRow(e, kd, key) {
      if (!e) return;
      var pv = document.getElementById('novaPageView');
      function put() {
        var row = listBox.querySelector('.noRow[data-kind="' + kd + '"][data-key="' + key + '"]');
        if (!row || !pv) { if (pv) pvScroll(e.scroll); return null; }
        var want = e.rowTop, now = row.getBoundingClientRect().top - pv.getBoundingClientRect().top;
        /* R243 item 6: first the page goes back to EXACTLY the scroll it had when the edit began; only if the row is then not on its own line (the list itself changed) the row wins */
        if (Math.abs(now - want) > 1 && Math.abs(pv.scrollTop - e.scroll) > 0.5) { pvScroll(e.scroll); now = row.getBoundingClientRect().top - pv.getBoundingClientRect().top; }
        if (Math.abs(now - want) > 1) pvScroll(pv.scrollTop + Math.round(now - want));
        return row;
      }
      var row = put();
      if (row) { row.classList.remove('noFlash'); void row.offsetWidth; row.classList.add('noFlash'); setTimeout(function () { row.classList.remove('noFlash'); }, 1800); }
      [60, 240].forEach(function (ms) { setTimeout(put, ms); });
    }
    function pulse() { try { items.dispatchEvent(new Event('input', { bubbles: true })); val.dispatchEvent(new Event('input', { bubbles: true })); } catch (_) { /* old engines */ } }
    function clearForms() { [items, cats, buy, get, pct, from, to, code, val, min, cto, max].forEach(function (x) { x.value = ''; }); type.value = 'bxgy'; kind.value = 'pct'; pulse(); }
    function startEdit(kd, key) {
      var s = load(), x = (kd === 'coupon' ? s.coupons : s.offers).filter(function (y) { return (kd === 'coupon' ? y.code : y.id) === key; })[0];
      if (!x) { toast(errText('not-found'), 'error'); render(); return; }
      var pv = document.getElementById('novaPageView'), st = pv ? pv.scrollTop : 0;
      var rowPre = listBox.querySelector('.noRow[data-kind="' + kd + '"][data-key="' + key + '"]'), rowTopPre = rowPre && pv ? rowPre.getBoundingClientRect().top - pv.getBoundingClientRect().top : 0; /* R240: measured BEFORE the form grows into edit mode */
      if (editing) endEdit(false);
      clearForms();
      if (kd === 'coupon') {
        code.value = x.code; code.disabled = true; codeWhy.hidden = false; kind.value = x.kind; val.value = x.value; min.value = x.min ? x.min : ''; cto.value = x.to || ''; max.value = x.maxUses || '';
        addC.textContent = tr('حفظ التعديل', 'Save changes'); canC.hidden = false;
      } else {
        type.value = x.type; items.value = (x.items || []).join(', '); cats.value = (x.categories || []).join(', '); buy.value = x.buy || ''; get.value = x.get || ''; pct.value = x.pct || ''; from.value = x.from || ''; to.value = x.to || '';
        addO.textContent = tr('حفظ التعديل', 'Save changes'); canO.hidden = false;
      }
      var row0 = listBox.querySelector('.noRow[data-kind="' + kd + '"][data-key="' + key + '"]');
      if (row0) row0.classList.add('noEditing'); /* R242: the row is marked BEFORE the event so the settings layer opens the form in the same task (no frame in between) */
      editing = { kind: kd, key: key, scroll: st, rowTop: rowPre ? rowTopPre : 0 }; card.setAttribute('data-editing', kd); pulse(); editEvt('start', kd);
      var row = row0; if (row) row.classList.add('noEditing');
      /* R240 (6): no scroll to a form at the top — the settings layer (470) opens the form in place, at the edited row */
      try { (kd === 'coupon' ? val : (x.type === 'pct' ? pct : buy)).focus({ preventScroll: true }); } catch (_) { /* hidden */ }
    }
    function refresh() { render(); if (typeof window.novaRecalc === 'function') window.novaRecalc(); }
    function render() {
      var keepEd = listBox.querySelector(':scope>.nx-edin'); if (keepEd) listBox.removeChild(keepEd); /* R241: the in-flow edit form survives a redraw of the list */
      listBox.textContent = '';
      var s = load(), n = 0, all = s.offers.concat(s.coupons);
      function row(x) {
        var isC = !!x.code, on = !!x.active, kd = isC ? 'coupon' : 'offer', key = isC ? x.code : x.id;
        var r = el('div', { className: 'noRow' + (on ? '' : ' noStopped') + (editing && editing.kind === kd && editing.key === key ? ' noEditing' : '') }, [el('span', { text: rowText(x) + ' ' })]);
        r.firstChild.setAttribute('title', rowText(x)); /* R242: a long name is cut with dots on a narrow row — the full name is the tooltip */
        r.setAttribute('data-kind', kd); r.setAttribute('data-key', key);
        if (!on) r.appendChild(el('b', { className: 'noBadge', text: tr('موقوف', 'Stopped') }));
        var exE = x.to ? dayEnd(x.to) : null; if (exE != null && exE < Date.now()) r.appendChild(el('b', { className: 'noBadge noExp', text: tr('منتهي (' + x.to + ')', 'Expired (' + x.to + ')') })); /* R233: an expired end date is visible before it is restarted */
        var acts = el('div', { className: 'noActs' });
        var be = el('button', { type: 'button', className: 'btn btn-secondary noBtn-e', text: tr('تعديل', 'Edit') }); be.disabled = ro; be.setAttribute('data-act', 'edit'); be.setAttribute('aria-label', tr('تعديل ', 'Edit ') + rowText(x));
        be.addEventListener('click', function () { startEdit(kd, key); });
        var bd = el('button', { type: 'button', className: 'btn btn-secondary noBtn-d', text: tr('حذف', 'Delete') }); bd.disabled = ro; bd.setAttribute('data-act', 'delete'); bd.setAttribute('aria-label', tr('حذف ', 'Delete ') + rowText(x));
        bd.addEventListener('click', function () {
          var res = remove(kd, key);
          if (!res.ok) { toast(errText(res.error), 'error'); render(); return; }
          if (editing && editing.kind === kd && editing.key === key) { endEdit(false); clearForms(); }
          var rec = res.rec, idx = res.index, lbl = rowText(rec);
          refresh();
          announce('delete', kd, key, tr('اتمسح: ', 'Deleted: ') + lbl, function () { var u = restore(kd, rec, idx, false); if (!u.ok) { toast(errText(u.error), 'error'); return false; } refresh(); return true; }, tr('رجع: ', 'Restored: ') + lbl);
        });
        var b = el('button', { type: 'button', className: on ? 'btn btn-danger' : 'btn btn-secondary', text: on ? tr('إيقاف', 'Stop') : tr('إعادة تشغيل', 'Restart') }); b.disabled = ro;
        b.setAttribute('data-act', on ? 'stop' : 'resume');
        b.addEventListener('click', function () {
          var res = on ? stop(kd, key) : resume(kd, key);
          if (!res.ok) { toast(errText(res.error), 'error'); return; }
          toast(on ? tr('اتوقف.', 'Stopped.') : tr('اتشغّل تاني.', 'Restarted.')); render(); if (typeof window.novaRecalc === 'function') window.novaRecalc();
        });
        acts.appendChild(be); acts.appendChild(bd); acts.appendChild(b); r.appendChild(acts); listBox.appendChild(r);
      }
      all.forEach(function (x) { if (x.active) { n++; row(x); } });
      if (!n) listBox.appendChild(el('p', { text: tr('مفيش عروض شغالة.', 'No active offers.') }));
      var st = all.filter(function (x) { return !x.active; });
      if (st.length) { listBox.appendChild(el('p', { className: 'noStopHd', text: tr('موقوفة (' + st.length + ')', 'Stopped (' + st.length + ')') })); st.forEach(row); }
      if (keepEd) { var er0 = listBox.querySelector('.noEditing'); if (er0) er0.parentNode.insertBefore(keepEd, er0.nextSibling); else listBox.appendChild(keepEd); }
    }
    /* the form reads its dates first: a wrong date stops here, with the reason shown next to the box */
    function dateFail(fs) { for (var k = 0; k < fs.length; k++) { var m = fs[k].check(); if (m) { try { fs[k].focusBad.focus(); } catch (_) { /* hidden */ } toast(m, 'error'); return true; } } return false; }
    function finishEdit(res, kd, key, before) {
      var after = res.after, oldRec = res.before, idx = res.index, nm = rowText(after), on = rowText(oldRec);
      var ed = editing; endEdit(false); clearForms(); refresh(); backToRow(ed, kd, key);
      announce('edit', kd, key, tr('اتعدّل: ', 'Edited: ') + nm, function () { var u = restore(kd, oldRec, idx, true); if (!u.ok) { toast(errText(u.error), 'error'); return false; } refresh(); return true; }, tr('رجع لـ: ', 'Back to: ') + on);
    }
    addO.addEventListener('click', function () {
      if (dateFail([from, to])) return;
      var d = { type: type.value, items: items.value, categories: cats.value, buy: buy.value, get: get.value, pct: pct.value, from: from.value, to: to.value };
      if (editing && editing.kind === 'offer') {
        var u = update('offer', editing.key, d); if (!u.ok) { toast(errText(u.error), 'error'); return; }
        finishEdit(u, 'offer', editing.key); return;
      }
      var r = addOffer(d);
      if (!r.ok) { toast(errText(r.error), 'error'); return; }
      [items, cats, buy, get, pct, from, to].forEach(function (x) { x.value = ''; });
      toast(tr('اتضاف العرض.', 'Offer added.')); render();
      if (typeof window.novaRecalc === 'function') window.novaRecalc();
    });
    addC.addEventListener('click', function () {
      if (dateFail([cto])) return;
      var d = { code: code.value, kind: kind.value, value: val.value, min: min.value, to: cto.value, maxUses: max.value };
      if (editing && editing.kind === 'coupon') {
        var u = update('coupon', editing.key, d); if (!u.ok) { toast(errText(u.error), 'error'); return; }
        finishEdit(u, 'coupon', editing.key); return;
      }
      var r = addCoupon(d);
      if (!r.ok) { toast(errText(r.error), 'error'); return; }
      [code, val, min, cto, max].forEach(function (x) { x.value = ''; });
      toast(tr('اتضاف الكوبون.', 'Coupon added.')); render();
    });
    [canO, canC].forEach(function (b) { b.addEventListener('click', function () { var ed = editing; endEdit(false); clearForms(); if (ed) backToRow(ed, ed.kind, ed.key); }); });
    render();
    grid.appendChild(card);
  }
  function ensure() {
    var page = document.getElementById('novaPageView'); if (!page) return;
    var grid = page.querySelector('.nova-settings-grid'); if (!grid || document.getElementById(CARD_ID)) return;
    build(grid);
  }
  var page = document.getElementById('novaPageView');
  if (page && window.MutationObserver && !page.__noObserved) { page.__noObserved = true; new MutationObserver(ensure).observe(page, { childList: true }); }
  ensure();
})();
