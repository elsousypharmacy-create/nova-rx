/* PHASE7 polish (11 Dec 2026): one way to tell the person something.
   About forty places call window.novaToast or window.showToast «if it exists», and nothing defined either, so their
   «saved», «not allowed» and «could not» messages never showed. This defines both, on the app's own toast strip
   (#toastContainer, .toast, themed by the base and skin CSS): newest at the bottom, at most three, each gone after a few
   seconds (errors stay a little longer), never blocking a click (the strip has pointer-events:none).
   window.alert is the browser's own box (grey, English buttons, outside the app's look). The only callers left are the
   permission checks in auth-ui.js («not allowed», «sign in first»), which return right after it, so alert becomes an
   error toast with the same words. Lazy: runs a few seconds after start or when a back-office page opens; until then
   the old behaviour stays. */
(function () {
  'use strict';
  if (window.__novaFeedback) return;
  window.__novaFeedback = 1;

  var MAX = 3;
  function style() {
    if (document.getElementById('novaFeedbackCss')) return;
    var s = document.createElement('style');
    s.id = 'novaFeedbackCss';
    s.textContent = '#toastContainer .toast.error{border-color:#e5484d!important}' +
      '#toastContainer .toast.success{border-color:#30a46c!important}' +
      '#toastContainer .toast span{white-space:pre-line}' +
      // the question box: the skin paints modal titles for the dark payment header, so the words are set here
      'html body #novaDlg .modal-header h3:not(#ux0#ux1#ux2#ux3#ux4#ux5#ux6){display:block!important;margin:0!important;font-size:16px!important;font-weight:700!important;color:#111827!important}' +
      'html body #novaDlg #novaDlgText:not(#ux0#ux1#ux2#ux3#ux4#ux5#ux6){color:#1f2937!important;font-size:15px!important;opacity:1!important}' +
      'html body #novaDlg .modal-header:not(#ux0#ux1#ux2#ux3#ux4#ux5#ux6){display:flex!important;align-items:center!important;justify-content:space-between!important;gap:12px}';
    document.head.appendChild(s);
  }
  function box() {
    var c = document.getElementById('toastContainer');
    if (!c) { c = document.createElement('div'); c.id = 'toastContainer'; c.className = 'toast-container'; document.body.appendChild(c); }
    return c;
  }
  function kind(t) {
    t = String(t || '').toLowerCase();
    if (t === 'error' || t === 'err' || t === 'danger' || t === 'warning' || t === 'warn') return 'error';
    if (t === 'success' || t === 'ok') return 'success';
    return '';
  }
  function toast(msg, type) {
    var text = String(msg == null ? '' : msg).trim();
    if (!text || !document.body) return null;
    style();
    var c = box(), k = kind(type);
    // the same words twice in a row (a double click) show once, with a fresh timer
    var last = c.lastElementChild;
    if (last && last.dataset && last.dataset.msg === text) { clearTimeout(last._t); last._t = setTimeout(function () { last.remove(); }, k === 'error' ? 5000 : 3500); return last; }
    var el = document.createElement('div');
    el.className = 'toast' + (k ? ' ' + k : '');
    el.setAttribute('role', k === 'error' ? 'alert' : 'status');
    el.dataset.msg = text;
    var sp = document.createElement('span'); sp.dir = 'auto'; sp.textContent = text; el.appendChild(sp);
    c.appendChild(el);
    while (c.children.length > MAX) c.firstElementChild.remove();
    el._t = setTimeout(function () { el.remove(); }, k === 'error' ? 5000 : 3500);
    return el;
  }

  window.novaToast = toast;
  if (typeof window.showToast !== 'function') window.showToast = toast;
  window.alert = function (msg) { toast(msg, 'error'); };

  /* One question box for the whole app, in place of the browser's confirm (grey, English buttons, a different look per
     browser). It uses the app's own modal parts (.modal-backdrop / .modal-card / header with one ✕ / footer), so it looks
     like the payment window. novaDialog.confirm(text, {title, ok, cancel, danger}) gives a Promise of true or false.
     Keyboard: Enter answers with the focused button (the main one at first), Esc or ✕ or a click outside is «no»,
     Tab stays inside. While it is open no other key reaches the page (the sale screen's F-keys, the receiving form). */
  var openDlg = null;
  function isEn() { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } }
  // a page's own modal <dialog> sits in the browser's top layer and makes the rest of the page dead to clicks: the box goes inside it
  function host() { var m; try { m = document.querySelectorAll('dialog:modal'); } catch (e) { m = document.querySelectorAll('dialog[open]'); } return m.length ? m[m.length - 1] : document.body; }
  function confirmBox(message, opts) {
    opts = opts || {};
    if (!document.body) return Promise.resolve(false);
    style();
    if (openDlg) openDlg.done(false);
    var en = isEn();
    var prev = document.activeElement;
    var bd = document.createElement('div');
    bd.className = 'modal-backdrop active nova-dlg';
    bd.id = 'novaDlg';
    bd.style.zIndex = '2147483200';
    var card = document.createElement('div');
    card.className = 'modal-card';
    card.setAttribute('role', 'alertdialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', 'novaDlgTitle');
    card.setAttribute('aria-describedby', 'novaDlgText');
    card.style.cssText = 'width:calc(100% - 32px);max-width:440px';
    var head = document.createElement('div'); head.className = 'modal-header';
    var h = document.createElement('h3'); h.id = 'novaDlgTitle'; h.textContent = opts.title || (en ? 'Confirm' : 'تأكيد');
    var x = document.createElement('button'); x.type = 'button'; x.className = 'btn-icon-del'; x.id = 'novaDlgClose';
    x.setAttribute('aria-label', en ? 'Close' : 'إغلاق'); x.textContent = '✕';
    head.appendChild(h); head.appendChild(x);
    var body = document.createElement('div'); body.className = 'modal-body';
    var p = document.createElement('p'); p.id = 'novaDlgText'; p.dir = 'auto';
    p.style.cssText = 'margin:0;white-space:pre-line;line-height:1.7';
    p.textContent = String(message == null ? '' : message);
    body.appendChild(p);
    var foot = document.createElement('div'); foot.className = 'modal-footer';
    foot.style.cssText = 'display:flex;gap:8px;justify-content:flex-end';
    var no = document.createElement('button'); no.type = 'button'; no.className = 'btn btn-secondary'; no.id = 'novaDlgCancel';
    no.style.minHeight = '44px'; no.textContent = opts.cancel || (en ? 'Back' : 'رجوع');
    var yes = document.createElement('button'); yes.type = 'button'; yes.className = 'btn ' + (opts.danger ? 'btn-danger' : 'btn-primary'); yes.id = 'novaDlgOk';
    yes.style.minHeight = '44px'; yes.textContent = opts.ok || (en ? 'Confirm' : 'تأكيد');
    if (opts.danger) yes.style.cssText += ';background:#e5484d;border-color:#e5484d;color:#fff';
    foot.appendChild(no); foot.appendChild(yes);
    card.appendChild(head); card.appendChild(body); card.appendChild(foot);
    bd.appendChild(card);
    return new Promise(function (resolve) {
      var finished = false;
      function done(v) {
        if (finished) return;
        finished = true;
        window.removeEventListener('keydown', onKey, true);
        bd.remove();
        if (openDlg && openDlg.el === bd) openDlg = null;
        if (prev && typeof prev.focus === 'function' && document.contains(prev)) { try { prev.focus(); } catch (e) {} }
        resolve(v);
      }
      function onKey(e) {
        e.stopImmediatePropagation();
        if (e.key === 'Escape') { e.preventDefault(); done(false); return; }
        if (e.key === 'Enter') { e.preventDefault(); var a = document.activeElement; if (opts.safe) { done(a === yes); return; } /* R98: a risky question — Enter only continues when the continue button itself is focused */ if (a === no || a === x) done(false); else done(true); return; }
        if (e.key === 'Tab') {
          e.preventDefault();
          var order = [yes, no, x], i = order.indexOf(document.activeElement);
          order[(i + (e.shiftKey ? order.length - 1 : 1) + order.length) % order.length].focus();
          return;
        }
        if (e.key === ' ' && (document.activeElement === yes || document.activeElement === no || document.activeElement === x)) return;
        e.preventDefault();
      }
      yes.addEventListener('click', function () { done(true); });
      no.addEventListener('click', function () { done(false); });
      x.addEventListener('click', function () { done(false); });
      bd.addEventListener('mousedown', function (e) { if (e.target === bd) done(false); });
      window.addEventListener('keydown', onKey, true);
      host().appendChild(bd);
      openDlg = { el: bd, done: done };
      if (opts.safe) { no.className = 'btn btn-primary'; yes.className = 'btn btn-secondary'; no.setAttribute('data-default', '1'); } /* R98: the safe answer is the highlighted default */
      (opts.danger || opts.safe ? no : yes).focus();
    });
  }
  window.novaDialog = { confirm: confirmBox };
})();
