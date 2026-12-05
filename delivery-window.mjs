// Shared validation for the existing invoice -> dlv job path. No storage/network.
export const DELIVERY_ZONE = 'Africa/Cairo';
const clock = new Intl.DateTimeFormat('en-GB', { timeZone: DELIVERY_ZONE, year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23' });
function parts(ms) { const p=Object.fromEntries(clock.formatToParts(new Date(ms)).map(x=>[x.type,x.value]));return [p.year,p.month,p.day,p.hour,p.minute,p.second].map(Number); }
function fail(code) { const e=new Error(code);e.code=code;throw e; }
// Reject gaps AND repeated wall times: choosing either offset silently would move the promise.
function instant(date,time) {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))fail('DLV_WINDOW_INVALID');
 const wanted=(date+'-'+time.replace(':','-')).split('-').map(Number),[y,m,d,h,min]=wanted;
 const naive=Date.UTC(y,m-1,d,h,min);const dt=new Date(naive);
 if(y<1000||!Number.isFinite(naive)||dt.getUTCFullYear()!==y||dt.getUTCMonth()!==m-1||dt.getUTCDate()!==d)fail('DLV_WINDOW_INVALID');
 const offsets=new Set();for(let hours=-36;hours<=36;hours+=6){const ms=naive+hours*3600000;const p=parts(ms);offsets.add(Date.UTC(p[0],p[1]-1,p[2],p[3],p[4],p[5])-ms);}
 const candidates=[...offsets].map(offset=>naive-offset).filter(ms=>parts(ms).slice(0,5).every((v,i)=>v===wanted[i]));
 if(candidates.length!==1)fail(candidates.length?'DLV_WINDOW_AMBIGUOUS':'DLV_WINDOW_GAP');
 return candidates[0];
}
export function normalizeDeliveryWindow(value,nowMs=Date.now()) {
 if(value==null)return null; // old invoices/jobs
 if(typeof value!=='object'||Array.isArray(value))fail('DLV_WINDOW_INVALID');
 if(value.mode==='asap')return null;
 if(value.mode!=='window'||(value.timeZone!==undefined&&value.timeZone!==DELIVERY_ZONE))fail('DLV_WINDOW_INVALID');
 const {date,from,to}=value;
 if(typeof date!=='string'||typeof from!=='string'||typeof to!=='string'||from>=to)fail('DLV_WINDOW_INVALID');
 const start=instant(date,from),end=instant(date,to);
 if(start>=end||!Number.isFinite(nowMs))fail('DLV_WINDOW_INVALID');
 if(start<nowMs)fail('DLV_WINDOW_PAST');
 // Ignore client-supplied UTC instants: the server always derives these again.
 return {mode:'window',timeZone:DELIVERY_ZONE,date,from,to,startAt:new Date(start).toISOString(),endAt:new Date(end).toISOString()};
}
export function deliveryWindowLabel(value) {
 return value?`${value.date}، من ${value.from} إلى ${value.to} — بتوقيت القاهرة (Africa/Cairo)`:'في أسرع وقت';
}
export function deliveryWindowError(code) {
 return ({DLV_WINDOW_PAST:'ميعاد التوصيل في الماضي. اختر فترة قادمة.',DLV_WINDOW_GAP:'الوقت غير موجود بسبب تغيير التوقيت في القاهرة. اختر وقتًا آخر.',DLV_WINDOW_AMBIGUOUS:'الوقت بيتكرر بسبب تغيير التوقيت في القاهرة. اختر وقتًا آخر.'})[code]||'اختر يومًا وفترة صحيحة من/إلى بتوقيت القاهرة.';
}
