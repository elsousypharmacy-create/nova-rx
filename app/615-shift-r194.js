/* R194 — the shift screen («الوردية») for the hurried cashier: speed under pressure, one-press correction, zero movement.
   Lazy module (loads with the shift page). It never changes the money rules: closing still goes through the original close button,
   opening still goes through novaShiftOpen.open. What it adds:
   1. Enter / the close button open ONE confirm summary; an open invoice really blocks closing; the close button says why it is blocked.
   2. After closing: a toast with undo (Ctrl+Z works later too), «إعادة فتح الوردية», and the handover facts on the screen.
   3. A fixed grid for the close card, so the close button never moves (totals / difference / banner have their place from the start).
   4. A new open dialog (cashier first, reason on the disabled button, last cashier, search, quick amounts) that never goes through the accounts approval.
   5. Arrows / wheel never change money in the amount fields; in-place correction panels (opening float with undo, cashier name) and a drawer-expense panel in the rail. */
(function () {
  'use strict';
  var w = window, d = document;
  if (w.__nxSh194) return; w.__nxSh194 = 1;
  var SH = 'nova-rx-shift-v1', CL = 'nova-rx-shift-closings-v1', OP = 'nova-rx-shift-opens-v1', NM = 'nova-rx-cashier-names-v1', INV = 'nova-rx-active-invoice-v1',
    APR = 'nova-rx-approvers-v1', SYN = 'nova.shift.synced', UNDO = 'nova-rx-shift-undo-v1', RE = 'nova-rx-shift-reopens-v1', FIXK = 'nova-rx-float-fixes-v1', RSN = 'nova-rx-shift-reasons-v1', TXK = 'nova-rx-shift-texts-v1', TH = 10;
  function $(i) { return d.getElementById(i); }
  function J(k, f) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? f : v; } catch (e) { return f; } }
  function S(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function en() { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } }
  function T(a, e) { return en() ? e : a; }
  function m2(n) { return (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function st() { var s = J(SH, {}); return Array.isArray(s) || !s ? {} : s; }
  function closings() { var c = J(CL, []); return Array.isArray(c) ? c : []; }
  function openInvN() { var x = J(INV, null); return x && Array.isArray(x.lines) ? x.lines.length : 0; }
  function blind() { return d.documentElement.classList.contains('nx-blind'); }
  var PGK = 'nova-rx-shift-pg-v1'; function pgOk() { var g = J(PGK, null), cl = J('nova-rx-shift-closings-v1', []), lc = Array.isArray(cl) ? cl[cl.length - 1] : null, p = $('novaShiftClose'); return !!(g && lc && String(g.id) === String(lc.id) && Date.now() < Number(g.until) && p && p.dataset.shiftState !== 'open'); } w.__nxPgOk = pgOk; /* R226 8: a closing made UNDER a manager's approval keeps its own print open for 10 minutes — the report prints in one press, no second gate (nothing else opens) */
  function onShift() { return !!$('novaShiftClose'); }
  function isOpen() { var p = $('novaShiftClose'); return !!p && p.dataset.shiftState === 'open'; }
  function real(n) { return typeof w.novaRealName === 'function' ? !!w.novaRealName(n) : String(n || '').trim().length >= 2; }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function hm(ms) { var x = new Date(ms); return pad(x.getHours()) + ':' + pad(x.getMinutes()); }
  function hmd(ms) { var x = new Date(ms); return hm(ms) + ' · ' + pad(x.getDate()) + '/' + pad(x.getMonth() + 1); }
  function sameDay(a, b) { var x = new Date(a), y = new Date(b); return x.toDateString() === y.toDateString(); }
  function when(ms) { var n = Date.now(); return sameDay(ms, n) ? T('اليوم ', 'Today ') + hm(ms) : sameDay(ms, n - 864e5) ? T('أمس ', 'Yesterday ') + hm(ms) : hmd(ms); }
  /* a plain duration: «45 دقيقة» / «3 ساعات و20 دقيقة» / «يوم و3 ساعات» */
  function full(ms) { var x = new Date(ms); return pad(x.getDate()) + '/' + pad(x.getMonth() + 1) + '/' + x.getFullYear() + ' ' + hm(ms); } /* R221 7: the closing card says the whole date and time (night shifts) */
  function dur(ms) {
    var m = Math.max(0, Math.floor(ms / 60000)), dd = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mi = m % 60;
    var H = function (n) { return n === 1 ? 'ساعة' : n === 2 ? 'ساعتين' : n <= 10 ? n + ' ساعات' : n + ' ساعة'; };
    var M = function (n) { return n === 1 ? 'دقيقة' : n === 2 ? 'دقيقتين' : n <= 10 ? n + ' دقايق' : n + ' دقيقة'; };
    var D = function (n) { return n === 1 ? 'يوم' : n === 2 ? 'يومين' : n <= 10 ? n + ' أيام' : n + ' يوم'; };
    if (dd) return D(dd) + (h ? ' و' + H(h) : '');
    if (h) return H(h) + (mi ? ' و' + M(mi) : '');
    return M(mi);
  }
  function q(sel, root) { return (root || d).querySelector(sel); }

  /* ---------- toast with an action (floats on the left, above the footer bar; never inside the card) ---------- */
  function toast(msg, o) {
    o = o || {};
    var c = $('nxShToasts'); if (!c) { c = d.createElement('div'); c.id = 'nxShToasts'; c.setAttribute('aria-live', 'polite'); d.body.appendChild(c); }
    if (d.body.lastElementChild !== c) d.body.appendChild(c); /* R206 1: the toast box is always the LAST thing in the page, so adding / removing a toast never changes the document position of any other element */
    var el = d.createElement('div'); el.className = 'nx-sht' + (o.kind ? ' ' + o.kind : '') + (o.cls ? ' ' + o.cls : ''); el.setAttribute('role', o.kind === 'err' ? 'alert' : 'status');
    var s = d.createElement('span'); s.textContent = String(msg).replace(/(\d)\s+(ج\.م|EGP)/g, '$1\u00A0$2'); /* R198: the currency never wraps alone */ el.appendChild(s);
    if (o.action) { var b = d.createElement('button'); b.type = 'button'; b.textContent = o.action.label; b.addEventListener('click', function () { el.remove(); o.action.run(); }); el.appendChild(b); }
    if (o.cls === 'nx-uc') [].slice.call(c.children).forEach(function (x) { x.remove(); }); /* the close toast is the only one that matters then: older «تراجع» toasts (float, name) are stale and cover the buttons */
    [].slice.call(c.children).forEach(function (x) { if (x.textContent === msg + (o.action ? o.action.label : '')) x.remove(); });
    while (c.children.length >= 1) c.firstElementChild.remove(); /* R201 6: ONE toast at a time (a second one would grow upward over the close button) */
    c.appendChild(el);
    /* R208 4: a toast that holds an «undo» lives long (the phrase undo 30 s) and its countdown STOPS while the pointer is on it or a key focus is inside it; it never ends under the cashier's hand */
    var life = o.ms || 7000; if (o.action) life = Math.max(life, 30000); /* R209 6: EVERY undo toast (zero, ready reason, name, float, closing…) lives 30 s with a visible countdown */ var left = life, t0 = 0, tmr = 0, cdEl = null;
    if (o.action && life >= 10000) { cdEl = d.createElement('small'); cdEl.className = 'nx-cd'; cdEl.setAttribute('aria-hidden', 'true'); s.appendChild(cdEl); }
    var paint = function () { if (cdEl) cdEl.textContent = '\u00A0· ' + Math.max(1, Math.ceil(left / 1000)) + '\u00A0' + T('ث', 's'); };
    var run = function () { clearInterval(tmr); t0 = Date.now(); var l0 = left; tmr = setInterval(function () { if (!el.isConnected) { clearInterval(tmr); return; } left = l0 - (Date.now() - t0); if (left <= 0) { clearInterval(tmr); el.remove(); } else paint(); }, 250); };
    var hold = function () { clearInterval(tmr); left = Math.max(left, Math.min(life, 5000)); paint(); };
    if (o.action) { el.addEventListener('mouseenter', hold); el.addEventListener('mouseleave', run); el.addEventListener('focusin', hold); el.addEventListener('focusout', function () { if (!el.matches(':hover')) run(); }); }
    paint(); run(); placeToast(); [60, 250, 700].forEach(function (ms) { setTimeout(placeToast, ms); }); return el;
  }

  /* R208 1: the foot bar's own box is held by inline numbers too (left 10 / right 290 / fixed): whatever else touches the page, the bar keeps the same edges before, during and after any toast */
  function healBar() {
    var b = $('nxEnd'); if (!b || !b.getClientRects().length) return; guardBar();
    if (w.innerWidth <= 800) { var ps = b.style; if (ps.position || ps.left || ps.right) { ps.removeProperty('position'); ps.removeProperty('left'); ps.removeProperty('right'); ps.removeProperty('width'); } return; } /* R219 3: on a phone the foot line flows under the content — nothing pins it */
    var want = [10, Math.round(w.innerWidth - 290)], r = b.getBoundingClientRect();
    if (Math.abs(r.left - want[0]) <= 1 && Math.abs(r.right - want[1]) <= 1) return;
    var st = b.style; st.setProperty('position', 'fixed', 'important'); st.setProperty('left', '10px', 'important'); st.setProperty('right', '290px', 'important'); st.setProperty('width', 'auto', 'important'); st.setProperty('box-sizing', 'border-box', 'important');
  }
  /* R209 1: the foot bar is also GUARDED by observers: a change of its size or of its style/class (whatever caused it: a toast, a late stylesheet, another script) is put back inside the same frame, before it is painted */
  var barObs = null, barEl = null;
  /* R209: the hidden purchases frame (#novaPurFrame) finishes loading late on a slow network and its page takes the keyboard focus, so a cashier typing a reason lost every letter after that. While the purchases page is not the one on screen the focus goes straight back to the box that had it. */
  function frameInert() { var f = d.getElementById('novaPurFrame'); if (!f) return; var shut = !d.documentElement.classList.contains('nova-pur-open'); if (shut !== !!f.inert) f.inert = shut; }
  try { new MutationObserver(frameInert).observe(d.documentElement, { attributes: true, attributeFilter: ['class'] }); if (d.body) new MutationObserver(frameInert).observe(d.body, { childList: true }); frameInert(); } catch (e) {}
  /* R209: a `storage` event from another tab or from the hidden purchases frame re-drew the whole shift card (it is part of the reports page) and wiped a half-typed count / reason; the page code now asks this before it re-draws */
  w.__nxHold = function () { try { var c = $('novaShiftClose'); if (!c || !c.getClientRects().length) return false; var n = $('novaShiftNote'), k = $('novaShiftCount'); return !!((n && n.value) || (k && k.value) || c.contains(d.activeElement) || $('nxShConfirm')); } catch (e) { return false; } };
  var lastFoc = null;
  d.addEventListener('focusin', function (e) { var t = e.target; if (t && t.id !== 'novaPurFrame' && t.nodeType === 1) lastFoc = t; }, true);
  w.addEventListener('blur', function () { setTimeout(function () { var a = d.activeElement; if (a && a.id === 'novaPurFrame' && !d.documentElement.classList.contains('nova-pur-open') && lastFoc && lastFoc.isConnected) { try { lastFoc.focus({ preventScroll: true }); } catch (e) {} } }, 0); });
  function guardBar() {
    var b = $('nxEnd'); if (!b || b === barEl) return; barEl = b;
    try { if (barObs) { barObs[0].disconnect(); barObs[1].disconnect(); } } catch (e) {}
    var fix = function () { try { healBar(); } catch (e) {} };
    barObs = [];
    try { var ro = new ResizeObserver(fix); ro.observe(b); ro.observe(d.documentElement); barObs.push(ro); } catch (e) { barObs.push({ disconnect: function () {} }); }
    try { var mo = new MutationObserver(fix); mo.observe(b, { attributes: true, attributeFilter: ['style', 'class'] }); barObs.push(mo); } catch (e) { barObs.push({ disconnect: function () {} }); }
  }
  /* R201 6: on the shift screen the toast sits right under the close button (inside the card column), never over a working button: where the footer bar's lock chip is in the way it moves to the right of the chip */
  function placeToast() {
    var c0 = $('nxShToasts'); if (!c0) return; healBar();
    var cd = $('novaShiftClose'), vw = w.innerWidth, vh = w.innerHeight;
    if (!onShift() || !cd || !cd.getBoundingClientRect().height) { if (c0.style.top || c0.classList.contains('nx-col')) { ['top', 'left', 'maxWidth', 'bottom', 'right', 'width'].forEach(function (k) { c0.style[k] = ''; }); c0.classList.remove('nx-col'); } return; }
    var cr = cd.getBoundingClientRect(), rail = q('#novaPageView .nx-rail'), rr = rail && rail.getBoundingClientRect(), h = c0.offsetHeight || 56, top, left, width;
    if (rr && rr.width >= 200 && rr.left >= cr.right - 2) { /* R204 3: the toast lives in the rail column, at the BOTTOM of the screen: under every rail button and every panel, beside (never over) the card, the footer chip and the buttons */
      c0.classList.add('nx-col'); width = Math.min(Math.round(rr.width) - 16, 340); left = Math.round(rr.left) + 8; top = vh - 14 - h;
      var rb0 = 0; [].forEach.call(d.querySelectorAll('#novaPageView button,#novaPageView .nx-item'), function (b0) { if (b0.closest('#nxShToasts') || !b0.getClientRects().length) return; var r0 = b0.getBoundingClientRect(); if (r0.width > 2 && r0.left >= rr.left - 4 && r0.top < vh && r0.bottom > rb0) rb0 = r0.bottom; }); if (rb0 + 8 > top) top = Math.min(Math.round(rb0 + 8), vh - 6 - h); /* R227 6: under the lowest visible rail button, never over it */
      if (rb0 && rb0 + 8 + h > vh - 6) { var fe = $('nxEnd'), ft = fe && fe.getClientRects().length ? fe.getBoundingClientRect().top : vh, ty = Math.round(cr.bottom + 10); if (ty + h <= Math.min(vh, ft) - 12) { c0.classList.remove('nx-col'); left = Math.round(cr.left + 25); width = Math.min(440, Math.round(cr.width) - 50); top = ty; } } /* R228 3: the rail column is full down to the foot bar (nothing free under its last button) — the toast goes in the free space UNDER the card instead, over no button */
      var pn = q('#nxShRpF,#nxShRpN,#nxShExp'), pr0 = null; if (pn) { var pr = pn.getBoundingClientRect(); pr0 = pr; if (pr.bottom + 8 > top) top = Math.min(pr.bottom + 8, vh - 6 - h); }
      var chp = $('nxScopeChip'), cpr = chp && chp.getClientRects().length ? chp.getBoundingClientRect() : null; if (cpr && cpr.width > 2 && cpr.right > left - 14 && cpr.bottom > top - 6 && cpr.top < top + h + 6) top = Math.max(60, cpr.top - 12 - h); /* R205 7: never over the footer bar, whatever its width */
      var eb = $('nxEnd'), er = eb && eb.getClientRects().length ? eb.getBoundingClientRect() : null; /* R207 4: the toast never touches the foot bar's box either: it keeps 12px off its end (narrower if need be) and, if there is no room beside it, goes above it */
      if (er && er.width > 2 && top + h > er.top - 12 && !(pn && pr0 && pr0.bottom + 8 > er.top - 12 - h)) top = Math.max(60, Math.round(er.top - 12 - h)); /* R208 1: the toast never shares the foot bar's rows at all: it ends 12px above the bar */
      if (er && er.width > 2 && top + h > er.top - 6 && top < er.bottom + 6 && left < er.right + 12) { var l2 = Math.round(er.right + 12), w2 = vw - 8 - l2; if (w2 >= 200) { left = l2; width = Math.min(width, w2); } else top = Math.max(60, er.top - 12 - h); }
    } else { /* narrow screens: right of the card when there is room, else under the «آخر تقفيل» slot */
      c0.classList.remove('nx-col'); var b = $('novaShiftDo'), br = b && b.offsetParent ? b.getBoundingClientRect() : null, le = $('novaShiftLast'), lr = le && le.offsetParent ? le.getBoundingClientRect() : null;
      left = cr.left + 25; width = Math.max(320, cr.width - 50); top = Math.min((lr ? lr.bottom : br ? br.bottom : cr.bottom - 60) + 6, vh - 8 - h);
      var bmx = 0; [].forEach.call(cd.querySelectorAll('button'), function (bx) { if (bx.getClientRects().length) { var bb = bx.getBoundingClientRect(); if (bb.bottom > bmx && bb.bottom < vh) bmx = bb.bottom; } }); if (bmx && top < bmx + 6) top = Math.min(bmx + 6, vh - 8 - h); /* R226 8: the closing toast never sits over the card's own buttons (on a phone it covered «طباعة تقرير الوردية», so the first press hit the toast) */
    }
    c0.style.top = Math.round(top) + 'px'; c0.style.left = Math.round(left) + 'px'; c0.style.bottom = 'auto'; c0.style.right = 'auto'; c0.style.width = Math.round(width) + 'px'; c0.style.maxWidth = Math.round(width) + 'px';
  }

  /* ---------- CSS ---------- */
  var Y = ':not(#a#a#a#a#a#a#a#a#a#a)', V = 'html body #novaPageView[data-view=shift]' + Y, P = V + ' #novaShiftClose' + Y;
  var B = V + ' #novaShiftClose[data-shift-state=open] #novaShiftOpenBody' + Y, BB = B.replace(/^html body/, 'html.nx-blind body');
  var css = '';
  function c(sel, rule) { if (/^(\.nx-sh|#nxShToasts)/.test(sel)) sel = sel.split(',').map(function (x) { return 'html body' + Y + ' ' + x; }).join(','); css += sel + '{' + rule + '}'; }
  var SV = function (p) { return 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'%3E%3Cpath d=\'' + p + '\'/%3E%3C/svg%3E")'; };
  var MK_WARN = SV('M12 2 1 21h22L12 2zm1 15h-2v-2h2v2zm0-4h-2V9h2v4z'), MK_X = SV('M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7 4.3 4.3l6.3 6.3 6.3-6.3z'), MK_DN = SV('M5.4 8 12 14.6 18.6 8 20 9.4l-8 8-8-8z'), MK_LT = SV('M16 5.4 9.4 12l6.6 6.6-1.4 1.4-8-8 8-8z'), MK_UP = SV('M12 4 2 20h20L12 4z'), MK_TD = SV('M12 20 2 4h20L12 20z'), MK_OK = SV('M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z');
  function ico(sel, mk, sz, pos) { c(sel + (pos || '::before'), 'content:"";display:inline-block;width:' + sz + 'px;height:' + sz + 'px;margin-inline-end:5px;vertical-align:-2px;background:currentColor;-webkit-mask:' + mk + ' center/contain no-repeat;mask:' + mk + ' center/contain no-repeat'); }
  /* the card uses the width, text is readable */
  c(V + ' #novaShiftClose', 'width:100%!important;max-width:760px!important;margin-inline:auto!important');
  css += '@media(min-width:1500px){' + V + ' #novaShiftClose{max-width:900px!important}}';
  c(P + ' label,' + P + ' #novaShiftExpected,' + P + ' [data-shift-row],' + P + ' [data-shift-sale]', 'font-size:16px!important');
  c(P + ' #novaShiftFormula', 'font-size:14px!important;opacity:1!important;color:#475467!important');
  c(P + Y + ' #novaShiftLast', 'font-size:16px!important;font-weight:700!important;line-height:1.4!important;color:#1d2939!important;background:#f2f4f7;border:1px solid #d0d5dd;border-radius:10px;padding:6px 12px!important');
  c(P + Y + ' #novaShiftLast::before', 'content:"تقفيل سابق";display:inline-block;background:#344054;color:#fff;border-radius:999px;padding:0 10px;margin-inline-end:14px;font-size:15px;font-weight:800;line-height:24px'); /* R204 7: clearly a PREVIOUS closing, with its date and time */
  c(P + ' #novaShiftOpenBox', 'font-size:16px!important');
  /* the fixed grid of the open card: nothing above the close button changes height */
  c(B, 'display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:16px;row-gap:0;align-items:center;position:relative;grid-template-rows:44px 44px 48px 32px 32px 32px 32px 32px 32px 52px 42px 24px 64px 10px 56px'); /* R210 7: the difference row is 10px taller (the five totals rows give 2px each back) (more air under the difference line); R208 6: +2px under the difference line and +2px under the note label, taken from the count label row and the spare row — the close button stays where it was. R203: the reason row is 64px for good (3 lines) — taken from the diff row (-8) and the spare row under the box (-12): the card and the close button stay where they were */
  css += '@media(max-height:800px){' + B + '{grid-template-rows:44px 44px 44px 32px 32px 32px 32px 32px 28px 48px 39px 24px 64px 7px 56px}}'; /* a short screen (1366×768): the close button ends above the footer bar */
  c(B + '>*', 'margin:0!important;box-sizing:border-box');
  var G = function (sel, area) { c(B + ' ' + sel, 'grid-area:' + area + '!important'); };
  G('#nxShiftWho', '1/1/2/2'); G('#nxShMeta', '1/2/2/3'); G('#nxShInv', '2/1/3/3');
  G('label[for=novaShiftFloat]', '3/1/4/2'); G('#novaShiftFloat', '3/2/4/3'); G('#nxFloatFix', '3/2/4/3');
  c(B + ' #novaShiftFloat', 'justify-self:start;width:36%!important'); c(B + ' #nxFloatFix', 'justify-self:end;width:60%!important');
  G('[data-shift-row=cash]', '4/1/5/2'); G('[data-shift-row=ret]', '4/2/5/3'); G('[data-shift-row=debt]', '5/1/6/2'); G('#novaShiftExpected', '5/2/6/3');
  G('[data-shift-row=out]', '6/1/7/2'); G('[data-shift-row=vault]', '6/2/7/3');
  G('[data-shift-sale=card]', '7/1/8/2'); G('[data-shift-sale=wallet]', '7/2/8/3'); G('[data-shift-sale=credit]', '8/1/9/3');
  G('#nxShiftUnlock', '4/1/9/3'); c(B + ' #novaShiftFormula', 'display:none!important');
  G('label[for=novaShiftCount]', '9/1/10/3'); G('#novaShiftCount', '10/1/11/2'); G('#novaShiftDenomBtn', '10/2/11/3'); G('#novaShiftCountErr', '11/1/12/3'); G('#novaShiftDiff', '11/1/12/3');
  c(B + ' #novaShiftCountErr', 'z-index:2;background:#fff;align-self:stretch;display:flex;align-items:center');
  G('label[for=novaShiftNote]', '12/1/13/3'); G('#novaShiftNote', '13/1/14/3'); G('#novaShiftNoteErr', '14/1/15/3'); G('#novaShiftMsg', '14/1/15/3');
  G('#novaShiftDo', '15/1/16/3'); G('.nova-shift-acts', '15/1/16/3');
  c(B + ' #novaShiftDo', 'justify-self:start;width:75%!important'); c(B + ' .nova-shift-acts', 'justify-self:end;width:23%');
  c(V + ' #novaShiftClose[data-shift-state=open] #novaShiftOpenBox', 'display:none!important');
  c(B + ' [data-shift-row],' + B + ' [data-shift-sale],' + B + ' #novaShiftExpected', 'display:flex!important;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid #eaecf0;padding:0 2px!important;min-height:0!important;height:100%');
  /* blind close and hidden-in-place elements keep their place (visibility, not display) */
  c(BB + ' [data-shift-sale],' + BB + ' [data-shift-row],' + BB + ' #novaShiftExpected', 'display:flex!important;visibility:hidden!important');
  c(BB + ' #novaShiftDiff,' + BB + ' #novaShiftNoteErr', 'display:block!important;visibility:hidden!important');
  c(BB + ' #novaShiftPrint,' + P.replace(/^html body/, 'html.nx-blind body') + ' #novaShiftNoteReq', 'visibility:hidden!important');
  c(B + ' #novaShiftCountErr,' + B + ' #novaShiftNoteErr,' + B + ' #novaShiftMsg', 'display:block!important;overflow:hidden;font-size:15px!important;line-height:1.35');
  c(B + ' #novaShiftCountErr[hidden],' + B + ' #novaShiftNoteErr[hidden]', 'visibility:hidden');
  c(B + ' #novaShiftDiff', 'height:100%!important;overflow:hidden;font-size:18px!important;font-weight:800!important;display:flex!important;align-items:center');
  c(B + ' #novaShiftNote', 'height:100%!important;min-height:0!important;resize:none!important;font-size:16px!important');
  c(B + ' #novaShiftCount,' + B + ' #novaShiftFloat', 'height:100%!important;min-height:0!important;font-size:20px!important;font-weight:700!important');
  c(B + ' #novaShiftDenomBtn,' + B + ' #nxFloatFix', 'height:44px!important;min-height:44px!important;font-size:15px!important;margin:0!important;width:100%');
  c(B + ' #novaShiftDo', 'height:100%!important;min-height:56px!important;font-size:20px!important;font-weight:800!important;position:static!important');
  c(B + ' #novaShiftDo::after,' + B + ' #novaShiftDo[data-timer]::after', 'content:none!important;display:none!important');
  c(B + ' .nova-shift-acts', 'display:flex!important;margin:0!important;padding:0!important;align-items:center');
  c(B + ' #novaShiftPrint', 'min-height:44px!important;height:56px;width:100%;font-size:15px!important;padding:0 8px');
  c(B + ' #nxShiftUnlock', 'align-self:stretch;z-index:2;background:#fffaf0;border:1px solid #f5d28a;border-radius:10px;padding:10px 12px!important;display:flex!important;flex-direction:column;justify-content:center;gap:8px;font-size:15px!important');
  c(B + ' #nxShiftUnlock button', 'min-height:44px!important;font-size:16px!important;align-self:flex-start');
  c(B + ' #nxShiftUnlock [data-prevpend]', 'font-weight:700;color:#7a4300;line-height:1.5'); /* R220 4: the «an earlier closing waits for an approval» line */
  c(B + ' #nxShiftWho', 'font-size:18px!important;font-weight:800!important;border:0!important;padding:0!important');
  /* meta line: how long, stale warning, name fix */
  c(B + ' #nxShMeta', 'display:flex;align-items:center;gap:10px;font-size:15px;color:#344054;overflow:hidden');
  c(B + ' #nxShMeta .m', 'flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis');
  c(B + ' #nxShMeta.old .m', 'color:#b42318;font-weight:800');
  c(B + ' #nxShMeta button', 'min-height:44px;padding:0 14px;font-size:15px');
  /* open-invoice slot: always there, blocking when there is an invoice */
  c(B + ' #nxShInv', 'display:flex;align-items:center;gap:10px;border-radius:10px;padding:0 12px;font-size:15px;line-height:1.35;overflow:hidden;background:#f2faf5;border:1px solid #cfe9d9;color:#17653a');
  c(B + ' #nxShInv.on', 'background:#fff1f0;border-color:#f3b4ae;color:#912018;font-weight:700');
  c(B + ' #nxOpenInv', 'display:none!important');
  c(B + ' #nxShInv .msg', 'flex:1;min-width:0');
  c(B + ' #nxShInv #nxOpenInv', 'margin:0!important;padding:0!important;border:0!important;background:none!important;color:inherit!important;font-size:15px!important;flex:1;min-width:0');
  c(B + ' #nxShInv,' + B + ' #nxShMeta', 'align-self:stretch');
  c(B + ' #nxShInv [hidden]', 'display:none!important');
  c(B + ' #novaShiftNote,' + B + ' label[for=novaShiftNote]', 'display:block!important;visibility:visible!important');
  c(B + ' #novaShiftNoteErr,' + B + ' #novaShiftNoteReq', 'visibility:hidden!important');
  c(B + ' #novaShiftNote[aria-invalid]', 'border-color:inherit!important;box-shadow:none!important;outline:0!important');
  c(B + ' #nxShInv button', 'min-height:44px;padding:0 14px;font-size:15px;white-space:nowrap');
  /* the close button: ready / blocked */
  c(B + ' #novaShiftDo.nx-blocked', 'background:#e4e7ec!important;color:#1d2939!important;border:2px dashed #667085!important;box-shadow:none!important');
  c(B + ' #novaShiftDo.nx-blocked svg', 'opacity:.7');
  c(B + ' #novaShiftDo.nx-blocked.inv', 'background:#fff1f0!important;color:#912018!important;border-color:#f04438!important');
  /* success state (after closing) */
  c(P + ' #novaShiftSummary', 'font-size:16px!important;padding:16px!important;border-width:2px!important');
  c(P + ' #novaShiftSummary>strong', 'font-size:20px!important;display:block;margin-bottom:8px');
  c(P + ' #novaShiftSummary>div:not(#nxShDone):not(.nx-shs-acts)', 'display:none!important');
  c(P + ' #nxShDone .r', 'display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid #eaecf0;font-size:16px');
  c(P + ' #nxShDone .r b', 'font-variant-numeric:tabular-nums');
  c('html.nx-blind body #novaPageView #novaShiftSummary #novaShiftPrintAfter' + Y + Y, 'display:inline-flex!important'); /* R205 6: the approval ends at the closing, but the report of the shift the cashier JUST closed (numbers already shown in this summary) stays printable */
  c(P + ' #nxShDone .r.short b', 'color:#b42318');
  c(P + ' #nxShDone .r.over b', 'color:#1849a9'); /* R204 6: surplus is BLUE, shortage RED, match GREEN */
  c(P + ' .nx-shs-acts', 'display:flex!important;flex-wrap:wrap;gap:10px!important;margin-top:12px!important');
  c(P + ' .nx-shs-acts button', 'min-height:48px!important;font-size:16px!important;padding:0 18px');
  c(P + ' #nxShHint', 'font-size:14px;color:#475467;margin-top:8px');
  /* rail: open button, expense panel */
  var RB = 'html body #novaPageView[data-view=shift]' + Y + Y + Y;
  c(RB + ' #novaShiftOpenBtn,' + RB + ' #novaShiftOpenNew,' + RB + ' #nxActLogBtn', 'min-height:52px!important;height:52px!important;font-size:17px!important;font-weight:800!important');
  c(RB + ' #nxActLogBtn', 'height:48px!important;min-height:48px!important;font-weight:600!important;font-size:16px!important');
  c('html body #novaPageView[data-view=shift]' + Y + ' .nx-rail .nx-item', 'min-height:48px!important;font-size:16px!important');
  c(V + ' .nx-rail #nxShExp', 'margin:10px 0;padding:12px;border:1px solid #d0d5dd;border-radius:12px;background:#fff;display:flex;flex-direction:column;gap:8px');
  c(V + ' #nxShExp label', 'font-size:15px;font-weight:700');
  c(V + ' #nxShExp input,' + V + ' #nxShExp select', 'min-height:48px;font-size:16px;width:100%;box-sizing:border-box');
  c(V + ' #nxShExp button', 'min-height:48px;font-size:16px');
  c(V + ' #nxShExp .e', 'min-height:22px;font-size:14px;color:#b42318');
  /* correction / expense panels live in the rail (a separate column): nothing in the card is covered or moved */
  var RP = V + ' .nx-rail .nx-rp';
  c(RP + ',' + V + ' .nx-rail #nxShExp', 'position:fixed;z-index:8;right:22px;left:auto;width:268px;top:60px;max-height:calc(100vh - 100px);overflow:auto;margin:0;padding:12px;border:1px solid #98a2b3;border-radius:12px;background:#fff;box-shadow:0 12px 30px rgba(16,24,40,.22);display:flex;flex-direction:column;gap:5px;box-sizing:border-box;color:#101828');
  c(RP + ' b,' + V + ' #nxShExp b', 'font-size:16px');
  c(RP + ' label,' + RP + ' .lb,' + V + ' #nxShExp label', 'font-size:15px;font-weight:700;margin-top:2px;color:#1d2939');
  c(RP + ' input,' + V + ' #nxShExp input,' + V + ' #nxShExp select', 'min-height:48px!important;font-size:17px;width:100%;box-sizing:border-box;padding:0 10px');
  c(RP + ' .chips', 'display:flex;flex-wrap:wrap;gap:6px');
  var RC = V + Y + ' .nx-rail .nx-rp .chip';
  c(RC, 'min-height:44px!important;height:auto;padding:0 12px!important;font-size:15px!important;border-radius:999px!important;border:2px solid #d0d5dd!important;background:#fff!important;font-weight:700;cursor:pointer;color:#101828!important');
  c(RC + '.sel', 'background:#1570ef!important;border-color:#1570ef!important;color:#fff!important');
  c(RP + ' .e,' + V + ' #nxShExp .e', 'height:40px;min-height:40px;font-size:14px;line-height:1.35;color:#b42318;overflow:hidden;flex:none');
  c(RP + ' .a', 'display:flex;gap:8px');
  c(RP + ' .a button,' + V + ' #nxShExp button', 'min-height:48px;font-size:16px;padding:0 14px');
  c(RP + ' .a [data-ok]', 'flex:1');
  c(V + Y + Y + ' .nx-rail .nx-rp .nx-notready,' + V + Y + Y + ' .nx-rail #nxShExp .nx-notready', 'background:#e4e7ec!important;color:#1d2939!important;border:2px dashed #667085!important;box-shadow:none!important');
  /* the approval dialog (R195): a small card in the middle, the screen behind it dimmed but still seen */
  c('#novaSaleApproval' + Y, 'background:rgba(16,24,40,.52)!important');
  c('#novaSaleApproval' + Y + ' form', 'box-shadow:0 24px 60px rgba(0,0,0,.45);width:min(420px,calc(100vw - 32px))');
  /* the closed card: one big button */
  c(P + Y + Y + ' #nxShBigOpen', 'display:block!important;width:100%!important;height:72px!important;min-height:72px!important;margin:6px 0 14px!important;font-size:22px!important;font-weight:800!important;border-radius:14px!important');
  c(P + Y + Y + ' #nxShBigOpen[hidden]', 'display:none!important');
  c(P + ' #novaShiftSummary>strong[role=button]', 'cursor:pointer;min-height:44px;line-height:44px;margin-bottom:0');
  c(P + ' #novaShiftSummary>strong[role=button]::after', 'content:"";display:inline-block;width:14px;height:14px;margin-inline-start:6px;vertical-align:-2px;background:currentColor;-webkit-mask:' + MK_DN + ' center/contain no-repeat;mask:' + MK_DN + ' center/contain no-repeat');
  c(P + ' #novaShiftSummary[data-nx=shut]>strong[role=button]::after', '-webkit-mask:' + MK_LT + ' center/contain no-repeat;mask:' + MK_LT + ' center/contain no-repeat');
  c(P + ' #novaShiftSummary[data-nx=shut] #nxShDone', 'display:none');
  /* the tabs say the truth on this screen: only «الوردية» is the current one */
  c('html body[data-nova-view=shift] .nova-nav .nova-tab[data-page=reports]' + Y + Y + Y, 'background:transparent!important;color:#1d1d1f!important;font-weight:600!important;box-shadow:none!important;border-color:transparent!important;background-color:#eef0f3!important');
  /* on the shift screen the toasts live in the rail's free column (never over the card, the count or the close button) */
  var TS = 'html body[data-nova-view=shift]' + Y + ' #nxShToasts';
  /* R201 6: (R194 kept them in the rail column, ~800px from the close button) now they sit right under the close button — placeToast() */
  c(TS, 'left:auto;right:auto;width:max-content');
  c(TS + ' .nx-sht', 'flex-wrap:nowrap;gap:12px');
  c(TS + '.nx-col .nx-sht,' + TS.replace(' #nxShToasts', ' #nxShToasts.nx-col') + ' .nx-sht', 'flex-direction:column;align-items:stretch;gap:6px;padding:8px 12px;font-size:15px;line-height:1.4'); /* R228 3: a toast is smaller and shorter (nothing below it is covered) */
  c(TS.replace(' #nxShToasts', ' #nxShToasts.nx-col') + ' .nx-sht button', 'width:100%;min-height:44px!important;height:44px!important;font-size:15px');
  c(TS.replace(' #nxShToasts', ' #nxShToasts.nx-col'), 'width:auto');
  c(TS + ',' + TS + ' .nx-sht', 'pointer-events:none'); c(TS + ' .nx-sht button,' + TS + ' .nx-sht a', 'pointer-events:auto'); /* R227 6: a toast never swallows a press meant for the button under it — only its own «تراجع» button takes presses */
  c(P + Y + ' #nxShOpenNewS', 'min-height:52px!important;font-size:17px!important;font-weight:800!important');
  /* toasts */
  c('#nxShToasts', 'position:fixed;left:24px;bottom:76px;z-index:99999;display:flex;flex-direction:column;gap:8px;max-width:min(560px,calc(100vw - 48px));pointer-events:none');
  c('#nxShToasts', 'width:max-content;contain:layout style');
  css += 'html body #novaPageView.nx-rep>#novaRepActs:has([data-sdl]):not(#a#a){height:auto!important;min-height:260px;overflow:visible}html body #novaPageView.nx-rep>#novaRepActs>.rep-act:has([data-sdl]):not(#a#a){height:auto!important;min-height:54px;padding:8px 2px!important;align-items:flex-start}'; /* R217 2: the card grows to show EVERY closing line (no clipping, no «+N كمان») */
  css += 'body:not([data-nova-view=shift]) #nxShToasts{display:none!important}'; /* R217 3: the shift toasts (and their «تراجع») live on the shift screen only */
  /* R206 1: the foot bar is pinned by its own numbers on this screen — nothing (a toast included) can resize it or shift its texts */
  c('html body #novaPageView>#nxEnd' + Y, 'position:fixed!important;left:10px!important;right:290px!important;width:auto!important;box-sizing:border-box'); /* R210 1: ONE width for the foot bar on every state and every screen that has it (viewport − 300px, the rail's column is always reserved) */
  c(V + '>#nxEnd>span', 'flex:none!important;white-space:nowrap');
  c('#nxShToasts .nx-sht span', 'flex:1 1 auto;min-width:0');
  c('#nxShToasts .nx-sht', 'pointer-events:auto;display:flex;flex-wrap:nowrap;align-items:center;gap:12px;background:#101828;color:#fff;border-radius:12px;padding:4px 12px;font-size:15px;line-height:1.35;box-shadow:0 10px 18px -8px rgba(16,24,40,.38)'); /* R208 1: the shadow never reaches the foot bar's edge */ 
  c('#nxShToasts .nx-sht.err', 'background:#912018');
  c('#nxShToasts .nx-sht .nx-cd', 'font-size:13.5px;font-weight:600;opacity:.85;white-space:nowrap;display:inline-block;min-width:3.6em');
  c('#nxShToasts .nx-sht button', 'min-height:44px;min-width:110px;padding:0 16px;border-radius:10px;border:1px solid rgba(255,255,255,.55);background:rgba(255,255,255,.14);color:#fff;font:inherit;font-weight:800;cursor:pointer;white-space:nowrap');
  /* confirm + open dialogs */
  c('.nx-shd-ov', 'position:fixed;inset:0;z-index:99995;background:rgba(16,24,40,.46);display:flex;align-items:center;justify-content:center;padding:16px');
  c('.nx-shc-ov', 'align-items:flex-start;padding-top:max(10px,calc((100vh - 700px)/2))'); /* R202 2: the confirm hangs from a FIXED top: whatever changes inside it, nothing above the buttons can move them */
  c('.nx-shd', 'position:relative;background:#fff;color:#101828;border-radius:16px;box-shadow:0 24px 60px rgba(16,24,40,.35);width:100%;max-width:500px;max-height:94vh;overflow:auto;padding:20px 22px;display:flex;flex-direction:column;gap:10px;font-size:16px');
  c('.nx-shd h3', 'margin:0;font-size:21px');
  c('.nx-shd label', 'font-size:16px;font-weight:800;margin-top:4px');
  c('.nx-shd input[type=text],.nx-shd input[type=search],.nx-shd input:not([type])', 'background:#fff;color:#101828;min-height:52px;font-size:20px;padding:0 14px;border:2px solid #98a2b3;border-radius:10px;width:100%;box-sizing:border-box');
  c('.nx-shd input:focus', 'border-color:#1570ef;outline:none;box-shadow:0 0 0 3px rgba(21,112,239,.2)');
  c('.nx-shd .x', 'position:absolute;top:8px;inset-inline-end:8px;width:52px!important;height:52px!important;min-width:52px!important;min-height:52px!important;border:2px solid #98a2b3!important;background:#e4e7ec!important;color:#101828!important;border-radius:12px!important;font-size:30px!important;line-height:1!important;font-weight:700!important;cursor:pointer;padding:0!important');
  c('.nx-shd .chips', 'display:flex;flex-wrap:wrap;gap:8px;min-height:48px;align-content:flex-start');
  c('.nx-shd .chip', 'min-height:48px!important;height:auto!important;padding:0 16px!important;font-size:17px!important;border-radius:999px;border:2px solid #d0d5dd!important;background:#fff!important;font-size:17px;font-weight:700;cursor:pointer;color:#101828!important');
  c('.nx-shd .chip.sel', 'background:#1570ef!important;border-color:#1570ef!important;color:#fff!important');
  c('.nx-shd [data-chips] .chip.sel', 'background:#067647!important;border-color:#067647!important;color:#fff!important'); /* R202 8: the chosen CASHIER is green, the chosen AMOUNT stays blue */
  c('.nx-shd .chip small', 'font-size:13px;font-weight:600;opacity:.85;margin-inline-start:6px');
  c('.nx-shd .row', 'display:flex;align-items:center;gap:10px');
  c('.nx-shd .row input', 'flex:1');
  c('.nx-shd .inv', 'background:#fff1f0;border:1px solid #f3b4ae;color:#912018;border-radius:10px;padding:10px 12px;font-size:15px;font-weight:700');
  c('.nx-shd .err', 'min-height:24px;color:#b42318;font-size:15px;font-weight:700');
  c('.nx-shd .acts', 'display:flex;gap:10px;margin-top:4px');
  c('.nx-shd .acts .go', 'flex:1 1 0;min-width:0;min-height:60px;font-size:19px;font-weight:800;overflow:visible;white-space:normal;line-height:1.25;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 10px;text-align:center');
  c('.nx-shd .acts .go small', 'display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px;font-weight:700;opacity:.95'); /* R209 8: a long cashier name shortens (…) inside the green button; the cancel button never shrinks, is never cut and the dialog never scrolls sideways */
  c('.nx-shd .acts button:not(.go)', 'flex:none;white-space:nowrap');
  c('.nx-shd', 'overflow-x:hidden!important');
  c('.nx-shd .acts button', 'min-height:60px;font-size:17px;padding:0 20px');
  c('.nx-shd .go.nx-notready', 'background:#e4e7ec!important;color:#1d2939!important;border:2px dashed #667085!important');
  c('.nx-shc', 'gap:7px;max-width:min(820px,94vw)'); /* R210 4: the confirm is wide enough that a 400-character reason + note show whole, no inner scroll */ /* R206 4: room for the note hint — the buttons always end inside the screen */
  c('.nx-shc .r', 'display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid #eaecf0;font-size:19px');
  c('.nx-shc .r b', 'font-variant-numeric:tabular-nums;font-size:21px');
  c('.nx-shc .r.note,.nx-shc .r.rsn', 'flex-direction:column;align-items:stretch;justify-content:flex-start;gap:4px;padding:10px 0'); /* R212 5: the title has its OWN line above the text; the text takes the full width */ /* R209 5: the «ملاحظة / السبب» title is its own fixed column (never stretched, never touching the text), top-aligned with the FIRST line of the text, 18px of air between them */
  c('.nx-shc .r.note>span,.nx-shc .r.rsn>span', 'flex:none;min-width:0;line-height:24px;font-size:17px;font-weight:800;color:#344054;padding:0;margin:0;white-space:nowrap');
  c('.nx-shc .r.note>b,.nx-shc .r.rsn>b', 'min-width:0;margin:0;padding-inline-start:0!important');
  c('.nx-shc .r.bad b', 'color:#b42318');
  c('.nx-shc .r.note b,.nx-shc .r.rsn b', 'font-size:17px;line-height:24px;max-height:none!important;padding:0 0 4px!important;overflow:visible!important;text-align:start;flex:none;white-space:pre-wrap;overflow-wrap:anywhere;outline-offset:3px'); /* R206 4: exactly 3 whole lines, wheel / Ctrl+Home / Ctrl+End inside, same hint as the reason box */
  c('.nx-shc .r b.none', 'color:#475467;font-weight:700');
  c('.nx-shc .r.over b', 'color:#1849a9');
  c('.nx-shc .warn.over', 'background:#eff4ff;border-color:#a4bcfd;color:#1849a9');
  c('.nx-shc .warn', 'background:#fff1f0;border:1px solid #f3b4ae;color:#912018;border-radius:10px;padding:10px 12px;font-weight:800;font-size:16px');
  c('.nx-shc .nx-cm', 'height:22px;font-size:15px;font-weight:800;color:#1d2939;line-height:22px;margin-top:2px');
  c('.nx-shc h3', 'margin:0 0 12px!important'); /* R211 4: compact, equal spacing — the hint line and the error line are one short row each (they used to reserve ~70px), the title has air above the first row */
  c('.nx-shc .why', 'font-size:16px;font-weight:800;margin-top:6px');
  c('.nx-shc textarea', 'width:100%;box-sizing:border-box;height:82px;min-height:82px;max-height:82px;font-size:17px;line-height:26px;padding:0 12px;overflow-y:auto;border:2px solid #98a2b3;border-radius:10px;background:#fff;color:#101828;resize:none');
  c('.nx-shc .e', 'height:22px;line-height:22px;margin-top:-29px;padding-inline-start:150px;box-sizing:border-box;position:relative;overflow:hidden;color:#b42318;font-size:15px;font-weight:700');
  c(V + Y + Y + ' .nx-shs-acts .nx-notready', 'background:#e4e7ec!important;color:#1d2939!important;border:2px dashed #667085!important;box-shadow:none!important');
  c('#nxShPrW', 'scroll-margin-bottom:96px;scroll-margin-top:16px');
  c('#nxShActs.nx-blindhide', 'display:flex!important');
  c('#nxShPrW', 'align-self:center;font-size:15px;font-weight:700;line-height:1.4;color:#912018;flex:1 1 140px;min-width:0');
  c('.nx-shc .go.nx-notready', 'background:#e4e7ec!important;color:#1d2939!important;border:2px dashed #667085!important');
  c('.nx-shc .blindnote', 'background:#f2f4f7;border-radius:10px;padding:10px 12px;font-size:15px;color:#344054');
  /* R196: quick amounts for the count (+50 / +100 / +200 / reset) sit in the SAME row as the count field — no row is added, the close button never moves */
  c(B + ' #novaShiftCount', 'justify-self:start;width:78%!important');
  c(B + ' #novaShiftDenomBtn', 'justify-self:end;width:124px!important;white-space:nowrap;padding:0 8px!important;font-size:14px!important');
  G('#nxShQuick', '10/1/11/3');
  c(B + ' #nxShQuick', 'display:flex;gap:6px;align-items:center;margin-inline:40% 132px!important;min-width:0;z-index:1');
  c(B + ' #nxShQuick .nx-qc', 'flex:1;min-width:0;min-height:46px!important;height:46px!important;padding:0 4px!important;font-size:16px!important;font-weight:800!important;border:2px solid #98a2b3!important;border-radius:10px!important;background:#fff!important;color:#101828!important;cursor:pointer;font-variant-numeric:tabular-nums');
  /* R196: every button of the screen is at least 44px (a global .btn rule made some ~31–40) */
  var V4 = V + Y + Y + Y; /* more ids than the rail's own «.btn{32px!important}» rule */
  var T44 = [V4 + ' #nxNameFix', V4 + ' #nxFloatFix', V4 + ' #nxShInvGo', V4 + ' #nxShMeta button', V4 + ' .nx-rail button', V4 + ' .nx-rail .nx-item', V4 + ' #nxShExp button', V4 + ' .nx-rp .a button', V4 + ' #novaShiftSummary button', V4 + ' #novaShiftPrint', V4 + ' #novaShiftExpGo'].join(',');
  c(T44, 'min-height:44px!important;box-sizing:border-box');
  c(V4 + ' #nxShExp .a button,' + V4 + ' .nx-rp .a button,' + V4 + ' #nxShExp>button', 'min-height:48px!important;font-size:16px!important');
  /* R197: approver chips inside the approval dialog (dark card) */
  var AD = '#novaSaleApproval' + Y;
  c(AD + Y + ' .nx-apt', 'font-size:15px;font-weight:700;color:#344054;margin:8px 0 4px'); /* R203 5 */
  c(AD + ' .nx-apr', 'display:flex;flex-wrap:wrap;gap:8px');
  c(AD + Y + ' .nx-apr .nx-apb', 'min-height:44px!important;height:auto!important;padding:0 18px!important;font-size:16px!important;font-weight:700!important;border-radius:999px!important;border:2px solid #98a2b3!important;background:#fff!important;color:#101828!important;cursor:pointer'); /* R202 4: light = NOT chosen */
  c(AD + Y + ' .nx-apr .nx-apb:focus-visible', 'outline:3px solid #1570ef;outline-offset:2px');
  c(AD + Y + ' form', 'overflow-x:hidden!important');
  c(AD + Y + ' .nx-apr .nx-apb.sel', 'background:#1570ef!important;border-color:#1570ef!important;color:#fff!important');
  c(AD + ' form button', 'min-height:44px!important');
  c(AD + ' form.nx-nameok [data-sa-ok]', 'display:none!important');
  c(AD + ' form.nx-nameok [data-sa-cancel]', 'flex:1');
  c(RP + ' .lb.act', 'background:#ecfdf3;border:1px solid #abefc6;color:#067647;border-radius:10px;padding:8px 10px;font-weight:700');
  c('html body[data-nova-view=shift]' + Y + Y + ' #nxMore', 'display:none!important'); /* the footer «more below» pill peeked out from under the footer chip */
  c('html body[data-nova-view=shift]' + Y + Y + ' #nxScopeChip [data-nx-sclock],html body[data-nova-view=shift]' + Y + Y + ' #nxScopeChip .nx-sc-t,html body[data-nova-view=shift]' + Y + Y + ' #nxScopeChip .nx-sc-w', 'display:none!important'); /* R205 6: ONE countdown (the card header's) */ /* R204 5: ONE «قفل الاعتماد» (in the card); the footer is information only on this screen */
  /* R197: «قفل الاعتماد» is a full 46px target, the approver name stays on ONE line */
  var SC = 'html body[data-nova-view=shift]' + Y + ' #nxScopeChip';
  c(SC, 'flex-wrap:nowrap;white-space:nowrap;padding:3px 6px 3px 12px;gap:12px;width:auto;max-width:calc(100vw - 28px)');
  c(SC + '>span:first-child', 'flex:none;white-space:nowrap');
  c(SC + ' b', 'display:inline-block;max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom');
  c(SC + ' .nx-sc-n', 'white-space:nowrap');
  c(SC + ' button[data-nx-sclock]', 'min-height:46px!important;height:46px!important;min-width:64px!important;font-size:15px!important');
  /* R198 1: ONE «افتح وردية جديدة» on the closed card (the card / summary one; the rail copy is hidden) */
  c(V + ' #novaShiftOpenNew', 'display:none!important');
  /* R198 2: reason chips in the confirm summary */
  c('.nx-shc .nx-rcs', 'display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 8px');
  c('.nx-shc' + Y + ' .nx-rcs .nx-rc', 'min-height:44px!important;height:auto!important;padding:0 18px!important;font-size:17px!important;font-weight:700!important;border-radius:999px!important;border:2px solid #98a2b3!important;background:#fff!important;color:#101828!important;cursor:pointer');
  c('.nx-shc' + Y + ' .nx-rcs .nx-rc.sel', 'background:#1d2939!important;border:3px solid #101828!important;color:#fff!important');
  /* R198 4: every target of these dialogs is >= 44px */
  c('#novaSaleApproval' + Y + ' input', 'min-height:44px!important');
  c('#nxFixDlg' + Y + ' button,#novaDayReportModal' + Y + ' button', 'min-height:44px!important');
  c('#nxFixDlg' + Y + ' .nova-dlg-x,#novaDayReportModal' + Y + ' .nova-dlg-x', 'width:44px!important;height:44px!important;min-width:44px!important');
  c('.nx-shd' + Y + ' button,.nx-shd' + Y + ' .chip', 'min-height:44px!important');
  c('#nxShToasts' + Y + ' button', 'min-height:44px!important;height:44px!important;min-width:110px');
  /* R198 5: «صفّر» looks ready while there is a count; with no count it is really disabled and looks it */
  c(B + ' #nxShQuick .nx-qc.z', 'border-style:solid!important;border-color:#fda29b!important;background:#fef3f2!important;color:#b42318!important;font-weight:800!important');
  c(B + ' #nxShQuick .nx-qc.z:disabled', 'border-style:dashed!important;border-color:#d0d5dd!important;background:#f2f4f7!important;color:#98a2b3!important;cursor:default');
  /* R198 6: the count label does not touch the amber lock box (margin inside its grid area: nothing below moves) */
  c(B + ' #nxShiftUnlock', 'align-self:start!important;height:calc(100% - 10px)!important');
  c(B + ' label[for=novaShiftCount]', 'align-self:end;overflow:visible;line-height:18px;font-size:14px!important');
  /* R199 1: nothing can move the card: the open card has ONLY its fixed rows (strays get no row), the correction panels float over the screen's edge */
  c(B, 'grid-auto-rows:0px');
  /* R204 7: the previous-closing line lives in the card's free row 6 (it used to sit under the footer bar at 1366) */
  var LV = V + ' #novaShiftClose[data-shift-state=open]'; c(LV + Y, 'position:relative');
  /* R209 2: the previous-closing note no longer lives INSIDE the card (in row 6 it sat on top of the «out of the drawer» and «to the vault» totals when a shift had them): it is a block of the right-hand column, under the log button — nothing in the card can ever move because of it, and no total is covered */
  var RS = V + ' .nx-rail #nxShLastR' + Y;
  c(RS, 'display:block!important;position:fixed!important;top:340px!important;left:calc(100vw - 270px)!important;right:auto!important;margin:0!important;width:250px!important;height:auto!important;min-height:0!important;box-sizing:border-box;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;padding:10px 12px!important;line-height:1.7!important;font-size:15px!important;font-weight:700!important;color:#1d2939!important;background:#f2f4f7;border:1px solid #d0d5dd;border-radius:10px;order:99');
  c(RS, 'position:static!important;order:-1;width:auto!important;max-height:none!important;overflow:visible!important;flex:none'); /* R223 2: in the rail\'s own flow, under the counters — it can never sit over the cash-moves list */
  c(RS + '::before', 'content:"تقفيل سابق";display:block;width:max-content;background:#344054;color:#fff;border-radius:999px;padding:0 10px;margin:0 0 6px!important;font-size:14.5px;font-weight:800;line-height:24px');
  c(RS + ':empty', 'display:none!important');
  c(RS + ' .hd', 'display:block;font-weight:700;margin-bottom:2px'); c(RS + ' .nx226-p', 'display:inline-block;white-space:nowrap;margin-inline-end:10px;font-weight:700'); c(RS + ' .nx226-p bdi', 'unicode-bidi:isolate;direction:ltr');
  c(RS + ' .w', 'display:block;font-weight:700;margin-top:4px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.4'); c(RS + ' .w b', 'font-weight:800;color:#344054'); c(RS, 'max-height:calc(100vh - 354px)!important;overflow-y:auto!important');
  c(V + ':has(#novaShiftClose[data-shift-state=closed]) .nx-rail #nxShLastR' + Y, 'display:none!important');
  c(V + ' #novaShiftClose #novaShiftLast' + Y + Y, 'display:none!important'); /* the app's own line stays in the card (its code inserts the closing summary before it) but is never shown: the rail block shows its text */
  c('html.nx-blind body #novaPageView[data-view=shift] .nx-rail #nxShLastR' + Y, 'visibility:hidden!important'); /* blind: the place stays reserved, with nothing readable in it */
  /* R199 6: «الحسابات» once on this screen (the top tab; the side copy is hidden) */
  c(V + ' .nx-rail .nx-shift-back', 'display:none!important');
  /* R199 3: the required reason label */
  c(B + ' label[for=novaShiftNote].nx-req', 'color:#b42318;font-weight:800');
  /* R199 4: × of the approval dialog */
  c('#novaSaleApproval' + Y + ' form', 'position:relative');
  c('#novaSaleApproval' + Y + Y + ' #novaSaT', 'padding-left:52px!important;box-sizing:border-box;min-height:52px;display:flex;align-items:center'); /* R228 6: the × (52 px, top corner) never sits on the message's first lines (the amount / reason of an expense approval) — the message starts below it */
  c('#novaSaleApproval' + Y + Y + ' .nx-sax', 'position:absolute!important;top:6px;left:6px!important;right:auto!important;width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;padding:0!important;border:0!important;border-radius:10px!important;background:transparent!important;color:#475467!important;font-size:32px!important;line-height:1!important;cursor:pointer;z-index:3');
  c('#novaSaleApproval' + Y + Y + ' .nx-sax:hover', 'background:#eef1f4!important;color:#101828!important');
  /* R199 5: the lock button: the whole phrase, 48px, FIRST (reading start) in the bar */
  var SC2 = 'html body[data-nova-view=shift]' + Y + Y + Y + Y + Y + Y + ' #nxScopeChip'; /* beats the footer-bar rule of 614 (max-height 46, 50 ids) */
  c(SC2, 'min-height:50px!important;max-height:52px!important;height:50px!important;padding:1px 12px 1px 6px!important;bottom:9px!important');
  c(SC + ' button[data-nx-sclock]', 'order:-1;min-height:48px!important;height:48px!important;min-width:112px!important;white-space:nowrap;font-size:16px!important;font-weight:700!important');
  /* R200 1: the approval × — like the new-shift dialog's (grey square), bigger, with a hit area that reaches 10px past the box (rounded corners no longer eat the corner clicks) */
  c('#novaSaleApproval' + Y + Y + ' .nx-sax', 'top:8px!important;left:8px!important;width:52px!important;height:52px!important;min-width:52px!important;min-height:52px!important;border:2px solid #98a2b3!important;background:#e4e7ec!important;color:#101828!important;border-radius:12px!important;font-size:30px!important;line-height:1!important;font-weight:700!important;padding:0!important');
  c('#novaSaleApproval' + Y + Y + ' .nx-sax::before', 'content:"";position:absolute;inset:-8px');
  c('#novaSaleApproval' + Y + Y + ' #novaSaT', 'padding-left:68px!important');
  /* R200 2: reason chips in the card beside the note box, only while the reason is required (no new row: they share the note row) */
  c(B + ' #nxShNoteChips', 'grid-area:13/1/14/3;justify-self:end;width:37%;display:flex;gap:8px;align-items:center;z-index:2');
  c(B + ' #nxShNoteChips[hidden]', 'display:none!important');
  c(B + '.nx-nw #novaShiftNote', 'width:61%!important;justify-self:start');
  c(B + ' #nxShNoteChips .nx-nc', 'flex:1;min-width:0;min-height:46px!important;height:46px!important;padding:0 6px!important;font-size:15px!important;font-weight:700!important;border-radius:999px!important;border:2px solid #98a2b3!important;background:#fff!important;color:#101828!important;cursor:pointer;white-space:nowrap');
  c(B + ' #nxShNoteChips .nx-nc.sel', 'background:#1d2939!important;border:3px solid #101828!important;color:#fff!important');
  /* R200 4: the loud answer of an empty required reason */
  css += '@keyframes nxShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-7px)}40%{transform:translateX(7px)}60%{transform:translateX(-5px)}80%{transform:translateX(5px)}}';
  c('.nx-shc' + Y + ' .nx-shake', 'animation:nxShake .38s ease-in-out');
  c(B + ' .nx-shake', 'animation:nxShake .38s ease-in-out');
  c('.nx-shc' + Y + ' textarea.nx-bad', 'border:2px solid #b42318!important;background:#fff1f0!important');
  c('.nx-shc' + Y + ' .e', 'height:32px!important;min-height:32px!important;overflow:hidden;font-size:16px!important;font-weight:800!important;line-height:1.5;display:flex;align-items:center');
  /* R200 7: the float-correction reason chips look different from the closing reason chips (blue) */
  c(RC + '.fx', 'background:#eff8ff!important;border-color:#84caff!important;color:#175cd3!important');
  c(RC + '.fx.sel', 'background:#1570ef!important;border-color:#1570ef!important;color:#fff!important');
  /* R201 CSS */
  c(B + ' #nxShQuick', 'margin-inline:40% 0!important'); c(B + '.nx-dn #nxShQuick', 'margin-inline-end:132px!important');
  c(B + ' #nxShQuick .nx-qc', 'font-size:15px!important;padding:0 2px!important');
  c(B + ' #nxShQuick .nx-qc.z', 'flex:1.25;border-radius:999px!important;margin-inline-start:14px;padding:0 14px!important;overflow:visible;white-space:nowrap');
  /* R213 11: no text symbols (✕ ⚠ ✓ ▾ ◂ come out as empty boxes □ on some devices): every mark is an SVG drawn as a mask, so it takes the text colour and exists everywhere */
  c(B + ' #nxShQuick .nx-qc.rcn', 'font-size:15px!important;border-color:#b54708!important;color:#93370d!important;background:#fffaeb!important');
  c(B + ' #novaShiftCount.nx-cl', 'background:#f2f4f7!important;color:#344054!important;border-color:#98a2b3!important;cursor:not-allowed');
  c('#nxShFin textarea', 'width:100%;box-sizing:border-box;min-height:84px;font-size:17px;line-height:1.5;padding:8px 10px;border:2px solid #98a2b3;border-radius:10px;font-family:inherit');
  c('#nxShFin textarea.nx-bad', 'border-color:#b42318;background:#fff1f0');
  c('#nxShFin label.why', 'font-weight:800;font-size:16px');
  c('#nxShFin .nx-rcs', 'display:flex;gap:8px;flex-wrap:wrap');
  c('#nxShFin .nx-rc', 'min-height:44px;padding:0 14px;border:2px solid #98a2b3;border-radius:10px;background:#fff;font-size:16px;font-weight:700;cursor:pointer');
  c('#nxShFin .e', 'color:#b42318;font-weight:800;min-height:22px');
  c('#nxShFin .acts', 'display:flex;gap:10px;flex-wrap:wrap');
  c('#nxShFin .acts button', 'min-height:50px;font-size:17px');
  c('#nxShFixWhy,#nxShNameWhy', 'width:100%;box-sizing:border-box;min-height:44px;font-size:16px;padding:6px 10px;border:2px solid #98a2b3;border-radius:10px;font-family:inherit');
  c(B + ' #nxShSumAp', 'min-height:44px');
  c('#novaDayReport .nova-dr-ap', 'display:block;font-style:normal;font-weight:700;text-align:center;font-size:13px;margin-bottom:2px');
  c('#novaApproversCard .nx-apv-row', 'display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid #eaecf0');
  c('#novaApproversCard .nx-apv-add', 'display:flex;gap:8px;margin-top:8px');
  c('#novaApproversCard .nx-apv-add input', 'flex:1;min-height:44px;font-size:16px;padding:6px 10px;border:2px solid #98a2b3;border-radius:10px');
  c('#novaApproversCard button', 'min-height:44px');
  ico(B + ' #nxShQuick .nx-qc.z', MK_X, 14); c(B + ' #nxShQuick .nx-qc.z::before', 'margin-inline-end:6px;vertical-align:-1px');
  ico('.nx-shc .warn', MK_WARN, 18); ico('.nx-shd .e:not(:empty)', MK_WARN, 16); ico(B + ' #nxShNoteWarn:not([hidden])', MK_WARN, 15); ico(B + ' #nxShTop .w.low', MK_WARN, 15); ico(B + ' #nxShMeta.old .m', MK_WARN, 15); ico(B + ' #nxShInv .msg:not([hidden])', MK_WARN, 15);
  ico(B + ' #novaShiftDiff[data-state=short]', MK_TD, 14); ico(B + ' #novaShiftDiff[data-state=over]', MK_UP, 14); ico(B + ' #novaShiftDiff[data-state=match]', MK_OK, 15); ico(P + ' #novaShiftSummary>strong', MK_OK, 16);
  ico('.nx-shc .r.pend>span', MK_WARN, 16); ico('.nx-shd [data-inv]:not(:empty)', MK_WARN, 16); ico(B + ' #nxShTabs .nx-tab.need', MK_WARN, 14); ico(P + ' #novaShiftSummary .pend', MK_WARN, 16);
  c(B + ' #novaShiftNote.nx-grow', 'height:var(--nxh)!important;align-self:end;position:relative;z-index:5;overflow-y:auto');
  c(B + ' #novaShiftNote', 'scrollbar-width:none!important;overflow-y:auto;height:59px!important;min-height:59px!important;max-height:59px!important;align-self:center;padding:0 10px!important;line-height:28px!important;box-sizing:border-box!important');
  c(B + ' #nxShNoteChips', 'align-self:center');
  /* R205 3: two tabs (reason / note) above the one fixed 3-line box — both one press away in every case; they sit in the free left part of the diff + label rows (46-52px), so nothing moves */
  c(B + ' #nxShTabs', 'grid-area:11/1/13/3;justify-self:end;align-self:center;display:flex;gap:8px;z-index:4');
  c(B + ' #nxShTabs[hidden]', 'display:none!important');
  c(B + ' #nxShTabs .nx-tab', 'min-height:45px!important;height:45px!important;width:126px!important;min-width:126px;padding:0 6px!important;font-size:16px!important;font-weight:800!important;border-radius:10px!important;border:2px solid #98a2b3!important;background:#fff!important;color:#101828!important;cursor:pointer;white-space:nowrap');
  c(B + ' #nxShTabs .nx-tab.sel', 'background:#1d2939!important;border-color:#101828!important;color:#fff!important');
  c(B + ' #nxShTabs .nx-tab.need:not(.sel)', 'border-color:#b42318!important;color:#b42318!important;background:#fef3f2!important');
  c(B + ' #nxShTabs .nx-tab.need.sel', 'background:#912018!important;border-color:#7a271a!important');
  c(B + ' #nxShNoteHelp', 'grid-area:13/1/14/3;justify-self:end;width:37%;max-width:37%;min-width:0;box-sizing:border-box;align-self:center;font-size:14.5px;line-height:1.4;font-weight:700;color:#344054;white-space:normal!important;overflow-wrap:anywhere;overflow:visible;padding:2px 0'); /* R206 3: wraps to 2 lines INSIDE the card (it used to run out past the card edge and get cut) */
  c(B + ' #nxShNoteHelp[hidden]', 'display:none!important');
  c(B + ' #nxShNoteMore', 'position:absolute!important;grid-area:11/1/12/3!important;justify-self:start!important;margin:0!important;margin-inline-start:236px!important;align-self:center!important;z-index:3;font-size:15px;font-weight:800;color:#1d2939;background:transparent;padding:0;pointer-events:none;white-space:nowrap'); /* R209 3: absolute, in the (otherwise empty) middle of the difference row — it never covers the «سبب الفرق» title and takes no room, so nothing can be pushed by it */
  c(B + ' #nxShNoteMore[hidden]', 'display:none!important');
  c(B + ' #novaShiftMsg', 'align-self:start;overflow:visible!important;line-height:18px;position:relative;z-index:6;background:#fff');
  c(B + ' #novaShiftMsg:empty', 'display:none!important');
  c(B + ' #novaShiftDiff', 'line-height:1.15!important;align-items:flex-start!important');
  c(B + ' label[for=novaShiftNote]', 'align-self:end;line-height:22px!important');
  c(B + ' #novaShiftDiff[data-state=short]', 'color:#b42318!important');
  c(B + ' #novaShiftDiff[data-state=over]', 'color:#1849a9!important');
  c(B + ' #novaShiftDiff[data-state=ok]', 'color:#067647!important');
  c(B + Y + Y + ' label[for=novaShiftCount],' + B + Y + Y + ' label[for=novaShiftFloat]', 'font-size:15px!important;font-weight:700!important;color:#1d2939!important');
  c(B + Y + Y + ' [data-shift-row] span,' + B + Y + Y + ' [data-shift-sale] span,' + B + Y + Y + ' #novaShiftExpected span', 'font-size:16px!important;font-weight:600!important;color:#1d2939!important;opacity:1!important');
  c(B + Y + Y + ' [data-shift-row] b,' + B + Y + Y + ' [data-shift-sale] b,' + B + Y + Y + ' #novaShiftExpected b', 'font-size:17px!important;font-weight:800!important;color:#101828!important');
  c(B + Y + Y + ' #nxShMeta button,' + B + Y + Y + ' #nxShMeta', 'font-size:15px!important');
  c(AD + Y + ' p,' + AD + Y + ' label,' + AD + Y + ' button:not(.nx-sax)', 'font-size:15px!important'); /* R203 5: nothing under 15px in the approval dialog */
  c(B + Y + Y + ' #novaShiftDo,' + B + Y + Y + ' #novaShiftPrint', 'font-size:16px!important'); /* R203 5: readable text on the close and print buttons */
  c(B + ' #novaShiftNote::-webkit-scrollbar,.nx-shc textarea::-webkit-scrollbar', 'display:none;width:0;height:0');
  c('.nx-shc textarea', 'scrollbar-width:none');
  c(B + ' label[for=novaShiftNote]', 'white-space:nowrap;overflow:visible');
  c(B + ' label[for=novaShiftNote]', 'position:relative');
  c(B + ' #nxShNoteWarn', 'position:absolute;top:0;left:278px;right:190px;line-height:22px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:right;color:#b42318;font-weight:800;font-size:15px'); /* R212 1: the error has its OWN free stretch of the label row — right of the tabs (260px + 18px) and left of the title — it can never reach a tab */
  c(B + ' #nxShNoteWarn[hidden]', 'display:none');
  c(B + ' #novaShiftNote.nx-bad', 'border:2px solid #b42318!important;background:#fff1f0!important');
  c(V + ' #novaShiftClose .nova-panel-title', 'position:relative');
  c(V + ' #nxShTop', 'position:absolute;left:0;top:3px;display:flex;align-items:center;gap:12px;z-index:3');
  c(V + ' #nxShTop[hidden]', 'display:none');
  c(V + ' #nxShTop .w', 'font-size:17px;font-weight:800;line-height:1.25;color:#054f31;background:#ecfdf3;border:2px solid #067647;border-radius:10px;padding:5px 12px;max-width:430px;min-width:262px;box-sizing:border-box;text-align:center;font-variant-numeric:tabular-nums');
  c(V + ' #nxShTop .w.low', 'font-size:16px;color:#7a2e0e;background:#fffaeb;border-color:#b54708');
  c(V + ' #nxShTop .w.crit', 'color:#912018;background:#fef3f2;border-color:#b42318');
  c(V + ' #nxShTop .w[hidden]', 'display:none');
  c(V + Y + ' #nxShTop .nx-lk', 'min-height:46px!important;height:46px!important;min-width:118px;padding:0 14px!important;font-size:16px!important;font-weight:800!important;border-radius:10px!important;border:2px solid #475467!important;background:#fff!important;color:#101828!important;cursor:pointer;white-space:nowrap');
  c('#nxShDone .r.why b', 'white-space:normal;text-align:end');
  c('.nx-shd .nso-carry', 'min-height:22px;font-size:14px;font-weight:700;color:#175cd3;margin:2px 0 4px');
  c('.nx-shd .nso-amt.nx-carried', 'background:#eff8ff');
  /* R219 3: on a PHONE (<=800px) the open shift card is NOT the two-column fixed grid of the desktop (its rows are 32-64px tall and its cells half the width — a 63px close button and 24px chips clipped their own text off the screen): it is one column in the normal flow, every control the full width of the card, wrapping instead of clipping */
  var ph = '';
  function pc(sel, rule) { ph += sel + '{' + rule + '}'; }
  pc(B, 'display:flex!important;flex-direction:column!important;grid-template-rows:none!important;gap:10px!important;align-items:stretch!important;height:auto!important;max-width:100%');
  pc(B + '>*', 'width:auto!important;max-width:100%!important;min-width:0!important;height:auto!important;justify-self:auto!important;margin-inline:0!important;box-sizing:border-box!important;position:static!important');
  pc(B + ' #novaShiftFloat,' + B + ' #nxFloatFix,' + B + ' #novaShiftCount,' + B + ' #novaShiftDenomBtn,' + B + ' #novaShiftDo,' + B + ' .nova-shift-acts,' + B + ' #novaShiftNote,' + B + ' #nxShQuick', 'width:100%!important');
  pc(B + ' #novaShiftFloat,' + B + ' #novaShiftCount', 'min-height:48px!important;height:48px!important');
  pc(B + ' #nxFloatFix,' + B + ' #novaShiftDenomBtn', 'white-space:normal!important;line-height:1.2!important;min-height:44px!important;height:auto!important;padding:6px 10px!important');
  pc(B + ' #novaShiftDo', 'white-space:normal!important;line-height:1.25!important;min-height:56px!important;height:auto!important;padding:8px 12px!important;font-size:18px!important');
  pc(B + ' .nova-shift-acts', 'height:auto!important');
  pc(B + ' #novaShiftNote', 'height:59px!important;min-height:59px!important');
  pc(B + ' [data-shift-row],' + B + ' [data-shift-sale],' + B + ' #novaShiftExpected', 'height:auto!important;min-height:32px!important;flex-wrap:wrap');
  pc(BB + ' [data-shift-sale],' + BB + ' [data-shift-row],' + BB + ' #novaShiftExpected,' + BB + ' #novaShiftDiff,' + BB + ' #novaShiftNoteErr', 'display:none!important');
  pc(B + ' #nxShQuick', 'display:flex!important;flex-wrap:wrap!important;margin:0!important');
  pc(B + ' #nxShQuick .nx-qc', 'flex:1 1 56px!important;min-width:56px!important;white-space:nowrap!important');
  pc(B + ' #nxShQuick .nx-qc.z', 'flex:1 1 100%!important;margin-inline-start:0!important');
  pc(B + ' #novaShiftCountErr,' + B + ' #novaShiftNoteErr,' + B + ' #novaShiftMsg,' + B + ' #novaShiftDiff', 'height:auto!important;min-height:0!important;overflow:visible!important');
  pc(B + ' #nxShTabs', 'display:flex!important;flex-wrap:wrap!important;gap:8px!important');
  pc(B + ' #nxShTabs .nx-tab', 'flex:1 1 120px!important;width:auto!important;min-width:0!important');
  pc(B + ' #nxShNoteHelp,' + B + ' #nxShNoteMore', 'width:auto!important;max-width:100%!important;margin:0!important');
  pc('html body #novaPageView>#nxEnd' + Y, 'position:static!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;width:auto!important;height:auto!important;min-height:44px!important;margin:12px 0 0!important;flex-wrap:wrap!important'); /* the foot line flows under the content on a phone (the desktop pins it 10px/290px from the sides) */
  css += '@media(max-width:800px){' + ph + '}';
  var stl = d.createElement('style'); stl.id = 'nxSh194Css'; stl.textContent = css; d.head.appendChild(stl);

  /* ---------- who approved lately on this device: they become tap-able names in the correction panel ---------- */
  /* R213 7: a name TYPED in an approval window is never kept as a tap-able chip any more (the old list took every typed name — one invented name became a permanent chip). The chips are the KNOWN approvers only: the manager / owner accounts and the list added through «معتمدين معروفين» (Settings), which asks its own approval. */
  function rememberApprover() { /* kept for the callers below: it remembers nothing */ }
  try { localStorage.removeItem(APR); } catch (e) {}
  /* ---------- keys: arrows and the wheel never edit money ---------- */
  var MONEY = { novaShiftCount: 1, novaShiftFloat: 1, nxFixAmt: 1, nxShExpAmt: 1, nxShNewFloat: 1 };
  w.addEventListener('keydown', function (e) {
    var t = e.target;
    if (t && MONEY[t.id] && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  w.addEventListener('wheel', function (e) { var t = e.target; if (t && MONEY[t.id] && d.activeElement === t) { e.preventDefault(); } }, { capture: true, passive: false });

  /* ---------- close: ONE confirm summary ---------- */
  var bypass = false;
  function countStr() { var c0 = $('novaShiftCount'); return c0 ? String(c0.value).trim() : ''; }
  function countOk() { var r = countStr(); return /^\d+(\.\d{1,2})?$/.test(r) && Number(r) <= 10000000; }
  function expectedV() { var r = w.__novaRepData; return r && isFinite(r.expected) ? Number(r.expected) : null; }
  /* one gate for the button, Enter and the label: it reads the LIVE count (never a stale copy) and never asks a blind cashier for a reason (that would tell the difference) */
  function noteNeeded() { var e = expectedV(); return !blind() && countOk() && e != null && Math.abs(Number(countStr()) - e) > TH; }
  function noteMissing() { return noteNeeded() && !reasonTxt(); }
  function gate() { if (openInvN() > 0) return 'inv'; if (!countOk()) return 'count'; return ''; } /* the reason of a big difference is asked INSIDE the confirm summary (after approval only) */
  function setNote(v) { var n = $('novaShiftNote'); if (!n) return; var set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(n, v); n.dispatchEvent(new Event('input', { bubbles: true })); }
  /* R204 1: the REASON of a difference and the NOTE are two separate texts, each saved on its own; the one box shows the text of the mode the card is in and nothing is ever copied from one to the other */
  var shownMode = '', swapping = false;
  function txt() { var t = J(TXK, null), sid = Number(st().openedAt) || 0; if (!t || typeof t !== 'object' || Number(t.sid) !== sid) t = { sid: sid, reason: '', note: '', tab: '' }; return t; }
  /* R205 3: the cashier picks the box (reason / note) with ONE press on a tab; the pick never changes by itself (not when the count is cleared or changed); only the first time a difference needs a reason, and only when nothing was picked, it starts on the reason. A blind cashier only has the note. */
  function curMode() { if (blind()) return 'note'; var t = txt(); if (!t.tab && reasonNeeded()) { t.tab = 'reason'; S(TXK, t); } return t.tab === 'reason' ? 'reason' : 'note'; }
  function putText(v) { swapping = true; try { setNote(v); } finally { swapping = false; } }
  function syncMode(force) {
    var n = $('novaShiftNote'); if (!n || !isOpen()) return; var m = curMode(); if (!force && m === shownMode && n.__nxTx) return;
    shownMode = m; n.__nxTx = 1; var v = String(txt()[m] || ''); if (n.value !== v) { putText(v); if (d.activeElement !== n) n.scrollTop = 0; } /* R211 2: a freshly drawn box (back from Accounts) is filled at once and opens on the first line */ noteLabel();
  }
  function pickTab(k, focus) { var t = txt(); t.tab = k; S(TXK, t); syncMode(true); var n = $('novaShiftNote'); if (n) { n.scrollTop = 0; growNote(); if (focus) { n.focus({ preventScroll: true }); try { n.setSelectionRange(n.value.length, n.value.length); } catch (e) {} n.scrollTop = 0; } } clearWarn(); }
  function setText(kind, v) { var t = txt(); t[kind] = String(v).slice(0, 400); S(TXK, t); if (curMode() === kind) { shownMode = kind; putText(t[kind]); growNote(); } noteLabel(); }
  function reasonTxt() { return String(txt().reason || '').trim().slice(0, 400); }
  function keepText(n) { if (swapping || !n || n.id !== 'novaShiftNote') return; var t = txt(); t[shownMode || curMode()] = n.value.slice(0, 400); S(TXK, t); }
  /* R205 1: a ready reason NEVER destroys what the cashier wrote: empty box → the phrase; text there → the phrase is added at the end after a line break (nothing is replaced or erased); already there → nothing repeated. Every change offers one press to bring back the exact previous text. */
  function addPhrase(cur, ph) {
    var c = String(cur || ''); if (!c.trim()) return { text: ph, changed: c !== ph };
    if (c.indexOf(ph) >= 0) return { text: c, changed: false };
    return { text: c.replace(/\s+$/, '') + '\n' + ph, changed: true };
  }
  function phraseUndoToast(ph, prev, set) {
    toast(T('اتضافت «' + ph + '» للسبب', '«' + ph + '» added to the reason'), { ms: 30000, cls: 'nx-pu', action: { label: T('تراجع', 'Undo'), run: function () { set(prev); } } });
  }
  function restoreTexts(r, nt) {
    var k = 0, tm = setInterval(function () { var f = $('novaShiftNote'); if (f && isOpen()) { S(TXK, { sid: Number(st().openedAt) || 0, reason: String(r || ''), note: String(nt || '') }); syncMode(true); clearInterval(tm); } else if (++k > 30) clearInterval(tm); }, 100);
  }
  function noteTxt() { return String(txt().note || '').trim().slice(0, 400); }
  function whoName() { var s = st(); return String(s.cashier || s.openedBy || ''); }
  function lockFocus(box, ov, onEsc) {
    function key(e) {
      if (!ov.isConnected) { w.removeEventListener('keydown', key, true); return; } /* a handler of a dialog that is gone never swallows keys */
      if ($('novaSaleApproval')) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); onEsc(); return; }
      if (e.key === 'Tab') {
        var f = [].filter.call(box.querySelectorAll('button,input,select,textarea,[tabindex="0"]'), function (x) { return !x.disabled && x.offsetParent !== null; }); if (!f.length) return;
        var i = f.indexOf(d.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
      }
    }
    w.addEventListener('keydown', key, true); return function () { w.removeEventListener('keydown', key, true); };
  }
  function askClose() {
    if ($('nxShConfirm')) return;
    var cnt = Number(countStr()), exp = expectedV(), bl = blind(), diff = exp == null ? null : Math.round((cnt - exp) * 100) / 100, prev = d.activeElement;
    var big = !bl && diff != null && Math.abs(diff) > TH, need = big;
    var ov = d.createElement('div'); ov.id = 'nxShConfirm'; ov.className = 'nx-shd-ov nx-shc-ov';
    var kind = diff == null ? '' : diff < 0 ? T('عجز', 'short') : diff > 0 ? T('زيادة', 'over') : T('مظبوط', 'match');
    ov.innerHTML = '<div class="nx-shd nx-shc" role="dialog" aria-modal="true" aria-labelledby="nxShcT" dir="rtl"><h3 id="nxShcT"></h3>'
      + '<div class="r"><span>' + T('اللي عديته في الدرج', 'Counted') + '</span><b data-c></b></div>'
      + (bl ? '<div class="blindnote">' + T('التفاصيل مستنية اعتماد صاحب / مدير.', 'The details wait for an owner / manager approval.') + '</div>'
        : '<div class="r"><span>' + T('المتوقع في الدرج', 'Expected') + '</span><b data-e></b></div><div class="r' + (diff < 0 ? ' bad' : diff > 0 ? ' over' : '') + '"><span>' + T('الفرق', 'Difference') + '</span><b data-d></b></div>')
      + (need ? '<label for="nxShcWhy" class="why">' + T('سبب الفرق — لازم', 'Reason for the difference — required') + '</label><textarea id="nxShcWhy" rows="3" maxlength="400" autocomplete="off"></textarea><div class="nx-cm" aria-live="polite"></div><div class="e" role="alert" data-e2></div>'
        : (bl ? '' : '<div class="r rsn"><span>' + T('السبب', 'Reason') + '</span><b data-r></b></div>'))
      + '<div class="r note"><span>' + T('ملاحظة', 'Note') + '</span><b data-n></b></div>'
      + (function () { var h = w.__nxSh221 && w.__nxSh221.handCounts(); return h ? '<div class="blindnote" data-hand role="status">' + h + '</div>' : ''; })() /* R221 5: counts only, no money, never blocks */
      + (big ? '<div class="warn' + (diff > 0 ? ' over' : '') + '" role="alert">' + T('فرق كبير (' + m2(Math.abs(diff)) + ' ج.م ' + kind + '). راجع العدّ قبل ما تقفّل.', 'Big difference. Check the count before closing.') + '</div>' : '')
      + '<div class="acts"><button type="button" class="btn btn-primary go" data-ok></button><button type="button" class="btn btn-secondary" data-no>' + T('رجوع', 'Back') + '</button></div></div>';
    d.body.appendChild(ov);
    var box = ov.firstChild;
    q('#nxShcT', ov).textContent = T('تقفيل وردية ' + (whoName() || '') + '؟', 'Close the shift?');
    q('[data-c]', ov).textContent = m2(cnt) + ' ' + T('ج.م', 'EGP');
    if (!bl) { q('[data-e]', ov).textContent = m2(exp) + ' ' + T('ج.م', 'EGP'); q('[data-d]', ov).textContent = (diff > 0 ? '+' : diff < 0 ? '−' : '') + m2(Math.abs(diff)) + ' ' + T('ج.م', 'EGP') + (kind ? ' — ' + kind : ''); }
    var nn = q('[data-n]', ov); if (nn) { var nt0 = noteTxt(); nn.textContent = nt0 || T('بدون ملاحظة', 'No note'); if (!nt0) nn.classList.add('none'); }
    var rr0 = q('[data-r]', ov); if (rr0) { var rt0 = diffSeen() ? reasonTxt() : ''; rr0.textContent = rt0 || T('بدون سبب', 'No reason'); if (!rt0) rr0.classList.add('none'); } /* R207 1: the written reason is shown as written (its own row, hint if long) */
    function rowBox(b, nm) { /* R206 4: a long note in the confirm is the SAME kind of box as the reason: 3 whole lines, a hint (▲ ▼ ⇅) under it, the wheel and Ctrl+Home / Ctrl+End scroll inside, first line whole at the opening */
      if (!b || b.classList.contains('none') || maxS(b) <= 0) return;
      b.tabIndex = 0; b.setAttribute('role', 'textbox'); b.setAttribute('aria-readonly', 'true'); b.setAttribute('aria-label', nm);
      var hint = d.createElement('div'); hint.className = 'nx-cm nx-cmr'; hint.setAttribute('aria-live', 'polite'); b.parentNode.after(hint);
      var sync = function () { var tx = moreText(b); if (hint.textContent !== tx) hint.textContent = tx; };
      wheelKeys(b, sync); b.scrollTop = 0; sync();
    }
    rowBox(nn, T('ملاحظة', 'Note')); rowBox(rr0, T('السبب', 'Reason'));
    var ok = q('[data-ok]', ov), why = q('#nxShcWhy', ov), e2 = q('[data-e2]', ov), rc = null;
    if (why) why.value = reasonTxt();
    var cm = q('.nx-cm', ov); function cmSync() { if (!cm || !why) return; var tx = moreText(why); if (cm.textContent !== tx) cm.textContent = tx; }
    if (why) { wheelKeys(why, cmSync); why.addEventListener('input', cmSync); setTimeout(cmSync, 0); }
    function okSync() { var r = !need || (why && why.value.trim().length >= 2); ok.textContent = r ? T('أيوه، قفّل الوردية', 'Yes, close the shift') : T('اكتب سبب الفرق الأول', 'Write the reason first'); ok.classList.toggle('nx-notready', !r); if (r && e2) e2.textContent = ''; return r; }
    okSync(); if (why) why.addEventListener('input', okSync);
    if (why) { /* R198: the usual reasons are one press: the text is filled, the confirm is ready AND has the focus (Enter closes) */
      rc = d.createElement('div'); rc.className = 'nx-rcs'; rc.setAttribute('role', 'group');
      [T('غلطة عدّ', 'Miscount'), T('فكة ناقصة', 'Change missing')].forEach(function (t) { var b = d.createElement('button'); b.type = 'button'; b.className = 'nx-rc'; b.textContent = t; b.addEventListener('click', function () { var prev = why.value, r0 = addPhrase(prev, t); if (r0.text.length > 400) { toast(T('الخانة مليانة — امسح حاجة الأول', 'The box is full'), { kind: 'err', ms: 5000 }); return; } if (r0.changed) { why.value = r0.text; why.dispatchEvent(new Event('input', { bubbles: true })); phraseUndoToast(t, prev, function (v) { why.value = v; why.dispatchEvent(new Event('input', { bubbles: true })); why.scrollTop = 0; cmSync(); }); } if (e2) e2.textContent = ''; why.classList.remove('nx-bad'); why.scrollTop = maxS(why); cmSync(); ok.focus(); }); rc.appendChild(b); });
      why.before(rc);
    }
    var off = lockFocus(box, ov, shut);
    function shut() { var kept = why && why.value.trim(); off(); ov.remove(); if (kept) setText('reason', kept); /* R200 2: going back keeps the reason written in the card */ try { if (prev && prev.isConnected) prev.focus(); } catch (e) {} }
    q('[data-no]', ov).addEventListener('click', shut);
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) shut(); });
    function nudge() { /* R200 4: an empty required reason answers loudly: red text next to the box, red box, a short shake — and nothing closes */ if (e2) e2.textContent = T('اكتب سبب الفرق الأول — من غيره الوردية ما بتتقفلش.', 'Write the reason first — the shift cannot close without it.'); [why].forEach(function (x) { if (!x) return; x.classList.remove('nx-shake'); void x.offsetWidth; x.classList.add('nx-shake'); }); if (why) { why.classList.add('nx-bad'); why.focus(); } }
    function selSync() { if (rc && why) [].forEach.call(rc.children, function (x) { x.classList.toggle('sel', why.value.indexOf(x.textContent) >= 0); }); }
    if (why) why.addEventListener('input', function () { why.classList.remove('nx-bad'); selSync(); }); selSync();
    function go() { if (!okSync()) { nudge(); return; } if (why) setText('reason', why.value.trim()); off(); ov.remove(); doClose(); }
    ok.addEventListener('click', go);
        setTimeout(function () { (need && why && !why.value.trim() ? why : ok).focus(); /* R207: a reason already written → the green button has the focus (Enter in the box is a new line) */ if (why) { why.scrollTop = 0; cmSync(); } }, 0); /* R205 4: opens at the FIRST line, nothing cut */
  }
  /* R201 2: an empty REQUIRED reason answers in the card itself (no dialog, no extra step): red line in the label row, red box, short shake, the focus stays in the box */
  function cardNudge() {
    if (curMode() !== 'reason') pickTab('reason', false);
    var n = $('novaShiftNote'), nl = q('label[for=novaShiftNote]'); if (!n) return;
    var wn = $('nxShNoteWarn'); if (!wn && nl) { wn = d.createElement('span'); wn.id = 'nxShNoteWarn'; wn.setAttribute('role', 'alert'); nl.appendChild(wn); }
    if (wn) { wn.textContent = T('اكتب سبب الفرق الأول', 'Write the reason first'); wn.hidden = false; }
    [n, $('nxShNoteChips')].forEach(function (x) { if (!x) return; x.classList.remove('nx-shake'); void x.offsetWidth; x.classList.add('nx-shake'); });
    n.classList.add('nx-bad'); n.focus({ preventScroll: true });
  }
  function clearWarn() { var wn = $('nxShNoteWarn'); if (wn && !wn.hidden) wn.hidden = true; var n = $('novaShiftNote'); if (n && n.classList.contains('nx-bad')) n.classList.remove('nx-bad'); }
  function maxS(n) { var L = parseFloat(w.getComputedStyle(n).lineHeight) || 19; return Math.floor((n.scrollHeight - n.clientHeight + 0.5) / L) * L; } /* the last WHOLE-line scroll position (the browser adds a few px under the last line) */
  function moreText(n) { /* the hint always matches where the hidden text really is */
    if (!n || !n.offsetParent) return ''; var ms = maxS(n), more = ms > 0, top = n.scrollTop > 2, bot = n.scrollTop < ms - 2;
    if (!more) return ''; return top && bot ? T('فيه نص فوق وتحت', 'more text above and below') : top ? T('فيه نص فوق', 'more text above') : T('فيه نص تحت', 'more text below');
  }
  function wheelKeys(n, after) { /* the mouse wheel and Ctrl+Home / Ctrl+End scroll the text inside the box (card box and confirm box alike) */
    if (n.__nxWk) return; n.__nxWk = 1;
    n.addEventListener('scroll', after);
    var lh = function () { return parseFloat(w.getComputedStyle(n).lineHeight) || 19; }, snapT = 0;
    /* R205 4: the box always shows WHOLE lines (3 exactly): the wheel moves by lines and any other scroll settles on a line */
    n.addEventListener('scroll', function () { clearTimeout(snapT); snapT = setTimeout(function () { var L = lh(), max = maxS(n), t = Math.min(max, Math.round(n.scrollTop / L) * L); if (Math.abs(t - n.scrollTop) > 0.5) { n.scrollTop = t; after(); } }, 90); });
    n.addEventListener('wheel', function (e) { var max = maxS(n); if (max <= 1 || !e.deltaY) return; var L = lh(), step = Math.max(1, Math.round(Math.abs(e.deltaY) / L)) * L * (e.deltaY > 0 ? 1 : -1), base = Math.round(n.scrollTop / L) * L, nt = Math.max(0, Math.min(max, base + step)); if (nt !== n.scrollTop) { n.scrollTop = nt; e.preventDefault(); } }, { passive: false });
    n.addEventListener('keydown', function (e) { if (!(e.ctrlKey || e.metaKey) || (e.key !== 'Home' && e.key !== 'End')) return; e.preventDefault(); var end = e.key === 'End', L = end ? String(n.value || '').length : 0; try { n.setSelectionRange(L, L); } catch (x) {} n.scrollTop = end ? maxS(n) : 0; after(); });
  }
  function growNote() { /* R203 1+2 / R204 2: the reason / note box NEVER grows (a fixed 3-line box); a longer text scrolls inside and a hint says where the rest is */
    var n = $('novaShiftNote'), body = $('novaShiftOpenBody'); if (!n || !body) return;
    var h = $('nxShNoteMore'); if (!h) { h = d.createElement('div'); h.id = 'nxShNoteMore'; h.hidden = true; body.appendChild(h); }
    if (n.maxLength !== 400) n.maxLength = 400;
    wheelKeys(n, growNote);
    var tx = moreText(n); if (!tx) { h.hidden = true; return; } if (h.textContent !== tx) h.textContent = tx; h.hidden = false;
    var nl = $('nxShNoteWarn'); if (nl && !nl.hidden) h.hidden = true;
  }
  function requestClose(src) {
    var btn = $('novaShiftDo'); if (!btn || !isOpen()) return;
    var g = gate();
    if (g === 'count') { bypass = true; try { btn.click(); } finally { bypass = false; } return; } /* the original checks say what is wrong and focus the field (it never closes with no count) */
    if (g === 'inv') { toast(T('في فاتورة مفتوحة (' + openInvN() + ' صنف): كمّلها أو امسحها الأول.', 'An invoice is still open: finish or clear it first.'), { kind: 'err', ms: 6000 }); var ig = $('nxShInvGo'); if (ig) ig.focus({ preventScroll: true }); return; }
    if (reasonNeeded() && reasonTxt().length < 2) { cardNudge(); return; }
    askClose();
  }
  function doClose() {
    var btn = $('novaShiftDo'); if (!btn) return;
    var apSnap = null; try { apSnap = w.__nxK && w.__nxK.snapAp ? w.__nxK.snapAp() : null; } catch (e) {}
    var unl0 = !blind(); /* R227 1: the details were open (approved) at the moment of the close, whoever the approver is recorded as */
    var ap0 = curAp(); /* R224 1: the approver is read BEFORE the close — closing ends the approval session, so reading it afterwards found nobody */
    var brk0 = null; try { brk0 = w.__nxSh221 && w.__nxSh221.brkRec ? w.__nxSh221.brkRec() : null; } catch (e) { brk0 = null; } /* R223: the expected-cash breakdown is taken BEFORE the close resets the drawer, and kept on the closing */
    var before = closings().length, snap = JSON.parse(JSON.stringify(st())), nb = $('novaShiftNote'), need = reasonNeeded(), why0 = diffSeen() ? reasonTxt() : '', note = noteTxt(); /* R207 1: a reason the cashier WROTE is always kept (it used to be dropped when the difference was small) */
    if (nb) putText(need ? why0 : note); /* what the original close reads as its `note` (the record is patched right after) */
    bypass = true; try { btn.click(); } finally { bypass = false; }
    var cl = closings(); if (cl.length <= before) { shownMode = ''; syncMode(true); return; }
    var rec = cl[cl.length - 1]; seen[rec.id] = 1;
    if (brk0) rec.brk = brk0; rec.note = note; rec.closeAp = ap0; if (rec.closeAp) rec.closeApAt = Number(rec.at) || Date.now(); if (rec.closeAp || unl0) S(PGK, { id: rec.id, until: Date.now() + 10 * 60000 }); if (why0) rec.reason = why0; else delete rec.reason; closeFacts(rec, String(Number(snap.openedAt) || 0)); if (!unl0 && !why0 && Math.round(Math.abs(Number(rec.diff) || 0) * 100) > 0) rec.needsReason = true; /* R228 1: only a close that was BLIND at the moment of closing waits for a reason — the old test read blind() AFTER the close (the approval had just ended), so a close under approval with a small difference was marked incomplete and its print was gated */ /* R213 5: a BLIND close with a difference is not complete until the difference is shown and a reason is written */ S(CL, cl); /* R204 1: the record keeps the note in `note` and the reason in its own `reason` */
    try { localStorage.removeItem(TXK); } catch (e) {} shownMode = '';
    S(UNDO, { id: rec.id, snap: snap, at: Date.now(), note: note, reason: why0, ap: apSnap }); if (why0) { var rs = J(RSN, {}) || {}; rs[rec.id] = why0; var ks = Object.keys(rs); if (ks.length > 60) delete rs[ks[0]]; S(RSN, rs); }
    try { /* R208 2: every closing leaves ONE entry in the activity log: cashier, counted, expected, difference, the reason and the note apart (found by the reason's words and by «تقفيل») */
      if (w.novaActivity) { var ss0 = (w.__nxK && w.__nxK.sess) ? w.__nxK.sess() : {}, ex0 = rec.expected != null ? rec.expected : snap.expected, df0 = rec.diff != null ? rec.diff : (ex0 != null ? Number(rec.counted) - Number(ex0) : null), cs0 = rec.cashier || snap.cashier || snap.openedBy || '';
        w.novaActivity.add('shclose', { r: T(cs0 + ' — المعدود ' + m2(rec.counted) + ' · المتوقع ' + (ex0 != null && isFinite(Number(ex0)) ? m2(ex0) : '—') + ' · الفرق ' + (df0 != null && isFinite(Number(df0)) ? (df0 > 0 ? '+' : df0 < 0 ? '−' : '') + m2(Math.abs(df0)) : '—'), 'Shift closed — ' + cs0 + ' — counted ' + m2(rec.counted)) + shExtra(rec), a: rec.counted, by: cs0 || undefined, why: why0 || '', chg: note ? T('ملاحظة: ', 'Note: ') + note : '', ap: ss0.shAp || '', unv: !!ss0.unv });
      }
    } catch (e) { /* the log is best effort */ }
    toast(T('اتقفلت وردية ' + (rec.cashier || snap.cashier || '') + ' — المعدود ' + m2(rec.counted) + ' ج.م', 'Shift closed — counted ' + m2(rec.counted)), /* R218 1: the closing toast says only «closed» + the COUNTED amount — never the difference, the expected cash, the reason or the note (closing ends the approval; the owner sees them after approving) */
      { ms: 20000, cls: 'nx-uc', action: { label: T('تراجع (Ctrl+Z)', 'Undo (Ctrl+Z)'), run: reopen } });
    summary(rec, snap, why0, note); refreshState();
    try { if (w.__nxK && w.__nxK.lock) w.__nxK.lock(); } catch (e) {} /* R205 6: closing the shift ENDS the approval — the next shift opens locked */
  }
  w.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('#novaShiftDo'); if (!t || bypass) return;
    e.preventDefault(); e.stopImmediatePropagation(); requestClose('click');
  }, true);
  w.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
    var t = e.target; if (!t || t.id !== 'novaShiftCount') return; /* R207 3: Enter inside the reason / note boxes is a NEW LINE (nothing here); only the count field handles Enter */
    e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
    if (t.id === 'novaShiftCount' && !gate()) { /* R204 8: Enter in the count goes to the NEXT STEP, it never closes: the reason box when there is a difference, the close button when it matches */
      var wantR = diffSeen() && !reasonTxt(); if (wantR) pickTab('reason', false); /* R207 2: a visible difference + empty reason → the reason box; reason written or no difference → the close button; never closes */ var nx = wantR ? $('novaShiftNote') : $('novaShiftDo'); if (nx) { nx.focus({ preventScroll: true }); if (nx.tagName === 'TEXTAREA') { try { nx.setSelectionRange(nx.value.length, nx.value.length); } catch (x) {} } } return;
    }
    requestClose('enter');
  }, true);

  /* ---------- after closing: the handover facts, undo, reopen ---------- */
  function opensFor(id) { var o = J(OP, []); return Array.isArray(o) ? o.filter(function (x) { return x && String(x.closingId) === String(id); })[0] : null; }
  function summary(rec, snap, why0, note0) {
    var box = $('novaShiftSummary'); if (!box || !rec) return;
    var o = opensFor(rec.id), at = Number((snap && snap.openedAt) || (o && o.openedAt) || 0), bl = blind();
    var old = $('nxShDone'); if (old) old.remove();
    var dn = d.createElement('div'); dn.id = 'nxShDone'; dn.setAttribute('data-bl', bl ? '1' : '0'); dn.setAttribute('data-pf', !bl && rec.needsReason && !rec.reason ? '1' : '0'); if (!bl) { var oldn = q('.nx-sm-note', box); if (oldn) oldn.remove(); }
    if (!bl) markApr(rec); /* R220 4: a closing drawn with its details is a closing an approval already unlocked */
    var row = function (a, b, cls) { return '<div class="r' + (cls || '') + '"><span>' + a + '</span> <b>' + b + '</b></div>'; }; /* R228 6: a real space between the label and its value (copy / search / textContent read «المعدود 117.90», not «المعدود117.90») — a flex row shows no difference */
    var df = Number(rec.diff) || 0, cur = ' ' + T('ج.م', 'EGP'), ca = bl && rec.closeAp ? String(rec.closeAp) : '', gk = ca && pgOk(); /* R228 2: a blind card of an APPROVED closing says so (name + time, the saved reason while the 10-minute grant lasts) — never «waiting» as if the approval were lost */
    dn.innerHTML = row(T('الكاشير', 'Cashier'), '<i data-w></i>') + (at ? row(T('اتفتحت', 'Opened'), full(at)) : '') + row(T('اتقفلت', 'Closed'), full(rec.at)) + (at ? row(T('المدة', 'Length'), dur(rec.at - at)) : '')
      + row(T('المعدود', 'Counted'), m2(rec.counted) + cur)
      + (bl ? row(T('التفاصيل', 'Details'), ca ? T('معتمدة — الطباعة ' + (gk ? 'مفتوحة لحد ' + hm(Number((J(PGK, null) || {}).until)) : 'مقفولة لحد اعتماد صاحب / مدير'), 'Approved — printing ' + (gk ? 'open' : 'locked until an owner / manager approves')) : T('مستنية اعتماد صاحب / مدير', 'waiting for an owner / manager approval')) + (ca ? row(T('معتمد التقفيل', 'Closing approved by'), '<i data-ca></i>') : '') : row(T('المتوقع', 'Expected'), m2(rec.expected) + cur) + row(T('الفرق', 'Difference'), (df > 0 ? '+' : df < 0 ? '−' : '') + m2(Math.abs(df)) + cur, df > 0 ? ' over' : df < 0 ? ' short' : ''));
    q('[data-w]', dn).textContent = rec.cashier || (snap && snap.cashier) || '—'; if (ca) q('[data-ca]', dn).textContent = ca + ' · ' + full(Number(rec.closeApAt) || Number(rec.at));
    var why1 = bl ? (gk ? reasonOf(rec.id) : '') : String(why0 || '').trim() || reasonOf(rec.id), nt1 = bl ? '' : String(note0 == null ? (rec.note || '') : note0).trim(); /* R214 5: while blind the reason / note of this closing stay hidden until an approval */ if (why1) { dn.insertAdjacentHTML('beforeend', row(T('السبب', 'Reason'), '<i data-why></i>', ' why')); q('[data-why]', dn).textContent = why1; } if (nt1) { dn.insertAdjacentHTML('beforeend', row(T('ملاحظة', 'Note'), '<i data-nt></i>', ' why')); q('[data-nt]', dn).textContent = nt1; }
    if (!bl) { /* R213 2/3/1/6: every approved exception of the shift is a line of the summary (amount / names / reason / approver / time) */
      var xl = function (lbl, txt, val) { dn.insertAdjacentHTML('beforeend', row(lbl, '<i data-xl></i>', ' why')); var e1 = dn.querySelectorAll('[data-xl]'), e2 = e1[e1.length - 1]; e2.removeAttribute('data-xl'); e2.textContent = txt + (val ? ' · ' + val : ''); };
      var sid1 = String(Number((o && o.openedAt) || (snap && snap.openedAt)) || 0), tmx = function (ms) { return when(ms); };
      (rec.drawerExp || (J(DEX, []) || []).filter(function (x) { return x && String(x.sid) === sid1; })).forEach(function (x) { xl(T('مصروف من الدرج' + (x.voided ? ' — ملغي' : ''), 'Drawer expense' + (x.voided ? ' — cancelled' : '')), m2(x.amount) + cur + ' — ' + (x.why || '') + ' — ' + T('اعتمد ', 'by ') + (x.by || '') + ' — ' + tmx(x.at) + (x.voided ? ' — ' + T('اتلغى', 'cancelled') + (x.voided && x.voided.why ? ': ' + x.voided.why : '') : '')); });
      (rec.cashierChanges || (J(NCK, []) || []).filter(function (x) { return x && String(x.sid) === sid1; })).forEach(function (x) { xl(T('تغيير الكاشير', 'Cashier change'), (x.from || x.old || '') + ' ← ' + (x.to || x.neu || '') + ' — ' + (x.reason || '') + ' — ' + T('اعتمد ', 'by ') + (x.by || '') + ' — ' + tmx(x.at)); });
      (rec.recounts || (J(RCK, []) || []).filter(function (x) { return x && String(x.sid) === sid1; })).forEach(function (x) { xl(T('إعادة عدّ', 'Recount'), m2(x.old) + ' ← ' + (x.neu != null ? m2(x.neu) : '—') + ' — ' + x.reason + ' — ' + T('اعتمد ', 'by ') + x.by + ' — ' + tmx(x.at)); });
      (J(FIXK, []) || []).filter(function (x) { return x && Number(x.at) >= (Number(at) || 0) && Number(x.at) <= Number(rec.at); }).forEach(function (x) { xl(T('تصحيح رصيد البداية', 'Opening float fix'), m2(x.from) + ' ← ' + m2(x.to) + ' — ' + (x.reason || '') + ' — ' + T('اعتمد ', 'by ') + (x.by || '') + ' — ' + tmx(x.at)); });
    }
    if (bl) { if (!ca) dn.insertAdjacentHTML('beforeend', '<div class="r why" data-pendap><span>' + T('التقفيل مستني اعتماد صاحب / مدير', 'The closing is waiting for an owner / manager approval') + '</span> <b></b></div>'); }  /* R219 1: while blind EVERY closing says the same neutral line — nothing tells whether there is a difference; the reason request comes only after the owner approves */
    else if (rec.needsReason && !rec.reason) dn.insertAdjacentHTML('beforeend', '<div class="r why pend" role="alert" data-pend><span>' + T('التقفيل ناقص: سبب الفرق مطلوب', 'Closing incomplete: the reason is required') + '</span> <b>' + ('<button type="button" class="btn btn-primary" id="nxShFinBtn">' + T('اكتب سبب الفرق', 'Write the reason') + '</button>') + '</b></div>'); /* R214 3: «ناقص» is visible BEFORE the approval too (no numbers) */
    var strong = q('strong', box); if (strong) strong.after(dn); else box.insertBefore(dn, box.firstChild);
    ensureActs(rec, bl);
  }
  /* R216 1: ONE print button on the card, however often the screen redraws it: every copy is gathered, one stays (id novaShiftPrintAfter), the others are removed */
  function printBtn(acts) {
    var all = [].slice.call(d.querySelectorAll('#novaShiftPrintAfter,#nxShPrintRep,[data-nx-print]')), keep = null, i, po;
    for (i = 0; i < all.length; i++) if (all[i].parentNode === acts) { keep = all[i]; break; }
    keep = keep || all[0]; if (!keep) { keep = d.createElement('button'); keep.type = 'button'; keep.className = 'btn btn-secondary nova-return-btn'; }
    for (i = 0; i < all.length; i++) if (all[i] !== keep) { po = all[i].parentNode; all[i].remove(); if (po && po !== acts && po.id !== 'novaShiftSummary' && !po.children.length) po.remove(); }
    keep.id = 'novaShiftPrintAfter'; keep.setAttribute('data-nx-print', '1'); if (keep.parentNode !== acts) acts.appendChild(keep);
    var tx = T('طباعة تقرير الوردية', 'Print the shift report'); if (keep.textContent !== tx) keep.textContent = tx; return keep;
  }
  /* R216 2: ONE «افتح وردية جديدة» on a closed shift: the card's own; the rail copy and the big button are taken off */
  function oneOpen() {
    var own = $('nxShOpenNewS'), sm = $('novaShiftSummary'); if (!own || !sm || !sm.contains(own)) return;
    [].forEach.call(d.querySelectorAll('#nxShOpenNewS,#nxShBigOpen,#novaShiftOpenNew,#novaShiftOpenBtn'), function (b) {
      if (b !== own) b.remove(); /* R217 5: a duplicate is taken OUT of the page, not hidden */
    });
  }
  /* R215 2: card buttons derived from live state every tick */
  function ensureActs(rec, bl) {
    var box = $('novaShiftSummary'); if (!box || !rec) return;
    var on0 = q('#novaShiftOpenNew', box), acts = on0 && on0.parentNode;
    if (!acts) { /* card redrawn without its row: give it its own */
      acts = $('nxShActs'); if (!acts || acts.parentNode !== box) { if (acts) acts.remove(); acts = d.createElement('div'); acts.id = 'nxShActs'; box.appendChild(acts); }
      var pa0 = $('novaShiftPrintAfter') || $('nxShPrintRep'); if (pa0 && pa0.parentNode !== acts) { var po0 = pa0.parentNode; acts.appendChild(pa0); if (po0 && po0 !== box && po0.id !== 'nxShActs' && !po0.children.length) po0.remove(); }
    }
    if (acts) {
      acts.classList.add('nx-shs-acts');
      if (!$('nxShOpenNewS')) { var b2 = d.createElement('button'); b2.type = 'button'; b2.id = 'nxShOpenNewS'; b2.className = 'btn btn-primary nx-rep-link'; b2.textContent = T('افتح وردية جديدة', 'Open a new shift'); acts.insertBefore(b2, acts.firstChild); }
      if (bl && !$('nxShSumAp')) { var ba = d.createElement('button'); ba.type = 'button'; ba.id = 'nxShSumAp'; ba.className = 'btn btn-secondary'; ba.textContent = T('اعتماد صاحب / مدير', 'Owner / manager approval'); ba.addEventListener('click', function () { try { w.__nxK.askOwner(['تفاصيل الوردية', 'Shift details'], 0, 'shift', true); } catch (e) {} }); acts.insertBefore(ba, acts.firstChild); } else if (!bl) { var ba2 = $('nxShSumAp'); if (ba2) ba2.remove(); }
      if (!$('nxShReopen')) { var b = d.createElement('button'); b.type = 'button'; b.id = 'nxShReopen'; b.className = 'btn btn-secondary'; b.textContent = T('إعادة فتح الوردية (Ctrl+Z)', 'Reopen the shift (Ctrl+Z)'); b.addEventListener('click', reopen); acts.insertBefore(b, acts.firstChild); }
      printBtn(acts);
      if (!$('nxShHint')) { var h = d.createElement('div'); h.id = 'nxShHint'; box.appendChild(h); }
      $('nxShHint').textContent = bl ? (rec.closeAp ? (pgOk() ? T('التقفيل معتمد — الطباعة مفتوحة من غير اعتماد جديد لحد آخر المهلة.', 'The closing is approved — printing is open until the grant ends.') : T('التقفيل معتمد — الطباعة مقفولة لحد اعتماد صاحب / مدير.', 'The closing is approved — printing is locked until an owner / manager approves.')) : T('التقفيل مستني اعتماد صاحب / مدير — التقرير بيتطبع بعد الاعتماد.', 'The closing is waiting for an owner / manager approval — the report prints after it.')) : rec.needsReason && !rec.reason ? T('التقفيل مش كامل: سبب الفرق لسه مكتوبش (الطباعة مش متوقفة عليه).', 'The closing is not complete: the reason is still to be written.') : T('غلطت في التقفيل؟ «إعادة فتح الوردية» بتفتح نفس الوردية تاني بنفس العدّ.', 'Wrong close? «Reopen the shift» opens the same shift again.');
    }
  }
  function reasonOf(id) { var rc = closings().filter(function (x) { return x && String(x.id) === String(id); })[0]; if (rc && rc.reason) return String(rc.reason); var r = J(RSN, {}) || {}; return String(r[id] || ''); }
  function undoable() {
    var u = J(UNDO, null); if (!u || !u.id) return null;
    var cl = closings(), rec = cl.filter(function (x) { return x && String(x.id) === String(u.id); })[0]; if (!rec) return null;
    if (cl[cl.length - 1] !== undefined && String(cl[cl.length - 1].id) !== String(u.id)) return null; /* only the newest closing */
    var s = st(); if (s.openedAt && !(Number(s.closedAt) || 0) && !(closings().length && Number(closings()[closings().length - 1].at) >= Number(s.openedAt))) return null; /* a newer shift is open */
    return { u: u, rec: rec };
  }
  /* a fresh card starts at the top: the close button is where it always is (the summary of a closed shift may have left the page scrolled) */
  function toTop() { [0, 120, 400].forEach(function (ms) { setTimeout(function () { try { var se = d.scrollingElement; if (se) se.scrollTop = 0; var v = $('novaPageView'); if (v) v.scrollTop = 0; var c0 = $('novaShiftClose'); for (var e = c0 && c0.parentElement; e && e !== d.body; e = e.parentElement) if (e.scrollTop) e.scrollTop = 0; } catch (x) {} }, ms); }); }
  function dropUndoToasts() { [].forEach.call(d.querySelectorAll('#nxShToasts .nx-uc'), function (x) { x.remove(); }); }
  /* after a reopen the old close handlers (576 deletes the opening facts of a closing it has not logged yet) must not win: the open state is re-checked for a moment */
  function keepOpen(ns) { [150, 500, 1200].forEach(function (ms) { setTimeout(function () { var s = st(); if (!Number(s.openedAt) && ns.openedAt && !closings().some(function (z) { return z && Number(z.at) >= Number(ns.openedAt); })) { s.openedAt = ns.openedAt; s.openedBy = s.openedBy || ns.openedBy; s.cashier = s.cashier || ns.cashier; if (ns.denoms && !s.denoms) s.denoms = ns.denoms; delete s.closedAt; delete s.closedId; S(SH, s); refreshState(); } }, ms); }); }
  /* R199 4: every closing starts with an EMPTY reason: undo, a new shift and a finished closing all clear the card note */
  /* R200 6: a shift just opened: the cursor is in the count box (unless the cashier already went somewhere else) */
  function focusCount() { [0, 120, 400, 900].forEach(function (ms) { setTimeout(function () { var c0 = $('novaShiftCount'), a = d.activeElement; if (c0 && a !== c0 && (!a || a === d.body || (a.closest && a.closest('#novaShiftOpenBtn,#novaShiftOpenNew,#nxShBigOpen,#nxShOpenNewS,#nxShOpenDlg')))) c0.focus({ preventScroll: true }); }, ms); }); }
  function clearNote() { try { localStorage.removeItem(TXK); } catch (e) {} shownMode = ''; [0, 150, 500, 1200].forEach(function (ms) { setTimeout(function () { try { localStorage.removeItem(TXK); } catch (e) {} var f = $('novaShiftNote'); if (f && f.value) putText(''); noteLabel(); }, ms); }); }
  function restoreNote(txtR, txtN) { if (!txtR && !txtN) return; restoreTexts(txtR, txtN); }
  function reopen() { /* R213 10: re-opening a CLOSED shift needs an approval by someone other than the cashier and a written reason; the reason, the approver and the time are logged */
    var x0 = undoable(); if (!x0) { toast(T('مفيش تقفيل ينفع يتراجع عنه.', 'Nothing to undo.'), { kind: 'err' }); return false; }
    if ($('novaSaleApproval')) return false;
    askAp({ fresh: true, why: true, whyLabel: T('سبب إعادة فتح الوردية (لازم)', 'Reason for reopening (required)'), title: T('اعتماد إعادة فتح وردية مقفولة', 'Approve reopening a closed shift'), message: T('وردية ' + (x0.rec.cashier || '') + ' — المعدود ' + m2(x0.rec.counted) + ' ج.م. المعدود والسبب والملاحظة بيتحفظوا زي ما هم، والتقفيل الأول بيفضل في سجل النشاط، وإعادة التقفيل بتتسجل تاني.\nالمعتمد لازم يكون شخص غير الكاشير.', 'Reopen the closed shift')
    }).then(function (a) { if (!a) return; if (sameP(a.by, x0.rec.cashier || '')) { toast(T('المعتمد لازم يكون غير الكاشير', 'The approver must be someone else'), { kind: 'err', ms: 6000 }); return; } reopenDo(a); });
    return true;
  }
  function reopenDo(ap) {
    var x = undoable(); if (!x) { toast(T('مفيش تقفيل ينفع يتراجع عنه.', 'Nothing to undo.'), { kind: 'err' }); return false; }
    var rec = x.rec, synced = J(SYN, []);
    if (Array.isArray(synced) && synced.indexOf(rec.id) >= 0) { toast(T('التقفيل ده اتبعت للسيرفر — ما ينفعش يتراجع.', 'This closing was already sent to the server.'), { kind: 'err' }); return false; }
    var o = opensFor(rec.id), snap = x.u.snap || {}, s0 = st();
    var ns = Object.assign({}, s0, snap, { counted: rec.counted });
    if (!ns.openedAt) ns.openedAt = (o && o.openedAt) || (Number(rec.at) - 1); if (!ns.openedBy) ns.openedBy = (o && o.openedBy) || rec.cashier || ''; if (!ns.cashier) ns.cashier = ns.openedBy;
    if (o && o.denoms && !ns.denoms) ns.denoms = o.denoms;
    delete ns.closedId; delete ns.closedAt;
    S(CL, closings().filter(function (z) { return z && String(z.id) !== String(rec.id); }));
    S(OP, (J(OP, []) || []).filter(function (z) { return z && String(z.closingId) !== String(rec.id); }));
    S(SH, ns); try { if (x.u.ap && w.__nxK && w.__nxK.restoreAp) w.__nxK.restoreAp(x.u.ap); } catch (e) {} localStorage.removeItem(UNDO); dropUndoToasts(); lastOA = Number(ns.openedAt) || lastOA; try { if (w.__nxClk) w.__nxClk(); } catch (e) {} /* R198: the tab dot says «مفتوحة» in the same moment */
    var lg = J(RE, []); if (!Array.isArray(lg)) lg = []; lg.push({ at: Date.now(), closingId: rec.id, cashier: rec.cashier || '', counted: rec.counted, ap: ap && ap.by || '', why: ap && ap.why || '' }); S(RE, lg.slice(-100));
    try { if (w.novaActivity) w.novaActivity.add('shreopen', { r: T('إعادة فتح وردية مقفولة ' + (rec.cashier || '') + ' — المعدود ' + m2(rec.counted) + (ap && ap.why ? ' — السبب: ' + ap.why : ''), 'Shift reopened — counted ' + m2(rec.counted)), a: rec.counted, by: rec.cashier || w.__nxK.who() || 'الكاشير', ap: ap && ap.by || '', unv: !!(ap && ap.unv), why: ap && ap.why || '' }); } catch (e) { /* kept */ } /* R208 2 */
    var sm = $('novaShiftSummary'); if (sm) sm.remove();
    if (typeof w.novaSwitchPage === 'function') w.novaSwitchPage('reports', 'shift');
    closings().forEach(function (x) { if (x) seen[x.id] = 1; }); refreshState(); keepOpen(ns); var rr = String(x.u.reason || reasonOf(rec.id) || ''), rn = String(x.u.note || ''); if (rr || rn) restoreNote(rr, rn); else clearNote(); focusCount(); toTop(); /* R201 3: the count, the reason and the cursor all come back */
    toast(T('الوردية اتفتحت تاني — المعدود (' + m2(rec.counted) + ') رجع مكانه.', 'Shift reopened — your count is back.'), { ms: 6000 });
    return true;
  }
  w.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || String(e.key).toLowerCase() !== 'z') return;
    var t = e.target, tg = t && t.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || (t && t.isContentEditable)) return;
    if (d.body.dataset.novaView !== 'shift') return; /* R217 3: Ctrl+Z belongs to ITS screen — on the accounts (or any other) screen it never opens a shift window */
    if (!onShift() && !$('nxShToasts')) return;
    if (!undoable()) return;
    e.preventDefault(); e.stopImmediatePropagation(); reopen(); /* the accounts undo list (130) also listens to Ctrl+Z: only one undo per press */
  }, true);

  /* ---------- the card: banner slot, meta line, blocked close button ---------- */
  function textNodeOf(b) { for (var i = b.childNodes.length - 1; i >= 0; i--) if (b.childNodes[i].nodeType === 3) return b.childNodes[i]; var n = d.createTextNode(''); b.appendChild(n); return n; }
  /* the rail buttons of the shift screen are not doors to «الحسابات»: the owner gate (606) skips an «nx-rep-link» that is not the customers entry, so pressing «افتح الوردية» / «أضف مصروف» never asks for the accounts approval */
  function unrail() { [].forEach.call(d.querySelectorAll('#novaPageView[data-view=shift] #novaShiftOpenBtn:not(.nx-rep-link),#novaPageView[data-view=shift] #novaShiftOpenNew:not(.nx-rep-link),#novaPageView[data-view=shift] #novaShiftExpGo:not(.nx-rep-link)'), function (b) { b.classList.add('nx-rep-link'); }); }
  (function watch() { var v = $('novaPageView'); if (!v || v.__nx194) { if (!v) setTimeout(watch, 300); return; } v.__nx194 = 1; new MutationObserver(unrail).observe(v, { childList: true, subtree: true }); unrail(); })();
  var seen = {}; closings().forEach(function (x) { if (x) seen[x.id] = 1; });
  (function seed() { var cl = closings(), l = cl[cl.length - 1]; if (l && Date.now() - Number(l.at || 0) < 60000 && !(J(UNDO, null) || {}).id) delete seen[l.id]; })();
  /* any way of closing (this module, the footer, an old path) ends with the same: an undo token, the handover facts and a refreshed shift state */
  function reconcileClose() {
    var cl = closings(), last = cl[cl.length - 1]; if (!last || seen[last.id]) { if (last && $('novaShiftSummary') && !$('nxShDone') && String($('novaShiftSummary').dataset.closingId) === String(last.id)) summary(last, ((J(UNDO, {}) || {}).id === last.id ? (J(UNDO, {}) || {}).snap : null) || {}, ''); /* R215 2: the card of the newest closing is always drawn, with or without an undo token */ return; }
    var age = Date.now() - Number(last.at || 0), o = opensFor(last.id);
    if (!o && age < 2500) return; /* the opens log is written a moment after the close */
    seen[last.id] = 1; clearNote();
    var snap = { float: last.float, openedAt: o && o.openedAt, openedBy: (o && o.openedBy) || last.cashier, cashier: last.cashier, denoms: o && o.denoms };
    var u = J(UNDO, null); if (!u || String(u.id) !== String(last.id)) S(UNDO, { id: last.id, snap: snap, at: Date.now(), auto: 1 });
    if (age < 20000) toast(T('اتقفلت وردية ' + (last.cashier || '') + ' — المعدود ' + m2(last.counted) + ' ج.م', 'Shift closed'), { ms: 20000, cls: 'nx-uc', action: { label: T('تراجع (Ctrl+Z)', 'Undo (Ctrl+Z)'), run: reopen } });
    if ($('novaShiftSummary')) summary(last, (J(UNDO, {}) || {}).snap || snap, '');
    refreshState();
  }
  var lastOA = Number(st().openedAt) || 0;
  /* a NEW shift (another opening time) never inherits the accounts approval: the totals are blind again until a new approval */
  function newShiftWatch() { var oa = Number(st().openedAt) || 0; if (!oa) return; if (lastOA && oa !== lastOA) { try { if (w.__nxK && w.__nxK.lock) w.__nxK.lock(); } catch (e) {} } lastOA = oa; }
  /* one expected-in-drawer number everywhere: the rail copies the card (which the original page keeps right after a float correction) */
  function syncExpected() {
    var ex = $('novaShiftExpected'), sg = ex && q('strong', ex); if (!sg) return; var v = sg.textContent.trim(); if (!v) return;
    [].forEach.call(d.querySelectorAll('#novaPageView .nx-rail .nx-sum .row'), function (r) { var sp = q('span', r), b = q('b', r); if (sp && b && /المتوقع|Expected/.test(sp.textContent) && b.textContent.trim() !== v) b.textContent = v; });
  }
  function quickCount() {
    var cnt = $('novaShiftCount'), body = $('novaShiftOpenBody'); var box = $('nxShQuick');
    if (!cnt || !body) { if (box) box.remove(); return; }
    if (box) return;
    box = d.createElement('div'); box.id = 'nxShQuick'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', T('مبالغ سريعة', 'Quick amounts'));
    [50, 100, 200, 500, 0].forEach(function (n) { var b = d.createElement('button'); b.type = 'button'; b.className = 'nx-qc' + (n ? '' : ' z'); if (!n) b.tabIndex = -1; /* R202 3+8: «صفّر» is the farthest chip and outside the Tab order (mouse only, with undo) */ b.setAttribute('data-add', String(n)); b.textContent = n ? '+' + n : T('صفّر', 'Reset'); b.addEventListener('mousedown', function (e) { e.preventDefault(); }); b.addEventListener('click', function () { addCount(n); }); box.appendChild(b); });
    cnt.after(box);
  }
  /* R199 3: the reason is a REQUIRED field exactly when the summary will require it (approved + a big difference); otherwise «اختياري» */
  function diffSeen() { var e = expectedV(); return !blind() && countOk() && e != null && Math.round((Number(countStr()) - e) * 100) / 100 !== 0; } /* R207: a difference the cashier can SEE (any size) */
  function reasonNeeded() { var e = expectedV(); return !blind() && countOk() && e != null && Math.abs(Math.round((Number(countStr()) - e) * 100) / 100) > TH; }
  function noteLabel() {
    var nl = q('label[for=novaShiftNote]'); if (!nl) return; var nn0 = nl.firstChild; if (!nn0 || nn0.nodeType !== 3) { nn0 = d.createTextNode(''); nl.insertBefore(nn0, nl.firstChild); } blindClean();
    var req = reasonNeeded(), md = curMode(), t = md === 'reason' ? (req ? T('سبب الفرق — لازم', 'Reason for the difference — required') : T('سبب الفرق (لو في فرق)', 'Reason for the difference (if any)')) : T('ملاحظة (اختياري)', 'Note (optional)'), rq = req && md === 'reason';
    if (nn0.nodeValue !== t) nn0.nodeValue = t; if (nl.classList.contains('nx-req') !== rq) nl.classList.toggle('nx-req', rq); noteChips();
  }
  function noteChips() {
    var body = $('novaShiftOpenBody'), n = $('novaShiftNote'); if (!body || !n) return;
    var box = $('nxShNoteChips'), tabs = $('nxShTabs'), help = $('nxShNoteHelp');
    if (!box) { box = d.createElement('div'); box.id = 'nxShNoteChips'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', T('أسباب سريعة', 'Quick reasons'));
      [T('غلطة عدّ', 'Miscount'), T('فكة ناقصة', 'Change missing')].forEach(function (t) { var b = d.createElement('button'); b.type = 'button'; b.className = 'nx-nc'; b.textContent = t; b.addEventListener('mousedown', function (e) { e.preventDefault(); });
        b.addEventListener('click', function () {
          if (curMode() !== 'reason') pickTab('reason', false);
          var prev = String(txt().reason || ''), r0 = addPhrase(prev, t); clearWarn();
          if (r0.text.length > 400) { toast(T('الخانة مليانة — امسح حاجة الأول', 'The box is full'), { kind: 'err', ms: 5000 }); return; }
          var nb0 = $('novaShiftNote'), st0 = nb0 ? nb0.scrollTop : 0; if (r0.changed) { setText('reason', r0.text); phraseUndoToast(t, prev, function (v) { setText('reason', v); var nb = $('novaShiftNote'); if (nb) nb.scrollTop = Math.min(st0, maxS(nb)); growNote(); noteChips(); }); } /* R212 2: undo puts the text AND the scroll position back */
          var nb2 = $('novaShiftNote'); if (nb2) nb2.scrollTop = maxS(nb2); growNote(); noteChips();
        }); box.appendChild(b); });
      n.after(box); }
    if (!help) { help = d.createElement('div'); help.id = 'nxShNoteHelp'; help.textContent = T('ملاحظة اختيارية — بتتسجل مع التقفيل لوحدها، مش بدل السبب.', 'An optional note — saved with the closing, separate from the reason.'); box.after(help); }
    if (!tabs) {
      tabs = d.createElement('div'); tabs.id = 'nxShTabs'; tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', T('الخانة اللي تحت', 'The box below'));
      [['reason', T('سبب الفرق', 'Reason')], ['note', T('ملاحظة', 'Note')]].forEach(function (a) { var b = d.createElement('button'); b.type = 'button'; b.className = 'nx-tab'; b.setAttribute('role', 'tab'); b.dataset.t = a[0]; b.textContent = a[1];
        b.addEventListener('mousedown', function (e) { e.preventDefault(); }); b.addEventListener('click', function () { pickTab(a[0], true); noteChips(); });
        b.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); var o = a[0] === 'reason' ? 'note' : 'reason'; pickTab(o, false); noteChips(); var ob = q('[data-t=' + o + ']', tabs); if (ob) ob.focus(); } }); tabs.appendChild(b); });
      n.before(tabs); }
    var bl = blind(), md = curMode(), req = reasonNeeded();
    if (tabs.hidden !== bl) tabs.hidden = bl; if (body.classList.contains('nx-nw') !== !bl) body.classList.toggle('nx-nw', !bl);
    var showC = !bl && md === 'reason', showH = !bl && md === 'note'; if (box.hidden === showC) box.hidden = !showC; if (help.hidden === showH) help.hidden = !showH;
    [].forEach.call(tabs.children, function (b) { var on = b.dataset.t === md, need = b.dataset.t === 'reason' && req && !reasonTxt(); b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; if (b.classList.contains('sel') !== on) b.classList.toggle('sel', on); if (b.classList.contains('need') !== need) b.classList.toggle('need', need); var tx = b.dataset.t === 'reason' ? (need ? T('سبب الفرق', 'Reason') : T('سبب الفرق', 'Reason')) : T('ملاحظة', 'Note'); if (b.textContent !== tx) b.textContent = tx; });
    var v = reasonTxt(); [].forEach.call(box.children, function (b) { var on = v.indexOf(b.textContent) >= 0; if (b.classList.contains('sel') !== on) b.classList.toggle('sel', on); });
  }
  /* R200 3: the blind cashier must not see ANY sign of a difference: the original page marks the note invalid + writes «الفرق أكبر من 10» when the hidden difference is big — stripped while blind */
  function blindClean() { if (!blind()) return; var n = $('novaShiftNote'), e = $('novaShiftNoteErr'); if (n) { if (n.hasAttribute('aria-invalid')) n.removeAttribute('aria-invalid'); if (n.hasAttribute('aria-describedby')) n.removeAttribute('aria-describedby'); } if (e) { if (e.textContent) e.textContent = ''; if (!e.hidden) e.hidden = true; } }
  function watchNote() { var n = $('novaShiftNote'); if (!n || n.__nx200) return; n.__nx200 = 1; var f = function () { blindClean(); }; new MutationObserver(f).observe(n, { attributes: true, attributeFilter: ['aria-invalid', 'aria-describedby'] }); var e = $('novaShiftNoteErr'); if (e) new MutationObserver(f).observe(e, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); f(); }
  function zSync() { var z = q('#nxShQuick .z'); if (!z) return; var has = countStr() !== ''; if (z.disabled === has) z.disabled = !has; }
  d.addEventListener('input', function (e) { if (e.target && e.target.id === 'novaShiftCount') { zSync(); noteLabel(); } }, true);
  function putCount(v, force) {
    var c0 = $('novaShiftCount'); if (!c0) return; if (!force && locked()) return; /* R213 1: after the expected cash was shown the count is locked: only a recount (approval + reason) changes it */
    var set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(c0, v === '' ? '' : String(v));
    c0.dispatchEvent(new Event('input', { bubbles: true })); c0.dispatchEvent(new Event('change', { bubbles: true })); if (!force) c0.focus({ preventScroll: true }); tick();
  }
  function addCount(n) {
    var c0 = $('novaShiftCount'); if (!c0) return; var before = countStr(), cur = countOk() ? Number(countStr()) : 0;
    putCount(n ? Math.round((cur + n) * 100) / 100 : '');
    if (n) toast(T('اتضاف +' + n + ' للعدّ (كان ' + (before === '' ? 'فاضي' : m2(before) + ' ج.م') + ')', '+' + n + ' added (was ' + (before === '' ? 'empty' : m2(before)) + ')'), { ms: 30000, cls: 'nx-pu', action: { label: T('تراجع', 'Undo'), run: function () { putCount(before); } } }); /* R210 5: every quick amount can be taken back with one press (30 s, pauses under the pointer) and restores the exact text before it */
    if (!n && before !== '') toast(T('العدّ اتمسح (كان ' + m2(before) + ' ج.م)', 'The count was cleared (was ' + m2(before) + ')'), { ms: 12000, action: { label: T('تراجع', 'Undo'), run: function () { putCount(before); } } }); /* R201 5: the reset can be taken back */
  }
  function refreshState() { [0, 250, 900].forEach(function (ms) { setTimeout(function () { try { if (w.__nxClk) w.__nxClk(); } catch (e) {} }, ms); }); }
  function closedUi() {
    var card = $('novaShiftClose'), shut = !!card && card.dataset.shiftState === 'closed', big = $('nxShBigOpen'), sm = $('novaShiftSummary');
    if (!shut) { if (big) big.remove(); return; }
    if (shut && !sm) { /* R209 7: the last closing's summary stays on the screen after a reload (and any redraw) until a new shift is really opened — the same box the closing itself shows, with its open-a-new-shift button */
      var cl9 = closings(), lc = cl9[cl9.length - 1], u9 = J(UNDO, null) || {};
      if (lc && !(Number(st().openedAt) > Number(lc.at || 0))) {
        sm = d.createElement('div'); sm.id = 'novaShiftSummary'; sm.setAttribute('role', 'status'); sm.dataset.closingId = lc.id;
        sm.style.cssText = 'margin-top:10px;padding:10px;border:1px solid #3ddc84;border-radius:8px';
        sm.innerHTML = '<strong style="color:#3ddc84">' + T('تم تقفيل الوردية', 'Shift closed') + '</strong><div class="nova-shift-acts-s" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px"><button type="button" id="novaShiftOpenNew" class="btn btn-primary nova-return-btn" style="min-height:44px">' + T('افتح وردية جديدة', 'Open new shift') + '</button></div>';
        var ob9 = $('novaShiftOpenBox'); if (ob9 && ob9.parentNode === card) ob9.after(sm); else card.appendChild(sm);
        try { summary(lc, u9.id === lc.id ? (u9.snap || {}) : {}, '', null); } catch (e) { /* the box stays with its button */ }
      }
    }
    var own = !!(sm && $('nxShOpenNewS') && sm.contains($('nxShOpenNewS'))); /* after a close the summary has its own «افتح وردية جديدة»; when it has NOT (a close right after a page reload) the big button stays, so a new shift can always be opened (R208) */
    if (own) { if (big) big.remove(); } else { if (!big) { big = d.createElement('button'); big.type = 'button'; big.id = 'nxShBigOpen'; big.className = 'btn btn-primary nx-rep-link'; big.textContent = T('افتح وردية جديدة', 'Open a new shift'); var h = card.firstElementChild; if (h) h.after(big); else card.appendChild(big); } big.hidden = false; }
    var sg = sm && q(':scope>strong', sm); if (sg && !sg.hasAttribute('role')) { sg.setAttribute('role', 'button'); sg.tabIndex = 0; sg.setAttribute('aria-expanded', 'true'); var tg = function () { var o = sm.getAttribute('data-nx') !== 'shut'; sm.setAttribute('data-nx', o ? 'shut' : 'open'); sg.setAttribute('aria-expanded', o ? 'false' : 'true'); }; sg.addEventListener('click', tg); sg.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tg(); } }); }
  }
  /* R201 11+12: «قفل الاعتماد» next to the place where the approval was given (top of the card) and, in the last 2 minutes, a clear line beside it; the approval is never cut while the close confirm is open */
  var WARN_MS = 120000;
  function topTools() {
    var t = q('#novaShiftClose .nova-panel-title'), box = $('nxShTop');
    var ss = null; try { ss = w.__nxK && w.__nxK.sess && w.__nxK.sess(); } catch (e) {}
    var on = !!t && isOpen() && !!ss && !ss.mgr && ss.open && !!ss.scope && ss.left > 0;
    if (!on) { if (box && !box.hidden) box.hidden = true; return; }
    if (!box) {
      box = d.createElement('div'); box.id = 'nxShTop'; box.innerHTML = '<span class="w" role="status" hidden></span><button type="button" class="nx-lk"></button>'; t.appendChild(box);
      q('.nx-lk', box).addEventListener('click', function () { try { if (w.__nxK && w.__nxK.lock) w.__nxK.lock(); } catch (e) {} });
    }
    if (box.hidden) box.hidden = false;
    var lk = q('.nx-lk', box), lt = T('قفل الاعتماد', 'Lock approval'); if (lk.textContent !== lt) lk.textContent = lt;
    var wn = q('.w', box), low = ss.left <= WARN_MS, crit = ss.left < 30000, mm = Math.floor(ss.left / 60000), sc = Math.floor(ss.left / 1000) % 60, ms = mm + ':' + pad(sc);
    var tx = low ? T('الاعتماد هيخلص بعد ' + ms + ' — بعدها الإجماليات بتتخبّى', 'The approval ends in ' + ms) : T('الاعتماد شغال — باقي ' + ms, 'Approval active — ' + ms + ' left'); /* R204 5: the countdown is always readable in the card header */
    if (wn.textContent !== tx) wn.textContent = tx; if (wn.classList.contains('low') !== low) wn.classList.toggle('low', low); if (wn.classList.contains('crit') !== crit) wn.classList.toggle('crit', crit);
    if (wn.hidden) wn.hidden = false;
    if ($('nxShConfirm') && ss.left < 30000 && w.__nxK && w.__nxK.hold) w.__nxK.hold();
  }
  /* R209 2: the previous-closing note is SHOWN in the right-hand column (a mirror of the app's own line, which stays hidden in the card: the app's code inserts the closing summary before it) */
  function orderRows(body) { /* R211 1: the card / wallet / credit rows sit in the DOM right above the count title, in this order, on every draw — so even before the grid rules apply they can never land under the difference line */
    var lb = body && body.querySelector('label[for=novaShiftCount]'); if (!lb) return;
    var rows = ['card', 'wallet', 'credit'].map(function (k) { return body.querySelector('[data-shift-sale=' + k + ']'); }).filter(Boolean), cur = lb.previousElementSibling, ok = true;
    for (var i = rows.length - 1; i >= 0; i--) { if (cur !== rows[i]) { ok = false; break; } cur = cur.previousElementSibling; }
    if (!ok) rows.forEach(function (r) { lb.parentNode.insertBefore(r, lb); });
  }
  function fitLast(m) { ['left', 'width', 'max-height', 'font-size'].forEach(function (p) { m.style.removeProperty(p); }); } /* R224 4: the card lives in the rail's own flow (R223): the old inline width/left (up to 560 px, for the free strip beside the shift card) made it wider than the rail and the rail cut the end of its first line («الفرق …») — it now keeps the rail width and its text wraps */
  function lastToRail() {
    var rail = q('#novaPageView[data-view=shift] .nx-rail'), le = q('#novaShiftClose #novaShiftLast'), m = $('nxShLastR');
    if (!rail) { if (m) m.remove(); return le; }
    if (!m) { m = d.createElement('div'); m.id = 'nxShLastR'; m.setAttribute('role', 'status'); }
    if (m.parentNode !== rail) rail.appendChild(m); else if (rail.lastElementChild !== m) rail.appendChild(m);
    var main = '', why = '', nt = ''; if (le && !blind()) { var cl8 = closings(), rc8 = cl8[cl8.length - 1]; if (rc8) { why = reasonOf(rc8.id).trim(); nt = String(rc8.note || '').trim(); } [].forEach.call(le.childNodes, function (n) { if (n.nodeType === 3) main += n.nodeValue; }); main = main.replace(/\s+/g, ' ').trim(); if (rc8 && main) { var c8 = Number(rc8.counted) || 0, e8 = Number(rc8.expected) || 0, f8 = Math.round((c8 - e8) * 100) / 100, k8 = function (v) { return (Math.round(Math.abs(v) * 100) / 100).toFixed(2); }; main = main.split(' — ')[0] + ' — ' + T('المعدود ', 'Counted ') + k8(c8) + ' — ' + T('المتوقع ', 'Expected ') + k8(e8) + ' — ' + T('الفرق ', 'Difference ') + (f8 > 0 ? '+' : f8 < 0 ? '−' : '') + k8(f8); } } /* R225 2: counted, expected AND difference — always all three, from the closing record */
    var key = main + '|' + why + '|' + nt; if (m.__k !== key) { m.__k = key; m.textContent = ''; if (main) { var pcs = main.split(' — '), a = d.createElement('span'); a.className = 'hd'; a.textContent = pcs[0]; m.appendChild(a); pcs.slice(1).forEach(function (pc) { var i0 = pc.indexOf(' '), pe = d.createElement('span'); pe.className = 'nx226-p'; pe.appendChild(d.createTextNode(pc.slice(0, i0) + ' ')); var bi = d.createElement('bdi'); bi.setAttribute('dir', 'ltr'); bi.textContent = pc.slice(i0 + 1); pe.appendChild(bi); m.appendChild(pe); }); /* R226 5: counted / expected / difference are one unbreakable pair each, the sign sits before the number */ /* R210 3: the WHOLE reason and the WHOLE note, each its own block with its title, every line kept — nothing is cut */ [[T('السبب: ', 'Reason: '), why, 'w'], [T('ملاحظة: ', 'Note: '), nt, 'w n']].forEach(function (x) { if (!x[1]) return; var b = d.createElement('span'); b.className = x[2]; var t = d.createElement('b'); t.textContent = x[0]; b.appendChild(t); b.appendChild(d.createTextNode(x[1])); m.appendChild(b); }); } fitLast(m); }
    return le;
  }
  function tick() {
    prevNotice(); unrail(); revealWatch(); reconcileClose(); closedUi(); finWatch(); sumSync(); cardSync(); oneOpen(); diffRow(); printGate(); newShiftWatch(); if (!undoable()) dropUndoToasts(); syncExpected(); topTools(); placeToast();
    if (!isOpen()) { var o1 = $('nxShMeta'); if (o1) o1.remove(); var o2 = $('nxShInv'); if (o2) o2.remove(); return; }
    var body = $('novaShiftOpenBody'); if (!body) return;
    syncMode(); growNote();
    var s = st(), who = $('nxShiftWho');
    var meta = $('nxShMeta');
    if (!meta) { meta = d.createElement('div'); meta.id = 'nxShMeta'; meta.innerHTML = '<span class="m"></span><button type="button" class="btn btn-secondary" id="nxNameFix"></button>'; q('button', meta).textContent = T('تعديل اسم الكاشير', 'Edit cashier name'); body.insertBefore(meta, body.firstChild); }
    var at = Number(s.openedAt) || 0, age = at ? Date.now() - at : 0, mt = q('.m', meta), tx = at ? T('من ' + when(at) + ' · ' + dur(age), 'Since ' + when(at)) : '';
    var stale = age > 864e5; if (stale) tx = T('فاتحة من ' + dur(age) + ': قفّلها وافتح جديدة', 'open for ' + dur(age));
    if (mt.textContent !== tx) mt.textContent = tx; if (meta.classList.contains('old') !== stale) meta.classList.toggle('old', stale);
    var slot = $('nxShInv'); if (!slot) { slot = d.createElement('div'); slot.id = 'nxShInv'; slot.innerHTML = '<span class="ok"></span><span class="msg"></span><button type="button" class="btn btn-secondary" id="nxShInvGo"></button>'; q('button', slot).textContent = T('روح للفاتورة', 'Go to the invoice'); body.insertBefore(slot, body.firstChild); }
    var n = openInvN(), okEl = q('.ok', slot), ms = q('.msg', slot), go = $('nxShInvGo');
    if (slot.classList.contains('on') !== (n > 0)) slot.classList.toggle('on', n > 0);
    if (go.hidden !== (n === 0)) go.hidden = n === 0;
    if (okEl.hidden !== (n > 0)) okEl.hidden = n > 0; if (ms.hidden !== (n === 0)) ms.hidden = n === 0;
    var okT = T('مفيش فاتورة مفتوحة', 'No open invoice'); if (okEl.textContent !== okT) okEl.textContent = okT;
    var mt3 = n > 0 ? T('في فاتورة لسه مفتوحة (' + n + ' صنف) ما اتباعتش: كمّلها أو امسحها قبل التقفيل.', 'An invoice is still open (' + n + ' items): finish or clear it before closing.') : ''; if (ms.textContent !== mt3) ms.textContent = mt3;
    orderRows($('novaShiftOpenBody')); healBar(); noteLabel(); watchNote(); if (!reasonNeeded()) clearWarn();
    var db = $('novaShiftDenomBtn'), dn = !!db && getComputedStyle(db).display !== 'none'; if (body.classList.contains('nx-dn') !== dn) body.classList.toggle('nx-dn', dn);
    var le = $('novaShiftLast'), cl0 = closings(), lw = le && cl0.length ? (blind() ? '' : pendFin() ? 'x' : reasonOf(cl0[cl0.length - 1].id)) : '', lsp = $('nxShLastWhy');
    if (le && lw) { if (!lsp || !le.contains(lsp)) { lsp = d.createElement('span'); lsp.id = 'nxShLastWhy'; le.appendChild(lsp); } var lw1 = lw.replace(/\s+/g, ' ').trim(), pf1 = pendFin() && !blind(), lt2 = pf1 ? T('\u2002—\u2002التقفيل ناقص: سبب الفرق مطلوب', '\u2002—\u2002incomplete: reason required') : T('\u2002—\u2002السبب: ' + lw1.slice(0, 80), '\u2002—\u2002Reason: ' + lw1.slice(0, 80)); if (lsp.textContent !== lt2) lsp.textContent = lt2; } else if (lsp) lsp.remove();
    var le2 = lastToRail();
    if (le2 && !le2.__nxPre) { le2.__nxPre = 1; var fixL = function () { var f = le2.firstChild; if (f && f.nodeType === 3 && /^\s*آخر تقفيل\s*:?\s*/.test(f.nodeValue)) f.nodeValue = f.nodeValue.replace(/^\s*آخر تقفيل\s*:?\s*/, ''); if (f && f.nodeType === 3 && / — اليوم — /.test(f.nodeValue)) f.nodeValue = f.nodeValue.replace(' — اليوم — ', ' — '); /* R207 1: the word «اليوم» is dropped — more room for the reason in the strip (date + time stay) */ if (f && f.nodeType === 3 && f.nodeValue.indexOf(' — ') >= 0) f.nodeValue = f.nodeValue.split(' — ').join('\u2002—\u2002'); /* R208 6: clean breathing room around every separator (the text no longer touches its date / time) */ }; new MutationObserver(fixL).observe(le2, { childList: true, characterData: true, subtree: true }); fixL(); }
    lockWatch(); quickCount(); lockUi(); zSync();
    var cn0 = $('novaShiftCount'), cph = T('اكتب المعدود', 'Type the count'); if (cn0 && cn0.placeholder !== cph) cn0.placeholder = cph;
    var btn = $('novaShiftDo');
    if (btn && !body.contains(btn)) { btn.classList.add('nx-in-card'); body.appendChild(btn); }
    var acts = q('.nova-shift-acts', body); if (btn && acts && btn.parentNode === body && btn.nextElementSibling !== acts) btn.after(acts); /* R202 3: Tab ends on the close button, then print */
    if (btn) {
      var reason = gate();
      var label = reason === 'inv' ? T('تقفيل — في فاتورة مفتوحة', 'Close — an invoice is open') : reason === 'count' ? T('تقفيل — اكتب المعدود', 'Close — type the count') : T('تقفيل الوردية', 'Close the shift');
      var tn = textNodeOf(btn); if (tn.nodeValue !== label) tn.nodeValue = label;
      if (btn.classList.contains('nx-blocked') !== !!reason) btn.classList.toggle('nx-blocked', !!reason); if (btn.classList.contains('inv') !== (reason === 'inv')) btn.classList.toggle('inv', reason === 'inv');
      var ad = reason || ''; if ((btn.getAttribute('data-nx-blocked') || '') !== ad) { if (ad) btn.setAttribute('data-nx-blocked', ad); else btn.removeAttribute('data-nx-blocked'); } if (btn.hasAttribute('aria-disabled')) btn.removeAttribute('aria-disabled');
    }
  }
  d.addEventListener('input', function (e) { if (e.target && (e.target.id === 'novaShiftCount' || e.target.id === 'novaShiftNote')) { if (e.target.id === 'novaShiftNote') { keepText(e.target); clearWarn(); growNote(); } else if (!reasonNeeded()) clearWarn(); setTimeout(tick, 0); } }, true);
  w.addEventListener('storage', tick);
  /* R210 6: when the page code draws the shift card (coming back from Accounts, a reload, a tab switch) the quick amounts, the tabs, the approval chip and the box layout are added in the SAME task, before the first paint — no collapsed first frame */
  function armPv() { var v = $('novaPageView'); if (!v || v.__nxPvO) return; v.__nxPvO = 1; try { new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) { var a = ms[i].addedNodes; for (var j = 0; j < a.length; j++) { var n = a[j]; if (n.nodeType === 1 && (n.id === 'novaShiftClose' || (n.querySelector && n.querySelector('#novaShiftClose')))) { try { tick(); } catch (e) {} return; } } } }).observe(v, { childList: true }); } catch (e) {} }
  armPv(); setInterval(armPv, 1000);
  setInterval(tick, 400);
  d.addEventListener('click', function (e) { var g = e.target && e.target.closest && e.target.closest('#nxShInvGo'); if (g && typeof w.novaSwitchPage === 'function') w.novaSwitchPage('sale'); });

  /* ---------- correction panels: in the rail beside the card (they never cover the count, the opening float or the close button) ---------- */
  function railBox(id, title) {
    var rail = q('#novaPageView .nx-rail') || q('#novaShiftExpBar'); if (!rail) return null; /* R217: on a phone there is no rail — the panel opens inside the expenses bar instead of doing nothing */
    var same = $(id), had = [].slice.call(d.querySelectorAll('#nxShRpF,#nxShRpN,#nxShExp')); had.forEach(function (x) { x.remove(); }); if (same) return null; /* a second press closes it */
    var p = d.createElement('form'); p.id = id; p.className = 'nx-rp nx-rep-link'; p.noValidate = true; p.setAttribute('role', 'group');
    p.innerHTML = '<b></b>'; q('b', p).textContent = title;
    var li = q('.nx-list:last-of-type', rail); if (li && li.parentNode === rail) li.after(p); else rail.appendChild(p);
    return p;
  }
  function chipRow(p, cls) { var r = d.createElement('div'); r.className = 'chips ' + cls; r.setAttribute('role', 'group'); p.appendChild(r); return r; }
  function field(p, id, label, attrs) { var l = d.createElement('label'); l.setAttribute('for', id); l.textContent = label; p.appendChild(l); var i = d.createElement('input'); i.id = id; i.type = 'text'; i.autocomplete = 'off'; Object.keys(attrs || {}).forEach(function (k) { i.setAttribute(k, attrs[k]); }); p.appendChild(i); return i; }
  function label(p, t) { var l = d.createElement('div'); l.className = 'lb'; l.textContent = t; p.appendChild(l); return l; }
  function sameP(a, b) { if (!a || !b) return false; var ka = keyOf(a), kb = keyOf(b); if (ka === kb) return true; var wa = ka.split(' '), wb = kb.split(' '); return (wa.length === 1 && wa[0] === wb[0]) || (wb.length === 1 && wb[0] === wa[0]); }
  /* the approvers a cashier already knows: who approved on this device lately, and the manager / owner accounts */
  function approverNames() {
    var out = [], cn = whoName(), add = function (n) { n = String(n || '').trim(); if (n.length < 2 || !real(n) || sameP(n, cn)) return; for (var i = 0; i < out.length; i++) if (sameP(out[i], n)) return; out.push(n); };
    (J('nova-rx-approvers-v2', []) || []).forEach(add);
    try { var a = w.novaAuth && w.novaAuth.accounts && w.novaAuth.accounts(); (a || []).forEach(function (x) { if (x && (x.role === 'manager' || x.role === 'owner')) add(x.name); }); } catch (e) {}
    return out.slice(0, 4);
  }
  /* the approval that is ALREADY working (this tab): a name approved lately for the accounts scope, or a signed-in manager / owner. While it works a correction needs no approver at all */
  function activeApprover() {
    if (blind()) return null;
    var cn = whoName(), name = '';
    try { var u = w.novaAuth && w.novaAuth.current && w.novaAuth.current(); if (u && (u.role === 'manager' || u.role === 'owner') && u.name) name = u.name; } catch (e) {}
    if (!name) { try { var ss = w.__nxK && w.__nxK.sess && w.__nxK.sess(); if (ss && ss.open && ss.shAp) name = ss.shAp; } catch (e) {} } /* the footer chip's own source of «اعتماد محلي: …» */
    if (!name) { try { var raw = JSON.parse(localStorage.getItem('nx-scope-ap') || sessionStorage.getItem('nx-scope-ap') || '{}') || {}, best = 0; Object.keys(raw).forEach(function (k) { var o = raw[k]; if (o && o.ap && Number(o.exp) > Date.now() && Number(o.exp) > best) { best = Number(o.exp); name = o.ap; } }); } catch (e) {} }
    name = String(name || '').trim();
    return name && real(name) && !sameP(name, cn) ? name : null;
  }
  /* R197: the approval dialog (570, shared) gets the saved approvers as one-press chips — no full name typed. Not on the sale screen. */
  function approvalChips() {
    var ov = $('novaSaleApproval'); if (!ov || ov.__nx197) return; ov.__nx197 = 1;
    if ((d.body.dataset.activePage || 'sale') === 'sale') return;
    var user = q('#novaSaUser', ov), lb = q('label[for=novaSaUser]', ov), form = q('form', ov); if (!user || !lb || !form) return;
    var names = approverNames(); if (!names.length) return;
    var t = d.createElement('div'); t.className = 'nx-apt'; t.textContent = T('اختار المعتمد بضغطة:', 'Tap the approver:');
    var row = d.createElement('div'); row.className = 'nx-apr'; row.setAttribute('role', 'group');
    names.forEach(function (n) {
      var b = d.createElement('button'); b.type = 'button'; b.className = 'nx-apb'; b.textContent = n;
      b.addEventListener('click', function () {
        var set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(user, n); user.dispatchEvent(new Event('input', { bubbles: true }));
        [].forEach.call(row.children, function (x) { x.classList.toggle('sel', x === b); });
        var pw = q('#novaSaPw', ov), why = q('#novaSaWhy', ov);
        if (pw) pw.focus(); else if (why) why.focus(); else if (form.requestSubmit) form.requestSubmit(); else q('[data-sa-ok]', ov).click(); /* a password (real accounts) is still asked; with name-only approval the press is the approval */
      });
      row.appendChild(b);
    });
    lb.before(t); lb.before(row);
    [0, 60, 200, 450].forEach(function (ms) { setTimeout(function () { var a0 = d.activeElement; if (!ov.isConnected || (a0 && a0.classList && a0.classList.contains('nx-apb')) || (user.value && ms)) return; var f0 = row.firstChild; if (f0) f0.focus(); }, ms); }); /* R202 4: the cursor starts on the fastest (latest) saved name */
    /* R201 11: with the saved names the NAME is the button (one press approves) — the separate «موافقة» goes away until a name is typed by hand (Enter works too); with a password field «موافقة» stays */
    var okb = q('[data-sa-ok]', ov);
    if (okb && !q('#novaSaPw', ov)) { form.classList.add('nx-nameok'); user.addEventListener('input', function (e) { if (e.isTrusted) form.classList.remove('nx-nameok'); }); }
  }
  /* R199 4: a clear × in the corner of the approval dialog (>= 44×44); it is the same as «إلغاء»: no approval, Esc does it too (570) */
  function approvalX() {
    var ov = $('novaSaleApproval'); if (!ov || ov.__nx199) return; ov.__nx199 = 1;
    if ((d.body.dataset.activePage || 'sale') === 'sale') return;
    var form = q('form', ov), no = q('[data-sa-cancel]', ov); if (!form || !no) return;
    var x = d.createElement('button'); x.type = 'button'; x.className = 'nx-sax'; x.setAttribute('aria-label', T('إغلاق من غير اعتماد (Esc)', 'Close without approving (Esc)')); x.textContent = '×';
    x.addEventListener('click', function () { no.click(); }); form.insertBefore(x, form.firstChild);
  }
  (function watchApproval() { if (!d.body) { setTimeout(watchApproval, 200); return; } new MutationObserver(function () { approvalChips(); approvalX(); }).observe(d.body, { childList: true }); approvalChips(); approvalX(); })();
  function approve(name, title, message) {
    var A = w.novaAuth, has = !!(A && typeof A.hasAccounts === 'function' && A.hasAccounts());
    if (!has) return Promise.resolve({ approvedBy: name, approverId: '', role: '', at: new Date().toISOString(), unverified: true });
    return (w.novaSaleApproval ? Promise.resolve() : w.novaLazy.load()).then(function () { return w.novaSaleApproval.request({ title: title, message: message, reason: 'float-fix', prefill: name }); });
  }
  function setFloat(v) { var f = $('novaShiftFloat'); if (f) { f.value = String(v); f.dispatchEvent(new Event('change', { bubbles: true })); f.dispatchEvent(new Event('input', { bubbles: true })); } syncExpected(); setTimeout(syncExpected, 120); }
  function actions(p, okId) { var a = d.createElement('div'); a.className = 'a'; a.innerHTML = '<button type="submit" class="btn btn-primary" data-ok></button><button type="button" class="btn btn-secondary" data-no></button>'; if (okId) q('[data-ok]', a).id = okId; q('[data-no]', a).textContent = T('إلغاء', 'Cancel'); p.appendChild(a); return a; }
  function errLine(p) { var e = d.createElement('div'); e.className = 'e'; e.setAttribute('role', 'alert'); p.appendChild(e); return e; }
  function floatPanel() {
    var cur = Math.round((Number(($('novaShiftFloat') || {}).value) || 0) * 100) / 100, p = railBox('nxShRpF', T('تصحيح رصيد البداية', 'Fix the opening float')); if (!p) return;
    var amt = field(p, 'nxShNewFloat', T('المبلغ الصح (دلوقتي ' + m2(cur) + ' ج.م)', 'Right amount'), { inputmode: 'decimal', maxlength: '12' });
    var act = activeApprover(), names = act ? [] : approverNames();
    if (act) { var al = d.createElement('div'); al.className = 'lb act'; al.textContent = T('الاعتماد شغال: ' + act + ' — مش محتاج معتمد تاني', 'Approval active: ' + act); p.appendChild(al); }
    else label(p, names.length ? T('اعتمد التصحيح: اضغط اسم المعتمد', 'Approved by: tap a name') : T('اعتمد التصحيح: اكتب اسم المعتمد', 'Approved by: type the approver name'));
    var apRow = act ? d.createElement('div') : chipRow(p, 'ap'), chosen = '', who = null;
    names.forEach(function (n) { var b = d.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = n; b.addEventListener('click', function () { chosen = n; var m0 = miss(); if (m0 && (m0[0] === 'amt' || m0[0] === 'why')) { chosen = ''; [].forEach.call(apRow.children, function (x) { x.classList.remove('sel'); }); sync(); er.textContent = m0[1] + T(' الأول — وبعدها اضغط اسم المعتمد', ' first, then tap the approver'); (m0[0] === 'why' ? wf : amt).focus(); return; } [].forEach.call(apRow.children, function (x) { x.classList.toggle('sel', x === b); }); sync(); if (!miss() && p.requestSubmit) p.requestSubmit(); }); apRow.appendChild(b); }); /* R203 3: with no valid amount the name is NOT chosen (no blue without a save): the cursor goes to the amount; R202 6: with the amount typed, choosing the approver SAVES (same speed as the normal approval); without an amount it only selects and sends you to the amount */
    if (!act && !names.length) { who = field(p, 'nxShApName', T('اسم المعتمد', 'Approver name'), { maxlength: '60' }); who.addEventListener('input', sync); }
    label(p, T('سبب التصحيح (لازم)', 'Reason for the correction (required)'));
    var why = '', wf = d.createElement('input'); wf.id = 'nxShFixWhy'; wf.type = 'text'; wf.maxLength = 120; wf.autocomplete = 'off'; p.appendChild(wf); var wRow = chipRow(p, 'why'); /* R213 6: a float correction ALWAYS carries a written reason (the old optional chips are quick fills now) */
    wf.addEventListener('input', function () { why = wf.value.trim(); [].forEach.call(wRow.children, function (x) { x.classList.toggle('sel', x.textContent === why); }); sync(); });
    [T('رصيد البداية اتكتب غلط', 'Float typed wrong'), T('فكة ناقصة في الدرج', 'Change short in drawer')].forEach(function (t) { var b = d.createElement('button'); b.type = 'button'; b.className = 'chip fx'; b.textContent = t; b.addEventListener('click', function () { wf.value = t; why = t; [].forEach.call(wRow.children, function (x) { x.classList.toggle('sel', x === b); }); sync(); }); wRow.appendChild(b); });
    var er = errLine(p), ac = actions(p, 'nxShRpGo'), go = q('[data-ok]', ac), bsy = false;
    function val() { var r = amt.value.trim(); return /^\d+(\.\d{1,2})?$/.test(r) ? Math.round(Number(r) * 100) / 100 : NaN; }
    function nameNow() { return act || chosen || (who ? who.value.trim() : ''); }
    function miss() { var v = val(); if (!(v >= 0)) return ['amt', T('اكتب المبلغ الصح (أرقام بس)', 'Type the right amount')]; if (v === cur) return ['amt', T('ده نفس المبلغ المسجل', 'Same as recorded')]; if (why.length < 3) return ['why', T('اكتب سبب التصحيح', 'Type the reason')]; if (!nameNow()) return ['who', who ? T('اكتب اسم المعتمد', 'Type the approver name') : T('اختار المعتمد', 'Pick the approver')]; if (!real(nameNow())) return ['who', T('اكتب اسم المعتمد الحقيقي', 'Type the real name')]; if (sameP(nameNow(), whoName())) return ['who', T('المعتمد لازم يكون غير الكاشير الحالي', 'The approver must be someone else')]; return null; }
    function sync() { var m = miss(); go.textContent = m ? (m[0] === 'amt' ? T('اكتب المبلغ الصح', 'Type the right amount') : m[0] === 'why' ? T('اكتب سبب التصحيح', 'Type the reason') : who ? T('اكتب اسم المعتمد', 'Type the approver') : T('اختار المعتمد', 'Pick the approver')) : T('احفظ التصحيح', 'Save'); go.classList.toggle('nx-notready', !!m); if (!m) er.textContent = ''; }
    amt.addEventListener('input', function () { amt.value = amt.value.replace(/[٠-٩]/g, function (x) { return String(x.charCodeAt(0) - 1632); }).replace(/[٫,]/g, '.'); sync(); });
    amt.addEventListener('keydown', function (e) { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') e.preventDefault(); });
    function shut() { p.remove(); var b = $('nxFloatFix'); if (b) b.focus(); }
    q('[data-no]', p).addEventListener('click', shut);
    p.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); shut(); } });
    p.addEventListener('submit', function (e) {
      e.preventDefault(); if (bsy) return;
      var m = miss(); if (m) { er.textContent = m[1]; (m[0] === 'amt' ? amt : m[0] === 'why' ? wf : (who || apRow.firstChild || amt)).focus(); return; }
      if (act && !activeApprover()) { var v0 = amt.value; p.remove(); floatPanel(); var a2 = $('nxShNewFloat'); if (a2) { a2.value = v0; a2.dispatchEvent(new Event('input', { bubbles: true })); } toast(T('الاعتماد خلص — اختار المعتمد من تاني.', 'The approval ended — pick the approver.'), { kind: 'err', ms: 6000 }); return; }
      var v = val(), nm = nameNow(); er.textContent = ''; bsy = true;
      (act ? Promise.resolve({ approvedBy: act }) : approve(nm, T('موافقة المدير على تصحيح رصيد البداية', 'Manager approval: opening float'), T('من ', 'From ') + m2(cur) + T(' إلى ', ' to ') + m2(v) + (why ? ' — ' + why : ''))).then(function (a) {
        bsy = false; if (!a) { er.textContent = T('التصحيح ما اتحفظش: لازم موافقة المعتمد', 'Not saved: needs approval'); return; }
        rememberApprover(a.approvedBy || nm);
        var log = J(FIXK, []) || [], at = Date.now(); log.push({ at: at, from: cur, to: v, reason: why || T('تصحيح رصيد', 'Float fix'), by: a.approvedBy || nm, unverified: !!a.unverified, via: act ? 'session' : '' });
        try { if (w.novaActivity) w.novaActivity.add('floatfix', { r: T('من ', 'From ') + m2(cur) + T(' إلى ', ' to ') + m2(v) + (why ? ' — ' + why : ''), a: v, ap: a.approvedBy || nm, unv: !!a.unverified, by: whoName() }); } catch (e) {} S(FIXK, log.slice(-200));
        setFloat(v); p.remove();
        toast(T('رصيد البداية اتصحح من ' + m2(cur) + ' إلى ' + m2(v) + ' ج.م — اعتمده ' + (a.approvedBy || nm) + (why ? ' — السبب: ' + why : ''), 'Opening float corrected' + (why ? ' — ' + why : '')), { ms: 15000, action: { label: T('تراجع', 'Undo'), run: function () {
          S(FIXK, (J(FIXK, []) || []).filter(function (x) { return !(x && x.at === at); })); setFloat(cur); toast(T('رصيد البداية رجع ' + m2(cur) + ' ج.م', 'Opening float restored'));
        } } });
      }, function () { bsy = false; er.textContent = T('تعذر فتح الموافقة، حاول تاني', 'Could not open approval'); });
    });
    sync(); amt.focus({ preventScroll: true });
  }
  function namePanel() {
    var s0 = st(), cur = String(s0.cashier || s0.openedBy || ''), p = railBox('nxShRpN', T('تعديل اسم الكاشير', 'Edit the cashier name')); if (!p) return;
    var inp = field(p, 'nxShNewName', T('الاسم الصح (دلوقتي: ' + cur + ')', 'Right name'), { maxlength: '60' }); inp.value = cur;
    var names = namesList().filter(function (n) { return n !== cur; }).slice(0, 4), row = chipRow(p, 'ap');
    names.forEach(function (n) { var b = d.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = n; b.addEventListener('click', function () { inp.value = n; sync(); }); row.appendChild(b); });
    label(p, T('سبب تغيير الكاشير (لازم)', 'Reason for the change (required)'));
    var wf = d.createElement('input'); wf.id = 'nxShNameWhy'; wf.type = 'text'; wf.maxLength = 120; wf.autocomplete = 'off'; p.appendChild(wf); var wRow = chipRow(p, 'why'), why = '';
    [T('الاسم اتكتب غلط', 'Name typed wrong'), T('تسليم الوردية لكاشير تاني', 'Handover to another cashier')].forEach(function (t) { var b = d.createElement('button'); b.type = 'button'; b.className = 'chip fx'; b.textContent = t; b.addEventListener('click', function () { wf.value = t; why = t; sync(); }); wRow.appendChild(b); });
    wf.addEventListener('input', function () { why = wf.value.trim(); sync(); });
    var er = errLine(p), ac = actions(p, 'nxShRpGo'), go = q('[data-ok]', ac), bsy = false;
    function sync() { var v = inp.value.trim().replace(/\s+/g, ' '); go.textContent = !v || v === cur ? T('اكتب الاسم الصح', 'Type the right name') : why.length < 3 ? T('اكتب سبب التغيير', 'Type the reason') : T('اعتماد وحفظ', 'Approve and save'); go.classList.toggle('nx-notready', !v || v === cur || why.length < 3); if (v && v !== cur) er.textContent = ''; }
    inp.addEventListener('input', sync);
    function shut() { p.remove(); var b = $('nxNameFix'); if (b) b.focus(); }
    q('[data-no]', p).addEventListener('click', shut);
    p.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); shut(); } });
    p.addEventListener('submit', function (e) {
      e.preventDefault(); if (bsy) return; var v = inp.value.trim().replace(/\s+/g, ' ');
      if (!real(v)) { er.textContent = T('اكتب اسم الكاشير الحقيقي (مش «كاشير» أو «مدير»)', 'Type the real name'); inp.focus(); return; }
      if (v === cur) { er.textContent = T('ده نفس الاسم المسجل', 'Same name'); inp.focus(); return; }
      if (why.length < 3) { er.textContent = T('اكتب سبب تغيير الكاشير', 'Type the reason'); wf.focus(); return; }
      bsy = true; /* R213 3: changing the cashier of the OPEN shift needs an approval by someone who is neither the current nor the new cashier, and a reason; both names, the reason, the approver and the time are kept */
      askAp({ fresh: true, title: T('اعتماد تغيير كاشير الوردية', 'Approve a cashier change'), message: T('من «' + cur + '» إلى «' + v + '» — السبب: ' + why + '\nالمعتمد لازم يكون شخص غير الكاشير الحالي وغير الجديد. التغيير بيتسجل في سجل النشاط وتقرير التقفيل.', 'From «' + cur + '» to «' + v + '» — ' + why) }).then(function (a) {
        bsy = false; if (!a) { er.textContent = T('التغيير ما اتحفظش: لازم اعتماد', 'Not saved: needs an approval'); return; }
        if (sameP(a.by, cur) || sameP(a.by, v)) { er.textContent = T('المعتمد لازم يكون غير الكاشير الحالي وغير الجديد', 'The approver must be neither the current nor the new cashier'); return; }
        var at = Date.now(), L = J(NCK, []); if (!Array.isArray(L)) L = []; L.push({ sid: sid(), old: cur, neu: v, reason: why, by: a.by, unv: a.unv, at: at }); S(NCK, L.slice(-100));
        alog('cashchg', { r: T('تغيير كاشير الوردية: ' + cur + ' ← ' + v + ' — السبب: ' + why, 'Cashier changed: ' + cur + ' → ' + v), by: cur, ap: a.by, unv: a.unv, why: why, chg: cur + ' ← ' + v });
        setCashier(v); p.remove();
        toast(T('اتغير الكاشير: ' + cur + ' ← ' + v + ' — اعتمده ' + a.by + ' — السبب: ' + why, 'Cashier changed — approved by ' + a.by), { ms: 12000 });
      }, function () { bsy = false; er.textContent = T('تعذر فتح الاعتماد، حاول تاني', 'Could not open the approval'); });
    });
    sync(); inp.focus({ preventScroll: true }); inp.select();
  }
  function setCashier(n) {
    var s = st(); s.cashier = n; s.openedBy = n; S(SH, s);
    var nm = J(NM, []); nm = (Array.isArray(nm) ? nm : []).filter(function (x) { return x !== n; }); nm.unshift(n); S(NM, nm.slice(0, 8));
    var wh = $('nxShiftWho'); if (wh) wh.textContent = T('الكاشير: ', 'Cashier: ') + n;
    tick();
  }
  w.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    if (t.closest('#nxFloatFix')) { e.preventDefault(); e.stopImmediatePropagation(); floatPanel(); }
    else if (t.closest('#nxNameFix')) { e.preventDefault(); e.stopImmediatePropagation(); namePanel(); }
    else if (t.closest('#novaShiftExpGo')) { e.preventDefault(); e.stopImmediatePropagation(); if (w.__nxSh221refuse && w.__nxSh221refuse(e)) return; expPanel(); } /* R222: with the shift closed the press shows the refusal where it happened */
    else if (t.closest('#novaShiftOpenBtn,#novaShiftOpenNew,#nxShBigOpen,#nxShOpenNewS')) { e.preventDefault(); e.stopImmediatePropagation(); openDlg(); }
  }, true);

  /* ---------- the drawer expense panel (in the rail, inside the screen) ---------- */
  function expPanel() {
    var p = railBox('nxShExp', T('مصروف من الدرج', 'Drawer expense')); if (!p) return;
    p.insertAdjacentHTML('beforeend', '<label for="nxShExpAmt"></label><input id="nxShExpAmt" type="text" inputmode="decimal" autocomplete="off"><label for="nxShExpCat"></label><select id="nxShExpCat"></select><label for="nxShExpWhy"></label><input id="nxShExpWhy" type="text" maxlength="120" autocomplete="off"><div class="e" role="alert"></div><button type="submit" class="btn btn-primary" id="nxShExpGo"></button><button type="button" class="btn btn-secondary" data-no></button>');
    q('label[for=nxShExpAmt]', p).textContent = T('المبلغ (ج.م)', 'Amount'); q('label[for=nxShExpCat]', p).textContent = T('البند', 'Category'); q('label[for=nxShExpWhy]', p).textContent = T('السبب / رقم الإيصال', 'Reason');
    q('[data-no]', p).textContent = T('إلغاء', 'Cancel');
    var amt = $('nxShExpAmt'), cat = $('nxShExpCat'), why = $('nxShExpWhy'), go = $('nxShExpGo'), er = q('.e', p), cats = [['other', T('أخرى', 'Other')]], bsy = false;
    function ready() { var r = amt.value.trim(); if (!r) return 'amt'; if (!/^\d+(\.\d{1,2})?$/.test(r) || !(Number(r) > 0)) return 'bad'; if (!why.value.trim()) return 'why'; return ''; }
    function sync() { var r = ready(); go.textContent = r === 'amt' ? T('اكتب المبلغ الأول', 'Type the amount') : r === 'bad' ? T('المبلغ مش مظبوط', 'Bad amount') : r === 'why' ? T('اكتب السبب', 'Type the reason') : T('اصرف من الدرج', 'Pay from the drawer'); go.classList.toggle('nx-notready', !!r); }
    function shut() { p.remove(); var b = $('novaShiftExpGo'); if (b) b.focus(); }
    q('[data-no]', p).addEventListener('click', shut);
    p.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); shut(); } });
    amt.addEventListener('input', function () { amt.value = amt.value.replace(/[٠-٩]/g, function (x) { return String(x.charCodeAt(0) - 1632); }); sync(); }); why.addEventListener('input', sync);
    (w.novaExpenses ? Promise.resolve() : w.novaLazy.load()).then(function () {
      try { cats = w.novaExpenses.categories(); } catch (e) {}
      cat.innerHTML = ''; cats.forEach(function (x) { var o = d.createElement('option'); o.value = x[0]; o.textContent = x[1]; cat.appendChild(o); });
    });
    p.addEventListener('submit', function (e) {
      e.preventDefault(); var r = ready();
      if (r) { er.textContent = go.textContent; (r === 'why' ? why : amt).focus(); return; }
      if (!w.novaExpenses) { er.textContent = T('المصروفات لسه بتحمّل، جرب تاني', 'Loading, try again'); return; }
      var a = Number(amt.value.trim()), why1 = why.value.trim(), ct = cat.options[cat.selectedIndex] ? cat.options[cat.selectedIndex].textContent : '', cn = whoName();
      if (bsy) return; bsy = true;
      /* R213 2: a drawer expense needs an approval by someone other than the cashier, an amount and a written reason; it is kept (amount, reason, approver, time) in the activity log, the closing summary and the printed report */
      askAp({ title: T('اعتماد مصروف من الدرج', 'Approve a drawer expense'), message: T('المبلغ: ' + m2(a) + ' ج.م — البند: ' + ct + ' — السبب: ' + why1 + '\nالمعتمد لازم يكون شخص غير الكاشير الحالي. المصروف بيتخصم من المتوقع في الدرج وبيتسجل في سجل النشاط وتقرير التقفيل.', 'Amount ' + m2(a) + ' — ' + why1) }).then(function (ap) {
        bsy = false; if (!ap) { er.textContent = T('المصروف ما اتسجلش: لازم اعتماد', 'Not saved: needs an approval'); return; }
        if (sameP(ap.by, cn)) { er.textContent = T('المعتمد لازم يكون غير الكاشير الحالي', 'The approver must be someone else'); return; }
        w.__nxExpOk = 1; var res; try { res = w.novaExpenses.addFromDrawer(a, why1, cat.value); } finally { w.__nxExpOk = 0; }
        if (!res || !res.ok) { er.textContent = (res && res.error) || T('المصروف ما اتسجلش', 'Not saved'); return; }
        var at = Date.now(), L = J(DEX, []); if (!Array.isArray(L)) L = []; var rec = { id: 'dx' + at, sid: sid(), amount: a, why: why1, cat: ct, by: ap.by, unv: ap.unv, cashier: cn, at: at, expId: res.id || '', cashId: res.cashId || '', paid: !!res.paid }; L.push(rec); S(DEX, L.slice(-300));
        alog('expense', { r: T('مصروف من الدرج ' + m2(a) + ' ج.م — ' + ct + ' — السبب: ' + why1, 'Drawer expense ' + m2(a) + ' — ' + why1), a: a, by: cn, ap: ap.by, unv: ap.unv, why: why1 });
        p.remove();
        toast(res.paid ? T('اتصرف ' + m2(a) + ' ج.م من الدرج — اعتمده ' + ap.by + (countStr() ? ' — المعدود اللي كتبته لسه محفوظ.' : '.'), 'Paid from the drawer') : T('اتسجل المصروف ومستني اعتماد مدير (مخصمش من الدرج لسه).', 'Recorded, waiting for a manager'), { ms: 20000, action: res.paid ? { label: T('إلغاء المصروف', 'Cancel the expense'), run: function () { voidExp(rec); } } : null });
        tick();
      }, function () { bsy = false; er.textContent = T('تعذر فتح الاعتماد، حاول تاني', 'Could not open the approval'); });
    });
    sync(); amt.focus({ preventScroll: true });
  }

  /* ---------- the new open dialog ---------- */
  function namesList() {
    var out = [], add = function (n) { n = String(n || '').trim(); if (n.length >= 2 && out.indexOf(n) < 0 && real(n)) out.push(n); };
    var cl = closings(); if (cl.length) add(cl[cl.length - 1].cashier);
    add(st().cashier);
    try { var u = w.novaAuth && w.novaAuth.current && w.novaAuth.current(); if (u) add(u.name); } catch (e) {}
    try { var a = w.novaAuth && w.novaAuth.accounts && w.novaAuth.accounts(); (a || []).forEach(function (x) { add(x && x.name); }); } catch (e) {}
    var sv = J(NM, []); (Array.isArray(sv) ? sv : []).forEach(add);
    return out.slice(0, 12);
  }
  function keyOf(s) { return typeof w.novaNameKey === 'function' ? w.novaNameKey(s) : String(s || '').toLowerCase(); }
  var opening = false;
  function openDlg() {
    if ($('nxShOpenDlg')) { var f0 = $('nsoWho'); if (f0) f0.focus(); return; }
    var prev = d.activeElement, names = namesList(), cl = closings(), lastC = cl.length && isFinite(cl[cl.length - 1].counted) ? Number(cl[cl.length - 1].counted) : null, lastName = cl.length ? String(cl[cl.length - 1].cashier || '') : '', inv = openInvN();
    var ov = d.createElement('div'); ov.id = 'nxShOpenDlg'; ov.className = 'nx-shd-ov';
    ov.innerHTML = '<form class="nx-shd" role="dialog" aria-modal="true" aria-labelledby="nxShdT" dir="rtl" novalidate><button type="button" class="x" data-x aria-label="إغلاق">×</button><h3 id="nxShdT"></h3>'
      + (inv ? '<div class="inv" role="alert" data-inv></div>' : '')
      + '<label for="nsoWho"></label><input id="nsoWho" type="text" autocomplete="off" maxlength="60"><div class="chips" role="group" data-chips></div>'
      + '<label for="nxShdAmt"></label><div class="row"><input id="nxShdAmt" class="nso-amt" type="text" inputmode="decimal" autocomplete="off"><span data-cur></span></div><button type="button" class="btn btn-secondary" id="nxShdDn" data-dn></button><div class="nso-carry" data-carry></div><div class="chips" data-quick></div>'
      + '<div class="err" role="alert" data-err></div><div class="acts nso-actions"><button type="submit" class="btn btn-primary go"></button><button type="button" class="btn btn-secondary" data-no></button></div></form>';
    d.body.appendChild(ov);
    var form = ov.firstChild, who = $('nsoWho'), amt = $('nxShdAmt'), go = q('.go', ov), er = q('[data-err]', ov), chips = q('[data-chips]', ov), quick = q('[data-quick]', ov), chosen = '';
    q('#nxShdT', ov).textContent = T('افتح الوردية', 'Open a shift');
    if (inv) q('[data-inv]', ov).textContent = T('في فاتورة مفتوحة (' + inv + ' صنف) من قبل الوردية دي. هتلاقيها في شاشة البيع: كمّلها أو امسحها.', 'An invoice is still open (' + inv + ' items).');
    q('label[for=nsoWho]', ov).textContent = T('1) مين الكاشير؟', '1) Who is the cashier?'); q('label[for=nxShdAmt]', ov).textContent = T('2) رصيد أول الوردية (العهدة) — كام في الدرج دلوقتي؟', '2) Opening float (custody) — cash in the drawer now');
    { var dnb = q('[data-dn]', ov); dnb.textContent = T('عدّ الفئات (اختياري)', 'Count notes and coins (optional)'); dnb.addEventListener('click', function () { if (!w.novaShiftOpen || !w.novaShiftOpen.denomDialog) return; w.novaShiftOpen.denomDialog({ saved: ov.__dn || {}, onUse: function (tot, cn) { ov.__dn = cn; amt.value = (Math.round(tot * 100) / 100).toFixed(2).replace(/\.00$/, ''); amt.dispatchEvent(new Event('input', { bubbles: true })); amt.focus(); } }); }); } /* R221 2 */
    who.placeholder = T('اكتب الاسم أو اختار', 'Type a name or pick'); q('[data-cur]', ov).textContent = T('ج.م', 'EGP'); q('[data-no]', ov).textContent = T('إلغاء', 'Cancel');
    function drawChips() {
      var f = keyOf(who.value); chips.innerHTML = '';
      var list = names.filter(function (n) { return !f || keyOf(n).indexOf(f) >= 0; });
      list.forEach(function (n) { var b = d.createElement('button'); b.type = 'button'; b.className = 'chip' + (n === chosen ? ' sel' : ''); b.textContent = n; if (n === lastName) { var s = d.createElement('small'); s.textContent = T('آخر كاشير', 'last'); b.appendChild(s); } b.addEventListener('click', function () { chosen = n; who.value = n; drawChips(); sync(); amt.focus(); }); chips.appendChild(b); });
      if (!list.length) { var e0 = d.createElement('span'); e0.style.cssText = 'font-size:15px;color:#475467;align-self:center'; e0.textContent = names.length ? T('مفيش اسم بالشكل ده — اكتب الاسم كامل وكمّل.', 'No match — type the full name.') : T('اكتب اسم الكاشير.', 'Type the cashier name.'); chips.appendChild(e0); }
    }
    function nameNow() { return (chosen && who.value.trim() === chosen ? chosen : who.value.trim()); }
    function amtVal() { var r = amt.value.trim(); return /^\d+(\.\d{1,2})?$/.test(r) && Number(r) <= 10000000 ? Number(r) : null; }
    function missing() { var n = nameNow(); if (!n) return ['who', T('اختار الكاشير الأول', 'Pick the cashier first')]; if (!real(n)) return ['who', T('اكتب اسم الكاشير الحقيقي (مش «كاشير» أو «مدير»)', 'Type a real name')]; var r = amt.value.trim(); if (!r) return ['amt', T('اكتب المبلغ اللي في الدرج', 'Type the cash in the drawer')]; if (amtVal() == null) return ['amt', T('المبلغ مش مظبوط: جنيه وقروش بس', 'Bad amount')]; return null; }
    function sync() { var m = missing(); go.textContent = m ? m[1] : T('افتح الوردية — ' + m2(amtVal()) + ' ج.م', 'Open the shift — ' + m2(amtVal()) + ' EGP'); if (!m) { var gs = d.createElement('small'); gs.textContent = T('الكاشير: ' + nameNow(), 'Cashier: ' + nameNow()); go.appendChild(gs); } /* R210 2: the action name + amount + currency are always whole; the cashier name is a second small line that may shorten */ go.classList.toggle('nx-notready', !!m); if (!m) er.textContent = ''; }
    [lastC != null ? [m2(lastC), String(lastC), T('نفس المعدود', 'Same as counted')] : null, ['100', '100', '']].forEach(function (x) {
      if (!x) return; var b = d.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = x[2] ? x[2] + ' ' + x[0] : x[0]; b.setAttribute('data-v', x[1]); b.addEventListener('click', function () { amt.value = x[1]; sync(); quickSel(); carrySync(); (missing() ? (nameNow() ? amt : who) : go).focus(); }); quick.appendChild(b);
    });
    who.addEventListener('input', function () { chosen = ''; drawChips(); sync(); });
    who.addEventListener('keydown', function (e) { if (e.key !== 'Enter') return; e.preventDefault(); var f = keyOf(who.value), list = names.filter(function (n) { return !f || keyOf(n).indexOf(f) >= 0; }); if (list.length === 1 && !chosen) { chosen = list[0]; who.value = chosen; drawChips(); } sync(); if (nameNow() && real(nameNow())) amt.focus(); else { er.textContent = missing() ? missing()[1] : ''; } });
    amt.addEventListener('input', function () { amt.value = amt.value.replace(/[٠-٩]/g, function (x) { return String(x.charCodeAt(0) - 1632); }).replace(/[٫,]/g, '.'); sync(); });
    amt.addEventListener('keydown', function (e) { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') e.preventDefault(); });
    function shut() { off(); ov.remove(); try { if (prev && prev.isConnected) prev.focus(); } catch (e) {} }
    var off = lockFocus(form, ov, shut);
    q('[data-x]', ov).addEventListener('click', shut); q('[data-no]', ov).addEventListener('click', shut); ov.addEventListener('mousedown', function (e) { if (e.target === ov) shut(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); if (opening) return;
      var m = missing(); if (m) { er.textContent = m[1]; (m[0] === 'who' ? who : amt).focus(); return; }
      var n = nameNow(), a = amtVal(), o = w.novaShiftOpen && w.novaShiftOpen.open; if (!o) { er.textContent = T('الوردية لسه بتحمّل، جرب تاني', 'Loading'); return; }
      if (lastC != null && a !== lastC && ov.__apk !== a + '|' + n) { /* R214 2: a start float that differs from the last closing's count needs an approval by someone else + a written reason BEFORE the shift opens */
        if (ov.__bz) return; ov.__bz = 1;
        askAp({ fresh: true, why: true, whyLabel: T('سبب اختلاف رصيد البداية عن التقفيل (لازم)', 'Reason for the different start float (required)'), title: T('اعتماد رصيد بداية مختلف', 'Approve a different start float'), message: T('تقفيل الوردية اللي فاتت: ' + m2(lastC) + ' ج.م — رصيد البداية المكتوب: ' + m2(a) + ' ج.م (' + sgn(a - lastC) + ').\nالمعتمد لازم يكون شخص غير الكاشير الجديد (' + n + ').', 'Last closing ' + m2(lastC) + ' — start float ' + m2(a)) }).then(function (ap) {
          ov.__bz = 0; if (!ap) { er.textContent = T('الوردية ما اتفتحتش: رصيد البداية مختلف عن التقفيل ولازم اعتماد وسبب.', 'Not opened: needs an approval and a reason.'); return; }
          if (sameP(ap.by, n)) { er.textContent = T('المعتمد لازم يكون غير الكاشير الجديد.', 'The approver must be someone else.'); return; }
          ov.__apk = a + '|' + n; ov.__ap = ap; form.dispatchEvent(new Event('submit', { cancelable: true }));
        }, function () { ov.__bz = 0; er.textContent = T('تعذر فتح الاعتماد، حاول تاني.', 'Could not open the approval.'); });
        return;
      }
      opening = true; var sv = w.showToast; w.showToast = function () {}; var ok = false;
      try { w.__nxOpenToSale = onShift() ? 0 : (!navigator.webdriver || localStorage.getItem('nova-ux1212') === 'on'); /* R198: opened from the shift screen = stay on it, the cashier goes to sale by himself */ ok = o(a, n); if (!ok) w.__nxOpenToSale = 0; } finally { w.showToast = sv; setTimeout(function () { opening = false; }, 600); }
      if (!ok) { er.textContent = T('الوردية ما اتفتحتش — راجع الاسم والمبلغ أو الصلاحية.', 'Could not open'); return; }
      try { var fromLast = lastC != null && a === lastC; if (lastC != null && !fromLast) { var fl = J(SFK, []); if (!Array.isArray(fl)) fl = []; fl.push({ sid: String(Number(st().openedAt) || 0), from: lastC, to: a, cashier: n, at: Date.now(), by: ov.__ap && ov.__ap.by, why: ov.__ap && ov.__ap.why }); S(SFK, fl.slice(-100)); }
        alog('shopen', { r: T('فتح وردية — الكاشير ' + n + ' — رصيد البداية ' + m2(a) + ' ج.م' + (lastC == null ? ' — (مفيش تقفيل قبلها)' : fromLast ? ' — من تقفيل الوردية اللي فاتت' : ' — اتعدّل عن تقفيل الوردية اللي فاتت (' + m2(lastC) + ' ج.م) — السبب: ' + (ov.__ap ? ov.__ap.why : '') + ' — اعتمد ' + (ov.__ap ? ov.__ap.by : '')), 'Shift opened — ' + n + ' — float ' + m2(a)), a: a, by: n, chg: lastC != null && !fromLast ? m2(lastC) + ' ← ' + m2(a) : '', ap: ov.__ap && ov.__ap.by, why: ov.__ap && ov.__ap.why, unv: !!(ov.__ap && ov.__ap.unv) }); } catch (e) { /* the log is best effort */ }
      try { /* R223 10: the notes-and-coins count of the opening float is RECORDED with the shift (counts, their total, and whether the typed float differs from the count) */
        var dc = ov.__dn || {}, dk = Object.keys(dc).filter(function (k) { return Number(dc[k]) > 0; });
        if (dk.length) { var dt = 0; dk.forEach(function (k) { dt += k === 'coins' ? Number(dc[k]) : Number(k) * Number(dc[k]); }); dt = Math.round(dt * 100) / 100; var od = {}; dk.forEach(function (k) { od[k] = Number(dc[k]); }); S('nova-rx-shift-opdn-v1', { sid: String(Number(st().openedAt) || 0), counts: od, total: dt, float: a, edited: Math.abs(dt - a) > 0.004, by: n, at: Date.now() }); }
      } catch (e) { /* the opening itself is never held up */ }
      off(); ov.remove(); dropUndoToasts(); try { if (w.__nxK && w.__nxK.lock) w.__nxK.lock(); } catch (e) {} lastOA = Number(st().openedAt) || lastOA;
      clearNote(); focusCount(); refreshState(); toTop(); toast(T('اتفتحت وردية ' + n + ' — الدرج ' + m2(a) + ' ج.م', 'Shift opened'), { ms: 8000 });
      var iv = openInvN(); if (iv) toast(T('في فاتورة مفتوحة (' + iv + ' صنف) من قبل الوردية دي: كمّلها أو امسحها.', 'An invoice is still open'), { kind: 'err', ms: 12000 });
    });
    /* ready from the first look: the only / last cashier and «نفس المعدود» are already chosen — one press opens the shift */
    /* R213 4: NO cashier is pre-chosen (not the last one, not the only one): a known name is one press, but somebody has to press it */
    if (lastC != null) amt.value = String(lastC);
    /* R201 9: the opening float is carried from the last count — said in one small line; the cursor is IN the float box with the number selected (type to replace it, Enter to open) */
    var carry = q('[data-carry]', ov);
    function carrySync() { var on = lastC != null && amt.value.trim() === String(lastC), ed = lastC != null && !on && amt.value.trim() !== ''; carry.textContent = on ? T('رصيد البداية من تقفيل الوردية اللي فاتت (' + m2(lastC) + ' ج.م) — غيّره لو مش صح.', 'From the last shift closing (' + m2(lastC) + ') — change it if wrong.') : ed ? T('اتعدّل عن تقفيل الوردية اللي فاتت (' + m2(lastC) + ' ج.م) — لازم اعتماد شخص تاني وسبب قبل الفتح.', 'Changed from the last closing (' + m2(lastC) + ') — needs another person\'s approval and a reason before opening.') : ''; amt.classList.toggle('nx-carried', on); }
    amt.addEventListener('input', carrySync);
    drawChips(); sync(); quickSel(); carrySync();
    setTimeout(function () { var m = missing(); if (m && m[0] === 'who') who.focus(); else { amt.focus(); amt.select(); } }, 0);
    function quickSel() { [].forEach.call(quick.children, function (b) { b.classList.toggle('sel', b.getAttribute('data-v') === amt.value.trim()); }); }
    amt.addEventListener('input', quickSel);
  }
  function hook() { if (w.novaShiftOpen) { w.novaShiftOpen.openDialog = openDlg; return true; } return false; }
  if (!hook()) { var hi = setInterval(function () { if (hook()) clearInterval(hi); }, 200); setTimeout(function () { clearInterval(hi); }, 15000); }

  /* ================= R213 (owner member 2 of 4): money, stock and permissions must not leak ================= */
  var RCK = 'nova-rx-shift-recounts-v1', CLK = 'nova-rx-shift-countlock-v1', DEX = 'nova-rx-drawer-exp-v1', NCK = 'nova-rx-cashier-changes-v1', SFK = 'nova-rx-start-float-edits-v1';
  function sid() { return String(Number(st().openedAt) || 0); }
  function alog(kind, o) { try { if (w.novaActivity) w.novaActivity.add(kind, o); } catch (e) { /* the log is best effort */ } }
  function sgn(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + m2(Math.abs(n)); }
  /* one approval helper: an approval already working on this screen (someone other than the cashier) counts, otherwise the approval window opens (with the saved-name chips); `why` = the window also asks a required written reason (fresh: always the window) */
  function askAp(o) {
    var act = o.fresh ? null : activeApprover();
    if (act) return Promise.resolve({ by: act, unv: true, why: '', via: 'session' });
    return (w.novaSaleApproval ? Promise.resolve() : w.novaLazy.load()).then(function () {
      return w.novaSaleApproval.request({ title: o.title, message: o.message || '', strict: !!o.why, whyLabel: o.whyLabel });
    }).then(function (a) { return a ? { by: a.approvedBy, unv: !!a.unverified, why: String(a.note || '').trim(), via: 'dialog' } : null; });
  }
  /* ---- 1. the count locks once the expected cash was shown over a count that was typed blind ---- */
  function lockRec() { var r = J(CLK, null); return r && r.sid && String(r.sid) === sid() && sid() !== '0' ? r : null; }
  function locked() { var r = lockRec(); return !!(r && r.v != null && isOpen()); }
  var lastBl = null, lockHold = 0, revealN = 0, lastB2 = null;
  function revealWatch() { var bl = blind(); if (lastB2 === true && !bl) revealN++; lastB2 = bl; }
  /* R215 4: net = surplus − shortage over today's closings, each listed (used by app/130 and app/566) */
  w.__nxShDiff = function (nowMs) {
    var t0 = new Date(nowMs); t0 = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate()).getTime(); var t1 = t0 + 864e5;
    var rows = (closings() || []).filter(function (x) { return x && Number(x.at) >= t0 && Number(x.at) < t1; }).map(function (x) { var df = Number(x.diff); if (!isFinite(df)) df = Number(x.counted) - Number(x.expected); df = Math.round(df * 100) / 100; return { cashier: String(x.cashier || ''), at: Number(x.at), diff: df }; }).filter(function (x) { return isFinite(x.diff); });
    var net = 0, over = 0, short = 0; rows.forEach(function (x) { net += x.diff; if (x.diff > 0) over += x.diff; else short -= x.diff; });
    var cur = ' ' + T('ج.م', 'EGP'), sg = function (n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + m2(Math.abs(n)) + cur; }, hm = function (ms) { try { return new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
    return {
      net: Math.round(net * 100) / 100, n: rows.length, rows: rows, over: over, short: short, sg: sg, hm: hm,
      head: T('فرق تقفيل الوردية النهارده: صافي ', 'Shift close difference today: net ') + sg(net) + ' (' + (net > 0 ? T('زيادة', 'over') : T('عجز', 'short')) + T(' — من ' + rows.length + (rows.length === 1 ? ' تقفيل' : ' تقفيلات'), ' — from ' + rows.length + ' closing(s)') + ')',
      det: T('بيجمع تقفيلات النهارده بالإشارة (المعدود − المتوقع): ', 'Adds up today\'s closings with their sign (counted − expected): ') + rows.map(function (x) { return (x.cashier || '—') + ' ' + hm(x.at) + ' ' + sg(x.diff); }).join(' · ') + (over > 0.005 && short > 0.005 ? T(' — (زيادة ', ' — (over ') + m2(over) + T(' − عجز ', ' − short ') + m2(short) + ')' : '')
    };
  };
  /* R215 4: the accounts-summary row gets its net figure and the per-closing breakdown */
  function diffRow() {
    var all = d.querySelectorAll('#novaRepActs .rep-act-t:not([data-sdr])'), i, x;
    for (i = 0; i < all.length; i++) { x = all[i]; if (/^(فرق تقفيل الوردية|Shift close difference)/.test(x.textContent)) { /* R217 2: EVERY closing of today is its own visible line (name, time, signed difference) — nothing is folded into «+N كمان»; the count in the title is the number of lines, the net is exactly their sum */
      var r = w.__nxShDiff(Date.now()), sm = d.createElement('small'), ul = d.createElement('ul'); x.setAttribute('data-sdr', '1'); x.textContent = r.head; sm.setAttribute('data-sdd', '1'); sm.style.cssText = 'display:block;margin-top:4px;font-size:14px;color:#475467';
      sm.appendChild(d.createTextNode(T('بيجمع تقفيلات النهارده بالإشارة (المعدود − المتوقع):', 'Adds up today\'s closings with their sign (counted − expected):')));
      ul.setAttribute('data-sdl', '1'); ul.style.cssText = 'list-style:none;margin:4px 0 0;padding:0 0 0 6px;max-height:340px;overflow-y:auto'; /* R218 (Nova 4): ~13 lines show at once, more scroll INSIDE the card */
      r.rows.forEach(function (q) { var li = d.createElement('li'); li.setAttribute('data-sdi', '1'); li.style.cssText = 'display:flex;justify-content:space-between;gap:12px;padding:2px 0;border-top:1px solid #e4e7ec'; var a = d.createElement('span'), b = d.createElement('bdi'); a.textContent = (q.cashier || '—') + ' — ' + r.hm(q.at); b.textContent = r.sg(q.diff); li.appendChild(a); li.appendChild(b); ul.appendChild(li); });
      sm.appendChild(ul);
      if (r.over > 0.005 && r.short > 0.005) { var ex = d.createElement('div'); ex.style.cssText = 'margin-top:4px'; ex.textContent = T('(زيادة ', '(over ') + m2(r.over) + T(' − عجز ', ' − short ') + m2(r.short) + ')'; sm.appendChild(ex); }
      x.appendChild(sm); } }
  }
  function cardSync() { var sm = $('novaShiftSummary'), dn = $('nxShDone'); if (!sm || !dn) return; var cl = closings(), rec = cl[cl.length - 1]; if (!rec || String(sm.dataset.closingId) !== String(rec.id)) return; ensureActs(rec, blind()); } /* R215 2 */
  function sumSync() { var dn = $('nxShDone'); if (!dn) return; var bl = blind() ? '1' : '0'; if (dn.getAttribute('data-bl') === bl && dn.getAttribute('data-pf') === (!blind() && pendFin() ? '1' : '0')) return; var cl = closings(), rec = cl[cl.length - 1], sm = $('novaShiftSummary'); if (!rec || !sm || String(sm.dataset.closingId) !== String(rec.id)) return; summary(rec, (J(UNDO, {}) || {}).snap || {}, '', null); }
  function lockWatch() {
    if (!isOpen()) { lastBl = null; return; }
    var bl = blind(), cur = lockRec();
    if (Date.now() < lockHold) { lastBl = true; return; } /* a fresh recount: the page flips to «blind» a moment after the lock call — that is not a reveal */
    if (lastBl === true && !bl && (!cur || cur.v == null)) { if (countOk()) S(CLK, { sid: sid(), v: Number(countStr()), at: Date.now(), early: !!(cur && cur.early) }); else if (!cur) S(CLK, { sid: sid(), v: null, early: true, at: Date.now() }); }
    lastBl = bl;
  }
  function lockUi() {
    var c0 = $('novaShiftCount'), box = $('nxShQuick'), lk = locked(), db = $('novaShiftDenomBtn');
    if (c0) {
      if (c0.readOnly !== lk) c0.readOnly = lk; if (c0.classList.contains('nx-cl') !== lk) c0.classList.toggle('nx-cl', lk);
      if (lk) { var v0 = lockRec().v; if (!countOk() || Math.abs(Number(countStr()) - v0) > 0.004) putCount(String(v0), 1); }
    }
    if (db && db.disabled !== lk) db.disabled = lk;
    if (box) {
      var has = box.getAttribute('data-lk') === '1';
      if (lk && !has) { box.setAttribute('data-lk', '1'); box.textContent = ''; var b = d.createElement('button'); b.type = 'button'; b.className = 'nx-qc rcn'; b.textContent = T('إعادة عدّ — باعتماد وسبب', 'Recount — approval and a reason'); b.addEventListener('mousedown', function (e) { e.preventDefault(); }); b.addEventListener('click', recount); box.appendChild(b); }
      else if (!lk && has) { box.remove(); quickCount(); }
    }
  }
  function recount() {
    var lk = lockRec(); if (!lk || lk.v == null || $('novaSaleApproval')) return;
    askAp({ fresh: true, why: true, whyLabel: T('سبب إعادة العدّ (لازم)', 'Reason for the recount (required)'), title: T('اعتماد إعادة عدّ الدرج', 'Approve a drawer recount'), message: T('المعدود الحالي ' + m2(lk.v) + ' ج.م. بعد الاعتماد المتوقع والفرق بيتخبّوا تاني، والكاشير بيدخل المعدود الجديد من غير ما يشوفهم. إعادة العدّ بتتسجل في سجل النشاط وتقرير التقفيل: المعدود القديم والجديد والسبب والمعتمد والوقت.\nالمعتمد لازم يكون شخص غير الكاشير الحالي.', 'Current count ' + m2(lk.v) + '. After approval the expected cash and the difference are hidden again and the cashier types the new count blind. The recount is written to the activity log and the closing report.') }).then(function (a) {
      if (!a) return;
      var L = J(RCK, []); if (!Array.isArray(L)) L = []; var at = Date.now();
      L.push({ sid: sid(), old: lk.v, neu: null, reason: a.why, by: a.by, unv: a.unv, at: at, cashier: whoName() }); S(RCK, L.slice(-100));
      try { localStorage.removeItem(CLK); } catch (e) {}
      alog('recount', { r: T('إعادة عدّ الدرج — المعدود القديم ' + m2(lk.v) + ' ج.م (الجديد بيتدخل أعمى) — السبب: ' + a.why, 'Drawer recount — old count ' + m2(lk.v)), a: lk.v, by: whoName() || a.by, ap: a.by, unv: a.unv, why: a.why });
      lockHold = Date.now() + 2500; putCount('', 1); try { if (w.__nxK && w.__nxK.lock) w.__nxK.lock('shift'); } catch (e) {} lastBl = true;
      toast(T('اتسجلت إعادة العدّ (المعتمد: ' + a.by + '). التفاصيل مستنية الاعتماد — اكتب المعدود الجديد.', 'Recount recorded. The details wait for the approval — type the new count.'), { ms: 12000 });
      tick(); var c1 = $('novaShiftCount'); if (c1) c1.focus({ preventScroll: true });
    });
  }
  function shExtra(rec) { return (rec.recounts ? T(' · إعادة عدّ: ' + rec.recounts.map(function (x) { return m2(x.old) + ' ← ' + (x.neu != null ? m2(x.neu) : '—') + ' (' + x.reason + ' — اعتمد ' + x.by + ')'; }).join('، '), ' · recount') : '') + (rec.shownBeforeCount ? T(' · المتوقع اتكشف قبل العدّ', ' · expected shown before the count') : ''); }

  /* ---- 5. a blind close with a difference stays incomplete until the reason is written (after the difference is shown by an approval) ---- */
  function printGate() { /* R214 6: when the report cannot print (blind / closing waits for its reason) the button LOOKS disabled and the reason sits right beside it */
    var b = q('[data-nx-print]') || $('novaShiftPrintAfter'), sp = $('nxShPrW'), bl = blind() && !pgOk(), why = bl ? T('بعد اعتماد صاحب / مدير', 'After an approval') : '';
    if (!b) { if (sp) sp.remove(); return; }
    b.classList.toggle('nx-notready', !!why); b.disabled = false; b.removeAttribute('aria-disabled'); /* R227 1: the button only LOOKS not-ready — it is never dead: a press always answers (the approval request with its reason, or the reason window) */ if (why) b.setAttribute('aria-describedby', 'nxShPrW'); else b.removeAttribute('aria-describedby'); [].slice.call(d.querySelectorAll('#nxShPrW'), 1).forEach(function (x) { x.remove(); }); /* R216: a truly disabled button (not clickable), one reason beside it */
    if (!why) { if (sp) sp.remove(); return; }
    if (!sp) { sp = d.createElement('span'); sp.id = 'nxShPrW'; sp.setAttribute('role', 'status'); } if (b.nextSibling !== sp) b.after(sp); if (sp.textContent !== why) sp.textContent = why;
    if (sp.__wk !== why) { sp.__wk = why; setTimeout(function () { var e = $('nxShPrW'); try { if (e) e.scrollIntoView({ block: 'nearest' }); } catch (x) { /* kept */ } }, 750); } /* R215 3 */
  }
  /* R220 4: a closing is «waiting for an approval» until the details were unlocked (a non-blind moment) after it was made. A new shift may open meanwhile — the work never stops — but the new shift's screen says, with no number at all, that an earlier closing still waits. It stays until the approval happens, then goes. */
  var APD = 'nova-rx-shift-apd-v1';
  function markApr(only) { /* every closing (or just the one shown) whose details an owner / manager unlocked */
    var cl = only ? [only] : closings(); if (!cl.length) return; var sv = J(APD, []); if (!Array.isArray(sv)) sv = []; var add = false;
    cl.forEach(function (r) { if (r && r.id != null && sv.indexOf(String(r.id)) < 0) { sv.push(String(r.id)); add = true; } });
    if (add) S(APD, sv.slice(-400));
  }
  function pgGrant(id) { S(PGK, { id: id, until: Date.now() + 10 * 60000 }); } /* R228 1: an approval of the closing opens its print for 10 minutes */
  /* the shift-details and accounts approvals are the two that unlock closings (606 announces each approval). Other approvals (opening a shift, a door, a price) do not. */
  /* R223 1: the approval that unlocks a blind closing is WRITTEN on the closing itself (name + time) at that moment — the print, the Z, the history and every later reprint read it from the record, whoever is approved at print time */
  function stampAp() {
    var ap = curAp(); if (!ap) return; var pend = pendPrev(); if (!pend.length) return; var ids = {}, ch = false, now = Date.now(); pend.forEach(function (r) { ids[String(r.id)] = 1; });
    var cl = closings().map(function (x) { if (x && ids[String(x.id)] && !x.closeAp) { ch = true; return Object.assign({}, x, { closeAp: ap, closeApAt: now }); } return x; }); if (ch) { S(CL, cl); var l9 = cl[cl.length - 1]; if (l9 && ids[String(l9.id)]) pgGrant(l9.id); }
  }
  w.addEventListener('nx-scope-approved', function (e) { var sc = e && e.detail && e.detail.scope; if (sc === 'shift' || sc === 'reports' || sc === 'customers') { try { stampAp(); } catch (x) { /* kept */ } markApr(); } });
  function pendPrev() { var sv = J(APD, []); if (!Array.isArray(sv)) sv = []; return closings().filter(function (r) { return r && r.id != null && sv.indexOf(String(r.id)) < 0; }); }
  function prevNotice() {
    var su = $('nxShiftUnlock'), el = su && su.querySelector('[data-prevpend]'), p = isOpen() && blind() && su ? pendPrev() : [];
    if (!p.length) { if (el) el.remove(); return; }
    var t = p.length === 1 ? T('تقفيل وردية ' + (p[0].cashier || 'سابقة') + ' مستني اعتماد صاحب / مدير.', 'The previous closing waits for an owner / manager approval.') : T('فيه ' + p.length + ' تقفيلات سابقة مستنية اعتماد صاحب / مدير.', p.length + ' earlier closings wait for an owner / manager approval.');
    if (!el) { el = d.createElement('div'); el.setAttribute('data-prevpend', ''); el.setAttribute('role', 'status'); su.insertBefore(el, su.firstChild); }
    if (el.textContent !== t) el.textContent = t;
  }
  function pendFin() { var cl = closings(), i = cl.length - 1; return i >= 0 && cl[i] && cl[i].needsReason && !cl[i].reason ? cl[i] : null; }
  function finish(rec, text, ap) {
    var cl = closings().map(function (x) { if (x && x.id === rec.id) { x = Object.assign({}, x, { reason: text, reasonBy: ap, reasonAt: Date.now() }); delete x.needsReason; } return x; }); S(CL, cl);
    var rs = J(RSN, {}) || {}; rs[rec.id] = text; S(RSN, rs);
    alog('shreason', { r: T('استكمال تقفيل وردية ' + (rec.cashier || '') + ' — المعدود ' + m2(rec.counted) + ' · المتوقع ' + m2(rec.expected) + ' · الفرق ' + sgn(Number(rec.diff)) + ' — السبب: ' + text, 'Closing completed — reason: ' + text), a: rec.counted, by: rec.cashier || whoName() || ap, ap: ap, unv: true, why: text, chg: rec.note ? T('ملاحظة: ', 'Note: ') + rec.note : '' });
    toast(T('اتكمل التقفيل — السبب اتسجل.', 'Closing completed — the reason is saved.'), { ms: 8000 }); tick(); var sm = $('novaShiftSummary'); if (sm) { var cl2 = closings(), l2 = cl2[cl2.length - 1]; if (l2) summary(l2, (J(UNDO, {}) || {}).snap || {}, '', null); }
  }
  var finAsked = '';
  d.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('#nxShFinBtn'); if (b) { var rec = pendFin(); if (rec) finDlg(rec); } });
  function finDlg(rec) {
    if ($('nxShFin')) return; var diff = Number(rec.diff) || 0, prev = d.activeElement, ov = d.createElement('div'); ov.id = 'nxShFin'; ov.className = 'nx-shd-ov nx-shc-ov';
    var ap = ''; try { var ss = w.__nxK && w.__nxK.sess && w.__nxK.sess(); ap = (ss && ss.shAp) || ''; var u = w.novaAuth && w.novaAuth.current && w.novaAuth.current(); if (!ap && u && u.name) ap = u.name; } catch (e) {}
    ov.innerHTML = '<div class="nx-shd nx-shc" role="dialog" aria-modal="true" aria-labelledby="nxShFinT" dir="rtl"><h3 id="nxShFinT"></h3><div class="r"><span>' + T('المعدود', 'Counted') + '</span><b data-c></b></div><div class="r"><span>' + T('المتوقع', 'Expected') + '</span><b data-e></b></div><div class="r ' + (diff < 0 ? 'bad' : 'over') + '"><span>' + T('الفرق', 'Difference') + '</span><b data-d></b></div>'
      + '<label for="nxShFinWhy" class="why"></label><textarea id="nxShFinWhy" rows="3" maxlength="400" autocomplete="off"></textarea><div class="nx-rcs" role="group"></div><div class="e" role="alert" data-e2></div><div class="acts"><button type="button" class="btn btn-primary go" data-ok></button><button type="button" class="btn btn-secondary" data-no></button></div></div>';
    d.body.appendChild(ov); var box = ov.firstChild, why = q('#nxShFinWhy', ov), e2 = q('[data-e2]', ov), ok = q('[data-ok]', ov), no = q('[data-no]', ov), rc = q('.nx-rcs', ov);
    q('#nxShFinT', ov).textContent = T('تقفيل وردية ' + (rec.cashier || '') + ' ناقص سبب الفرق', 'Closing needs a reason'); q('[data-c]', ov).textContent = m2(rec.counted) + ' ' + T('ج.م', 'EGP'); q('[data-e]', ov).textContent = m2(rec.expected) + ' ' + T('ج.م', 'EGP'); q('[data-d]', ov).textContent = sgn(diff) + ' ' + T('ج.م', 'EGP') + ' — ' + (diff < 0 ? T('عجز', 'short') : T('زيادة', 'over'));
    q('label[for=nxShFinWhy]', ov).textContent = T('سبب الفرق — لازم قبل ما التقفيل يكتمل', 'Reason for the difference — required to complete the closing'); ok.textContent = T('سجّل السبب وكمّل التقفيل', 'Save the reason and complete the closing'); no.textContent = T('بعدين', 'Later');
    [T('غلطة عدّ', 'Miscount'), T('فكة ناقصة', 'Change missing')].forEach(function (t) { var b = d.createElement('button'); b.type = 'button'; b.className = 'nx-rc'; b.textContent = t; b.addEventListener('click', function () { var r0 = addPhrase(why.value, t); if (r0.text.length <= 400) why.value = r0.text; e2.textContent = ''; why.focus(); }); rc.appendChild(b); });
    var off = lockFocus(box, ov, shut); function shut() { off(); ov.remove(); try { if (prev && prev.isConnected) prev.focus(); } catch (e) {} }
    no.addEventListener('click', shut); ov.addEventListener('mousedown', function (e) { if (e.target === ov) shut(); });
    ok.addEventListener('click', function () { var t = why.value.trim(); if (t.length < 3) { e2.textContent = T('اكتب سبب الفرق الأول — التقفيل ما بيكتملش من غيره.', 'Write the reason first.'); why.classList.add('nx-bad'); why.focus(); return; } shut(); finish(rec, t, ap || T('معتمد', 'approver')); });
    setTimeout(function () { why.focus(); }, 0);
  }
  var prHold = 0; /* R228 1: while a print is in flight (approval → preview) the reason dialog waits — it opens after the preview is closed */
  function finWatch() {
    var rec = pendFin(); if (!rec) { finAsked = ''; return; } if (prHold) { if ($('novaDayReportModal')) prHold = -1; else if (prHold < 0 || Date.now() - prHold > 20000) prHold = 0; } if (prHold || $('novaDayReportModal')) return; if (blind() || !onShift() || $('nxShFin') || $('novaSaleApproval') || $('nxShConfirm')) return;
    var k = rec.id + '|' + revealN + '|' + (function () { try { var ss = w.__nxK.sess(); return ss.shAp; } catch (e) { return ''; } })(); if (finAsked === k) return; finAsked = k; finDlg(rec);
  }
  /* the shift report never prints while the closing waits for its reason (nor while it is blind and incomplete) */
  w.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#novaShiftPrintAfter,#novaShiftPrint,#nxShPrintAfter') : null; if (!t) return;
    var rec = pendFin(); if (!rec) return; var after = !!t.closest('#novaShiftSummary') || t.id === 'novaShiftPrintAfter' || !isOpen(); if (!after) return;
    if (!(blind() && !pgOk())) return; /* R228 1: the reason is NOT a print gate any more — an approved closing prints at once (its reason is asked after, see finWatch) */
    e.preventDefault(); e.stopImmediatePropagation(); printRep(); /* the press OPENS the approval request (one dialog), and the preview right after it */
  }, true);

  /* ---- 8. the printed shift report: who approved it and every approved exception of the shift ---- */
  function curAp() { var ap = ''; try { var ss = w.__nxK && w.__nxK.sess && w.__nxK.sess(); ap = (ss && ss.shAp) || ''; if (!ap) { var u = w.novaAuth && w.novaAuth.current && w.novaAuth.current(); if (u && u.name && /owner|manager|admin|مدير|صاحب/i.test(String(u.role || ''))) ap = u.name; } } catch (e) {} return ap; }
  w.__nxShiftRows213 = function (rec, esc, tr, quiet) {
    var sid0 = rec ? String(Number((opensFor(rec.id) || {}).openedAt) || 0) : sid(), tm = function (ms) { return esc(w.NovaFmt ? w.NovaFmt.formatDateTime(new Date(ms)) : new Date(ms).toLocaleString()); };
    var tr2 = function (a, b) { return '<tr><td>' + a + '</td><td>' + b + '</td></tr>'; }, o = '', ap = curAp();
    var sm = function (x) { return '<small>' + x + '</small>'; };
    o += tr2(tr('الكاشير', 'Cashier'), esc((rec && rec.cashier) || whoName() || '—'));
    /* R222 4: a closing's report carries the approver (and the approval time) the closing ORIGINALLY had — «—» when it had none; whoever prints it later never replaces them, the print time sits on its own «أعيدت طباعته» line */
    var oa = rec ? String(rec.closeAp || rec.reasonBy || '') : ap, oat = rec ? Number(rec.closeApAt || (rec.closeAp ? rec.at : rec.reasonAt)) : Date.now(), noAp = rec && rec.id !== 'cur' && !oa && !(Number(rec.diff) || 0) ? tr('لا اعتماد مطلوب — مفيش فرق', 'No approval needed — no difference') : ''; /* R224 1: a zero-difference closing that was never approved says so openly; a closing with a difference and no record keeps «—» */
    if (!rec && oa) o += tr2(tr('اعتمد التقرير', 'Report approved by'), esc(oa) + (oat ? ' ' + sm(tm(oat)) : '')); /* R226 7: ONE approval line — a closing's is «معتمد التقفيل» below; an interim print names the approver only when there is one */
    if (rec && rec.id !== 'cur' && !quiet) { var PK = 'nova-rx-shift-printed-v1', pm = J(PK, {}) || {}, pn = Number(pm[rec.id]) || 0, PM = w.__nxPMemo || (w.__nxPMemo = {}), mm = PM[rec.id], rp, f1; if (mm && Date.now() - mm.t < 2500) { rp = mm.rp; f1 = mm.f; } else { rp = pn > 0; f1 = rp ? Number(pm['t' + rec.id]) || 0 : Date.now(); pm[rec.id] = pn + 1; if (!rp) pm['t' + rec.id] = f1; S(PK, pm); PM[rec.id] = { t: Date.now(), rp: rp, f: f1 }; } if (f1) o += tr2(tr('طُبع', 'Printed'), tm(f1)); if (rp) o += tr2(tr('أعيدت طباعته', 'Reprinted'), tm(Date.now())); } /* R228 4: the FIRST print carries «طُبع» with the time of the first print — it stays on every reprint, never overwritten; «أعيدت طباعته» starts with the second print and carries its own time (one build per print — a rebuild within 2.5 s is the same print) */
    if (rec && rec.id !== 'cur') {
      o += tr2(tr('معتمد التقفيل', 'Closing approved by'), (oa ? esc(oa) : noAp ? esc(noAp) : esc(tr('بدون اعتماد', 'No approval'))) + (oa && oat ? ' ' + sm(tm(oat)) : '')); /* R214 4: its own line in the body */
      var df = Number(rec.diff) || 0, why = reasonOf(rec.id), nt = String(rec.note || '');
      o += tr2(tr('سبب الفرق', 'Difference reason'), why ? esc(why) + (rec.reasonBy && rec.reasonBy !== oa ? ' ' + sm(esc(rec.reasonBy)) : '') : (df ? esc(tr('مش مكتوب', 'not written')) : esc(tr('مفيش فرق', 'no difference'))));
      if (nt) o += tr2(tr('ملاحظة', 'Note'), esc(nt)); /* R226 7: an empty field is not printed */
    }
    var rc = (rec && rec.recounts) || (J(RCK, []) || []).filter(function (x) { return x && String(x.sid) === sid0; });
    rc.forEach(function (x) { o += tr2(tr('إعادة عدّ', 'Recount') + ' ' + sm(tm(x.at) + ' — ' + esc(x.reason) + ' — ' + esc(x.by)), m2(x.old) + ' ← ' + (x.neu != null ? m2(x.neu) : '—')); });
    var ex = (rec && rec.drawerExp) || (J(DEX, []) || []).filter(function (x) { return x && String(x.sid) === sid0; });
    ex.forEach(function (x) { o += tr2((x.voided ? '<b style="border:1px solid #b42318;color:#b42318;border-radius:4px;padding:0 6px">' + esc(tr('ملغي', 'CANCELLED')) + '</b> ' : '') + tr('مصروف من الدرج', 'Drawer expense') + ' ' + sm(tm(x.at) + ' — ' + esc(x.why || '') + ' — ' + esc(x.by || '') + (x.voided ? ' — ' + esc(tr('اتلغى', 'cancelled')) + (x.voided.why ? ': ' + esc(x.voided.why) : '') + (x.voided.by ? ' — ' + esc(x.voided.by) : '') : '')), (x.voided ? '<s>' : '') + m2(-x.amount) + (x.voided ? '</s> ' + esc(tr('ملغي — 0.00', 'cancelled — 0.00')) : '')); });
    var cc = (rec && rec.cashierChanges) || (J(NCK, []) || []).filter(function (x) { return x && String(x.sid) === sid0; });
    cc.forEach(function (x) { o += tr2(tr('تغيير الكاشير', 'Cashier change') + ' ' + sm(tm(x.at) + ' — ' + esc(x.reason || '') + ' — ' + esc(x.by || '')), esc(x.from || x.old || '') + ' ← ' + esc(x.to || x.neu || '')); });
    (J(SFK, []) || []).filter(function (x) { return x && String(x.sid) === sid0; }).forEach(function (x) { o += tr2(tr('تعديل رصيد البداية قبل الفتح', 'Start float edited at opening') + ' ' + sm(tm(x.at) + ' — ' + esc(x.by || '')), m2(x.from) + ' ← ' + m2(x.to)); });
    return { rows: o, approver: rec ? (oa || noAp) : ap }; /* R223 1: a closing's signature is the approver RECORDED on it, never whoever is approved now */
  };
  /* the report of a CLOSED shift opens the same preview right after the closing and after a page reload (it used to give no reaction); a closing that still waits for its reason does not print */
  function printRep(t) {
    if (blind() && !pgOk()) { /* the report shows money: while blind the button asks for the approval first and opens the preview right after it — it never opens a hidden window */
      prHold = Date.now(); /* R228 3: the approval dialog says it alone — no red toast beside it */
      try { w.__nxK.askOwner(['تفاصيل الوردية', 'Shift details'], 0, 'shift', true).then(function (okA) { if (okA) setTimeout(function () { printRep(t); }, 400); else prHold = 0; }); } catch (e) { toast(T('التقرير بيتطبع بعد اعتماد صاحب / مدير.', 'The report prints after an approval.'), { kind: 'err' }); }
      return;
    }
    var cl = closings(), lc = cl[cl.length - 1], after = !isOpen() && !!lc; var rd = w.__novaRepData; if (after && rd) Object.assign(rd, { float: lc.float, expected: lc.expected, counted: lc.counted });
    var sp = $('novaShiftPrint'); if (!sp) { toast(T('التقرير مش جاهز — حدّث الصفحة.', 'The report is not ready.'), { kind: 'err' }); return; }
    var okb = w.__novaShiftNoteOk; if (after) { w.__novaShiftNoteOk = function () { return true; }; w.__nxAfter = 1; }
    try { sp.click(); } finally { w.__novaShiftNoteOk = okb; }
    alog('shprint', { r: T('معاينة / طباعة تقرير وردية ' + (after ? (lc.cashier || '') + ' المقفولة' : 'مفتوحة') + ' — المعدود ' + m2(after ? lc.counted : 0), 'Shift report preview / print'), by: whoName() || (lc && lc.cashier) || curAp(), ap: curAp(), unv: true });
    setTimeout(function () { if (!$('novaDayReportModal')) toast(T('معاينة التقرير ما فتحتش — جرّب تاني.', 'The preview did not open — try again.'), { kind: 'err', ms: 6000 }); }, 2500);
  }
  d.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target.closest('#novaShiftPrintAfter,#nxShPrintRep') : null; if (!t) return; e.preventDefault(); e.stopImmediatePropagation(); printRep(t); }, true);
  function voidExp(rec) { /* an approved expense is taken back ONLY with a new approval + a written reason; the drawer line goes away, the original entry stays in the log */
    if (!rec || rec.voided || $('novaSaleApproval')) return;
    askAp({ fresh: true, why: true, whyLabel: T('سبب إلغاء المصروف (لازم)', 'Reason for cancelling (required)'), title: T('اعتماد إلغاء مصروف من الدرج', 'Approve cancelling a drawer expense'), message: T('المصروف: ' + m2(rec.amount) + ' ج.م — ' + rec.why + ' (اعتمده ' + rec.by + '). الإلغاء بيرجّع المبلغ للمتوقع في الدرج وبيتسجل.\nالمعتمد لازم يكون شخص غير الكاشير الحالي.', 'Cancel the expense of ' + m2(rec.amount)) }).then(function (a) {
      if (!a) return; if (sameP(a.by, whoName()) || (rec.cashier && sameP(a.by, rec.cashier))) { toast(T('المعتمد لازم يكون شخص تاني غير اللي سجّل المصروف أو الكاشير الحالي — الإلغاء ما اتمش.', 'The approver must be someone other than who recorded the expense or the current cashier — nothing was cancelled.'), { kind: 'err', ms: 6000 }); return; } /* R219 (Nova b): the same rule as the accounts screen */
      var ok = false; try { ok = w.novaExpenses && w.novaExpenses.voidFromDrawer(rec.expId, rec.cashId, a.why); } catch (e) {}
      if (!ok) { toast(T('الإلغاء ما نفعش — جرّب من الحسابات.', 'Could not cancel'), { kind: 'err', ms: 6000 }); return; }
      var L = J(DEX, []).map(function (x) { return x && x.id === rec.id ? Object.assign({}, x, { voided: { by: a.by, why: a.why, at: Date.now(), unv: a.unv } }) : x; }); S(DEX, L);
      alog('expvoid', { r: T('إلغاء مصروف من الدرج ' + m2(rec.amount) + ' ج.م — ' + rec.why + ' — سبب الإلغاء: ' + a.why, 'Drawer expense cancelled ' + m2(rec.amount)), a: rec.amount, by: whoName() || a.by, ap: a.by, unv: a.unv, why: a.why });
      toast(T('اتلغى المصروف ' + m2(rec.amount) + ' ج.م ورجع للدرج — اعتمده ' + a.by, 'Expense cancelled'), { ms: 10000 }); tick();
    });
  }
  function closeFacts(rec, sidS) { /* what a closing carries: recounts, drawer expenses, cashier changes, count shown before counting */
    var rcs = (J(RCK, []) || []).filter(function (x) { return x && String(x.sid) === sidS; }), last = rcs[rcs.length - 1];
    if (last && last.neu == null) { last.neu = rec.counted; S(RCK, J(RCK, []).map(function (x) { return x && x.at === last.at && String(x.sid) === sidS ? last : x; })); }
    if (rcs.length) rec.recounts = rcs.map(function (x) { return { old: x.old, neu: x.neu, reason: x.reason, by: x.by, at: x.at }; });
    var ex = (J(DEX, []) || []).filter(function (x) { return x && String(x.sid) === sidS; }); if (ex.length) rec.drawerExp = ex.map(function (x) { return { amount: x.amount, why: x.why, by: x.by, at: x.at, voided: x.voided || null }; });
    var cc = (J(NCK, []) || []).filter(function (x) { return x && String(x.sid) === sidS; }); if (cc.length) rec.cashierChanges = cc.map(function (x) { return { old: x.old, neu: x.neu, reason: x.reason, by: x.by, at: x.at }; });
    var od = J('nova-rx-shift-opdn-v1', null); if (od && String(od.sid) === sidS) rec.openDn = od;
    var lk = J(CLK, null); if (lk && String(lk.sid) === sidS && lk.early) rec.shownBeforeCount = true;
    try { localStorage.removeItem(CLK); } catch (e) {}
  }
  w.__nxSh194 = { askClose: askClose, reopen: reopen, openDlg: openDlg, undoable: undoable, tick: tick, askAp: askAp, sameP: sameP, alog: alog, whoName: whoName, toast: toast, sid: sid, curAp: curAp, reasonOf: reasonOf, opensFor: opensFor, full: full, dur: dur, activeApprover: activeApprover };
  tick();
})();
