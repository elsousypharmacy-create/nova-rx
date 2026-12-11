/* NOVA Rx — PHASE1-CB server copy of this device's full backup (lazy, loaded with app/558).
   Why: the counter PC holds the pharmacy's day. If it dies, the owner restores the newest copy on another PC.
   How: the owner turns it on once with a backup password. The device makes a random 256-bit key, keeps it on this
   device, and stores it on the server only WRAPPED with that password (PBKDF2-SHA256 150k + AES-GCM). Every copy is the
   same payload as the full backup file (app/558 collectFull), encrypted with the device key (AES-256-GCM). The server
   (PUT /api/v1/device-backups) stores the sealed envelope and can never open it. The password is never stored.
   When: automatically after each shift closing and at least once a day, only while the server link is on for this
   device and signed in (app/250). A failure waits 15 minutes before the next try and never interrupts selling.
   Restore (owner): list the copies, pick one, type the backup password; the data goes through novaFullBackup.restorePayload.
   Vanilla JS, no template literals, Egyptian Arabic UI, Western digits. Exposes window.novaCloudBackup. */
(function (root) {
  'use strict';

  var STATE_KEY = 'nova-rx-cloud-backup-v1';
  var LAST_KEY = 'nova-rx-cloud-backup-last-v1';
  var CLOSINGS_KEY = 'nova-rx-shift-closings-v1';
  var ITER = 150000;
  var DAY_MS = 24 * 60 * 60 * 1000;
  var RETRY_MS = 15 * 60 * 1000;
  var TICK_MS = 60 * 1000;
  var SECTION_ID = 'novaCloudBackupSection';
  var inFlight = null;

  function fail(code, msg) { var e = new Error(msg || code); e.code = code; throw e; }
  function rd(k) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } }
  function wr(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function cry() { var c = root.crypto; if (!c || !c.subtle) fail('no-webcrypto', 'المتصفح مش بيدعم التشفير'); return c; }
  function b64(buf) { var b = new Uint8Array(buf), s = ''; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); }
  function unb64(s) { var r = atob(s), b = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) b[i] = r.charCodeAt(i); return b; }
  function rand(n) { return cry().getRandomValues(new Uint8Array(n)); }
  function aesKey(raw, usages) { return cry().subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, usages); }
  function passKey(pass, salt, iter, usages) {
    return cry().subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']).then(function (m) {
      return cry().subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' }, m, { name: 'AES-GCM', length: 256 }, false, usages);
    });
  }

  function state() { var s = rd(STATE_KEY); return s && s.deviceId && s.key && s.wrap ? s : null; }
  function last() { return rd(LAST_KEY) || {}; }
  function backend() {
    var f = root.novaBackendFlag && root.novaBackendFlag.config ? root.novaBackendFlag.config() : null;
    var tok = null; try { tok = sessionStorage.getItem('novaBackend.token'); } catch (e) {}
    return f && f.enabled && f.baseUrl && tok ? { base: f.baseUrl, token: tok } : null;
  }
  function lastClosingId() { try { var a = JSON.parse(localStorage.getItem(CLOSINGS_KEY) || '[]'); return Array.isArray(a) && a.length ? String(a[a.length - 1].id || a[a.length - 1].at || '') : ''; } catch (e) { return ''; } }

  /* Owner turns it on once. The password wraps the device key and is then forgotten. */
  function setup(pass) {
    if (typeof pass !== 'string' || pass.length < 8) return Promise.reject(Object.assign(new Error('weak-passphrase'), { code: 'weak-passphrase' }));
    var raw = rand(32), salt = rand(16), iv = rand(12);
    return passKey(pass, salt, ITER, ['encrypt']).then(function (k) {
      return cry().subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, raw);
    }).then(function (ct) {
      var prev = rd(STATE_KEY);
      var st = { v: 1, deviceId: (prev && prev.deviceId) || ('dev-' + b64(rand(9)).replace(/[+/=]/g, 'x')), key: b64(raw), setAt: new Date().toISOString(),
        wrap: { format: 'nova-rx-key-wrap', iter: ITER, salt: b64(salt), iv: b64(iv), data: b64(ct) } };
      if (!wr(STATE_KEY, st)) fail('storage', 'تعذر الحفظ على الجهاز');
      return { ok: true, deviceId: st.deviceId };
    });
  }

  function seal(st, text) {
    var iv = rand(12);
    return aesKey(unb64(st.key), ['encrypt']).then(function (k) {
      return cry().subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(text));
    }).then(function (ct) {
      return { format: 'nova-rx-cloud-backup', version: 1, deviceId: st.deviceId, createdAt: new Date().toISOString(), wrap: st.wrap, iv: b64(iv), data: b64(ct) };
    });
  }

  function open(env, pass) {
    if (!env || env.format !== 'nova-rx-cloud-backup' || env.version !== 1 || !env.wrap) return Promise.reject(Object.assign(new Error('wrong-format'), { code: 'wrong-format' }));
    var w = env.wrap;
    return passKey(pass, unb64(w.salt), w.iter, ['decrypt']).then(function (k) {
      return cry().subtle.decrypt({ name: 'AES-GCM', iv: unb64(w.iv) }, k, unb64(w.data));
    }).then(function (raw) { return aesKey(new Uint8Array(raw), ['decrypt']); }, function () { fail('bad-passphrase', 'باسورد النسخة غلط'); })
      .then(function (k) { return cry().subtle.decrypt({ name: 'AES-GCM', iv: unb64(env.iv) }, k, unb64(env.data)); })
      .then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); }, function (e) { if (e && e.code) throw e; fail('tampered', 'النسخة تالفة'); });
  }

  function loadFull() {
    if (root.novaFullBackup && root.novaFullBackup.collectFull) return Promise.resolve(root.novaFullBackup);
    var l = root.novaLazy && root.novaLazy.load ? root.novaLazy.load() : Promise.resolve();
    return Promise.resolve(l).then(function () {
      if (!root.novaFullBackup || !root.novaFullBackup.collectFull) fail('no-backup-module', 'وحدة النسخ مش جاهزة');
      return root.novaFullBackup;
    });
  }

  function api(b, method, path, body) {
    return fetch(b.base + path, { method: method, headers: { Authorization: 'Bearer ' + b.token, 'Content-Type': 'application/json' }, body: body, cache: 'no-store' })
      .then(function (r) {
        var ct = r.headers.get('content-type') || '';
        return (ct.indexOf('json') >= 0 ? r.text() : Promise.resolve('')).then(function (t) {
          var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
          if (!r.ok) { var e = new Error((j && j.message_ar) || ('HTTP ' + r.status)); e.code = (j && j.code) || ('HTTP_' + r.status); e.status = r.status; throw e; }
          return { json: j, text: t };
        });
      });
  }

  function uploadNow(reason) {
    if (inFlight) return inFlight;
    var st = state(), b = backend();
    if (!st) return Promise.resolve({ ok: false, error: 'not-set-up' });
    if (!b) return Promise.resolve({ ok: false, error: 'offline-or-signed-out' });
    var closing = lastClosingId();
    inFlight = loadFull().then(function (fb) { return fb.collectFull(); })
      .then(function (payload) { return seal(st, JSON.stringify(payload)); })
      .then(function (env) { return api(b, 'PUT', '/api/v1/device-backups', JSON.stringify(env)); })
      .then(function (res) {
        var rec = { at: new Date().toISOString(), ok: true, stamp: res.json && res.json.stamp, closing: closing, reason: reason || 'manual' };
        wr(LAST_KEY, rec); refreshSection(); return { ok: true, stamp: rec.stamp };
      }, function (e) {
        var p = last();
        wr(LAST_KEY, { at: p.at, ok: p.ok, stamp: p.stamp, closing: p.closing, failAt: new Date().toISOString(), error: (e && e.code) || 'failed' });
        refreshSection(); return { ok: false, error: (e && e.code) || 'failed' };
      })
      .then(function (r) { inFlight = null; return r; });
    return inFlight;
  }

  /* Automatic: after a shift closing that is not on the server yet, or when the newest copy is a day old. */
  function due(nowMs) {
    var st = state(); if (!st || !backend()) return null;
    var l = last(), t = Date.parse(l.at || '') || 0, f = Date.parse(l.failAt || '') || 0;
    if (f > t && nowMs - f < RETRY_MS) return null;
    var c = lastClosingId();
    if (c && c !== l.closing) return 'shift-close';
    if (!l.ok || nowMs - t >= DAY_MS) return 'daily';
    return null;
  }
  function tick() { var why = due(Date.now()); return why ? uploadNow(why) : Promise.resolve(null); }

  function list() {
    var b = backend(); if (!b) return Promise.reject(Object.assign(new Error('offline'), { code: 'offline-or-signed-out' }));
    return api(b, 'GET', '/api/v1/device-backups').then(function (r) { return (r.json && r.json.backups) || []; });
  }

  function restoreFrom(item, pass) {
    var b = backend(); if (!b) return Promise.reject(Object.assign(new Error('offline'), { code: 'offline-or-signed-out' }));
    var q = '?device=' + encodeURIComponent(item.deviceId) + '&stamp=' + encodeURIComponent(item.stamp);
    return api(b, 'GET', '/api/v1/device-backups/file' + q).then(function (r) {
      var env; try { env = JSON.parse(r.text); } catch (e) { fail('wrong-format', 'النسخة تالفة'); }
      return open(env, pass);
    }).then(function (payload) { return loadFull().then(function (fb) { return fb.restorePayload(payload); }); });
  }

  /* ---------- Settings: a section inside the full-backup card ---------- */
  function fmt(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function statusLine() {
    var st = state(), l = last();
    if (!st) return 'مش متفعلة. فعّلها مرة واحدة من جهاز الكاونتر.';
    if (!backend()) return 'متفعلة، بس الجهاز مش متوصل بالسيرفر دلوقتي. هتترفع أول ما يتوصل.' + (l.at ? ' آخر نسخة: ' + fmt(l.at) : '');
    if (l.failAt && (!l.at || l.failAt > l.at)) return 'آخر محاولة ما نجحتش (' + fmt(l.failAt) + '). هنجرب تاني لوحدنا.' + (l.at ? ' آخر نسخة ناجحة: ' + fmt(l.at) : '');
    return l.at ? 'آخر نسخة على السيرفر: ' + fmt(l.at) : 'متفعلة. أول نسخة هتترفع خلال دقيقة.';
  }
  function refreshSection() { var el = document.getElementById('ncbStatus'); if (el) el.textContent = statusLine(); }

  function btn(text, onClick) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-secondary'; b.textContent = text; b.addEventListener('click', onClick); return b; }
  function field(dlg, id, label, type) {
    var f = document.createElement('div'); f.className = 'nfb-field';
    var l = document.createElement('label'); l.setAttribute('for', id); l.textContent = label;
    var i = document.createElement('input'); i.id = id; i.type = type || 'password'; i.autocomplete = 'new-password';
    f.appendChild(l); f.appendChild(i); dlg.appendChild(f); return i;
  }
  function ui() { return root.novaFullBackup && root.novaFullBackup._ui; }

  function openSetup() {
    var U = ui(); if (!U) return;
    if (!U.checkPerm('data.export')) { U.showMessageDialog('نسخة على السيرفر', 'محتاج صلاحية المالك'); return; }
    var busy = false;
    U.openDialog({ titleId: 'ncbSetupTitle', canClose: function () { return !busy; }, render: function (dlg, close) {
      var h = document.createElement('h3'); h.id = 'ncbSetupTitle'; h.textContent = 'تفعيل النسخة على السيرفر'; dlg.appendChild(h);
      var n = document.createElement('div'); n.className = 'nfb-note';
      n.textContent = 'الجهاز هيرفع نسخة مشفرة بعد كل تقفيل وردية ومرة كل يوم. السيرفر ميقدرش يقرأها. اكتب باسورد للنسخة واحفظه في مكان آمن: من غيره محدش يقدر يفتح النسخة، ولا إحنا.';
      dlg.appendChild(n);
      var p1 = field(dlg, 'ncbPass1', 'باسورد النسخة (8 حروف على الأقل)'), p2 = field(dlg, 'ncbPass2', 'اكتبه تاني');
      var err = document.createElement('div'); err.className = 'nfb-error'; err.setAttribute('role', 'alert'); dlg.appendChild(err);
      var acts = document.createElement('div'); acts.className = 'nfb-actions';
      var ok = btn('تفعيل', function () {
        if (busy) return; err.textContent = '';
        if (p1.value.length < 8) { err.textContent = 'الباسورد لازم يكون 8 حروف على الأقل'; p1.focus(); return; }
        if (p1.value !== p2.value) { err.textContent = 'الباسورد مش متطابق'; p2.focus(); return; }
        busy = true; ok.disabled = true;
        setup(p1.value).then(function () { p1.value = ''; p2.value = ''; busy = false; close(); refreshSection(); mountSection(); tick(); },
          function (e) { busy = false; ok.disabled = false; err.textContent = (e && e.message) || 'تعذر التفعيل'; });
      });
      ok.className = 'btn btn-primary';
      acts.appendChild(btn('إلغاء', function () { if (!busy) close(); })); acts.appendChild(ok); dlg.appendChild(acts);
      setTimeout(function () { p1.focus(); }, 0);
    } });
  }

  function openRestore() {
    var U = ui(); if (!U) return;
    if (!U.checkPerm('data.import')) { U.showMessageDialog('استرجاع من السيرفر', 'محتاج صلاحية المالك'); return; }
    var busy = false;
    U.openDialog({ titleId: 'ncbRestoreTitle', canClose: function () { return !busy; }, render: function (dlg, close) {
      var h = document.createElement('h3'); h.id = 'ncbRestoreTitle'; h.textContent = 'استرجاع من النسخة اللي على السيرفر'; dlg.appendChild(h);
      var box = document.createElement('div'); box.className = 'nfb-summary'; box.id = 'ncbList'; box.textContent = 'بنجيب النسخ…'; dlg.appendChild(box);
      var warn = document.createElement('div'); warn.className = 'nfb-note nfb-danger-box';
      warn.textContent = 'الاسترجاع بيستبدل كل بيانات الجهاز ده بالنسخة اللي هتختارها.'; dlg.appendChild(warn);
      var pass = field(dlg, 'ncbRestorePass', 'باسورد النسخة'); pass.autocomplete = 'current-password';
      var err = document.createElement('div'); err.className = 'nfb-error'; err.setAttribute('role', 'alert'); dlg.appendChild(err);
      var acts = document.createElement('div'); acts.className = 'nfb-actions';
      var chosen = null;
      var go = btn('استرجاع', function () {
        if (busy || !chosen) return; err.textContent = '';
        if (!pass.value) { err.textContent = 'اكتب باسورد النسخة'; pass.focus(); return; }
        busy = true; go.disabled = true; go.textContent = 'بنسترجع…';
        restoreFrom(chosen, pass.value).then(function () { pass.value = ''; busy = false; close(); U.showMessageDialog('تم الاسترجاع', 'البيانات رجعت. الصفحة هتتحمل من جديد.'); setTimeout(function () { try { location.reload(); } catch (e) {} }, 1200); },
          function (e) {
            busy = false; go.disabled = false; go.textContent = 'استرجاع';
            err.textContent = e && e.code === 'REAUTH_REQUIRED' ? 'سجّل دخول المالك تاني وبعدين جرب' : ((e && e.message) || 'تعذر الاسترجاع');
          });
      });
      go.className = 'btn btn-primary'; go.disabled = true;
      acts.appendChild(btn('إلغاء', function () { if (!busy) close(); })); acts.appendChild(go); dlg.appendChild(acts);
      list().then(function (items) {
        box.textContent = '';
        if (!items.length) { box.textContent = 'مفيش نسخ على السيرفر لسه.'; return; }
        items.slice(0, 8).forEach(function (it, i) {
          var row = document.createElement('label'); row.style.cssText = 'display:flex;gap:8px;align-items:center;padding:4px 0;cursor:pointer';
          var r = document.createElement('input'); r.type = 'radio'; r.name = 'ncbPick'; r.value = String(i);
          r.addEventListener('change', function () { chosen = it; go.disabled = false; });
          var t = document.createElement('span'); t.textContent = fmt(it.createdAt || '') + ' · ' + Math.max(1, Math.round((it.size || 0) / 1024)) + ' KB';
          t.setAttribute('dir', 'ltr');
          row.appendChild(r); row.appendChild(t); box.appendChild(row);
          if (i === 0) { r.checked = true; chosen = it; go.disabled = false; }
        });
      }, function (e) {
        box.textContent = e && (e.code === 'DEVICE_BACKUP_FORBIDDEN' || e.status === 403) ? 'الاسترجاع للمالك بس. سجّل دخول المالك على الجهاز ده.' : (e && e.code === 'offline-or-signed-out' ? 'الجهاز مش متوصل بالسيرفر. فعّل الربط وسجّل الدخول الأول.' : 'تعذر جلب النسخ من السيرفر.');
      });
    } });
  }

  function mountSection() {
    var card = document.getElementById('novaFullBackupCard'); if (!card) return;
    var sec = document.getElementById(SECTION_ID);
    if (!sec) { sec = document.createElement('div'); sec.id = SECTION_ID; card.appendChild(sec); }
    sec.textContent = '';
    var h = document.createElement('h4'); h.textContent = 'نسخة على السيرفر'; h.style.cssText = 'margin:14px 0 4px;font-size:14px'; sec.appendChild(h);
    var s = document.createElement('div'); s.id = 'ncbStatus'; s.className = 'nfb-card-meta'; s.setAttribute('role', 'status'); s.textContent = statusLine(); sec.appendChild(s);
    var a = document.createElement('div'); a.className = 'nfb-card-actions';
    if (state()) {
      a.appendChild(btn('ارفع نسخة دلوقتي', function (ev) { var b = ev.currentTarget; b.disabled = true; uploadNow('manual').then(function () { b.disabled = false; }); }));
    } else {
      a.appendChild(btn('تفعيل', openSetup));
    }
    a.appendChild(btn('استرجاع من السيرفر', openRestore));
    sec.appendChild(a);
  }

  function watchSettings() {
    var page = document.getElementById('novaPageView');
    if (!page || page.__ncbObserved) return;
    page.__ncbObserved = true;
    mountSection();
    new MutationObserver(function () { if (!document.getElementById(SECTION_ID)) mountSection(); }).observe(page, { childList: true, subtree: true });
  }

  root.novaCloudBackup = { status: function () { return { setUp: !!state(), connected: !!backend(), last: last() }; },
    setup: setup, uploadNow: uploadNow, list: list, restoreFrom: restoreFrom, due: due, tick: tick, _seal: seal, _open: open };

  if (typeof document !== 'undefined') {
    var start = function () { watchSettings(); setTimeout(tick, 20000); setInterval(tick, TICK_MS); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }
})(typeof window !== 'undefined' ? window : this);
