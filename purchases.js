import { readDays, buildNeeds, distribute, filterOffers, offerKey, groupCart, numberOrNull, createOfferSearch, expiredSessionMessage, compareSplitModes, applyManualSplit, createMockPurchasingScenario } from './purchases-core.js';

const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Number.isFinite(n) ? new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n) : '—';
const fmtMoney = n => Number.isFinite(n) ? new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n) : '—';

const PREF = 'novaPurchasePrefsV1';
const DRAFT = 'novaPurchaseDraftV1';
const DRAFTS_LIST = 'novaPurchaseDraftsV1';
const WORKING_KEY = 'novaPurchaseNeedsWorkingV1';
const LIMITS = 'novaPurchaseLimitsV1';
const SESSION_PIN_KEY = 'novaNeedsSessionPin';
// Owner 20 Nov 02:4x: preview/staging read the stock source with a server-side PIN (no PIN card), and the
// source takes ~6 s, so wait for the server (same 45 s limit as the Worker) instead of showing the PIN card at 600 ms.
const PINLESS_TIMEOUT_MS = 45000;
// q17 C (owner 22 Nov): opening / viewing / adding / removing items needs no PIN. Without a session PIN the list opens
// from this device's last loaded copy (+ manual items); only loading fresh stock (the source is PIN-protected on the
// server) and SENDING a real order to a supplier ask for the dashboard PIN (sessionStorage, PERF-05 behaviour kept).
const LAST_STOCK_KEY = 'novaNeedsLastStockV1';
let needsRenderLimit = 50;
let localMode = false;
let pinAsk = false;
function saveLastStock(list, at) {
  try {
    const keep = buildNeeds(list, { ...prefs, limits }).map(i => i.key), set = new Set(keep);
    const rows = list.filter(r => set.has(String(r.id || r.code || '').trim() + '::' + (r.unit || 'pack'))).slice(0, 1500);
    localStorage.setItem(LAST_STOCK_KEY, JSON.stringify({ at: at || Date.now(), items: rows }));
  } catch {}
}
function readLastStock() {
  try { const o = JSON.parse(localStorage.getItem(LAST_STOCK_KEY) || 'null'); return o && Array.isArray(o.items) ? o : null; } catch { return null; }
}
let reorderLoading = false;
function novaKeepsStock() {
  try { return localStorage.getItem('novaBackend.enabled') === 'true' && (JSON.parse(localStorage.getItem('nova-rx-lots-v1') || '[]') || []).length > 0; } catch { return false; }
}
function readDeviceLowStock() {
  try {
    const par = window.parent && window.parent !== window ? window.parent : null;
    // PHASE3: one shortage rule with the owner dashboard (sales of the last 30 days + the item's minimum).
    if (par && par.novaItemLimits && typeof par.novaItemLimits.reorder === 'function') {
      const r = par.novaItemLimits.reorder();
      if (r && Array.isArray(r.items)) return r;
    }
    if (par && par.novaLazy && typeof par.novaLazy.load === 'function' && par.NOVA_DEMO) {
      if (!reorderLoading) {
        reorderLoading = true;
        par.novaLazy.load().then(() => { if (localMode && par.novaItemLimits && par.novaItemLimits.reorder) openLocal(pinAsk); }, () => {});
      }
      return { at: 0, items: [], tracked: 0, loading: true };
    }
    if (par && par.NOVA_DEMO && Array.isArray(par.NOVA_DEMO.products) && typeof par.novaStockNow === 'function') {
      const out = [];
      let tracked = 0;
      for (const p of par.NOVA_DEMO.products) {
        if (!p) continue;
        const n = par.novaStockNow(p);
        if (n == null || !Number.isFinite(Number(n))) continue;
        tracked += 1;
        if (Number(n) >= 30) continue;
        out.push({
          id: String(p.barcode || p.key || p.id || p.name || ''),
          code: String(p.barcode || p.key || p.id || ''),
          name: String(p.name || ''),
          unit: 'pack',
          stock: Number(n),
          minStock: 30,
          idealStock: 30,
          price: Number(p.price) || null
        });
      }
      return { at: Date.now(), items: out, tracked };
    }
  } catch {}
  try {
    const saved = JSON.parse(localStorage.getItem('nova-rx-device-low-v1') || 'null');
    if (saved && Array.isArray(saved.items)) return { at: saved.at || Date.now(), items: saved.items, tracked: Number(saved.tracked) || 0 };
  } catch {}
  // Standalone cold fallback before index.html runs: mirror novaStock.lotList + allocLine + available from localStorage
  try {
    const lotsRaw = JSON.parse(localStorage.getItem('nova-rx-lots-v1') || '[]');
    if (!Array.isArray(lotsRaw) || !lotsRaw.length) return null;
    const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !Number.isNaN(Date.parse(s + 'T00:00:00Z'));
    const OPEN_LOT = 'رصيد أول المدة', OPEN_EXP = '9999-12-31', isOpen = x => !!x && x.lot === OPEN_LOT && x.expiry === OPEN_EXP;
    const clean = x => Math.round((Number(x) || 0) * 1e6) / 1e6;
    const jRead = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch { return d; } };
    const fracs = jRead('nova-rx-lot-frac-v1', []);
    const fold = jRead('nova-rx-sales-fold-v1', null);
    const sales = jRead('nova-rx-sales-v1', []);
    const rets = jRead('nova-rx-returns-v1', []);
    const recalls = jRead('nova-rx-recalls-v1', []);
    const customItems = jRead('nova-rx-custom-items-v1', []);
    const receipts = jRead('nova-rx-receipts-v1', []);
    const allowExp = (() => { try { return localStorage.getItem('nova-rx-block-expired-v1') === '0'; } catch { return false; } })();
    const todayIso = new Date().toISOString().slice(0, 10);
    const nameMap = new Map(), priceMap = new Map();
    const recordMeta = (k, name, price) => {
      if (!k) return;
      if (name && !nameMap.has(k)) nameMap.set(k, String(name));
      const p = Number(price);
      if (Number.isFinite(p) && p > 0 && !priceMap.has(k)) priceMap.set(k, p);
    };
    if (Array.isArray(customItems)) for (const c of customItems) if (c) recordMeta(String(c.barcode || c.key || c.id || ''), c.name, c.price);
    if (Array.isArray(receipts)) for (const rc of receipts) if (rc && Array.isArray(rc.lines)) for (const rl of rc.lines) if (rl) recordMeta(String(rl.key || rl.code || ''), rl.name, rl.price);
    const byKey = new Map();
    for (const x of lotsRaw) {
      if (!x || typeof x.key !== 'string' || !x.key || typeof x.lot !== 'string' || !x.lot || !validDate(x.expiry) || !Number.isInteger(x.qty) || x.qty <= 0) continue;
      recordMeta(x.key, x.name, x.price);
      let m = byKey.get(x.key);
      if (!m) byKey.set(x.key, m = new Map());
      const id = x.lot + '\0' + x.expiry;
      let e = m.get(id);
      if (!e) m.set(id, e = { key: x.key, lot: x.lot, expiry: x.expiry, onHand: 0 });
      e.onHand += x.qty;
    }
    if (!byKey.size) return null;
    if (Array.isArray(fracs)) {
      for (const f of fracs) {
        if (!f || !f.key || !f.lot || !validDate(f.expiry) || !Number.isFinite(Number(f.qty))) continue;
        const m = byKey.get(f.key); if (!m) continue;
        const id = f.lot + '\0' + f.expiry;
        let e = m.get(id);
        if (!e) m.set(id, e = { key: f.key, lot: f.lot, expiry: f.expiry, onHand: 0 });
        e.onHand = clean(e.onHand + Number(f.qty));
      }
    }
    const foldLots = (fold && fold.lots) || {};
    const lists = new Map();
    for (const [k, m] of byKey.entries()) {
      const used = foldLots[k];
      if (used) for (const id of Object.keys(used)) { const e = m.get(id); if (e) e.onHand = Math.max(0, clean(e.onHand - (Number(used[id]) || 0))); }
      for (const e of m.values()) if (e.onHand < 0) e.onHand = 0;
      lists.set(k, [...m.values()].sort((a, b) => (isOpen(b) - isOpen(a)) || a.expiry.localeCompare(b.expiry) || a.lot.localeCompare(b.lot)));
    }
    const retBySale = new Map();
    if (Array.isArray(rets)) {
      for (const r of rets) {
        if (!r || !r.saleId || !Array.isArray(r.lines)) continue;
        let rm = retBySale.get(r.saleId);
        if (!rm) retBySale.set(r.saleId, rm = {});
        for (const rl of r.lines) if (rl && rl.idx !== undefined) rm[rl.idx] = (rm[rl.idx] || 0) + (Number(rl.qty) || 0);
      }
    }
    const pending = new Set((fold && Array.isArray(fold.pending)) ? fold.pending : []);
    if (Array.isArray(sales)) {
      for (let si = sales.length - 1; si >= 0; si--) {
        const s = sales[si];
        if (!s || !Array.isArray(s.lines) || pending.has(s.id)) continue;
        const rq = retBySale.get(s.id) || {};
        for (let li = 0; li < s.lines.length; li++) {
          const l = s.lines[li];
          if (!l) continue;
          const k = String(l.key || l.barcode || l.name || '');
          recordMeta(k, l.name, l.price);
          const list = lists.get(k);
          if (!list || !list.length) continue;
          const nq = Math.max(0, (Number(l.qty) || 0) - (rq[li] || 0));
          const uf = Number(l.unitFactor) > 0 ? Number(l.unitFactor) : 1;
          let net = clean(uf > 1 ? nq / uf : nq);
          if (net <= 0) continue;
          if (Array.isArray(l.lots) && l.lots.length) {
            for (const al of l.lots) {
              if (net <= 0) break;
              const m = list.find(x => x.lot === al.lot && (!al.expiry || x.expiry === al.expiry) && x.onHand > 0) || list.find(x => x.lot === al.lot && x.onHand > 0);
              if (m) { const d = Math.min(m.onHand, net, Number(al.qty) || net); m.onHand -= d; net -= d; }
            }
          }
          if (net > 0) {
            for (const x of list) { if (net <= 0) break; if ((isOpen(x) || x.expiry >= todayIso) && x.onHand > 0) { const d = Math.min(x.onHand, net); x.onHand -= d; net -= d; } }
            for (const x of list) { if (net <= 0) break; if (x.onHand > 0) { const d = Math.min(x.onHand, net); x.onHand -= d; net -= d; } }
          }
        }
      }
    }
    const recalledSet = new Set(Array.isArray(recalls) ? recalls.map(r => r && r.key && r.lot ? (r.key + '|' + r.lot) : '').filter(Boolean) : []);
    const items = [];
    for (const [k, list] of lists.entries()) {
      let avail = 0;
      for (const x of list) {
        if (recalledSet.has(k + '|' + x.lot)) continue;
        if (allowExp || isOpen(x) || x.expiry >= todayIso) avail += x.onHand;
      }
      const q = Math.max(0, Math.round(clean(avail) * 100) / 100);
      if (q < 30) items.push({ id: k, code: k, name: nameMap.get(k) || k, unit: 'pack', stock: q, minStock: 30, idealStock: 30, price: priceMap.has(k) ? priceMap.get(k) : null });
    }
    return { at: Date.now(), items, tracked: byKey.size };
  } catch { return null; }
}
function openLocal(ask) {
  const last = readLastStock();
  const dev = readDeviceLowStock();
  const hasSync = !!(dev && Array.isArray(dev.items) && (dev.items.length > 0 || Number(dev.tracked) > 0));
  const useDev = !!(hasSync && (!last || !last.items.length || Number(dev.at || 0) >= Number(last.at || 0)));
  const src = useDev ? dev : last;
  rawItems = src ? src.items : [];
  lastUpdatedDate = src ? new Date(src.at) : null;
  needPin = false; loadError = ''; loadingStock = false; localMode = true; pinAsk = !!ask; unknownNeeds = !src;
  if ($('sourceState')) $('sourceState').textContent = (src && src.items.length) ? (useDev ? 'نواقص مخزون الجهاز' : 'آخر نسخة محفوظة على الجهاز') : 'قائمة يدوية · حدّث من المخزون برمز فتح النواقص (من المدير)';
  status('');
  rebuild();
  if (pinAsk) focusUnlock();
}

let prefs = { days: 21, level: 'ideal', mode: 'auto', suppliers: ['aumet', 'pharmaoverseas'], aumetSellers: [], excludedSuppliers: [], excludedSellers: [] };
try { const p = JSON.parse(localStorage.getItem(PREF) || 'null'); if (p && typeof p === 'object') prefs = { ...prefs, ...p }; } catch {}
prefs.mode = prefs.mode === 'manual' ? 'manual' : 'auto';
prefs.suppliers = Array.isArray(prefs.suppliers) ? prefs.suppliers.filter(x => ['aumet', 'pharmaoverseas'].includes(x)) : [];
prefs.aumetSellers = Array.isArray(prefs.aumetSellers) ? prefs.aumetSellers.map(String) : [];
prefs.excludedSuppliers = Array.isArray(prefs.excludedSuppliers) ? prefs.excludedSuppliers.filter(x => ['aumet', 'pharmaoverseas'].includes(x)) : [];
prefs.excludedSellers = Array.isArray(prefs.excludedSellers) ? prefs.excludedSellers.map(String) : [];

let limits = {};
try { const l = JSON.parse(localStorage.getItem(LIMITS) || 'null'); if (l && typeof l === 'object') limits = l; } catch {}

let working = { removedKeys: [], addedItems: [], qtyOverrides: {} };
function loadWorking() {
  try {
    const w = JSON.parse(localStorage.getItem(WORKING_KEY) || 'null');
    if (w && typeof w === 'object') {
      working = {
        removedKeys: Array.isArray(w.removedKeys) ? w.removedKeys.map(String) : [],
        addedItems: Array.isArray(w.addedItems) ? w.addedItems.filter(x => x && x.key) : [],
        qtyOverrides: w.qtyOverrides && typeof w.qtyOverrides === 'object' ? w.qtyOverrides : {}
      };
    }
  } catch {}
}
function saveWorking() {
  try { localStorage.setItem(WORKING_KEY, JSON.stringify(working)); } catch {}
}
loadWorking();

function loadDraftsList() {
  try {
    let arr = JSON.parse(localStorage.getItem(DRAFTS_LIST) || '[]');
    if (Array.isArray(arr) && arr.length) {
      /* R69 (Nova): one draft per content — identical copies (same items and quantities) collapse into the newest one */
      const seen = new Set(), sg = d => (d.items || []).map(l => (l.key || l.code || l.name) + ':' + l.qty).sort().join('|');
      const before = arr.length; arr = arr.filter(d => { const k = sg(d); if (!k || !seen.has(k)) { seen.add(k); return true; } return false; });
      if (arr.length !== before) { try { localStorage.setItem(DRAFTS_LIST, JSON.stringify(arr)); } catch {} }
      { const ex = excludedCodes(); if (ex.size) arr = arr.map(d => { const keep = (d.items || []).filter(l => !isExcludedRow({ id: l.key, code: l.code, key: l.key }, ex)); return keep.length === (d.items || []).length ? d : { ...d, items: keep, testsRemoved: ((d.items || []).length - keep.length) }; }).filter(d => (d.items || []).length); }
      return arr;
    }
    const single = JSON.parse(localStorage.getItem(DRAFT) || 'null');
    if (single && typeof single === 'object' && single.id) return [single];
    return [];
  } catch { return []; }
}
function saveDraftsList(arr) {
  try { localStorage.setItem(DRAFTS_LIST, JSON.stringify(arr.slice(0, 20))); } catch {}
}

let rawItems = [];
let items = [];
let sellers = [];
let offersByItem = new Map();
let dashboardPin = '';
try { dashboardPin = sessionStorage.getItem(SESSION_PIN_KEY) || ''; } catch {}
let busy = false;
let generation = 0;
let lastDraftText = '';
let pendingSellerIds = new Set();
let pendingExcludedSellers = new Set();
let stockChipFilter = 'all'; // 'all' | 'out' | 'low'
let loadingStock = false;
let loadError = '';
let unknownNeeds = false; // UX2 1212: no stock source yet (no count, no purchase invoice)
let slowLoad = false, slowTimer = 0;
let needPin = false;
let wrongPin = false;
let mockScenario = null;
let lastUpdatedDate = null;

// Autocomplete & highlight & undo state
let catalogExtra = [];
let catalogExtraLoaded = false;
let currentSuggestions = [];
let activeSuggIdx = 0;
let newlyAddedKey = '';
let newlyAddedTimer = null;
let highlightKey = '';
let highlightTimer = null;
let lastUndo = null;
let undoTimer = null;

const PINLESS = (() => {
  try {
    const e = String(window.NOVA_ENV || '').toLowerCase();
    if (e === 'staging' || e === 'preview') return true;
    if (e) return false;
    return /^nova-rx-(preview|staging)[.-][a-z0-9.-]*workers\.dev$/i.test(location.hostname);
  } catch { return false; }
})();

const provider = () => window.NOVA_SUPPLIER_PROVIDER;
const offerSearch = createOfferSearch({
  request: async (query, opts) => {
    const r = await provider().search(query, opts);
    return {
      rows: (r.results || []).flatMap(x => x.offers || []),
      suppliers: r.suppliers || [],
      complete: opts.supplierIds.length > 0 && opts.supplierIds.every(id => (r.suppliers || []).some(s => s.id === id && s.state === 'ok'))
    };
  }
});

function setSessionPin(pin) {
  try {
    if (pin) sessionStorage.setItem(SESSION_PIN_KEY, pin);
    else sessionStorage.removeItem(SESSION_PIN_KEY);
  } catch {}
}

function status(text, error = false) {
  const el = $('status');
  if (!el) return;
  el.textContent = text || '';
  el.classList.toggle('warning', !!error);
}

function supplierName(id) {
  return id === 'aumet' ? 'أوميت' : id === 'pharmaoverseas' ? 'فارما أوفرسيز' : String(id || '—');
}

function coverageLabel(days) {
  const d = Number(days);
  if (d === 7) return 'أسبوع';
  if (d === 14) return 'أسبوعين';
  if (d === 21) return '3 أسابيع';
  if (d === 30) return 'شهر';
  return `${fmt(d)} يوم`;
}

function suppliersShortLabel() {
  const a = prefs.suppliers.includes('aumet');
  const p = prefs.suppliers.includes('pharmaoverseas');
  if (a && p) return 'أوميت + فارما';
  if (a) return 'أوميت';
  if (p) return 'فارما أوفرسيز';
  return 'ولا مورد';
}

function suppliersCountLabel() {
  const a = prefs.suppliers.includes('aumet');
  const p = prefs.suppliers.includes('pharmaoverseas');
  if (a && p) return 'موردين';
  if (a) return 'أوميت';
  if (p) return 'فارما';
  return 'بلا موردين';
}

function activeFilterCount() {
  let c = 0;
  if (prefs.suppliers.length) c += prefs.suppliers.length;
  return Math.max(1, c);
}

function relativeTimeLabel(d) {
  if (!d || Number.isNaN(d.getTime())) return 'الآن';
  const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (diffSec < 45) return 'الآن';
  if (diffSec < 120) return 'من دقيقة';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `من ${fmt(mins)} د`;
  return d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}

function syncFilterUI() {
  const supText = suppliersShortLabel();
  const covText = coverageLabel(prefs.days);
  if ($('inlineSupplierText')) $('inlineSupplierText').textContent = supText;
  if ($('tileFilterSummary')) $('tileFilterSummary').textContent = `${suppliersCountLabel()} · ${covText}`;
  if ($('phoneFilterBadge')) $('phoneFilterBadge').textContent = fmt(activeFilterCount());

  const sel = $('coverageSelect');
  if (sel) {
    const val = String(prefs.days);
    const hasOpt = [...sel.options].some(o => o.value === val);
    const customOpt = sel.querySelector('option[data-custom]');
    if (!hasOpt) {
      if (customOpt) { customOpt.value = val; customOpt.textContent = covText; }
      else {
        const o = document.createElement('option');
        o.value = val; o.textContent = covText; o.dataset.custom = '1';
        sel.appendChild(o);
      }
    } else if (customOpt) {
      customOpt.remove();
    }
    sel.value = val;
  }

  if ($('days')) $('days').value = String(prefs.days);
  document.querySelectorAll('[data-filter-supplier]').forEach(btn => {
    const id = btn.dataset.filterSupplier;
    btn.setAttribute('aria-pressed', String(prefs.suppliers.includes(id)));
  });
  document.querySelectorAll('[data-filter-days]').forEach(btn => {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.filterDays) === Number(prefs.days)));
  });
  if ($('ideal')) $('ideal').setAttribute('aria-pressed', String(prefs.level === 'ideal'));
  if ($('minimum')) $('minimum').setAttribute('aria-pressed', String(prefs.level === 'minimum'));
  if ($('modeAuto')) $('modeAuto').setAttribute('aria-pressed', String(prefs.mode === 'auto'));
  if ($('modeManual')) $('modeManual').setAttribute('aria-pressed', String(prefs.mode === 'manual'));
}

function updateDraftsCountUI() {
  const n = loadDraftsList().length;
  if ($('tileDraftsCount')) $('tileDraftsCount').textContent = n ? `${fmt(n)} محفوظة` : '0 محفوظة';
}

function persist() {
  syncFilterUI();
  try { localStorage.setItem(PREF, JSON.stringify(prefs)); } catch { status('تعذر حفظ الاختيارات على الجهاز', true); }
}

function setBusy(value) {
  busy = value;
  ['load', 'days', 'minimum', 'ideal', 'openSettings', 'modeAuto', 'modeManual', 'loadMock', 'coverageSelect'].forEach(id => {
    if ($(id)) $(id).disabled = value;
  });
}

function isOut(i) {
  const s = numberOrNull(i.stock);
  return s !== null && s <= 0;
}

function weeklyRateText(item) {
  let w = numberOrNull(item.weeklySales);
  if (w === null) {
    const d = numberOrNull(item.dailyRate ?? item.dailySales);
    if (d !== null) w = d * 7;
  }
  if (w === null) return '—';
  const rounded = w >= 1 ? Math.round(w) : Math.round(w * 10) / 10;
  return `${fmt(rounded)} / أسبوع`;
}

function weeklyRatePhoneText(item) {
  let w = numberOrNull(item.weeklySales);
  if (w === null) {
    const d = numberOrNull(item.dailyRate ?? item.dailySales);
    if (d !== null) w = d * 7;
  }
  if (w === null) return '';
  const rounded = w >= 1 ? Math.round(w) : Math.round(w * 10) / 10;
  return `بيتباع ${fmt(rounded)} في الأسبوع`;
}

function itemSupplierLabel(item) {
  const alloc = item.allocations?.[0];
  if (alloc?.offer) return alloc.offer.sellerName || supplierName(alloc.offer.supplierId);
  if (item.cheapestSupplier) return String(item.cheapestSupplier);
  if (item.supplierName) return String(item.supplierName);
  if (item.supplierId) return supplierName(item.supplierId);
  return '—';
}

/* R69 (Nova): the suggested quantity is always shown with its own formula (balance / minimum / weekly sales) — never a bare number */
function formulaLine(item) {
  const stk = numberOrNull(item.stock), q = Number(item.qty) || 0, tg = numberOrNull(item.target), mn = numberOrNull(item.minLimit ?? item.minStock);
  const dly = numberOrNull(item.dailyRate ?? item.dailySales), wk = dly !== null ? Math.round(dly * 7 * 10) / 10 : null;
  if (stk === null || tg === null || !item.suggested) return '';
  const manual = Number(q) !== Math.max(0, Math.ceil(tg - stk - 1e-9));
  const txt = `الاقتراح ${fmt(Math.max(0, Math.ceil(tg - stk - 1e-9)))} = المستهدف ${fmt(tg)} − الرصيد ${fmt(stk)} · الحد الأدنى ${mn !== null ? fmt(mn) : 'غير محدد'} · مبيعات الأسبوع ${wk !== null ? fmt(wk) : 'غير معروفة'}${wk === 0 ? ' (مفيش مبيعات: بيوصّل للحد الأدنى بس)' : ''}${manual ? ' · الكمية معدّلة يدويًا' : ''}`;
  return `<small class="needs-formula" data-formula>${esc(txt)}</small>`;
}
function manualCostRec(item) { /* R92: the catalog purchase price entered from the order row (fresh approval, logged before/after) — it IS the item's purchase price from then on, in the rows, the search and the drafts */
  try { const m = JSON.parse(localStorage.getItem('nova-rx-purchase-cost-v1') || '{}'); const r = m[item.key] || m[item.code] || m[item.id]; return r && Number(r.cost) > 0 ? r : null; } catch { return null; }
}
function manualCost(item) { const r = manualCostRec(item); return r ? Number(r.cost) : null; }
function itemPriceNumber(item) {
  const alloc = item.allocations?.[0];
  if (alloc && numberOrNull(alloc.price) !== null) return numberOrNull(alloc.price);
  const mc = manualCost(item); if (mc !== null) return mc; /* R92: an approved typed price wins over the old catalog value */
  return numberOrNull(item.purchasePrice ?? item.cost); /* R69: the selling price is never used as a purchase cost */
}

function enrichItem(item, rawSource) {
  const src = rawSource || item;
  return {
    ...item,
    selected: true,
    weeklySales: src.weeklySales ?? item.weeklySales ?? null,
    cheapestSupplier: src.cheapestSupplier ?? src.supplierName ?? item.cheapestSupplier ?? null,
    purchasePrice: src.purchasePrice ?? src.cost ?? src.price ?? item.purchasePrice ?? null,
    price: src.price ?? src.purchasePrice ?? item.price ?? null,
    gtin: src.gtin ?? src.barcode ?? item.gtin ?? null
  };
}

/* R70 (Nova): test items and archived items never enter the shortages, the suggestion, the drafts or the export */
function excludedCodes() {
  const s = new Set(), add = (...v) => v.forEach(x => { if (x != null && String(x).trim()) s.add(String(x).trim()); });
  try {
    const par = window.parent && window.parent !== window ? window.parent : null;
    const P = (par && par.NOVA_DEMO && par.NOVA_DEMO.products) || [];
    P.forEach(p => { if (p && (p.isTest === true || p.test === true)) add(p.barcode, p.id, p.key); });
  } catch {}
  try {
    const ids = new Set(JSON.parse(localStorage.getItem('nova-rx-test-ids') || '[]').map(String));
    (JSON.parse(localStorage.getItem('nova-rx-custom-items-v1') || '[]') || []).forEach(c => { if (c && (ids.has(String(c.id)) || c.isTest === true)) add(c.barcode, c.id, c.key); });
    ids.forEach(i => add(i));
  } catch {}
  try { (JSON.parse(localStorage.getItem('nova-rx-archived-v1') || '[]') || []).forEach(r => { if (r) add(r.id, r.barcode, r.key); }); } catch {}
  return s;
}
function isExcludedRow(r, ex) { return !!r && [r.id, r.code, r.key, r.barcode].some(x => x != null && ex.has(String(x).trim())); }
function rebuild() {
  try {
    { const ex = excludedCodes(); if (ex.size && rawItems.some(r => isExcludedRow(r, ex))) rawItems = rawItems.filter(r => !isExcludedRow(r, ex)); }
    const rawDays = $('days') ? $('days').value : prefs.days;
    prefs.days = readDays(rawDays);
    if ($('days')) $('days').value = String(prefs.days);

    const rawByKey = new Map();
    for (const r of rawItems) {
      const id = String(r.id || r.code || '').trim();
      if (!id) continue;
      rawByKey.set(`${id}::${r.unit || 'pack'}`, r);
    }

    const removedSet = new Set(working.removedKeys);
    const built = buildNeeds(rawItems, { ...prefs, limits })
      .filter(i => !i.issue && !removedSet.has(i.key))
      .map(i => {
        const enriched = enrichItem(i, rawByKey.get(i.key));
        const ov = numberOrNull(working.qtyOverrides[enriched.key]);
        if (ov !== null && ov > 0) {
          enriched.qty = Math.floor(ov);
          enriched.unallocated = enriched.qty;
        }
        return enriched;
      });

    const builtMap = new Map(built.map(i => [i.key, i]));
    const finalList = [];

    // Manually added items (preserved across reload)
    const tail = []; /* R88: manual lines come AFTER the built needs (same order as when they were added) */
    for (const added of working.addedItems) {
      if (removedSet.has(added.key)) continue;
      if (builtMap.has(added.key)) {
        const existing = builtMap.get(added.key);
        const ov = numberOrNull(working.qtyOverrides[added.key]);
        if (ov !== null && ov > 0) existing.qty = Math.floor(ov);
      } else {
        const ov = numberOrNull(working.qtyOverrides[added.key]);
        const qty = ov !== null && ov > 0 ? Math.floor(ov) : Math.max(1, Number(added.qty) || 1);
        tail.push({
          ...added,
          qty,
          selected: true,
          allocations: added.allocations || [],
          unallocated: qty
        });
      }
    }
    for (const rest of builtMap.values()) finalList.push(rest);
    finalList.push(...tail);

    items = finalList;
    offersByItem.clear();
    generation++;
    persist();
    render();
  } catch (e) {
    status(e.message, true);
  }
}

function visibleItems() {
  if (stockChipFilter === 'out') return items.filter(isOut);
  if (stockChipFilter === 'low') return items.filter(i => !isOut(i));
  return items;
}

function updatePanelVisibility() {
  const panel = $('panelNeeds');
  const stagePill = $('needsStagePill');
  const lockWrap = $('needsLockWrap');
  const railOpen = $('needsRailOpen');
  const inlineCtrls = $('needsInlineCtrls');
  const phoneSubrow = $('needsPhoneSubrow');
  const searchBox = $('needsSearchBox');
  const emptyLocked = $('needsEmptyLocked');
  const stateBox = $('needsStateBox');
  const tableWrap = $('needsTableWrap');
  const phoneCtaWrap = $('needsPhoneCtaWrap');

  const isLocked = needPin && !loadingStock;
  const isError = !needPin && !loadingStock && !!loadError;
  const isReady = !needPin && !loadingStock && !loadError;
  const showOpenChrome = isReady || (loadingStock && rawItems.length > 0);

  const stateName = isLocked ? 'locked' : loadingStock ? 'loading' : isError ? 'error' : 'ready';
  if (panel) panel.dataset.state = stateName;

  if (stagePill) {
    const emptyReady = showOpenChrome && rawItems.length === 0;
    stagePill.hidden = emptyReady;
    if (!emptyReady) {
      stagePill.textContent = showOpenChrome ? 'مرحلة 2 من 5 · راجع الكميات' : 'مرحلة 1 من 5 · افتح النواقص';
    }
  }

  if (lockWrap) lockWrap.hidden = !(isLocked || (pinAsk && isReady));
  if (panel) panel.dataset.local = localMode ? '1' : '0';
  if ($('lockNeedsBtn')) $('lockNeedsBtn').hidden = !dashboardPin; // q17 C: nothing to lock without a PIN
  if ($('phoneLockBtn')) $('phoneLockBtn').hidden = !dashboardPin;
  if (localMode && !lastUpdatedDate && $('sourceTime')) $('sourceTime').textContent = '—';
  if (railOpen) railOpen.hidden = !showOpenChrome;
  if (inlineCtrls) inlineCtrls.hidden = !showOpenChrome;
  if (phoneSubrow) phoneSubrow.hidden = !showOpenChrome;
  if (searchBox) searchBox.hidden = !showOpenChrome;
  if (emptyLocked) emptyLocked.hidden = !isLocked;
  if (phoneCtaWrap) phoneCtaWrap.hidden = !isReady;

  const unlockHint = $('unlockHint');
  if (unlockHint) unlockHint.hidden = !wrongPin;

  if (stateBox) {
    stateBox.hidden = isLocked || isReady || (loadingStock && rawItems.length > 0);
    if (loadingStock) {
      stateBox.innerHTML = '<div class="stock-skeleton pur-loading" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span><span>جارٍ تحميل النواقص من مخزون الصيدلية…</span>' + (slowLoad ? '<span class="pur-slow">المخزون كبير وبياخد وقت، لسه بيقرا. مفيش حاجة واقفة.</span>' : '') + '</div>';
    } else if (isError) {
      stateBox.innerHTML = `<div class="needs-error-card" role="alert"><span class="load-note load-error">${esc(loadError)}</span><button type="button" class="primary pur-retry" data-empty-act="retry">حاول تاني</button></div>`;
    }
  }

  if (tableWrap) tableWrap.hidden = !(isReady || (loadingStock && rawItems.length > 0));
}

function render() {
  updatePanelVisibility();
  updateDraftsCountUI();
  syncFilterUI();

  const outCount = items.filter(isOut).length;
  const lowCount = items.filter(i => !isOut(i)).length;
  const activeCount = items.filter(i => !i.issue && i.qty > 0).length;

  const unk = unknownNeeds && !rawItems.length; // owner 12-12: no stock source yet = say «غير معروف», never a red 0
  ['countOutOfStock', 'countLowStock'].forEach((id, i) => { const e = $(id); if (!e) return; e.textContent = unk ? 'غير معروف' : fmt(i ? lowCount : outCount); e.classList.toggle('nx-unk', unk); });
  if ($('shortTotal')) $('shortTotal').textContent = unk ? '' : 'النواقص ' + fmt(outCount + lowCount) + ' · خلصانين ' + fmt(outCount) + ' · تحت الحد ' + fmt(lowCount); if ($('shortTotal')) $('shortTotal').title = 'النواقص = ' + fmt(outCount + lowCount) + ' صنف (خلصانين ' + fmt(outCount) + ' + تحت الحد الأدنى ' + fmt(lowCount) + ') — نفس عدد شاشة المخزون';
  if ($('counterOutBtn')) $('counterOutBtn').setAttribute('aria-pressed', String(stockChipFilter === 'out'));
  if ($('counterLowBtn')) $('counterLowBtn').setAttribute('aria-pressed', String(stockChipFilter === 'low'));

  const ctaText = activeCount ? `جهّز طلبية ${fmt(activeCount)} صنف` : 'جهّز طلبية 0 صنف';
  if ($('prepareOrderLabel')) $('prepareOrderLabel').textContent = ctaText;
  if ($('prepareOrderBtn')) $('prepareOrderBtn').disabled = activeCount === 0 || busy;
  if ($('phonePrepareOrderBtn')) {
    $('phonePrepareOrderBtn').textContent = ctaText;
    $('phonePrepareOrderBtn').disabled = activeCount === 0 || busy;
  }
  if ($('needsPhoneSummary')) {
    $('needsPhoneSummary').textContent = `${fmt(activeCount)} صنف محتاج يتطلب`;
  }
  if ($('sourceTime') && lastUpdatedDate) {
    $('sourceTime').textContent = relativeTimeLabel(lastUpdatedDate);
  }

  if (needPin || loadingStock || loadError) return;

  const view = visibleItems();
  const tbody = $('rows');
  if (!tbody) return;

  const tbl = tbody.closest('table');
  if (!view.length) {
    if (tbl) tbl.classList.remove('hide-col-rate', 'hide-col-sup');
    tbody.innerHTML = `<tr><td colspan="7" class="needs-empty-row"><span>${items.length ? 'مفيش أصناف مطابقة للتصفية الحالية.' : (unknownNeeds ? 'النواقص غير معروفة لحد أول جرد أو فاتورة شراء. تقدر تضيف أي صنف بإيدك من خانة البحث فوق.' : 'مفيش نواقص دلوقتي — استخدم خانة البحث فوق لإضافة أي صنف للطلبية.')}</span></td></tr>`;
    return;
  }

  let hasRateCol = false, hasSupCol = false;
  for (const item of view) {
    if (weeklyRateText(item) !== '—') hasRateCol = true;
    if (itemSupplierLabel(item) !== '—') hasSupCol = true;
    if (hasRateCol && hasSupCol) break;
  }
  if (tbl) {
    tbl.classList.toggle('hide-col-rate', !hasRateCol);
    tbl.classList.toggle('hide-col-sup', !hasSupCol);
  }

  const shown = view.length > needsRenderLimit ? view.slice(0, needsRenderLimit) : view;
  const moreRow = view.length > shown.length
    ? `<tr class="needs-more-row"><td colspan="8" style="text-align:center;padding:12px"><button type="button" class="secondary" data-action="show-more">عرض المزيد (${fmt(shown.length)} / ${fmt(view.length)})</button></td></tr>`
    : '';
  tbody.innerHTML = shown.map((item, idx) => {
    const stk = numberOrNull(item.stock);
    const out = stk !== null && stk <= 0;
    const stkCls = out ? 'red' : 'amber';
    const isNew = item.key === newlyAddedKey;
    const isHi = item.key === highlightKey;
    const sup = itemSupplierLabel(item);
    const pr = itemPriceNumber(item);
    const prText = pr !== null ? fmtMoney(pr) + ' ج.م' : 'تكلفة غير معروفة'; /* R73: every purchase price shows its currency */
    const wWide = weeklyRateText(item);
    const wPhone = weeklyRatePhoneText(item);
    const phoneMeta = [
      `<span class="${stkCls}">الرصيد ${stk !== null ? fmt(stk) : '—'}${out ? ' · خلص' : ''}</span>`,
      wPhone ? `<span>${esc(wPhone)}</span>` : '',
      sup !== '—' || pr !== null ? `<span>${esc(sup !== '—' ? sup : '')}${sup !== '—' && pr !== null ? ' ' : ''}${pr !== null ? fmt(pr) + ' ج.م' : ''}</span>` : ''
    ].filter(Boolean).join(' · ');

    const splitDetail = item.allocations?.length > 1
      ? `<small class="split-note" data-split-explanation="${esc(item.splitExplanation || '')}" title="${esc(item.splitExplanation || '')}">مقسم على ${fmt(item.allocations.length)} عروض (${item.allocations.map(a => `${esc(a.offer.sellerName || supplierName(a.offer.supplierId))}: ${fmt(a.qty)}`).join(' + ')})</small>`
      : '';
    const offerDetail = item.allocations?.[0]
      ? `<small class="needs-offer-meta">${esc([item.allocations[0].strength, item.allocations[0].form, item.allocations[0].packSize, item.allocations[0].quantity != null ? `متاح ${fmt(item.allocations[0].quantity)}` : null, item.allocations[0].date].filter(Boolean).join(' · '))}</small>${splitDetail}`
      : '';
    const expMsg = item.expiredMessage ? `<small class="needs-offer-warn">${esc(item.expiredMessage)}</small>` : '';

    return `<tr data-key="${esc(item.key)}" class="needs-row${isNew ? ' is-new' : ''}${isHi ? ' is-hi' : ''}">`
      + `<td class="col-qty">`
      +   `<div class="needs-stepper" role="group" aria-label="الكمية المطلوبة لصنف ${esc(item.name)}">`
      +     `<button type="button" class="needs-step-btn" data-action="qty-inc" aria-label="زود الكمية لصنف ${esc(item.name)}">+</button>`
      +     `<em class="needs-step-val" data-qty-val>${fmt(item.qty)}</em>`
      +     `<button type="button" class="needs-step-btn" data-action="qty-dec" aria-label="نقص الكمية لصنف ${esc(item.name)}">−</button>`
      +   `</div>`
      + `</td>`
      + `<td class="col-name">`
      +   `<div class="needs-name-wrap"><span class="needs-name" dir="auto">${esc(item.name)}</span>${isNew ? '<span class="needs-newtag">جديد</span>' : ''}</div>`
      +   `${offerDetail}${expMsg}${formulaLine(item)}`
      + `</td>`
      + `<td class="col-stk ${stkCls}">${stk !== null ? fmt(stk) : '—'}</td>`
      + `<td class="col-rate">${esc(wWide)}</td>`
      + `<td class="col-sup"><button type="button" class="needs-sup-btn" data-action="offers" aria-label="العروض لصنف ${esc(item.name)}">${esc(sup)}</button></td>`
      + `<td class="col-price">${esc(prText)}</td>`
      + `<td class="col-del"><button type="button" class="needs-cmp" data-action="compare" aria-label="قارن عروض الموردين لصنف ${esc(item.name)}">قارن</button><button type="button" class="needs-trash" data-action="delete" aria-label="احذف الصنف" title="احذف الصنف"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg></button></td>`
      + `<td class="col-meta">${phoneMeta}</td>`
      + `</tr>`;
  }).join('') + moreRow;
}

function replacePopups() { try { placeSearchDropdown(); const p = $('needsOptsPanel'), bt = $('needsOptsBtn'); if (p && !p.hidden && bt) placePopup(p, bt.getBoundingClientRect().bottom + 6, 320); } catch { /* cosmetic */ } }
function renderKeep() {
  const wrap = $('needsTableWrap');
  const top = wrap ? wrap.scrollTop : 0;
  render();
  if (wrap) wrap.scrollTop = top;
  placeUndoToast(); replacePopups();
}

/* ---- Stock fetch & ONE PIN flow (PERF-05 preserved) ---- */
async function fetchStock(pin, useShortTimeout) {
  if (!useShortTimeout) return provider().purchasingStock(pin);
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  let timer, timedOut = false;
  const timeoutP = new Promise((_, reject) => {
    timer = setTimeout(() => {
      timedOut = true;
      if (ac) try { ac.abort(); } catch {}
      reject(new Error('pinless-timeout'));
    }, PINLESS_TIMEOUT_MS);
  });
  const req = Promise.resolve().then(() => provider().purchasingStock(pin, ac ? { signal: ac.signal } : undefined));
  req.catch(() => {});
  try { return await Promise.race([req, timeoutP]); }
  catch (e) { if (timedOut) throw new Error('pinless-timeout'); throw e; }
  finally { clearTimeout(timer); }
}

function focusUnlock() {
  const f = $('dashboard-style');
  if (f) try { f.focus({ preventScroll: true }); } catch {}
}

async function loadStock(auto = false) {
  if (busy) return;
  if (auto !== true) auto = false;
  // PHASE3: once NOVA keeps the stock (server link on and lots on this device), the list opens from NOVA's own
  // stock and sales; the old program's sheet is read only when someone asks for it.
  if (auto && novaKeepsStock()) { openLocal(false); return; }
  /* PERF-05: fail fast when no PIN is stored in this tab session and the env is not PINLESS-auto */
  if (!dashboardPin && !PINLESS) { // q17 C: no PIN -> the list opens anyway; a manual refresh shows the PIN card next to it
    wrongPin = false;
    openLocal(!auto);
    return;
  }
  mockScenario = null;
  try { prefs.days = readDays($('days') ? $('days').value : prefs.days); } catch (e) { status(e.message, true); return; }
  needPin = false;
  loadError = '';
  loadingStock = true;
  // UX2 1212: the last list saved on this device shows right away while the fresh read runs
  if (!rawItems.length) { const last = readLastStock(); if (last && last.items.length) { rawItems = last.items; const ld = new Date(last.at); lastUpdatedDate = Number.isNaN(ld.getTime()) ? null : ld; } }
  slowLoad = false; clearTimeout(slowTimer); slowTimer = setTimeout(() => { if (loadingStock) { slowLoad = true; render(); } }, 8000);
  setBusy(true);
  if (rawItems.length) rebuild(); else render();
  status(rawItems.length ? 'دي آخر قايمة محفوظة على الجهاز، وبتتحدّث دلوقتي من مخزون الصيدلية…' : 'جارٍ قراءة النواقص من STOCK LIVE…');
  let rendered = false;
  try {
    const result = await fetchStock(dashboardPin, !dashboardPin && PINLESS);
    if (!result.ok || !Array.isArray(result.items)) throw new Error(result.error || 'source-unavailable');
    // Save PIN to sessionStorage ONLY after a 200 OK stock response!
    if (dashboardPin) setSessionPin(dashboardPin);
    rawItems = result.items;
    localMode = false; pinAsk = false; unknownNeeds = false;
    const stockTs = result.sourceUpdatedAt || result.generatedAt;
    setTimeout(() => saveLastStock(rawItems, stockTs), 0);
    const d = new Date(stockTs || Date.now());
    lastUpdatedDate = Number.isNaN(d.getTime()) ? new Date() : d;
    if ($('sourceState')) $('sourceState').textContent = 'النواقص مفتوحة';
    if ($('sourceTime')) $('sourceTime').textContent = relativeTimeLabel(lastUpdatedDate);
    loadingStock = false;
    setBusy(false);
    rebuild();
    rendered = true;
    status(`تمت قراءة ${fmt(rawItems.length)} صنف؛ ${fmt(items.length)} محتاج يتطلب.`);
  } catch (e) {
    const code = e.message;
    const hadPin = !!dashboardPin;
    if (code === 'source-auth-required' || code === 'pinless-timeout') {
      dashboardPin = '';
      setSessionPin('');
      wrongPin = code === 'source-auth-required' && hadPin;
      loadingStock = false;
      openLocal(true); // q17 C: the list stays usable; the PIN card asks again for a fresh load
    } else {
      loadError = code === 'pin-required'
        ? 'اكتب رقم موردين نوفا عند طلبه للاتصال'
        : code === 'source-not-ready'
          ? 'مصدر المشتريات يحتاج تحديث السيرفر؛ لم يتم تحميل بيانات قديمة بدلًا منه'
          : 'تعذر قراءة مخزون الصيدلية: ' + (navigator.onLine === false ? 'الجهاز مش متصل بالإنترنت.' : code === 'source-unavailable' ? 'شيت المخزون مردّش على الطلب.' : /fetch|network|load failed/i.test(String(code)) ? 'مفيش اتصال بسيرفر نوفا.' : 'رد غير متوقع من السيرفر (' + String(code || 'بدون سبب').slice(0, 60) + ').');
      status(loadError, true);
      if (code !== 'pin-required' && code !== 'source-not-ready') {
        const msg = loadError;
        openLocal(false);   // Q21-2l: was an empty page with only «أعد المحاولة»
        // UX2 1212: nothing saved on the device either -> the reason and «حاول تاني» in the middle, not an empty list
        if (unknownNeeds && !rawItems.length) loadError = msg;
        else status(msg + ' — شغالين على القائمة اللي على الجهاز', true);
      }
    }
  } finally {
    loadingStock = false; slowLoad = false; clearTimeout(slowTimer);
    setBusy(false);
    if (!rendered) render();
    if (needPin) focusUnlock();
  }
}

function unlockStock() {
  const f = $('dashboard-style');
  const v = f ? f.value.trim() : '';
  if (!v) {
    wrongPin = true;
    render();
    focusUnlock();
    return;
  }
  dashboardPin = v;
  if (f) f.value = '';
  needPin = false;
  wrongPin = false;
  loadStock(true);
}

function lockNeeds() {
  dashboardPin = '';
  setSessionPin('');
  offersByItem.clear();
  mockScenario = null;
  wrongPin = false;
  closeDropdown();
  hideUndoToast();
  if ($('needsFilterDialog')?.open) $('needsFilterDialog').close();
  openLocal(false); // q17 C: locking forgets the PIN (sending asks again); the list itself stays open
}

/* ---- Local Catalog Search & Autocomplete ---- */
function normSearch(s) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x6f0))
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

function skel(s) { return String(s || '').replace(/[اويى]/g, ''); } // Arabic words only, the long vowels dropped: spelling variants meet

function parseSnapshotCatalog() {
  try {
    const raw = localStorage.getItem('nova-stock-snapshot-v1');
    if (!raw) return [];
    const j = JSON.parse(String(raw).replace(/^\uFEFF/, ''));
    const arr = Array.isArray(j) ? j : j && Array.isArray(j.items) ? j.items : [];
    return arr.map(r => {
      const code = String(r.code ?? '').replace(/[^\d]/g, '');
      const gtin = String(r.gtin ?? r.barcode ?? '').replace(/[^\d]/g, '');
      const nameAr = String(r.namear || r.name || '').trim();
      const nameEn = String(r.nameen || r.nameEn || '').trim();
      const name = nameAr || nameEn;
      if (!name) return null;
      return {
        id: String(r.id || code || gtin || name),
        code: code || gtin,
        gtin: gtin || code,
        name,
        nameEn,
        stock: numberOrNull(r.stock),
        price: numberOrNull(r.purchasePrice ?? r.cost ?? r.price),
        purchasePrice: numberOrNull(r.purchasePrice ?? r.cost ?? r.price),
        dailyRate: numberOrNull(r.dailySales ?? r.dailyRate),
        weeklySales: numberOrNull(r.weeklySales),
        cheapestSupplier: r.cheapestSupplier || r.supplierName || null
      };
    }).filter(Boolean);
  } catch { return []; }
}

function lazyLoadExternalCatalog() {
  if (catalogExtraLoaded) return;
  catalogExtraLoaded = true;
  const loopback = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if (loopback && !window.NOVA_STOCK_PROBE) return;
  fetch('/emergency/stock.json', { cache: 'no-cache' })
    .then(r => r.ok ? r.json() : null)
    .then(j => {
      const arr = Array.isArray(j) ? j : j && Array.isArray(j.items) ? j.items : [];
      if (!arr.length) return;
      catalogExtra = arr.map(r => {
        const code = String(r.code ?? '').replace(/[^\d]/g, '');
        const gtin = String(r.gtin ?? r.barcode ?? '').replace(/[^\d]/g, '');
        const name = String(r.namear || r.name || r.nameen || '').trim();
        if (!name) return null;
        return {
          id: String(r.id || code || gtin || name),
          code: code || gtin,
          gtin: gtin || code,
          name,
          nameEn: String(r.nameen || r.nameEn || '').trim(),
          stock: numberOrNull(r.stock),
          price: numberOrNull(r.purchasePrice ?? r.cost ?? r.price),
          purchasePrice: numberOrNull(r.purchasePrice ?? r.cost ?? r.price),
          dailyRate: numberOrNull(r.dailySales ?? r.dailyRate),
          weeklySales: numberOrNull(r.weeklySales),
          cheapestSupplier: r.cheapestSupplier || r.supplierName || null
        };
      }).filter(Boolean);
      const q = $('needsSearchInput')?.value.trim();
      if (q) updateSuggestions(q);
    })
    .catch(() => {});
}

function getCombinedCatalog() {
  const byId = new Map();
  const seenCode = new Set();
  const seenGtin = new Set();
  const seenName = new Set();
  const addEntry = (r) => {
    if (!r) return;
    const name = String(r.name || r.namear || r.nameEn || r.nameen || '').trim();
    if (!name) return;
    const code = String(r.code ?? '').trim();
    const gtin = String(r.gtin ?? r.barcode ?? '').trim();
    const nName = normSearch(name);
    if ((gtin && seenGtin.has(gtin)) || (code && seenCode.has(code)) || (nName && seenName.has(nName))) return;
    const id = String(r.id || code || gtin || nName).trim();
    const key = `${id}::${r.unit || 'pack'}`;
    if (byId.has(key)) return;
    if (gtin) seenGtin.add(gtin);
    if (code) seenCode.add(code);
    if (nName) seenName.add(nName);
    byId.set(key, {
      key,
      id,
      code,
      gtin,
      name,
      nameEn: String(r.nameEn || r.nameen || '').trim(),
      stock: numberOrNull(r.stock),
      dailyRate: numberOrNull(r.dailyRate ?? r.dailySales),
      weeklySales: numberOrNull(r.weeklySales),
      cheapestSupplier: r.cheapestSupplier || r.supplierName || null,
      purchasePrice: numberOrNull(r.purchasePrice ?? r.cost ?? r.price),
      price: numberOrNull(r.price ?? r.purchasePrice ?? r.cost)
    });
  };
  for (const r of rawItems) addEntry(r);
  if (Array.isArray(window.NOVA_NEEDS_CATALOG)) {
    for (const r of window.NOVA_NEEDS_CATALOG) addEntry(r);
  }
  for (const r of parseSnapshotCatalog()) addEntry(r);
  for (const r of catalogExtra) addEntry(r);
  return [...byId.values()].map(e => { const m = manualCostRec(e); if (m) { e.purchasePrice = Number(m.cost); e.price = Number(m.cost); e.costSource = 'approved'; } return e; }); /* R92: the catalog purchase price follows the approved entry */
}

function searchCatalog(query, limit = 6) {
  const q = normSearch(query);
  if (!q) return [];
  const tokens = q.split(' ').filter(Boolean);
  const qSkel = skel(q);
  const catalog = getCombinedCatalog();
  const inListKeys = new Set(items.map(i => i.key));
  const inListNames = new Set(items.map(i => normSearch(i.name)));
  const scored = [];
  for (const item of catalog) {
    const codeN = normSearch(item.code);
    const gtinN = normSearch(item.gtin);
    const nameN = normSearch(item.name);
    const enN = normSearch(item.nameEn);
    const hay = `${nameN} ${enN} ${codeN} ${gtinN}`;
    const nameSkel = skel(nameN), enSkel = skel(enN);

    let score = 0;
    if ((gtinN && gtinN === q) || (codeN && codeN === q)) score = 100;
    else if (nameN.startsWith(q) || enN.startsWith(q)) score = 80;
    else if (nameN.includes(q) || enN.includes(q)) score = 65;
    else if (qSkel.length >= 3 && (nameSkel.split(' ')[0] === qSkel || enSkel.split(' ')[0] === qSkel)) score = 70; // red-team R9: بنادول = بانادول (long vowels left out)
    else if (qSkel.length >= 3 && (nameSkel.includes(qSkel) || enSkel.includes(qSkel))) score = 55;
    else if (tokens.length > 1 && tokens.every(t => hay.includes(t))) score = 50;
    else if ((codeN && codeN.includes(q)) || (gtinN && gtinN.includes(q))) score = 45;

    if (score > 0) {
      const alreadyInList = inListKeys.has(item.key) || inListNames.has(nameN);
      if (score < 100 && !alreadyInList) score += 2;
      scored.push({ item, score });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(s => s.item);
}

function closeDropdown() {
  const dd = $('needsSearchDropdown');
  const inp = $('needsSearchInput');
  if (dd) dd.hidden = true;
  if (inp) inp.setAttribute('aria-expanded', 'false');
  currentSuggestions = [];
  activeSuggIdx = 0;
  cancelWarn();
}

let warnKey = null; /* R86: the key of the item whose Enter-warning is showing */
function riskyReason(c) {
  const stk = numberOrNull(c && c.stock), pr = numberOrNull(c && (c.price ?? c.purchasePrice));
  const a = stk !== null && stk <= 0, b = pr === null || pr <= 0;
  return a && b ? 'رصيده صفر ومالوش سعر' : a ? 'رصيده صفر' : b ? 'مالوش سعر' : '';
}
function cancelWarn() { if (warnKey === null) return; warnKey = null; const w = $('needsSearchWarn'); if (w) w.hidden = true; }
let pressInRows = false; /* R84: the press began on a row button (the row re-renders on click, so the target is gone when the click bubbles) */
/* R84 (Nova #1): a popup never sits on the row buttons. The first row tells where its buttons are (the +/− on one side, «قارن»/حذف on the other); a popup opens in the band between them */
function rowSafeBand() {
  const row = document.querySelector('#rows tr[data-key]'); if (!row) return null;
  const rr = row.getBoundingClientRect(); if (!rr.width) return null;
  const mid = rr.left + rr.width / 2; let l = rr.left, r = rr.right;
  row.querySelectorAll('button, input').forEach(b => { const q = b.getBoundingClientRect(); if (!q.width) return; if (q.left + q.width / 2 < mid) l = Math.max(l, q.right); else r = Math.min(r, q.left); });
  return { l, r };
}
/* R88 (Nova #6): the order summary (end line + the three tiles) stays readable while a list or the undo toast is open — they open UNDER it */
function summaryBottom() {
  const rc = $('needsRecap'); if (!rc || rc.hidden) return 0;
  const t = rc.querySelector('.nr-tiles'); if (!t || !t.getClientRects().length) return 0;
  return 0; /* R89: the summary strip sits ABOVE the table now, so no popup ever reaches it */
}
function placePopup(el, top, want) {
  if (!el) return;
  const b = rowSafeBand();
  /* R85 (Nova #4): the list starts UNDER the first row, so the line being corrected (name · balance · sells · price · quantity) stays in view */
  /* R86 (Nova #1): …and under the LAST visible row and the end-of-list line, so no cell of any row is covered (at least ~220 px of list stay on screen; a draft deeper than that scrolls) */
  const rws = document.querySelectorAll('#rows tr[data-key]'); if (rws.length) top = Math.max(top, rws[rws.length - 1].getBoundingClientRect().bottom + 4);
  const en = $('needsEnd'); if (en && !en.hidden) top = Math.max(top, en.getBoundingClientRect().bottom + 4);
  let floor = summaryBottom(); /* R88: the floor — under the rows, the end line, the summary tiles and a live toast; the viewport clamp below never goes above it */
  if (rws.length) floor = Math.max(floor, rws[rws.length - 1].getBoundingClientRect().bottom + 4);
  if (en && !en.hidden) floor = Math.max(floor, en.getBoundingClientRect().bottom + 4);
  floor = Math.min(floor, Math.max(60, innerHeight - 150)); /* R89: a draft deeper than the screen never pushes the list off it */
  { const ut = $('needsUndoToast'); if (ut && !ut.hidden && ut.style.position === 'fixed' && el !== ut) floor = Math.max(floor, Math.min(ut.getBoundingClientRect().bottom + 6, innerHeight - 104)); } /* R87: a list opens UNDER the live undo toast, never on it (R89: after the viewport clamp, so the toast always wins) */
  top = Math.max(floor, Math.min(top, Math.max(60, innerHeight - 190)));
  if (!b || b.r - b.l < 320) { ['position', 'top', 'left', 'width', 'maxHeight', 'overflowY'].forEach(k => { el.style[k] = ''; }); el.style.insetInline = ''; return; }
  const w = Math.min(want, b.r - b.l - 16);
  el.style.position = 'fixed'; el.style.top = Math.round(top) + 'px'; el.style.insetInline = 'auto'; el.style.left = Math.round(b.l + 8) + 'px'; el.style.width = Math.round(w) + 'px';
  el.style.maxHeight = Math.max(96, innerHeight - top - 8) + 'px'; el.style.overflowY = 'auto';
}
function placeSearchDropdown() { const sb = $('needsSearchBox'), dd = $('needsSearchDropdown'); if (sb && dd && !dd.hidden) placePopup(dd, sb.getBoundingClientRect().bottom + 4, 900); }

function renderDropdown() {
  const dd = $('needsSearchDropdown');
  const inp = $('needsSearchInput');
  if (!dd || !inp) return;
  if (!currentSuggestions.length) {
    const q0 = inp.value.trim();
    if (q0) { /* R82 (Nova #4): an unknown search (a phone number, a typo) answers — message + a clear action, never silence */
      dd.innerHTML = `<div class="needs-dd-empty" role="status"><b dir="auto">مفيش نتائج لـ «${esc(q0)}»</b><small>جرّب اسم الصنف أو الباركود، أو امسح البحث وابدأ من جديد.</small><button type="button" class="needs-dd-clear" data-sugg-clear>مسح البحث</button></div>`;
      dd.hidden = false; inp.setAttribute('aria-expanded', 'true'); placeSearchDropdown();
      return;
    }
    dd.hidden = true;
    inp.setAttribute('aria-expanded', 'false');
    return;
  }
  if (activeSuggIdx < 0 || activeSuggIdx >= currentSuggestions.length) activeSuggIdx = 0;
  const wc = warnKey !== null ? currentSuggestions.find(c => c.key === warnKey) : null;
  if (warnKey !== null && !wc) warnKey = null;
  const wtxt = wc ? riskyReason(wc) : '';
  const sw = $('needsSearchWarn');
  if (sw) { sw.hidden = !wc; sw.textContent = wc ? '⚠ ' + wtxt + ' — Enter تاني يضيفه · Esc يلغي' : ''; }
  dd.innerHTML = (wc ? `<div class="needs-dd-warn" role="alertdialog" aria-label="تأكيد الإضافة"><b dir="auto">⚠ «${esc(wc.name)}» ${esc(wtxt)}</b><span>تضيفه للطلب برضه؟</span><button type="button" class="needs-dd-wadd" data-warn-add>أضفه برضه · Enter</button><button type="button" class="needs-dd-wno" data-warn-no>إلغاء · Esc</button></div>` : '') + currentSuggestions.map((c, idx) => {
    const on = idx === activeSuggIdx;
    const stk = numberOrNull(c.stock);
    const stkCls = stk !== null && stk <= 0 ? 'red' : stk !== null && stk <= 3 ? 'amber' : '';
    const pr = numberOrNull(c.price ?? c.purchasePrice);
    return `<div class="needs-dd-o${on ? ' on' : ''}" role="option" aria-selected="${on ? 'true' : 'false'}" data-sugg-idx="${idx}">`
      + `<b dir="auto">${esc(c.name)}</b>`
      + `<small class="needs-dd-stk">الرصيد <span class="${stkCls}">${stk !== null ? fmt(stk) : '—'}</span></small>`
      + `<span class="needs-dd-pr">${pr !== null ? fmtMoney(pr) + ' ج.م' : '—'}</span>`
      + `${on ? `<small class="needs-dd-enter" aria-hidden="true">${riskyReason(c) ? (warnKey === c.key ? '↵ Enter يضيفه' : '↵ Enter ينبّه') : '↵ Enter يضيفه'}</small>` : ''}`
      + `<button type="button" class="needs-dd-add" data-sugg-add="${idx}" tabindex="-1">+ ضيف</button>`
      + `</div>`;
  }).join('')
    + `<div class="needs-dd-hint">${(() => { const ac = currentSuggestions[activeSuggIdx]; const why = ac ? riskyReason(ac) : ''; return !why ? '↑ ↓ للاختيار · Enter يضيفه بكمية 1 · Esc يقفل' : warnKey === ac.key ? 'Enter تاني يضيفه · Esc يلغي' : '↑ ↓ للاختيار · الصنف ده ' + why + ': Enter ينبّه الأول، وEnter التاني يضيفه · Esc يقفل'; })()}</div>`;
  dd.hidden = false;
  inp.setAttribute('aria-expanded', 'true');
  placeSearchDropdown();
}

function updateSuggestions(query) {
  const q = String(query || '').trim();
  if ($('needsSearchClear')) $('needsSearchClear').hidden = !q;
  if (!q) { closeDropdown(); return; }
  lazyLoadExternalCatalog();
  currentSuggestions = searchCatalog(q, 6);
  activeSuggIdx = 0; cancelWarn();
  renderDropdown();
}

function addOrIncrementItem(candidate) {
  if (!candidate) return;
  const normName = normSearch(candidate.name);
  const existing = items.find(i =>
    i.key === candidate.key ||
    (candidate.gtin && i.gtin && String(i.gtin) === String(candidate.gtin)) ||
    (candidate.code && i.code && String(i.code) === String(candidate.code)) ||
    normSearch(i.name) === normName
  );

  if (existing) {
    existing.qty = (Number(existing.qty) || 0) + 1;
    existing.unallocated = existing.qty;
    working.qtyOverrides[existing.key] = existing.qty;
    const addRef = working.addedItems.find(a => a.key === existing.key);
    if (addRef) addRef.qty = existing.qty;
    saveWorking();

    highlightKey = existing.key;
    clearTimeout(highlightTimer);
    highlightTimer = setTimeout(() => { highlightKey = ''; renderKeep(); }, 3500);
    if (stockChipFilter !== 'all') stockChipFilter = 'all';
    render();
    const row = $('rows')?.querySelector(`tr[data-key="${CSS.escape(existing.key)}"]`);
    if (row && row.scrollIntoView) row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  } else {
    const memoRaw = Number(removedQtyMemo.get(candidate.key) ?? removedQtyMemo.get('n:' + normName)) || 0, memoQty = memoRaw > 1 ? memoRaw : 0; /* R83: a line the cashier deleted comes back with the quantity it had */
    const newItem = {
      key: candidate.key || `${candidate.id || Date.now()}::pack`,
      id: candidate.id || candidate.code || String(Date.now()),
      code: candidate.code || '',
      gtin: candidate.gtin || '',
      name: candidate.name,
      nameEn: candidate.nameEn || '',
      stock: numberOrNull(candidate.stock),
      dailyRate: numberOrNull(candidate.dailyRate),
      weeklySales: numberOrNull(candidate.weeklySales),
      cheapestSupplier: candidate.cheapestSupplier || null,
      purchasePrice: numberOrNull(candidate.purchasePrice ?? candidate.price),
      price: numberOrNull(candidate.price ?? candidate.purchasePrice),
      qty: memoQty || 1,
      selected: true,
      manuallyAdded: true,
      allocations: [],
      unallocated: memoQty || 1
    };
    items.push(newItem); /* R88 (Nova #5): a new line goes UNDER the existing ones, so no existing row moves */
    working.removedKeys = working.removedKeys.filter(k => k !== newItem.key);
    working.addedItems = [...working.addedItems.filter(a => a.key !== newItem.key), newItem];
    working.qtyOverrides[newItem.key] = newItem.qty;
    if (memoQty) { removedQtyMemo.delete(newItem.key); removedQtyMemo.delete('n:' + normName); }
    saveWorking();

    newlyAddedKey = newItem.key;
    clearTimeout(newlyAddedTimer);
    newlyAddedTimer = setTimeout(() => { newlyAddedKey = ''; renderKeep(); }, 4500);
    if (stockChipFilter !== 'all') stockChipFilter = 'all';
    render();
    { const nr = $('rows')?.querySelector(`tr[data-key="${CSS.escape(newItem.key)}"]`); if (nr && nr.scrollIntoView) nr.scrollIntoView({ block: 'nearest' }); } /* R88: only when it is out of view; nothing moves otherwise */
    if (memoQty) showNoteToast(`اتضاف ${newItem.name} ×${fmt(memoQty)} — نفس كميته قبل ما اتشال`);
  }

  const inp = $('needsSearchInput');
  if (inp) {
    inp.value = '';
    if ($('needsSearchClear')) $('needsSearchClear').hidden = true;
    closeDropdown();
    inp.focus();
  }
}

/* ---- Delete & 5s Undo Toast ---- */
const UNDO_MS = 20000; /* R83: Ctrl+Z and «تراجع» live this long (≥ 10 s) and the toast shows the time left */
let undoDeadline = 0, undoTick = null;
const removedQtyMemo = new Map(); /* R83: the quantity a deleted line had, so adding the same item again by search brings it back with that quantity */
function undoUi() {
  const toast = $('needsUndoToast'); if (!toast) return null;
  let left = $('needsUndoLeft');
  if (!left) {
    left = document.createElement('span'); left.id = 'needsUndoLeft'; left.className = 'needs-toast-left'; left.setAttribute('aria-hidden', 'true');
    const bar = document.createElement('i'); bar.id = 'needsUndoBar'; bar.className = 'needs-toast-bar'; bar.setAttribute('aria-hidden', 'true');
    toast.appendChild(left); toast.appendChild(bar);
  }
  return { toast, left, bar: $('needsUndoBar') };
}
function hideUndoToast() {
  clearTimeout(undoTimer);
  clearInterval(undoTick);
  undoTimer = null; undoTick = null;
  lastUndo = null;
  const toast = $('needsUndoToast');
  if (toast) { toast.hidden = true; toast.classList.remove('is-note'); }
}
/* R85 (Nova #3): the undo toast sits at the work area — in the empty left part of the table header, right above the first rows (≤ ~300 px from the deleted line's «حذف») — not at the bottom of the screen */
function placeUndoToast() {
  const t = $('needsUndoToast'); if (!t || t.hidden) return;
  const wrap = $('needsTableWrap'); const hd = wrap && wrap.querySelector('thead');
  const clear = () => ['position', 'top', 'left', 'right', 'bottom', 'transform', 'maxWidth', 'width', 'margin'].forEach(k => { t.style[k] = ''; });
  if (!wrap || !hd || innerWidth < 1200) { clear(); return; }
  const w = wrap.getBoundingClientRect();
  /* R87 (Nova #1/#5): the toast covers NO cell and NOT the header row: it sits right UNDER the last row (and the end-of-list line), one fixed size (460 × 76), «تراجع» at its left end under the «حذف» that was pressed */
  t.style.position = 'fixed'; t.style.right = 'auto'; t.style.bottom = 'auto'; t.style.transform = 'none'; t.style.margin = '0'; t.style.maxWidth = 'none'; t.style.width = '460px';
  fitToastText();
  const tx = lastUndo && lastUndo.x != null ? lastUndo.x - 40 : w.left + 8;
  t.style.left = Math.round(Math.max(w.left + 8, Math.min(tx, w.right - 468))) + 'px';
  t.style.top = Math.round(toastTop()) + 'px';
}
/* where the toast sits: under the last row and the end line, never lower than the screen allows */
function toastTop() {
  let top = 0;
  const rws = document.querySelectorAll('#rows tr[data-key]'); if (rws.length) top = rws[rws.length - 1].getBoundingClientRect().bottom + 4;
  else { const hd = document.querySelector('#needsTableWrap thead'); top = hd ? hd.getBoundingClientRect().bottom + 4 : 120; }
  const en = $('needsEnd'); if (en && !en.hidden) top = Math.max(top, en.getBoundingClientRect().bottom + 4);
  top = Math.max(top, summaryBottom());
  return Math.min(top, Math.max(60, innerHeight - 88));
}
/* the full name stays: 14 px on two lines, or 12.5 px on three when it is long — never an ellipsis */
function fitToastText() {
  const x = $('needsUndoText'); if (!x) return;
  const nat = () => { x.style.maxHeight = 'none'; const h = x.offsetHeight; x.style.maxHeight = ''; return h; };
  x.style.fontSize = ''; x.style.lineHeight = '';
  for (const [fs, lh, max] of [[14, 20, 64], [12.5, 17, 64], [11.5, 15, 64], [10.5, 13, 99]]) { x.style.fontSize = fs + 'px'; x.style.lineHeight = lh + 'px'; if (nat() <= max) break; }
}
function showUndoToast(text) {
  const u = undoUi(); if (!u) return;
  clearInterval(undoTick); clearTimeout(undoTimer);
  u.toast.classList.remove('is-note');
  if ($('needsUndoText')) $('needsUndoText').textContent = text;
  u.toast.hidden = false;
  undoDeadline = Date.now() + UNDO_MS;
  const paint = () => { const n = Math.max(0, Math.ceil((undoDeadline - Date.now()) / 1000)); u.left.textContent = 'Ctrl+Z · باقي ' + fmt(n) + ' ث'; };
  paint(); undoTick = setInterval(paint, 250); placeUndoToast();
  if (u.bar) { u.bar.style.transition = 'none'; u.bar.style.width = '100%'; void u.bar.offsetWidth; u.bar.style.transition = 'width ' + (UNDO_MS / 1000) + 's linear'; u.bar.style.width = '0%'; }
  undoTimer = setTimeout(() => hideUndoToast(), UNDO_MS);
}
/* a plain note (no undo behind it); it never replaces a live undo */
function showNoteToast(text) {
  if (lastUndo) return;
  const u = undoUi(); if (!u) return;
  clearInterval(undoTick); clearTimeout(undoTimer);
  u.toast.classList.add('is-note');
  if ($('needsUndoText')) $('needsUndoText').textContent = text;
  u.toast.hidden = false;
  undoTimer = setTimeout(() => hideUndoToast(), 6000); placeUndoToast();
}

function removeItemWithUndo(key) {
  const index = items.findIndex(i => i.key === key);
  if (index < 0) return;
  const target = items[index];
  const wasAdded = working.addedItems.some(a => a.key === key);
  const oldQty = Number(target.qty) || 1;
  let rowY = null, rowX = null; try { const rr = document.querySelector('#rows tr[data-key="' + String(key).replace(/"/g, '\\"') + '"]'); if (rr) { rowY = rr.getBoundingClientRect().top + rr.getBoundingClientRect().height / 2; const tb = rr.querySelector('.needs-trash'); if (tb) { const q = tb.getBoundingClientRect(); rowX = q.left + q.width / 2; } } } catch { /* position only */ }
  lastUndo = { item: { ...target, qty: oldQty }, index, oldQty, wasAdded, y: rowY, x: rowX };

  items.splice(index, 1);
  if (!working.removedKeys.includes(key)) working.removedKeys.push(key);
  working.addedItems = working.addedItems.filter(a => a.key !== key);
  delete working.qtyOverrides[key];
  saveWorking();

  removedQtyMemo.set(key, oldQty); removedQtyMemo.set('n:' + normSearch(target.name), oldQty);
  showUndoToast(`اتشال ${target.name} ×${fmt(oldQty)}`);

  renderKeep();
}

/* R82/R83 (Nova #1): Ctrl+Z is the same undo as the toast button, for as long as the toast lives (20 s). It is heard on the page in the capture phase and on the app page around the frame, so the focus can sit anywhere on the orders screen; inside a field that holds text the browser's own undo keeps working */
function undoKey(e) {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || !(e.code === 'KeyZ' || String(e.key).toLowerCase() === 'z')) return;
  if (!lastUndo) return;
  try { if (window.frameElement && !window.frameElement.getClientRects().length) return; } catch { /* same-origin only */ }
  const t = e.target;
  if (t && /^(INPUT|TEXTAREA)$/.test(t.tagName) && String(t.value || '').trim() && t.id !== 'needsSearchInput') return;
  e.preventDefault(); e.stopPropagation(); undoLastRemoval();
}
document.addEventListener('keydown', undoKey, true);
window.addEventListener('keydown', undoKey, true);
/* R85 (Nova #1): the browser's own «undo» inside a text box (what a real Ctrl+Z becomes when the key event is not seen) must not eat a letter while a deletion can still be undone — it restores the row instead */
function undoBeforeInput(e) {
  if (e.inputType !== 'historyUndo' || !lastUndo) return;
  e.preventDefault(); e.stopPropagation(); undoLastRemoval();
}
document.addEventListener('beforeinput', undoBeforeInput, true);
try { if (window.parent && window.parent !== window) window.parent.document.addEventListener('beforeinput', undoBeforeInput, true); } catch { /* cross-origin */ }
try { if (window.parent && window.parent !== window) window.parent.document.addEventListener('keydown', undoKey, true); } catch { /* embedded cross-origin: only the page's own focus */ }
function undoLastRemoval() {
  if (!lastUndo) return;
  const { item, index, oldQty, wasAdded } = lastUndo;
  hideUndoToast();
  removedQtyMemo.delete(item.key); removedQtyMemo.delete('n:' + normSearch(item.name));

  const restored = { ...item, qty: oldQty, unallocated: oldQty };
  const pos = Math.max(0, Math.min(index, items.length));
  items.splice(pos, 0, restored);

  working.removedKeys = working.removedKeys.filter(k => k !== restored.key);
  working.qtyOverrides[restored.key] = oldQty;
  if (wasAdded) working.addedItems = [...working.addedItems.filter(a => a.key !== restored.key), restored];
  saveWorking();

  renderKeep();
}

/* ---- Primary Action: جهّز طلبية N صنف (LOCAL DRAFT ONLY — NEVER calls supplier write APIs) ---- */
/* the draft also lives in «أوامر الشراء» as a pending order (state «مسودة») per supplier; the same draft keeps the same order numbers */
function syncLocalPurchaseOrders(draft) {
  try {
    const st = window.novaPurchaseOrders && window.novaPurchaseOrders.store; if (!st) return draft.poIds || [];
    const bySup = {};
    draft.items.forEach(l => {
      const sup = l.supplier && l.supplier !== '—' ? l.supplier : 'بدون مورد محدد';
      const code = String(l.code || l.key || l.name); const g = bySup[sup] || (bySup[sup] = {});
      if (g[code]) g[code].qty += Math.max(1, Math.floor(Number(l.qty) || 1)); else g[code] = { code, name: l.name, qty: Math.max(1, Math.floor(Number(l.qty) || 1)), cost: Number(l.price) > 0 ? Number(l.price) : 0 };
    });
    const mine = st.list().filter(po => (draft.poIds || []).indexOf(po.id) >= 0);
    const ids = [], used = {};
    Object.keys(bySup).forEach(sup => {
      const lines = Object.keys(bySup[sup]).map(k => bySup[sup][k]);
      const old = mine.filter(po => po.supplier === sup && po.state === 'draft')[0];
      if (old) { used[old.id] = 1; ids.push(old.id); const same = JSON.stringify(old.lines.map(x => [x.code, x.qty])) === JSON.stringify(lines.map(x => [x.code, x.qty])); if (!same) st.replaceLines(old.id, lines); }
      else ids.push(st.create({ supplier: sup, lines }).id);
    });
    mine.forEach(po => { if (!used[po.id] && po.state === 'draft') { try { st.cancel(po.id, { confirmed: true, by: 'prepare' }); } catch (e) { ids.push(po.id); } } });
    return ids;
  } catch (e) { return draft.poIds || []; }
}
/* R90 (owner member): who prepared the draft and who approved the page, a stop for no open shift, and a stop/warn dialog before an order is prepared */
function parentWin() { try { return window.parent && window.parent !== window ? window.parent : window; } catch { return window; } }
function whoNow() { try { const p = parentWin(); return String(p.novaWho ? p.novaWho() : ''); } catch { return ''; } }
function approverNow() { try { const K = parentWin().__nxK; const a = K && K.apOf ? K.apOf('purch') : null; return a && a.n ? String(a.n) : ''; } catch { return ''; } }
function shiftStop() { try { const p = parentWin(), r = p.novaShiftReady ? p.novaShiftReady() : null; return r && !r.ok ? 'مفيش وردية مفتوحة باسم الكاشير: افتح الوردية الأول وبعدين نفّذ الحركة (طلب أو استلام أو تعديل مخزون).' : ''; } catch { return ''; } }
function gateDialog(title, lines, okLabel) { /* okLabel null = a stop (one «تمام» button); otherwise «ارجع» + okLabel → Promise<boolean> */
  return new Promise(res => {
    const dlg = document.createElement('dialog'); dlg.id = 'nxOrdGate'; dlg.className = 'needs-ord-gate'; dlg.setAttribute('role', 'alertdialog');
    dlg.innerHTML = `<h3>${esc(title)}</h3><ul>${lines.map(l => `<li dir="auto">${esc(l)}</li>`).join('')}</ul><div class="needs-ord-acts">${okLabel ? `<button type="button" class="secondary" data-g="no">ارجع وعدّل</button><button type="button" data-g="ok">${esc(okLabel)}</button>` : '<button type="button" data-g="no">تمام، فهمت</button>'}</div>`;
    document.body.appendChild(dlg);
    const done = v => { try { dlg.close(); } catch { /* closed */ } dlg.remove(); res(v); };
    dlg.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) done(b.dataset.g === 'ok'); });
    dlg.addEventListener('cancel', e => { e.preventDefault(); done(false); });
    dlg.showModal(); const f = dlg.querySelector('[data-g="no"]'); if (f) f.focus();
  });
}
function costDialog(nop) { /* R91: the stop stays — and the way out is typing the purchase price on the spot, each one with its OWN fresh approval from someone other than the cashier (logged). → Promise<boolean> true = every price is in and the order goes on */
  return new Promise(res => {
    const dlg = document.createElement('dialog'); dlg.id = 'nxOrdGate'; dlg.className = 'needs-ord-gate needs-ord-cost'; dlg.setAttribute('role', 'alertdialog');
    dlg.innerHTML = `<h3>في أصناف من غير سعر شراء — الطلب موقوف</h3><p class="needs-cost-hint">اكتب سعر الشراء لكل صنف. كل سعر بيطلب اعتماد طازج من شخص غير الكاشير وبيتسجل مين كتبه ومين اعتمده وإمتى.</p><ul class="needs-cost-list">${nop.map((i, n) => `<li data-ci="${n}"><span class="needs-cost-nm" dir="auto">«${esc(i.name)}» × ${fmt(i.qty)}</span><input type="text" inputmode="decimal" dir="ltr" data-cost="${n}" aria-label="سعر الشراء لـ ${esc(i.name)}" placeholder="سعر الشراء ج.م"><button type="button" data-save="${n}">سجّل السعر</button><span class="needs-cost-msg" data-msg="${n}" role="status"></span></li>`).join('')}</ul><div class="needs-ord-acts"><button type="button" class="secondary" data-g="no">ارجع وعدّل</button><button type="button" data-g="ok" disabled aria-disabled="true">كمّل تجهيز الطلبية</button></div>`;
    document.body.appendChild(dlg);
    const done = v => { try { dlg.close(); } catch { /* closed */ } dlg.remove(); res(v); };
    const okBtn = dlg.querySelector('[data-g="ok"]');
    const left = () => nop.filter(i => itemPriceNumber(i) === null).length;
    dlg.addEventListener('click', async e => {
      const g = e.target.closest('[data-g]'); if (g) { if (g.dataset.g === 'ok' && g.disabled) return; done(g.dataset.g === 'ok'); return; }
      const b = e.target.closest('[data-save]'); if (!b) return;
      const n = Number(b.dataset.save), it = nop[n], inp = dlg.querySelector(`[data-cost="${n}"]`), msg = dlg.querySelector(`[data-msg="${n}"]`);
      const v = Number(String(inp.value || '').replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632)).replace(',', '.'));
      if (!(v > 0)) { msg.textContent = 'اكتب سعر شراء أكبر من صفر.'; msg.className = 'needs-cost-msg err'; inp.focus(); return; }
      const P = parentWin(); if (!P.novaR90 || !P.novaR90.costEntry) { msg.textContent = 'تسجيل السعر مش متاح دلوقتي.'; msg.className = 'needs-cost-msg err'; return; }
      b.disabled = true; msg.textContent = 'مستني الاعتماد…'; msg.className = 'needs-cost-msg';
      let r = null; try { r = await P.novaR90.costEntry({ key: it.key || it.code, name: it.name, cost: v, from: numberOrNull(it.purchasePrice ?? it.cost) }); } catch { r = null; }
      b.disabled = false;
      if (r && r.ok) { items.forEach(x => { if ((x.key || x.code) === (it.key || it.code)) x.purchasePrice = v; }); it.purchasePrice = v; try { render(); } catch { /* the row shows the new price at once */ } msg.textContent = `اتسجّل ${fmtMoney(v)} ج.م (كان: ${r.rec.prev != null ? fmtMoney(r.rec.prev) + ' ج.م' : 'من غير سعر'}) — كتبه ${r.rec.by || '—'} · اعتمده ${r.rec.ap || '—'} · اتحدّث سعر شراء الصنف في الكتالوج`; msg.className = 'needs-cost-msg ok'; inp.disabled = true; b.hidden = true; okBtn.disabled = left() > 0; okBtn.setAttribute('aria-disabled', okBtn.disabled ? 'true' : 'false'); if (!left()) { okBtn.focus(); const h = dlg.querySelector('.needs-cost-hint'); if (h) h.textContent = 'كل الأسعار اتسجلت — اضغط «كمّل تجهيز الطلبية».'; } }
      else { msg.textContent = (r && r.msg) || 'السعر ما اتسجّلش.'; msg.className = 'needs-cost-msg err'; }
    });
    dlg.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-cost]')) { e.preventDefault(); dlg.querySelector(`[data-save="${e.target.dataset.cost}"]`).click(); } });
    dlg.addEventListener('cancel', e => { e.preventDefault(); done(false); });
    dlg.showModal(); const f = dlg.querySelector('[data-cost]'); if (f) f.focus();
  });
}
async function orderChecks(active) { /* → true = go on. A stop (no shift / an item with no price) or a warning (huge quantity / huge total) that the cashier has to answer */
  const sh = shiftStop(); if (sh) { await gateDialog('مش هينفع تجهّز الطلب دلوقتي', [sh], null); return false; }
  const nop = active.filter(i => itemPriceNumber(i) === null);
  if (nop.length) { if (!(await costDialog(nop))) return false; if (active.some(i => itemPriceNumber(i) === null)) return false; }
  const BIG_Q = 100, BIG_T = 10000, warn = [];
  active.forEach(i => { const q = Number(i.qty) || 0, p = itemPriceNumber(i) || 0; if (q > BIG_Q) warn.push(`«${i.name}»: كمية ${fmt(q)} علبة (أكتر من ${fmt(BIG_Q)}) — إجماليها ${fmtMoney(q * p)} ج.م`); });
  const tot = active.reduce((a, i) => a + (itemPriceNumber(i) || 0) * (Number(i.qty) || 0), 0);
  if (tot > BIG_T) warn.push(`إجمالي الطلب ${fmtMoney(tot)} ج.م (أكتر من ${fmt(BIG_T)} ج.م)`);
  if (warn.length) return gateDialog('الطلب كبير على غير العادة — اتأكد قبل ما تجهّزه', warn, 'أيوه، جهّز الطلب');
  return true;
}
async function prepareLocalOrder() {
  const active = items.filter(i => !i.issue && Number(i.qty) > 0);
  if (!active.length) return;
  if (!(await orderChecks(active))) return;
  const groups = groupCart(active);
  const totalQty = active.reduce((s, i) => s + (Number(i.qty) || 0), 0);
  const unknownCost = active.filter(i => itemPriceNumber(i) === null).length;
  const estimatedTotal = Math.round(active.reduce((s, i) => {
    const p = itemPriceNumber(i);
    return s + (p !== null ? p * (Number(i.qty) || 0) : 0);
  }, 0) * 100) / 100;

  const draft = {
    version: 2,
    id: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : 'draft-' + Date.now(),
    savedAt: new Date().toISOString(),
    by: whoNow(), ap: approverNow(), /* R90: who prepared it, who approved the page, and when (savedAt) */
    state: 'local-draft',
    days: prefs.days,
    level: prefs.level,
    suppliers: [...prefs.suppliers],
    itemCount: active.length,
    totalQty,
    estimatedTotal,
    unknownCost,
    items: active.map(i => ({
      key: i.key,
      code: i.code || '',
      name: i.name,
      qty: Number(i.qty) || 1,
      stock: numberOrNull(i.stock),
      supplier: itemSupplierLabel(i),
      price: itemPriceNumber(i)
    })),
    groups
  };

  /* one prepare = one draft: the same list pressed again changes nothing, a changed list edits the same draft in place */
  const sig = draft.items.map(l => (l.key || l.code || l.name) + ':' + l.qty + ':' + (l.price ?? '')).sort().join('|');
  let changeText = '';
  let sameDraft = false, editedDraft = false;
  try {
    const list = loadDraftsList();
    const cur = list[0];
    if (cur && cur.state === 'local-draft') {
      const curSig = (cur.items || []).map(l => (l.key || l.code || l.name) + ':' + l.qty + ':' + (l.price ?? '')).sort().join('|');
      if (curSig === sig) { sameDraft = true; draft.id = cur.id; draft.savedAt = cur.savedAt; draft.by = cur.by || draft.by; draft.ap = cur.ap || draft.ap; draft.poIds = cur.poIds || []; }
      else {
        editedDraft = true; draft.id = cur.id; draft.poIds = cur.poIds || [];
        const ck = l => l.key || l.code || l.name, was = new Map((cur.items || []).map(l => [ck(l), l])), now = new Set(draft.items.map(ck)), ch = [];
        draft.items.forEach(l => { const o = was.get(ck(l)); if (!o) ch.push(`«${l.name}» اتضاف`); else { if ((o.price ?? null) !== (l.price ?? null)) ch.push(`سعر «${l.name}» ${o.price != null ? fmtMoney(o.price) : 'غير معروف'} ← ${l.price != null ? fmtMoney(l.price) : 'غير معروف'} ج.م`); if (Number(o.qty) !== Number(l.qty)) ch.push(`كمية «${l.name}» ${fmt(o.qty)} ← ${fmt(l.qty)}`); } });
        (cur.items || []).forEach(l => { if (!now.has(ck(l))) ch.push(`«${l.name}» اتشال`); });
        changeText = ch.slice(0, 6).join(' · ');
      }
    }
    draft.poIds = syncLocalPurchaseOrders(draft);
    if (cur && cur.state === 'local-draft') list[0] = draft; else list.unshift(draft);
    localStorage.setItem(DRAFT, JSON.stringify(draft));
    saveDraftsList(list);
  } catch {}

  lastDraftText = `مسودة طلبية NOVA Rx (${fmt(active.length)} صنف · ${fmt(totalQty)} علبة)\n`
    + draft.items.map((l, idx) => `${idx + 1}. ${l.name} × ${l.qty}${l.supplier !== '—' ? ' — ' + l.supplier : ''}${l.price !== null ? ' (' + fmtMoney(l.price) + ' ج.م)' : ''}`).join('\n')
    + (estimatedTotal > 0 ? `\nالإجمالي التقديري: ${fmtMoney(estimatedTotal)} ج.م${unknownCost ? ` (${fmt(unknownCost)} صنف تكلفته غير معروفة)` : ''}` : '\nالتكلفة التقديرية: تكلفة غير معروفة');

  updateDraftsCountUI();
  if ($('localDraftTitle')) $('localDraftTitle').textContent = sameDraft ? `المسودة #${fmt(loadDraftsList().length)} متجهّزة بالفعل (${fmt(active.length)} صنف) — ما اتكررتش` : editedDraft ? `اتحدّثت نفس المسودة #${fmt(loadDraftsList().length)} (${fmt(active.length)} صنف) — ما اتعملتش مسودة جديدة` : `اتجهّزت الطلبية — مسودة #${fmt(loadDraftsList().length)} (${fmt(active.length)} صنف)`;
  if ($('localDraftBody')) {
    $('localDraftBody').innerHTML = `<div class="needs-draft-kpis">`
      + `<div><span>الأصناف</span><b>${fmt(active.length)}</b></div>`
      + `<div><span>إجمالي العلب</span><b>${fmt(totalQty)}</b></div>`
      + `<div><span>التكلفة التقديرية</span><b>${estimatedTotal > 0 ? fmtMoney(estimatedTotal) + ' ج.م' : 'تكلفة غير معروفة'}</b>${estimatedTotal > 0 && unknownCost ? `<small>${fmt(unknownCost)} صنف تكلفته غير معروفة (خارج الإجمالي)</small>` : ''}</div>`
      + `</div>`
      + `<ul class="needs-draft-lines">${draft.items.map(l => `<li><span dir="auto">${esc(l.name)}</span><b>× ${fmt(l.qty)}</b><small>${esc(l.supplier !== '—' ? l.supplier : '')}${l.price !== null ? ' · ' + fmtMoney(l.price) + ' ج.م' : ''}</small></li>`).join('')}</ul>`;
  }
  if ($('localDraftStatus')) $('localDraftStatus').textContent = (sameDraft ? 'مفيش تغيير عن آخر مسودة. ' : editedDraft && changeText ? 'اللي اتغيّر: ' + changeText + '. ' : 'اتحفظت المسودة على الجهاز. ') + ((draft.poIds || []).length ? 'اتسجّلت في «أوامر الشراء» بحالة «مسودة» — مفيش حاجة اتبعتت للمورد.' : '') + ' ' + ['جهّزها: ' + (draft.by || 'غير مسجّل'), draft.ap ? 'اعتمد الشاشة: ' + draft.ap : '', new Date(draft.savedAt).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' })].filter(Boolean).join(' · ');
  if ($('localDraftDialog') && !$('localDraftDialog').open) $('localDraftDialog').showModal();
}

function renderDraftsDialog() {
  const box = $('draftsList');
  if (!box) return;
  const list = loadDraftsList();
  if (!list.length) {
    box.innerHTML = '<p class="hint">لسه مفيش مسودات محفوظة. اضغط «جهّز طلبية» لحفظ أول مسودة على الجهاز.</p>';
    return;
  }
  box.innerHTML = list.map((d, idx) => {
    const dt = new Date(d.savedAt);
    const when = Number.isNaN(dt.getTime()) ? '' : dt.toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' });
    const cnt = d.itemCount ?? (Array.isArray(d.items) ? d.items.length : 0);
    const qty = d.totalQty ?? (Array.isArray(d.items) ? d.items.reduce((s, x) => s + (Number(x.qty) || 0), 0) : 0);
    const est = d.version >= 2 ? numberOrNull(d.estimatedTotal) : null;
    /* R70 (Nova #7): every draft shows WHAT is in it (names, count, total), a stale one is marked, and it can be deleted or merged under approval + reason */
    const names = (d.items || []).map(l => l && l.name).filter(Boolean), age = Number.isNaN(dt.getTime()) ? 0 : Math.floor((Date.now() - dt.getTime()) / 864e5);
    const nm = names.slice(0, 3).map(esc).join('، ') + (names.length > 3 ? ` و${fmt(names.length - 3)} صنف آخر` : '');
    const old = age >= 7;
    return `<article class="needs-draft-card" data-draft-idx="${idx}"${old ? ' data-draft-old="1"' : ''}>`
      + `<div class="needs-draft-top"><b>مسودة #${fmt(list.length - idx)} · ${fmt(cnt)} صنف</b><small>${esc(when)}</small></div>`
      + `<div class="needs-draft-who">${d.by ? 'جهّزها: ' + esc(d.by) : 'جهّزها: غير مسجّل'}${d.ap ? ' · اعتمد الشاشة: ' + esc(d.ap) : ''}${when ? ' · ' + esc(when) : ''}</div>`
      + `<div class="needs-draft-names" dir="auto">${nm || 'بدون أصناف'}</div>`
      + `<div class="needs-draft-sub">${fmt(qty)} علبة${est && est > 0 ? ` · ${fmtMoney(est)} ج.م` : ' · تكلفة غير معروفة'}${old ? ` · <b class="needs-draft-old">قديمة (${fmt(age)} يوم)</b>` : ''} · مسودة محلية</div>`
      + `<div class="needs-draft-acts">`
      +   `<button type="button" class="secondary" data-draft-copy="${idx}">نسخ</button>`
      +   (idx > 0 ? `<button type="button" class="secondary" data-draft-merge="${idx}">ادمج في الأحدث</button>` : '')
      +   `<button type="button" class="secondary needs-draft-del" data-draft-del="${idx}">حذف</button>`
      + `</div>`
      + `</article>`;
  }).join('');
}

/* R70: the stock approval + a written reason live in the app window (this page runs inside its frame) */
function draftAsk(opts) {
  let K = null; try { K = window.parent && window.parent !== window ? window.parent.__nxK : window.__nxK; } catch { K = null; }
  if (!K || !K.act) return Promise.resolve({ why: '', K: null });
  return K.act({ scope: 'purch', label: 'السبب (لازم يتكتب)', presets: ['مسودة قديمة', 'مكررة', 'اتعملت بالغلط'], ...opts }).then(r => r ? { ...r, K } : null);
}
function draftLog(K, kind, why, chg) { try { if (K && K.ev) K.ev(kind, { item: 'مسودة طلبية', why, chg, scope: 'purch' }); } catch { /* the log never blocks */ } }
function draftNames(d, n = 4) { const a = (d.items || []).map(l => l && l.name).filter(Boolean); return a.slice(0, n).join('، ') + (a.length > n ? ` … +${a.length - n}` : ''); }
function cancelDraftPos(d) { try { const st = window.novaPurchaseOrders && window.novaPurchaseOrders.store; (d.poIds || []).forEach(id => { try { st.cancel(id, { confirmed: true, by: 'draft-delete' }); } catch (e) { /* sent orders stay */ } }); } catch (e) { /* kept */ } }
async function deleteDraft(idx) {
  const list = loadDraftsList(), d = list[idx]; if (!d) return;
  const r = await draftAsk({ title: 'حذف مسودة طلبية', msg: `${fmt((d.items || []).length)} صنف: ${draftNames(d)}\nهتتشال المسودة وأي أمر شراء مسودة مربوط بيها.`, ok: 'احذف' });
  if (!r) return;
  cancelDraftPos(d); list.splice(idx, 1); saveDraftsList(list);
  try { if (list.length === 0) localStorage.removeItem(DRAFT); } catch { /* kept */ }
  draftLog(r.K, 'pdel', r.why, `حذف مسودة (${fmt((d.items || []).length)} صنف): ${draftNames(d, 3)}`);
  updateDraftsCountUI(); renderDraftsDialog();
}
async function mergeDraft(idx) {
  const list = loadDraftsList(), d = list[idx], tgt = list[0]; if (!d || !tgt || idx === 0) return;
  const r = await draftAsk({ title: 'دمج مسودتين', msg: `هتتدمج في الأحدث:\n${draftNames(d)}\nلو الصنف في الاتنين بياخد الكمية الأكبر (من غير ما تتضاعف).`, ok: 'ادمج' });
  if (!r) return;
  const by = new Map(); (tgt.items || []).forEach(l => by.set(String(l.key || l.code || l.name), { ...l }));
  (d.items || []).forEach(l => { const k = String(l.key || l.code || l.name), e = by.get(k); if (!e) by.set(k, { ...l }); else e.qty = Math.max(Number(e.qty) || 0, Number(l.qty) || 0); });
  const merged = [...by.values()], totalQty = merged.reduce((s, l) => s + (Number(l.qty) || 0), 0), est = merged.reduce((s, l) => s + (l.price != null ? (Number(l.price) || 0) * (Number(l.qty) || 0) : 0), 0);
  Object.assign(tgt, { items: merged, itemCount: merged.length, totalQty, estimatedTotal: est > 0 ? est : tgt.estimatedTotal, savedAt: new Date().toISOString(), poIds: [...new Set([...(tgt.poIds || []), ...(d.poIds || [])])] });
  cancelDraftPos(d); list.splice(idx, 1); saveDraftsList(list);
  try { localStorage.setItem(DRAFT, JSON.stringify(list[0])); } catch { /* kept */ }
  draftLog(r.K, 'pdel', r.why, `دمج مسودة في الأحدث → ${fmt(merged.length)} صنف: ${draftNames(d, 3)}`);
  updateDraftsCountUI(); renderDraftsDialog();
}

/* ---- Offers Comparison Dialog (read-only per item) ---- */
async function searchOffers(item) {
  if (mockScenario) {
    const q = item.nameEn || item.name;
    const rows = (mockScenario.offersByQuery[q] || []).filter(r => prefs.suppliers.includes((r.offer || r).supplierId));
    item.searchComplete = true;
    item.expiredMessage = '';
    offersByItem.set(item.key, rows);
    return rows;
  }
  const result = await offerSearch.search(item.nameEn || item.name, { requestedQty: item.qty, supplierIds: prefs.suppliers });
  const rows = result.value.rows;
  item.searchComplete = result.value.complete === true;
  item.expiredMessage = expiredSessionMessage(result.value.suppliers);
  if (item.expiredMessage) showSessionBanner(item.expiredMessage);
  offersByItem.set(item.key, rows);
  return rows;
}

function renderOffersDialog(item, rows) {
  const mapped = filterOffers(item, rows, prefs);
  const cmp = compareSplitModes(item, rows, prefs);
  const allocByKey = new Map((item.allocations || []).map(a => [a.key, a.qty]));
  const autoByKey = new Map((cmp.auto.allocations || []).map(a => [a.key, a.qty]));
  const expBanner = item.expiredMessage ? `<p class="warning expired-session" role="alert">${esc(item.expiredMessage)}</p>` : '';
  const summaryHtml = mapped.length ? `<div id="splitComparison" class="split-comparison sc2"><div class="sc2-top"><span class="sc2-lbl">${prefs.mode === 'auto' ? 'المقترح' : 'التوزيع اليدوي'} · المطلوب ${fmt(item.qty)} علبة</span>${cmp.savings > 0 ? `<span class="discount sc2-save">التوفير بالتقسيم التلقائي: ${fmt(cmp.savings)} ج.م</span>` : ''}${cmp.moreCoverage > 0 ? `<span class="discount sc2-save">يغطي ${fmt(cmp.moreCoverage)} علبة إضافية</span>` : ''}</div><p id="autoSplitExplain" class="sc2-main">${esc(cmp.auto.splitExplanation)}</p><details class="sc2-more"><summary>تفاصيل المقارنة</summary><p id="singleSplitExplain">أفضل مورد منفرد: ${esc(cmp.single.splitExplanation)}</p><p id="currentSplitExplanation">التوزيع الحالي: ${esc(item.splitExplanation || cmp.auto.splitExplanation)}</p></details></div>` : '';
  const bestIdx = mapped.reduce((b, r, i) => r.eligible && (b < 0 || r.price < mapped[b].price) ? i : b, -1);
  const ofHead = mapped.length ? '<div class="of-head" role="row"><span role="columnheader">المخزن</span><span role="columnheader">الخصم</span><span role="columnheader">السعر</span><span role="columnheader">الصلاحية</span><span role="columnheader">المتاح</span><span role="columnheader">الكمية</span><span role="columnheader"><span class="sr-t">إجراءات</span></span></div>' : '';
  const cardsHtml = mapped.length ? mapped.map((r, index) => {
    const key = offerKey(r.offer);
    const currentQty = allocByKey.has(key) ? allocByKey.get(key) : (autoByKey.get(key) || 0);
    const shipLabel = r.shippingCost > 0 ? `الشحن ${fmt(r.shippingCost)} ج.م${r.freeShippingThreshold ? ` (مجاني فوق ${fmt(r.freeShippingThreshold)} ج.م)` : ''}` : 'شحن مجاني';
    const moqLabel = `الحد الأدنى ${fmt(r.moq)} علبة${r.minOrderValue ? ` (${fmt(r.minOrderValue)} ج.م)` : ''}`;
    const isExcludedSeller = r.offer.sellerId != null && prefs.excludedSellers.includes(String(r.offer.sellerId));
    return `<section class="offer of-row${r.eligible ? '' : ' of-off'}${index === bestIdx ? ' of-best' : ''}" data-offer-card="${index}" role="row"><div class="of-who" role="cell"><b>${esc(r.offer.sellerName || supplierName(r.offer.supplierId))}</b><small>${esc(supplierName(r.offer.supplierId))}${r.packSize ? ` · ${esc(r.packSize)}` : ''} · ${moqLabel} · ${shipLabel}</small>${r.reason ? `<small class="warning">${esc(r.reason)}</small>` : ''}</div><div class="of-c of-disc" role="cell" data-label="الخصم">${fmt(r.discount)}٪</div><div class="of-c of-price" role="cell" data-label="السعر"><b>${fmt(r.price)}</b> ج.م</div><div class="of-c" role="cell" data-label="الصلاحية">${esc(r.date || '—')}</div><div class="of-c" role="cell" data-label="المتاح">${r.offer.availableQuantity == null ? '—' : fmt(r.offer.availableQuantity)}</div><div class="of-c of-qty" role="cell"><label class="split-qty-wrap"><span class="sr-t">كمية التوزيع</span><input type="number" min="0" inputmode="numeric" dir="ltr" class="qty split-qty-input" data-split-input="${index}" aria-label="كمية التوزيع ${esc(r.offer.sellerName || supplierName(r.offer.supplierId))}" value="${esc(r.eligible ? currentQty : 0)}" ${r.eligible ? '' : 'disabled'}></label></div><div class="of-act" role="cell"><button type="button" class="secondary of-pick" data-offer="${index}" ${r.eligible ? '' : 'disabled'} title="اختيار هذا العرض للكمية كلها" aria-label="اختيار عرض ${esc(r.offer.sellerName || supplierName(r.offer.supplierId))} للكمية كلها">اختار</button>${r.offer.sellerId != null ? `<button type="button" class="secondary of-ex" data-exclude-seller="${esc(r.offer.sellerId)}" title="${isExcludedSeller ? 'إلغاء استبعاد المخزن' : 'استبعاد المخزن'}">${isExcludedSeller ? 'رجّعه' : 'استبعد'}</button>` : ''}</div></section>`;
  }).join('') : 'لا توجد عروض مطابقة حاليًا.';
  const actionsHtml = mapped.some(r => r.eligible) ? `<div class="split-editor-actions"><button type="button" id="resetAutoSplit" class="secondary">رجوع للمقترح</button><button type="button" id="applySplitEdit" class="primary">حفظ التوزيع المعدل</button><p id="splitEditStatus" role="status"></p></div>` : '';
  $('offerRows').innerHTML = expBanner + summaryHtml + (mapped.length ? '<div class="of-table" role="table" aria-label="عروض الموردين">' + ofHead + cardsHtml + '</div>' : cardsHtml) + actionsHtml;

  $('offerRows').querySelectorAll('[data-offer]').forEach(button => button.onclick = () => {
    const row = mapped[Number(button.dataset.offer)], offer = row.offer;
    const available = numberOrNull(offer.availableQuantity);
    const qty = Math.min(item.qty, available === null ? item.qty : Math.floor(available));
    if (qty <= 0 || qty < (numberOrNull(offer.minimumOrderQuantity) || 1)) { status('الكمية أقل من الحد الأدنى لطلب المورد', true); return; }
    item.allocations = [{ ...row, key: offerKey(offer), qty, quantityUnconfirmed: available === null, cartState: 'local-draft' }];
    item.unallocated = item.qty - qty;
    item.manualSplit = true;
    item.cheapestSupplier = offer.sellerName || supplierName(offer.supplierId);
    item.purchasePrice = row.price;
    item.splitExplanation = `اختيار يدوي لعرض واحد: ${offer.sellerName || supplierName(offer.supplierId)} (${fmt(qty)} علبة × ${fmt(row.price)} ج.م)`;
    item.selected = true;
    $('offers').close();
    renderKeep();
  });
  $('offerRows').querySelectorAll('[data-exclude-seller]').forEach(btn => btn.onclick = () => {
    const sellerId = String(btn.dataset.excludeSeller);
    if (prefs.excludedSellers.includes(sellerId)) {
      prefs.excludedSellers = prefs.excludedSellers.filter(id => id !== sellerId);
      if (!prefs.aumetSellers.includes(sellerId)) prefs.aumetSellers.push(sellerId);
    } else {
      prefs.excludedSellers.push(sellerId);
      prefs.aumetSellers = prefs.aumetSellers.filter(id => id !== sellerId);
    }
    persist();
    delete item.manualSplit;
    Object.assign(item, distribute(item, rows, prefs));
    renderOffersDialog(item, rows);
    renderKeep();
  });
  if ($('applySplitEdit')) $('applySplitEdit').onclick = () => {
    try {
      const entries = mapped.map((r, idx) => ({ key: offerKey(r.offer), qty: $('offerRows').querySelector(`[data-split-input="${idx}"]`)?.value ?? 0 }));
      const applied = applyManualSplit(item, rows, entries, prefs);
      Object.assign(item, applied);
      item.selected = true;
      status(applied.splitExplanation);
      $('offers').close();
      renderKeep();
    } catch (e) {
      if ($('splitEditStatus')) { $('splitEditStatus').textContent = e.message; $('splitEditStatus').classList.add('warning'); }
    }
  };
  if ($('resetAutoSplit')) $('resetAutoSplit').onclick = () => {
    delete item.manualSplit;
    Object.assign(item, distribute(item, rows, { ...prefs, mode: 'auto' }));
    $('offers').close();
    renderKeep();
  };
}

/* R87 (Nova #6): when the live offers cannot be read, «قارن» still shows what is known for THIS item (its saved purchase price and supplier) — or says plainly that nothing is known for it; never one generic error */
/* R88 (Nova #2): the last saved purchase of this item — price + the supplier it was bought from + the date, from the saved receipts; else the price on the line, saying plainly when the supplier is not recorded */
function lastPurchaseOf(item) {
  try {
    const rec = JSON.parse(localStorage.getItem('nova-rx-receipts-v1') || '[]');
    const nm = normSearch(item.name);
    let best = null;
    (Array.isArray(rec) ? rec : []).forEach(r => {
      if (!r || r.pending || !Array.isArray(r.lines)) return;
      const ts = Date.parse(r.at || r.date || '') || 0;
      r.lines.forEach(l => {
        if (!l) return;
        const hit = (l.key != null && String(l.key) === String(item.key)) || (l.code && item.code && String(l.code) === String(item.code)) || (l.name && normSearch(l.name) === nm);
        const c = numberOrNull(l.invoiceCost ?? l.cost);
        if (hit && c !== null && c > 0 && (!best || ts >= best.ts)) best = { price: c, supplier: r.supplier ? String(r.supplier) : '', ts, date: r.date || (ts ? new Date(ts).toISOString().slice(0, 10) : '') };
      });
    });
    return best;
  } catch { return null; }
}
function renderOffersFallback(item) {
  const lp = lastPurchaseOf(item), p = lp ? lp.price : itemPriceNumber(item);
  let sup = lp ? lp.supplier : itemSupplierLabel(item); if (sup === '—') sup = '';
  const date = lp && lp.date ? lp.date : '';
  const known = p !== null
    ? `<div class="of-fallback"><b>آخر سعر شراء محفوظ: ${fmtMoney(p)} ج.م</b><span class="of-sup">${sup ? 'المورد: <strong dir="auto">' + esc(sup) + '</strong>' : 'المورد مش متسجل'}${date ? ' · بتاريخ ' + esc(date) : ''}</span><span>${lp ? 'من فاتورة استلام محفوظة' : 'من بيانات الطلب المحفوظة'} — مش عرض حي من المورد.</span></div>`
    : `<div class="of-fallback"><b>مفيش سعر معروف للصنف ده</b><span>مفيش بيانات أسعار ليه دلوقتي، لا حية ولا محفوظة. اكتب السعر بنفسك أو جرّب «قارن» تاني بعد شوية.</span></div>`;
  $('offerRows').innerHTML = '<p class="warning" role="status">عروض الموردين الحية مش بتتقرا دلوقتي؛ الكميات ما اتغيرتش.</p>' + known;
}

async function openOffers(item) {
  if (busy || !item) return;
  let dirty = false;
  setBusy(true);
  $('offerTitle').textContent = item.name;
  $('offerRows').textContent = 'جارٍ البحث…';
  $('offers').showModal();
  try {
    const rows = await searchOffers(item);
    const mapped = filterOffers(item, rows, prefs);
    if (!item.allocations?.length) {
      if (mapped.some(r => r.eligible)) delete item.offerState;
      else item.offerState = item.searchComplete ? 'none' : 'incomplete';
      dirty = true;
    }
    renderOffersDialog(item, rows);
  } catch {
    renderOffersFallback(item);
    if (!item.allocations?.length) { item.offerState = 'error'; dirty = true; }
  } finally {
    setBusy(false);
    if (dirty) renderKeep();
  }
}

/* ---- Settings Dialog (suppliers & Aumet warehouses; NO duplicate PIN field) ---- */
function updateExcludedSummary() {
  if (!$('excludedSummary')) return;
  const exSellers = pendingExcludedSellers.size;
  $('excludedSummary').textContent = exSellers ? `مستبعد محفوظ: ${fmt(exSellers)} مخزن` : 'لا توجد مخازن مستبعدة محفوظة';
}

function renderSellers() {
  updateExcludedSummary();
  const q = ($('sellerSearch')?.value || '').trim().toLocaleLowerCase();
  $('sellers').innerHTML = sellers.length
    ? sellers.filter(s => s.name.toLocaleLowerCase().includes(q)).map(s => `<label class="check"><input type="checkbox" data-seller="${esc(s.id)}" ${pendingSellerIds.has(String(s.id)) && !pendingExcludedSellers.has(String(s.id)) ? 'checked' : ''} ${s.locked ? 'disabled' : ''}>${esc(s.name)}${pendingExcludedSellers.has(String(s.id)) ? '<small class="warning">مستبعد</small>' : ''}${s.locked ? '<small>غير متاح لحسابك</small>' : ''}</label>`).join('')
    : 'لم تُقرأ مخازن حسابك بعد. جدّد جلسة أوميت ثم اضغط تحديث.';
}

async function refreshSellers() {
  $('refreshSellers').disabled = true;
  try {
    if (mockScenario) { sellers = mockScenario.sellers.map(s => ({ ...s, id: String(s.id) })); renderSellers(); return; }
    const r = await provider().listSellers();
    const next = (r.sellers || []).map(s => ({ ...s, id: String(s.id) }));
    const same = JSON.stringify(sellers) === JSON.stringify(next);
    sellers = next;
    if (!same || !$('sellers')?.querySelector('[data-seller]')) renderSellers();
  } catch {
    status('تعذر قراءة مخازن أوميت؛ الاختيارات المحفوظة لم تتغير', true);
  } finally {
    $('refreshSellers').disabled = false;
  }
}

function renderSupplierStatus(list) {
  const el = $('supplierStatusPanel'), M = window.NovaSupplierStatus;
  if (!el || !M) return;
  const t = new Date().toLocaleTimeString('ar-EG');
  el.replaceChildren(...list.map(s => {
    const st = M.classify(s), d = document.createElement('div');
    d.dataset.supplierState = st;
    d.textContent = (s.name || s.id) + ': ' + M.label(st, localStorage.getItem('nova-rx-language'));
    if (st === 'auth_failed' || st === 'missing_credential') {
      const a = document.createElement('small');
      a.textContent = localStorage.getItem('nova-rx-language') === 'en' ? ' — Reconnect the supplier account from server settings.' : ' — أعد ربط حساب المورد من إعدادات السيرفر.';
      d.appendChild(a);
    } else if (st === 'unknown' || st === 'down') {
      const n = document.createElement('small');
      n.textContent = localStorage.getItem('nova-rx-language') === 'en' ? ' — Recheck connection in supplier settings; session expiry is not assumed.' : ' — أعد فحص الاتصال من إعدادات الموردين؛ لا نفترض أن الجلسة منتهية.';
      d.appendChild(n);
    }
    return d;
  }), Object.assign(document.createElement('small'), { textContent: 'آخر فحص: ' + t }));
}
// UX06/07: labels only; opening renewal goes to the existing workflow page, never runs it.

function openSettings(checkConnection = true) {
  if ($('needsFilterDialog')?.open) $('needsFilterDialog').close();
  pendingSellerIds = new Set(prefs.aumetSellers);
  pendingExcludedSellers = new Set(prefs.excludedSellers);
  ['aumet', 'pharmaoverseas'].forEach(id => {
    if ($('supplier-' + id)) $('supplier-' + id).checked = prefs.suppliers.includes(id) && !prefs.excludedSuppliers.includes(id);
  });
  renderSellers();
  $('settings').showModal();
  if (checkConnection && !sellers.length && $('supplier-aumet')?.checked) refreshSellers();
  if (checkConnection && !mockScenario && provider()) {
    provider().listSuppliers().then(list => {
      list = ['aumet', 'pharmaoverseas'].map(id => (list || []).find(s => s.id === id) || { id, state: 'unknown' });
      for (const s of list) {
        const el = $(s.id === 'aumet' ? 'aumetState' : 'pharmaState');
        if (el) el.textContent = window.NovaSupplierStatus ? window.NovaSupplierStatus.label(window.NovaSupplierStatus.classify(s), localStorage.getItem('nova-rx-language')) : 'غير معروف';
      }
      renderSupplierStatus(list);
    }).catch(() => {
      ['aumetState', 'pharmaState'].forEach(id => { if ($(id)) $(id).textContent = 'غير معروف'; });
      renderSupplierStatus([{ id: 'aumet', name: 'أوميت', state: 'unknown' }, { id: 'pharmaoverseas', name: 'فارما أوفرسيز', state: 'unknown' }]);
    });
  }
}

async function loadMockData() {
  if (busy) return;
  mockScenario = createMockPurchasingScenario();
  sellers = mockScenario.sellers.map(s => ({ ...s, id: String(s.id) }));
  prefs = { ...prefs, ...mockScenario.prefs, mode: prefs.mode || 'auto' };
  rawItems = mockScenario.items;
  needPin = false;
  wrongPin = false;
  loadError = '';
  loadingStock = false;
  lastUpdatedDate = new Date();
  if ($('sourceState')) $('sourceState').textContent = 'بيانات تجريبية محلية';
  rebuild();
  for (const item of items) {
    const rows = await searchOffers(item);
    Object.assign(item, distribute(item, rows, prefs));
  }
  render();
}

/* ---- Session Banner (read-only, non-shifting) ---- */
function setBannerSlotState(s) {
  const sl = $('sessionBannerSlot');
  if (sl) sl.dataset.state = s;
}
// Owner order 20 Nov 02:36 («بطل اظهر تحذير أوميت»): no supplier session / credentials warning banner on النواقص,
// locked or unlocked, phone or wide. The banner stays in the markup (hidden) for compat; it is never shown.
function showSessionBanner(text) {
  const b = $('sessionBanner');
  if (b) b.hidden = true;
  setBannerSlotState('ok');
}
function hideSessionBanner() {
  const b = $('sessionBanner');
  if (b) b.hidden = true;
  setBannerSlotState('ok');
}
async function checkSessions() {
  if (mockScenario || !provider()) { setBannerSlotState('ok'); return; }
  try {
    const list = await provider().listSuppliers();
    const bad = (list || []).filter(s => prefs.suppliers.includes(s.id) && (s.state === 'error' || s.state === 'off'));
    if (!bad.length) { hideSessionBanner(); return; }
    const exp = bad.filter(s => s.state === 'error').map(s => supplierName(s.id));
    const miss = bad.filter(s => s.state === 'off').map(s => supplierName(s.id));
    showSessionBanner(exp.length ? `جلسة ${exp.join('، ')} منتهية؛ جدّدها قبل البحث عن العروض.` : `بيانات دخول ${miss.join('، ')} ناقصة؛ أضفها من تجديد الجلسة.`);
  } catch { setBannerSlotState('ok'); }
}

/* ---- Tabs (طلب | استلام | سجل الفواتير) ---- */
const TABS = { needs: 'tabNeeds', receive: 'tabReceive', history: 'tabHistory' };
const PANELS = { needs: 'panelNeeds', receive: 'panelReceive', history: 'panelHistory' };
const HASH = { needs: '', receive: '#receive', history: '#history' };
let activeTab = 'needs';
function tabFromHash(h) {
  h = String(h || '').replace(/^#/, '').split('&')[0];
  if (h === 'receive' || h === 'receiving') return 'receive';
  if (h === 'history') return 'history';
  return 'needs';
}
function ensureReceiveFrame() {
  const f = $('receiveFrame');
  if (!f || f.getAttribute('src')) return;
  f.addEventListener('load', () => { const l = $('receiveLoading'); if (l) l.hidden = true; }, { once: true });
  f.setAttribute('src', f.dataset.src);
}
function showTab(name, { push = true, focus = false } = {}) {
  if (!TABS[name]) name = 'needs';
  activeTab = name;
  Object.keys(TABS).forEach(k => {
    const t = $(TABS[k]), pn = $(PANELS[k]), on = k === name;
    if (t) { t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; }
    if (pn) pn.hidden = !on;
  });
  if (name === 'receive') ensureReceiveFrame();
  if (name === 'history' && window.__purHistoryCtrl && typeof window.__purHistoryCtrl.refresh === 'function') window.__purHistoryCtrl.refresh();
  if (push) { try { history.replaceState(null, '', location.pathname + location.search + HASH[name]); } catch {} }
  if (focus && $(TABS[name])) $(TABS[name]).focus();
  if (window.__purNavSync) window.__purNavSync(name);
}

/* PUR-NAV (owner 2026-11-29): no tabs row — «الطلبيات» in the top bar opens a small window with طلب | استلام | سجل الفواتير;
   the bar shows the current section («الطلبيات · استلام»). The tab buttons keep their ids and roles, just moved. */
(function purNav() {
  const nav = $('novaPurchasesNav'), tabs = document.querySelector('.pur-tabs');
  if (!nav || !tabs) return;
  const LABEL = { needs: 'طلب', receive: 'استلام', history: 'سجل الفواتير' };
  const SUB = { needs: 'اطلب النواقص من الموردين', receive: 'استلم الطلبيات اللي وصلت', history: 'كل فواتير المشتريات' };
  const svg = d => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const ICON = { needs: svg('<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 12.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L21 7H6"/>'),
    receive: svg('<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>'),
    history: svg('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>') };
  const pop = document.createElement('div');
  pop.className = 'pur-nav-pop'; pop.hidden = true; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'أقسام الطلبيات');
  tabs.querySelectorAll('[data-tab]').forEach(b => {
    const k = b.dataset.tab;
    b.innerHTML = '<span class="pn-ic">' + ICON[k] + '</span><span class="pn-tx"><b>' + LABEL[k] + '</b><small>' + SUB[k] + '</small></span>' + (k === 'receive' ? '<em class="pn-badge" hidden></em>' : '');
  });
  pop.appendChild(tabs); document.body.appendChild(pop);
  nav.insertAdjacentHTML('beforeend', '<span class="pur-nav-sub"></span><svg class="pur-nav-chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>');
  nav.setAttribute('role', 'button'); nav.setAttribute('aria-haspopup', 'dialog'); nav.setAttribute('aria-expanded', 'false');
  const shellNav = () => { try { return document.documentElement.classList.contains('pur-shell') && window.parent.document.getElementById('novaPurchasesNav'); } catch { return null; } };
  const place = () => { const r = (shellNav() || nav).getBoundingClientRect(); pop.style.top = Math.round(r.bottom + 8) + 'px'; pop.style.right = Math.max(8, Math.round(innerWidth - r.right)) + 'px'; };
  const count = () => {
    try {
      const n = JSON.parse(localStorage.getItem('nova.purchase.orders') || '[]').filter(p => p && ['sent', 'accepted', 'partial'].includes(p.state)).length;
      const e = pop.querySelector('.pn-badge'); e.textContent = n; e.hidden = !n; e.setAttribute('aria-label', n + ' طلبية مستنية');
    } catch {}
  };
  const open = v => {
    if (v) { place(); count(); }
    pop.hidden = !v; nav.setAttribute('aria-expanded', String(v));
    if (v) { const cur = tabs.querySelector('[aria-selected="true"]'); if (cur) cur.focus(); }
  };
  nav.addEventListener('click', e => { e.preventDefault(); open(pop.hidden); });
  tabs.addEventListener('click', e => { if (e.target.closest('[data-tab]')) open(false); });
  document.addEventListener('click', e => { if (!pop.hidden && !pop.contains(e.target) && !nav.contains(e.target)) open(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) { open(false); nav.focus(); } });
  const setTop = () => requestAnimationFrame(() => {
    const p = document.querySelector('.pur-panel:not([hidden])'); if (!p) return;
    const t = Math.round(p.getBoundingClientRect().top + scrollY);
    if (t > 0) document.documentElement.style.setProperty('--pur-top', t + 'px');
  });
  addEventListener('resize', () => { if (!pop.hidden) place(); setTop(); });
  window.__purNavSync = name => { nav.querySelector('.pur-nav-sub').textContent = LABEL[name] || ''; setTop(); };
  window.__purNavSync(activeTab);
})();

/* PUR-SHELL (owner 2026-11-29 «الانتقال بين البيع والطلبيات طويل… والشريط مش ثابت»): opened from the sale app this page lives
   in a kept-alive iframe under the app's own top bar (?shell=1, class pur-shell set in purchases.html). Our bar stays in
   the layout but is hidden; «الطلبيات» in the app bar opens our sections window; links back to the app switch it in place. */
(function purShell() {
  if (!document.documentElement.classList.contains('pur-shell')) return;
  let host = null; try { host = window.parent.novaPurShell || null; } catch {}
  if (!host) return;
  window.__purShellToggleNav = () => { const n = $('novaPurchasesNav'); if (n) n.click(); };
  // TOOLS-PAL: Ctrl+K inside الطلبيات opens the app's tools window
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.code === 'KeyK' || e.key === 'k')) { const T = parent.novaTools; if (T) { e.preventDefault(); T.palette(); } } });
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented || a.target === '_blank' || a.hasAttribute('download')) return;
    let u; try { u = new URL(a.getAttribute('href'), location.href); } catch { return; }
    if (u.origin !== location.origin) return;
    if (u.pathname === '/' || u.pathname === '/index.html') { e.preventDefault(); host.leave(u.hash || ''); }
    else if (/^\/purchases/.test(u.pathname) && u.hash) { e.preventDefault(); showTab(tabFromHash(u.hash)); }
  }, true);
  window.addEventListener('nova:shell-show', () => { showTab(activeTab, { push: false }); });
  // Visible segmented switcher for the 3 purchases sub-views (طلب / استلام / سجل الفواتير) inside shell mode
  if (!document.getElementById('purShellStrip')) {
    const strip = document.createElement('nav');
    strip.id = 'purShellStrip';
    strip.className = 'pur-shell-strip';
    strip.setAttribute('aria-label', 'أقسام المشتريات');
    const items = [['needs', 'طلب'], ['receive', 'استلام'], ['history', 'سجل الفواتير']];
    strip.innerHTML = items.map(it => `<button type="button" class="pur-shell-btn" data-shell-tab="${it[0]}">${it[1]}</button>`).join('');
    strip.addEventListener('click', e => {
      const b = e.target.closest('[data-shell-tab]');
      if (b) showTab(b.dataset.shellTab);
    });
    const topbar = document.querySelector('.nova-topbar');
    if (topbar && topbar.parentNode) topbar.parentNode.insertBefore(strip, topbar.nextSibling);
    else document.body.insertBefore(strip, document.body.firstChild);
    const syncStrip = name => {
      strip.querySelectorAll('[data-shell-tab]').forEach(b => {
        const on = b.dataset.shellTab === name;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    };
    const prevSync = window.__purNavSync;
    window.__purNavSync = name => { if (prevSync) prevSync(name); syncStrip(name); };
    syncStrip(activeTab);
  }
})();

/* PUR-FAST (owner 2026-11-29: «التنقل بين الصفحات بطئ»): the receive screen is the full app in an iframe (~1 s to boot).
   Boot it quietly once this page is idle, so «استلام» opens instantly; never while this page is only being prerendered. */
(function preloadReceive() {
  const go = () => { const f = $('receiveFrame'); if (!f || f.getAttribute('src')) return; f.removeAttribute('loading'); ensureReceiveFrame(); };
  const idle = () => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 300));
  const start = () => { if (document.readyState === 'complete') setTimeout(idle, 800); else addEventListener('load', () => setTimeout(idle, 800), { once: true }); };
  if (document.prerendering) document.addEventListener('prerenderingchange', start, { once: true }); else start();
})();

/* PUR-SAME (owner 2026-11-29): the search bar is the same size on all three screens, like «استلام» — supplier and coverage
   go to the top of the rail (44px boxes like «المورد» / «رقم الفاتورة»), and تصفية / حدّث / المسودات become the 3 icon
   tools beside the search (same 148px zone as receiving's tools). Desktop and tablet only; the phone layout is unchanged. */
(function needsSame() {
  if (!matchMedia('(min-width:801px)').matches) return;
  const rail = $('needsRailOpen'), ctrls = $('needsInlineCtrls'), hd = document.querySelector('#needsMain > .needs-hd');
  if (!rail || !ctrls || !hd) return;
  rail.insertBefore(ctrls, rail.firstChild);
  const svg = d => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const tools = document.createElement('div'); tools.className = 'needs-tools';
  [['tileFilterBtn', 'تصفية', svg('<path d="M4 5h16l-6 8v6l-4-2v-4z"/>')],
   ['load', 'حدّث النواقص', svg('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>')],
   ['tileDraftsBtn', 'المسودات', svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>')]].forEach(([id, label, icon]) => {
    const b = $(id); if (!b) return;
    const ic = b.querySelector('.i'); if (ic) ic.innerHTML = icon;
    b.title = label; b.setAttribute('aria-label', label); b.classList.add('needs-tool');
    tools.appendChild(b);
  });
  hd.appendChild(tools);
  /* PUR-RAIL (owner 2026-11-29 «ظبط العمود»): headed groups like البيع / التقارير — «الطلبية» (supplier, coverage, add item)
     then «النواقص» as two side-by-side tiles with the count big */
  const head = t => { const h = document.createElement('h3'); h.className = 'needs-rail-h'; h.textContent = t; return h; };
  const g2 = rail.querySelector('.needs-g2'), out = $('counterOutBtn'), low = $('counterLowBtn');
  if (g2) ctrls.after(g2);
  rail.insertBefore(head('الطلبية'), ctrls);
  if (out && low) {   // «النواقص» first (owner): the two tiles sit at the top of the rail
    const cnt = document.createElement('div'); cnt.className = 'needs-cnt2';
    cnt.appendChild(out); cnt.appendChild(low);
    rail.insertBefore(cnt, rail.firstChild);   // no heading: the tiles name themselves and their top lines up with the search bar, like «اختيار عميل»
  }
  document.documentElement.classList.add('needs-same');
})();

/* R82 (Nova #7): the first screen holds the cashier's journey only — search, the two stock chips, «جهّز طلبية» and ONE «خيارات» button; supplier, coverage, add-item, filter, refresh and drafts live behind it until they are needed (desktop and tablet; the phone layout is unchanged). */
(function needsOptions() {
  if (!document.documentElement.classList.contains('needs-same')) return;
  const hd = document.querySelector('#needsMain > .needs-hd'), tools = hd && hd.querySelector('.needs-tools'), rail = $('needsRailOpen'), ctrls = $('needsInlineCtrls');
  if (!hd || !tools || !rail || !ctrls) return;
  const wrap = document.createElement('div'); wrap.className = 'needs-opts'; wrap.id = 'needsOpts';
  wrap.innerHTML = '<button type="button" id="needsOptsBtn" class="needs-opts-btn" aria-haspopup="true" aria-expanded="false" aria-controls="needsOptsPanel"><span>خيارات</span><small id="needsOptsSum"></small><i class="needs-caret" aria-hidden="true"></i></button><div id="needsOptsPanel" class="needs-opts-panel" role="group" aria-label="خيارات الطلب" hidden></div>';
  hd.appendChild(wrap);
  const panel = wrap.querySelector('#needsOptsPanel'), btn = wrap.querySelector('#needsOptsBtn'), sum = wrap.querySelector('#needsOptsSum');
  const row = (cls, ...kids) => { const r = document.createElement('div'); r.className = cls; kids.forEach(k => k && r.appendChild(k)); panel.appendChild(r); return r; };
  row('needs-opts-sup', ctrls);
  row('needs-opts-add', $('tileAddItemBtn'));
  row('needs-opts-tools', ...[...tools.children]);
  tools.remove();
  rail.querySelectorAll('.needs-rail-h').forEach(h => h.remove());
  const g2 = rail.querySelector('.needs-g2'); if (g2 && !g2.children.length) g2.remove();
  const label = () => { const sp = ($('inlineSupplierText') || {}).textContent || '', cov = $('coverageSelect'), c = cov && cov.selectedOptions && cov.selectedOptions[0] ? cov.selectedOptions[0].textContent.trim() : ''; sum.textContent = [sp.trim(), c].filter(Boolean).join(' · '); btn.title = 'خيارات الطلب: المورد، المدة، إضافة صنف، تصفية، تحديث، المسودات' + (sum.textContent ? ' — ' + sum.textContent : ''); };
  label();
  try { const mo = new MutationObserver(label); ['inlineSupplierText', 'tileFilterSummary'].forEach(id => { const n = $(id); if (n) mo.observe(n, { childList: true, characterData: true, subtree: true }); }); } catch { /* the label refreshes on open */ }
  const cs = $('coverageSelect'); if (cs) cs.addEventListener('change', label);
  const setOpen = on => { panel.hidden = !on; btn.setAttribute('aria-expanded', String(on)); wrap.classList.toggle('open', on); if (on) { label(); placePopup(panel, btn.getBoundingClientRect().bottom + 6, 320); } };
  window.__purOptsToggle = on => setOpen(on === undefined ? panel.hidden : !!on);
  btn.addEventListener('click', () => setOpen(panel.hidden));
  panel.addEventListener('click', e => { if (e.target.closest('button.needs-tile')) setTimeout(() => setOpen(false), 0); });
  document.addEventListener('click', e => { if (!panel.hidden && !wrap.contains(e.target) && !pressInRows && !(e.target.closest && e.target.closest('#rows button, #rows input'))) setOpen(false); }, true); /* R84: row buttons answer while «خيارات» stays open */
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { setOpen(false); btn.focus(); } });
})();

/* ---- R83 (Nova's second cashier audit): reason beside the confirm, summary under the rows, popups that close, history corner ---- */
(function needsR83() {
  const html = document.documentElement;
  const fmtMoney = n => fmt(Math.round(n * 100) / 100);
  /* 1. the reason a disabled «جهّز طلبية» is disabled, right above it (the corner itself never moves) */
  const btn = $('prepareOrderBtn');
  let why = null;
  if (btn && btn.parentNode) {
    why = document.createElement('div'); why.id = 'prepareWhy'; why.className = 'needs-why'; why.setAttribute('role', 'status'); why.setAttribute('aria-live', 'polite');
    btn.parentNode.insertBefore(why, btn);
  }
  /* 2. the summary lives in the rail under the confirm (fixed place: nothing moves when a line is added or deleted) */
  const rail = $('needsRailOpen');
  let sum = null;
  if (rail) { sum = document.createElement('div'); sum.id = 'needsSum'; sum.className = 'needs-sum'; sum.hidden = true; rail.appendChild(sum); }
  /* R85 (Nova #6): the empty page under a short list is no longer a dead area — a one-line marker right under the card says the list ends here and where to go next */
  const sf = $('needsSearchField'); if (sf && !$('needsSearchWarn')) { const w = document.createElement('span'); w.id = 'needsSearchWarn'; w.className = 'needs-search-warn'; w.setAttribute('role', 'alert'); w.hidden = true; sf.appendChild(w); }
  const mainEl = $('needsMain'); let endEl = null;
  if (mainEl) { endEl = document.createElement('div'); endEl.id = 'needsEnd'; endEl.className = 'needs-end'; endEl.setAttribute('role', 'status'); endEl.hidden = true; (($('needsTableWrap')) || mainEl).appendChild(endEl); /* R89: the end line lives INSIDE the table card, right under the last row */ }
  /* R86 (Nova #2): under the list, the page is a read-only recap of the order (totals · split by supplier · what is wrong) that stretches to the bottom of the screen — no grey void, nothing to choose */
  let recapEl = null;
  if (mainEl) { recapEl = document.createElement('section'); recapEl.id = 'needsRecap'; recapEl.className = 'needs-recap'; recapEl.setAttribute('aria-label', 'ملخص الطلب'); recapEl.hidden = true; const twEl = $('needsTableWrap'); if (twEl && twEl.parentNode === mainEl) mainEl.insertBefore(recapEl, twEl); else mainEl.appendChild(recapEl); /* R89 (Nova #6): the summary strip sits ABOVE the table — rows grow downward, the totals never move */ }
  const fitRecap = () => {
    if (!recapEl || recapEl.hidden) return;
    recapEl.style.minHeight = '';
  };
  /* R89 (Nova #2/#6): the table card fills the screen down to the bottom (same surface, one quiet guide line under the last row); rows scroll INSIDE it when they are more than fit */
  const fitWrap = () => {
    const w = $('needsTableWrap'); if (!w) return;
    if (w.hidden || innerWidth < 1200) { w.style.height = ''; return; }
    const top = w.getBoundingClientRect().top;
    w.style.height = Math.max(240, Math.round(innerHeight - top - 12)) + 'px';
  };
  window.__nxFitWrap = fitWrap;
  let fitRaf = 0; const fitSoon = () => { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(fitRecap); };
  window.addEventListener('resize', fitSoon); window.addEventListener('resize', () => fitWrap());
  const paintRecap = active => {
    if (!recapEl) return;
    if (!items.length) { /* R90: an empty order shows zeros in the same moment (never the numbers of the last order) */
      recapEl.innerHTML = '<div class="nr-tiles"><div><b>0</b><span>صنف</span></div><div><b>0</b><span>علبة</span></div><div><b>—</b><span>ج.م تكلفة تقديرية</span></div></div>'
        + '<div class="nr-sec"><h3>الطلب هيتقسم على</h3><ul class="nr-sup"><li class="more"><b>—</b></li></ul></div>'
        + '<div class="nr-sec"><h3>قبل ما تجهّز</h3><ul class="nr-chk"><li class="warn">ضيف صنف الأول</li></ul></div>';
      recapEl.hidden = false; fitSoon(); fitWrap(); return;
    }
    const boxes = active.reduce((a, i) => a + (Number(i.qty) || 0), 0);
    const cost = active.reduce((a, i) => { const p = itemPriceNumber(i); return a + (p !== null ? p * (Number(i.qty) || 0) : 0); }, 0);
    const by = new Map();
    active.forEach(i => { const k = itemSupplierLabel(i); const g = by.get(k) || { n: 0, b: 0, c: 0 }; g.n += 1; g.b += Number(i.qty) || 0; const p = itemPriceNumber(i); if (p !== null) g.c += p * (Number(i.qty) || 0); by.set(k, g); });
    const nop = active.filter(i => itemPriceNumber(i) === null).map(i => i.name);
    const zero = items.filter(i => !i.issue && !(Number(i.qty) > 0)).map(i => i.name);
    const lines = [];
    lines.push(nop.length ? `<li class="warn">⚠ ${fmt(nop.length)} بدون سعر: ${nop.map(esc).join('، ')}</li>` : '<li class="ok">✓ كل الأصناف ليها سعر</li>');
    if (zero.length) lines.push(`<li class="warn">⚠ كمية صفر (مش هتتجهّز): ${zero.map(esc).join('، ')}</li>`);
    const sups = [...by.entries()], shown = sups.slice(0, sups.length > 3 ? 2 : 3);
    const supHtml = shown.map(([k, g]) => `<li><b dir="auto">${esc(k === '—' ? 'مورد غير محدد' : k)}</b><span>${fmt(g.n)} صنف · ${fmt(g.b)} علبة</span><em>${g.c > 0 ? fmtMoney(g.c) + ' ج.م' : '—'}</em></li>`).join('') + (sups.length > shown.length ? `<li class="more"><b>+ ${fmt(sups.length - shown.length)} مورد آخر</b></li>` : '');
    const short = n => { const s = String(n || ''); return s.length > 16 ? s.slice(0, 15) + '…' : s; };
    const chk = [];
    chk.push(nop.length ? `<li class="warn" title="${esc(nop.join('، '))}">⚠ ${fmt(nop.length)} بدون سعر: ${nop.slice(0, 2).map(n => esc(short(n))).join('، ')}${nop.length > 2 ? ' +' + fmt(nop.length - 2) : ''}</li>` : '<li class="ok">✓ كل الأصناف ليها سعر</li>');
    if (zero.length) chk.push(`<li class="warn" title="${esc(zero.join('، '))}">⚠ كمية صفر (مش هتتجهّز): ${zero.slice(0, 2).map(n => esc(short(n))).join('، ')}${zero.length > 2 ? ' +' + fmt(zero.length - 2) : ''}</li>`);
    recapEl.innerHTML = `<div class="nr-tiles"><div><b>${fmt(active.length)}</b><span>صنف</span></div><div><b>${fmt(boxes)}</b><span>علبة</span></div><div><b>${cost > 0 ? fmtMoney(cost) : '—'}</b><span>ج.م تكلفة تقديرية</span></div></div>`
      + `<div class="nr-sec"><h3>الطلب هيتقسم على</h3><ul class="nr-sup">${supHtml}</ul></div>`
      + `<div class="nr-sec"><h3>قبل ما تجهّز</h3><ul class="nr-chk">${chk.join('')}</ul></div>`;
    recapEl.hidden = false; fitSoon(); fitWrap();
  };
  const sync = () => {
    const active = items.filter(i => !i.issue && Number(i.qty) > 0);
    try { placeUndoToast(); } catch { /* R90: a row added while the undo toast is up pushes the toast below it — it never sits over the new row's buttons */ }
    paintRecap(active);
    if (endEl) { if (items.length) { endEl.textContent = 'تمام — ده كل الطلب (' + fmt(items.length) + ' صنف). جهّزه من الزر الأخضر على اليمين.'; endEl.hidden = false; if (!$('needsKeys')) { const k = document.createElement('p'); k.id = 'needsKeys'; k.className = 'nr-keys'; k.textContent = 'Enter في البحث يضيف الصنف على طول · الصنف اللي رصيده صفر أو مالوش سعر: Enter ينبّه الأول والتاني يضيفه · Ctrl+Z يرجّع آخر حذف · Esc يقفل القائمة'; endEl.after(k); } const kk = $('needsKeys'); if (kk) kk.hidden = false; fitWrap(); } else { endEl.hidden = true; const kk = $('needsKeys'); if (kk) kk.hidden = true; } }
    if (why) {
      const off = !!(btn && btn.disabled);
      why.textContent = off ? (busy ? 'بيتجهّز…' : (items.length ? 'مفيش صنف جاهز في الطلبية' : 'ضيف صنف الأول')) : '';
      why.classList.toggle('on', off);
    }
    if (btn) btn.title = btn.disabled && why ? why.textContent : '';
    if (sum) {
      if (!active.length) { sum.hidden = true; return; }
      const boxes = active.reduce((a, i) => a + (Number(i.qty) || 0), 0);
      const unk = active.filter(i => itemPriceNumber(i) === null).length;
      const cost = active.reduce((a, i) => { const p = itemPriceNumber(i); return a + (p !== null ? p * (Number(i.qty) || 0) : 0); }, 0);
      sum.innerHTML = `<b>${fmt(active.length)} صنف · ${fmt(boxes)} علبة</b>` + (cost > 0 ? `<span>تكلفة تقديرية ${fmtMoney(cost)} ج.م${unk ? ' + ' + fmt(unk) + ' بدون سعر' : ''}</span>` : (unk ? `<span>${fmt(unk)} بدون سعر</span>` : ''));
      sum.hidden = false;
    }
  };
  try {
    const mo = new MutationObserver(sync);
    if ($('rows')) mo.observe($('rows'), { childList: true, subtree: true });
    if (btn) mo.observe(btn, { attributes: true, attributeFilter: ['disabled'] });
  } catch { /* the line refreshes on the next render anyway */ }
  sync();
  /* 3. the search list closes on a press outside it and on Esc from anywhere, and the focus goes back to the box */
  document.addEventListener('pointerdown', e => {
    pressInRows = !!(e.target.closest && e.target.closest('#rows button, #rows input'));
    const dd = $('needsSearchDropdown'); if (!dd || dd.hidden) return;
    if (e.target.closest && (e.target.closest('#needsSearchDropdown') || e.target.closest('#needsSearchBox') || e.target.closest('#rows button, #rows input'))) return; /* R84: a press on a row button keeps the list open and acts */
    closeDropdown();
  }, true);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const dd = $('needsSearchDropdown'); if (!dd || dd.hidden) return;
    e.preventDefault(); closeDropdown();
    const i = $('needsSearchInput'); if (i && document.activeElement !== i) i.focus();
  });
  /* 4. «سجل الفواتير» keeps the corner: its main action sits exactly where «جهّز طلبية» / «استلام الفاتورة» sit */
  if (html.classList.contains('pur-shell')) {
    const corner = document.createElement('div'); corner.id = 'purCorner'; corner.className = 'pur-corner'; corner.hidden = true;
    corner.innerHTML = '<div class="needs-why on" id="purCornerWhy">السجل للقراءة — الاستلام بالزر</div><button type="button" id="purHistNewBtn" class="pur-corner-btn">استلام فاتورة جديدة</button>';
    document.body.appendChild(corner);
    const ph = $('panelHistory');
    const place = () => { corner.hidden = !ph || ph.hidden; };
    if (ph) { try { new MutationObserver(place).observe(ph, { attributes: true, attributeFilter: ['hidden'] }); } catch { /* shown on the next tab switch */ } }
    place();
    $('purHistNewBtn').addEventListener('click', () => {
      const tr = $('tabReceive'); if (tr) tr.click();
      const fr = $('receiveFrame');
      const op = () => { try { const w = fr && fr.contentWindow; if (w && w.novaReceiving && w.novaReceiving.open) w.novaReceiving.open(); } catch { /* the tab is open anyway */ } };
      if (fr && fr.contentDocument && fr.contentDocument.readyState === 'complete') setTimeout(op, 50); else if (fr) fr.addEventListener('load', () => setTimeout(op, 50), { once: true });
    });
  }
})();

/* ---- Event Wiring ---- */
document.querySelector('.pur-tabs')?.addEventListener('click', e => {
  const b = e.target.closest('[data-tab]');
  if (b) showTab(b.dataset.tab);
});
document.querySelector('.pur-tabs')?.addEventListener('keydown', e => {
  const order = Object.keys(TABS), i = order.indexOf(activeTab);
  let n = -1;
  if (e.key === 'ArrowLeft') n = (i + 1) % order.length;
  else if (e.key === 'ArrowRight') n = (i + order.length - 1) % order.length;
  if (n >= 0) { e.preventDefault(); showTab(order[n], { focus: true }); }
});
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go-tab]');
  if (g) showTab(g.dataset.goTab);
});
window.addEventListener('hashchange', () => showTab(tabFromHash(location.hash), { push: false }));
window.addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data || typeof e.data !== 'object') return;
  if (TABS[e.data.novaPurchasesTab]) showTab(e.data.novaPurchasesTab, { focus: true });
});

// Lock / Unlock
if ($('unlockNeedsBtn')) $('unlockNeedsBtn').onclick = unlockStock;
if ($('dashboard-style')) {
  $('dashboard-style').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); unlockStock(); }
  });
}
if ($('lockNeedsBtn')) $('lockNeedsBtn').onclick = lockNeeds;
if ($('phoneLockBtn')) $('phoneLockBtn').onclick = lockNeeds;
if ($('needsStateBox')) {
  $('needsStateBox').addEventListener('click', e => {
    const b = e.target.closest('[data-empty-act]');
    if (b && b.dataset.emptyAct === 'retry') loadStock(true);
  });
}

// Primary CTA (جهّز طلبية N صنف — local draft only)
if ($('prepareOrderBtn')) $('prepareOrderBtn').onclick = prepareLocalOrder;
if ($('phonePrepareOrderBtn')) $('phonePrepareOrderBtn').onclick = prepareLocalOrder;

// Right Rail Tiles
if ($('tileAddItemBtn')) {
  $('tileAddItemBtn').onclick = () => {
    const inp = $('needsSearchInput');
    if (inp) { inp.focus(); inp.select(); }
  };
}
if ($('tileFilterBtn')) $('tileFilterBtn').onclick = () => { syncFilterUI(); $('needsFilterDialog').showModal(); };
if ($('phoneFilterBtn')) $('phoneFilterBtn').onclick = () => { syncFilterUI(); $('needsFilterDialog').showModal(); };
if ($('inlineSupplierBtn')) $('inlineSupplierBtn').onclick = () => { syncFilterUI(); $('needsFilterDialog').showModal(); };
if ($('load')) $('load').onclick = () => loadStock(false);
if ($('phoneRefreshBtn')) $('phoneRefreshBtn').onclick = () => { if ($('needsFilterDialog')?.open) $('needsFilterDialog').close(); loadStock(false); };
if ($('tileDraftsBtn')) $('tileDraftsBtn').onclick = () => { renderDraftsDialog(); $('draftsDialog').showModal(); };
if ($('phoneDraftsBtn')) $('phoneDraftsBtn').onclick = () => { if ($('needsFilterDialog')?.open) $('needsFilterDialog').close(); renderDraftsDialog(); $('draftsDialog').showModal(); };

// Counters filter toggle
['counterOutBtn', 'counterLowBtn'].forEach(id => {
  const el = $(id);
  if (!el) return;
  el.onclick = () => {
    const kind = el.dataset.stockChip;
    stockChipFilter = stockChipFilter === kind ? 'all' : kind;
    needsRenderLimit = 50;
    render();
  };
});

// Inline coverage select
if ($('coverageSelect')) {
  $('coverageSelect').addEventListener('change', e => {
    prefs.days = readDays(e.target.value);
    if ($('days')) $('days').value = String(prefs.days);
    rebuild();
  });
}

// Filter dialog controls
if ($('closeFilterDialog')) $('closeFilterDialog').onclick = () => $('needsFilterDialog').close();
if ($('applyFilterDialog')) $('applyFilterDialog').onclick = () => {
  if ($('days')) {
    try { prefs.days = readDays($('days').value); } catch {}
  }
  rebuild();
  $('needsFilterDialog').close();
};
document.querySelectorAll('[data-filter-supplier]').forEach(btn => {
  btn.onclick = () => {
    const id = btn.dataset.filterSupplier;
    if (prefs.suppliers.includes(id)) {
      prefs.suppliers = prefs.suppliers.filter(s => s !== id);
      if (!prefs.excludedSuppliers.includes(id)) prefs.excludedSuppliers.push(id);
    } else {
      prefs.suppliers.push(id);
      prefs.excludedSuppliers = prefs.excludedSuppliers.filter(s => s !== id);
    }
    persist();
    render();
  };
});
document.querySelectorAll('[data-filter-days]').forEach(btn => {
  btn.onclick = () => {
    prefs.days = Number(btn.dataset.filterDays);
    if ($('days')) $('days').value = String(prefs.days);
    rebuild();
  };
});
if ($('days')) $('days').addEventListener('change', rebuild);
if ($('ideal')) $('ideal').onclick = () => { prefs.level = 'ideal'; rebuild(); };
if ($('minimum')) $('minimum').onclick = () => { prefs.level = 'minimum'; rebuild(); };
if ($('modeAuto')) $('modeAuto').onclick = () => {
  prefs.mode = 'auto';
  items.forEach(item => { if (offersByItem.has(item.key)) { delete item.manualSplit; Object.assign(item, distribute(item, offersByItem.get(item.key), prefs)); } });
  persist(); render();
};
if ($('modeManual')) $('modeManual').onclick = () => {
  prefs.mode = 'manual';
  items.forEach(item => { if (offersByItem.has(item.key)) { delete item.manualSplit; Object.assign(item, distribute(item, offersByItem.get(item.key), prefs)); } });
  persist(); render();
};

// Sticky Search & Autocomplete events
if ($('needsSearchInput')) {
  const inp = $('needsSearchInput');
  inp.addEventListener('input', () => updateSuggestions(inp.value));
  inp.addEventListener('focus', () => {
    $('needsSearchField')?.classList.add('is-focused');
    if (inp.value.trim()) updateSuggestions(inp.value);
  });
  inp.addEventListener('blur', () => {
    $('needsSearchField')?.classList.remove('is-focused');
  });
  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') {
      if (!currentSuggestions.length && inp.value.trim()) updateSuggestions(inp.value);
      if (currentSuggestions.length) {
        e.preventDefault();
        activeSuggIdx = (activeSuggIdx + 1) % currentSuggestions.length; cancelWarn();
        renderDropdown();
      }
    } else if (e.key === 'ArrowUp') {
      if (currentSuggestions.length) {
        e.preventDefault();
        activeSuggIdx = (activeSuggIdx - 1 + currentSuggestions.length) % currentSuggestions.length; cancelWarn();
        renderDropdown();
      }
    } else if (e.key === 'Escape') {
      if (!$('needsSearchDropdown').hidden) {
        e.preventDefault();
        e.stopPropagation();
        closeDropdown();
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      const q = inp.value.trim();
      if (!q) return;
      if (!currentSuggestions.length) currentSuggestions = searchCatalog(q, 6);
      const chosen = currentSuggestions[activeSuggIdx] || currentSuggestions[0];
      if (!chosen) { renderDropdown(); return; }
      /* R86 (Nova #5): Enter never adds an out-of-stock or unpriced item silently — one warning, one more Enter adds it, Esc cancels */
      const why = riskyReason(chosen);
      if (why && warnKey !== chosen.key) { warnKey = chosen.key; renderDropdown(); return; }
      warnKey = null; addOrIncrementItem(chosen);
    }
  });
}
if ($('needsSearchClear')) {
  $('needsSearchClear').onclick = () => {
    const inp = $('needsSearchInput');
    if (inp) { inp.value = ''; inp.focus(); }
    $('needsSearchClear').hidden = true;
    closeDropdown();
  };
}
if ($('needsSearchDropdown')) {
  $('needsSearchDropdown').addEventListener('mousedown', e => {
    // prevent input blur before click finishes
    e.preventDefault();
  });
  $('needsSearchDropdown').addEventListener('click', e => {
    if (e.target.closest('[data-sugg-clear]')) { const i0 = $('needsSearchInput'); if (i0) { i0.value = ''; i0.focus(); } if ($('needsSearchClear')) $('needsSearchClear').hidden = true; closeDropdown(); return; }
    if (e.target.closest('[data-warn-no]')) { cancelWarn(); renderDropdown(); const i1 = $('needsSearchInput'); if (i1) i1.focus(); return; }
    if (e.target.closest('[data-warn-add]')) { const c = currentSuggestions.find(x => x.key === warnKey); warnKey = null; if (c) addOrIncrementItem(c); return; }
    const addBtn = e.target.closest('[data-sugg-add]');
    if (addBtn) {
      const idx = Number(addBtn.dataset.suggAdd);
      if (currentSuggestions[idx]) addOrIncrementItem(currentSuggestions[idx]);
      return;
    }
    const opt = e.target.closest('[data-sugg-idx]');
    if (opt) {
      const idx = Number(opt.dataset.suggIdx);
      if (currentSuggestions[idx]) addOrIncrementItem(currentSuggestions[idx]);
    }
  });
}
document.addEventListener('click', e => {
  const sbox = $('needsSearchBox');
  if (sbox && !sbox.contains(e.target) && !$('needsSearchDropdown')?.hidden && !pressInRows && !(e.target.closest && e.target.closest('#rows button, #rows input'))) { /* R84: row buttons act with the list open */
    closeDropdown();
  }
});

// Table / Card row interactions (+, −, delete, offers, show-more)
if ($('rows')) {
  $('rows').addEventListener('click', e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    if (btn.dataset.action === 'show-more') {
      needsRenderLimit += 50;
      renderKeep();
      return;
    }
    const row = btn.closest('tr[data-key]');
    if (!row) return;
    const key = row.dataset.key;
    const item = items.find(i => i.key === key);
    if (!item) return;

    const act = btn.dataset.action;
    if (act === 'qty-inc') {
      item.qty = (Number(item.qty) || 0) + 1;
      item.unallocated = item.qty;
      working.qtyOverrides[key] = item.qty;
      const addRef = working.addedItems.find(a => a.key === key);
      if (addRef) addRef.qty = item.qty;
      saveWorking();
      renderKeep();
    } else if (act === 'qty-dec') {
      const next = (Number(item.qty) || 1) - 1;
      if (next <= 0) {
        removeItemWithUndo(key);
      } else {
        item.qty = next;
        item.unallocated = next;
        working.qtyOverrides[key] = next;
        const addRef = working.addedItems.find(a => a.key === key);
        if (addRef) addRef.qty = next;
        saveWorking();
        renderKeep();
      }
    } else if (act === 'delete') {
      removeItemWithUndo(key);
    } else if (act === 'offers' || act === 'compare') {
      openOffers(item);
    }
  });
}

function qtyReject(item, raw) {
  const t = normSearch(String(raw || '')).trim(), neg = /^-/.test(t) || /^[−–]/.test(String(raw || '').trim());
  const msg = !t ? 'الكمية فاضية — اتحفظت الكمية القديمة (' + fmt(item.qty) + ').' : neg ? 'الكمية ما تبقاش سالب: «' + String(raw).trim() + '» مرفوضة — فضلت ' + fmt(item.qty) + ' علبة لـ «' + item.name + '».' : t === '0' ? 'الكمية صفر مرفوضة — فضلت ' + fmt(item.qty) + ' علبة لـ «' + item.name + '». لو عايز تشيل الصنف اضغط الحذف.' : 'قيمة الكمية «' + String(raw).trim() + '» مش مقبولة (أرقام صحيحة من 1 لـ 9999) — فضلت ' + fmt(item.qty) + ' علبة لـ «' + item.name + '».';
  let lr = $('needsQtyMsg'); if (!lr) { lr = document.createElement('div'); lr.id = 'needsQtyMsg'; lr.className = 'needs-qty-msg'; lr.setAttribute('role', 'alert'); const host = $('needsTableWrap') || document.body; host.insertBefore(lr, host.firstChild); }
  lr.textContent = msg; lr.hidden = false; clearTimeout(lr._t); lr._t = setTimeout(() => { lr.hidden = true; }, 6000);
}
// red-team R9 (cashier / competitor): the quantity can be TYPED (tap the number): 24 boxes were 23 taps on «+». 0 removes the line (with the undo), a bad value keeps the old one.
if ($('rows')) {
  $('rows').addEventListener('click', e => {
    const em = e.target.closest('[data-qty-val]');
    if (!em || em.tagName !== 'EM') return;
    const row = em.closest('tr[data-key]');
    const item = row && items.find(i => i.key === row.dataset.key);
    if (!item) return;
    const inp = document.createElement('input');
    inp.type = 'text'; inp.inputMode = 'numeric'; inp.className = 'needs-step-in'; inp.value = String(item.qty);
    inp.setAttribute('aria-label', 'اكتب الكمية المطلوبة');
    em.replaceWith(inp); inp.focus(); inp.select();
    let done = false;
    const apply = ok => {
      if (done) return; done = true;
      const t = normSearch(inp.value), n = /^\d{1,4}$/.test(t) ? Number(t) : NaN; // digits only: «abc», «-3», «2.5», «99999» keep the old quantity
      if (ok && !(Number.isInteger(n) && n >= 1)) { qtyReject(item, inp.value); renderKeep(); return; } /* R90: a negative / zero / bad value is rejected WITH a message (it was silent) */
      if (ok && Number.isInteger(n) && n >= 0) {
        if (n === 0) { removeItemWithUndo(item.key); return; }
        item.qty = n; item.unallocated = n; working.qtyOverrides[item.key] = n;
        const addRef = working.addedItems.find(a => a.key === item.key);
        if (addRef) addRef.qty = n;
        saveWorking();
      }
      renderKeep();
    };
    inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); apply(true); } else if (ev.key === 'Escape') { ev.preventDefault(); apply(false); } });
    inp.addEventListener('blur', () => apply(true));
  });
}

// Undo button
if ($('needsUndoBtn')) $('needsUndoBtn').onclick = undoLastRemoval;

// Drafts Dialog events
if ($('closeDraftsDialog')) $('closeDraftsDialog').onclick = () => $('draftsDialog').close();
if ($('closeDraftsOk')) $('closeDraftsOk').onclick = () => $('draftsDialog').close();
if ($('draftsList')) {
  $('draftsList').addEventListener('click', async e => {
    const del = e.target.closest('[data-draft-del]');
    if (del) { deleteDraft(Number(del.dataset.draftDel)); return; }
    const mg = e.target.closest('[data-draft-merge]');
    if (mg) { mergeDraft(Number(mg.dataset.draftMerge)); return; }
    const cp = e.target.closest('[data-draft-copy]');
    if (cp) {
      const idx = Number(cp.dataset.draftCopy);
      const d = loadDraftsList()[idx];
      if (!d) return;
      const text = (d.items || []).map((l, i) => `${i + 1}. ${l.name} × ${l.qty}`).join('\n');
      try { await navigator.clipboard.writeText(text); cp.textContent = 'اتنسخت ✓'; setTimeout(() => { cp.textContent = 'نسخ'; }, 1500); } catch {}
    }
  });
}

// Local Draft Preview Dialog events
if ($('closeLocalDraft')) $('closeLocalDraft').onclick = () => $('localDraftDialog').close();
if ($('closeLocalDraftOk')) $('closeLocalDraftOk').onclick = () => $('localDraftDialog').close();
if ($('viewAllDrafts')) $('viewAllDrafts').onclick = () => { $('localDraftDialog').close(); renderDraftsDialog(); $('draftsDialog').showModal(); };
if ($('copyLocalDraft')) {
  $('copyLocalDraft').onclick = async () => {
    try {
      await navigator.clipboard.writeText(lastDraftText);
      if ($('localDraftStatus')) $('localDraftStatus').textContent = 'تم نسخ القائمة بنجاح.';
    } catch {
      if ($('localDraftStatus')) $('localDraftStatus').textContent = 'النسخ غير متاح في المتصفح الحالي.';
    }
  };
}

// Settings & Offers & Session Banner
if ($('openSettings')) $('openSettings').onclick = () => openSettings();
if ($('refreshSellers')) $('refreshSellers').onclick = refreshSellers;
if ($('sellerSearch')) $('sellerSearch').oninput = renderSellers;
if ($('sellersAll')) $('sellersAll').onclick = () => { for (const s of sellers) { if (s.locked) continue; pendingSellerIds.add(String(s.id)); pendingExcludedSellers.delete(String(s.id)); } renderSellers(); };
if ($('sellersNone')) $('sellersNone').onclick = () => { for (const s of sellers) { if (s.locked) continue; pendingSellerIds.delete(String(s.id)); pendingExcludedSellers.add(String(s.id)); } renderSellers(); };
if ($('sellers')) {
  $('sellers').addEventListener('change', e => {
    const id = e.target.dataset.seller;
    if (!id) return;
    if (e.target.checked) { pendingSellerIds.add(id); pendingExcludedSellers.delete(id); }
    else { pendingSellerIds.delete(id); pendingExcludedSellers.add(id); }
    updateExcludedSummary();
  });
}
if ($('saveSettings')) {
  $('saveSettings').onclick = () => {
    for (const s of sellers) {
      if (s.locked) continue;
      const id = String(s.id);
      if (pendingSellerIds.has(id)) pendingExcludedSellers.delete(id);
      else pendingExcludedSellers.add(id);
    }
    prefs.aumetSellers = [...pendingSellerIds];
    prefs.excludedSellers = [...pendingExcludedSellers];
    prefs.suppliers = ['aumet', 'pharmaoverseas'].filter(id => $('supplier-' + id)?.checked);
    prefs.excludedSuppliers = ['aumet', 'pharmaoverseas'].filter(id => !$('supplier-' + id)?.checked);
    persist();
    $('settings').close();
    render();
  };
}
if ($('loadMock')) $('loadMock').onclick = () => { if ($('settings').open) $('settings').close(); loadMockData(); };
if ($('closeOffers')) $('closeOffers').onclick = () => $('offers').close();
if ($('renewSession')) $('renewSession').onclick = () => openSettings();
if ($('dismissSessionBanner')) $('dismissSessionBanner').onclick = hideSessionBanner;

// Close open dialogs on backdrop click
['needsFilterDialog', 'draftsDialog', 'localDraftDialog'].forEach(id => {
  const dlg = $(id);
  if (!dlg) return;
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
});

// Existing supplier cart review / fail-closed reconciliation dialogs (separate from Phase 1 local-only «جهّز طلبية»)
let orderPlan = null, orderSupplier = null, orderInFlight = false, orderPending = false, orderLoad = 0;
const orderKey = id => 'novaPendingSupplierOrder:' + id;
const orderError = code => ({
  'order-cart-empty': 'سلة حسابك عند المورد فارغة. أضف الأصناف للسلة أولًا.',
  'order-extra-sellers': 'سلة أوميت فيها مخازن خارج اختيارك؛ راجعها في أوميت أو عدّل اختيارات المخازن.',
  'order-cart-needs-review': 'المورد طلب مراجعة بعض الأصناف؛ راجع سلة حسابك عنده.',
  'order-minimum-not-met': 'إجمالي أحد المخازن أقل من الحد الأدنى للطلب.',
  'order-seller-unavailable': 'أحد المخازن غير متاح للتنفيذ حاليًا.',
  'order-cart-changed': 'السلة أو السعر أو الدفع اتغير بعد المراجعة؛ أغلق النافذة واقرأ السلة من جديد.',
  'cart-plan-expired': 'انتهت مدة المراجعة؛ أغلق النافذة واقرأ السلة من جديد.',
  'cart-session-changed': 'جلسة المورد اتجددت؛ أغلق النافذة واقرأ السلة من جديد.',
  'cart-account-busy': 'هناك عملية سابقة غير محسومة لهذا المورد؛ راجع نتيجتها قبل طلب جديد.',
  'cart-operation-pending': 'هذه العملية سبق إرسالها؛ استخدم التحقق من النتيجة، ولا تنشئ طلبًا جديدًا.',
  'cart-journal-unavailable': 'سجل التنفيذ غير متاح؛ لم يُرسل الطلب.',
  'order-not-started': 'الطلب لم يبدأ؛ يمكنك إغلاق النافذة وقراءة السلة من جديد.'
})[code] || 'تعذّر تأكيد النتيجة. راجع طلبات حسابك عند المورد؛ لن نعيد إرسال طلب الشراء تلقائيًا.';
function orderView(cart) {
  return `<h3>${esc(supplierName(cart.supplierId))}</h3><p>السلة: ${esc(cart.cartId)}</p><ul>${cart.lines.map(l => `<li>${esc(l.name)} — ${fmt(l.quantity)} × ${fmt(l.unitPrice)} = ${fmt(l.total)} ${esc(cart.currency)} ${l.seller ? ' · ' + esc(l.seller) : ''}</li>`).join('')}</ul><p>الإجمالي النهائي: <strong>${fmt(cart.total)} ${esc(cart.currency)}</strong></p><p>الضريبة: ${fmt(cart.tax)} · الخصم: ${fmt(cart.discount)}</p><p>طريقة الدفع المسجلة: ${esc(cart.payment)}</p><p>التوصيل: ${esc(cart.delivery)}</p>`;
}
function orderControls() {
  if (!$('submitSupplierOrder')) return;
  $('submitSupplierOrder').disabled = orderInFlight || orderPending || !orderPlan || !$('orderConfirmed').checked || (orderSupplier === 'pharmaoverseas' && !$('orderTerms').checked);
  $('closeOrder').disabled = orderInFlight;
  $('checkSupplierOrder').disabled = orderInFlight;
  $('orderConfirmed').disabled = orderInFlight || orderPending;
  $('orderTerms').disabled = orderInFlight || orderPending;
}
async function openOrder(supplier) {
  if (busy || orderInFlight || !$('orderDialog')) return;
  const loading = ++orderLoad;
  orderSupplier = supplier; orderPlan = null; orderPending = false;
  $('orderConfirmed').checked = false; $('orderTerms').checked = false;
  $('orderTermsLabel').hidden = supplier !== 'pharmaoverseas';
  $('checkSupplierOrder').hidden = true;
  $('orderCart').textContent = 'جارٍ قراءة السلة الفعلية…';
  $('orderStatus').textContent = '';
  $('orderTitle').textContent = 'مراجعة طلب ' + supplierName(supplier);
  $('orderDialog').showModal();
  orderControls();
  try {
    const saved = JSON.parse(localStorage.getItem(orderKey(supplier)) || 'null');
    if (saved) {
      orderPlan = saved.plan; orderPending = true;
      $('orderCart').innerHTML = orderView(saved.cart);
      $('checkSupplierOrder').hidden = false;
      $('orderStatus').textContent = 'هناك محاولة تنفيذ سابقة. سنقرأ نتيجتها فقط؛ لن نرسل طلب شراء جديدًا.';
    } else {
      const result = await provider().previewSupplierOrder(supplier, prefs.aumetSellers);
      if (loading !== orderLoad) return;
      if (!result.ok) throw new Error(result.error);
      orderPlan = result;
      $('orderCart').innerHTML = orderView(result.cart);
    }
  } catch (e) {
    if (loading !== orderLoad) return;
    $('orderCart').textContent = '';
    $('orderStatus').textContent = orderError(e.message);
  } finally { orderControls(); }
}
function orderReceipt(result) {
  const ids = (result.orderIds || []).map(String).join('، ');
  if (result.ok && result.state === 'verified') {
    localStorage.removeItem(orderKey(orderSupplier));
    orderPlan = null; orderPending = false;
    $('checkSupplierOrder').hidden = true;
    $('orderStatus').textContent = `تم تنفيذ الطلب والتحقق منه عند ${supplierName(orderSupplier)}. رقم الطلب: ${ids}. الإجمالي ${fmt(result.total)} ${result.currency}.`;
  } else {
    $('orderStatus').textContent = `${orderError(result.error)}${ids ? ' أرقام مستلمة تحتاج تحقق: ' + ids : ''}`;
    $('checkSupplierOrder').hidden = false;
  }
}
function fillSupplierCarts() {
  const groups = groupCart(items), lang = localStorage.getItem('nova-rx-language'), S = window.NovaSupplierStatus;
  for (const id of ['aumet', 'pharmaoverseas']) {
    const c = document.querySelector('#scCards [data-sc="' + id + '"]');
    if (!c) continue;
    const gs = groups.filter(g => g.supplierId === id), n = gs.reduce((s, g) => s + g.lines.length, 0), b = gs.reduce((s, g) => s + g.lines.reduce((t, l) => t + (Number(l.qty) || 0), 0), 0), t = gs.reduce((s, g) => s + (Number(g.total) || 0), 0);
    c.querySelector('[data-sc-stats]').innerHTML = n ? `<div><b>${fmt(n)} صنف</b><small>في التوزيع</small></div><div><b>${fmt(b)}</b><small>علبة</small></div><div><b>${fmt(t)}</b><small>ج.م</small></div>` : '<p>مفيش أصناف متوزعة عليه دلوقتي.</p>';
    let pending = false; try { pending = !!localStorage.getItem(orderKey(id)); } catch {}
    const on = prefs.suppliers.includes(id) && !prefs.excludedSuppliers.includes(id), tag = c.querySelector('[data-sc-tag]');
    const tg = pending ? ['pending', 'طلب مستني تحقق'] : on ? ['on', 'مختار'] : ['off', 'مش مختار'];
    tag.hidden = false; tag.dataset.state = tg[0]; tag.textContent = tg[1];
    c.dataset.empty = n ? '0' : '1';
    const cn = c.querySelector('[data-sc-conn]'); cn.dataset.state = ''; cn.textContent = mockScenario ? 'بيانات تجريبية' : 'جارٍ فحص الاتصال…';
  }
  if (mockScenario || !provider()) return;
  provider().listSuppliers().then(list => {
    for (const id of ['aumet', 'pharmaoverseas']) {
      const s = (list || []).find(x => x.id === id) || { id, state: 'unknown' }, k = S ? S.classify(s) : 'unknown', cn = document.querySelector('#scCards [data-sc="' + id + '"] [data-sc-conn]');
      if (cn) { cn.dataset.state = k; cn.textContent = S ? S.label(k, lang) : 'غير معروف'; }
    }
  }).catch(() => { document.querySelectorAll('#scCards [data-sc-conn]').forEach(cn => { cn.dataset.state = 'unknown'; cn.textContent = 'تعذر فحص الاتصال'; }); });
}
if ($('openSupplierCarts')) $('openSupplierCarts').onclick = () => { if ($('draftsDialog')?.open) $('draftsDialog').close(); fillSupplierCarts(); $('supplierCarts').showModal(); };
if ($('closeSupplierCarts')) $('closeSupplierCarts').onclick = () => $('supplierCarts').close();
document.querySelectorAll('[data-review-order]').forEach(b => b.onclick = () => openOrder(b.dataset.reviewOrder));
if ($('closeOrder')) $('closeOrder').onclick = () => { if (!orderInFlight) { orderLoad++; orderPlan = null; $('orderDialog').close(); } };
if ($('orderDialog')) $('orderDialog').addEventListener('cancel', e => { if (orderInFlight) e.preventDefault(); else { orderLoad++; orderPlan = null; } });
if ($('orderConfirmed')) $('orderConfirmed').onchange = orderControls;
if ($('orderTerms')) $('orderTerms').onchange = orderControls;
if ($('submitSupplierOrder')) {
  $('submitSupplierOrder').onclick = async () => {
    if ($('submitSupplierOrder').disabled || !orderPlan || orderPending) return;
    if (!dashboardPin && !PINLESS) { // q17 C: sending a real order is the only step that still needs the dashboard PIN
      orderInFlight = true; orderControls();
      let ok = false; try { ok = await sendPinOk(); } finally { orderInFlight = false; orderControls(); }
      if (!ok) return;
    }
    orderInFlight = true; orderControls();
    try {
      localStorage.setItem(orderKey(orderSupplier), JSON.stringify({ plan: orderPlan, cart: orderPlan.cart }));
      orderPending = true;
      $('orderStatus').textContent = 'جارٍ إرسال الطلب والتحقق من رقم المورد…';
      orderReceipt(await provider().applySupplierOrder({ plan: orderPlan.plan, signature: orderPlan.signature, confirmed: true, termsAccepted: $('orderTerms').checked }));
    } catch (e) {
      if (['cart-plan-expired', 'order-cart-changed', 'cart-session-changed', 'order-confirmation-required', 'order-terms-required', 'order-cart-empty', 'order-minimum-not-met', 'order-extra-sellers'].includes(e.message)) {
        localStorage.removeItem(orderKey(orderSupplier)); orderPending = false; orderPlan = null;
      }
      $('orderStatus').textContent = orderError(e.message);
      $('checkSupplierOrder').hidden = !orderPending;
    } finally { orderInFlight = false; orderControls(); }
  };
}
// q17 C: PIN step inside the order dialog (only for sending). Verified against the stock source (200 = right PIN),
// then kept in sessionStorage like PERF-05.
async function sendPinOk() {
  if (dashboardPin || PINLESS) return true;
  let row = $('orderPinRow');
  const input = () => $('orderPin');
  if (!row) {
    row = document.createElement('div'); row.id = 'orderPinRow'; row.className = 'order-pin-row';
    row.innerHTML = '<label for="orderPin">اكتب رمز فتح النواقص (من المدير) علشان ترسل الطلب</label><input id="orderPin" class="needs-pin-input" type="password" inputmode="numeric" autocomplete="off" placeholder="• • • •"><small id="orderPinHint" role="status"></small>';
    const btn = $('submitSupplierOrder'); btn.parentNode.insertBefore(row, btn);
    input().addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('submitSupplierOrder').click(); } });
  }
  const v = (input().value || '').trim();
  if (!v) { $('orderPinHint').textContent = 'محتاج رمز فتح النواقص (من المدير) قبل الإرسال.'; input().focus(); return false; }
  $('orderPinHint').textContent = 'جارٍ التأكد من الرقم…';
  try {
    const r = await fetchStock(v, false);
    if (!r || !r.ok) throw new Error((r && r.error) || 'source-auth-required');
    dashboardPin = v; setSessionPin(v); input().value = ''; row.remove();
    return true;
  } catch (e) {
    $('orderPinHint').textContent = e.message === 'source-auth-required' ? 'الرقم غير صحيح، جرّب مرة أخرى.' : 'تعذر التأكد من الرقم؛ أعد المحاولة.';
    input().select(); return false;
  }
}
if ($('checkSupplierOrder')) {
  $('checkSupplierOrder').onclick = async () => {
    if (orderInFlight || !orderPlan) return;
    orderInFlight = true; orderControls();
    try {
      const r = await provider().supplierOrderStatus({ plan: orderPlan.plan, signature: orderPlan.signature });
      if (r.state === 'not-started' || r.state === 'failed') {
        localStorage.removeItem(orderKey(orderSupplier)); orderPending = false; orderPlan = null;
        $('checkSupplierOrder').hidden = true; $('orderStatus').textContent = orderError('order-not-started');
      } else orderReceipt(r);
    } catch (e) { $('orderStatus').textContent = orderError(e.message); }
    finally { orderInFlight = false; orderControls(); }
  };
}

// Page-scoped keyboard shortcuts (ONLY on /purchases, NEVER on the sale screen)
document.addEventListener('keydown', e => {
  if (activeTab !== 'needs') return;
  if (e.key === 'Escape') {
    if ($('needsSearchDropdown') && !$('needsSearchDropdown').hidden) {
      e.preventDefault();
      closeDropdown();
    }
    return;
  }
  if (needPin || loadingStock) return;
  if (document.querySelector('dialog[open]')) return;

  if (e.key === 'F2') {
    e.preventDefault();
    const inp = $('needsSearchInput');
    if (inp) { inp.focus(); inp.select(); }
    return;
  }
  if (e.key === 'Enter') {
    const t = e.target;
    const tag = (t && t.tagName ? t.tagName : '').toLowerCase();
    const inControl = ['input', 'textarea', 'select', 'button', 'a', 'summary'].includes(tag) || Boolean(t && t.isContentEditable);
    if (!inControl && $('needsSearchDropdown')?.hidden) {
      e.preventDefault();
      prepareLocalOrder();
    }
  }
});

// Keep active tab scrolled into view on mobile topbar
(function () {
  try {
    const a = window.parent === window && document.querySelector('.nova-topbar nav [aria-current]'); // UX2 1212: inside the app frame this scrolled the app's own bar up
    if (a && a.scrollIntoView) a.scrollIntoView({ inline: 'center', block: 'nearest' });
  } catch {}
})();

// Boot
window.__purReady = true; // UX2 1212: the page's boot check knows the module ran
syncFilterUI();
updateDraftsCountUI();
showTab(tabFromHash(location.hash), { push: false });
loadStock(true);
checkSessions();
