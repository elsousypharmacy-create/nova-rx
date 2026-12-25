/* NOVA Rx — ODASH-01 (#55) «لوحة المالك» at the top of the reports page. Reviewed Gemini Neon draft, integrated by Claude; lazy. */
/* NOVA Rx — Owner Dashboard (#55) «لوحة المالك»
 * Vanilla JS, RTL Arabic (Egyptian), Western digits, READ-ONLY, no template literals.
 */
(function () {
  'use strict';

  var SECTION_ID = 'novaOwnerDashboardSection';
  var STYLE_ID = 'novaOwnerDashboardStyles';
  var DAY_MS = 86400000;
  var HOUR_MS = 3600000;
  var NEAR_EXPIRY_DAYS = 90;

  var observer = null;
  var isMounting = false;

  function safeReadJSON(key) {
    try {
      var raw = window.localStorage.getItem(key);
      if (raw === null || raw === undefined || raw === '') return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function toMs(val) {
    if (typeof val === 'number' && isFinite(val)) return val;
    if (typeof val === 'string' && val.trim() !== '') {
      var num = Number(val);
      if (isFinite(num) && num > 100000000000) return num;
      var dm = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(val.trim());
      if (dm) return dm[3] ? new Date(+dm[1], +dm[2] - 1, +dm[3]).getTime() : new Date(+dm[1], +dm[2], 0, 23, 59, 59, 999).getTime();
      var parsed = Date.parse(val);
      if (isFinite(parsed)) return parsed;
    }
    return NaN;
  }

  function toNum(val) {
    if (typeof val === 'number' && isFinite(val)) return val;
    if (typeof val === 'string' && val.trim() !== '') {
      var n = Number(val);
      if (isFinite(n)) return n;
    }
    return NaN;
  }

  function dayRange(nowMs, offsetDays) {
    var d = new Date(nowMs);
    var start = new Date(d.getFullYear(), d.getMonth(), d.getDate() + offsetDays).getTime();
    var end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + offsetDays + 1).getTime();
    return { start: start, end: end };
  }

  function inRange(ms, range) {
    return isFinite(ms) && ms >= range.start && ms < range.end;
  }

  function fmtMoney(val) {
    if (val === null || val === undefined || !isFinite(val)) return '—';
    return Number(val).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ج.م'; // one money format everywhere: 1,250.00 ج.م
  }

  function fmtInt(val) {
    if (val === null || val === undefined || !isFinite(val)) return '—';
    return String(Math.round(val));
  }

  function fmtPct(val) {
    if (val === null || val === undefined || !isFinite(val)) return '—';
    var sign = val > 0 ? '+' : '';
    return sign + Number(val).toFixed(1) + '%';
  }

  function fmtAge(ageMs) {
    if (ageMs === null || ageMs === undefined || !isFinite(ageMs) || ageMs < 0) return '—';
    if (ageMs < HOUR_MS) {
      var mins = Math.max(1, Math.floor(ageMs / 60000));
      return 'منذ ' + mins + ' د';
    }
    if (ageMs < DAY_MS) {
      var hrs = Math.floor(ageMs / HOUR_MS);
      return 'منذ ' + hrs + ' س';
    }
    var days = Math.floor(ageMs / DAY_MS);
    return 'منذ ' + days + ' يوم';
  }

  function getProductsList() {
    try {
      if (window.novaCatalog && Array.isArray(window.novaCatalog.products)) {
        return window.novaCatalog.products;
      }
    } catch (e) {}
    try {
      if (window.NOVA_DEMO && Array.isArray(window.NOVA_DEMO.products)) {
        return window.NOVA_DEMO.products;
      }
    } catch (e) {}
    return null;
  }

  function computeSalesAndCash(nowMs) {
    var today = dayRange(nowMs, 0);
    var lastWeek = dayRange(nowMs, -7);

    var hasSalesApi = !!(window.novaSales && typeof window.novaSales.list === 'function');
    var sales = [];
    var returns = [];

    var shiftObj = safeReadJSON('nova-rx-shift-v1') || {};
    var shiftOpenedAt = toNum(shiftObj.openedAt);
    var fetchFrom = (isFinite(shiftOpenedAt) && shiftOpenedAt > 0) ? Math.min(lastWeek.start, shiftOpenedAt) : lastWeek.start;

    if (hasSalesApi) {
      try {
        var sList = typeof window.novaSales.uiList === 'function' ? window.novaSales.uiList(fetchFrom) : window.novaSales.list();
        if (Array.isArray(sList)) sales = sList;
      } catch (e) {
        hasSalesApi = false;
      }
    }

    if (window.novaSales && (typeof window.novaSales.uiReturns === 'function' || typeof window.novaSales.returns === 'function')) {
      try {
        var rList = typeof window.novaSales.uiReturns === 'function' ? window.novaSales.uiReturns() : window.novaSales.returns();
        if (Array.isArray(rList)) returns = rList;
      } catch (e) {}
    }

    var cashOutsRaw = safeReadJSON('nova-rx-cash-out-v1');
    var hasCashOutStore = Array.isArray(cashOutsRaw);

    var saleAtById = {};
    var i;
    for (i = 0; i < sales.length; i++) {
      var s = sales[i];
      if (s && s.id !== undefined && s.id !== null) saleAtById[String(s.id)] = s.at;
    }

    var salesTodayGross = 0;
    var invoicesToday = 0;
    var salesLastWeekGross = 0;

    for (i = 0; i < sales.length; i++) {
      var sale = sales[i];
      if (!sale) continue;
      var sAt = toMs(sale.at);
      var sTotal = toNum(sale.total);
      if (!isFinite(sTotal)) sTotal = 0;

      if (inRange(sAt, today)) {
        salesTodayGross += sTotal + (toNum(sale.rounding) || 0); // PHASE5: same net as the reports page (rounding included)
        invoicesToday += 1;
      } else if (inRange(sAt, lastWeek)) {
        salesLastWeekGross += sTotal;
      }
    }

    var returnsToday = 0;
    var returnsLastWeek = 0;

    for (i = 0; i < returns.length; i++) {
      var ret = returns[i];
      if (!ret) continue;
      var rAt = toMs(ret.at !== undefined ? ret.at : (ret.saleId != null ? saleAtById[String(ret.saleId)] : NaN));
      var rAmt = toNum(ret.amount);
      if (!isFinite(rAmt)) rAmt = 0;

      if (inRange(rAt, today)) returnsToday += rAmt;
      else if (inRange(rAt, lastWeek)) returnsLastWeek += rAmt;
    }

    var netToday = hasSalesApi ? (salesTodayGross - returnsToday) : null;
    var netLastWeek = hasSalesApi ? (salesLastWeekGross - returnsLastWeek) : null;
    var vsLastWeekPct = null;
    if (hasSalesApi && isFinite(netLastWeek) && netLastWeek > 0) {
      vsLastWeekPct = ((netToday - netLastWeek) / netLastWeek) * 100;
    }

    var dr = typeof window.novaDrawerExpected === 'function'
      ? window.novaDrawerExpected({ nowMs: nowMs, sales: sales, returns: returns })
      : null;

    return {
      salesToday: {
        available: hasSalesApi,
        net: netToday,
        invoices: hasSalesApi ? invoicesToday : null,
        vsLastWeekPct: vsLastWeekPct
      },
      cashDrawer: {
        available: dr ? dr.available : (hasSalesApi || hasCashOutStore),
        expected: dr && dr.available ? dr.expected : null,
        cashSales: dr ? dr.cashSales : 0,
        cashRefunds: dr ? dr.cashReturns : 0,
        cashOuts: dr ? dr.cashOut : 0,
        vaultOut: dr ? (dr.vaultOut || 0) : 0
      }
    };
  }

  function computeCredit() {
    if (!(window.NovaCredit && typeof window.NovaCredit.createCreditLedger === 'function')) {
      return { available: false, totalOutstanding: null, overdue: null };
    }
    try {
      var ledger = window.NovaCredit.createCreditLedger(window.localStorage, 'nova.credit');
      if (!ledger) return { available: false, totalOutstanding: null, overdue: null };

      var total = typeof ledger.totalOutstanding === 'function' ? toNum(ledger.totalOutstanding()) : NaN;
      var overdue = 0;
      var customers = typeof ledger.customers === 'function' ? ledger.customers() : [];
      /* R130 (Nova B): customers that are tests are not part of the money the pharmacy is owed — the real number is the headline, the test part is named beside it (shared switch with suppliers / stock: novaShowTestV1) */
      var showT = false; try { showT = window.localStorage.getItem('novaShowTestV1') === '1'; } catch (e0) { /* hidden */ }
      var testIds = {}, testSum = 0;
      try { ((window.NOVA_DEMO && window.NOVA_DEMO.customers) || []).forEach(function (c0) { if (c0 && (c0.isTest === true || c0.test === true || /test|تجريب|[اإأآ]ختبار/i.test(String(c0.name == null ? '' : c0.name)))) testIds[String(c0.id)] = 1; }); } catch (e1) { /* none */ }

      if (Array.isArray(customers) && typeof ledger.aging === 'function') {
        for (var i = 0; i < customers.length; i++) {
          var c = customers[i];
          if (!c || c.customerId === undefined || c.customerId === null) continue;
          var ag = ledger.aging(c.customerId);
          if (!ag) continue;
          if (testIds[String(c.customerId)]) { testSum += toNum(c.balance) || 0; continue; } /* R133: test customers are never part of the money owed, in either position of the switch */
          overdue += (toNum(ag.d1_30) || 0)
            + (toNum(ag.d31_60) || 0)
            + (toNum(ag.d61_90) || 0)
            + (toNum(ag.d90_plus) || 0);
        }
      }

      return {
        available: isFinite(total),
        totalOutstanding: isFinite(total) ? Math.round((total - testSum) * 100) / 100 : null,
        overdue: isFinite(total) ? overdue : null,
        testOutstanding: Math.round(testSum * 100) / 100,
        includesTest: false
      };
    } catch (e) {
      return { available: false, totalOutstanding: null, overdue: null };
    }
  }

  function computeSupplierDues() {
    try { var rt = window.__nsaRealTotal && window.__nsaRealTotal(); if (rt != null && isFinite(rt)) return { available: true, total: rt }; } catch (eR) { /* the raw sum below */ } /* R133: the same real-suppliers total the Accounts screen shows */
    var data = safeReadJSON('nova.supplierAccounts');
    if (!data || !Array.isArray(data.moves)) {
      return { available: false, total: null };
    }
    var reversed = {}, paid = {}, centsSum = 0, i, m;
    for (i = 0; i < data.moves.length; i++) { m = data.moves[i]; if (m && m.type === 'reversal' && m.target) reversed[m.target] = true; }
    for (i = 0; i < data.moves.length; i++) {
      m = data.moves[i];
      if (!m || reversed[m.id] || (m.type !== 'payment' && m.type !== 'credit') || !Array.isArray(m.allocations)) continue;
      m.allocations.forEach(function (a) { if (a && a.invoiceId) paid[a.invoiceId] = (paid[a.invoiceId] || 0) + (toNum(a.cents) || 0) + (toNum(a.discount) || 0); });
    }
    for (i = 0; i < data.moves.length; i++) {
      m = data.moves[i];
      if (!m || m.type !== 'invoice' || reversed[m.id]) continue;
      var c = toNum(m.cents);
      if (!isFinite(c)) continue;
      centsSum += Math.max(0, c - (paid[m.id] || 0));
    }
    return {
      available: true,
      total: centsSum / 100
    };
  }

  function computeInventory(nowMs) {
    var products = getProductsList();
    var hasStockApi = !!(window.novaStock && typeof window.novaStock.lots === 'function');

    var expCount = 0;
    var expiredCount = 0;
    var expValue = 0;
    var expAvailable = !!(products && hasStockApi);

    var lowCount = 0;
    var outCount = 0;
    var lowAvailable = false;

    if (Array.isArray(products)) {
      var nearThresholdMs = nowMs + (NEAR_EXPIRY_DAYS * DAY_MS);
      var lowItems = [], trackedCount = 0;

      for (var i = 0; i < products.length; i++) {
        var p = products[i];
        if (!p) continue;

        var rawStock = typeof window.novaStockNow === 'function' ? window.novaStockNow(p) : p.stock;
        var pStock = (rawStock === null || rawStock === undefined || rawStock === '') ? NaN : toNum(rawStock);
        if (isFinite(pStock)) {
          trackedCount += 1;
          lowAvailable = true;
          if (pStock <= 0) {
            lowCount += 1;
            outCount += 1;
          } else if (pStock < 30) {
            lowCount += 1;
          }
          if (pStock < 30) {
            lowItems.push({
              id: String(p.barcode || p.key || p.id || p.name || ''),
              code: String(p.barcode || p.key || p.id || ''),
              name: String(p.name || ''),
              unit: 'pack',
              stock: pStock,
              minStock: 30,
              idealStock: 30,
              price: toNum(p.price) || null
            });
          }
        }

        if (hasStockApi) {
          var key = p.key || p.id || p.code || p.barcode || p.name;
          if (!key) continue;
          var lots = null;
          try {
            lots = window.novaStock.lots(key);
          } catch (e) {
            lots = null;
          }
          if (!Array.isArray(lots)) continue;

          for (var j = 0; j < lots.length; j++) {
            var lot = lots[j];
            if (!lot) continue;
            var onHand = toNum(lot.onHand !== undefined ? lot.onHand : lot.qty);
            if (!isFinite(onHand) || onHand <= 0) continue;

            var expMs = toMs(lot.exp || lot.expiry || lot.expiresAt);
            var isExpired = lot.expired === true || (isFinite(expMs) && expMs <= nowMs);
            var isNear = lot.nearExpiry === true || (!isExpired && isFinite(expMs) && expMs <= nearThresholdMs);

            if (isExpired || isNear) {
              expCount += 1;
              if (isExpired) expiredCount += 1;
              var unitCost = toNum(lot.cost);
              if (!isFinite(unitCost)) unitCost = toNum(p.cost);
              if (!isFinite(unitCost)) unitCost = 0;
              expValue += onHand * unitCost;
            }
          }
        }
      }
      // PHASE3: the shortage count and list follow the one rule in novaItemLimits.reorder (sales + minimum),
      // not «under 30 boxes», so the dashboard and the purchases list show the same items.
      var RL = null;
      try { RL = window.novaItemLimits && typeof window.novaItemLimits.reorder === 'function' ? window.novaItemLimits.reorder() : null; } catch (e) { RL = null; }
      if (RL && Array.isArray(RL.items)) { lowItems = RL.items; lowCount = RL.items.length; outCount = RL.out || 0; }
      try {
        localStorage.setItem('nova-rx-device-low-v1', JSON.stringify({ at: nowMs, items: lowItems, tracked: trackedCount }));
      } catch (e) {}
    }

    return {
      expiring: {
        available: expAvailable,
        count: expAvailable ? expCount : null,
        expiredCount: expAvailable ? expiredCount : null,
        valueAtCost: expAvailable ? expValue : null
      },
      lowStock: {
        available: lowAvailable,
        count: lowAvailable ? lowCount : null,
        outOfStock: lowAvailable ? outCount : null
      }
    };
  }

  function computeBackup(nowMs) {
    var data = safeReadJSON('nova-rx-last-backup-v1');
    if (!data) {
      return {
        available: false,
        at: null,
        ageMs: null,
        isRed: true,
        label: 'مفيش نسخة'
      };
    }
    var atMs = toMs(data.at);
    if (!isFinite(atMs)) {
      return {
        available: false,
        at: null,
        ageMs: null,
        isRed: true,
        label: 'مفيش نسخة'
      };
    }
    var ageMs = Math.max(0, nowMs - atMs);
    var isRed = ageMs > DAY_MS;
    return {
      available: true,
      at: atMs,
      ageMs: ageMs,
      isRed: isRed,
      label: fmtAge(ageMs)
    };
  }

  function computeShiftDiffToday(nowMs) {
    var closings = safeReadJSON('nova-rx-shift-closings-v1');
    if (!Array.isArray(closings)) return null;
    var today = dayRange(nowMs, 0);
    var totalDiff = 0;
    var found = false;
    for (var i = 0; i < closings.length; i++) {
      var c = closings[i];
      if (!c) continue;
      var atMs = toMs(c.at);
      if (!inRange(atMs, today)) continue;
      var diff = toNum(c.diff);
      if (!isFinite(diff)) {
        var counted = toNum(c.counted);
        var expected = toNum(c.expected);
        if (isFinite(counted) && isFinite(expected)) {
          diff = counted - expected;
        }
      }
      if (isFinite(diff)) {
        totalDiff += diff;
        found = true;
      }
    }
    return found ? totalDiff : null;
  }

  /* PHASE5: today's gross profit at the real cost of the lots each sale took (app/578). Lines whose lot had no cost
     are left out of the profit and counted, so the number never looks better than it is. */
  function computeProfitToday(nowMs) {
    var P = window.novaProfitSlow;
    if (!P || typeof P.profit !== 'function') return { available: false };
    try {
      var r = dayRange(nowMs, 0), x = P.profit(r.start, r.end - 1);
      return { available: true, profit: x.profit, marginPct: x.marginPct, revenue: x.revenue, costMissing: x.costMissing || 0 };
    } catch (e) { return { available: false }; }
  }

  var _compCache = null;
  function compute(nowMs) {
    var ts = typeof nowMs === 'number' && isFinite(nowMs) ? nowMs : Date.now();
    var cKey = '';
    try {
      var st = window.localStorage;
      cKey = Math.floor(ts / 200) + '|' + st.length + '|' + (st.getItem('nova-rx-sales-v1') || '').length + '|' + (st.getItem('nova-rx-lots-v1') || '').length + '|' + (st.getItem('nova-rx-lot-frac-v1') || '').length + '|' + (st.getItem('nova-rx-cash-out-v1') || '').length + '|' + (st.getItem('nova-rx-vault-moves-v1') || '').length + '|' + (st.getItem('nova.credit') || '').length + '|' + (st.getItem('nova.supplierAccounts') || '').length + '|' + (st.getItem('nova-rx-shift-v1') || '').length + '|' + (st.getItem('nova-rx-shift-closings-v1') || '').length + '|' + (st.getItem('nova-rx-returns-v1') || '').length + '|' + (st.getItem('nova-rx-recalls-v1') || '').length + '|' + (st.getItem('nova-rx-custom-items-v1') || '').length + '|' + (st.getItem('nova-rx-last-backup-v1') || '').length + '|' + ((window.novaArchive && window.novaArchive.cache && window.novaArchive.cache.sales.length) || 0) + '|' + ((window.novaCatalog && window.novaCatalog.source) || '') + '|' + !!window.novaProfitSlow; // the profit number appears once app/578 has loaded
    } catch (e) {}
    if (_compCache && _compCache.k === cKey) return _compCache.v;
    var sc = computeSalesAndCash(ts);
    var credit = computeCredit();
    var suppliers = computeSupplierDues();
    var inv = computeInventory(ts);
    var backup = computeBackup(ts);
    var shiftDiffToday = computeShiftDiffToday(ts);

    var alerts = [];
    if (credit.available && credit.overdue > 0) {
      alerts.push({
        kind: 'overdue',
        severity: 'danger',
        text: 'مديونيات متأخرة: ' + fmtMoney(credit.overdue)
      });
    }
    if (inv.expiring.available && inv.expiring.expiredCount > 0) {
      alerts.push({
        kind: 'expired',
        severity: 'danger',
        text: 'أصناف منتهية الصلاحية في المخزن: ' + fmtInt(inv.expiring.expiredCount)
      });
    }
    if (shiftDiffToday !== null && Math.abs(shiftDiffToday) >= 0.01) {
      alerts.push({
        kind: 'shift',
        severity: 'warn',
        text: 'فرق تقفيل الوردية النهارده: ' + fmtMoney(shiftDiffToday)
      });
    }
    if (!backup.available) {
      alerts.push({
        kind: 'backup',
        severity: 'danger',
        text: 'مفيش نسخة احتياطية متسجلة — المطلوب نسخة كل 24 ساعة'
      });
    } else if (backup.isRed) {
      alerts.push({
        kind: 'backup',
        severity: 'danger',
        text: 'آخر نسخة احتياطية عدى عليها أكتر من 24 ساعة'
      });
    }
    if (alerts.length < 5 && inv.lowStock.available && inv.lowStock.outOfStock > 0) {
      alerts.push({
        kind: 'outOfStock',
        severity: 'warn',
        text: 'أصناف رصيدها صفر: ' + fmtInt(inv.lowStock.outOfStock)
      });
    }
    if (alerts.length > 5) {
      alerts = alerts.slice(0, 5);
    }

    var out = {
      nowMs: ts,
      salesToday: sc.salesToday,
      profitToday: computeProfitToday(ts),
      cashDrawer: sc.cashDrawer,
      credit: credit,
      supplierDues: suppliers,
      expiring: inv.expiring,
      lowStock: inv.lowStock,
      backup: backup,
      shiftDiffToday: shiftDiffToday,
      alerts: alerts
    };
    if (cKey) _compCache = { k: cKey, v: out };
    return out;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '@media (min-width:801px){html body #novaPageView.nx-rep #novaKpiPeriod .nova-kpis:has(>[data-kpi="profit"]){grid-template-columns:repeat(5,minmax(0,1fr))!important}}',
      '#novaKpiPeriod [data-kpi="profit"]{cursor:pointer}',
      '#' + SECTION_ID + ' {',
      '  background: #1b2027;',
      '  border: 1px solid #343b44;',
      '  border-radius: 10px;',
      '  padding: 14px;',
      '  margin-bottom: 16px;',
      '  direction: rtl;',
      '  color: #e6edf3;',
      '}',
      '#' + SECTION_ID + ' .nova-od-head {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  margin-bottom: 12px;',
      '  gap: 8px;',
      '}',
      '#' + SECTION_ID + ' .nova-od-title {',
      '  margin: 0;',
      '  font-size: 16px;',
      '  font-weight: 700;',
      '  color: #79c9eb;',
      '}',
      '#' + SECTION_ID + ' .nova-od-grid {',
      '  display: grid;',
      '  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));',
      '  gap: 10px;',
      '}',
      '#' + SECTION_ID + ' .nova-od-tile {',
      '  background: #14181d;',
      '  border: 1px solid #343b44;',
      '  border-radius: 8px;',
      '  padding: 10px 12px;',
      '  text-align: right;',
      '  color: inherit;',
      '  cursor: pointer;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 4px;',
      '  transition: border-color 0.15s ease;',
      '  font-family: inherit;',
      '}',
      '#' + SECTION_ID + ' .nova-od-tile:hover {',
      '  border-color: #79c9eb;',
      '}',
      '#' + SECTION_ID + ' .nova-od-tile.nova-od-danger {',
      '  border-color: #e5534b;',
      '  background: #241618;',
      '}',
      '#' + SECTION_ID + ' .nova-od-label {',
      '  font-size: 12px;',
      '  color: #9aa7b4;',
      '}',
      '#' + SECTION_ID + ' .nova-od-val {',
      '  font-size: 18px;',
      '  font-weight: 700;',
      '  color: #f0f6fc;',
      '}',
      '#' + SECTION_ID + ' .nova-od-tile.nova-od-danger .nova-od-val {',
      '  color: #ff7b72;',
      '}',
      '#' + SECTION_ID + ' .nova-od-sub {',
      '  font-size: 12px;',
      '  color: #8b949e;',
      '}',
      '#' + SECTION_ID + ' .nova-od-actions {',
      '  display: block;',
      '  margin-top: 6px;',
      '}',
      '#' + SECTION_ID + ' .nova-od-actions .btn { max-width: 100%; white-space: normal; height: auto; }',
      '#' + SECTION_ID + ' .nova-od-alerts {',
      '  grid-column: 1 / -1;',
      '  background: #14181d;',
      '  border: 1px solid #343b44;',
      '  border-radius: 8px;',
      '  padding: 10px 12px;',
      '}',
      '#' + SECTION_ID + ' .nova-od-alert-list {',
      '  margin: 6px 0 0;',
      '  padding: 0 16px 0 0;',
      '  font-size: 13px;',
      '  line-height: 1.6;',
      '}',
      '#' + SECTION_ID + ' .nova-od-alert-danger { color: #ff7b72; }',
      '#' + SECTION_ID + ' .nova-od-alert-warn { color: #e3b341; }'
      ,'@media print { #' + SECTION_ID + ' { display: none !important; } }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function scrollToSelector(selector) {
    if (!selector) return false;
    var el = document.querySelector(selector);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return true;
    }
    return false;
  }

  function openBackupSettings() {
    try {
      window.location.hash = '#settings';
    } catch (e) {}
    var tab = document.querySelector('.nova-tab[data-page="settings"]');
    if (tab && typeof tab.click === 'function') {
      tab.click();
    }
  }

  function createTile(opts) {
    var tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'nova-od-tile' + (opts.danger ? ' nova-od-danger' : '');
    tile.setAttribute('data-od-card', opts.id);

    var lbl = document.createElement('span');
    lbl.className = 'nova-od-label';
    lbl.textContent = opts.label;
    tile.appendChild(lbl);

    var val = document.createElement('span');
    val.className = 'nova-od-val';
    val.textContent = opts.value;
    tile.appendChild(val);

    if (opts.sub) {
      var sub = document.createElement('span');
      sub.className = 'nova-od-sub';
      sub.textContent = opts.sub;
      tile.appendChild(sub);
    }

    if (typeof opts.onClick === 'function') {
      tile.addEventListener('click', opts.onClick);
    }

    return tile;
  }

  // PHASE5: this tile's text is built per language (the page overlay has no entry for it); rebuilt on a language change.
  function odT(ar, en) { try { return localStorage.getItem('nova-rx-language') === 'en' ? en : ar; } catch (e) { return ar; } }

  function buildSection(data) {
    var section = document.createElement('section');
    section.id = SECTION_ID;
    section.setAttribute('aria-label', 'تقرير اليوم');

    var head = document.createElement('div');
    head.className = 'nova-od-head';

    var title = document.createElement('h2');
    title.className = 'nova-od-title';
    title.textContent = 'تقرير اليوم';
    head.appendChild(title);

    section.appendChild(head);

    var grid = document.createElement('div');
    grid.className = 'nova-od-grid';

    // 1. مبيعات النهارده
    var salesSub = data.salesToday.available
      ? ('فواتير: ' + fmtInt(data.salesToday.invoices) + ' | مقارنة بالأسبوع اللي فات: ' + fmtPct(data.salesToday.vsLastWeekPct))
      : '—';
    grid.appendChild(createTile({
      id: 'sales-today',
      label: 'مبيعات النهارده',
      value: fmtMoney(data.salesToday.net),
      sub: salesSub,
      onClick: function () {
        scrollToSelector('#novaSensitiveLog') || scrollToSelector('#novaPageView');
      }
    }));

    // PHASE5: ربح النهارده بالتكلفة الحقيقية
    var pt = data.profitToday || { available: false };
    var canProfit = true; // PHASE6: profit only for owner, manager and accountant
    try { canProfit = !window.novaPerms || window.novaPerms.can('profit.view'); } catch (e) { canProfit = false; }
    if (canProfit) grid.appendChild(createTile({
      id: 'profit-today',
      label: odT('ربح النهارده', 'Today profit'),
      value: pt.available ? fmtMoney(pt.profit) : '—',
      sub: !pt.available ? odT('التقارير لسه بتحمّل', 'Reports still loading') : (pt.marginPct == null ? odT('مفيش تكلفة متسجلة للأصناف المباعة', 'No cost recorded for items sold') : odT('هامش ', 'Margin ') + Number(pt.marginPct).toFixed(1) + '%') + (pt.costMissing ? ' | ' + fmtInt(pt.costMissing) + odT(' صنف من غير تكلفة', ' items without cost') : ''),
      danger: !!(pt.available && pt.profit < 0),
      onClick: function () { if (window.novaSwitchPage) window.novaSwitchPage('reports'); }
    }));

    // 2. المتوقع في الدرج
    var cashSub = data.cashDrawer.available
      ? ('مبيعات نقدي: ' + fmtMoney(data.cashDrawer.cashSales) + ' | مصروفات وسداد: ' + fmtMoney(data.cashDrawer.cashOuts) + (data.cashDrawer.vaultOut > 0 ? ' | توريد خزنة: ' + fmtMoney(data.cashDrawer.vaultOut) : ''))
      : '—';
    grid.appendChild(createTile({
      id: 'cash-drawer',
      label: 'المتوقع في الدرج',
      value: fmtMoney(data.cashDrawer.expected),
      sub: cashSub,
      onClick: function () {
        scrollToSelector('#novaSensitiveLog');
      }
    }));

    // 3. الآجل برا
    var creditSub = data.credit.available
      ? ('متأخر: ' + fmtMoney(data.credit.overdue) + (data.credit.testOutstanding > 0 ? (data.credit.includesTest ? ' · شامل اختبار ' : ' · اختبار مستبعد ') + fmtMoney(data.credit.testOutstanding) : ''))
      : '—';
    grid.appendChild(createTile({
      id: 'credit-out',
      label: 'الآجل برا',
      value: fmtMoney(data.credit.totalOutstanding),
      sub: creditSub,
      danger: !!(data.credit.available && data.credit.overdue > 0),
      onClick: function () {
        scrollToSelector('#novaCreditSection') || scrollToSelector('#novaSensitiveLog');
      }
    }));

    // 4. مستحقات الموردين
    grid.appendChild(createTile({
      id: 'supplier-dues',
      label: 'مستحقات الموردين',
      value: fmtMoney(data.supplierDues.total),
      sub: data.supplierDues.available ? 'فواتير مفتوحة' : '—',
      onClick: function () {
        scrollToSelector('#novaSupplierAccountsSection');
      }
    }));

    // 5. أصناف قربت تخلص صلاحيتها
    var expSub = data.expiring.available
      ? ('القيمة بالتكلفة: ' + fmtMoney(data.expiring.valueAtCost))
      : '—';
    grid.appendChild(createTile({
      id: 'expiring-lots',
      label: 'أصناف قربت تخلص صلاحيتها',
      value: data.expiring.available ? (fmtInt(data.expiring.count) + ' تشغيلة قربت') : '—',
      sub: expSub,
      danger: !!(data.expiring.available && data.expiring.expiredCount > 0),
      onClick: function () {
        scrollToSelector('#novaExpirySection') || scrollToSelector('#novaSensitiveLog');
      }
    }));

    // 6. نواقص
    var lowSub = data.lowStock.available
      ? ('رصيد صفر: ' + fmtInt(data.lowStock.outOfStock))
      : '—';
    grid.appendChild(createTile({
      id: 'low-stock',
      label: 'نواقص',
      value: data.lowStock.available ? (fmtInt(data.lowStock.count) + ' صنف ناقص') : '—',
      sub: lowSub,
      onClick: function () {
        scrollToSelector('#novaLowStockSection');
      }
    }));

    // 7. آخر نسخة احتياطية
    var backupTile = createTile({
      id: 'last-backup',
      label: 'آخر نسخة احتياطية',
      value: data.backup.label,
      sub: data.backup.isRed ? 'محتاج تاخد نسخة دلوقتي' : 'النسخة محدثة',
      danger: data.backup.isRed,
      onClick: openBackupSettings
    });
    var actWrap = document.createElement('span');
    actWrap.className = 'nova-od-actions';
    var backupBtn = document.createElement('span');
    backupBtn.className = data.backup.isRed ? 'btn btn-danger' : 'btn btn-secondary';
    backupBtn.textContent = 'افتح النسخ الاحتياطي';
    actWrap.appendChild(backupBtn);
    backupTile.appendChild(actWrap);
    grid.appendChild(backupTile);

    // 8. التنبيهات
    var alertsBox = document.createElement('div');
    alertsBox.className = 'nova-od-alerts';
    alertsBox.setAttribute('data-od-card', 'alerts');

    var alertsLbl = document.createElement('div');
    alertsLbl.className = 'nova-od-label';
    alertsLbl.textContent = 'التنبيهات';
    alertsBox.appendChild(alertsLbl);

    var ul = document.createElement('ul');
    ul.className = 'nova-od-alert-list';

    if (data.alerts.length === 0) {
      var okLi = document.createElement('li');
      okLi.textContent = 'مفيش تنبيهات عاجلة دلوقتي';
      ul.appendChild(okLi);
    } else {
      for (var i = 0; i < data.alerts.length; i++) {
        var al = data.alerts[i];
        var li = document.createElement('li');
        li.className = al.severity === 'danger' ? 'nova-od-alert-danger' : 'nova-od-alert-warn';
        li.textContent = al.text;
        ul.appendChild(li);
      }
    }
    alertsBox.appendChild(ul);
    grid.appendChild(alertsBox);

    section.appendChild(grid);
    return section;
  }

  function isReportsActive() {
    if (document.body && document.body.dataset && document.body.dataset.novaView) return false;
    return !!document.querySelector('.nova-tab.active[data-page="reports"],.nova-hostmark.active[data-page="reports"]');
  }

  /* PHASE5: the reports summary («الملخص») draws its own number row (#novaKpiPeriod) and keeps this section out of view, so
     today's profit joins that row as a fifth number, where the owner already looks. Only for the day view (the number is
     today's) and only for roles that may see profit. A tap opens «الربح والراكد». */
  function profitKpi() {
    var row = document.querySelector('#novaPageView > #novaKpiPeriod .nova-kpis-period');
    if (!row) return;
    var ex = row.querySelector('[data-kpi="profit"]');
    var may = true;
    // «profit.view» arrives with the roles work; until the rule table knows it, the reports permission decides.
    var act = window.NovaPerms && window.NovaPerms.ACTIONS && window.NovaPerms.ACTIONS.indexOf('profit.view') >= 0 ? 'profit.view' : 'reports.view';
    try { may = !window.novaPerms || typeof window.novaPerms.can !== 'function' || window.novaPerms.can(act); } catch (e) { may = false; }
    if (!may || (window.__novaRepPeriod || 'day') !== 'day') { if (ex) ex.remove(); return; }
    // the profit module (app/578) may arrive a moment after this one: look again shortly instead of waiting for a redraw
    if (!window.novaProfitSlow) { if ((profitKpi.tries = (profitKpi.tries || 0) + 1) < 20) setTimeout(profitKpi, 500); return; }
    profitKpi.tries = 0;
    var pt;
    try { pt = compute(Date.now()).profitToday; } catch (e) { pt = null; }
    if (!pt || !pt.available) { if (ex) ex.remove(); return; }
    injectStyles();
    var sub = (pt.marginPct == null ? odT('مفيش تكلفة متسجلة', 'No cost recorded') : odT('هامش ', 'Margin ') + Number(pt.marginPct).toFixed(1) + '%') +
      (pt.costMissing ? ' · ' + fmtInt(pt.costMissing) + odT(' صنف من غير تكلفة', ' items without cost') : '');
    var key = [pt.profit, sub].join('|');
    if (ex && ex.dataset.key === key) return;
    var el = ex || document.createElement('div');
    el.className = 'nova-kpi nova-kpi-period';
    el.dataset.kpi = 'profit';
    el.dataset.odCard = 'profit-kpi';
    el.dataset.key = key;
    el.setAttribute('role', 'button');
    el.tabIndex = 0;
    el.innerHTML = '<small></small><strong dir="auto"></strong><span class="nova-kpi-delta" data-dir="none"></span>';
    el.children[0].textContent = odT('ربح النهارده', 'Today profit');
    el.children[1].textContent = fmtMoney(pt.profit);
    el.children[2].textContent = sub;
    if (pt.profit < 0) el.children[1].style.color = '#e5484d';
    if (!ex) {
      var go = function () {
        var b = document.querySelector('#novaPageView .rep-secs [data-rsec="profit"]');
        if (b) b.click();
      };
      el.addEventListener('click', go);
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      row.appendChild(el);
    }
  }

  function mountIfNeeded() {
    if (isMounting) return;
    if (!isReportsActive()) return;

    var container = document.getElementById('novaPageView');
    if (!container) return;

    var existing = document.getElementById(SECTION_ID);
    if (existing && existing.parentNode === container && container.firstChild === existing) {
      profitKpi();
      return;
    }

    isMounting = true;
    if (observer) observer.disconnect();
    try {
      injectStyles();
      if (existing && existing.parentNode) {
        existing.parentNode.removeChild(existing);
      }
      var data = compute(Date.now());
      var section = buildSection(data);
      container.insertBefore(section, container.firstChild);
      profitKpi();
    } finally {
      isMounting = false;
      if (observer) observer.observe(container, { childList: true });
    }
  }

  function init() {
    window.novaOwnerDash = {
      compute: compute
    };

    var container = document.getElementById('novaPageView');
    if (container && !observer && typeof MutationObserver === 'function') {
      observer = new MutationObserver(function () {
        if (isMounting) return;
        mountIfNeeded();
      });
      observer.observe(container, { childList: true });
    }

    mountIfNeeded();
    window.addEventListener('nova:lang-change', function () {
      if (!isReportsActive()) return;
      var ex = document.getElementById(SECTION_ID);
      if (ex && ex.parentNode) ex.parentNode.removeChild(ex);
      mountIfNeeded();
    });
    window.addEventListener('nova-archive-loaded', function () {
      if (!isReportsActive()) return;
      var ex = document.getElementById(SECTION_ID);
      if (ex && ex.parentNode) ex.parentNode.removeChild(ex);
      mountIfNeeded();
    });
  }

  init();
})();