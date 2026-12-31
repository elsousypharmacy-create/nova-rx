import { readDays, buildNeeds, distribute, filterOffers, offerKey, groupCart, numberOrNull, createOfferSearch, expiredSessionMessage, compareSplitModes, applyManualSplit, createMockPurchasingScenario } from './purchases-core.js';

const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NOSUP_NAME = /^\s*(?:—|–|-|بدون مورد.*|من غير مورد.*|لسه من غير مورد.*|مورد غير (?:محدد|معروف|معين)|غير محدد|no supplier|unassigned)\s*$/i; /* R107 (Nova 3/6): «no supplier» is a state of a line, never a supplier — it has no card, no account, no action anywhere */
const isNoSupName = n => NOSUP_NAME.test(String(n == null ? '' : n));
const PREVIEW_HOST = /^nova-rx-fb\d+\.elsousypharmacy\.workers\.dev$/.test(location.hostname);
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
    if (Array.isArray(receipts)) for (const rc of receipts) if (rc && !rc.cancelled && !rc.pending && Array.isArray(rc.lines)) for (const rl of rc.lines) if (rl) recordMeta(String(rl.key || rl.code || ''), rl.name, rl.price);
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

let working = { removedKeys: [], addedItems: [], qtyOverrides: {}, econ: {}, orderDisc: 0, editingId: '' };
function loadWorking() {
  try {
    const w = JSON.parse(localStorage.getItem(WORKING_KEY) || 'null');
    if (w && typeof w === 'object') {
      working = {
        removedKeys: Array.isArray(w.removedKeys) ? w.removedKeys.map(String) : [],
        addedItems: Array.isArray(w.addedItems) ? w.addedItems.filter(x => x && x.key) : [],
        qtyOverrides: w.qtyOverrides && typeof w.qtyOverrides === 'object' ? w.qtyOverrides : {},
        econ: w.econ && typeof w.econ === 'object' ? w.econ : {},
        orderDisc: Math.min(100, Math.max(0, Number(w.orderDisc) || 0)),
        editingId: typeof w.editingId === 'string' ? w.editingId : ''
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
let lastDraftObj = null;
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

let statusT = 0;
function status(text, error = false) { /* R111 (fan-boy 1): an error floats (fixed, over the page — it never pushes the screen) and goes away by itself */
  const dlg = $('settings');
  if (dlg && dlg.open && error && text) { /* R117 (Nova 4): while the suppliers window is open the warning lives INSIDE it (one calm line above the save button) — a floating toast over the page edge covered the window's bottom */
    let n = $('qsInlineStatus'); if (!n) { n = document.createElement('p'); n.id = 'qsInlineStatus'; n.className = 'qs-inline-status'; n.setAttribute('role', 'status'); const act = dlg.querySelector('.dialog-actions'); if (act) act.before(n); else dlg.appendChild(n); }
    n.textContent = text; n.hidden = false; clearTimeout(statusT); statusT = setTimeout(() => { n.hidden = true; }, 9000); return;
  }
  const el = $('status');
  if (!el) return;
  el.textContent = text || '';
  el.classList.toggle('warning', !!error);
  clearTimeout(statusT);
  if (error && text) statusT = setTimeout(() => { if (el.textContent === text) { el.textContent = ''; el.classList.remove('warning'); } }, 9000);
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
  return d.toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit' });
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

function shellBadge() {
  try {
    const b = document.querySelector('[data-shell-cnt]'); if (!b) return;
    let a = []; try { a = JSON.parse(localStorage.getItem('nova.purchase.orders') || '[]'); } catch { a = []; }
    const live = (Array.isArray(a) ? a : []).filter(p => p && Array.isArray(p.lines) && ['sent', 'accepted', 'partial'].includes(p.state)), n = testHide(live, 'po').shown.length;
    b.hidden = !n; b.textContent = n ? fmt(n) : ''; const btn = b.closest('button'); if (btn) btn.setAttribute('aria-label', n ? `استلام — ${fmt(n)} طلبية مستنية` : 'استلام');
  } catch { /* badge is cosmetic */ }
}
function testHide(list, kind) { /* R102 (Nova): test records stay out of every face unless «إظهار الاختبار» is on; returns the kept list + how many were left out. R103: also {bar} = the real codes + counts for the exclusion line (it stays on screen, with a way back, while the switch is ON) */ const I = INTEL(); if (!I || !I.hideTest) return { shown: list, hidden: 0, bar: { on: false, total: 0, hidden: 0, shown: 0, codes: [], text: '' } }; const isT = kind === 'draft' ? I.isTestDraft : kind === 'supplier' ? I.isTestSupplier : I.isTestReceipt; const r = I.hideTest(list, isT); r.bar = I.testBar(list, kind === 'supplier' ? 'supplier' : kind, isT); return r; }
function testLineHtml(bar, what) { /* R103 (Nova): «⚠ 3 مسودة اختبار مستبعدة: R99-TEST، R94-TEST» + [إظهار الاختبار]; once it is ON the line stays: «✓ ظاهر 3 …» + [إخفاء الاختبار] — the switch is reversible from the SAME place */
  if (typeof bar === 'number') bar = { on: false, hidden: bar, shown: 0, total: bar, text: '' };
  if (!bar) return '';
  if (bar.on) return `<p class="needs-testline on" data-testline data-testline-on role="status">✓ الاختبار ظاهر دلوقتي — ${bar.total ? fmt(bar.total) + ' ' + what + ' اختبار' + '' : 'مفيش ' + what + ' اختبار هنا'} <button type="button" class="secondary" data-show-test="0">إخفاء الاختبار</button></p>`;
  return bar.hidden > 0 ? `<p class="needs-testline" data-testline role="status">${fmt(bar.hidden)} ${what} اختبار مستبعد <button type="button" class="secondary" data-show-test="1">إظهار الاختبار</button></p>` : '';
}
function applyShowTest(on) { /* R102: ONE switch for every face; the receive frame hears it through the storage event */
  const I = INTEL(); if (!I || !I.setShowTest) return; I.setShowTest(!!on);
  const cb = $('purShowTest'); if (cb) cb.checked = !!on;
  try { updateDraftsCountUI(); if ($('draftsDialog') && $('draftsDialog').open) renderDraftsDialog(); } catch { /* views redraw on next open */ }
  try { renderSupplierMoney(); } catch { /* optional */ }
  try { if (window.__purHistoryCtrl) window.__purHistoryCtrl.refresh(); } catch { /* optional */ }
  try { const rf = $('receiveFrame'); if (rf && rf.contentWindow) rf.contentWindow.dispatchEvent(new StorageEvent('storage', { key: 'novaShowTestV1' })); } catch { /* receive frame not open */ }
}
window.__novaApplyShowTest = () => { const I = INTEL(); applyShowTest(!!(I && I.showTest())); }; /* R103: the history / receive faces flip the ONE switch, then every other face redraws from it */
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-show-test]'); if (b) applyShowTest(b.getAttribute('data-show-test') !== '0'); });
function updateDraftsCountUI() {
  const n = testHide(loadDraftsList(), 'draft').shown.length;
  if ($('tileDraftsCount')) $('tileDraftsCount').textContent = n ? `${fmt(n)} محفوظة` : '0 محفوظة';
  try { paintBelow(); } catch { /* the panels are secondary */ }
}
/* R113 (Nova 1): under the table, two panels from data that already exists — the current order's total per supplier, and the saved drafts (count, value, open) */
function draftFacts(d) { /* R116: ONE source for a draft's numbers — the panel and the drafts window show the same count, boxes and cost */
  const cnt = Array.isArray(d.items) ? d.items.length : (d.itemCount ?? 0), una = dUna(d), dv = una.length ? recalcDraft({ ...d, items: d.items }) : d;
  const lineBoxes = l => (Number(l && l.qty) || 0) + Math.max(0, Math.floor(Number(l && l.bonus) || 0));
  const qty0 = dv.totalQty ?? (Array.isArray(d.items) ? d.items.reduce((t, x) => t + lineBoxes(x), 0) : 0), outQty = una.reduce((t, l) => t + lineBoxes(l), 0), boxes = qty0 > 0 ? qty0 : outQty;
  const est = d.version >= 2 ? numberOrNull(dv.estimatedTotal) : null, gross = d.version >= 2 ? numberOrNull(dv.grossTotal) : null;
  const decl = (() => { try { const I = INTEL(), a = (d.items || []).filter(l => l && Number(l.price) > 0), t = I && a.length ? I.orderNet(a, d.orderDiscPct) : null; return { n: a.length, net: t ? t.net : 0 }; } catch { return { n: 0, net: 0 }; } })();
  const money = est && est > 0 ? (gross && gross > est + 0.004 ? `صافي ${fmtMoney(est)} ج.م (قبل الخصم ${fmtMoney(gross)})` : `${fmtMoney(est)} ج.م`) : (una.length && decl.n ? `${fmtMoney(decl.net)} ج.م بالأسعار المعلنة (غير نهائي)` : 'تكلفة غير معروفة');
  return { cnt, boxes, money, moneyShort: est && est > 0 ? `${fmtMoney(est)} ج.م` : (una.length && decl.n ? `${fmtMoney(decl.net)} ج.م` : 'تكلفة غير معروفة') };
}
function paintBelow() {
  const box = $('needsBelow'); if (!box) return;
  const active = items.filter(i => !i.issue && Number(i.qty) > 0), list = loadDraftsList(), shown = testHide(list, 'draft').shown;
  const NP = active.length ? netPicture(active) : null, eco = active.length ? hasEcon(active) : false;
  const sups = NP ? [...NP.by.entries()].filter(([k]) => k !== '—') : [];
  const boxN = sups.reduce((t, [, g]) => t + g.b, 0);
  /* R115 (Nova 1+6): ONE row under the rail and the table, top-aligned: drafts (the only drafts door) + the order by supplier. Counters live in the strip only — this panel says WHICH items go to which supplier (names), money/share only with 2+ suppliers. */
  /* R116 (Nova 1+5): the supplier panel shows each supplier's SHARE (a bar + %) — never the table rows again; money only with 2+ suppliers. Both panels stretch to one height; the content inside is cards/bars that fill it, never empty white. */
  const pA = sups.length ? `<section class="nb-p nb-sup" data-pnl-sup><h3>الطلبية حسب المورد</h3><ul>${sups.map(([k, g]) => { const pct = boxN > 0 ? Math.round(g.b / boxN * 100) : 0; return `<li><b dir="auto">${esc(k)}</b><span class="nb-bar" role="img" aria-label="${fmt(pct)}% من الطلبية"><i style="width:${Math.max(4, pct)}%"></i></span><em>${fmt(pct)}% من الطلبية${sups.length > 1 ? ' · ' + (g.c > 0 ? fmtMoney(g.c) + ' ج.م' + (eco ? ' صافي' : '') : 'تكلفة غير معروفة') : ''}</em></li>`; }).join('')}</ul></section>` : '';
  const rowsD = list.map((d, idx) => [d, idx]).filter(([d]) => shown.includes(d)).slice(0, 3);
  const pB = `<section class="nb-p nb-dr" data-pnl-drafts><h3><span>مسودات جاهزة <small>(${fmt(shown.length)})</small></span><button type="button" class="nb-all" data-pnl-all>كل المسودات والسلال</button></h3>${rowsD.length ? `<ul>${rowsD.map(([d, idx]) => { const f = draftFacts(d); return `<li><b>مسودة ${dno(list.length - idx)}</b><span>${fmt(f.cnt)} ${f.cnt === 1 ? 'صنف' : 'أصناف'} · ${fmt(f.boxes)} علبة</span><em>${f.moneyShort}</em><button type="button" class="secondary" data-pnl-draft="${idx}">افتح</button></li>`; }).join('')}</ul>${shown.length > rowsD.length ? `<p class="nb-more">و ${fmt(shown.length - rowsD.length)} مسودة كمان في «كل المسودات»</p>` : ''}` : '<p class="nb-none">مفيش مسودات محفوظة</p>'}</section>`;
  box.innerHTML = pB + pA; box.hidden = false;
}

window.__purPaintBelow = paintBelow; /* tests only */
document.addEventListener('click', e => { const all = e.target.closest && e.target.closest('[data-pnl-all]'); if (all) { renderDraftsDialog(); try { $('draftsDialog').showModal(); } catch { /* open */ } return; } const b = e.target.closest && e.target.closest('[data-pnl-draft]'); if (!b) return; const idx = b.dataset.pnlDraft; renderDraftsDialog(); try { $('draftsDialog').showModal(); } catch { /* open */ } requestAnimationFrame(() => { const c = document.querySelector('#draftsDialog [data-draft-idx="' + idx + '"]'); if (c) { try { c.scrollIntoView({ block: 'nearest' }); } catch { /* scroll only */ } c.classList.add('flash'); setTimeout(() => c.classList.remove('flash'), 1600); } }); });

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
  return fmt(rounded); /* R112: the unit is in the column header («بيتباع / أسبوع») — the cell is just the number, so it can never overflow into the supplier button */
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

function itemSupplierLabel(item) { const v = itemSupplierLabelRaw(item); return isNoSupName(v) || pendSupOf(item) ? '—' : v; }
function pendSupOf(item) { /* R108 (Nova 3): a supplier CHOSEN for a line while that supplier has no known price for it (no purchase, no manual price, no live offer, no typed approved price) — the line stays outside the total / draft / message until a price is recorded; no order ever leaves with an unknown price */
  const pk = supplierPicks()[item.key]; if (!pk || isNoSupName(pk)) return ''; if (item.allocations && item.allocations[0]) return '';
  const mr = manualCostRec(item); if (mr && mr.src !== 'receive') return '';
  return localRows(item).some(r => r.supplier === pk && r.price > 0) ? '' : pk;
} /* R107: a stored «no supplier» wording is never a supplier name */
function itemSupplierLabelRaw(item) {
  const alloc = item.allocations?.[0];
  if (alloc?.offer) return alloc.offer.sellerName || supplierName(alloc.offer.supplierId);
  const pk = supplierPicks()[item.key]; if (pk) return pk; /* R97: the supplier the cashier chose in «قارن» */
  if (item.cheapestSupplier) return String(item.cheapestSupplier);
  if (item.supplierName) return String(item.supplierName);
  if (item.supplierId) return supplierName(item.supplierId);
  const cr = chosenRow(item); if (cr && cr.supplier) return cr.supplier; /* R97: the cheapest supplier we KNOW from the saved receipts */
  return '—';
}

/* R69 (Nova): the suggested quantity is always shown with its own formula (balance / minimum / weekly sales) — never a bare number */
/* ---- R97 (competitor member #4): order economics — discount %, bonus boxes, effective price, order discount, net ---- */
function lineEcon(item) { const I = INTEL(); const p = itemPriceNumber(item); return I ? I.lineNet({ price: p === null ? 0 : p, qty: item.qty, discPct: item.discPct, bonus: item.bonus }) : { gross: 0, paid: 0, boxes: Number(item.qty) || 0, eff: null, known: false }; }
function orderTotals(active) { const I = INTEL(); const lines = active.map(i => { const p = itemPriceNumber(i); return { price: p === null ? 0 : p, qty: i.qty, discPct: i.discPct, bonus: i.bonus }; }); return I ? I.orderNet(lines, working.orderDisc) : { gross: 0, afterLine: 0, orderDisc: 0, orderDiscPct: 0, net: 0, unknown: 0 }; }
/* R98: ONE net picture of the order — boxes (bought + free), money per supplier after the line discount AND the order discount, and the total — so the tiles, the supplier split and the strip can never disagree */
function netPicture(active) {
  const I = INTEL(), od = Math.min(100, Math.max(0, Number(working.orderDisc) || 0)), by = new Map();
  let boxes = 0, bonus = 0, gross = 0, unk = 0;
  active.forEach(i => {
    const p = itemPriceNumber(i), n = I ? I.lineNet({ price: p === null ? 0 : p, qty: i.qty, discPct: i.discPct, bonus: i.bonus }) : { gross: 0, paid: 0, boxes: Number(i.qty) || 0, known: false };
    const q = Number(i.qty) || 0, b = Math.max(0, Math.floor(Number(i.bonus) || 0));
    const k = itemSupplierLabel(i), g = by.get(k) || { n: 0, b: 0, c: 0, names: [] };
    boxes += q + b; bonus += b; if (k !== '—') { if (!n.known) unk++; else gross += n.gross; } else g.names.push(i.name); /* R106 (Nova 3): a line with NO supplier is never part of the money total — it is reported apart */
    g.n += 1; g.b += q + b; if (n.known) g.c += n.paid; by.set(k, g);
  });
  let net = 0, una = { n: 0, b: 0, c: 0, names: [] }; by.forEach((g, k) => { g.c = Math.round(g.c * (1 - od / 100) * 100) / 100; if (k === '—') una = g; else net += g.c; });
  return { by, boxes, bonus, gross: Math.round(gross * 100) / 100, net: Math.round(net * 100) / 100, od, unk, una };
}
function hasEcon(active) { return !!(working.orderDisc > 0 || active.some(i => (Number(i.discPct) || 0) > 0 || (Number(i.bonus) || 0) > 0)); }
function econHtml(item) { /* R111: two bare boxes (discount %, bonus boxes) — the column header names them; the effective price shows ONCE, in the price cell */
  const d = Number(item.discPct) || 0, b = Number(item.bonus) || 0, nm = esc(dn(item.name));
  return `<div class="needs-econ" data-econ><label class="ef"><span class="ef-l">خصم %</span><input type="number" inputmode="decimal" min="0" max="100" step="0.5" data-econ-d value="${d > 0 ? d : 0}" aria-label="خصم % على ${nm}" title="خصم % على الصنف"></label><label class="ef"><span class="ef-l">بونص</span><input type="number" inputmode="numeric" min="0" step="1" data-econ-b value="${b > 0 ? b : 0}" aria-label="علب بونص مجانية لصنف ${nm}" title="علب بونص مجانية"></label></div>`; /* R113 (Nova 8): the label is visible inside the field, never only a column title */
}
function setEcon(key, d, b) {
  const dd = Math.min(100, Math.max(0, Number(d) || 0)), bb = Math.max(0, Math.floor(Number(b) || 0));
  if (dd > 0 || bb > 0) working.econ[key] = { d: dd, b: bb }; else delete working.econ[key];
  saveWorking();
  const it = items.find(i => i.key === key); if (it) { it.discPct = dd; it.bonus = bb; }
}
function formulaTitle(item) { /* R112: the suggestion arithmetic repeats the columns (balance, weekly sale) — it lives in a tooltip, not in a line under the name */
  const stk = numberOrNull(item.stock), tg = numberOrNull(item.target); if (stk === null || tg === null || !item.suggested) return '';
  const sg = Math.max(0, Math.ceil(tg - stk - 1e-9)); return `الاقتراح ${fmt(sg)} = المستهدف ${fmt(tg)} − الرصيد ${fmt(stk)}`;
}
function formulaLine(item) { /* R112 (Nova): no explanation line in the rows — only a small mark when the quantity was REALLY changed by hand from the suggestion */
  const stk = numberOrNull(item.stock), q = Number(item.qty) || 0, tg = numberOrNull(item.target);
  if (stk === null || tg === null || !item.suggested) return '';
  const sg = Math.max(0, Math.ceil(tg - stk - 1e-9));
  return Number(q) !== sg ? `<small class="needs-edited" data-edited title="الاقتراح ${fmt(sg)} علبة">معدّلة يدويًا (الاقتراح ${fmt(sg)})</small>` : '';
}
window.__purFormulaLine = formulaLine; /* tests only */
function manualCostRec(item) { /* R92: the catalog purchase price entered from the order row (fresh approval, logged before/after) — it IS the item's purchase price from then on, in the rows, the search and the drafts */
  try { const raw = localStorage.getItem('nova-rx-purchase-cost-v1') || '{}'; if (mcC.raw !== raw) mcC = { raw, m: JSON.parse(raw) || {} }; const m = mcC.m; const r = m[item.key] || m[item.code] || m[item.id]; return r && Number(r.cost) > 0 ? r : null; } catch { mcC = { raw: null, m: {} }; return null; } /* R110: parsed once per saved text, not once per catalogue line */
}
let mcC = { raw: null, m: {} };
function manualCost(item) { const r = manualCostRec(item); return r ? Number(r.cost) : null; }
/* R107 (Nova 1/4): ONE price model for the whole screen. The price an order line uses, where it comes from and how it is labelled are decided HERE and nowhere else (row, note, recap, compare, drafts all read it) */
const SRC_LABEL = { offer: 'من عرض حي', approved: 'سعر معتمد مكتوب', purchase: 'آخر شراء', cheapest: 'الأرخص المعروف', supplier: 'آخر سعر من المورد', quick: 'سعر يدوي', catalog: 'سعر كتالوج (مش سعر شراء)' };
const PCT_HI = 'من الأغلى'; /* R108: ONE basis for every percent between two prices on this screen = the difference ÷ the HIGHER of the two */
function latestRow(item) { const rows = localRows(item).filter(r => r.supplier && !r.manual); return rows.reduce((a, r) => (!a || (r.ts || 0) > (a.ts || 0) ? r : a), null); } /* the newest REAL purchase across suppliers (a typed manual price is not a purchase) */
function priceInfo(item) {
  const alloc = item.allocations?.[0];
  if (alloc && numberOrNull(alloc.price) !== null) return { price: numberOrNull(alloc.price), src: 'offer', rec: null, row: null };
  const mr = manualCostRec(item), cr = chosenRow(item);
  if (mr && mr.src !== 'receive') return { price: Number(mr.cost), src: 'approved', rec: mr, row: cr }; /* typed on purpose: it stays, labelled «سعر معتمد مكتوب», the real purchases are shown beside it */
  if (cr) { const lt = cr.manual ? null : latestRow(item), old = !!(lt && lt !== cr && (lt.ts || 0) > (cr.ts || 0)); return { price: cr.price, src: cr.manual ? 'quick' : !old ? 'purchase' : (INTEL().cheapest(localRows(item)) === cr ? 'cheapest' : 'supplier'), rec: null, row: cr, latest: old ? lt : null }; } /* a receipt-approved catalogue cost never beats the real purchase the line is ordered under */
  if (mr) return { price: Number(mr.cost), src: 'catalog', rec: mr, row: null }; /* the catalogue cost moved by a receipt nobody can see here (a hidden test invoice) is still only a catalogue figure */
  const c = numberOrNull(item.purchasePrice ?? item.cost);
  return c !== null ? { price: c, src: 'catalog', rec: null, row: null } : { price: null, src: null, rec: null, row: null };
}
function priceSrc(item) { return priceInfo(item).src; }
function itemPriceNumber(item) { return priceInfo(item).price; } /* R69: the selling price is never used as a purchase cost */
function bestInfo(item) { /* the cheapest KNOWN supplier price against the next one, and where the line stands against it (money per box, percent, whole line) */
  const rows = localRows(item).filter(r => r.supplier); if (rows.length < 2) return null;
  const best = rows[0], next = rows[1], d = lcR2(next.price - best.price), pct = next.price > 0 ? Math.round(d / next.price * 1000) / 10 : 0 /* next ≥ best → ÷ the higher */, q = Number(item.qty) || 0, pk = supplierPicks()[item.key], cr = chosenRow(item), cs = (pk || (cr && cr.supplier)) || '';
  const mine = rows.find(r => r.supplier === cs) || null, up = mine && mine.price > best.price ? lcR2(mine.price - best.price) : 0;
  return { best, next, d, pct, q, line: lcR2(d * q), cs, mine, up, upPct: up > 0 && mine.price > 0 ? Math.round(up / mine.price * 1000) / 10 : 0 };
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
  try { updateEditBanner(); } catch { /* cosmetic */ }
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

    finalList.forEach(it => { const e = working.econ[it.key]; it.discPct = e ? Math.min(100, Math.max(0, Number(e.d) || 0)) : 0; it.bonus = e ? Math.max(0, Math.floor(Number(e.b) || 0)) : 0; }); /* R97: line discount % and free boxes ride along with the line */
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
      stateBox.innerHTML = '<div class="stock-skeleton pur-loading" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span><span>جارٍ تحميل النواقص من مخزون الصيدلية…</span>' + (slowLoad ? '<span class="pur-slow">المخزون كبير وبياخد وقت، لسه بيقرا. مفيش حاجة واقفة.</span>' : '') + '</div><div class="pur-skel" aria-hidden="true" data-pur-skel><i></i><i></i><i></i><i></i><i></i><i></i></div>';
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
  if ($('shortTotal')) $('shortTotal').textContent = unk ? '' : 'إجمالي النواقص ' + fmt(outCount + lowCount) + ' = خلصانين ' + fmt(outCount) + ' + تحت الحد ' + fmt(lowCount); if ($('shortTotal')) $('shortTotal').title = 'النواقص = ' + fmt(outCount + lowCount) + ' صنف (خلصانين ' + fmt(outCount) + ' + تحت الحد الأدنى ' + fmt(lowCount) + ') — نفس عدد شاشة المخزون';
  if ($('counterOutBtn')) $('counterOutBtn').setAttribute('aria-pressed', String(stockChipFilter === 'out'));
  if ($('counterLowBtn')) $('counterLowBtn').setAttribute('aria-pressed', String(stockChipFilter === 'low'));

  const ctaUna = items.filter(i => !i.issue && i.qty > 0 && itemSupplierLabel(i) === '—').length, ctaOk = activeCount - ctaUna; /* R108 (Nova 4): the button counts the lines that can be ordered; the ones without a supplier are named beside it */
  const ctaText = 'جهّز طلبية'; /* R116 (Nova 5): the strip owns the counters — the button is only the action */
  if ($('prepareOrderLabel')) $('prepareOrderLabel').textContent = ctaText; /* R109 (Nova 3): the excluded-lines sentence is NOT inside the 44px button (it was clipped there); it sits right under the button in the summary tile (data-cta-excl) */
  if ($('prepareOrderBtn')) $('prepareOrderBtn').disabled = activeCount === 0 || busy;
  if ($('phonePrepareOrderBtn')) {
    $('phonePrepareOrderBtn').textContent = (activeCount ? `جهّز طلبية ${fmt(ctaOk)} صنف` : 'جهّز طلبية 0 صنف') + (ctaUna && activeCount ? ` (+ ${fmt(ctaUna)} من غير مورد خارجها)` : '');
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
    const sv = stockView(item), stk = sv.stk;
    const out = stk !== null && stk <= 0;
    const stkCls = out ? 'red' : 'amber';
    const isNew = item.key === newlyAddedKey;
    const isHi = item.key === highlightKey;
    const sup = itemSupplierLabel(item), pend0 = pendSupOf(item);
    const pr = itemPriceNumber(item);
    const prText = pr !== null ? fmtMoney(pr) + ' ج.م' : 'تكلفة غير معروفة'; /* R73: every purchase price shows its currency */
    const ln = pr !== null ? lineEcon(item) : null, prEff = ln && ln.eff !== null && ((Number(item.discPct) || 0) > 0 || (Number(item.bonus) || 0) > 0) ? `<small class="needs-pr-eff">فعلي ${fmtMoney(ln.eff)}</small>` : '';
    const wWide = weeklyRateText(item);
    const wPhone = weeklyRatePhoneText(item);
    const phoneMeta = [
      `<span class="${stkCls}">الرصيد ${stk !== null ? fmt(stk) : 'غير معروف'}${out ? ' · خلص' : ''}</span>`,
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
      +   `<div class="needs-stepper" role="group" aria-label="الكمية المطلوبة لصنف ${esc(dn(item.name))}">`
      +     `<button type="button" class="needs-step-btn" data-action="qty-inc" aria-label="زود الكمية لصنف ${esc(dn(item.name))}">+</button>`
      +     `<em class="needs-step-val" data-qty-val>${fmt(item.qty)}</em>`
      +     `<button type="button" class="needs-step-btn" data-action="qty-dec" aria-label="نقص الكمية لصنف ${esc(dn(item.name))}">−</button>`
      +   `</div>`
      + `</td>`
      + `<td class="col-name">`
      +   `<div class="needs-id"><div class="needs-name-wrap"><span class="needs-name" dir="auto">${esc(dn(item.name))}</span>${isNew ? '<span class="needs-newtag">جديد</span>' : ''}${formulaLine(item)}</div>`
      +   `${offerDetail}${expMsg}</div>${econHtml(item)}${priceNote(item)}`
      + `</td>`
      + `<td class="col-stk ${stkCls}${stk === null ? ' unk' : ''}"${sv.note ? ` title="${esc('الرصيد: ' + sv.note)}" data-stk-why="${esc(sv.note)}"` : ''}><b data-stk-val>${stk !== null ? fmt(stk) : 'غير معروف'}</b></td>`
      + `<td class="col-rate"${wWide !== '—' ? ` title="بيتباع ${esc(wWide)} في الأسبوع"` : ''}>${esc(wWide)}</td>`
      + `<td class="col-sup"><button type="button" class="needs-sup-btn${pend0 ? ' pend' : ''}" data-action="offers"${sup === '—' && !pend0 ? ' data-nosup="1" title="من غير مورد الصنف ده خارج الإجمالي والرسالة"' : ''} aria-label="العروض لصنف ${esc(dn(item.name))}"><span class="nsb-t">${esc(sup === '—' ? (pend0 ? 'المورد: ' + pend0 : 'اختار مورد') : sup)}</span><i class="nsb-ch" aria-hidden="true"></i></button>${pend0 ? '' : rowSaveHtml(item, sup)}</td>`
      + `<td class="col-price${sup === '—' && !pend0 ? ' nosup' : ''}">${sup === '—' && !pend0 ? `<span class="needs-pr-dash">—</span>${pr !== null ? `<small class="needs-psrc cat" data-psrc="${priceSrc(item) === 'catalog' ? 'catalog' : 'cheapest'}">${priceSrc(item) === 'catalog' ? 'سعر كتالوج ' + fmtMoney(pr) + ' ج.م (مش سعر شراء)' : 'أرخص معروف ' + fmtMoney(pr) + ' ج.م'}</small>` : ''}` : pend0 ? `<span class="needs-pr-dash">—</span><button type="button" class="needs-wa" data-action="rec-pend" data-pend-sup="${esc(pend0)}" data-row-pend>سجّل سعر ${esc(pend0)}</button>` : esc(prText) + prEff + (pr !== null ? (ps => ps ? `<small class="needs-psrc${ps === 'catalog' ? ' cat' : ''}" data-psrc="${ps}">${SRC_LABEL[ps]}${(pi => pi.row && pi.row.date && ps !== 'catalog' && ps !== 'approved' && ps !== 'offer' ? ' <span class="needs-psrc-d">' + esc(pi.row.date) + '</span>' : '')(priceInfo(item))}</small>` : '')(priceSrc(item)) : '')}</td>`
      + `<td class="col-del"><button type="button" class="needs-trash" data-action="delete" aria-label="احذف الصنف" title="احذف الصنف"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg></button></td>`
      + `<td class="col-meta">${phoneMeta}</td>`
      + `</tr>`;
  }).join('') + moreRow;
}

function replacePopups() { try { placeSearchDropdown(); const p = $('needsOptsPanel'), bt = $('needsOptsBtn'); if (p && !p.hidden && bt) placePopup(p, bt.getBoundingClientRect().bottom + 6, 320); } catch { /* cosmetic */ } }
/* R98: while a saved draft is open for editing, a banner above the order says which one and offers to stop editing */
function updateEditBanner() {
  const b = $('editingBanner'); if (!b) return;
  const tw = $('needsTableWrap'); if (tw && b.parentNode !== tw) tw.insertBefore(b, tw.firstChild); /* the first thing above the order lines (the page grid has fixed rows, so it lives inside the order list) */
  let idx = -1, list = []; try { list = loadDraftsList(); idx = working.editingId ? list.findIndex(x => x.id === working.editingId) : -1; } catch { /* none */ }
  if (idx < 0) { b.hidden = true; b.textContent = ''; return; }
  b.hidden = false;
  b.innerHTML = `<span>✎ بتعدّل المسودة ${dno(list.length - idx)} (${fmt((list[idx].items || []).length)} صنف) — «جهّز طلبية» بتحفظ التعديل جواها.</span><button type="button" class="secondary" data-edit-stop>سيب التعديل</button>`;
}
function renderKeep() {
  updateEditBanner();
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

let canonSig = '';
/* R110 (fan-boy, speed): the combined catalogue (≈ thousands of names normalised + folded) used to be rebuilt on EVERY call — one filter «تمام» re-ran it ~10 times (≈ 2.4 s). It is now built once per source signature (stock list, snapshot text, extras, preview catalogue) and handed out as cheap copies, so the approved-price overlay stays live. */
let gccC = { sig: '', base: null, raw: null, ex: null, nc: null };
function gccSig() {
  let raw = ''; try { raw = localStorage.getItem('nova-stock-snapshot-v1') || ''; } catch { raw = ''; }
  let h = 5381; const st = raw.length > 60000 ? 37 : 1; for (let i = 0; i < raw.length; i += st) h = ((h << 5) + h + raw.charCodeAt(i)) | 0; h = ((h << 5) + h + (raw.length ? raw.charCodeAt(raw.length - 1) : 0)) | 0;
  const nc = Array.isArray(window.NOVA_NEEDS_CATALOG) ? window.NOVA_NEEDS_CATALOG : null;
  return [rawItems.length, rawItems[0] && rawItems[0].code, rawItems.length && rawItems[rawItems.length - 1].code, catalogExtra.length, nc ? nc.length : -1, raw.length, h, INTEL() ? 1 : 0].join('|');
}
function getCombinedCatalog() {
  const sig = gccSig(), nc = Array.isArray(window.NOVA_NEEDS_CATALOG) ? window.NOVA_NEEDS_CATALOG : null; if (gccC.sig !== sig || !gccC.base || gccC.raw !== rawItems || gccC.ex !== catalogExtra || gccC.nc !== nc) gccC = { sig, base: getCombinedCatalogBase(), raw: rawItems, ex: catalogExtra, nc };
  return gccC.base.map(b => { const e = { ...b }, m = manualCostRec(e); if (m) { e.catPrice = e.price === undefined ? numberOrNull(e.purchasePrice) : e.price; e.purchasePrice = Number(m.cost); e.price = Number(m.cost); e.costSource = 'approved'; } return e; }); /* R92: the catalog purchase price follows the approved entry */
}
function getCombinedCatalogBase() {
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
      generic: String(r.generic || r.activeIngredient || ''),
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
  const all = [...byId.values()];
  try { const I = INTEL(); if (I && I.displayName) { const sg = all.length + ':' + (all[0] ? all[0].name : '') + ':' + (all.length ? all[all.length - 1].name : ''); if (canonSig !== sg) { canonSig = sg; I.setCanon(all.map(e => e.name)); } all.forEach(e => { e.rawName = e.name; e.name = I.displayName(e.name); }); } } catch { /* names stay as stored */ }
  return all;
}

/* ---- R97 (competitor member): everything a search row shows comes from what the app already holds — the live balance, the lots, the saved receipts ---- */
const INTEL = () => window.NovaPurchaseIntel;
let buysC = { sig: '', idx: [] };
const MPK = 'novaManualPricesV1'; /* R106 (Nova 7): quick manual prices — a supplier, a price and a date typed without a receipt; never a stock or account movement */
function manualPrices() { try { const a = JSON.parse(localStorage.getItem(MPK) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } }
function buysIdx() {
  let raw = '', mraw = ''; try { raw = localStorage.getItem('nova-rx-receipts-v1') || ''; mraw = localStorage.getItem(MPK) || ''; } catch { raw = ''; }
  const sig = raw.length + ':' + raw.slice(-48) + '|' + mraw.length + ':' + mraw.slice(-48);
  if (buysC.sig !== sig) {
    let a = []; try { a = JSON.parse(raw || '[]'); } catch { a = []; } if (!Array.isArray(a)) a = [];
    const m = manualPrices().filter(x => x && x.supplier && Number(x.price) > 0).map(x => ({ id: x.id, at: (x.date || '') + 'T12:00:00.000Z', date: x.date, supplier: x.supplier, invoice: '', manual: true, by: x.by || '', lines: [{ key: x.key || '', code: x.code || '', name: x.name || '', cost: Number(x.price), qty: 1 }] }));
    buysC = { sig, idx: INTEL() ? INTEL().buysIndex(a.concat(m)) : [] };
  }
  return buysC.idx;
}
let famC = { sig: '', m: null };
function famOf(item) {
  const I = INTEL(); if (!I || !item) return []; const dm = dupMapNow(), sig = dupC.sig;
  if (famC.sig !== sig || !famC.m) { const m = {}; getCombinedCatalog().forEach(c => { const r = dm[c.key] || c.key; (m[r] = m[r] || []).push(c); }); famC = { sig, m }; }
  const r = dm[item.key] || item.key; return (famC.m[r] || []).filter(c => c.key !== item.key);
}
function buysAll(item) { const I = INTEL(); if (!I) return []; const out = I.buysFor(buysIdx(), item).slice(), fam = famOf(item); if (fam.length) { const seen = new Set(out); fam.forEach(c => I.buysFor(buysIdx(), c).forEach(b => { if (!seen.has(b)) { seen.add(b); out.push(b); } })); out.sort((a, b) => b.ts - a.ts); } return out; }
function lastBuyOf(item) { const I = INTEL(); return I ? (buysAll(item)[0] || null) : null; }
let ppC = { n: -1, m: null };
function parentProd(item) {
  try {
    const P = parentWin().NOVA_DEMO && parentWin().NOVA_DEMO.products; if (!Array.isArray(P)) return null;
    if (ppC.n !== P.length) { const m = new Map(); P.forEach(p => { [p.barcode, p.id, p.code].forEach(k => { if (k != null && k !== '') m.set(String(k), p); }); }); ppC = { n: P.length, m }; }
    return [item.gtin, item.code, item.id].map(k => k != null && k !== '' ? ppC.m.get(String(k)) : null).find(Boolean) || null;
  } catch { return null; }
}
function liveStock(item) { /* the balance the app itself holds (stock ledger), else the catalogue figure; null = really unknown */
  const own = numberOrNull(item.stock);
  try { const pp = parentProd(item), f = parentWin().novaStockNow; if (pp && typeof f === 'function') { const v = f(pp); if (v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v))) return Number(v); } } catch { /* falls back */ }
  return own;
}
function nearestExpiry(item) { /* «03/27» + how many days — from the open lots; null when none is recorded */
  try {
    const pp = parentProd(item), S = parentWin().novaStock; if (!pp || !S || !S.hasLots(pp)) return null;
    const L = S.lots(pp).filter(l => l.onHand > 0 && !l.unknownExpiry && l.expiry); if (!L.length) return null;
    const n = L.slice().sort((a, b) => String(a.expiry).localeCompare(String(b.expiry)))[0], d = Number(n.daysLeft);
    return { expiry: String(n.expiry), days: Number.isFinite(d) ? d : null };
  } catch { return null; }
}
function expShort(e) { return /^\d{4}-\d{2}/.test(e) ? e.slice(5, 7) + '/' + e.slice(2, 4) : e; }
/* R99 (Nova b): a spelling twin is never hidden WITH its stock — the merged row carries the combined balance and says so */
function stockSrc(item) { /* the balance + WHERE it comes from: the live stock ledger, else the catalogue figure, else nothing (unknown) */
  const own = numberOrNull(item.stock);
  try { const pp = parentProd(item), f = parentWin().novaStockNow; if (pp && typeof f === 'function') { const v = f(pp); if (v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v))) return { v: Number(v), src: 'المخزون الحي' }; } } catch { /* falls back */ }
  return own !== null ? { v: own, src: 'رصيد الكتالوج' } : { v: null, src: '' };
}
const STK_FIX = 'هيتعرف بعد جرد الصنف أو استلام فاتورة بيه';
function stockModel(item) { /* R103 (Nova): ONE balance sentence for every face (table row, search list, receive list): a merged balance always shows its split and each part's SOURCE (8 = 5 (بانادول ادفانس — المخزون الحي) + 3 (…)), an unknown one says WHY and what makes it known — never a silent aggregate */
  let tw = []; try { tw = twinsOf(item); } catch { tw = []; }
  const parts = [{ name: dn(item.name), ...stockSrc(item) }].concat(tw.map(t => ({ name: dn(t.name), ...stockSrc(t) })));
  if (tw.length && new Set(parts.map(x => x.name)).size < parts.length) { const raw = [item].concat(tw).map(x => String(x.name || '').replace(/\s+/g, ' ').trim() + (x.code || x.gtin ? ' · كود ' + (x.code || x.gtin) : '')); parts.forEach((x, i) => { x.name = raw[i]; }); } /* the cleaned display names collide → name each part as it is WRITTEN in the catalogue, so the two spellings are told apart */
  const kn = parts.filter(x => x.v !== null), total = kn.length ? Math.round(kn.reduce((a, x) => a + x.v, 0) * 1000) / 1000 : null;
  if (!tw.length) return { stk: total, split: false, unknown: total === null, parts, note: total === null ? `السبب: مفيش جرد ولا حركة مسجّلة للصنف ده — ${STK_FIX}` : '' };
  const pt = parts.map(x => `${x.v !== null ? fmt(x.v) : 'غير معروف'} (${x.name}${x.src ? ' — ' + x.src : ' — مفيش جرد ولا حركة'})`).join(' + ');
  if (total === null) return { stk: null, split: true, unknown: true, parts, note: `السبب: نفس الصنف بإملاءين (${parts.map(x => x.name).join(' + ')}) ومفيش جرد ولا حركة لأي منهم — ${STK_FIX}` };
  const ptS = parts.map(x => `${x.v !== null ? fmt(x.v) : 'غير معروف'} (${x.name}${x.v !== null && x.src ? ' — ' + x.src : ''})`).join(' + '); /* the search list keeps one short line per row; the table row and the tooltip carry the whole sentence */
  return { stk: total, split: true, unknown: false, parts, short: kn.length > 1 ? '' : `${fmt(total)} = ${ptS} — الإملاء التاني رصيده غير معروف`, note: kn.length > 1 ? `${fmt(total)} = ${pt} — نفس الصنف بإملاءين` : `${fmt(total)} = ${pt} — الإملاء التاني رصيده غير معروف (${STK_FIX})` };
}
function stockView(item) { const m = stockModel(item); return { stk: m.stk, note: m.note, model: m }; }
function twinsOf(c) { /* R101: every OTHER spelling of the same product — whichever spelling is the row (primary or twin), so both rows carry the same combined balance */ const dm = dupMapNow(); if (!dm || !Object.keys(dm).length) return []; const root = dm[c.key] || c.key; return getCombinedCatalog().filter(x => x.key !== c.key && (x.key === root || dm[x.key] === root)); }
function inOrderOf(c) { const nm = normSearch(c.name); return items.find(i => i.key === c.key || (c.gtin && i.gtin && String(i.gtin) === String(c.gtin)) || (c.code && i.code && String(i.code) === String(c.code)) || normSearch(i.name) === nm) || null; }
let dupC = { n: -1, m: {} };
function dupMapNow() { const I = INTEL(); if (!I) return {}; const cat = getCombinedCatalog(); const bi = buysIdx(), sig = cat.length + ':' + bi.length + ':' + buysC.sig; /* R102: the receipts' own signature too — a re-seeded list of the same length must not keep an old «who is the twin» answer */ if (dupC.sig !== sig) dupC = { sig, m: I.dupMap(cat, it => I.buysFor(buysIdx(), it).length > 0) }; return dupC.m; }
let showDups = false;
let pickC = null;
function supplierPicks() { if (!pickC) { try { pickC = JSON.parse(localStorage.getItem('novaPurchaseSupplierPickV1') || '{}') || {}; } catch { pickC = {}; } try { const I = INTEL(); if (I) Object.keys(pickC).forEach(k => { if (I.isTestSupplier(pickC[k])) delete pickC[k]; }); } catch { /* kept */ } } return pickC; } /* R101: a test supplier is never a chosen supplier */
function setPick(key, sup) { const m = supplierPicks(); if (sup) m[key] = sup; else delete m[key]; try { localStorage.setItem('novaPurchaseSupplierPickV1', JSON.stringify(m)); } catch { /* kept in memory */ } }
function localRows(item) { const I = INTEL(); return I ? I.byPrice(I.bySupplier(buysAll(item))) : []; } /* newest saved purchase per supplier */
function chosenRow(item) { const rows = localRows(item); if (!rows.length) return null; const pk = supplierPicks()[item.key]; if (pk) return rows.find(r => r.supplier === pk) || null; return INTEL().cheapest(rows) || rows[0]; }
function catalogPrice(item) { return numberOrNull(item.purchasePrice ?? item.cost); }
/* R97: the line's price always says WHERE it comes from, and a difference from the last real purchase is spelled out next to it (never a silent 7.77 next to a 5.00) */
function rowSaveHtml(item, sup) { /* R111: the saving lives ON the row, once (whole line, honest basis); the supplier WhatsApp lives in the summary strip only */
  const bi = bestInfo(item); if (!bi) return '';
  return bi.up > 0
    ? `<small class="needs-save up" data-row-save title="${esc(bi.best.supplier + ' ' + fmtMoney(bi.best.price) + ' للعلبة')}">أغلى بـ ${fmtMoney(bi.up)} ج.م (${fmt(bi.upPct)}%) من ${esc(bi.best.supplier)}</small>`
    : bi.d > 0 ? `<small class="needs-save" data-row-save title="${esc(bi.best.supplier + ' ' + fmtMoney(bi.best.price) + ' · ' + bi.next.supplier + ' ' + fmtMoney(bi.next.price) + ' للعلبة')}">وفّر ${fmtMoney(bi.line)} ج.م (${fmt(bi.pct)}%) عن ${esc(bi.next.supplier)}</small>` : '';
}
function priceNote(item) { /* R107: the note under the name says the SAME thing as the badge in the price cell (one provenance, from priceInfo) */
  const I = INTEL(); if (!I) return '';
  const pi = priceInfo(item), p = pi.price; if (p === null) return '';
  const rows = localRows(item), cr = chosenRow(item), cat = catalogPrice(item), last = cr || (rows.length ? rows[0] : null), lt = pi.latest || null;
  const who = last ? `${last.supplier || 'مورد مش متسجل'}${last.date ? ' · ' + last.date : ''}` : '';
  if (pi.src === 'catalog') return ''; /* R111: the price cell already says «سعر كتالوج» — said once */
  if (pi.src === 'approved') {
    const r = pi.rec || {}, by = [r.by, r.at ? String(r.at).slice(0, 10) : ''].filter(Boolean).join(' · ');
    if (!last) return ''; /* R111: the price cell says «سعر معتمد مكتوب» */
    const g = I.priceGap(p, last);
    return `<small class="needs-pnote" data-pnote="approved">${SRC_LABEL.approved} بإيدك${by ? ' (' + esc(by) + ')' : ''}${g ? ` — غير سعر ${esc(who)} ${fmtMoney(g.last)}: ${g.diff > 0 ? '+' : '−'}${fmtMoney(Math.abs(g.diff))} (${fmt(g.pctHi)}% ${PCT_HI})` : ` = ${esc(who)}`}</small>`;
  }
  if (!last) return '';
  const gap = I.priceGap(p, last);
  if (gap) return `<small class="needs-pnote" data-pnote="gap">السعر ${fmtMoney(gap.line)} (${SRC_LABEL[pi.src] || ''}) غير سعر ${esc(who)} ${fmtMoney(gap.last)}: ${gap.diff > 0 ? '+' : '−'}${fmtMoney(Math.abs(gap.diff))} (${fmt(gap.pctHi)}% ${PCT_HI})</small>`;
  const catGap = cat !== null && !rows.some(r => Math.abs(cat - r.price) < 0.005) ? ` · الكتالوج ${fmtMoney(cat)} (مش سعر شراء)` : '';
  if (lt) return `<small class="needs-pnote" data-pnote="old" title="${esc((lt.supplier || 'مورد مش متسجل') + ' اشترى أحدث بـ ' + fmtMoney(lt.price) + (lt.date ? ' · ' + lt.date : '') + ' — سعر ' + (last.supplier || '') + ' ممكن يكون قديم')}">فيه شراء أحدث بسعر مختلف — راجع السعر</small>`; /* R112: one calm line; the figures sit in the tooltip (the saving line already names the other price) */
  return ''; /* R111: «آخر شراء · date» is in the price cell */
}
/* R97: the compare list = what each supplier REALLY charged us last, from the saved receipts. No live price is invented. */
function lcR2(n) { return Math.round(n * 100) / 100; }
function lcDelta(r, rows, best) { /* R103 (Nova): every priced row says how far it is from the cheapest, in money and percent (never a bare number) */
  const sorted = rows.filter(x => x.supplier); if (!best || sorted.length < 2) return '';
  if (r === best) { const nx = sorted.find(x => x !== best); const d = lcR2(nx.price - best.price); return d > 0 ? `<span class="lc-delta ok" data-lc-delta>أرخص من ${esc(nx.supplier)} بـ ${fmtMoney(d)} ج.م للعلبة (${fmt(Math.round(d / nx.price * 1000) / 10)}% ${PCT_HI})</span>` : `<span class="lc-delta" data-lc-delta>نفس سعر ${esc(nx.supplier)}</span>`; }
  const d = lcR2(r.price - best.price); return d > 0 ? `<span class="lc-delta up" data-lc-delta>أغلى من الأرخص بـ ${fmtMoney(d)} ج.م للعلبة (${fmt(Math.round(d / r.price * 1000) / 10)}% ${PCT_HI})</span>` : `<span class="lc-delta" data-lc-delta>نفس سعر الأرخص</span>`;
}
function lcSaveHtml(item, rows, best, noPrice) { /* the saving against the NEXT cheapest KNOWN price — or the honest reason there is nothing to compare */
  const sorted = rows.filter(x => x.supplier), qty = Number(item.qty) || 0;
  if (sorted.length >= 2 && best) { const nx = sorted.find(x => x !== best), d = lcR2(nx.price - best.price), pct = nx.price > 0 ? Math.round(d / nx.price * 1000) / 10 : 0; return d > 0 ? `<p class="lc-save" data-lc-save>${esc(best.supplier)} (${fmtMoney(best.price)}) أوفر من ${esc(nx.supplier)} (${fmtMoney(nx.price)}) بـ <b>${fmtMoney(d)} ج.م للعلبة</b> (<b>${fmt(pct)}% ${PCT_HI}</b>)${qty > 0 ? ` — على ${fmt(qty)} علبة: ${fmtMoney(lcR2(d * qty))} ج.م` : ''}.${best.manual || nx.manual ? ' <small data-lc-save-manual>(فيه سعر يدوي مكتوب بإيدك مش من فاتورة)</small>' : ''}</p>` : `<p class="lc-save" data-lc-save>مفيش فرق توفير: ${esc(best.supplier)} و${esc(nx.supplier)} بنفس السعر (${fmtMoney(best.price)} ج.م).</p>`; }
  if (sorted.length === 1) return `<p class="lc-save none" data-lc-save>مفيش سعر تاني معروف للمقارنة — «${esc(sorted[0].supplier)}» هو السعر الوحيد المسجّل${noPrice.length ? '، و' + fmt(noPrice.length) + ' مورد من غير سعر (مجهول، مش صفر ومش أرخص)' : ''}. فرق التوفير هيظهر لما يبقى فيه سعران حقيقيان. <button type="button" class="secondary lc-rec" data-lc-record="" data-lc-addsecond>أضف السعر التاني (سجّل سعر)</button></p>`;
  return '';
}
function lcNoPriceHtml(item, noPrice, rows) { /* a supplier with no saved purchase of this item: UNKNOWN price (not zero, not cheapest) + why + the next action */
  if (!noPrice.length) return '';
  return `<div class="lc-np" data-lc-np><h4>موردين من غير سعر معروف <small>(مجهول — مش صفر ومش الأرخص)</small></h4>${noPrice.map(n => `<div class="lc-np-row" data-lc-np-row="${esc(n)}"><b dir="auto">${esc(n)}</b><span class="lc-unk" data-lc-unk>سعر غير معروف</span><small class="lc-why" data-lc-why>مفيش فاتورة ولا سعر مكتوب للصنف ده عنده. اختاره وسجّل سعره بعدين (الصنف يفضل برّه الإجمالي لحد ما يتسجّل)، أو اطلب سعر منه.</small><span class="lc-np-acts"><button type="button" class="primary lc-pick lc-pickp" data-lc-pick="${esc(n)}" data-lc-pick-np="1">اختار المورد ده</button><button type="button" class="secondary lc-askprice" data-lc-askprice="${esc(n)}">اطلب سعر</button><button type="button" class="secondary lc-rec" data-lc-record="${esc(n)}">سجّل سعر</button></span></div>`).join('')}</div>`; /* R114 (Nova 2): choosing the supplier is an action IN this window — a supplier with no known price is chosen as «pending» (outside the total until its price is recorded) */
}
function localCmpHtml(item) {
  const I = INTEL(), rows = localRows(item), best = I ? I.cheapest(rows) : null, lt0 = latestRow(item), line = itemPriceNumber(item), cr = chosenRow(item), pk = supplierPicks()[item.key] || '';
  let sups = []; try { const pv = window.__novaSupplierProvider || parentWin().__novaSupplierProvider; if (pv && typeof pv.suppliers === 'function') sups = pv.suppliers().map(x => x.name).filter(n => n && !isNoSupName(n)); } catch { sups = []; }
  const names = new Set(rows.map(r => r.supplier)), more = sups.filter(n => !names.has(n) && !(I && I.isTestSupplier(n)));
  const head = rows.length ? `<table class="lc-t"><thead><tr><th>المورد</th><th>آخر سعر شراء</th><th>التاريخ</th><th>الفاتورة</th><th></th></tr></thead><tbody>${rows.map(r => `<tr data-lc-row="${esc(r.supplier)}"${best && r === best ? ' class="best"' : ''}${(pk ? pk === r.supplier : cr === r) ? ' data-lc-chosen="1"' : ''}><td dir="auto"><b>${esc(r.supplier || 'مورد مش متسجل')}</b></td><td>${fmtMoney(r.price)} ج.م${I && ((Number(item.discPct) || 0) > 0 || (Number(item.bonus) || 0) > 0) ? `<span class="lc-econ" data-lc-econ>لنفس الطلب: ${esc(I.econText({ price: r.price, qty: item.qty, discPct: item.discPct, bonus: item.bonus }))}</span>` : ''}</td><td><span class="nw">${esc(r.date || '—')}</span></td><td dir="ltr">${r.manual ? `<span class="lc-manual" data-lc-manual title="${esc('سعر مكتوب بإيدك' + (r.by ? ' — ' + r.by : '') + ' — مش من فاتورة')}">سعر يدوي</span>` : esc(INV(r.invoice || '—'))}</td><td>${r.supplier ? ((pk ? pk === r.supplier : cr === r) ? `<button type="button" class="secondary lc-pick lc-picked" disabled aria-disabled="true" data-lc-picked title="ده المورد المختار لسطر الطلبية دلوقتي">المختار</button>` : `<button type="button" class="secondary lc-pick" data-lc-pick="${esc(r.supplier)}">اطلب منه</button>`) : ''}</td></tr>`).join('')}</tbody></table>` : `<p class="lc-none" data-lc-none>مفيش سعر شراء معروف للصنف ده من أي مورد (مفيش فاتورة استلام محفوظة بيه) — مفيش مقارنة ولا توفير يتحسب. ${line !== null ? 'السعر الحالي من الكتالوج. ' : ''}<button type="button" class="secondary lc-rec" data-lc-record="">سجّل سعر</button></p>`;
  const save = rows.filter(x => x.supplier).length >= 2 ? '' : lcSaveHtml(item, rows, best, more); /* R112 (Nova): the saving is said ONCE, in the order row — not again here */
  const oldW = lt0 && best && lt0 !== best && (lt0.ts || 0) > (best.ts || 0) ? `<p class="lc-oldwarn" data-lc-oldwarn>⚠ سعر ${esc(best.supplier)} أقدم من آخر شراء عند ${esc(lt0.supplier)} — راجعه قبل ما تطلب.</p>` : '';
  const np = lcNoPriceHtml(item, more, rows);
  const lc = rows.length && line !== null && !oldW ? (() => { /* R112: at most ONE warning in this window */ const g = I.priceGap(line, cr || rows[0]); return g ? `<p class="lc-gap" data-lc-gap>سعر سطر الطلبية ${fmtMoney(line)} ج.م غير سعر ${esc((cr || rows[0]).supplier || '')} ${fmtMoney(g.last)} ج.م: ${g.diff > 0 ? '+' : '−'}${fmtMoney(Math.abs(g.diff))} (${fmt(g.pctHi)}% ${PCT_HI}) — ${manualCost(item) !== null ? 'السعر مكتوب بموافقة' : item.allocations?.[0] ? 'من عرض حي' : 'من الكتالوج'}.</p>` : ''; })() : '';
  const en = lineEcon(item), eco = itemSupplierLabel(item) !== '—' && en && en.known && en.eff !== null && /* R114: no supplier / no price basis → no «فعلي» price */ ((Number(item.discPct) || 0) > 0 || (Number(item.bonus) || 0) > 0) ? `<p class="lc-eff" data-lc-eff>السعر الفعلي لسطر الطلبية بعد ${(Number(item.discPct) || 0) > 0 ? 'خصم ' + fmt(item.discPct) + '%' : ''}${(Number(item.discPct) || 0) > 0 && (Number(item.bonus) || 0) > 0 ? ' و' : ''}${(Number(item.bonus) || 0) > 0 ? 'بونص ' + fmt(item.bonus) + ' علبة' : ''}: <b>${fmtMoney(en.eff)} ج.م للعلبة</b> (${fmt(en.boxes)} علبة بـ ${fmtMoney(en.paid)} ج.م)</p>` : '';
  let cxN = 0; try { const raw = JSON.parse(localStorage.getItem('nova-rx-receipts-v1') || '[]'), cx = I.buysFor(I.buysIndex(raw, { cancelledOnly: true }), item); cxN = new Set(cx.map(b => b.invoice)).size; } catch { cxN = 0; }
  const cxLine = cxN <= 0 ? '' : `<p class="lc-cx" data-lc-cx>${cxN > 0 ? fmt(cxN) + (cxN === 1 ? ' فاتورة استلام ملغية' : ' فواتير استلام ملغية') + ' مستبعدة من الأسعار.' : ''}</p>`;
  let txCodes = []; try { const raw = JSON.parse(localStorage.getItem('nova-rx-receipts-v1') || '[]'), tb = I.buysFor(I.buysIndex(raw, { testOnly: true }), item); txCodes = [...new Set(tb.map(b => b.invoice || b.supplier).concat(sups.filter(n => I.isTestSupplier(n))))].filter(Boolean); } catch { txCodes = []; }
  const txLine = txCodes.length > 0 ? `<p class="lc-tx" data-lc-tx>${fmt(txCodes.length)} ${txCodes.length === 1 ? 'سجل اختبار مستبعد' : 'سجلات اختبار مستبعدة'} من المقارنة.</p>` : '';
  const others = np;
  const seedLine = PREVIEW_HOST ? `<details class="lc-seed" data-lc-seed><summary>🧪 معاينة تجريبية</summary><p>لو سعري سيتامول مش ظاهرين (12181 أوميت 10.00 · 12186 فارما أوفرسيز 12.00) <button type="button" class="secondary" data-lc-reseed>أعد إثبات فاتورتي المعاينة</button></p></details>` : '';
  return `<section class="lc" data-local-compare><h3>آخر سعر شراء فعلي لكل مورد <small>(من فواتير الاستلام المحفوظة وأسعارك اليدوية)</small></h3>${head}${save}${oldW}${others}${lc}${eco}${cxLine}${txLine}${seedLine}</section>`;
}
function fitOfferRows() { /* R103 (Nova): the compare window shows WHOLE rows at rest — a row is never cut under the bottom edge; when more wait below, a line says how many */
  const d = $('offers'), body = $('offerRows'); if (!d || !body) return;
  let cue = $('offersMore'); if (!cue) { cue = document.createElement('p'); cue.id = 'offersMore'; cue.className = 'needs-drafts-more'; cue.setAttribute('role', 'status'); cue.hidden = true; body.after(cue); }
  body.style.removeProperty('max-height'); body.scrollTop = 0; cue.hidden = true; body.onscroll = null;
  if (!d.open || body.scrollHeight <= body.clientHeight + 2) return;
  const rows = [...body.querySelectorAll('[data-lc-row],[data-lc-np-row]')]; if (rows.length < 2) return;
  const bt = body.getBoundingClientRect().top, ch = body.clientHeight; let last = -1;
  rows.forEach((r, i) => { if (r.getBoundingClientRect().bottom - bt <= ch - 2) last = i; });
  if (last < 0) return;
  if (last < rows.length - 1) body.style.maxHeight = Math.ceil(rows[last].getBoundingClientRect().bottom - bt) + 'px'; /* rows touch each other: no extra pixel, or the next row's border would show as a sliver */
  const upd = () => { const bb = body.getBoundingClientRect().bottom, below = rows.filter(r => r.getBoundingClientRect().top >= bb - 1).length; cue.hidden = below <= 0; cue.textContent = below > 0 ? `⬇ فيه ${fmt(below)} مورد كمان تحت — اسحب القايمة بالماوس أو السكرول` : ''; };
  body.onscroll = upd; upd();
}
window.addEventListener('resize', () => { try { fitOfferRows(); } catch { /* cosmetic */ } });
function todayIso() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function quickPrice(item, supHint) { /* R106 (Nova 7): «سجّل سعر» = a quick form (supplier, price, date) with NO receipt; it shows in the compare tagged «سعر يدوي» with its source and date and never touches stock or the supplier account */
  let dlg = $('quickPriceDlg');
  if (!dlg) {
    dlg = document.createElement('dialog'); dlg.id = 'quickPriceDlg'; dlg.className = 'needs-dialog pv-dlg'; dlg.setAttribute('aria-labelledby', 'qpTitle');
    dlg.innerHTML = '<div class="dialog-head"><h2 id="qpTitle">سجّل سعر شراء</h2><button type="button" class="close" data-qp-x aria-label="إغلاق">×</button></div><div class="dialog-body"><p class="pv-to" data-qp-item></p><label for="qpSup">المورد</label><select id="qpSup" data-qp-sup></select><input id="qpNew" data-qp-new type="text" placeholder="اسم مورد جديد" hidden><label for="qpPrice">سعر الشراء للعلبة (ج.م)</label><input id="qpPrice" data-qp-price type="text" inputmode="decimal" dir="ltr" autocomplete="off" placeholder="0.00"><label for="qpDate">تاريخ السعر</label><input id="qpDate" data-qp-date type="date" dir="ltr"><small class="qp-note">سعر مكتوب بإيدك — بيظهر في المقارنة موسوم «سعر يدوي»، ومش بيعمل استلام ولا بيأثر على المخزون أو حساب المورد.</small><p class="pv-phone-err" data-qp-err role="alert" hidden></p></div><div class="dialog-actions"><button type="button" class="primary" data-qp-ok>احفظ السعر</button><button type="button" class="secondary" data-qp-x>رجوع</button></div>';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', e => { if (e.target.closest('[data-qp-x]')) { try { dlg.close(); } catch { /* closed */ } } });
    dlg.querySelector('[data-qp-sup]').onchange = e => { dlg.querySelector('[data-qp-new]').hidden = e.target.value !== '__new'; };
    dlg.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('input')) { e.preventDefault(); dlg.querySelector('[data-qp-ok]').click(); } });
  }
  const sel = dlg.querySelector('[data-qp-sup]'), nw = dlg.querySelector('[data-qp-new]'), er = dlg.querySelector('[data-qp-err]'), names = supNamesForPick();
  if (isNoSupName(supHint)) supHint = ''; /* opened from a no-supplier context: the supplier is an explicit choice, never pre-selected */
  if (supHint && !names.includes(supHint)) names.unshift(supHint);
  sel.innerHTML = '<option value="">— اختار المورد —</option>' + names.map(n => '<option>' + esc(n) + '</option>').join('') + '<option value="__new">مورد جديد…</option>'; sel.value = supHint && names.includes(supHint) ? supHint : ''; nw.hidden = true; nw.value = '';
  dlg.querySelector('[data-qp-item]').textContent = dn(item.name); dlg.querySelector('[data-qp-price]').value = ''; const dt = dlg.querySelector('[data-qp-date]'); dt.value = todayIso(); dt.max = todayIso(); er.hidden = true;
  dlg.querySelector('[data-qp-ok]').onclick = () => {
    const nm = (sel.value === '__new' ? nw.value : sel.value).trim(), raw = String(dlg.querySelector('[data-qp-price]').value || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace('٫', '.').replace(',', '.').trim(), pr = Number(raw), d = dt.value;
    const bad = m => { er.hidden = false; er.textContent = m; };
    if (!nm) return bad('اختار المورد أو اكتب اسمه.');
    if (isNoSupName(nm)) return bad('ده مش اسم مورد — اختار مورد حقيقي أو اكتب اسمه.');
    try { const I = INTEL(); if (I && I.isTestSupplier(nm)) return bad('ده مورد اختبار — اختار مورد حقيقي.'); } catch { /* checked below */ }
    if (!raw || !Number.isFinite(pr) || !(pr > 0) || pr > 1e6) return bad('اكتب سعر الشراء بالأرقام (أكبر من صفر).');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(d))) return bad('اكتب تاريخ صحيح.');
    if (d > todayIso()) return bad('التاريخ ما يبقاش في المستقبل.');
    ensureSupplierRecord(nm);
    try { const L = manualPrices(); L.push({ id: 'MP-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), supplier: nm, key: item.key || '', code: item.code || '', name: item.rawName || item.name, price: Math.round(pr * 100) / 100, date: d, at: new Date().toISOString(), by: whoNow() }); localStorage.setItem(MPK, JSON.stringify(L)); } catch { return bad('مقدرتش أحفظ السعر على الجهاز.'); }
    try { dlg.close(); } catch { /* closed */ } try { renderKeep(); openOffers(item); } catch { /* redraw only */ } showNoteToast('✓ اتسجّل سعر يدوي «' + nm + '» ' + fmtMoney(Math.round(pr * 100) / 100) + ' ج.م بتاريخ ' + d + ' — بيظهر في المقارنة موسوم «سعر يدوي»');
  };
  if (!dlg.open) { try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); } }
}
function bindLocalCmp(item) {
  $('offerRows').querySelectorAll('[data-lc-askprice]').forEach(b => b.onclick = () => { const n = b.dataset.lcAskprice; const tx = `السلام عليكم — محتاجين سعر «${dn(item.name)}» ${Number(item.qty) > 0 ? '(' + fmt(item.qty) + ' علبة) ' : ''}لو سمحت، وهل في خصم أو بونص؟ — صيدلية السوسي`; msgPreview({ kind: 'wa', supplier: n, fixed: true, build: () => tx }); });
  $('offerRows').querySelectorAll('[data-lc-record]').forEach(b => b.onclick = () => quickPrice(item, b.dataset.lcRecord || ''));
  $('offerRows').querySelectorAll('[data-lc-reseed]').forEach(b => b.onclick = () => { b.disabled = true; b.textContent = 'بنثبّت فاتورتي المعاينة…'; r106SeedOnce(true, () => { try { renderKeep(); openOffers(item); } catch { /* redraw only */ } }); });

  $('offerRows').querySelectorAll('[data-lc-pick]').forEach(b => b.onclick = () => { setPick(item.key, b.dataset.lcPick); $('offers').close(); renderKeep(); showNoteToast(pendSupOf(item) ? `«${dn(item.name)}» اتعيّن على ${b.dataset.lcPick} — سعره لسه مجهول، سجّله من الصف` : `«${dn(item.name)}» اتوزّع على ${b.dataset.lcPick}${(chosenRow(item) || {}).price ? ' بسعر آخر شراء ' + fmtMoney(chosenRow(item).price) + ' ج.م' : ''}`); });
  try { requestAnimationFrame(() => requestAnimationFrame(fitOfferRows)); } catch { /* cosmetic */ }
}
function searchCatalog(query, limit = 6) {
  const q = normSearch(query);
  if (!q) return [];
  const I = INTEL(), ing = I ? I.ingOfQuery(query) : '';
  if (ing) { /* R97: a typed active ingredient (English or Arabic) brings EVERY item that holds it, grouped by concentration */
    const dm = dupMapNow(), hid = [];
    const hit = getCombinedCatalog().filter(it => { if (!I.ingOfItem({ ...it, generic: it.generic || (parentProd(it) || {}).generic || '' }, ing)) return false; if (dm[it.key] && !showDups) { hid.push(it); return false; } return true; });
    const gs = I.groupByStrength(hit), out = [];
    gs.forEach(g => g.items.slice().sort((a, b) => (liveStock(b) > 0 ? 1 : 0) - (liveStock(a) > 0 ? 1 : 0) || (numberOrNull(a.price) || 1e9) - (numberOrNull(b.price) || 1e9)).forEach(it => out.push({ ...it, grp: g.label ? ingredientLabel(ing) + ' ' + g.label : ingredientLabel(ing) + ' — التركيز غير مسجّل', ingKey: ing })));
    out.hiddenDups = hid.length; return out.slice(0, 40);
  }
  const tokens = q.split(' ').filter(Boolean);
  const qSkel = skel(q);
  const qLat = /^[a-z][a-z .-]{3,}$/.test(q) && I && I.lskel ? I.lskel(q) : ''; /* R99: «Vitamont» finds «VITAMOUNT» (Latin spelling slips) */
  const catalog = getCombinedCatalog();
  const inListKeys = new Set(items.map(i => i.key));
  const inListNames = new Set(items.map(i => normSearch(i.name)));
  const scored = [];
  for (const item of catalog) {
    const codeN = normSearch(item.code);
    const gtinN = normSearch(item.gtin);
    const nameN = normSearch(item.name);
    const rawN = item.rawName && item.rawName !== item.name ? normSearch(item.rawName) : ''; /* R99: the name shown may be the canonical spelling; the stored spelling still finds the item */
    const enN = normSearch(item.nameEn);
    const hay = `${nameN} ${rawN} ${enN} ${codeN} ${gtinN}`;
    const nameSkel = skel(nameN), enSkel = skel(enN), rawSkel = rawN ? skel(rawN) : '';

    let score = 0;
    if ((gtinN && gtinN === q) || (codeN && codeN === q)) score = 100;
    else if (nameN.startsWith(q) || enN.startsWith(q) || (rawN && rawN.startsWith(q))) score = 80;
    else if (nameN.includes(q) || enN.includes(q) || (rawN && rawN.includes(q))) score = 65;
    else if (qSkel.length >= 3 && (nameSkel.split(' ')[0] === qSkel || enSkel.split(' ')[0] === qSkel || (rawSkel && rawSkel.split(' ')[0] === qSkel))) score = 70; // red-team R9: بنادول = بانادول (long vowels left out)
    else if (qSkel.length >= 3 && (nameSkel.includes(qSkel) || enSkel.includes(qSkel) || (rawSkel && rawSkel.includes(qSkel)))) score = 55;
    else if (qLat.length >= 4 && enN && (I.lskel(enN.split(' ')[0]).startsWith(qLat) || I.lskel(enN).includes(qLat))) score = 52;
    else if (tokens.length > 1 && tokens.every(t => hay.includes(t))) score = 50;
    else if ((codeN && codeN.includes(q)) || (gtinN && gtinN.includes(q))) score = 45;

    if (score > 0) {
      const alreadyInList = inListKeys.has(item.key) || inListNames.has(nameN);
      if (score < 100 && !alreadyInList) score += 2;
      scored.push({ item, score });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  /* R97: the same item written twice with a spelling slip (ادفاس / ادفانس) never shows next to its original in the normal search; it stays in the catalogue / stock screen, and one line here brings it back */
  const dm = dupMapNow(); let hidden = 0;
  const vis = scored.filter(s => { if (dm[s.item.key] && !showDups) { hidden++; return false; } return true; });
  const out = vis.slice(0, limit).map(s => s.item); out.hiddenDups = hidden; return out;
}

function ingredientLabel(en) { return INTEL() ? INTEL().ingLabel(en) : en; }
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
  if (el.id === 'needsSearchDropdown') { /* R99 (Nova): the result list is ATTACHED right under the search box and IN the page flow — the rows slide down instead of being covered, so it never floats away from the box and never hides a row's discount / bonus area */
    ['top', 'left', 'width'].forEach(k => { el.style[k] = ''; }); el.style.position = 'relative'; el.style.insetInline = 'auto'; el.style.insetBlockStart = 'auto'; el.style.maxHeight = Math.min(340, Math.round(innerHeight * 0.5)) + 'px'; /* R117 (Nova 3): the list has a CEILING (≈ 6 whole results + the pinned hint) — it never reaches the panels */ el.style.overflowY = 'auto'; el.style.marginTop = '4px';
    { /* R100 (Nova): the list never pushes the FIRST order row off the screen — it is capped so that row's top part (name · qty) stays visible; a longer list scrolls inside itself */
      const tw = $('needsTableWrap'); if (tw && tw.scrollTop) tw.scrollTop = 0; /* R101: a table scrolled down hid the first row behind the list — the list opens with the table at its top */ const fr = document.querySelector('#rows tr[data-key]'), rowTop = fr ? fr.getBoundingClientRect().top : (tw ? tw.getBoundingClientRect().top + 60 : 0), deficit = rowTop + 96 - innerHeight;
      if (deficit > 0) el.style.maxHeight = Math.max(190, Math.floor(el.getBoundingClientRect().height - deficit)) + 'px';
    }
    return;
  }
  const b = rowSafeBand();
  /* R85 (Nova #4): the list starts UNDER the first row, so the line being corrected (name · balance · sells · price · quantity) stays in view */
  /* R86 (Nova #1): …and under the LAST visible row and the end-of-list line, so no cell of any row is covered (at least ~220 px of list stay on screen; a draft deeper than that scrolls) */
  const rws = document.querySelectorAll('#rows tr[data-key]'); if (rws.length) top = Math.max(top, rws[rws.length - 1].getBoundingClientRect().bottom + 4);
  const en = $('needsEnd'); if (en && !en.hidden) top = Math.max(top, en.getBoundingClientRect().bottom + 4);
  let floor = summaryBottom(); /* R88: the floor — under the rows, the end line, the summary tiles and a live toast; the viewport clamp below never goes above it */
  if (rws.length) floor = Math.max(floor, rws[rws.length - 1].getBoundingClientRect().bottom + 4);
  if (en && !en.hidden) floor = Math.max(floor, en.getBoundingClientRect().bottom + 4);
  const isDd = el.id === 'needsSearchDropdown', want2 = isDd ? Math.min(470, Math.round(innerHeight * 0.64)) : 190; /* R98: the search list gets room for ~8 results (it used to end at ~4), but never starts above the totals tiles */
  if (isDd && floor > innerHeight - want2) floor = Math.min(floor, Math.max(summaryBottom(), 60));
  floor = Math.min(floor, Math.max(60, innerHeight - 150)); /* R89: a draft deeper than the screen never pushes the list off it */
  { const ut = $('needsUndoToast'); if (ut && !ut.hidden && ut.style.position === 'fixed' && el !== ut) floor = Math.max(floor, Math.min(ut.getBoundingClientRect().bottom + 6, innerHeight - 104)); } /* R87: a list opens UNDER the live undo toast, never on it (R89: after the viewport clamp, so the toast always wins) */
  top = Math.max(floor, Math.min(top, Math.max(60, innerHeight - want2)));
  if (!b || b.r - b.l < 320) { ['position', 'top', 'left', 'width', 'maxHeight', 'overflowY'].forEach(k => { el.style[k] = ''; }); el.style.insetInline = ''; return; }
  const w = Math.min(want, b.r - b.l - 16);
  el.style.position = 'fixed'; el.style.top = Math.round(top) + 'px'; el.style.insetInline = 'auto'; el.style.left = Math.round(b.l + 8) + 'px'; el.style.width = Math.round(w) + 'px';
  el.style.maxHeight = Math.max(96, innerHeight - top - 8) + 'px'; el.style.overflowY = 'auto';
}
function fitDropdownRows() { /* whole rows only: the area above the sticky hint ends exactly where the next row starts */
  const dd = $('needsSearchDropdown'); if (!dd || dd.hidden) return;
  dd.onscroll = null; const old = dd.querySelector('[data-dd-more]'); if (old) old.remove();
  const rows = [...dd.querySelectorAll('.needs-dd-o')], hint = dd.querySelector('.needs-dd-hint'), mh = parseFloat(dd.style.maxHeight) || 0;
  if (rows.length < 2 || !hint || !mh || dd.scrollHeight <= mh + 2) return;
  const base = dd.getBoundingClientRect().top + dd.clientTop - dd.scrollTop, rel = r => r.getBoundingClientRect().top - base, relB = r => r.getBoundingClientRect().bottom - base, hh = hint.offsetHeight, bw = dd.offsetHeight - dd.clientHeight;
  let last = -1; rows.forEach((r, i) => { if (relB(r) <= mh - bw - hh + 0.5) last = i; });
  last = Math.max(last, Math.min(2, rows.length - 1)); /* never fewer than 3 whole rows */
  dd.style.maxHeight = Math.round(last < rows.length - 1 ? rel(rows[last + 1]) + hh + bw : dd.scrollHeight + bw) + 'px';
  const cue = document.createElement('b'); cue.setAttribute('data-dd-more', ''); cue.className = 'needs-dd-more'; hint.prepend(cue);
  const upd = () => { const b2 = dd.getBoundingClientRect().top + dd.clientTop - dd.scrollTop, vb = dd.scrollTop + dd.clientHeight - hh, below = rows.filter(r => r.getBoundingClientRect().bottom - b2 > vb + 1.5).length; cue.textContent = below > 0 ? `⬇ فيه ${fmt(below)} كمان — ` : ''; };
  dd.onscroll = upd; upd();
}
function placeSearchDropdown() {
  const sb = $('needsSearchBox'), dd = $('needsSearchDropdown'); if (!sb || !dd || dd.hidden) return;
  const go = () => { placePopup(dd, sb.getBoundingClientRect().bottom + 4, 900); try { fitDropdownRows(); } catch { /* cosmetic */ } };
  go(); if (!dd.__refit) { dd.__refit = 1; setTimeout(() => { dd.__refit = 0; if (!dd.hidden) go(); }, 350); }
}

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
  const metaTxt = c => { const lb = lastBuyOf(c), ex = nearestExpiry(c); return { ex: ex ? `صلاحية ${expShort(ex.expiry)}${ex.days !== null && ex.days < 0 ? ' (منتهية)' : ex.days !== null && ex.days <= 90 ? ' (قريبة)' : ''}` : 'صلاحية غير مسجّلة', lb: lb ? `آخر شراء ${fmtMoney(lb.price)} ج.م${lb.supplier ? ' · ' + lb.supplier : ' · المورد مش متسجل'}${lb.date ? ' · ' + lb.date : ''}` : 'مفيش شراء محفوظ' }; };
  const mAll = currentSuggestions.map(metaTxt), commonEx = mAll.length >= 3 && mAll.every(m => m.ex === mAll[0].ex) ? mAll[0].ex : '', commonLb = mAll.length >= 3 && mAll.every(m => m.lb === mAll[0].lb) ? mAll[0].lb : ''; /* R116 (Nova 3): a meta that does not tell the results apart is said ONCE, not on every row */
  dd.innerHTML = ((commonEx || commonLb) ? `<div class="needs-dd-common" data-dd-common>كل النتائج: ${esc([commonEx, commonLb].filter(Boolean).join(' · '))}</div>` : '') + (wc ? `<div class="needs-dd-warn" role="alertdialog" aria-label="تأكيد الإضافة"><b dir="auto">⚠ «${esc(dn(wc.name))}» ${esc(wtxt)}</b><span>تضيفه للطلب برضه؟</span><button type="button" class="needs-dd-wadd" data-warn-add>أضفه برضه · Enter</button><button type="button" class="needs-dd-wno" data-warn-no>إلغاء · Esc</button></div>` : '') + (currentSuggestions.hiddenDups ? `<div class="needs-dd-dups"><span>${fmt(currentSuggestions.hiddenDups)} صنف مكرر بخطأ إملائي مخفي من البحث (باقي في المخزون)</span><button type="button" data-dd-dups>اعرضهم</button></div>` : showDups ? `<div class="needs-dd-dups"><span>المكررات ظاهرة دلوقتي</span><button type="button" data-dd-dups>اخفيهم</button></div>` : '') + (() => { const cs = currentSuggestions; return cs; })().map((c, idx) => {
    const on = idx === activeSuggIdx;
    const sm = stockModel(c), stk = sm.stk, stkWhy = sm.unknown || sm.split ? (sm.short || sm.note) : '', stkFull = sm.unknown || sm.split ? sm.note : '';
    const stkCls = stk !== null && stk <= 0 ? 'red' : stk !== null && stk <= 3 ? 'amber' : '';
    const pr = numberOrNull(c.catPrice !== undefined ? c.catPrice : (c.price ?? c.purchasePrice)); /* R100: the CATALOGUE price never follows an order / receipt / approved price */
    const inO = inOrderOf(c), lb = lastBuyOf(c), ex = nearestExpiry(c);
    const exTxt = ex ? `صلاحية ${expShort(ex.expiry)}${ex.days !== null && ex.days < 0 ? ' (منتهية)' : ex.days !== null && ex.days <= 90 ? ' (قريبة)' : ''}` : 'صلاحية غير مسجّلة';
    const lbTxt = lb ? `آخر شراء ${fmtMoney(lb.price)} ج.م${lb.supplier ? ' · ' + lb.supplier : ' · المورد مش متسجل'}${lb.date ? ' · ' + lb.date : ''}` : 'مفيش شراء محفوظ';
    const head = c.grp && c.grp !== (currentSuggestions[idx - 1] || {}).grp ? `<div class="needs-dd-grp" role="presentation">${esc(c.grp)}</div>` : '';
    return head + `<div class="needs-dd-o${on ? ' on' : ''}" role="option" aria-selected="${on ? 'true' : 'false'}" data-sugg-idx="${idx}">`
      + `<b dir="auto">${esc(dn(c.name))}</b>`
      + (inO ? `<span class="needs-dd-inord" data-in-order>في الطلبية ×${fmt(Number(inO.qty) || 0)}</span>` : '')
      + `<small class="needs-dd-stk"${stkWhy ? ` title="${esc(stkFull || stkWhy)}"` : ''}>الرصيد <span class="${stkCls}">${stk !== null ? fmt(stk) : 'غير معروف'}</span></small>`
      + `<span class="needs-dd-pr" data-dd-price="catalog" title="سعر الكتالوج (مش سعر الطلب ولا آخر شراء)">${pr !== null ? '<small>سعر الكتالوج</small>' + fmtMoney(pr) + ' ج.م' : '—'}</span>`
      + `<button type="button" class="needs-dd-add" data-sugg-add="${idx}" tabindex="-1">+ ضيف</button>`
      + ((commonEx && commonLb) ? '' : `<div class="needs-dd-meta">${commonEx ? '' : `<span data-dd-exp>${esc(exTxt)}</span>`}${commonLb ? '' : `<span data-dd-lb>${esc(lbTxt)}</span>`}</div>`)
      + `</div>`;
  }).join('')
    + (() => { const ac = currentSuggestions[activeSuggIdx]; if (!ac) return ''; const sa = stockModel(ac), w = sa.unknown || sa.split ? (sa.short || sa.note) : ''; return w ? `<div class="needs-dd-why" data-dd-stkwhy role="note">السبب: ${esc(w)}</div>` : ''; })() /* R115: the reason is said once, for the highlighted result */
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
  currentSuggestions = searchCatalog(q, 10);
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
    showNoteToast(`«${dn(existing.name)}» كان في الطلبية — الكمية بقت ×${fmt(existing.qty)} (زوّدنا 1)`); /* R97: re-adding says so, with the new quantity */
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
    if (memoQty) showNoteToast(`اتضاف ${dn(newItem.name)} ×${fmt(memoQty)} — نفس كميته قبل ما اتشال`);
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
  const ar = $('needsAddRow'); if (ar && ar.getClientRects().length) top = Math.max(top, ar.getBoundingClientRect().bottom + 6); /* R114 (Nova 7): never over «+ أضف صنف» */
  if (top + 80 > innerHeight - 6) { const rc = $('needsRecap'); if (rc && rc.getClientRects().length) return Math.round(rc.getBoundingClientRect().top + 4); } /* no room under the add row → float over the (read-only) summary strip */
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
  showUndoToast(`اتشال ${dn(target.name)} ×${fmt(oldQty)}`);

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
      if (NOSUP(l)) return; const sup = l.supplier;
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
  active.forEach(i => { const q = Number(i.qty) || 0, p = itemPriceNumber(i) || 0; if (q > BIG_Q) warn.push(`«${dn(i.name)}»: كمية ${fmt(q)} علبة (أكتر من ${fmt(BIG_Q)}) — إجماليها ${fmtMoney(q * p)} ج.م`); });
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
  const totalBoxes = active.reduce((s, i) => s + (Number(i.qty) || 0) + Math.max(0, Math.floor(Number(i.bonus) || 0)), 0); /* R101: the bonus boxes are boxes too */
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
    totalQty: totalBoxes, /* R101: boxes INCLUDING the bonus, the same number as the card */
    estimatedTotal: hasEcon(active) ? orderTotals(active).net : estimatedTotal,
    grossTotal: estimatedTotal,
    orderDiscPct: working.orderDisc || 0,
    unknownCost,
    items: active.map(i => ({
      key: i.key,
      code: i.code || '',
      name: i.name,
      qty: Number(i.qty) || 1,
      stock: numberOrNull(i.stock),
      supplier: itemSupplierLabel(i),
      pendSup: pendSupOf(i) || undefined,
      price: itemPriceNumber(i),
      discPct: Number(i.discPct) || 0,
      bonus: Number(i.bonus) || 0,
      reason: (i.suggested && !i.manuallyAdded) ? (formulaText(i) || '') : (i.manuallyAdded ? 'كمية يدوية' : '')
    })),
    groups
  };
  if (dUna(draft).length) recalcDraft(draft); /* R105 (Nova 4): the lines with no supplier are outside the count, the money and the message */

  /* one prepare = one draft: the same list pressed again changes nothing, a changed list edits the same draft in place */
  const sig = orderSig(draft.items, draft.orderDiscPct);
  let changeText = '';
  let sameDraft = false, editedDraft = false;
  try {
    const list = loadDraftsList();
    const ei = working.editingId ? list.findIndex(x => x.id === working.editingId) : -1, slot = ei >= 0 ? ei : 0; /* R97: a draft re-opened for editing is saved back INTO ITSELF, not into the newest one */
    const cur = list[slot];
    if (cur && cur.state === 'local-draft') {
      const curSig = orderSig(cur.items, cur.orderDiscPct);
      if (curSig === sig) { sameDraft = true; draft.id = cur.id; draft.savedAt = cur.savedAt; draft.by = cur.by || draft.by; draft.ap = cur.ap || draft.ap; draft.poIds = cur.poIds || []; }
      else {
        editedDraft = true; draft.id = cur.id; draft.poIds = cur.poIds || [];
        const ck = l => l.key || l.code || l.name, was = new Map((cur.items || []).map(l => [ck(l), l])), now = new Set(draft.items.map(ck)), ch = [];
        draft.items.forEach(l => { const o = was.get(ck(l)); if (!o) ch.push(`«${dn(l.name)}» اتضاف`); else { if ((o.price ?? null) !== (l.price ?? null)) ch.push(`سعر «${dn(l.name)}» ${o.price != null ? fmtMoney(o.price) : 'غير معروف'} ← ${l.price != null ? fmtMoney(l.price) : 'غير معروف'} ج.م`); if (Number(o.qty) !== Number(l.qty)) ch.push(`كمية «${dn(l.name)}» ${fmt(o.qty)} ← ${fmt(l.qty)}`); } });
        (cur.items || []).forEach(l => { if (!now.has(ck(l))) ch.push(`«${dn(l.name)}» اتشال`); });
        changeText = ch.slice(0, 6).join(' · ');
      }
    }
    draft.poIds = syncLocalPurchaseOrders(draft);
    if (cur && cur.state === 'local-draft') list[slot] = draft; else list.unshift(draft);
    lastDraftObj = draft;
    localStorage.setItem(DRAFT, JSON.stringify(draft));
    saveDraftsList(list);
  } catch {}

  lastDraftText = draftText(draft);

  updateDraftsCountUI();
  { const nU = Number(draft.unassignedCount) || 0, nOk = nU ? Math.max(0, active.length - nU) : active.length, cnt = nU ? `${fmt(nOk)} صنف قابل للطلب + ${fmt(nU)} من غير مورد خارجها` : `${fmt(nOk)} صنف`; /* R108 (Nova 4): ONE honest number — the title counts what the body counts (orderable lines); the excluded ones are named apart */
  if ($('localDraftTitle')) $('localDraftTitle').textContent = sameDraft ? `المسودة ${dno(loadDraftsList().length)} متجهّزة بالفعل (${cnt}) — ما اتكررتش` : editedDraft ? `اتحدّثت نفس المسودة ${dno(loadDraftsList().length)} (${cnt}) — ما اتعملتش مسودة جديدة` : `اتجهّزت الطلبية — مسودة ${dno(loadDraftsList().length)} (${cnt})`; }
  if ($('localDraftBody')) {
    renderDraftDialog(draft); /* R102: ONE renderer — it also re-draws when «إظهار الأسعار» is switched */
  }
  if ($('localDraftStatus')) $('localDraftStatus').textContent = (sameDraft ? 'مفيش تغيير عن آخر مسودة. ' : editedDraft && changeText ? 'اللي اتغيّر: ' + changeText + '. ' : 'اتحفظت المسودة على الجهاز. ') + ((draft.poIds || []).length ? 'اتسجّلت في «أوامر الشراء» بحالة «مسودة» — مفيش حاجة اتبعتت للمورد.' : '') + ' ' + ['جهّزها: ' + (draft.by || 'غير مسجّل'), draft.ap ? 'اعتمد الشاشة: ' + draft.ap : '', new Date(draft.savedAt).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' })].filter(Boolean).join(' · ');
  try { refreshWaNote(); } catch { /* note only */ }
  if ($('localDraftDialog') && !$('localDraftDialog').open) $('localDraftDialog').showModal();
}

/* R98: names are shown clean (a machine code in brackets and stray dots are display-only noise; the stored name is never changed) */
const INV = n => { try { const I = INTEL(); return I && I.invLabel ? I.invLabel(n) : String(n == null ? '' : n); } catch { return String(n == null ? '' : n); } };
const spaceNum = t => String(t).replace(/(\d)(?=[\u0600-\u06FF])/g, '$1 ').replace(/([\u0600-\u06FF])(?=\d)/g, '$1 '); /* R112: «20قرص» / «500مجم» — a digit never touches an Arabic letter on the screen */
function dno(n) { return '\u2066#' + fmt(n) + '\u2069'; } /* R116: «مسودة #3» keeps the # on the right side of the number in an RTL line */
function dn(n) { try { const I = INTEL(); return spaceNum(I && I.displayName ? I.displayName(n) : String(n == null ? '' : n)); } catch { return spaceNum(String(n == null ? '' : n)); } }
function formulaText(item) { const h = formulaLine(item); return h ? h.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"') : ''; }
function orderSig(its, od) { return (its || []).map(l => (l.key || l.code || l.name) + ':' + l.qty + ':' + (l.price ?? '') + ':' + (l.discPct || 0) + ':' + (l.bonus || 0)).sort().join('|') + '|od' + (od || 0); }
function liveOrderSig() { const act = items.filter(i => !i.issue && Number(i.qty) > 0); return act.length ? orderSig(act.map(i => ({ key: i.key, code: i.code || '', name: i.name, qty: Number(i.qty) || 1, price: itemPriceNumber(i), discPct: Number(i.discPct) || 0, bonus: Number(i.bonus) || 0 })), working.orderDisc || 0) : ''; }
function draftOverlap(d, idx) { /* R107 (Nova 8): an OPEN older draft says exactly why it is open: nobody newer has its supplier, or a newer one has only some of them */
  try { const L = loadDraftsList(), mine = draftSuppliers(d); for (let j = 0; j < idx; j++) { const nw = L[j]; if (!nw || nw.state === 'cancelled') continue; const sp = draftSuppliers(nw), hit = mine.filter(m => sp.includes(m)); if (hit.length) return { num: L.length - j, idx: j, shared: hit, missing: mine.filter(m => !sp.includes(m)) }; } } catch { /* none */ }
  return null;
}
function draftDrift(d) { /* R107 (Nova 8): the lines whose saved price is no longer the line supplier's LAST real purchase price */
  const I = INTEL(), out = []; if (!I || !d || d.state !== 'local-draft') return out;
  const ix = buysIdx();
  (d.items || []).forEach(l => { if (!l || NOSUP(l)) return; const mine = I.bySupplier(I.buysFor(ix, l)).find(r => r.supplier === String(l.supplier).trim()); if (!mine) return; const cur = Number(l.price); if (!(cur > 0) || Math.abs(cur - mine.price) >= 0.005) out.push({ l, from: Number.isFinite(cur) && cur > 0 ? cur : null, to: mine.price, who: mine.supplier + (mine.date ? ' · ' + mine.date : '') }); });
  return out;
}
function repriceDraft(idx) { /* one press: re-check every line against the last real purchase and write the new prices (never touches quantities, suppliers or a sent draft) */
  const L = loadDraftsList(), d = L[idx]; if (!d || d.state !== 'local-draft') return null;
  const dr = draftDrift(d); dr.forEach(x => { x.l.price = x.to; });
  recalcDraft(d); d.pricesCheckedAt = new Date().toISOString(); d.pricesCheckNote = dr.length ? dr.map(x => `${dn(x.l.name)} ${x.from != null ? fmtMoney(x.from) : 'غير معروف'} ← ${fmtMoney(x.to)}`).join(' · ') : '';
  L[idx] = d; saveDraftsList(L); if (idx === 0) { try { localStorage.setItem(DRAFT, JSON.stringify(d)); } catch { /* kept */ } }
  try { d.poIds = syncLocalPurchaseOrders(d); L[idx] = d; saveDraftsList(L); } catch { /* orders sync only */ }
  return { n: (d.items || []).filter(l => !NOSUP(l)).length, changed: dr.length, note: d.pricesCheckNote };
}
function draftIsStale(d, idx) { /* R101: the newest draft (or the one being edited) no longer matches the card in front of the cashier → say so, never a silent old copy */ try { if (!d || d.state !== 'local-draft') return false; if (!(idx === 0 || working.editingId === d.id)) return false; const live = liveOrderSig(); return !!live && live !== orderSig(d.items, d.orderDiscPct); } catch { return false; } }
const STALE_MSG = 'المسودة دي قديمة — الطلبية اتغيّرت بعدها. الإرسال والطباعة متوقفين لحد ما تدوس «حدّث المسودة».';
function staleDraftNow(d) { try { if (!d) return false; const L = loadDraftsList(), i = L.findIndex(x => x && x.id === d.id); return i >= 0 && draftIsStale(L[i], i); } catch { return false; } } /* R102 (Nova decision 3): a stale draft can be flagged, but NOT sent or copied until it is re-prepared */
function supersededBy(d) {
  try {
    if (!d || d.state === 'cancelled') return null; const L = loadDraftsList(), i = L.findIndex(x => x && x.id === d.id); if (i <= 0) return null; /* R106 (Nova 6): an already-SENT draft is locked too once a newer non-cancelled draft of the same supplier exists */
    const mine = draftSuppliers(L[i]); if (!mine.length) return null; const key = mine.slice().sort().join('|');
    for (let j = 0; j < i; j++) { const nw = L[j]; if (!nw || nw.state === 'cancelled') continue; const sp = draftSuppliers(nw); if (sp.length && (sp.slice().sort().join('|') === key || mine.every(m => sp.includes(m)))) return { d: nw, idx: j, num: L.length - j }; } /* R107 (Nova 8): a newer draft that holds ALL of this one's suppliers covers it (same supplier, or the same plus others) */
    return null;
  } catch { return null; }
}
const SUPERSEDED_MSG = n => `مقفولة — فيه مسودة أحدث لنفس المورد`; /* R112: the button next to it names the newer draft (#n) */
const NOSUP_MSG = 'مقفولة — من غير مورد';
function lockOf(d) { /* R105 (Nova 2): a draft with no supplier is its own group and never leaves; an older draft of the same supplier group is locked while a newer non-cancelled one exists. The reason and the way out are always shown */
  try {
    if (!d || d.state === 'cancelled') return null; const L = loadDraftsList(), i = L.findIndex(x => x && x.id === d.id);
    if (!draftSuppliers(d).length) { let nw = null; for (let j = 0; j < i; j++) if (L[j] && L[j].state !== 'cancelled') { nw = { idx: j, num: L.length - j }; break; } return { kind: 'nosup', msg: NOSUP_MSG, newer: nw }; }
    const sp = supersededBy(d); return sp ? { kind: 'sup', msg: SUPERSEDED_MSG(sp.num), newer: { idx: sp.idx, num: sp.num } } : null;
  } catch { return null; }
}
function blockIfStale(d) { const sp = lockOf(d); if (sp) { const m = sp.msg; window.__lastBlocked = m; try { visSay('⛔ ' + m); } catch { /* message only */ } if ($('localDraftStatus')) $('localDraftStatus').textContent = '⛔ ' + m; return true; } if (!staleDraftNow(d)) return false; window.__lastBlocked = STALE_MSG; try { visSay('⛔ ' + STALE_MSG); } catch { /* message only */ } if ($('localDraftStatus')) $('localDraftStatus').textContent = '⛔ ' + STALE_MSG; return true; }
function renderDraftDialog(draft) { /* R102: the dialog header + every line follow the «إظهار الأسعار للمورد» switch; OFF = names, boxes and bonus only (no price, no total, no effective price) */
  const body = $('localDraftBody'); if (!body || !draft) return; const full = draft; draft = dUna(draft).length ? recalcDraft(outD(draft)) : draft;
  const it = draft.items || [], P = waWithPrices(), I = INTEL(), una = dUna(full), lk = lockOf(full);
  const qty = it.reduce((a, l) => a + (Number(l.qty) || 0), 0), bonus = it.reduce((a, l) => a + Math.max(0, Math.floor(Number(l.bonus) || 0)), 0), boxes = qty + bonus;
  const eco = (Number(draft.orderDiscPct) || 0) > 0 || it.some(l => (Number(l.discPct) || 0) > 0 || (Number(l.bonus) || 0) > 0), unk = Number(draft.unknownCost) || 0;
  const money = P ? `<div><span>${eco ? 'الصافي بعد الخصم' : 'التكلفة التقديرية'}</span><b>${draft.estimatedTotal > 0 ? fmtMoney(draft.estimatedTotal) + ' ج.م' : 'تكلفة غير معروفة'}</b>${draft.estimatedTotal > 0 && unk ? `<small>${fmt(unk)} صنف تكلفته غير معروفة (خارج الإجمالي)</small>` : ''}</div>` : '';
  body.innerHTML = (lk ? `<div class="needs-draft-stale needs-draft-sup" data-draft-superseded data-lock-kind="${lk.kind}" role="status"><span class="needs-draft-lockmsg">🔒 ${esc(lk.msg)}</span><span class="needs-draft-lockbtns">${lk.kind === 'nosup' ? '<button type="button" class="secondary" data-dlg-assign>عيّن مورد</button>' : ''}${lk.newer ? (lk.kind === 'nosup' ? `<button type="button" class="secondary" data-dlg-merge="${lk.kind === 'nosup' ? 'x' : ''}">ادمج في الأحدث (${dno(lk.newer.num)})</button>` : `<button type="button" class="secondary" data-dlg-open="${lk.newer.idx}">افتح الأحدث (${dno(lk.newer.num)})</button>`) : ''}</span></div>` : '')
    + (una.length && !(lk && lk.kind === 'nosup') ? `<div class="needs-draft-stale needs-draft-una" data-draft-una role="status">${exclLine(una)}<button type="button" class="secondary" data-dlg-assign>عيّن مورد</button></div>` : '')
    + `<div class="needs-draft-kpis${P ? '' : ' noprice'}" data-draft-kpis>`
    + `<div><span>الأصناف</span><b>${fmt(it.length)}</b></div>`
    + `<div><span>إجمالي العلب</span><b>${fmt(boxes)}</b> ${bonus > 0 ? `<small>${fmt(qty)} مدفوع + ${fmt(bonus)} بونص</small>` : ''}</div>`
    + money + `</div>`
    + (P ? '' : `<p class="needs-draft-pricesoff" data-draft-pricesoff>الأسعار مخفية — الواتساب والنسخ هيطلعوا بأسماء وكميات وبونص بس.</p>`)
    + `<ul class="needs-draft-lines" data-draft-lines>${it.map(l => { const sup = l.supplier && l.supplier !== '—' ? esc(l.supplier) : '';
      const eco2 = P && l.price != null ? esc(I ? I.econText(l) : '') : '';
      return `<li><span class="dl-name" dir="auto">${esc(dn(l.name))}</span><b class="dl-qty">× ${fmt((Number(l.qty) || 0) + Math.max(0, Math.floor(Number(l.bonus) || 0)))}${l.bonus > 0 ? ` <i>(${fmt(l.qty)} + ${fmt(l.bonus)} بونص)</i>` : ''}</b>${sup || eco2 ? `<small class="dl-sub">${sup}${P && l.price != null ? (sup ? ' · ' : '') + 'سعر العلبة ' + fmtMoney(l.price) + ' ج.م' + (l.discPct > 0 ? ' · خصم ' + fmt(l.discPct) + '%' : '') + (l.discPct > 0 || l.bonus > 0 ? ' · ' + (draftLineMoney(l) ? esc(draftLineMoney(l)) : '') : '') : ''}</small>` : ''}</li>`; }).join('')}</ul>`; try { applyLockUI(); } catch { /* buttons only */ }
}
function draftLineMoney(l) { const I = INTEL(), n = I ? I.lineNet(l) : null; return n && n.known ? 'صافي ' + fmtMoney(n.paid) + ' ج.م' + (n.eff !== null ? ' · فعلي ' + fmtMoney(n.eff) + ' ج.م للعلبة' : '') : ''; }
function draftText(d, opt) { /* the order as plain text: copy, WhatsApp, print and export all use it; opt.noPrices (R100) drops every price and the total */
  d = outD(d); if (opt && opt.noPrices) return draftTextNoPrices(d);
  const I = INTEL(), tot = I ? I.orderNet(d.items || [], d.orderDiscPct) : null;
  const eco = !!(tot && (tot.orderDisc > 0 || (d.items || []).some(l => l.discPct > 0 || l.bonus > 0)));
  return `${draftHead(d)}\n`
    + (d.items || []).map((l, i) => { /* R101: the same net economics as the card — boxes incl. the bonus, the visible discount, the net money and the effective price per box */ const et = I ? I.econText(l) : fmt(l.qty) + ' علبة'; return `${i + 1}. ${dn(l.name)} × ${et}${l.supplier && l.supplier !== '—' ? ' — ' + l.supplier : ''}${l.price != null ? ' (سعر العلبة ' + fmtMoney(l.price) + ' ج.م)' : ''}`; }).join('\n')
    + (tot && tot.gross > 0 ? (eco ? `\nقبل الخصم: ${fmtMoney(tot.gross)} ج.م${tot.afterLine !== tot.gross ? ` · بعد خصم الأصناف: ${fmtMoney(tot.afterLine)}` : ''}${tot.orderDisc > 0 ? ` · خصم الطلبية ${fmt(tot.orderDiscPct)}%: −${fmtMoney(tot.orderDisc)}` : ''}\nالصافي: ${fmtMoney(tot.net)} ج.م` : `\nالإجمالي التقديري: ${fmtMoney(tot.gross)} ج.م`) + (tot.unknown ? ` (${fmt(tot.unknown)} صنف تكلفته غير معروفة)` : '') : '\nالتكلفة التقديرية: تكلفة غير معروفة');
}
function draftHead(d) { const it = d.items || [], q = it.reduce((a, l) => a + (Number(l.qty) || 0), 0), b = it.reduce((a, l) => a + Math.max(0, Math.floor(Number(l.bonus) || 0)), 0); return `طلبية NOVA Rx (${fmt(it.length)} صنف · ${fmt(q + b)} علبة${b > 0 ? ` = ${fmt(q)} مدفوع + ${fmt(b)} بونص` : ''})`; }
function draftTextNoPrices(d) { /* R100 (Nova): «إظهار الأسعار للمورد» off — names, quantities and bonus only; no price, no discount figure, no total */
  d = outD(d); const it = d.items || [];
  return `${draftHead(d)}\n`
    + it.map((l, i) => { const I = INTEL(); return `${i + 1}. ${dn(l.name)} × ${I ? I.econText(l, { prices: false }) : fmt(l.qty) + ' علبة'}`; }).join('\n');
}
let waPrices = true; /* the «إظهار الأسعار للمورد» switch — ON by default */
function waWithPrices() { const c = document.getElementById('waShowPrices'); return c ? !!c.checked : waPrices; }
function draftSuppliers(d) { return [...new Set((d.items || []).map(l => String(l.supplier || '').trim()).filter(v => v && v !== '—' && !isNoSupName(v)).concat(d.supplier && !isNoSupName(d.supplier) ? [String(d.supplier).trim()] : []))]; }
/* R105 (Nova 4): a line with NO supplier never rides in a supplier's draft, message or total — it is listed apart, left out of the money, and has an «عيّن مورد» button */
const NOSUP = l => { const s = String(l && l.supplier || '').trim(); return !s || s === '—' || isNoSupName(s); };
const dUna = d => (d && d.items || []).filter(NOSUP);
const exclLine = l => { const p = l.filter(x => x.pend || x.pendSup), pl = l.filter(x => !(x.pend || x.pendSup)); return `⚠ ${fmt(l.length)} صنف من غير مورد — خارج الإجمالي والرسالة: ${[pl.length ? esc(pl.slice(0, 4).map(x => dn(x.name)).join('، ')) : '', p.length ? esc(pendTxt(p).replace(/^ — /, '')) : ''].filter(Boolean).join(' — ')}`; }; /* R109 (Nova 3): ONE sentence for the draft window and the line under the green button */
const pendTxt = a => a.length ? ` — ${a.map(l => '«' + dn(l.name) + '»: مورده ' + (l.pend || l.pendSup) + ' بس وسعره مجهول').join('، ')} (سجّل سعر)` : ''; /* R108 (Nova 3) */
function outD(d) { return d && dUna(d).length ? { ...d, items: (d.items || []).filter(l => !NOSUP(l)) } : d; }
function recalcDraft(d) { const a = (d.items || []).filter(l => !NOSUP(l)), I = INTEL(), t = I ? I.orderNet(a, d.orderDiscPct) : null; d.itemCount = a.length; d.unassignedCount = (d.items || []).length - a.length; d.totalQty = a.reduce((s, l) => s + (Number(l.qty) || 0) + Math.max(0, Math.floor(Number(l.bonus) || 0)), 0); d.unknownCost = a.filter(l => l.price == null).length; d.grossTotal = t ? t.gross : a.reduce((s, l) => s + (l.price != null ? (Number(l.price) || 0) * (Number(l.qty) || 0) : 0), 0); d.estimatedTotal = t ? t.net : d.grossTotal; return d; }
function waDraftFor(sup, its) { /* R107 (Nova 7): the order lines of ONE supplier, as a throw-away draft the SAME preview window can show — nothing is saved, nothing is sent until the press inside the preview */
  const lines = its.map(i => ({ key: i.key, code: i.code || '', name: i.name, qty: Number(i.qty) || 1, stock: numberOrNull(i.stock), supplier: sup, price: itemPriceNumber(i), discPct: Number(i.discPct) || 0, bonus: Number(i.bonus) || 0, reason: '' }));
  const d = { version: 2, id: '__wa-' + sup, savedAt: new Date().toISOString(), by: whoNow(), state: 'local-draft', days: prefs.days, suppliers: [sup], orderDiscPct: working.orderDisc || 0, unknownCost: lines.filter(l => l.price === null).length, items: lines, groups: [] };
  recalcDraft(d); return d;
}
function waOpenFor(sup, its) {
  const d = waDraftFor(sup, its); if (!d.items.length) return;
  const ex = items.filter(i => !i.issue && Number(i.qty) > 0 && itemSupplierLabel(i) === '—').map(i => ({ name: i.name, pend: pendSupOf(i) || undefined })); /* R108 (Nova 4): the summary's direct preview warns exactly like «جهّز» — the supplier-less lines are NOT in the message */
  msgPreview({ kind: 'wa', supplier: sup, draft: d, extraUna: ex, build: np => draftText(d, { noPrices: np }), done: () => visSay('اتفتح واتساب على ' + sup + ' بنص الطلبية — ' + fmt(d.items.length) + ' صنف.') });
}
const activeBySup = sup => items.filter(i => !i.issue && Number(i.qty) > 0 && itemSupplierLabel(i) === sup);
function waTargetOf(d) { /* the ONE supplier the draft goes to (a saved number or not); several suppliers → none */
  const sups = draftSuppliers(d); if (sups.length !== 1) return { name: '', phone: '', multi: sups.length > 1 };
  return { name: sups[0], phone: supplierPhone(sups[0]), multi: false };
}
function waPhone(p) { const d = String(p || '').replace(/[^\d]/g, ''); if (!d) return ''; return /^0\d{10}$/.test(d) ? '20' + d.slice(1) : d; } /* a saved Egyptian number 01x… gets the country code; nothing is ever made up */
function supplierPhone(name) { try { const pv = window.__novaSupplierProvider || parentWin().__novaSupplierProvider; const hit = pv && pv.suppliers ? pv.suppliers().find(x => String(x.name).trim() === String(name).trim()) : null; return hit ? waPhone(hit.phone) : ''; } catch { return ''; } }
function shareWhatsApp(text, supplierName) {
  const ph = supplierName ? supplierPhone(supplierName) : '', I = INTEL();
  const url = I ? I.waLink(text, ph) : 'https://wa.me/' + (ph || '') + '?text=' + encodeURIComponent(text);
  window.__lastWa = { url, phone: ph, text };
  try { window.open(url, '_blank', 'noopener'); } catch { /* the link stays in __lastWa */ }
  visSay(ph ? '✓ اتفتح واتساب على رقم ' + (supplierName || '') + ' بنص الطلبية' + (waWithPrices() ? '' : ' (من غير أسعار)') : supplierName ? 'مفيش رقم واتساب محفوظ للمورد ده (' + supplierName + ') — اتفتح واتساب بنص الطلبية للمشاركة العامة، اختار المورد من هناك' : '✓ اتفتح واتساب بنص الطلبية — اختار المورد من هناك');
  return { url, phone: ph };
}
/* R103 (Nova): NOTHING is copied or sent before the cashier has SEEN the whole message. Every copy / WhatsApp entry point opens this preview (from the same spot), its text is the very string that is then copied / shared (window.__lastCopy / __lastWa), and the «إظهار الأسعار للمورد» switch lives inside it, so what you see is always what leaves. */
let pvState = null;
function msgPreview(o) { /* o = { kind: 'wa'|'copy', build: noPrices => text, supplier, title, done(text) } */
  let dlg = $('msgPreviewDlg');
  if (!dlg) {
    dlg = document.createElement('dialog'); dlg.id = 'msgPreviewDlg'; dlg.className = 'needs-dialog pv-dlg'; dlg.setAttribute('aria-labelledby', 'pvTitle');
    dlg.innerHTML = '<div class="dialog-head"><h2 id="pvTitle">معاينة الرسالة قبل الإرسال</h2><button type="button" class="close" data-pv-x aria-label="إغلاق المعاينة">×</button></div>'
      + '<div class="dialog-body"><p class="pv-to" data-pv-to></p><p class="pv-una" data-pv-una role="alert" hidden></p><label class="pv-prices"><input type="checkbox" id="pvPrices"><span>إظهار الأسعار للمورد</span></label><div class="pv-phone" data-pv-phone hidden><label for="pvPhone">رقم واتساب المورد <b data-pv-phone-sup></b></label><input id="pvPhone" type="tel" inputmode="tel" dir="ltr" autocomplete="off" placeholder="01xxxxxxxxx"><small>هيتحفظ على المورد مرة واحدة، وبعدها الإرسال يروح لرقمه مباشرة من غير سؤال.</small><p class="pv-phone-err" data-pv-phone-err role="alert" hidden></p></div><pre class="pv-text" data-pv-text tabindex="0" dir="auto"></pre><p class="hint pv-hint">ده النص نفسه حرفيًا اللي هيتنسخ أو يتبعت — مفيش حاجة بتتغيّر بعد ما تضغط.</p></div>'
      + '<div class="dialog-actions"><button type="button" class="primary" data-pv-ok></button><button type="button" class="secondary" data-pv-cancel>رجوع</button></div>';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', e => {
      if (e.target.closest('[data-pv-x],[data-pv-cancel]')) { try { dlg.close(); } catch { /* closed */ } return; }
      if (e.target.closest('[data-pv-ok]') && pvState) pvConfirm();
    });
    dlg.querySelector('#pvPrices').onchange = e => { waPrices = e.target.checked; const c = $('waShowPrices'); if (c) { c.checked = waPrices; try { if (c.onchange) c.onchange(); } catch { /* dialog redraw only */ } } pvRender(); };
    dlg.addEventListener('close', () => { pvState = null; });
    dlg.querySelector('#pvPhone').addEventListener('input', e => { if (pvState && pvState.supplier) pendSet(pvState.supplier, e.target.value); pvRender(true); });
    dlg.querySelector('#pvPhone').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const b = dlg.querySelector('[data-pv-ok]'); if (b) b.click(); } });
  }
  pvState = o; pvRender();
  if (!dlg.open) { try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); } }
  try { dlg.querySelector('[data-pv-cancel]').focus({ preventScroll: true }); } catch { /* focus is cosmetic */ } /* R110 (fan-boy 12): the safe «رجوع» has the focus on open — the send button is never active at open */
}
const waPend = {}; /* R105 (Nova 3): a number typed in ANY window stays until it is saved — the next window opens with it filled */
function pendGet(n) { try { return waPend[n] || (JSON.parse(sessionStorage.getItem('novaPurWaPendV1') || '{}')[n]) || ''; } catch { return waPend[n] || ''; } }
function pendSet(n, v) { waPend[n] = v; try { const m = JSON.parse(sessionStorage.getItem('novaPurWaPendV1') || '{}'); if (v) m[n] = v; else delete m[n]; sessionStorage.setItem('novaPurWaPendV1', JSON.stringify(m)); } catch { /* memory only */ } }
function phoneOk(raw) { const dg = waPhone(String(raw || '').trim()); return dg.length >= 11 && dg.length <= 15; }
function pvRender(keepText) {
  const dlg = $('msgPreviewDlg'); if (!dlg || !pvState) return; const o = pvState, noP = !waWithPrices();
  if (!keepText) { o.text = String(o.build(noP)); dlg.querySelector('#pvPrices').checked = !noP; dlg.querySelector('.pv-prices').hidden = !!o.fixed; dlg.querySelector('[data-pv-text]').textContent = o.text; }
  const t = o.supplier ? { name: o.supplier, phone: supplierPhone(o.supplier) } : null, need = o.kind === 'wa' && t && !t.phone, inp = dlg.querySelector('#pvPhone');
  if (need && !keepText && !inp.value) inp.value = pendGet(t.name);
  const typed = need && phoneOk(inp.value);
  dlg.querySelector('[data-pv-to]').textContent = o.kind === 'copy' ? 'هيتنسخ النص ده على الحافظة (من غير ما يتبعت لحد).' : t && t.phone ? 'هيتفتح واتساب مباشرة على رقم ' + t.name + ' المحفوظ (' + t.phone + ') بالنص ده.' : t ? (typed ? 'هيتحفظ الرقم ده على المورد ' + t.name + ' وهيتفتح واتساب مباشرة على رقمه بالنص ده.' : 'اكتب رقم واتساب المورد ' + t.name + ' تحت — هيتحفظ عليه وهيتفتح واتساب مباشرة على رقمه (مش مشاركة عامة).') : 'هيتفتح واتساب بالنص ده للمشاركة العامة (من غير رقم) وانت تختار المورد من هناك.';
  dlg.querySelector('[data-pv-ok]').textContent = o.kind === 'copy' ? 'انسخ النص ده' : t && !t.phone ? 'احفظ الرقم وافتح واتساب' : t ? 'افتح واتساب بالنص ده' : 'افتح واتساب (مشاركة عامة)';
  const ph = dlg.querySelector('[data-pv-phone]'); ph.hidden = !need; dlg.querySelector('[data-pv-phone-sup]').textContent = need ? '«' + t.name + '»' : '';
  if (!need || typed) { const er = dlg.querySelector('[data-pv-phone-err]'); er.hidden = true; er.textContent = ''; }
  const un = dlg.querySelector('[data-pv-una]'), ul = o.draft ? dUna(o.draft).concat(o.extraUna || []) : []; un.hidden = !ul.length; un.textContent = ul.length ? '⚠ ' + fmt(ul.length) + ' صنف من غير مورد مش داخلين في الرسالة ولا الإجمالي: ' + ul.slice(0, 3).map(l => dn(l.name)).join('، ') + (ul.length > 3 ? '…' : '') + pendTxt(ul.filter(l => l.pend || l.pendSup)) + ' — عيّن لهم مورد من المسودة.' : '';
}
async function pvConfirm() {
  const o = pvState, dlg = $('msgPreviewDlg'); if (!o || !dlg) return; const text = o.text;
  if (o.kind === 'copy') {
    window.__lastCopy = text;
    let ok = true; try { await navigator.clipboard.writeText(text); } catch { ok = false; }
    if (ok) visSay('✓ اتنسخت الطلبية'); else visSay('تعذّر النسخ تلقائي — استخدم «تصدير» أو «واتساب»');
    try { if (o.done) o.done(ok, text); } catch { /* status only */ }
  } else {
    if (o.supplier && !supplierPhone(o.supplier)) {
      const inp = dlg.querySelector('#pvPhone'), er = dlg.querySelector('[data-pv-phone-err]'), raw = String(inp.value || '').trim();
      if (!phoneOk(raw)) { er.hidden = false; er.textContent = 'اكتب رقم واتساب صحيح للمورد (مثلًا 01012345678) — الرقم الحالي مش مظبوط.'; try { inp.focus(); } catch { /* focus only */ } return; }
      if (!ensureSupplierRecord(o.supplier, raw)) { er.hidden = false; er.textContent = 'تعذّر حفظ الرقم على الجهاز.'; return; }
      inp.value = ''; pendSet(o.supplier, ''); try { const w = $('waPhoneInput'); if (w) w.value = ''; } catch { /* field only */ } visSay('✓ اتحفظ رقم واتساب «' + o.supplier + '» على المورد'); try { renderDraftsDialog(); } catch { /* list redraw only */ }
    }
    shareWhatsApp(text, o.supplier || ''); try { if (o.done) o.done(true, text); } catch { /* status only */ }
  }
  try { dlg.close(); } catch { /* closed */ }
}
/* R98: every action says what happened ON SCREEN (a strip at the top of the page), not only in a hidden status line */
function visSay(msg) { try { if (window.novaVisibleSay) window.novaVisibleSay(document, msg); } catch { /* cosmetic */ } }
function printDraft(d) {
  d = outD(d); const I = INTEL(), tot = I ? I.orderNet(d.items || [], d.orderDiscPct) : { net: 0, gross: 0 };
  const rows = (d.items || []).map((l, i) => { const n = I ? I.lineNet(l) : { paid: 0, eff: null }; return `<tr><td>${i + 1}</td><td>${esc(dn(l.name))}</td><td>${fmt(l.qty)}</td><td>${l.bonus ? fmt(l.bonus) : '—'}</td><td>${fmt((Number(l.qty) || 0) + (Number(l.bonus) || 0))}</td><td>${l.discPct ? fmt(l.discPct) + '%' : '—'}</td><td>${esc(l.supplier && l.supplier !== '—' ? l.supplier : '—')}</td><td>${l.price != null ? fmtMoney(l.price) : '—'}</td><td>${l.price != null && n.eff !== null ? fmtMoney(n.eff) : '—'}</td><td>${l.price != null ? fmtMoney(n.paid) : '—'}</td></tr>`; }).join('');
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>طلبية NOVA Rx</title><style>body{font:15px Cairo,Tahoma,sans-serif;color:#111;margin:24px}h1{font-size:20px;margin:0 0 4px}small{color:#444}table{border-collapse:collapse;width:100%;margin-top:14px}th,td{border:1px solid #888;padding:6px 8px;text-align:right}th{background:#eee}tfoot td{font-weight:700}</style></head><body><h1>طلبية — صيدلية السوسي</h1><small>${esc(new Date(d.savedAt || Date.now()).toLocaleString('ar-EG'))}${d.by ? ' · جهّزها: ' + esc(d.by) : ''}</small><table><thead><tr><th>#</th><th>الصنف</th><th>الكمية</th><th>بونص</th><th>إجمالي العلب</th><th>خصم</th><th>المورد</th><th>السعر</th><th>الفعلي للعلبة</th><th>الصافي</th></tr></thead><tbody>${rows}</tbody><tfoot><tr><td colspan="9">قبل الخصم</td><td>${fmtMoney(tot.gross)}</td></tr>${tot.orderDisc > 0 ? `<tr><td colspan="9">خصم الطلبية ${fmt(tot.orderDiscPct)}%</td><td>−${fmtMoney(tot.orderDisc)}</td></tr>` : ''}<tr><td colspan="9">الصافي</td><td>${fmtMoney(tot.net)}</td></tr></tfoot></table></body></html>`;
  window.__lastPrintHtml = html;
  if (window.novaPrintPreview) { window.novaPrintPreview(html, 'معاينة طباعة — الطلبية', document); visSay('اتفتحت معاينة الطباعة — اضغط «اطبع» جواها.'); return; }
  try {
    const old = document.getElementById('purPrintFrame'); if (old) old.remove();
    const f = document.createElement('iframe'); f.id = 'purPrintFrame'; f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;inset-inline-start:-9999px;top:0;width:800px;height:600px;border:0';
    document.body.appendChild(f);
    const doc = f.contentDocument; doc.open(); doc.write(window.novaPrintHtml ? window.novaPrintHtml(html) : html); doc.close();
    setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch { /* the page is in __lastPrintHtml */ } }, 250);
  } catch { /* the page is in __lastPrintHtml */ }
}
function exportDraft(d) {
  d = outD(d); const I = INTEL(), q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const head = ['#', 'الصنف', 'الكمية', 'بونص', 'خصم %', 'المورد', 'السعر', 'المدفوع بعد الخصم', 'السعر الفعلي للعلبة'];
  const rows = (d.items || []).map((l, i) => { const n = I ? I.lineNet(l) : { paid: 0, eff: null }; return [i + 1, dn(l.name), l.qty, l.bonus || 0, l.discPct || 0, l.supplier && l.supplier !== '—' ? l.supplier : '', l.price != null ? l.price : '', l.price != null ? n.paid : '', n.eff !== null && n.eff !== undefined ? n.eff : '']; });
  const tot = I ? I.orderNet(d.items || [], d.orderDiscPct) : { gross: 0, net: 0, orderDisc: 0, orderDiscPct: 0 };
  rows.push([], ['', 'قبل الخصم', '', '', '', '', '', tot.gross], ['', 'خصم الطلبية %', '', '', '', '', '', tot.orderDiscPct || 0], ['', 'الصافي', '', '', '', '', '', tot.net]);
  const csv = '\ufeff' + [head, ...rows].map(r => r.map(q).join(',')).join('\r\n');
  const name = 'nova-order-' + new Date(d.savedAt || Date.now()).toISOString().slice(0, 10) + '.csv';
  window.__lastExport = { name, csv };
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  visSay('✓ اتصدّرت الطلبية — اتنزّل ملف ' + name);
  return name;
}
function markDraftSent(idx) { /* the order went to the supplier (phone / WhatsApp): its purchase orders become «مُرسل», so they wait in «طلبيات مستنية الاستلام» on the receive screen */
  const list = loadDraftsList(), d = list[idx]; if (!d || d.state !== 'local-draft') return;
  const st = window.novaPurchaseOrders && window.novaPurchaseOrders.store; let n = 0;
  (d.poIds || []).forEach(id => { try { st.send(id, { confirmed: true, by: whoNow() || 'orders' }); n++; } catch { /* already sent or cancelled */ } });
  d.state = 'sent'; d.sentAt = new Date().toISOString(); d.sentBy = whoNow();
  list[idx] = d; saveDraftsList(list); try { localStorage.setItem(DRAFT, JSON.stringify(list[0])); } catch { /* kept */ }
  if (working.editingId === d.id) working.editingId = '';
  saveWorking(); renderDraftsDialog(); updateDraftsCountUI();
  showNoteToast(`اتعلّمت إنها اتبعتت (${fmt(n)} أمر شراء) — هتلاقيها في «طلبيات مستنية الاستلام» على شاشة الاستلام`);
}
let editArmed = -1;
function editDraft(idx, btn, force) { /* R97: a saved draft opens again for editing — lines, quantities, discounts, bonus — and is saved back into itself */
  const d = loadDraftsList()[idx]; if (!d) return;
  const manual = working.addedItems.length || working.removedKeys.length || Object.keys(working.qtyOverrides).length;
  if (manual && working.editingId !== d.id && !force) { /* the current order has hand work: say so in plain sight, with two clear answers */
    const card = btn && btn.closest ? btn.closest('.needs-draft-card') : document.querySelector(`.needs-draft-card[data-draft-idx="${idx}"]`);
    if (card && !card.querySelector('.needs-draft-conf')) {
      const c = document.createElement('div'); c.className = 'needs-draft-conf'; c.setAttribute('role', 'alert');
      c.innerHTML = `<b>الطلبية الحالية فيها شغل بإيدك — هتتبدل بالمسودة دي.</b><span><button type="button" class="primary" data-draft-edit-yes="${idx}">أيوه، افتح وعدّل</button><button type="button" class="secondary" data-draft-edit-no>لأ، سيبها</button></span>`;
      card.appendChild(c); try { c.querySelector('[data-draft-edit-yes]').focus(); } catch { /* cosmetic */ }
    }
    return;
  }
  const keep = new Set((d.items || []).map(l => String(l.key)));
  const builtNow = new Set(items.filter(i => !i.manuallyAdded && !working.addedItems.some(a => a.key === i.key)).map(i => i.key));
  working.removedKeys = [...new Set([...items.filter(i => !keep.has(String(i.key))).map(i => i.key), ...working.removedKeys.filter(k => !keep.has(String(k)))])];
  working.qtyOverrides = {}; working.econ = {};
  working.addedItems = (d.items || []).filter(l => !builtNow.has(l.key)).map(l => ({ key: l.key, id: l.code || l.key, code: l.code || '', gtin: '', name: l.name, nameEn: '', stock: numberOrNull(l.stock), purchasePrice: numberOrNull(l.price), price: numberOrNull(l.price), qty: Number(l.qty) || 1, selected: true, manuallyAdded: true, allocations: [], unallocated: Number(l.qty) || 1 }));
  (d.items || []).forEach(l => { working.qtyOverrides[l.key] = Number(l.qty) || 1; if ((l.discPct || 0) > 0 || (l.bonus || 0) > 0) working.econ[l.key] = { d: l.discPct || 0, b: l.bonus || 0 }; if (l.supplier && l.supplier !== '—' && !supplierPicks()[l.key]) setPick(l.key, l.supplier); });
  working.orderDisc = Math.min(100, Math.max(0, Number(d.orderDiscPct) || 0)); working.editingId = d.id;
  saveWorking();
  try { const oi = $('orderDiscInput'); if (oi) oi.value = working.orderDisc > 0 ? String(working.orderDisc) : ''; } catch { /* cosmetic */ }
  if ($('draftsDialog').open) $('draftsDialog').close();
  hideUndoToast(); lastUndo = null; /* the old «اتشال» undo belongs to the order that was just replaced */
  rebuild();
  showNoteToast(`بتعدّل مسودة ${dno(loadDraftsList().length - idx)} (${fmt((d.items || []).length)} صنف) — «جهّز طلبية» بتحفظ التعديل فيها`);
  try { const w = $('needsTableWrap'); if (w) { w.scrollTop = 0; w.classList.remove('just-loaded'); void w.offsetWidth; w.classList.add('just-loaded'); setTimeout(() => w.classList.remove('just-loaded'), 2600); } const r = $('rows'); if (r && r.scrollIntoView) r.scrollIntoView({ block: 'nearest' }); } catch { /* cosmetic */ }
}

function fitDraftCards() { /* R103 (Nova): the drafts window shows WHOLE cards at rest (never a half card under the footer); when more wait below, a line says how many and the list scrolls */
  const dlg = $('draftsDialog'), body = dlg && dlg.querySelector('.dialog-body'), cue = $('draftsMore'); if (!body) return;
  body.style.removeProperty('max-height'); body.scrollTop = 0; if (cue) cue.hidden = true; body.onscroll = null;
  const cards = [...body.querySelectorAll('.needs-draft-card')];
  if (!dlg.open || cards.length < 2 || body.scrollHeight <= body.clientHeight + 2) return;
  const bt = body.getBoundingClientRect().top, ch = body.clientHeight; let last = -1;
  cards.forEach((c, i) => { if (c.getBoundingClientRect().bottom - bt <= ch - 2) last = i; });
  if (last >= 0 && last < cards.length - 1) body.style.maxHeight = Math.ceil(cards[last].getBoundingClientRect().bottom - bt + 2) + 'px';
  else if (last < 0) return;
  const upd = () => { const bb = body.getBoundingClientRect().bottom, below = cards.filter(c => c.getBoundingClientRect().top >= bb - 1).length; if (cue) { cue.hidden = below <= 0; cue.textContent = below > 0 ? `⬇ فيه ${fmt(below)} مسودة كمان تحت — اسحب القايمة بالماوس أو السكرول` : ''; } };
  body.onscroll = upd; upd();
}
window.addEventListener('resize', () => { try { fitDraftCards(); } catch { /* cosmetic */ } });
/* R110 (fan-boy 10): a draft card shows ONE main action and a «المزيد» menu — warnings after the first one wait inside the menu with the other actions */
function renderDraftsDialog() {
  const box = $('draftsList');
  if (!box) return;
  const list = loadDraftsList(), th = testHide(list, 'draft'), hideSet = new Set(list.filter(d => !th.shown.includes(d)));
  if (!th.shown.length) {
    box.innerHTML = (list.length ? '' : '<p class="hint">لسه مفيش مسودات محفوظة. اضغط «جهّز طلبية» لحفظ أول مسودة على الجهاز.</p>') + testLineHtml(th.bar, 'مسودة');
    return;
  }
  box.innerHTML = testLineHtml(th.bar, 'مسودة') + list.map((d, idx) => {
    if (hideSet.has(d)) return '';
    const dt = new Date(d.savedAt);
    const when = Number.isNaN(dt.getTime()) ? '' : dt.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + dt.toLocaleTimeString('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' }); /* R111 (fan-boy 7): «24 ديسمبر 2026 · 9:22 ص» — day, month name, year, time; never a reversed numeric date */
    const cnt = Array.isArray(d.items) ? d.items.length : (d.itemCount ?? 0), una = dUna(d), dv = una.length ? recalcDraft({ ...d, items: d.items }) : d; /* R105: a draft saved before this round may still carry a total with the supplier-less lines inside — the card always counts only the lines that go out */
    const qty0 = dv.totalQty ?? (Array.isArray(d.items) ? d.items.reduce((s, x) => s + (Number(x.qty) || 0) + Math.max(0, Math.floor(Number(x.bonus) || 0)), 0) : 0);
    const lineBoxes = l => (Number(l && l.qty) || 0) + Math.max(0, Math.floor(Number(l && l.bonus) || 0)), outQty = una.reduce((t, l) => t + lineBoxes(l), 0), qty = qty0, boxTxt = una.length ? (qty > 0 ? `${fmt(qty)} علبة بمورد + ${fmt(outQty)} علبة من غير مورد` : `${fmt(outQty)} علبة — كلها من غير مورد`) : `${fmt(qty)} علبة`; /* R109 (Nova 2): the card never says «0 علبة» next to a total of declared prices — it counts the boxes of the lines that stay out too */
    const est = d.version >= 2 ? numberOrNull(dv.estimatedTotal) : null, gross = d.version >= 2 ? numberOrNull(dv.grossTotal) : null;
    /* R70 (Nova #7): every draft shows WHAT is in it (names, count, total), a stale one is marked, and it can be deleted or merged under approval + reason */
    const names = (d.items || []).map(l => l && dn(l.name)).filter(Boolean), age = Number.isNaN(dt.getTime()) ? 0 : Math.floor((Date.now() - dt.getTime()) / 864e5);
    const nm = names.slice(0, 3).map(esc).join('، ') + (names.length > 3 ? ` و${fmt(names.length - 3)} صنف آخر` : '');
    const old = age >= 7;
    const sup = lockOf(d);
    const decl = (() => { try { const I = INTEL(), a = (d.items || []).filter(l => l && Number(l.price) > 0), t = I && a.length ? I.orderNet(a, d.orderDiscPct) : null; return { n: a.length, net: t ? t.net : 0 }; } catch { return { n: 0, net: 0 }; } })(); /* R108 (Nova 5): a draft whose lines are all outside the total never shows a false 0.00 — it shows the prices it DECLARES, labelled as not final */
    const viewHtml = (d.items || []).length ? `<details class="needs-draft-view" data-draft-view><summary>عرض الأصناف والأسعار المعلنة (${fmt((d.items || []).length)})</summary><ul>${(d.items || []).map(l => `<li dir="auto"><span>${esc(dn(l.name))} × ${fmt(Number(l.qty) || 0)}</span><em>${Number(l.price) > 0 ? fmtMoney(Number(l.price)) + ' ج.م للعلبة (سعر معلن في المسودة)' : 'سعر مجهول'}</em><small>${esc(l.supplier && l.supplier !== '—' ? l.supplier : (l.pendSup ? 'مورده ' + l.pendSup + ' بس وسعره مجهول' : 'من غير مورد'))}</small></li>`).join('')}</ul></details>` : '';
    /* R112 (fan-boy 3/4/10): a card = title+date · names · one status line · ONE issue line (the most important; the rest wait in «المزيد» as quiet lines) · one main action + «المزيد» (expands full width, never a narrow column) */
    const blocked = draftIsStale(d, idx) || !!sup;
    const uniq = [...new Set(names.map(n => String(n).replace(/\s*\([A-Za-z][^)]*\)\s*$/, '').trim()).filter(Boolean))];
    const nm2 = uniq.slice(0, 3).map(esc).join('، ') + (uniq.length > 3 ? ` و${fmt(uniq.length - 3)} صنف آخر` : '');
    const B = (attr, label, cls = 'secondary', extra = '') => `<button type="button" class="${cls}" ${attr}="${idx}"${extra}>${label}</button>`;
    const issues = [];
    if (sup) issues.push(`<div class="needs-draft-issue needs-draft-sup" data-draft-superseded data-lock-kind="${sup.kind}" role="status"><span class="needs-draft-lockmsg">${esc(sup.msg)}</span>${sup.kind === 'nosup' ? B('data-draft-assign', 'عيّن مورد') + (sup.newer ? B('data-draft-merge', `ادمج في الأحدث (${dno(sup.newer.num)})`) : '') : B('data-draft-opennew', `افتح الأحدث (${dno(sup.newer.num)})`, 'secondary needs-draft-opennew').replace(`data-draft-opennew="${idx}"`, `data-draft-opennew="${sup.newer.idx}"`)}</div>`);
    if (una.length && !(sup && sup.kind === 'nosup')) issues.push(`<div class="needs-draft-issue needs-draft-una" data-draft-una role="status"><span>⚠ ${fmt(una.length)} صنف من غير مورد</span>${B('data-draft-assign', 'عيّن مورد')}</div>`);
    if (draftIsStale(d, idx)) issues.push(`<div class="needs-draft-issue" data-draft-stale role="status"><span>⚠ الطلبية اتغيّرت — الإرسال متوقف</span><button type="button" class="secondary needs-draft-reprep" data-draft-reprep>حدّث المسودة</button></div>`);
    let okLine = '', hasDrift = false;
    if (d.state === 'local-draft' && !sup) { const dr = draftDrift(d); hasDrift = dr.length > 0; if (dr.length) issues.push(`<div class="needs-draft-issue needs-draft-drift" data-draft-pricedrift role="status" title="${esc(dr.map(x => dn(x.l.name) + ' ' + (x.from != null ? fmtMoney(x.from) : 'غير معروف') + ' ← ' + fmtMoney(x.to)).join(' · '))}"><span>⚠ ${dr.length === 1 ? 'سعر المسودة ' + (dr[0].from != null ? fmtMoney(dr[0].from) : 'غير معروف') + ' وآخر شراء ' + fmtMoney(dr[0].to) : fmt(dr.length) + ' صنف أسعارها غير آخر شراء'}</span>${B('data-draft-reprice', 'حدّث الأسعار')}</div>`); else if (d.pricesCheckedAt) okLine = `<p class="needs-draft-quiet" data-draft-pricechecked role="status">✓ راجعت الأسعار ${esc(new Date(d.pricesCheckedAt).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' }))}${d.pricesCheckNote ? ' — اتحدّثت: ' + esc(d.pricesCheckNote) : ' — كلها مطابقة لآخر شراء'}</p>`; }
    const openwhy = !sup && idx > 0 && draftSuppliers(d).length ? (ov => `<p class="needs-draft-quiet" data-draft-openwhy>مفتوحة — ${ov ? `المسودة الأحدث ${dno(ov.num)} ما فيهاش «${esc(ov.missing.join('، '))}».` : `مفيش مسودة أحدث فيها «${esc(draftSuppliers(d).join('، '))}».`}</p>`)(draftOverlap(d, idx)) : '';
    const i0 = (h => { if (!h) return { t: '', b: '' }; const k = h.indexOf('<button'); return k < 0 ? { t: h, b: '' } : { t: h.slice(0, k) + '</div>', b: h.slice(k, h.lastIndexOf('</div>')) }; })(issues[0] || ''); /* R113 (Nova 5): the issue is ONE text line; its button joins the card's single button row */
    const wt = waTargetOf(d);
    const moreBtns = (d.state === 'local-draft' && (d.poIds || []).length ? B('data-draft-sent', 'اتبعتت للمورد', 'secondary needs-draft-sent') : '')
      + (d.state === 'local-draft' && !sup && !hasDrift ? B('data-draft-reprice', 'راجع الأسعار') : '')
      + (!blocked ? B('data-draft-print', 'اطبع') + B('data-draft-export', 'تصدير') + B('data-draft-wa', wt.name ? 'واتساب للمورد' : 'مشاركة عامة', 'secondary needs-draft-wa', wt.name && !wt.phone ? ' title="مفيش رقم واتساب محفوظ للمورد ده — هيتطلب مرة واحدة في المعاينة ويتحفظ عليه"' : '') + B('data-draft-copy', 'نسخ') : '')
      + (idx > 0 && !(sup && sup.kind === 'nosup' && sup.newer) ? B('data-draft-merge', 'ادمج في الأحدث') : '')
      + '';
    const cost = ' · ' + draftFacts(d).money; /* R116: same cost text as the panel */
    const sub = `${fmt(qty > 0 ? qty : outQty)} علبة${cost}${old ? ` · <b class="needs-draft-old">قديمة (${fmt(age)} يوم)</b>` : ''}${d.state === 'sent' ? ' · <b class="needs-draft-sentb" data-draft-sentb>اتبعتت للمورد — مستنية الاستلام</b>' : ''}`;
    return `<article class="needs-draft-card" data-draft-idx="${idx}"${old ? ' data-draft-old="1"' : ''}>`
      + `<div class="needs-draft-top"><b>مسودة ${dno(list.length - idx)} · ${fmt(cnt)} ${cnt === 1 ? 'صنف' : 'أصناف'}</b><small>${esc(when)}${d.by ? ' · ' + esc(d.by) : ''}</small>${B('data-draft-del', 'حذف', 'secondary needs-draft-del', ' title="حذف المسودة دي" aria-label="حذف المسودة دي"')}</div>`
      + `<div class="needs-draft-names" dir="auto">${nm2 || 'بدون أصناف'}</div>`
      + `<div class="needs-draft-sub">${sub}</div>`
      + (i0.t)
      + `<div class="needs-draft-acts">${i0.b}${sup ? '' : `<button type="button" class="secondary needs-draft-edit" data-draft-edit="${idx}">${working.editingId === d.id ? 'بتتعدّل دلوقتي' : 'افتح وعدّل'}</button>`}<button type="button" class="secondary needs-draft-morebtn" data-draft-morebtn aria-expanded="false">المزيد</button></div>`
      + `<div class="needs-draft-morebox" data-draft-morebox hidden>${issues.slice(1).join('')}${openwhy}${okLine}${viewHtml}<div class="needs-draft-morebtns" style="--mc:${(n => n <= 4 ? Math.max(1, n) : Math.ceil(n / 2))((moreBtns.match(/<button/g) || []).length)}">${moreBtns}</div></div>`
      + `</article>`;
  }).join('');
  box.querySelectorAll('.needs-draft-card').forEach(c => { /* R114 (Nova 9): ONE default action per draft, by one rule — open & edit; else open the newer; else assign a supplier */
    const acts = c.querySelector('.needs-draft-acts'); if (!acts) return;
    const pri = acts.querySelector('[data-draft-edit]') || acts.querySelector('[data-draft-opennew]') || acts.querySelector('[data-draft-assign]');
    if (pri) pri.classList.add('pri-act');
  });
  try { requestAnimationFrame(() => requestAnimationFrame(fitDraftCards)); } catch { /* cosmetic */ }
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
  (d.items || []).forEach(l => { const k = String(l.key || l.code || l.name), e = by.get(k); if (!e) by.set(k, { ...l }); else if ((Number(l.qty) || 0) > (Number(e.qty) || 0)) { e.qty = Number(l.qty) || 0; e.bonus = Number(l.bonus) || 0; e.discPct = Number(l.discPct) || 0; } });
  const merged = [...by.values()], totalQty = merged.reduce((s, l) => s + (Number(l.qty) || 0) + Math.max(0, Math.floor(Number(l.bonus) || 0)), 0), I0 = INTEL(), est = I0 ? I0.orderNet(merged, tgt.orderDiscPct).net : merged.reduce((s, l) => s + (l.price != null ? (Number(l.price) || 0) * (Number(l.qty) || 0) : 0), 0);
  Object.assign(tgt, { items: merged, itemCount: merged.length, totalQty, estimatedTotal: est > 0 ? est : tgt.estimatedTotal, savedAt: new Date().toISOString(), poIds: [...new Set([...(tgt.poIds || []), ...(d.poIds || [])])] }); recalcDraft(tgt);
  cancelDraftPos(d); list.splice(idx, 1); saveDraftsList(list);
  try { localStorage.setItem(DRAFT, JSON.stringify(list[0])); } catch { /* kept */ }
  draftLog(r.K, 'pdel', r.why, `دمج مسودة في الأحدث → ${fmt(merged.length)} صنف: ${draftNames(d, 3)}`);
  updateDraftsCountUI(); renderDraftsDialog();
}

function supNamesForPick() { try { const pv = window.__novaSupplierProvider || parentWin().__novaSupplierProvider, I = INTEL(); return [...new Set((pv && pv.suppliers ? pv.suppliers() : []).map(x => String(x.name || '').trim()).filter(n => n && !isNoSupName(n) && !(I && I.isTestSupplier(n))))]; } catch { return []; } }
function lineHasPrice(l, sup) { /* does this supplier have a known price for this draft line (a purchase, a manual price, or a typed approved price)? */
  try { const I = INTEL(); const it = { key: l.key, code: l.code || '', id: l.key, name: l.name }; const mr = manualCostRec(it); if (mr && mr.src !== 'receive') return true; return !!(I && I.buysFor(buysIdx(), it).some(b => b.supplier === sup && b.price > 0)); } catch { return false; }
}
function assignSupplier(ref) { /* R105 (Nova 2/4): gives the supplier-less lines of a draft a real supplier (from the registry or typed) — they then count, print and send with that supplier */
  const W = ref === 'work', list = W ? [] : loadDraftsList(), idx = typeof ref === 'number' ? ref : list.findIndex(x => x && lastDraftObj && x.id === lastDraftObj.id), d = W ? { id: '__work', items: items.filter(i => !i.issue && Number(i.qty) > 0 && itemSupplierLabel(i) === '—').map(i => ({ key: i.key, name: i.name, supplier: '—' })) } : list[idx]; if (!d || !dUna(d).length) return; /* R106: «work» = the supplier-less lines of the order being built (before «جهّز») */
  let dlg = $('assignSupDlg');
  if (!dlg) {
    dlg = document.createElement('dialog'); dlg.id = 'assignSupDlg'; dlg.className = 'needs-dialog pv-dlg';
    dlg.innerHTML = '<div class="dialog-head"><h2>عيّن مورد للأصناف دي</h2><button type="button" class="close" data-as-x aria-label="إغلاق">×</button></div><div class="dialog-body"><p class="pv-to" data-as-names></p><label for="asSel">المورد</label><select id="asSel" data-as-sel></select><input id="asNew" data-as-new type="text" placeholder="اسم مورد جديد" hidden><p class="pv-phone-err" data-as-err role="alert" hidden></p></div><div class="dialog-actions"><button type="button" class="primary" data-as-ok>عيّن المورد</button><button type="button" class="secondary" data-as-x>رجوع</button></div>';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', e => { if (e.target.closest('[data-as-x]')) { try { dlg.close(); } catch { /* closed */ } } });
    dlg.querySelector('[data-as-sel]').onchange = e => { dlg.querySelector('[data-as-new]').hidden = e.target.value !== '__new'; };
  }
  dlg.dataset.draftId = d.id; const una = dUna(d), sel = dlg.querySelector('[data-as-sel]');
  dlg.querySelector('[data-as-names]').textContent = fmt(una.length) + ' صنف: ' + una.slice(0, 4).map(l => dn(l.name)).join('، ') + (una.length > 4 ? ' …' : '');
  sel.innerHTML = supNamesForPick().map(n => '<option>' + esc(n) + '</option>').join('') + '<option value="__new">مورد جديد…</option>'; dlg.querySelector('[data-as-new]').hidden = sel.value !== '__new'; dlg.querySelector('[data-as-err]').hidden = true;
  dlg.querySelector('[data-as-ok]').onclick = () => {
    const WK = dlg.dataset.draftId === '__work', L = WK ? [] : loadDraftsList(), i = WK ? -1 : L.findIndex(x => x && x.id === dlg.dataset.draftId), t = WK ? null : L[i]; if (!WK && !t) return;
    const nm = (sel.value === '__new' ? dlg.querySelector('[data-as-new]').value : sel.value).trim(), er = dlg.querySelector('[data-as-err]');
    if (!nm) { er.hidden = false; er.textContent = 'اختار مورد أو اكتب اسمه.'; return; }
    if (isNoSupName(nm)) { er.hidden = false; er.textContent = 'ده مش اسم مورد — اختار مورد حقيقي أو اكتب اسمه.'; return; }
    try { const I = INTEL(); if (I && I.isTestSupplier(nm)) { er.hidden = false; er.textContent = 'ده مورد اختبار — اختار مورد حقيقي.'; return; } } catch { /* checked below */ }
    ensureSupplierRecord(nm);
    if (WK) { items.forEach(l => { if (!l.issue && Number(l.qty) > 0 && itemSupplierLabel(l) === '—' && l.key) setPick(l.key, nm); }); try { dlg.close(); } catch { /* closed */ } try { renderKeep(); } catch { /* redraw only */ } visSay('✓ اتعيّن المورد «' + nm + '» — الأصناف دخلت إجماليه'); return; }
    let pendN = 0; (t.items || []).forEach(l => { if (NOSUP(l)) { const hasP = lineHasPrice(l, nm); if (l.key) setPick(l.key, nm); if (hasP) { l.supplier = nm; delete l.pendSup; } else { l.supplier = ''; l.pendSup = nm; pendN++; } } }); /* R108 (Nova 3): a supplier with no known price for a line does not take it — it stays out until the price is recorded */
    recalcDraft(t); L[i] = t; saveDraftsList(L); if (i === 0) { try { localStorage.setItem(DRAFT, JSON.stringify(t)); } catch { /* kept */ } }
    try { t.poIds = syncLocalPurchaseOrders(t); L[i] = t; saveDraftsList(L); } catch { /* orders sync only */ }
    if (lastDraftObj && lastDraftObj.id === t.id) { lastDraftObj = t; try { renderDraftDialog(t); refreshWaNote(); } catch { /* redraw only */ } }
    try { dlg.close(); } catch { /* closed */ } visSay(pendN ? '✓ اتعيّن المورد «' + nm + '» — بس ' + fmt(pendN) + ' صنف مفيش له سعر عنده: فضل خارج الإجمالي والرسالة لحد ما تسجّل سعر (زر «سجّل سعر»).' : '✓ اتعيّن المورد «' + nm + '» — الأصناف دخلت إجماليه ورسالته'); updateDraftsCountUI(); renderDraftsDialog();
  };
  if (!dlg.open) { try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); } }
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-nr-assign]'); if (b) assignSupplier('work'); });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-nr-recprice]'); if (!b) return; const it = items.find(i => !i.issue && Number(i.qty) > 0 && pendSupOf(i)); if (it) quickPrice(it, pendSupOf(it)); });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-nr-wa]'); if (b) waOpenFor(b.dataset.nrWa, activeBySup(b.dataset.nrWa)); }); /* R107 (Nova 7): the supplier card in the split → the same preview, one click */ /* R106 (Nova 3): the order being built — «عيّن مورد» from the total's warning */
function ensureSupplierRecord(name, phone) {
  if (isNoSupName(name)) return null; /* R107: «no supplier» never becomes a supplier record */ /* R105 (Nova decision 3): a supplier that is not in the registry yet gets its record created (linked by name) — returns the record */
  try {
    const k = 'nova-rx-suppliers-v1'; let L = JSON.parse(localStorage.getItem(k) || '[]'); if (!Array.isArray(L)) L = [];
    let hit = L.find(x => x && String(x.name).trim() === String(name).trim() && !x.archived);
    if (!hit) { hit = { id: 'sup-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6), name: String(name).trim().slice(0, 80), phone: '' }; L.push(hit); }
    if (phone) { hit.phone = String(phone).slice(0, 20); hit.phoneBy = whoNow(); hit.phoneAt = new Date().toISOString(); }
    localStorage.setItem(k, JSON.stringify(L)); return hit;
  } catch { return null; }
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
  $('offerRows').innerHTML = localCmpHtml(item) + expBanner + summaryHtml + (mapped.length ? '<div class="of-table" role="table" aria-label="عروض الموردين">' + ofHead + cardsHtml + '</div>' : cardsHtml) + actionsHtml;

  bindLocalCmp(item);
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
function lastPurchaseOf(item) { const b = lastBuyOf(item); return b ? { price: b.price, supplier: b.supplier, ts: b.ts, date: b.date } : null; }
function renderOffersFallback(item) {
  $('offerRows').innerHTML = '<p class="lc-quiet" role="status">عروض الموردين الحية مش بتتقرا دلوقتي — دي آخر أسعار شراء فعلية من فواتيرك. الكميات ما اتغيرتش.</p>' + localCmpHtml(item);
  bindLocalCmp(item);
}

async function openOffers(item) {
  if (busy || !item) return;
  let dirty = false;
  setBusy(true);
  $('offerTitle').textContent = dn(item.name);
  $('offerRows').textContent = 'جارٍ البحث…';
  $('offers').showModal(); try { requestAnimationFrame(() => requestAnimationFrame(fitOfferRows)); } catch { /* cosmetic */ }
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

/* R97: every state says what it is in plain words and offers ONE action (a recheck button — renewing a session / adding credentials is an owner action done on the server, never a link or a run from this screen: whitelabel e842aac). «unknown» is never a dead end: it says the live prices are not being read and the compare still works from the saved receipts */
function renderSupplierStatus(list) {
  const SP_AR = { connected: 'متصل', auth_failed: 'محتاج تجديد جلسة', missing_credential: 'غير متصل — بيانات الدخول ناقصة', down: 'غير متصل — المورد مش بيرد', unknown: 'غير متصل بالسيرفر' };
  function supplierView(st, en) {
    const t = (ar, e) => en ? e : ar;
    return ({
      connected: { btn: t('افحص تاني', 'Check again'), hint: '' },
      auth_failed: { btn: t('افحص تاني بعد التجديد', 'Check again after reconnecting'), hint: t('أعد ربط حساب المورد من إعدادات السيرفر (بيعملها صاحب الصيدلية). لحد ما يتجدد، مقارنة الموردين شغالة من فواتير الاستلام المحفوظة.', 'Reconnect the supplier account from server settings. Until then the supplier compare works from the saved receipts.') },
      missing_credential: { btn: t('افحص تاني بعد التجديد', 'Check again after reconnecting'), hint: t('أعد ربط حساب المورد: بيانات الدخول بتتضاف من إعدادات السيرفر (مش من التطبيق). المقارنة شغالة من فواتيرك.', 'Reconnect the supplier account: credentials are added in server settings, not in this app. The compare works from your receipts.') },
      down: { btn: t('جرّب تاني', 'Try again'), hint: t('موقع المورد مش بيستجيب دلوقتي؛ أعد فحص الاتصال من إعدادات الموردين، ومقارنة الموردين شغالة من فواتيرك.', 'The supplier site is not answering. Recheck the connection in supplier settings; the compare works from your receipts.') },
      unknown: { btn: t('افحص الاتصال', 'Check connection'), hint: t('أعد فحص الاتصال من إعدادات الموردين؛ لا نفترض أن الجلسة منتهية. الأسعار الحية مش بتتقرا دلوقتي، ومقارنة الموردين شغالة من فواتير الاستلام المحفوظة.', 'Recheck the connection in supplier settings; session expiry is not assumed. Live prices are not being read; the compare works from the saved receipts.') }
    })[st] || null;
  }
  const el = $('supplierStatusPanel'), M = window.NovaSupplierStatus;
  if (!el || !M) return;
  const en = localStorage.getItem('nova-rx-language') === 'en';
  const t = new Date().toLocaleTimeString('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' }), by = { aumet: 'أوميت', pharmaoverseas: 'فارما أوفرسيز' };
  const hints = new Set();
  el.replaceChildren(...list.map(s => {
    const st = M.classify(s), v = supplierView(st, en) || supplierView('unknown', en), d = document.createElement('div');
    const label = en ? M.label(st, 'en') : (SP_AR[st] || SP_AR.unknown);
    d.className = 'sp-row'; d.dataset.supplierState = st; d.dataset.sp = s.id;
    d.textContent = label; /* R111: the supplier's name is the card it sits in (each supplier once); the long hint is shown ONCE under the cards */
    if (v.hint) { hints.add(v.hint); d.title = v.hint; }
    const a = document.createElement('button'); a.type = 'button'; a.className = 'secondary sp-act'; a.dataset.spAct = 'recheck'; a.textContent = v.btn; a.setAttribute('aria-label', v.btn + ' — ' + (s.name || by[s.id] || s.id));
    d.appendChild(a);
    const sp = $(s.id === 'aumet' ? 'aumetState' : 'pharmaState'); if (sp && sp.id) sp.textContent = ' — ' + label;
    const slot = document.querySelector('[data-sp-slot="' + s.id + '"]'); if (slot) { slot.replaceChildren(d); return null; }
    return d;
  }).filter(Boolean), ...[...hints].slice(0, 1).map(h => Object.assign(document.createElement('small'), { className: 'sp-hint', textContent: h })), Object.assign(document.createElement('small'), { className: 'sp-time', innerHTML: 'آخر فحص <bdi dir="ltr">' + t + '</bdi>' }));
}
// UX06/07: labels only; opening renewal goes to the existing workflow page, never runs it.
if ($('settings')) $('settings').addEventListener('click', e => { const b = e.target.closest('[data-sp-act="recheck"]'); if (b) { b.disabled = true; b.textContent = 'بيفحص…'; openSettings(true); } });

function openSettings(checkConnection = true) {
  if ($('needsFilterDialog')?.open) $('needsFilterDialog').close();
  try { renderSupplierMoney(); } catch { /* the money panel never blocks the settings */ }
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
      renderSupplierStatus(list);
    }).catch(() => {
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
  pop.appendChild(tabs);
  pop.insertAdjacentHTML('beforeend', '<label class="pn-test" data-pur-showtest><input type="checkbox" id="purShowTest"><span><b>إظهار الاختبار</b><small>مقفول افتراضيًا — موردين وفواتير ومسودات الاختبار مخفية</small></span></label>');
  document.body.appendChild(pop);
  { const cb = pop.querySelector('#purShowTest'); try { cb.checked = !!(window.NovaPurchaseIntel && window.NovaPurchaseIntel.showTest()); } catch { /* unchecked */ } cb.onchange = () => applyShowTest(cb.checked); }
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
    strip.innerHTML = items.map(it => `<button type="button" class="pur-shell-btn" data-shell-tab="${it[0]}">${it[1]}${it[0] === 'receive' ? '<span class="pur-shell-cnt" data-shell-cnt hidden></span>' : ''}</button>`).join('');
    if (matchMedia('(max-width:800px)').matches) strip.insertAdjacentHTML('beforeend', '<button type="button" class="pur-shell-btn" data-shell-leave="1" aria-label="رجوع لشاشة البيع" title="رجوع لشاشة البيع">رجوع للبيع</button>'); /* R216: on a phone the app bar is behind this window — one visible way back to the sale screen */
    shellBadge(); setInterval(shellBadge, 4000); window.addEventListener('storage', shellBadge); /* R103 (Nova): a waiting order is a COUNT on «استلام», never a silent change of tab */
    strip.addEventListener('click', e => {
      if (e.target.closest('[data-shell-leave]')) { host.leave('#sale'); return; }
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

/* R97 (competitor member): the working tools — suppliers, coverage, add, filter, drafts (+ refresh) — sit in ONE visible bar, one press away. They used to be folded behind «خيارات» (R82); the member asked for them to be on view. */
(function needsToolbar() {
  const opts = $('needsOpts'), panel = $('needsOptsPanel'), hd = document.querySelector('#needsMain > .needs-hd'), rail = $('needsRailOpen');
  if (!opts || !panel || !hd) return;
  /* R110 (fan-boy 1): ONE top row — the title, the search, the supplier, the drafts and ONE «خيارات» menu (coverage, add item, filter, refresh, order discount). Nothing else is on the first screen but the rows and the green button. */
  const top = document.createElement('div'); top.className = 'needs-toprow'; top.id = 'needsTopRow';
  const bar = document.createElement('div'); bar.className = 'needs-toolbar'; bar.id = 'needsToolbar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'أدوات الطلبية');
  const ctrls = $('needsInlineCtrls'), supBtn = $('inlineSupplierBtn'), covLbl = ctrls && ctrls.querySelector('.needs-sel-wrap'), h1 = hd.querySelector('.needs-h1'), sbox = $('needsSearchBox');
  if (h1) { h1.textContent = 'طلبية النواقص'; h1.id = 'needsTitle'; top.appendChild(h1); }
  if (sbox) top.appendChild(sbox);
  top.appendChild(bar);
  if (supBtn) bar.appendChild(supBtn);
  if ($('tileDraftsBtn')) bar.appendChild($('tileDraftsBtn'));
  const mo = document.createElement('div'); mo.className = 'needs-more'; mo.id = 'needsMore';
  mo.innerHTML = '<button type="button" id="needsMoreBtn" class="needs-more-btn" aria-haspopup="true" aria-expanded="false" aria-controls="needsMorePanel"><span>خيارات</span><i class="needs-caret" aria-hidden="true"></i></button><div id="needsMorePanel" class="needs-more-panel" role="group" aria-label="خيارات الطلبية" hidden></div>';
  bar.appendChild(mo);
  { const stack = $('needsRailStack'), mq = window.matchMedia('(min-width:768px)'); const placeMore = () => { try { if (mq.matches && stack) { if (mo.parentNode !== stack) stack.appendChild(mo); } else if (mo.parentNode !== bar) bar.appendChild(mo); } catch { /* cosmetic */ } }; placeMore(); if (mq.addEventListener) mq.addEventListener('change', placeMore); } /* R115 (Nova 6/7): the secondary tools sit under the send group in the rail — their menu opens over empty rail, never over a number */
  const mp = mo.querySelector('#needsMorePanel'), mb = mo.querySelector('#needsMoreBtn');
  const od = document.createElement('label'); od.className = 'needs-od'; od.innerHTML = '<span>خصم الطلبية</span><input id="orderDiscInput" type="number" inputmode="decimal" min="0" max="100" step="0.5" placeholder="0" aria-label="خصم على الطلبية كلها %"><b class="od-u" aria-hidden="true">%</b>';
  [$('tileAddItemBtn'), $('tileFilterBtn'), $('load'), od].forEach(el => { if (el) mp.appendChild(el); });
  panel.querySelectorAll('.needs-opts-sup,.needs-opts-add,.needs-opts-tools').forEach(r => { if (!r.children.length) r.remove(); });
  opts.hidden = true; opts.style.display = 'none'; panel.hidden = true;
  hd.before(top);
  { const oi = od.querySelector('input'); oi.value = working.orderDisc > 0 ? String(working.orderDisc) : ''; oi.addEventListener('change', () => { working.orderDisc = Math.min(100, Math.max(0, Number(oi.value) || 0)); oi.value = working.orderDisc > 0 ? String(working.orderDisc) : ''; saveWorking(); renderKeep(); }); }
  mp.querySelectorAll('.needs-tool, .needs-tile').forEach(b => { const lb = b.getAttribute('aria-label') || b.title || ''; if (lb && !b.querySelector('.tb-lb')) { Array.from(b.children).forEach(c => { if (!c.classList.contains('i') && c.tagName === 'SPAN' && (c.textContent || '').trim() === lb.trim()) c.remove(); }); const sp = document.createElement('span'); sp.className = 'tb-lb'; sp.textContent = lb; b.appendChild(sp); } });
  const dr = $('tileDraftsBtn'); if (dr) dr.classList.add('tb-drafts');
  const setMore = on => { mp.hidden = !on; mb.setAttribute('aria-expanded', String(on)); mo.classList.toggle('open', on); if (on) { const f = mp.querySelector('select, button, input'); if (f) f.focus(); } };
  mb.addEventListener('click', () => setMore(mp.hidden));
  mp.addEventListener('click', e => { if (e.target.closest('button')) { setMore(false); } });
  document.addEventListener('click', e => { if (!mp.hidden && !mo.contains(e.target)) setMore(false); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !mp.hidden) { e.stopPropagation(); setMore(false); mb.focus(); } }, true);
  const sync = () => { const off = !!(rail && rail.hidden); bar.hidden = off; top.classList.toggle('locked', off); };
  try { if (rail) new MutationObserver(sync).observe(rail, { attributes: true, attributeFilter: ['hidden'] }); } catch { /* shown with the rail on the next render */ }
  sync();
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
  const cntOut = $('counterOutBtn'), cntLow = $('counterLowBtn'); /* R116 (Nova 5): the two shortage chips live INSIDE the summary strip (one home for the counters); the strip is rebuilt on every paint, so the buttons are re-mounted after it */
  const mountCnt = () => { const f = recapEl && recapEl.querySelector('.nr2-facts'); if (!f) return; [cntOut, cntLow].forEach(b => { if (!b) return; const c = document.createElement('span'); c.className = 'nr2-c nr2-cnt'; c.appendChild(b); f.appendChild(c); }); const old = document.querySelector('.needs-cnt2'); if (old && !old.children.length) old.hidden = true; };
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
      recapEl.innerHTML = '<div class="nr2" data-nr2><div class="nr2-facts" data-nr-facts><b>0 صنف</b><i aria-hidden="true">·</i><b>0 علبة</b><i aria-hidden="true">·</i><b class="nr2-cost">—</b></div><p class="nr2-warn" data-nr2-warn>ضيف صنف الأول</p></div>'; mountCnt();
      const rs0 = $('needsRailSend'); if (rs0) { rs0.innerHTML = ''; rs0.hidden = true; } try { paintBelow(); } catch { /* secondary */ }
      recapEl.hidden = false; fitSoon(); fitWrap(); return;
    }
    const NP = netPicture(active), boxes = NP.boxes, cost = NP.net, eco = hasEcon(active), by = NP.by;
    const nop = active.filter(i => itemPriceNumber(i) === null).map(i => i.name);
    const zero = items.filter(i => !i.issue && !(Number(i.qty) > 0)).map(i => i.name);
    const lines = [];
    lines.push(nop.length ? `<li class="warn">⚠ ${fmt(nop.length)} بدون سعر: ${nop.map(esc).join('، ')}</li>` : '<li class="ok">✓ كل الأصناف ليها سعر</li>');
    if (zero.length) lines.push(`<li class="warn">⚠ كمية صفر (مش هتتجهّز): ${zero.map(esc).join('، ')}</li>`);
    const sups = [...by.entries()].filter(([k]) => k !== '—'), shown = sups.slice(0, 6), una = NP.una;
    const supSave = k => active.filter(i => itemSupplierLabel(i) === k).reduce((t, i) => { const bi = bestInfo(i); return t + (bi && bi.d > 0 && bi.up === 0 ? bi.line : 0); }, 0);
    const supHtml = (shown.length ? '' : '<li class="more"><b>لسه مفيش مورد متحدد</b></li>') + shown.map(([k, g]) => { const sv = lcR2(supSave(k)); return `<li data-sup-li="${esc(k)}"><b dir="auto">${esc(k)}</b><span>${fmt(g.n)} صنف · ${fmt(g.b)} علبة</span><em>${g.c > 0 ? fmtMoney(g.c) + ' ج.م' + (eco ? ' صافي' : '') : '—'}</em><button type="button" class="secondary nr-wa" data-nr-wa="${esc(k)}" aria-label="واتساب ${esc(k)}">واتساب</button>${sv > 0 ? `<small class="nr-save" data-sup-save>وفّر ${fmtMoney(sv)} ج.م على أصنافه بالسعر الأرخص المعروف</small>` : ''}</li>`; }).join('') + (sups.length > shown.length ? `<li class="more"><b>+ ${fmt(sups.length - shown.length)} مورد آخر</b></li>` : '');
    const nm2 = a => a.map(n => esc(dn(n))).join('، ');
    const chk = [];
    const catOnly = active.filter(i => priceSrc(i) === 'catalog').map(i => i.name); /* a catalogue figure is NOT a purchase price */
    const apprOnly = active.filter(i => { const pi = priceInfo(i); return pi.src === 'approved' && !pi.row; }).map(i => i.name); /* R107: a typed approved price with no saved purchase behind it is not a confirmed purchase price either */
    if (nop.length) chk.push(`<li class="warn">⚠ ${fmt(nop.length)} بدون سعر: ${nm2(nop)}</li>`);
    if (catOnly.length) chk.push(`<li class="warn" data-chk-catalog>⚠ ${fmt(catOnly.length)} بسعر كتالوج بس (مش سعر شراء): ${nm2(catOnly)}</li>`);
    if (apprOnly.length) chk.push(`<li class="warn" data-chk-approved>⚠ ${fmt(apprOnly.length)} بسعر معتمد مكتوب من غير شراء محفوظ يأكده: ${nm2(apprOnly)}</li>`);
    const pendA = active.filter(i => pendSupOf(i)).map(i => ({ name: i.name, pend: pendSupOf(i) }));
    if (una.n) chk.push(`<li class="warn" data-chk-una>⚠ ${fmt(una.n)} صنف من غير مورد أو بسعر مجهول — خارج الإجمالي لحد ما تعيّن مورد / تسجّل سعر${pendA.length ? ' (' + fmt(pendA.length) + ' منهم مورده معيّن بس سعره مجهول)' : ''}</li>`);
    if (!nop.length && !catOnly.length && !apprOnly.length && !una.n) chk.push('<li class="ok" data-chk-allok>✓ كل الأصناف ليها سعر شراء محفوظ ومورد</li>');
    if (zero.length) chk.push(`<li class="warn">⚠ كمية صفر (مش هتتجهّز): ${nm2(zero)}</li>`);
    recapEl.toggleAttribute('data-una', !!una.n);
    const totSave = lcR2(sups.reduce((t, [k]) => t + supSave(k), 0)), multi = sups.length > 1;
    const supChips = shown.map(([k, g]) => `<li data-sup-li="${esc(k)}">${multi ? `<b dir="auto">${esc(k)}</b><em>${g.c > 0 ? fmtMoney(g.c) + ' ج.م' : '—'}</em>` : ''}<button type="button" class="secondary nr-wa" data-nr-wa="${esc(k)}" aria-label="واتساب ${esc(k)}">${multi ? 'واتساب' : 'واتساب ' + esc(k)}</button></li>`).join('') + (sups.length > shown.length ? `<li class="more"><b>+ ${fmt(sups.length - shown.length)} مورد آخر</b></li>` : '');
    /* R111 (fan-boy 8): the strip says four things — boxes (with the bonus), the cost, what the cost is, and the supplier WhatsApp; the saving is on each row, the warnings are on the rows / under the green button */
    recapEl.innerHTML = `<div class="nr2" data-nr2><div class="nr2-facts" data-nr-facts><span class="nr2-c"><b>${fmt(active.length)}</b><small>${active.length === 1 ? 'صنف' : 'أصناف'}</small></span><span class="nr2-c"><b>${fmt(sups.length)}</b><small>${sups.length === 1 ? 'مورد' : 'موردين'}</small></span><span class="nr2-c"><b data-boxes="${boxes}">${fmt(boxes)}</b><small>علبة${NP.bonus > 0 ? ' (منها ' + fmt(NP.bonus) + ' بونص)' : ''}</small></span><span class="nr2-c"><b class="nr2-cost"${eco ? ' data-net="1"' : ''}>${cost > 0 ? fmtMoney(cost) + ' ج.م' : '—'}</b><small>${eco && cost > 0 ? 'صافي بعد الخصم' : 'تكلفة تقديرية'}</small></span></div></div>`; mountCnt();
    const rs = $('needsRailSend'); if (rs) { rs.innerHTML = supChips ? `<ul class="nr-sup">${supChips}</ul>` : ''; rs.hidden = !supChips; } /* R113 (Nova 10): «جهّز طلبية» and the supplier WhatsApp sit together in the rail */
    try { paintBelow(); } catch { /* the panels are secondary */ }
    recapEl.hidden = false; fitSoon(); fitWrap();
  };
  const sync = () => {
    const active = items.filter(i => !i.issue && Number(i.qty) > 0);
    try { placeUndoToast(); } catch { /* R90: a row added while the undo toast is up pushes the toast below it — it never sits over the new row's buttons */ }
    paintRecap(active);
    if (endEl) { endEl.textContent = ''; endEl.hidden = true; const hasI = items.length > 0; if (!$('needsKeys')) { const k = document.createElement('div'); k.id = 'needsKeys'; k.className = 'nr-keys'; k.title = 'الصنف اللي رصيده صفر أو مالوش سعر: Enter الأول ينبّه والتاني يضيفه'; k.innerHTML = '<b>اختصارات</b><span><kbd dir="ltr">Enter</kbd> في البحث يضيف الصنف</span><span><kbd dir="ltr">Ctrl+Z</kbd> يرجّع آخر حذف</span><span><kbd dir="ltr">Esc</kbd> يقفل القائمة</span>'; /* R117 (Nova 2): the shortcuts card sits in the rail under the buttons (it was a line in the table footer) — the rail no longer ends in empty space */ const ft = document.createElement('div'); ft.className = 'needs-foot'; ft.id = 'needsFoot'; endEl.after(ft); const ar = document.createElement('button'); ar.type = 'button'; ar.id = 'needsAddRow'; ar.className = 'needs-addrow'; ar.innerHTML = '<span aria-hidden="true">＋</span> أضف صنف للطلبية'; ar.addEventListener('click', () => { const i = $('needsSearchInput'); if (i) { try { i.focus(); i.select(); } catch { /* focus only */ } } }); ft.appendChild(ar); const stk = $('needsRailStack'); (stk || ft).appendChild(k); } const ad = $('needsAddRow'); if (ad) ad.hidden = !hasI; const kk = $('needsKeys'); if (kk) { kk.hidden = !hasI; const stk2 = $('needsRailStack'); if (stk2 && kk.parentElement === stk2 && stk2.lastElementChild !== kk) stk2.appendChild(kk); } if (hasI) fitWrap(); } /* R112: the «تمام — ده كل الطلب» sentence is gone (the green button is the next step); the keys line stays, at a readable size */
    if (why) {
      const off = !!(btn && btn.disabled);
      why.textContent = off ? (busy ? 'بيتجهّز…' : (items.length ? 'مفيش صنف جاهز في الطلبية' : 'ضيف صنف الأول')) : '';
      why.classList.toggle('on', off);
    }
    if (btn) btn.title = btn.disabled && why ? why.textContent : '';
    if (sum) {
      if (!active.length) { sum.hidden = true; sum.innerHTML = ''; return; }
      sum.innerHTML = ''; sum.hidden = true; /* R112 (Nova 4): «N صنف من غير مورد» is said ONCE, at the place of action — the row's «اختار مورد» button; the rail sentence + its duplicate buttons are gone */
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
  if (e.data.novaShowTest != null) window.__novaApplyShowTest(); /* R103: the receive frame flipped the switch — redraw drafts / money / history from it */
});
window.addEventListener('storage', e => { if (e.key === 'novaShowTestV1' || e.key === null) { try { window.__novaApplyShowTest(); } catch { /* views redraw on next open */ } } });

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
if ($('inlineSupplierBtn')) $('inlineSupplierBtn').onclick = () => openSettings(true); /* R97: «الموردين» opens the suppliers (it used to open the shortage filter) */
if ($('load')) $('load').onclick = () => loadStock(false);
if ($('phoneRefreshBtn')) $('phoneRefreshBtn').onclick = () => { if ($('needsFilterDialog')?.open) $('needsFilterDialog').close(); loadStock(false); };
if ($('tileDraftsBtn')) $('tileDraftsBtn').onclick = () => { renderDraftsDialog(); $('draftsDialog').showModal(); };
if ($('phoneDraftsBtn')) $('phoneDraftsBtn').onclick = () => { if ($('needsFilterDialog')?.open) $('needsFilterDialog').close(); renderDraftsDialog(); $('draftsDialog').showModal(); };
// Drafts Dialog events — R98: wired in their own guarded block right after the tools, so nothing later in this file can ever leave the drafts window without a way out
function wireDraftsDialog() {
  const dlg = $('draftsDialog'); if (!dlg) return;
  const shut = () => { try { dlg.close(); } catch { /* closed */ } };
  dlg.addEventListener('click', e => { if (e.target.closest('#closeDraftsDialog, #closeDraftsOk') || e.target === dlg) shut(); });
  dlg.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); shut(); } });
  const list = $('draftsList'); if (!list) return;
  list.addEventListener('click', async e => {
    try {
    const mb = e.target.closest('[data-draft-morebtn]'); if (mb) { /* R114 (Nova 6): one card open at a time; the card keeps its place under the eye (the list scrolls by exactly what moved) */
      const card = mb.closest('.needs-draft-card'), scr = $('draftsList').closest('.dialog-body, .needs-drafts-body') || $('draftsList'), top0 = card.getBoundingClientRect().top, bx = card.querySelector('[data-draft-morebox]'), open = bx.hidden;
      $('draftsList').querySelectorAll('.needs-draft-card').forEach(c => { const b2 = c.querySelector('[data-draft-morebox]'), t2 = c.querySelector('[data-draft-morebtn]'); if (c !== card && b2 && !b2.hidden) { b2.hidden = true; if (t2) { t2.setAttribute('aria-expanded', 'false'); t2.textContent = 'المزيد'; } } });
      bx.hidden = !open; mb.setAttribute('aria-expanded', String(open)); mb.textContent = open ? 'أقل' : 'المزيد';
      const dy = card.getBoundingClientRect().top - top0; if (dy) { let el = $('draftsList'); while (el && el.scrollHeight <= el.clientHeight + 1 && el !== document.body) el = el.parentElement; if (el) el.scrollTop += dy; }
      return; }
    const no = e.target.closest('[data-draft-edit-no]'); if (no) { const c = no.closest('.needs-draft-conf'); if (c) c.remove(); return; }
    const yes = e.target.closest('[data-draft-edit-yes]'); if (yes) { editDraft(Number(yes.dataset.draftEditYes), null, true); return; }
    const sn = e.target.closest('[data-draft-sent]'); if (sn) { markDraftSent(Number(sn.dataset.draftSent)); return; }
    const ed = e.target.closest('[data-draft-edit]'); if (ed) { editDraft(Number(ed.dataset.draftEdit), ed); return; }
    const pr = e.target.closest('[data-draft-print]'); if (pr) { const d = loadDraftsList()[Number(pr.dataset.draftPrint)]; if (d && !blockIfStale(d)) printDraft(d); return; }
    const ex = e.target.closest('[data-draft-export]'); if (ex) { const d = loadDraftsList()[Number(ex.dataset.draftExport)]; if (d && !blockIfStale(d)) { const nm = exportDraft(d); ex.textContent = 'اتصدّر'; ex.classList.add('done'); ex.title = nm; setTimeout(() => { ex.textContent = 'تصدير'; ex.classList.remove('done'); }, 3000); } return; }
    const rpr = e.target.closest('[data-draft-reprice]'); if (rpr) { const r = repriceDraft(Number(rpr.dataset.draftReprice)); if (r) { visSay(r.changed ? `✓ اتحدّثت أسعار ${fmt(r.changed)} صنف من ${fmt(r.n)}` : `✓ راجعت ${fmt(r.n)} صنف — الأسعار مطابقة لآخر شراء`); } renderDraftsDialog(); updateDraftsCountUI(); return; }
    const rp = e.target.closest('[data-draft-reprep]'); if (rp) { const dd = $('draftsDialog'); if (dd && dd.open) { try { dd.close(); } catch { /* closed */ } } prepareLocalOrder(); return; }
    const wa = e.target.closest('[data-draft-wa]'); if (wa) { const d = loadDraftsList()[Number(wa.dataset.draftWa)]; if (d && !blockIfStale(d)) { const t = waTargetOf(d); msgPreview({ kind: 'wa', supplier: t.name, build: np => draftText(d, { noPrices: np }), draft: d }); } return; }
    const del = e.target.closest('[data-draft-del]');
    if (del) { deleteDraft(Number(del.dataset.draftDel)); return; }
    const on = e.target.closest('[data-draft-opennew]');
    if (on) { const c = document.querySelector('[data-draft-idx="' + on.dataset.draftOpennew + '"]'); if (c) { try { c.scrollIntoView({ block: 'nearest' }); } catch { /* scroll only */ } document.querySelectorAll('.needs-draft-card.flash').forEach(x => x.classList.remove('flash')); c.classList.add('flash'); const b = c.querySelector('.needs-draft-edit'); try { if (b) b.focus({ preventScroll: true }); } catch { /* focus only */ } } return; }
    const mg = e.target.closest('[data-draft-merge]');
    if (mg) { mergeDraft(Number(mg.dataset.draftMerge)); return; }
    const asg = e.target.closest('[data-draft-assign]'); if (asg) { assignSupplier(Number(asg.dataset.draftAssign)); return; }
    const cp = e.target.closest('[data-draft-copy]');
    if (cp) {
      const idx = Number(cp.dataset.draftCopy);
      const d = loadDraftsList()[idx];
      if (!d || blockIfStale(d)) return;
      msgPreview({ kind: 'copy', draft: d, build: np => draftText(d, { noPrices: np }), done: ok => { if (ok) { cp.textContent = 'اتنسخت'; cp.classList.add('done'); setTimeout(() => { cp.textContent = 'نسخ'; cp.classList.remove('done'); }, 3000); } } });
    }
    } catch (err) { visSay('حصلت مشكلة في الزرار ده: ' + String(err && err.message || err).slice(0, 80)); }
  });
}
try { wireDraftsDialog(); } catch { /* the window still closes natively with Esc */ }
/* Esc must close the open window even when the keyboard focus is in the app around this page (the page runs inside a frame) */
try {
  const P = window.parent;
  if (P && P !== window && !P.__purEscFwd) {
    P.__purEscFwd = true;
    P.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      try {
        if (P.document.querySelector('dialog[open]')) return; /* the app's own window takes Esc first */
        const fr = [...P.document.querySelectorAll('iframe')].find(f => /purchases/.test(f.src)), d = fr && fr.contentDocument;
        const open = d ? [...d.querySelectorAll('dialog[open]')].pop() : null;
        if (open) { e.preventDefault(); open.dispatchEvent(new Event('cancel', { cancelable: true })) && open.close(); }
      } catch { /* cross-frame access refused: nothing to forward */ }
    });
  }
} catch { /* standalone page */ }
if ($('editingBanner')) $('editingBanner').addEventListener('click', e => { if (e.target.closest('[data-edit-stop]')) { working.editingId = ''; saveWorking(); updateEditBanner(); showNoteToast('وقفنا التعديل — الطلبية الحالية زي ما هي، و«جهّز طلبية» هتحفظ مسودة جديدة'); } });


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
      if (!currentSuggestions.length) currentSuggestions = searchCatalog(q, 10);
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
    if (e.target.closest('[data-dd-dups]')) { showDups = !showDups; updateSuggestions($('needsSearchInput').value); return; }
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
    } else if (act === 'rec-pend') {
      quickPrice(item, btn.dataset.pendSup || pendSupOf(item)); /* R108 (Nova 3): the way out of an unknown price is recording it */
    } else if (act === 'wa-row') {
      const sup = btn.dataset.waSup || itemSupplierLabel(item); if (sup && sup !== '—') waOpenFor(sup, [item]); /* R107: one click from the row to the same preview window */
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

let econTimer = 0;
function applyEcon(row, refocus) { /* R100: the discount / bonus boxes update the net picture AS YOU TYPE (a value typed and not yet «left» used to change nothing); a value already applied never re-renders (that would destroy the next box the user just clicked) */
  const key = row.dataset.key, dEl = row.querySelector('[data-econ-d]'), bEl = row.querySelector('[data-econ-b]'); if (!dEl || !bEl) return;
  const dd = Math.min(100, Math.max(0, Number(dEl.value) || 0)), bb = Math.max(0, Math.floor(Number(bEl.value) || 0)), cur = working.econ[key] || { d: 0, b: 0 };
  if (cur.d === dd && cur.b === bb) return;
  const which = refocus ? (refocus.hasAttribute('data-econ-b') ? 'b' : 'd') : '';
  setEcon(key, dEl.value, bEl.value); renderKeep();
  if (which) { const back = () => { try { const r2 = [...document.querySelectorAll('#rows tr[data-key]')].find(t => t.dataset.key === key), f = r2 && r2.querySelector(which === 'b' ? '[data-econ-b]' : '[data-econ-d]'); if (f && document.activeElement !== f) { f.focus(); const n = f.value.length; try { f.setSelectionRange(n, n); } catch { /* number box */ } } } catch { /* cosmetic */ } }; back(); setTimeout(back, 60); }
}
if ($('rows')) $('rows').addEventListener('focusin', e => { const inp = e.target.closest && e.target.closest('[data-econ-d],[data-econ-b]'); if (inp) { try { inp.select(); } catch { /* number box */ } } }); /* R116: the zero is a real value — focusing a box selects it so typing replaces it */
if ($('rows')) $('rows').addEventListener('input', e => {
  const inp = e.target.closest && e.target.closest('[data-econ-d],[data-econ-b]'); if (!inp) return;
  const row = inp.closest('tr[data-key]'); if (!row) return;
  clearTimeout(econTimer); econTimer = setTimeout(() => { if (inp.isConnected) applyEcon(row, document.activeElement === inp ? inp : null); }, 90);
});
if ($('rows')) $('rows').addEventListener('change', e => {
  const inp = e.target.closest && e.target.closest('[data-econ-d],[data-econ-b]'); if (!inp) return;
  const row = inp.closest('tr[data-key]'); if (!row) return;
  clearTimeout(econTimer); applyEcon(row, null);
});
window.addEventListener('nova-reorder', e => { /* R97: «أعد طلب نفس الأصناف» from an invoice: the same items go into the working order with the same boxes */
  const d = (e && e.detail) || {}, lines = Array.isArray(d.lines) ? d.lines : []; let n = 0;
  lines.forEach(l => {
    const base = String(l.key || l.code || ''); if (!base || !l.name) return;
    const cand = { key: base.includes('::') ? base : base + '::pack', id: base, code: l.code || base, name: l.name, price: numberOrNull(l.price), purchasePrice: numberOrNull(l.price), stock: null };
    const had = items.some(i => i.key === cand.key); working.removedKeys = working.removedKeys.filter(k => k !== cand.key);
    if (!had) addOrIncrementItem(cand);
    const it = items.find(i => i.key === cand.key); if (!it) return;
    it.qty = Math.max(1, Math.floor(Number(l.qty) || 1)); it.unallocated = it.qty; working.qtyOverrides[it.key] = it.qty;
    const ref = working.addedItems.find(a => a.key === it.key); if (ref) ref.qty = it.qty;
    if (d.supplier && !supplierPicks()[it.key]) setPick(it.key, d.supplier);
    n++;
  });
  saveWorking(); renderKeep();
  try { const t = $('tabNeeds'); if (t) t.click(); } catch { /* the order is filled anyway */ }
  showNoteToast(`اتضاف ${fmt(n)} صنف في الطلبية من فاتورة ${d.invoice || ''}${d.supplier ? ' (' + d.supplier + ')' : ''} — بنفس العلب`);
});
// Local Draft Preview Dialog events
if ($('closeLocalDraft')) $('closeLocalDraft').onclick = () => $('localDraftDialog').close();
if ($('closeLocalDraftOk')) $('closeLocalDraftOk').onclick = () => $('localDraftDialog').close();
if ($('viewAllDrafts')) $('viewAllDrafts').onclick = () => { $('localDraftDialog').close(); renderDraftsDialog(); $('draftsDialog').showModal(); };
if ($('printLocalDraft')) $('printLocalDraft').onclick = () => { if (lastDraftObj && !blockIfStale(lastDraftObj)) printDraft(lastDraftObj); };
if ($('exportLocalDraft')) $('exportLocalDraft').onclick = () => { if (lastDraftObj && !blockIfStale(lastDraftObj)) { const nm = exportDraft(lastDraftObj); if ($('localDraftStatus')) $('localDraftStatus').textContent = 'اتصدّر ملف ' + nm; } };
function refreshWaNote() { /* R100/R101: says WHERE the WhatsApp button goes before it is pressed. No saved number → the «send to the supplier» button is OFF (it never pretends), the generic share says it is NOT for the supplier, and the number can be added right here */
  const n = $('waTargetNote'); if (!n || !lastDraftObj) return;
  const t = waTargetOf(lastDraftObj), wb = $('waLocalDraft'), gb = $('waGenericDraft'), ap = $('waAddPhone');
  const noNum = !!t.name && !t.phone && !t.multi;
  n.textContent = t.multi ? 'الطلبية فيها أكتر من مورد — مفيش زرار إرسال لمورد واحد؛ استخدم سلة كل مورد عشان تبعت لرقمه، أو «مشاركة عامة» (مش للمورد).' : !t.name ? 'مفيش مورد متحدد للطلبية دي — «مشاركة عامة» بس (مش للمورد).' : t.phone ? 'واتساب هيفتح مباشرة على رقم ' + t.name + ' المحفوظ.' : 'اكتب رقم ' + t.name + ' فوق ودوس «واتساب للمورد» — الرقم بيتحفظ والواتساب بيفتح مباشرة على رقمه. «مشاركة عامة» من غير رقم (مش للمورد).';
  n.dataset.waState = t.phone ? 'number' : t.multi ? 'multi' : 'none';
  if (wb) { const can = !!t.name && !t.multi; wb.disabled = !can; wb.setAttribute('aria-disabled', can ? 'false' : 'true'); wb.textContent = 'واتساب للمورد'; wb.title = t.phone ? 'يفتح واتساب على رقم ' + t.name : can ? 'مفيش رقم محفوظ للمورد ده — المعاينة هتطلبه مرة واحدة وتحفظه عليه' : 'مقفول: مفيش مورد واحد متحدد'; }
  if (gb) { gb.textContent = t.phone ? 'مشاركة عامة' : 'مشاركة عامة (مش للمورد)'; gb.classList.toggle('needs-wa-secondary', true); }
  if (ap) { ap.hidden = !noNum; const sp = $('waPhoneSup'); if (sp) sp.textContent = t.name || ''; const wi = $('waPhoneInput'); if (noNum && wi && !wi.value) wi.value = pendGet(t.name); }
  applyLockUI();
}
function applyLockUI() { /* R105 (Nova 2): a locked draft's print / export / copy / WhatsApp / share are OFF here too, and the reason is the banner on top of the body */
  const lk = lastDraftObj ? lockOf(lastDraftObj) : null;
  ['printLocalDraft', 'exportLocalDraft', 'copyLocalDraft', 'waLocalDraft', 'waGenericDraft'].forEach(id => { const b = $(id); if (!b) return; if (lk) { b.disabled = true; b.setAttribute('aria-disabled', 'true'); b.dataset.lockedBy = lk.kind; b.title = lk.msg; } else if (b.dataset.lockedBy) { delete b.dataset.lockedBy; b.disabled = false; b.removeAttribute('aria-disabled'); if (id === 'waLocalDraft') { try { refreshWaNote(); } catch { /* note only */ } } } });
}
if ($('localDraftBody')) $('localDraftBody').addEventListener('click', e => {
  if (e.target.closest('[data-dlg-assign]')) { assignSupplier(lastDraftObj ? loadDraftsList().findIndex(x => x.id === lastDraftObj.id) : -1); return; }
  if (e.target.closest('[data-dlg-merge]') && lastDraftObj) { const i = loadDraftsList().findIndex(x => x.id === lastDraftObj.id); if (i > 0) { try { $('localDraftDialog').close(); } catch { /* closed */ } mergeDraft(i); } return; }
  const o = e.target.closest('[data-dlg-open]'); if (o) { try { $('localDraftDialog').close(); } catch { /* closed */ } renderDraftsDialog(); try { $('draftsDialog').showModal(); } catch { /* open */ } const c = document.querySelector('[data-draft-idx="' + o.dataset.dlgOpen + '"]'); if (c) { c.classList.add('flash'); try { c.scrollIntoView({ block: 'nearest' }); } catch { /* scroll only */ } } }
});
function saveSupplierPhone(name, phone) { /* the number goes into the supplier's own record (the one every screen reads); contact data only — no money, no stock */
  const d = String(phone || '').replace(/[\s\-()]/g, ''); if (!phoneOk(d)) return { ok: false, why: 'الرقم لازم يكون 11 إلى 15 رقم (مثال 01012345678).' };
  if (!ensureSupplierRecord(name, d)) return { ok: false, why: 'ما اتحفظش الرقم على الجهاز.' };
  pendSet(name, ''); return { ok: true, phone: waPhone(d) };
}
if ($('waPhoneSave')) $('waPhoneSave').onclick = () => { if (!lastDraftObj) return; const t = waTargetOf(lastDraftObj), r = saveSupplierPhone(t.name, ($('waPhoneInput') || {}).value); if ($('localDraftStatus')) $('localDraftStatus').textContent = r.ok ? '✓ اتحفظ رقم ' + t.name + ' في بيانات المورد — زرار واتساب للمورد اشتغل.' : r.why; if (r.ok) { if ($('waPhoneInput')) $('waPhoneInput').value = ''; refreshWaNote(); } };
if ($('waPhoneInput')) $('waPhoneInput').addEventListener('input', () => { if (lastDraftObj) { const t = waTargetOf(lastDraftObj); if (t.name) pendSet(t.name, $('waPhoneInput').value); } });
if ($('waPhoneInput')) $('waPhoneInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); $('waPhoneSave').click(); } });
if ($('waShowPrices')) $('waShowPrices').onchange = () => { waPrices = $('waShowPrices').checked; try { renderDraftDialog(lastDraftObj); } catch { /* dialog redraw only */ } if ($('localDraftStatus')) $('localDraftStatus').textContent = waPrices ? 'الأسعار هتظهر للمورد في نص الواتساب.' : 'الأسعار والإجمالي اتشالوا من نص الواتساب — الأصناف والكميات بس.'; };
if ($('waLocalDraft')) $('waLocalDraft').onclick = () => { if (!lastDraftObj || blockIfStale(lastDraftObj)) return; let t = waTargetOf(lastDraftObj); const wi = $('waPhoneInput'); if (t.name && !t.phone && wi && phoneOk(wi.value)) { const r = saveSupplierPhone(t.name, wi.value); if (r.ok) { wi.value = ''; t = waTargetOf(lastDraftObj); refreshWaNote(); } } /* R105 (Nova 3): the number typed in this window is saved by the SAME press that sends */ msgPreview({ kind: 'wa', supplier: t.name, draft: lastDraftObj, build: np => draftText(lastDraftObj, { noPrices: np }), done: () => { if ($('localDraftStatus')) $('localDraftStatus').textContent = t.phone ? 'اتفتح واتساب على رقم ' + t.name + ' بنص الطلبية' + (waWithPrices() ? '.' : ' (من غير أسعار).') : t.name ? 'مفيش رقم واتساب محفوظ للمورد ده — اتفتح واتساب بنص الطلبية للمشاركة العامة.' : 'اتفتح واتساب بنص الطلبية — اختار المورد من هناك.'; } }); };
if ($('waGenericDraft')) $('waGenericDraft').onclick = () => { if (!lastDraftObj || blockIfStale(lastDraftObj)) return; msgPreview({ kind: 'wa', supplier: '', draft: lastDraftObj, build: np => draftText(lastDraftObj, { noPrices: np }), done: () => { if ($('localDraftStatus')) $('localDraftStatus').textContent = 'اتفتح واتساب بنص الطلبية للمشاركة العامة — اختار المورد من هناك.'; } }); };
if ($('copyLocalDraft')) {
  $('copyLocalDraft').onclick = () => {
    if (lastDraftObj && blockIfStale(lastDraftObj)) return;
    msgPreview({ kind: 'copy', draft: lastDraftObj, build: np => lastDraftObj ? draftText(lastDraftObj, { noPrices: np }) : lastDraftText, done: ok => { if ($('localDraftStatus')) $('localDraftStatus').textContent = ok ? 'تم نسخ القائمة بنجاح.' : 'النسخ غير متاح في المتصفح الحالي.'; } });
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
  return `<h3>${esc(supplierName(cart.supplierId))}</h3><p>السلة: ${esc(cart.cartId)}</p><ul>${cart.lines.map(l => `<li>${esc(dn(l.name))} — ${fmt(l.quantity)} × ${fmt(l.unitPrice)} = ${fmt(l.total)} ${esc(cart.currency)} ${l.seller ? ' · ' + esc(l.seller) : ''}</li>`).join('')}</ul><p>الإجمالي النهائي: <strong>${fmt(cart.total)} ${esc(cart.currency)}</strong></p><p>الضريبة: ${fmt(cart.tax)} · الخصم: ${fmt(cart.discount)}</p><p>طريقة الدفع المسجلة: ${esc(cart.payment)}</p><p>التوصيل: ${esc(cart.delivery)}</p>`;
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
/* ---- R97 (competitor member #6): supplier money inside Orders — balance, last invoice, last payment, due/late; a payment under fresh owner approval, logged ---- */
function ledger() { try { return window.NovaSupplierAccounts && window.NovaSupplierAccounts.createSupplierAccounts(localStorage, 'nova.supplierAccounts'); } catch { return null; } }
function rawLedger() { try { return JSON.parse(localStorage.getItem('nova.supplierAccounts') || 'null') || { suppliers: {}, moves: [] }; } catch { return { suppliers: {}, moves: [] }; } }
function registryNames() { try { const pv = window.__novaSupplierProvider || parentWin().__novaSupplierProvider; return pv && pv.suppliers ? pv.suppliers().map(x => String(x.name).trim()).filter(Boolean) : []; } catch { return []; } }
function supMoney(name) {
  let raw = rawLedger(), tHid = { by: {} }, A0 = null;
  try {
    const I0 = INTEL(); if (I0 && !I0.showTest()) {
      const rc = JSON.parse(localStorage.getItem('nova-rx-receipts-v1') || '[]'), ids = new Set((Array.isArray(rc) ? rc : []).filter(r => r && I0.isTestReceipt(r)).map(r => String(r.id)));
      if (ids.size) {
        const bad = (raw.moves || []).filter(m => m.type === 'invoice' && ids.has(String(m.id))), bi = new Set(bad.map(m => m.id));
        if (bad.length) { bad.forEach(m => { const e = tHid.by[m.supplierId] || (tHid.by[m.supplierId] = { n: 0, c: 0 }); e.n++; e.c += Number(m.cents) || 0; }); raw = { ...raw, moves: (raw.moves || []).filter(m => !bi.has(m.id) && !(m.type === 'reversal' && bi.has(m.target))) }; const snap = JSON.stringify(raw); A0 = window.NovaSupplierAccounts.createSupplierAccounts({ getItem: () => snap, setItem: () => {} }, 'nova.supplierAccounts'); }
      }
    }
  } catch { A0 = null; }
  const sid =  Object.keys(raw.suppliers || {}).find(id => String((raw.suppliers[id] || {}).name || '').trim() === String(name).trim());
  if (!sid) return { sid: '', has: false };
  const rev = new Set((raw.moves || []).filter(m => m.type === 'reversal').map(m => m.target)), mv = (raw.moves || []).filter(m => m.supplierId === sid && !rev.has(m.id));
  let cxIds = new Set(); try { cxIds = new Set((JSON.parse(localStorage.getItem('nova-rx-receipts-v1') || '[]') || []).filter(r => r && r.cancelled).map(r => String(r.id))); } catch { cxIds = new Set(); }
  const stale = mv.filter(m => m.type === 'invoice' && cxIds.has(String(m.id))); /* R99: an invoice whose receipt was CANCELLED never counts as «last invoice», even if the account still carries it */
  const inv = mv.filter(m => m.type === 'invoice' && !cxIds.has(String(m.id))).sort((a, b) => (b.at || 0) - (a.at || 0))[0], pay = mv.filter(m => m.type === 'payment').sort((a, b) => (b.at || 0) - (a.at || 0))[0];
  const A = A0 || ledger(); let bal = 0, ag = null; try { bal = A ? A.balance(sid) : 0; ag = A ? A.aging(sid) : null; } catch { /* no balance */ }
  const late = ag ? Math.round(((ag.d1_30 || 0) + (ag.d31_60 || 0) + (ag.d61_plus || 0)) * 100) / 100 : 0;
  const d = ms => { try { return new Date(ms).toISOString().slice(0, 10); } catch { return ''; } };
  const sumC = t => mv.filter(m => m.type === t).reduce((a, m) => a + (Number(m.cents) || 0), 0) / 100, nInv = mv.filter(m => m.type === 'invoice').length;
  const invSum = Math.round(sumC('invoice') * 100) / 100, paySum = Math.round((sumC('payment') + sumC('credit')) * 100) / 100, other = Math.round((bal - (invSum - paySum)) * 100) / 100; /* R98: where the balance comes from */
  return { sid, has: true, testHid: tHid.by[sid] ? { n: tHid.by[sid].n, amt: Math.round(tHid.by[sid].c) / 100 } : null, stale: stale.map(m => ({ ref: m.ref, amt: m.cents / 100 })), bal, invSum, paySum, other, nInv, late, current: ag ? ag.current : bal, lastInv: inv ? { at: d(inv.at), ref: inv.ref, amt: inv.cents / 100, due: d(inv.due) } : null, lastPay: pay ? { at: d(pay.at), amt: pay.cents / 100 } : null };
}
function creditDraftRows(name) { try { const x = JSON.parse(localStorage.getItem('novaSupplierCreditDraftsV1') || '[]'); return (Array.isArray(x) ? x : []).filter(d => d && String(d.supplier).trim() === String(name).trim()); } catch { return []; } }
function creditDraftsHtml(name, m) { /* R99 (Nova c): damaged / returned boxes = a DRAFT credit note; the balance changes only after the owner approves */
  const rows = creditDraftRows(name); if (!rows.length) return '';
  return rows.map(d => {
    const st = d.status === 'draft' ? 'مسودة — مستنية اعتماد المالك (الرصيد لسه محسوب كامل)' : d.status === 'approved' ? `اتعتمد (الرصيد ${d.balBefore != null ? fmtMoney(d.balBefore) + ' ← ' + fmtMoney(d.balAfter) : 'اتخصم'} ج.م)` : 'اترفضت (الرصيد زي ما هو)';
    return `<span class="sm-cn" data-sm-cn="${esc(d.id)}" data-cn-status="${esc(d.status)}"><b>إشعار دائن ${esc(INV(d.invoice))}</b> · ${esc(d.items.map(x => dn(x.name) + ' × ' + fmt(x.qty) + ' — السبب: ' + (x.kind === 'expired' ? 'منتهي' : x.kind === 'return' ? 'مرتجع' : 'تالف') + ' (' + fmtMoney(x.cost) + ' للعلبة = ' + fmtMoney(x.qty * x.cost) + ')').join('، '))} = −${fmtMoney(d.amount)} ج.م · ${esc(st)}`
      + (d.status === 'draft' ? ` <button type="button" class="secondary" data-cn-act="approve" data-cn-id="${esc(d.id)}">اعتمد الإشعار</button> <button type="button" class="secondary" data-cn-act="reject" data-cn-id="${esc(d.id)}">ارفض</button>` : '') + '</span>';
  }).join('');
}
function moneyHtml(name) {
  const m = supMoney(name);
  if (!m.has) return `<small class="sm-none" data-sm-none>مفيش رصيد — لسه مفيش فاتورة استلام للمورد ده (الحساب بيتفتح مع أول فاتورة).</small>`;
  return `<span class="sm-bal" data-sm-bal>الرصيد ${fmtMoney(m.bal)} ج.م</span>`
    + `<span class="sm-inv" data-sm-inv>${m.lastInv ? 'آخر فاتورة ' + esc(INV(m.lastInv.ref)) + ' · ' + fmtMoney(m.lastInv.amt) + ' ج.م · ' + esc(m.lastInv.at) : 'مفيش فواتير'}</span>`
    + `<span class="sm-pay" data-sm-pay>${m.lastPay ? 'آخر دفعة ' + fmtMoney(m.lastPay.amt) + ' ج.م · ' + esc(m.lastPay.at) : 'مفيش دفعات'}</span>`
    + `<span class="sm-why" data-sm-why>الرصيد ${fmtMoney(m.bal)} = ${m.nInv > 0 ? fmt(m.nInv) + (m.nInv === 1 ? ' فاتورة ' : ' فواتير ') : 'فواتير '}${fmtMoney(m.invSum)} − دفعات ${fmtMoney(m.paySum)}${Math.abs(m.other) > 0.004 ? ' ' + (m.other > 0 ? '+' : '−') + ' رصيد سابق ' + fmtMoney(Math.abs(m.other)) : ''} (آخر فاتورة بس هي اللي فوق، مش كل الرصيد)</span>`
    + creditDraftsHtml(name, m)
    + (m.testHid ? `<span class="sm-testhid" data-sm-testhid>ℹ ${fmt(m.testHid.n)} ${m.testHid.n === 1 ? 'فاتورة اختبار مستبعدة' : 'فواتير اختبار مستبعدة'} من حساب المورد ده (${fmtMoney(m.testHid.amt)} ج.م) — «إظهار الاختبار» يرجّعها.</span>` : '')
    + (m.stale && m.stale.length ? `<span class="sm-stale" data-sm-stale>⚠ فاتورة ملغية لسه واقفة على الحساب (${esc(m.stale.map(x => INV(x.ref) + ' ' + fmtMoney(x.amt)).join('، '))}) — مش بتتحسب آخر فاتورة؛ شغّل «مطابقة الرصيد» من الحسابات.</span>` : '')
    + `<span class="sm-age ${m.late > 0 ? 'late' : 'ok'}" data-sm-age>${m.bal <= 0 ? 'مفيش مستحق' : m.late > 0 ? 'متأخر ' + fmtMoney(m.late) + ' ج.م' : 'كله في الميعاد'}</span>`;
}
function renderSupplierMoney() {
  const box = $('supplierMoney'); if (!box) return;
  let names = [...new Set([...registryNames(), ...Object.values(rawLedger().suppliers || {}).map(x => String(x.name || '').trim())])].filter(Boolean);
  const tbS = testHide(names, 'supplier'); names = tbS.shown; /* R102 (Nova): test suppliers stay out of the money window unless «إظهار الاختبار» is on */
  box.innerHTML = `<h3 class="qs-h">حسابات الموردين <small>(من فواتير الاستلام والدفعات)</small></h3>` + testLineHtml(tbS.bar, 'مورد') + (names.length ? names.map(n => `<div class="sm-row" data-sm="${esc(n)}"><b dir="auto">${esc(n)}</b><div class="sm-vals">${moneyHtml(n)}</div><button type="button" class="secondary sm-btn" data-sm-pay-btn="${esc(n)}"${supMoney(n).has && supMoney(n).bal > 0 ? '' : ' disabled'}>سجّل دفعة</button></div>`).join('') : '<p class="hint">مفيش موردين مسجّلين لسه.</p>');
}
function openSupPay(name) {
  const m = supMoney(name); if (!m.has || !(m.bal > 0)) return;
  let dlg = $('supPayDialog'); if (dlg) dlg.remove();
  dlg = document.createElement('dialog'); dlg.id = 'supPayDialog'; dlg.className = 'needs-dialog'; dlg.setAttribute('aria-labelledby', 'supPayT');
  dlg.innerHTML = `<div class="dialog-head"><h2 id="supPayT">سداد للمورد: ${esc(name)}</h2><button type="button" class="close" data-sp-close aria-label="إغلاق">×</button></div><div class="dialog-body"><p class="sm-line">الرصيد المستحق <b>${fmtMoney(m.bal)} ج.م</b>${m.late > 0 ? ` · منه متأخر <b>${fmtMoney(m.late)} ج.م</b>` : ''}</p><label class="sp-f"><span>المبلغ (ج.م)</span><input id="spAmt" type="number" min="0.01" step="0.01" inputmode="decimal" value="${m.bal}" aria-label="مبلغ السداد"></label><label class="sp-f"><span>رقم الإيصال / المرجع (اختياري)</span><input id="spRef" maxlength="40" aria-label="مرجع السداد"></label><label class="check"><input id="spCash" type="checkbox" checked> اخصم المبلغ من الدرج (صرف نقدي)</label><p id="spMsg" class="hint" role="alert"></p></div><div class="dialog-actions"><button type="button" class="secondary" data-sp-close>إلغاء</button><button type="button" id="spOk" class="primary">تأكيد السداد (بيطلب اعتماد)</button></div>`;
  document.body.appendChild(dlg); dlg.showModal();
  const say = t => { $('spMsg').textContent = t; };
  dlg.addEventListener('click', e => { if (e.target.closest('[data-sp-close]')) dlg.close(); });
  $('spOk').onclick = async () => {
    const amt = Math.round(Number($('spAmt').value) * 100) / 100, ref = $('spRef').value.trim(), cash = $('spCash').checked;
    if (!(amt > 0)) { say('اكتب مبلغ صحيح.'); return; }
    if (amt > m.bal + 1e-9) { say('المبلغ أكبر من الرصيد المستحق (' + fmtMoney(m.bal) + ' ج.م).'); return; }
    let K = null; try { K = parentWin().__nxK; } catch { K = null; }
    if (!K || !K.act) { say('السداد بيحتاج اعتماد من شاشة التطبيق — افتح الصفحة من جوّه التطبيق.'); return; }
    $('spOk').disabled = true;
    try {
      const r = await K.act({ scope: 'purch', fresh: true, title: 'اعتماد طازج لسداد مورد', msg: `سداد ${fmtMoney(amt)} ج.م للمورد «${name}»${cash ? ' من الدرج' : ''}.`, label: 'سبب / ملاحظة السداد (لازم يتكتب)', presets: ['دفعة على الحساب', 'سداد فاتورة', 'سداد كامل الرصيد'] });
      if (!r) { say('السداد اتلغى — ما اتسجّلش حاجة.'); return; }
      const A = ledger(), id = ref || ('pay-' + Date.now().toString(36));
      A.pay({ id, supplierId: m.sid, amount: amt, ref: ref || id });
      if (cash) { try { const pv = window.__novaSupplierProvider || parentWin().__novaSupplierProvider; pv.cashOut(amt, 'سداد مورد: ' + name + (ref ? ' (' + ref + ')' : ''), 'supplier'); } catch { say('اتسجّل السداد لكن الخصم من الدرج فشل — ما تعيدش السداد، راجع الدرج.'); renderSupplierMoney(); return; } }
      try { if (K.ev) K.ev('spay', { item: 'سداد مورد: ' + name, amount: amt, why: (r.why || '') + (ref ? ' · مرجع ' + ref : ''), chg: `الرصيد ${fmtMoney(m.bal)} ← ${fmtMoney(Math.max(0, m.bal - amt))} ج.م` + (cash ? ' · من الدرج' : ''), scope: 'purch' }); } catch { /* the log never blocks */ }
      dlg.close(); renderSupplierMoney(); try { fillLocalBaskets(); } catch { /* cosmetic */ }
      showNoteToast(`اتسجّل سداد ${fmtMoney(amt)} ج.م للمورد «${name}» — الرصيد دلوقتي ${fmtMoney(supMoney(name).bal)} ج.م`);
    } catch (e) { say(e && e.code === 'overpayment' ? 'المبلغ أكبر من الفواتير المفتوحة.' : 'تعذّر تسجيل السداد. جرّب تاني.'); }
    finally { const b = $('spOk'); if (b) b.disabled = false; }
  };
}
document.addEventListener('click', async e => { const b = e.target.closest && e.target.closest('[data-cn-act]'); if (!b || b.disabled) return; b.disabled = true;
  const P = parentWin(); let r = null; try { r = P.novaR90 && P.novaR90.creditDecide ? await P.novaR90.creditDecide({ id: b.dataset.cnId, decision: b.dataset.cnAct }) : null; } catch { r = null; }
  b.disabled = false; renderSupplierMoney(); const bx = $('supplierMoney'); if (bx) bx.insertAdjacentHTML('beforeend', `<span class="sm-cn-msg" data-cn-msg role="status">${esc(r ? r.msg : 'القرار مش متاح دلوقتي.')}</span>`); });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-sm-pay-btn]'); if (b && !b.disabled) openSupPay(b.dataset.smPayBtn); });
function fillLocalBaskets() { /* R97: the order spread over the cheapest supplier we know from the saved receipts */
  const box = $('localBaskets'); if (!box) return;
  const active = items.filter(i => !i.issue && Number(i.qty) > 0), by = new Map();
  { const NP = netPicture(active); /* R98: net money + boxes incl. bonus, same as the recap */ active.forEach(i => { const k = itemSupplierLabel(i); const g = by.get(k) || { lines: [], b: 0, c: (NP.by.get(k) || {}).c || 0 }; g.lines.push(i); g.b = (NP.by.get(k) || {}).b || 0; by.set(k, g); }); }
  if (!active.length) { box.innerHTML = '<p class="sc-note">مفيش أصناف في الطلبية دلوقتي.</p>'; return; }
  const unaG = by.get('—'); by.delete('—');
  const PROV = { 'أوميت': 'aumet', 'فارما أوفرسيز': 'pharmaoverseas' }; /* R108 (Nova 2): ONE card per supplier — the two connected suppliers are always there (empty or not), never a second static card under the first */
  Object.keys(PROV).forEach(n => { if (!by.has(n)) by.set(n, { lines: [], b: 0, c: 0 }); }); /* R106 (Nova 2/3): «no supplier» is not a supplier — never a card, never in the money */
  const cards = [...by.entries()].map(([k, g]) => { const id = PROV[k] || '', n = g.lines.length, ph = supplierPhone(k); return `<article class="sc-card sc-local" data-lb="${esc(k)}"${id ? ` data-sc="${id}"` : ''}><div class="sc-top"><div class="sc-name"><h3 dir="auto">${esc(k)}</h3><small class="sc-conn" data-sc-conn${id ? '' : ' hidden'}>${n ? 'أرخص مورد معروف من فواتيرك' : ''}</small></div></div>`
    + (n ? `<div class="sc-stats"><div><b>${fmt(n)} صنف</b><small>في السلة</small></div><div><b>${fmt(g.b)}</b><small>علبة</small></div><div><b>${g.c > 0 ? fmtMoney(g.c) : '—'}</b><small>ج.م</small></div></div>` : `<p class="sc-empty" data-sc-empty>مفيش أصناف متوزعة على ${esc(k)} في الطلبية دي.</p>`)
    + `<div class="sc-money" data-sc-money>${moneyHtml(k)}${supMoney(k).has && supMoney(k).bal > 0 ? `<button type="button" class="secondary sm-btn" data-sm-pay-btn="${esc(k)}">سجّل دفعة</button>` : ''}</div>`
    + (n ? `<ul class="sc-lines">${g.lines.map(i => `<li dir="auto">${esc(dn(i.name))} ×${fmt(Number(i.qty) || 0)}${itemPriceNumber(i) !== null ? ' — ' + fmtMoney(itemPriceNumber(i)) + ' ج.م' : ''}</li>`).join('')}</ul><div class="sc-wa"><button type="button" class="secondary sc-wa-btn" data-lb-wa="${esc(k)}">${ph ? 'واتساب ' + esc(k) : 'مشاركة عامة (مش للمورد)'}</button><small>${ph ? 'على رقمه المحفوظ' : 'مفيش رقم محفوظ — بيفتح مشاركة نص من غير رقم'}</small></div>` : '')
    + (id ? `<button type="button" class="secondary sc-review" data-review-order="${id}">راجع سلة ${esc(k)} عند المورد</button>` : '') + `</article>`; }).join('');
  box.innerHTML = `<h3 class="sc-h">توزيع الطلبية على الموردين <small>(على أرخص مورد معروف من فواتير الاستلام)</small></h3><div class="sc-cards">${cards}</div>${unaG ? `<div class="sc-una" data-sc-una role="status">⚠ ${fmt(unaG.lines.length)} صنف من غير مورد (${esc(unaG.lines.map(i => dn(i.name)).join('، '))}${esc(pendTxt(unaG.lines.filter(i => pendSupOf(i)).map(i => ({ name: i.name, pend: pendSupOf(i) }))))}) — <b>خارج توزيع الموردين وخارج الإجمالي</b>${unaG.c > 0 ? ' (' + fmtMoney(unaG.c) + ' ج.م)' : ''}<button type="button" class="secondary" data-nr-assign>عيّن مورد</button></div>` : ''}`;
}
function basketDraft(k) { /* the lines of ONE supplier's basket as a draft-shaped object */
  const act = items.filter(i => !i.issue && Number(i.qty) > 0 && itemSupplierLabel(i) === k);
  return { savedAt: new Date().toISOString(), orderDiscPct: working.orderDisc, supplier: k === '—' ? '' : k, items: act.map(i => ({ key: i.key, name: i.name, qty: Number(i.qty) || 1, supplier: k, price: itemPriceNumber(i), discPct: Number(i.discPct) || 0, bonus: Number(i.bonus) || 0 })) };
}
if ($('localBaskets')) $('localBaskets').addEventListener('click', e => { const b = e.target.closest('[data-lb-wa]'); if (!b) return; const k = b.dataset.lbWa, d = basketDraft(k); msgPreview({ kind: 'wa', supplier: k === '—' ? '' : k, build: np => draftText(d, { noPrices: np }).replace('طلبية NOVA Rx', 'طلبية' + (k !== '—' ? ' ' + k : '') + ' — صيدلية السوسي') }); });
function fillSupplierCarts() {
  fillLocalBaskets();
  const lang = localStorage.getItem('nova-rx-language'), S = window.NovaSupplierStatus;
  if (mockScenario || !provider()) return;
  provider().listSuppliers().then(list => {
    for (const id of ['aumet', 'pharmaoverseas']) {
      const s = (list || []).find(x => x.id === id) || { id, state: 'unknown' }, k = S ? S.classify(s) : 'unknown', cn = document.querySelector('#localBaskets [data-sc="' + id + '"] [data-sc-conn]');
      if (!cn) continue; /* R108 (Nova 2): an unknown or failed check says NOTHING (no alarming «تعذر فحص الاتصال») — only a real state is shown */
      if (k && k !== 'unknown') { cn.hidden = false; cn.dataset.state = k; cn.textContent = S ? S.label(k, lang) : ''; }
    }
  }).catch(() => { /* a failed status check is not a card state */ });
}
if ($('openSupplierCarts')) $('openSupplierCarts').onclick = () => { if ($('draftsDialog')?.open) $('draftsDialog').close(); fillSupplierCarts(); $('supplierCarts').showModal(); };
if ($('closeSupplierCarts')) $('closeSupplierCarts').onclick = () => $('supplierCarts').close();
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-review-order]'); if (b) openOrder(b.dataset.reviewOrder); }); /* R108: the review button lives in the one supplier card, drawn by fillLocalBaskets */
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

/* R99 (Nova): the named preview scenario «R99-TEST» (order → sent → partial receipt with a damaged box → draft credit note) is created ONCE through the real receive pipeline, in a hidden frame — only on the preview Worker (or when called by hand), never on the real pharmacy link */
function previewSeed(tag, flag, msg, force, next) { /* the seed frame runs the REAL receive pipeline once; `next` runs when it is done (or already was) */
  const fin = () => { try { if (next) next(); } catch { /* optional */ } };
  try {
    if (!force && localStorage.getItem(flag) === 'done') return fin();
    if (!force && !PREVIEW_HOST) return;
    if (document.getElementById('seedFrame-' + tag)) return;
    const f = document.createElement('iframe'); f.id = 'seedFrame-' + tag; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1; f.style.cssText = 'position:fixed;width:1px;height:1px;left:-9999px;top:0;border:0;opacity:0;pointer-events:none';
    f.src = (PREVIEW_HOST ? '/' : '/index.html') + '?embed=receiving&seed=' + tag; /* the published preview serves the app at «/»; the local dev server serves its landing page there */
    const done = e => { if (e.origin !== location.origin || !e.data || !(msg in e.data)) return; window.removeEventListener('message', done); setTimeout(() => { try { f.remove(); } catch { /* gone */ } renderSupplierMoney(); fin(); }, 300); };
    window.addEventListener('message', done); document.body.appendChild(f);
  } catch { /* the scenario is optional */ }
}
function r99SeedOnce(force, next) { previewSeed('r99', 'nova-r99-seed-v1', 'novaR99Seed', force, next); }
/* R106 (Nova 1): the two REAL-shaped purchase invoices of the report (12181 أوميت · سيتامول 3 × 10.00 · 2026-12-21, 12186 فارما أوفرسيز · سيتامول 2 × 12.00 · 2026-12-22) are entered through the same real receive pipeline on the preview — whoever opens the preview after the report sees both prices and the saving without typing anything; each invoice only if it is not already there */
function r106SeedOnce(force, next) { previewSeed('r106', 'nova-r106-seed-v1', 'novaR106Seed', force, next); }
window.__novaR99Seed = () => r99SeedOnce(true);
window.__novaR106Seed = () => r106SeedOnce(true);
setTimeout(() => r99SeedOnce(false, () => r106SeedOnce(false)), 4000);


/* R110 (fan-boy 5): no orphan word — the last two words of every wrapped note/sentence are glued, so a line never ends with one lonely word */
(function noOrphans() {
  const SEL = 'small, p, li, label, h3, h4, span, b, em, div, td, .needs-eff, .needs-pnote, .needs-save, .needs-draft-sub, .needs-draft-who, .needs-draft-names, .lc-t td, .needs-end, .nr2-warn span, .nr2-save, summary';
  const glue = el => { /* the last two words sit in a no-wrap span (a normal space inside it — no no-break space, so the gap never disappears) */
    if (!el || (el.closest && el.closest('input, textarea, script, style, pre, [data-pv-text], .nb'))) return;
    const n = el.lastChild; if (!n || n.nodeType !== 3) return;
    try { if (/flex|grid/.test(getComputedStyle(el).display)) return; } catch { /* cosmetic */ } /* R113: in a flex/grid box the space between a text item and the span is dropped — «الأسعارالمعلنة» */
    const t = n.nodeValue; if (!t || t.length < 12) return;
    const k = t.replace(/\s+$/, ''), m = /\s(?=\S+$)/.exec(k); if (!m) return;
    const a = k.slice(0, m.index), pm = /\s(?=\S+$)/.exec(a); if (!pm) return; /* ≥ 3 words, else it stays as it is */
    const head = a.slice(0, pm.index + 1), tail = a.slice(pm.index + 1) + k.slice(m.index);
    const sp = document.createElement('span'); sp.className = 'nb'; sp.textContent = tail;
    n.nodeValue = head; el.appendChild(sp); if (t.length > k.length) el.appendChild(document.createTextNode(t.slice(k.length)));
  };
  const DATE = /\d{4}-\d{2}-\d{2}/;
  const wrapDates = root => { /* an ISO date never breaks at its hyphens: it sits in a no-wrap span (the text stays the same) */
    if (!root.querySelectorAll) return; const hits = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const n = w.currentNode, pe = n.parentElement; if (pe && DATE.test(n.nodeValue) && !pe.closest('.nw, pre, textarea, script, style, option, [data-pv-text]')) hits.push(n); }
    hits.forEach(n => { const fr = document.createDocumentFragment(); n.nodeValue.split(/(\d{4}-\d{2}-\d{2})/).forEach(part => { if (!part) return; if (DATE.test(part) && part.length === 10) { const sp = document.createElement('span'); sp.className = 'nw'; sp.textContent = part; fr.appendChild(sp); } else fr.appendChild(document.createTextNode(part)); }); if (n.parentNode) n.parentNode.replaceChild(fr, n); });
  };
  let q = new Set(), raf = 0;
  const run = () => { raf = 0; const a = [...q]; q = new Set(); a.forEach(root => { if (!root.isConnected) return; try { wrapDates(root); if (root.matches && root.matches(SEL)) glue(root); root.querySelectorAll && root.querySelectorAll(SEL).forEach(glue); } catch { /* cosmetic */ } }); };
  const push = n => { const el = n.nodeType === 1 ? n : n.parentElement; if (el) { q.add(el); if (!raf) raf = requestAnimationFrame(run); } };
  try { new MutationObserver(ms => ms.forEach(m => { m.addedNodes.forEach(push); if (m.type === 'characterData') push(m.target); })).observe(document.body, { childList: true, subtree: true, characterData: true }); } catch { /* cosmetic */ }
  push(document.body);
})();

/* R110 (fan-boy 12): a window that closes gives the focus back to the control that opened it (a row button that was re-drawn is found again by its row + action) */
(function focusReturn() {
  let lastClick = { el: null, t: 0 }; document.addEventListener('click', e => { lastClick = { el: e.target.closest ? (e.target.closest('button, summary, a, [role=button]') || e.target) : e.target, t: Date.now() }; }, true);
  const proto = HTMLDialogElement.prototype, orig = proto.showModal;
  proto.showModal = function () {
    let a = document.activeElement;
    if ((!a || a === document.body) && lastClick.el && Date.now() - lastClick.t < 1500) a = lastClick.el; /* the clicked menu item hid with its menu → the click target is the opener */
    if (a && a !== document.body && !this.contains(a)) {
      const tr = a.closest && a.closest('tr[data-key]');
      this.__opener = { el: a, key: tr ? tr.dataset.key : '', act: a.dataset ? (a.dataset.action || '') : '', id: a.id || '' };
      if (!this.__fr) { this.__fr = 1; this.addEventListener('close', () => {
        const o = this.__opener; this.__opener = null; if (!o) return;
        setTimeout(() => {
          let t = o.el && o.el.isConnected && o.el.offsetParent !== null ? o.el : null;
          if (!t && o.key && o.act) t = document.querySelector('#rows tr[data-key="' + (window.CSS && CSS.escape ? CSS.escape(o.key) : o.key) + '"] [data-action="' + o.act + '"]');
          if (!t && o.id) t = document.getElementById(o.id);
          if ((!t || t.offsetParent === null) && o.el && o.el.closest && o.el.closest('#needsMorePanel')) t = document.getElementById('needsMoreBtn'); /* the menu item closed with the menu → the menu button gets the focus */
          if (t && !document.querySelector('dialog[open]:modal')) { try { t.focus({ preventScroll: true }); } catch { /* cosmetic */ } }
        }, 30);
      }); }
    }
    return orig.apply(this, arguments);
  };
})();
