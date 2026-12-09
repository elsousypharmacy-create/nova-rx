/* 604 — full screen by default (owner 2026-12-09 «يلا حطها مافتراضي»). Lazy: loaded by app/548 when idle.
   Desktop only. On by default; ⚙ → الطابعات والأجهزة → «شاشة كاملة تلقائي» turns it off for this device
   (localStorage nova-fullscreen = off). The browser only allows full screen after a tap or key, so the first
   tap/key after the app opens switches it on. Chrome/Edge: Escape is locked, so a short Esc still works inside
   the app (closes dialogs, cancels) and a long press on Esc leaves full screen. */
(function () {
  'use strict';
  if (window.__nx604) return; window.__nx604 = 1;
  var d = document, KEY = 'nova-fullscreen', done = false;
  var desk = window.matchMedia && window.matchMedia('(min-width: 1200px) and (pointer: fine)');
  function on() { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } }
  function en() { return localStorage.getItem('nova-rx-language') === 'en'; }
  function isFull() { return !!(d.fullscreenElement || d.webkitFullscreenElement); }
  function lockEsc() { try { if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).catch(function () {}); } catch (e) {} }

  function go(ev) {
    if (done || !on() || !desk || !desk.matches || isFull()) return;
    if (navigator.webdriver && localStorage.getItem(KEY) !== 'on') return; // automated tests resize the window: only when a test turns it on
    if (ev && ev.type === 'keydown' && (ev.key === 'Escape' || ev.key === 'F11')) return; // Esc never activates; F11 is the browser's own
    var el = d.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) { done = true; return; }
    done = true; // once per app open: after the user leaves full screen we do not force it back
    try {
      var p = req.call(el, { navigationUI: 'hide' });
      if (p && p.then) p.then(lockEsc, function () { done = false; }); else lockEsc();
    } catch (e) { done = false; }
  }
  d.addEventListener('pointerdown', go, true);
  d.addEventListener('keydown', go, true);
  d.addEventListener('fullscreenchange', function () { if (!isFull()) { try { navigator.keyboard && navigator.keyboard.unlock && navigator.keyboard.unlock(); } catch (e) {} } });

  /* ⚙ → الطابعات والأجهزة: a switch row at the top of the devices card */
  function rowHtml() {
    var E = en(), c = on() ? ' checked' : '';
    return '<label class="nx-fs-row" dir="' + (E ? 'ltr' : 'rtl') + '"><span class="nx-fs-txt"><b>' +
      (E ? 'Full screen automatically' : 'شاشة كاملة تلقائي') + '</b><small>' +
      (E ? 'The first tap after the app opens makes it full screen. To leave: hold Esc. This device only.'
         : 'أول ضغطة بعد فتح البرنامج تخلّي الشاشة كاملة. للخروج: اضغط مطوّل على Esc. الإعداد ده للجهاز ده بس.') +
      '</small></span><input type="checkbox" role="switch" id="nxFullscreen"' + c + '></label>';
  }
  function addRow() {
    var card = d.getElementById('novaDevicesCard');
    if (!card || d.getElementById('nxFullscreen')) return;
    var box = card.querySelector('.nova-devices-settings') || card, h = box.querySelector('h3');
    var w = d.createElement('div'); w.innerHTML = rowHtml();
    if (h && h.nextSibling) box.insertBefore(w.firstChild, h.nextSibling); else box.insertBefore(w.firstChild, box.firstChild);
  }
  var dp = window.novaDevicePrint;
  if (dp && typeof dp.devicesHtml === 'function' && !dp.__nx604) {
    var orig = dp.devicesHtml; dp.__nx604 = 1;
    dp.devicesHtml = function () { var s = orig.apply(this, arguments); setTimeout(addRow, 0); return s; };
  }
  addRow();
  d.addEventListener('change', function (e) {
    if (!e.target || e.target.id !== 'nxFullscreen') return;
    var v = e.target.checked;
    try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch (x) {}
    if (!v && isFull() && d.exitFullscreen) d.exitFullscreen().catch(function () {});
    if (v) { done = false; go(); }
  });

  var st = d.createElement('style');
  var R = 'html body #novaDevicesCard ', I = R + '#nxFullscreen';
  st.textContent = R + '.nx-fs-row{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:16px!important;min-height:56px;padding:0 0 16px!important;margin:0 0 16px!important;border-bottom:1px solid #e2e6ec;cursor:pointer;font-weight:400}' +
    R + '.nx-fs-txt{display:flex;flex-direction:column;gap:4px}' + R + '.nx-fs-txt b{font-size:15px;color:#1d1d1f}' + R + '.nx-fs-txt small{font-size:13px;color:#5b6573}' +
    I + '{appearance:none!important;-webkit-appearance:none!important;flex:none!important;width:46px!important;height:28px!important;min-height:0!important;padding:0!important;border:0!important;border-radius:14px!important;background:#c3cad3!important;position:relative;cursor:pointer;margin:0!important;box-shadow:none!important;transition:background .15s}' +
    I + '::after{content:"";position:absolute;top:3px;inset-inline-start:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25);transition:inset-inline-start .15s}' +
    I + ':checked{background:#0071a4!important}' + I + ':checked::after{inset-inline-start:21px}' + I + ':focus-visible{outline:2px solid #0071a4;outline-offset:3px}';
  d.head.appendChild(st);
})();
