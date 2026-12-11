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
