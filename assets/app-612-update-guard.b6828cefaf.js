(function () {
'use strict';
var w=window,d=document;
if (w.parent!==w||w.__nxGuard) return;w.__nxGuard=1;
var en=function () {try {return localStorage.getItem('nova-rx-language')==='en';} catch (e) {return false;}};
var T=function (a,e) {return en()?e:a;};
var E=function (s) {return String(s==null?'':s).replace(/[&<>"']/g,function (c) {return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
function ask() {
var s=[].map.call(d.querySelectorAll('script[src*="app-605-"]'),function (x) {return x.src;});
return w.fetch('/index.html?nxv=' + Date.now(),{cache:'no-store'}).then(function (r) {return r.ok?r.text():null;}).then(function (h) {
var m=h&&h.match(/\/assets\/app-605-[^"']+/);return m&&s.length?(s.indexOf(location.origin + m[0]) >=0?'':m[0]):null;
},function () {return null;});
}
function idle() {
try {
if ((w.novaCartItems?w.novaCartItems():[]).length) return false;
var q=d.getElementById('mainSearchInput');if (q&&String(q.value||'').trim()) return false;
var k=w.__nxK,ss=k&&k.sess&&k.sess();if (ss&&ss.open&&!ss.mgr&&/^(reports|customers|invoices|products|tools)$/.test(ss.scope)) return false;
var ds=d.querySelectorAll('[role="dialog"],[aria-modal="true"],.nova-ic-dialog');
for (var i=0;i < ds.length;i++) {
var x=ds[i];if (!x.getClientRects().length||w.getComputedStyle(x).visibility==='hidden') continue;
if (x.id==='novaSaleApproval') {var u=d.getElementById('novaSaUser');if (!u||!String(u.value||'').trim()) continue;}
return false;
}
} catch (e) {return false;}
return true;
}
var prep=null,prepSig='',isReady=false;
function prepare(sig) {
if (prep&&prepSig===sig) return prep;prepSig=sig;isReady=false;
prep=new Promise(function (res) {
var ok=function () {isReady=true;res(true);},sw=null;
try {sw=w.navigator.serviceWorker;} catch (e) {}
if (!sw||!sw.getRegistration) return ok();
sw.getRegistration().then(function (r) {
if (!r) return ok();
return r.update().then(null,function () {}).then(function () {
var nw=r.installing||r.waiting;if (!nw||nw.state==='activated') return ok();
nw.addEventListener('statechange',function () {if (nw.state==='activated'||nw.state==='redundant') ok();});
});
}).then(null,ok);
});
return prep;
}
function status() {
var s2=d.querySelector('#nxOldBuild [data-nx-st]');if (!s2) return;
s2.textContent=isReady?T('النسخة الجديدة جاهزة','the new build is ready'):T('بتتجهّز في الخلفية — الشاشة شغّالة عادي','getting ready in the background — the screen keeps working');
}
function press() {
var go=function () {apply();};
if (isReady||!prep) return go();
var t=setTimeout(go,8000);prep.then(function () {clearTimeout(t);go();});
}
function apply() {
var go=function () {try {w.location.reload();} catch (e) {}};
if (isReady) return go();
try {if (w.caches&&w.caches.keys) {w.caches.keys().then(function (ks) {return Promise.all(ks.filter(function (k) {return k.indexOf('nova-rx-shell-')===0;}).map(function (k) {return w.caches.delete(k);}));}).then(go,go);return;}} catch (e) {}
go();
}
function mark(on) {
var b=d.getElementById('nxBuild');if (!b) return;
if (on) {
if (!b.hasAttribute('data-nx-was')) b.setAttribute('data-nx-was',b.textContent);
b.classList.add('nx-stale');b.setAttribute('role','button');b.setAttribute('tabindex','0');b.removeAttribute('aria-hidden');
b.textContent=b.getAttribute('data-nx-was') + ' — ' + T('قديمة ⟳','old ⟳');b.onclick=function () {press();};
} else if (b.hasAttribute('data-nx-was')) {
b.textContent=b.getAttribute('data-nx-was');b.removeAttribute('data-nx-was');b.classList.remove('nx-stale');b.removeAttribute('role');b.removeAttribute('tabindex');b.setAttribute('aria-hidden','true');b.onclick=null;
}
}
function bar(sig) {
mark(true);
var b=d.getElementById('nxOldBuild');if (b) return;b=d.createElement('div');b.id='nxOldBuild';b.setAttribute('role','alert');b.setAttribute('data-nx-sig',sig);b.dir=en()?'ltr':'rtl';
var cur=d.documentElement.getAttribute('data-nx-build')||'';
b.innerHTML='<span><b>⚠ ' + T('الشاشة دي شغالة على نسخة أقدم','This screen is on an older build') + '</b>' + (cur?' <bdi dir="ltr">(' + E(cur) + ')</bdi>':'') + ' — <span data-nx-st></span></span><button type="button" data-nx-oldgo>' + T('حدّث الآن','Update now') + '</button>';
b.querySelector('button').addEventListener('click',function (e) {e.currentTarget.disabled=true;e.currentTarget.textContent='…';press();});
(d.body||d.documentElement).appendChild(b);status();
}
function clear() {var o=d.getElementById('nxOldBuild');if (o) o.remove();mark(false);}
var busy=0;
function check(sure) {
if (busy) return;busy=1;
ask().then(function (a) {
if (a===null) {busy=0;return;}
if (!a) {clear();busy=0;return;}
bar(a);prepare(a).then(status);
var settle=function (ok2) {
busy=0;if (!ok2) return;
prepare(a).then(function () {
status();
var done='';try {done=sessionStorage.getItem('nx-upd-auto')||'';} catch (e) {}
if (idle()&&done!==a) {try {sessionStorage.setItem('nx-upd-auto',a);} catch (e) {} apply();}
});
};
if (sure) {settle(true);return;}
setTimeout(function () {ask().then(function (b2) {if (b2===null) {busy=0;return;} if (!b2) {clear();busy=0;return;} settle(b2===a);});},1500);
});
}
w.__nxGuardCheck=check;
var css=d.createElement('style');css.id='nxGuardCss';
css.textContent='#nxOldBuild{position:fixed;top:56px;left:50%;transform:translateX(-50%);z-index:2147483600;box-sizing:border-box;width:min(640px,94vw);min-height:56px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 14px;border:2px solid #b45309;border-radius:12px;background:#fff7e6;color:#4a2c00;font:700 15px Cairo,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.28)}'
+ '#nxOldBuild button{flex:none;min-height:44px;min-width:44px;padding:0 18px;border:0;border-radius:10px;background:#b45309;color:#fff;font:800 15px Cairo,sans-serif;cursor:pointer}'
+ 'body:has(#nxOldBuild) #novaUpdBar{display:none!important}'
+ 'html body #nxBuild.nx-stale{pointer-events:auto;cursor:pointer;background:#b42318!important;color:#fff!important;border-color:#b42318!important;min-height:32px}';
(d.head||d.documentElement).appendChild(css);
setTimeout(function () {check(false);},50);
setInterval(function () {check(false);},60 * 1000);
d.addEventListener('visibilitychange',function () {if (d.visibilityState==='visible') check(false);});
w.addEventListener('online',function () {check(false);});
try {
var sw=navigator.serviceWorker;
if (sw) {
sw.addEventListener('message',function (e) {if (e&&e.data&&e.data.type==='nx-sw-activated') check(true);});
sw.addEventListener('controllerchange',function () {setTimeout(function () {check(false);},300);});
}
} catch (e) {}
})();
