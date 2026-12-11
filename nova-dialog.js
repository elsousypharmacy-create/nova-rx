/* NOVA question box for pages outside the main app (the purchases page). The main app has the same box in app/595-feedback.js
   (built from the app's modal parts); this one carries its own look so it matches without the app's CSS. Same contract:
   novaDialog.confirm(text, {title, ok, cancel, danger}) -> Promise<true|false>. Same keys: Enter answers with the focused button
   (the main one at first, «رجوع» when danger), Esc, ✕ or a click outside is «no», Tab stays inside, no other key reaches the page. */
(function () {
  'use strict';
  if (window.novaDialog && typeof window.novaDialog.confirm === 'function') return;
  var openDlg = null;
  function isEn() { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } }
  function style() {
    if (document.getElementById('novaDlgCss')) return;
    var s = document.createElement('style');
    s.id = 'novaDlgCss';
    s.textContent =
      '#novaDlg{position:fixed;inset:0;z-index:2147483200;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,.55);font-family:Cairo,Tahoma,Arial,sans-serif}' +
      '#novaDlg .nvd-card{width:calc(100% - 32px);max-width:440px;background:#fff;color:#111827;border-radius:14px;box-shadow:0 20px 50px rgba(0,0,0,.35);overflow:hidden;text-align:start}' +
      '#novaDlg .nvd-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;border-bottom:1px solid #e5e7eb}' +
      '#novaDlg .nvd-head h3{margin:0;font-size:16px;font-weight:700;color:#111827}' +
      '#novaDlg #novaDlgClose{width:36px;height:36px;border:0;border-radius:10px;background:transparent;color:#4b5563;font-size:16px;cursor:pointer}' +
      '#novaDlg #novaDlgClose:hover{background:#f3f4f6}' +
      '#novaDlg .nvd-body{padding:18px}' +
      '#novaDlg #novaDlgText{margin:0;white-space:pre-line;line-height:1.7;font-size:15px;color:#1f2937}' +
      '#novaDlg .nvd-foot{display:flex;gap:8px;justify-content:flex-end;padding:12px 18px;border-top:1px solid #e5e7eb;background:#f9fafb}' +
      '#novaDlg .nvd-foot button{min-height:44px;min-width:96px;padding:0 18px;border-radius:10px;font:inherit;font-size:15px;font-weight:700;cursor:pointer}' +
      '#novaDlg #novaDlgCancel{background:#fff;border:1px solid #d1d5db;color:#111827}' +
      '#novaDlg #novaDlgOk{background:#15803d;border:1px solid #15803d;color:#fff}' +
      '#novaDlg #novaDlgOk:hover{background:#166534}' +
      '#novaDlg #novaDlgOk.nvd-danger{background:#e5484d;border-color:#e5484d}' +
      '#novaDlg button:focus-visible{outline:3px solid #76b8d5;outline-offset:2px}';
    (document.head || document.documentElement).appendChild(s);
  }
  // a page's own modal <dialog> sits in the browser's top layer and makes the rest of the page dead to clicks: the box goes inside it
  function host() { var m; try { m = document.querySelectorAll('dialog:modal'); } catch (e) { m = document.querySelectorAll('dialog[open]'); } return m.length ? m[m.length - 1] : document.body; }
  function confirmBox(message, opts) {
    opts = opts || {};
    if (!document.body) return Promise.resolve(false);
    style();
    if (openDlg) openDlg.done(false);
    var en = isEn(), prev = document.activeElement;
    var bd = document.createElement('div'); bd.id = 'novaDlg'; bd.dir = en ? 'ltr' : 'rtl';
    var card = document.createElement('div'); card.className = 'nvd-card';
    card.setAttribute('role', 'alertdialog'); card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', 'novaDlgTitle'); card.setAttribute('aria-describedby', 'novaDlgText');
    var head = document.createElement('div'); head.className = 'nvd-head';
    var h = document.createElement('h3'); h.id = 'novaDlgTitle'; h.textContent = opts.title || (en ? 'Confirm' : 'تأكيد');
    var x = document.createElement('button'); x.type = 'button'; x.id = 'novaDlgClose'; x.setAttribute('aria-label', en ? 'Close' : 'إغلاق'); x.textContent = '✕';
    head.appendChild(h); head.appendChild(x);
    var body = document.createElement('div'); body.className = 'nvd-body';
    var p = document.createElement('p'); p.id = 'novaDlgText'; p.dir = 'auto'; p.textContent = String(message == null ? '' : message);
    body.appendChild(p);
    var foot = document.createElement('div'); foot.className = 'nvd-foot';
    var no = document.createElement('button'); no.type = 'button'; no.id = 'novaDlgCancel'; no.textContent = opts.cancel || (en ? 'Back' : 'رجوع');
    var yes = document.createElement('button'); yes.type = 'button'; yes.id = 'novaDlgOk'; yes.textContent = opts.ok || (en ? 'Confirm' : 'تأكيد');
    if (opts.danger) yes.className = 'nvd-danger';
    foot.appendChild(no); foot.appendChild(yes);
    card.appendChild(head); card.appendChild(body); card.appendChild(foot); bd.appendChild(card);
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
        if (e.key === 'Enter') { e.preventDefault(); var a = document.activeElement; done(!(a === no || a === x)); return; }
        if (e.key === 'Tab') {
          e.preventDefault();
          var order = [yes, no, x], i = order.indexOf(document.activeElement);
          order[(i + (e.shiftKey ? order.length - 1 : 1) + order.length) % order.length].focus();
          return;
        }
        if (e.key === ' ' && [yes, no, x].indexOf(document.activeElement) >= 0) return;
        e.preventDefault();
      }
      yes.addEventListener('click', function () { done(true); });
      no.addEventListener('click', function () { done(false); });
      x.addEventListener('click', function () { done(false); });
      bd.addEventListener('mousedown', function (e) { if (e.target === bd) done(false); });
      window.addEventListener('keydown', onKey, true);
      host().appendChild(bd);
      openDlg = { el: bd, done: done };
      (opts.danger ? no : yes).focus();
    });
  }
  window.novaDialog = { confirm: confirmBox };
})();
