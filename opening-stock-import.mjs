// Shared opening-stock core: existing CLI builder plus the inventory CSV workflow. No network at import time.
const LOT_RE = /^[A-Za-z0-9_\-.]{1,40}$/;

export function parseRows(text, isCsv) {
  if (!isCsv) { const j = JSON.parse(text); return Array.isArray(j) ? j : []; }
  const lines = String(text).replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return [];
  const head = lines[0].split(',').map((h) => h.trim().toLowerCase());
  return lines.slice(1).map((l) => { const c = l.split(','); const o = {}; head.forEach((h, i) => { o[h] = (c[i] || '').trim(); }); return o; });
}

/* -> { ops, issues, totals }. A bad row never produces an op; nothing is guessed. */
export function buildOps(rows) {
  const ops = [], issues = [], seen = new Set(); let units = 0;
  rows.forEach((r, i) => {
    const row = i + 2, code = String(r.code == null ? '' : r.code).trim(), qty = Number(r.qty), cost = Number(r.cost == null || r.cost === '' ? 0 : r.cost);
    const lot = String(r.lot || 'OPEN').trim(), expiry = String(r.expiry || '').trim();
    const bad = (m) => issues.push({ row, code, message: m });
    if (!code || code.length > 100) return bad('code missing or too long');
    if (!Number.isSafeInteger(qty) || qty <= 0) return bad('qty must be a positive whole number (base units)');
    if (!Number.isFinite(cost) || cost < 0) return bad('cost must be a number >= 0');
    if (!LOT_RE.test(lot)) return bad('lot has invalid characters');
    if (expiry && !/^\d{4}-\d{2}-\d{2}$/.test(expiry)) return bad('expiry must be YYYY-MM-DD');
    const key = 'open:' + code.replace(/[^A-Za-z0-9_\-.]/g, '_') + ':' + lot;
    if (key.length > 128) return bad('key too long');
    if (seen.has(key)) return bad('duplicate code+lot in the file');
    seen.add(key);
    units += qty;
    const line = { code, qty, price: Math.round(cost * 100) / 100, lot, expiry, unit: 'box', perBox: 1 };
    if (r.name) line.name = String(r.name);
    ops.push({ key, kind: 'ledger', entity: 'stock_receipt', payload: { id: key, op: 'receipt', poId: 'OPENING', ref: 'OPENING', lines: [line] } });
  });
  return { ops, issues, totals: { products: ops.length, units, rejected: issues.length } };
}

export const SOURCE = 'opening-csv-v1';
const digits = s => String(s ?? '').replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).trim();
export function normalizeExpiry(value) {
  const s=digits(value); let y,m,d;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) [y,m,d]=s.split('-').map(Number);
  else if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) [d,m,y]=s.split('/').map(Number);
  else throw Error('EXPIRY_FORMAT');
  if(y<2000||y>2199||m<1||m>12||d<1||d>new Date(Date.UTC(y,m,0)).getUTCDate()) throw Error('EXPIRY_DATE');
  return [y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-');
}
export const internalLot = expiry => 'OCSV-'+expiry.replaceAll('-','');
async function hash(value){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('');}
export const openingKey = async(code,expiry,scope=null)=>'csvopen-v1:'+await hash(JSON.stringify([code,expiry,scope?.tenantId||null,scope?.branchId||null]));
export const receiptSignature = p => JSON.stringify((p.lines||[]).map(l=>[l.code,l.qty,Math.round(Number(l.price)*100),l.lot,l.expiry,l.unit,l.perBox]));
const aliases={name:['name','الاسم'],barcode:['barcode','code','الباركود','باركود'],price:['price','السعر'],stock:['stock','qty','الكمية','الرصيد'],expiry:['expiry','الصلاحية'],cost:['cost','التكلفة'],pack:['pack','العبوة'],category:['category','التصنيف']};
const column = s => Object.keys(aliases).find(k=>aliases[k].includes(String(s).replace(/^\uFEFF/,'').trim().toLowerCase()))||'';
function cells(line,sep){const out=[];let v='',quoted=false,closed=false;
 for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){if(quoted&&line[i+1]==='"'){v+='"';i++;}else if(quoted){quoted=false;closed=true;}else if(!v.trim()&&!closed)quoted=true;else throw Error('CSV_QUOTES');}
 else if(c===sep&&!quoted){out.push(v.trim());v='';closed=false;}else {if(closed&&c.trim())throw Error('CSV_QUOTES');v+=c;}}
 if(quoted)throw Error('CSV_MULTILINE_UNSUPPORTED');out.push(v.trim());return out;
}
function number(s,whole=false){const v=digits(s).replace('٫','.');if(!(whole?/^\d+$/:/^\d+(?:\.\d{1,2})?$/).test(v))throw Error(whole?'QUANTITY_INTEGER':'MONEY_FORMAT');const n=Number(v);if(!Number.isSafeInteger(Math.round(n*100)))throw Error('NUMBER_TOO_LARGE');return n;}
export async function previewCsv(raw){const rows=[],issues=[],seen=new Set(),catalog=new Map();const lines=String(raw).replace(/^\uFEFF/,'').split(/\r?\n/);let first=lines.findIndex(l=>l.trim());
 const bad=(row,code,detail)=>issues.push({row,code,detail});if(first<0)return {rows,issues:[{row:1,code:'EMPTY_FILE'}]};if(lines.slice(first+1).filter(l=>l.trim()).length>5000)return {rows,issues:[{row:first+1,code:'FILE_TOO_LARGE'}]};
 const header=lines[first];const sep=header.includes('\t')?'\t':header.includes(';')?';':',';let headers;
 try{headers=cells(header,sep).map(column);}catch(e){return {rows,issues:[{row:first+1,code:e.message}]};}
 if(headers.some(h=>!h)||new Set(headers).size!==headers.length)bad(first+1,'HEADERS','عمود غير مدعوم أو مكرر');
 if(!headers.includes('barcode'))bad(first+1,'BARCODE_REQUIRED');
 if(headers.includes('stock')!==headers.includes('expiry'))bad(first+1,'STOCK_EXPIRY_COLUMNS');
 if(issues.length)return {rows,issues};
 for(let i=first+1;i<lines.length;i++){if(!lines[i].trim())continue;try{
  const values=cells(lines[i],sep);if(values.length!==headers.length)throw Error('COLUMN_COUNT');const r={row:i+1};headers.forEach((h,j)=>r[h]=values[j]);
  r.barcode=digits(r.barcode);if(!/^\d{1,64}$/.test(r.barcode))throw Error('BARCODE_REQUIRED');
  if([r.pack||'',r.category||''].some(v=>v.length>80||/[\x00-\x1f]/.test(v)))throw Error('CATALOG_TEXT_INVALID');
  const hasName=!!r.name,hasPrice=!!r.price;if(hasName!==hasPrice||!hasName)throw Error('NAME_PRICE_PAIR');
  if(hasName){if(r.name.length>160||/[\x00-\x1f]/.test(r.name))throw Error('NAME_INVALID');r.price=number(r.price);if(r.price<=0)throw Error('PRICE_POSITIVE');
   const meta=JSON.stringify([r.name,r.price,r.pack||'',r.category||'']);if(catalog.has(r.barcode)&&catalog.get(r.barcode)!==meta)throw Error('CATALOG_CONFLICT');catalog.set(r.barcode,meta);}
  const hasQty=r.stock!==undefined&&r.stock!=='';if(hasQty){r.stock=number(r.stock,true);if(r.stock<=0)throw Error('QUANTITY_POSITIVE');r.expiry=normalizeExpiry(r.expiry);r.cost=r.cost?number(r.cost):0;r.id=await openingKey(r.barcode,r.expiry);if(seen.has(r.id))throw Error('DUPLICATE_BARCODE_EXPIRY');seen.add(r.id);}
  else{if(r.expiry||r.cost)throw Error('QUANTITY_REQUIRED');if(!hasName)throw Error('CATALOG_OR_STOCK_REQUIRED');r.id='csvcatalog:'+await hash(JSON.stringify([r.barcode,r.name,r.price,r.pack||'',r.category||'']));r.expiry='';r.stock=null;}
  rows.push(r);
 }catch(e){bad(i+1,e.message);}}
 if(!rows.length&&!issues.length)bad(first+1,'EMPTY_FILE');return {rows,issues};
}
export const templateCsv = (en=false) => '\uFEFF'+(en?'name,barcode,price,stock,expiry,cost':'الاسم,الباركود,السعر,الكمية,الصلاحية,التكلفة')+'\n'+(en?'Synthetic A':'صنف تجريبي أ')+',0622123456789,20,10,2030-01-31,8\n'+(en?'Synthetic A':'صنف تجريبي أ')+',0622123456789,20,5,30/06/2030,8\n';
const sameScope=(a,b)=>a&&b&&a.tenantId===b.tenantId&&a.branchId===b.branchId;
// Dependencies are the existing outbox/client/catalog/stock adapters, replaceable only in local tests.
export function createImporter(d){let busy=null,confirming=false,lastSummary=null;
 const read=(k,f)=>{const raw=d.storage.getItem(k);if(raw===null)return f;const v=JSON.parse(raw);return v;};
 const save=(k,v)=>d.storage.setItem(k,JSON.stringify(v));
 const settings=()=>d.Backend.resolveBaseUrl(d.storage);
 async function context(force=false){if(!settings()||!d.token())throw Error('BACKEND_LOGIN_REQUIRED');const fingerprint=await hash(settings()+'|'+d.token());let cached=read('nova.opening.context.v1',null);
  if(!cached||cached.fingerprint!==fingerprint||(force&&!d.offline())){if(d.offline())throw Error('CONNECT_TO_VERIFY_PHARMACY');const probe=d.Backend.createBackendClient({storage:d.storage,fetch:d.fetch,getToken:d.token});const r=await probe.context();if(!r.scope?.tenantId||!r.scope?.branchId)throw Error(r.error||'SCOPE_REQUIRED');cached={fingerprint,scope:r.scope};}
  const bound=read('nova.opening.device-scope.v1',null);if(bound&&!sameScope(bound,cached.scope))throw Error('DEVICE_OTHER_PHARMACY');if(!bound)save('nova.opening.device-scope.v1',cached.scope);save('nova.opening.context.v1',cached);
  const key=JSON.stringify([cached.scope.tenantId,cached.scope.branchId]);return {scope:cached.scope,journal:'nova.opening.imports.v1:'+key,outbox:'nova.opening.outbox.v1:'+key,client:'nova.opening.client.v1:'+key};
 }
 function adapters(c){const box=d.Outbox.createOutbox(d.storage,c.outbox,d.outboxOptions);const store={getItem:k=>['novaBackend.enabled','novaBackend.url'].includes(k)?d.storage.getItem(k):d.storage.getItem(c.client+':'+k),setItem:(k,v)=>d.storage.setItem(c.client+':'+k,v)};
  return {box,client:d.Backend.createBackendClient({storage:store,outbox:box,fetch:d.fetch,getToken:d.token})};}
 const catalogRow=r=>({barcode:r.barcode,name:r.name,price:r.price,pack:r.pack||'',category:r.category||''});
 function localQty(code,perBox){const q=d.quantity(code);if(q==null||q===Infinity)return 0;const n=q*perBox;if(!Number.isSafeInteger(Math.round(n))||Math.abs(n-Math.round(n))>1e-7||n<0)throw Error('LOCAL_QUANTITY_INVALID');return Math.round(n);}
 function project(record){const p=record.confirmedPayload;if(!p)throw Error('AWAITING_SERVER_FEED');const ln=p.lines[0],ref=p.id+'/0';if(!d.hasProduct(ln.code))throw Error('CATALOG_ITEM_REQUIRED');if(!d.canSeedOpening(ln.code))throw Error('LEGACY_OPENING_RECONCILIATION_REQUIRED');if(!d.hasReceipt(ref)){
   if(localQty(ln.code,ln.perBox)!==p.expectedQty)throw Error('LOCAL_STOCK_RECONCILIATION_REQUIRED');
   const result=d.addLot({key:ln.code,lot:ln.lot,expiry:ln.expiry,qty:ln.qty/ln.perBox,cost:ln.price*ln.perBox},ref,{opening:true});if(!result?.ok)throw Error(result?.error||'LOCAL_RECEIPT_SAVE_FAILED');}
  try{d.ledger.append({kind:'receive',code:ln.code,qty:ln.qty,ref:p.id,lot:ln.lot,expiry:ln.expiry,cost:ln.price});}catch(e){if(e.code!=='duplicate-movement')throw e;}record.projected=true;record.error=null;
 }
 async function state(){const c=await context(),{box}=adapters(c),records=read(c.journal,[]);return records.map(r=>{const op=r.payload&&box.get(r.id);return {...r,status:((!r.catalog||r.catalogDone)&&(!r.payload||r.projected))?'synced':'pending',error:r.catalogError||r.error||op?.lastError||(op?.status==='review'?op.conflicts?.[0]?.code:null)||null,server:r.feedConfirmed?'synced':op?.status||(r.remote?'synced':'pending')};});}
 async function confirmPlan(model){if(model.issues.length||!model.rows.length)throw Error('PREVIEW_HAS_ERRORS');if(!d.canEdit())throw Error('CATALOG_PERMISSION');const c=await context(true),{box}=adapters(c),records=read(c.journal,[]);if(!['owner','manager'].includes(c.scope.role))throw Error('IMPORT_PERMISSION_REQUIRED');
  // Plan every row before any write. Rows of the same code/expiry are opening allocations, never replacements.
  const planned=[];for(const row of model.rows){const id=row.stock!==null?await openingKey(row.barcode,row.expiry,c.scope):row.id;const previous=records.find(r=>r.id===id);let payload=null;
   if(row.stock!==null){if(!d.canSeedOpening(row.barcode))throw Error('LEGACY_OPENING_RECONCILIATION_REQUIRED');const pkg=d.packaging(row.barcode);if(!Number.isSafeInteger(pkg.basePerBox)||pkg.basePerBox<=0)throw Error('PACKAGING_INVALID');
    const built=buildOps([{code:row.barcode,qty:row.stock*pkg.basePerBox,cost:row.cost,lot:internalLot(row.expiry),expiry:row.expiry,name:row.name}]);if(built.issues.length)throw Error('RECEIPT_INVALID');
    payload=built.ops[0].payload;payload.id=id;payload.source=SOURCE;payload.openingScope={tenantId:c.scope.tenantId,branchId:c.scope.branchId};payload.lines[0].unit=pkg.baseUnit;payload.lines[0].perBox=pkg.basePerBox;
    if(previous){if(receiptSignature(previous.payload)!==receiptSignature(payload))throw Error('OPENING_ALREADY_DIFFERENT');payload=previous.payload;}
    else{payload.expectedQty=localQty(row.barcode,pkg.basePerBox)+records.concat(planned).filter(r=>r.payload&&!r.projected&&r.payload.lines[0].code===row.barcode).reduce((a,r)=>a+r.payload.lines[0].qty,0);if(!Number.isSafeInteger(payload.expectedQty)||payload.expectedQty<0)throw Error('LOCAL_QUANTITY_INVALID');}
   }
   planned.push(previous?{...previous,catalog:row.name?catalogRow(row):null,catalogDone:false}:{id,payload,catalog:row.name?catalogRow(row):null,catalogDone:false,projected:false,error:null});
  }
  for(const r of planned){const i=records.findIndex(x=>x.id===r.id);if(i<0)records.push(r);else records[i]=r;}save(c.journal,records);return records;
 }
 async function run(){const c=await context(true),{box,client}=adapters(c),records=read(c.journal,[]);
  for(const r of records){try{if(!r.catalogDone&&r.catalog){const result=d.importCatalog([r.catalog]);if(!result?.ok)throw Error(result?.error||'CATALOG_SAVE_FAILED');r.catalogDone=true;r.catalogError=null;save(c.journal,records);}if(r.payload&&!r.remote){box.enqueue(r.payload);save(c.journal,records);}}catch(e){if(!r.catalogDone&&r.catalog)r.catalogError=e.message;else r.error=e.message;save(c.journal,records);}}
  if(!d.offline()){await client.push();}
  for(const r of records)if(r.payload&&!r.projected&&r.confirmedPayload){try{project(r);}catch(e){r.error=e.message;}save(c.journal,records);}
  if(!d.offline()) {const pulled=await client.pull();if(!pulled.error&&!pulled.skipped){for(const ch of client.feed())if(ch.entity==='stock_receipt'&&ch.data?.source===SOURCE){const f=ch.data;if(!sameScope(f.openingScope,c.scope))continue;let r=records.find(x=>x.id===f.receiptId);const canonical={id:f.receiptId,source:SOURCE,openingScope:f.openingScope,expectedQty:f.expectedQty,lines:f.items.map(i=>({code:i.productId,qty:i.qty,price:i.unitCostMinor/100,lot:i.lot,expiry:i.expiry,unit:i.unit,perBox:i.perBox}))};if(!r){r={id:f.receiptId,remote:true,catalogDone:true,payload:canonical,projected:false};records.push(r);}if(receiptSignature(r.payload)!==receiptSignature(canonical)){r.error='SYNC_OPENING_MISMATCH';continue;}r.confirmedPayload=canonical;r.feedConfirmed=true;if(!r.projected){try{project(r);}catch(e){r.error=e.message;}}}save(c.journal,records);d.storage.setItem(c.client+':novaBackend.feed','[]');}}
  const summary=await state();const stamp=JSON.stringify(summary);if(stamp!==lastSummary){lastSummary=stamp;d.changed?.(summary);}return summary;
 }
 async function confirm(model){if(confirming)throw Error('IMPORT_BUSY');confirming=true;try{if(busy)await busy;await d.lock(()=>confirmPlan(model));await sync(true);return state();}finally{confirming=false;}}
 function sync(force=false){if(confirming&&!force)return busy||Promise.resolve([]);if(busy)return busy;busy=d.lock(()=>run()).finally(()=>busy=null);return busy;}
 async function retry(){await d.lock(async()=>{const c=await context(true);if(!d.canEdit()||!['owner','manager'].includes(c.scope.role))throw Error('IMPORT_PERMISSION_REQUIRED');const {box}=adapters(c);for(const e of box.needsReview())box.resolve(e.key,{action:'resubmit',by:c.scope.actor||c.scope.role,note:'Explicit inventory CSV retry'});});return sync();}
 return {preview:previewCsv,confirm,retry,sync,status:state,flush:()=>{sync().catch(()=>{});return {queued:0};}};
}
export function installBrowser(w){if(w.novaOpeningImport)return w.novaOpeningImport;let engine;
 const get=()=>{if(engine)return engine;if(!w.NovaOutbox||!w.NovaBackendClient||!w.novaStock||!w.NovaReceiptSync)throw Error('IMPORT_NOT_READY');
  engine=createImporter({lock:work=>w.navigator.locks?w.navigator.locks.request('nova-opening-import-v1',{mode:'exclusive'},work):Promise.reject(Error('IMPORT_LOCK_REQUIRED')),storage:w.localStorage,Backend:w.NovaBackendClient,Outbox:w.NovaOutbox,fetch:(...a)=>w.fetch(...a),token:()=>w.sessionStorage.getItem('novaBackend.token'),offline:()=>w.navigator.onLine===false,
   canEdit:()=>w.novaCatalogApi?.canEdit(),hasProduct:code=>w.novaCatalogApi.hasCode(code),canSeedOpening:code=>w.novaStock.canSeedOpening(code),importCatalog:rows=>w.novaCatalogApi.importItems(rows),packaging:code=>w.NovaReceiptSync.packaging(w.localStorage,code),quantity:code=>{if(w.novaStock.hasLots(code))return w.novaStock.lots(code).reduce((sum,l)=>sum+l.onHand,0);const q=w.novaStock.available(code);return Number.isFinite(q)?q+w.novaStock.holds().filter(h=>h.key===code).reduce((sum,h)=>sum+h.qty,0):q},hasReceipt:ref=>w.novaStock.hasReceiptLine(ref),addLot:(...a)=>w.novaStock.addLot(...a),ledger:w.NovaStockLedger.createLedger(w.localStorage),changed:()=>w.dispatchEvent(new CustomEvent('nova-opening-import-updated'))});return engine;};
 const api={preview:previewCsv,confirm:m=>get().confirm(m),retry:()=>get().retry(),sync:()=>get().sync(),status:()=>get().status(),flush:()=>{try{return get().flush();}catch{return {queued:0};}}};w.novaOpeningImport=api;return api;
}
