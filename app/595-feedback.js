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
      '#toastContainer .toast span{white-space:pre-line}';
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
})();
