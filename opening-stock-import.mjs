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
/* LEGACY-IMPORT (11 Dec 2026): old programs write dates many ways. Accepted: 2027-05-31, 2027/5/31, 31/05/2027, 31-5-2027, 31.5.27,
   month only (05/2027, 2027-05: the last day of that month), and Excel day numbers (46538). Day before month, as in Egypt. */
export function normalizeExpiry(value) {
  const s=digits(value).replace(/\s+\d{1,2}:\d{2}(:\d{2})?$/,''); let y,m,d,g;
  if ((g=/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s))) [y,m,d]=[+g[1],+g[2],+g[3]];
  else if ((g=/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})$/.exec(s))) [d,m,y]=[+g[1],+g[2],+g[3]];
  else if ((g=/^(\d{1,2})[-/.](\d{4})$/.exec(s))) [m,y,d]=[+g[1],+g[2],0];
  else if ((g=/^(\d{4})[-/.](\d{1,2})$/.exec(s))) [y,m,d]=[+g[1],+g[2],0];
  else if (/^\d{5}(\.\d+)?$/.test(s)) { const t=new Date(Date.UTC(1899,11,30)+Math.floor(Number(s))*864e5); [y,m,d]=[t.getUTCFullYear(),t.getUTCMonth()+1,t.getUTCDate()]; }
  else throw Error('EXPIRY_FORMAT');
  if (y<100) y+=2000;
  if (d===0&&m>=1&&m<=12) d=new Date(Date.UTC(y,m,0)).getUTCDate();
  if(y<2000||y>2199||m<1||m>12||d<1||d>new Date(Date.UTC(y,m,0)).getUTCDate()) throw Error('EXPIRY_DATE');
  return [y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-');
}
export const internalLot = expiry => 'OCSV-'+expiry.replaceAll('-','');
async function hash(value){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('');}
export const openingKey = async(code,expiry,scope=null)=>'csvopen-v1:'+await hash(JSON.stringify([code,expiry,scope?.tenantId||null,scope?.branchId||null]));
export const receiptSignature = p => JSON.stringify((p.lines||[]).map(l=>[l.code,l.qty,Math.round(Number(l.price)*100),l.lot,l.expiry,l.unit,l.perBox]));
/* LEGACY-IMPORT: header names as old pharmacy programs and Excel sheets write them. Within a field the first alias is the strongest:
   a real barcode column wins over an internal code column. Columns we do not use are listed and skipped, never a reason to refuse. */
const aliases={name:['name','الاسم','اسم الصنف','الصنف','اسم الدواء','اسم المنتج','الاسم التجاري','item name','product name','item','product','description','البيان'],
 barcode:['barcode','الباركود','باركود','ean','gtin','الكود الدولي','code','الكود','كود','كود الصنف','رقم الصنف','item code','sku'],
 price:['price','السعر','سعر البيع','سعر الجمهور','سعر المستهلك','سعر بيع','sell price','sale price','selling price','public price','retail price','unit price'],
 stock:['stock','qty','الكمية','الرصيد','رصيد','الرصيد الحالي','رصيد المخزن','quantity','on hand','balance'],
 expiry:['expiry','الصلاحية','صلاحية','تاريخ الصلاحية','تاريخ الانتهاء','الانتهاء','expiry date','exp','exp date','expiration','expiration date'],
 cost:['cost','التكلفة','تكلفة','سعر الشراء','سعر التكلفة','cost price','purchase price','buy price'],
 pack:['pack','العبوة','عبوة','package'],category:['category','التصنيف','المجموعة','الفئة','group']};
const norm = s => String(s).replace(/^\uFEFF/,'').trim().toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[_.\-:]+/g,' ').replace(/\s+/g,' ');
const ALIAS=new Map();Object.keys(aliases).forEach(k=>aliases[k].forEach((a,i)=>{if(!ALIAS.has(norm(a)))ALIAS.set(norm(a),[k,i]);}));
/* -> { fields: one field name or '' per column, ignored: names of skipped columns } */
export function mapHeaders(names){const hit=names.map(n=>ALIAS.get(norm(n))||null),best={};
 hit.forEach((h,j)=>{if(h&&(!(h[0] in best)||h[1]<hit[best[h[0]]][1]))best[h[0]]=j;});
 const fields=names.map((n,j)=>hit[j]&&best[hit[j][0]]===j?hit[j][0]:'');return {fields,ignored:names.filter((n,j)=>!fields[j]&&String(n).trim())};}
function cells(line,sep){const out=[];let v='',quoted=false,closed=false;
 for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){if(quoted&&line[i+1]==='"'){v+='"';i++;}else if(quoted){quoted=false;closed=true;}else if(!v.trim()&&!closed)quoted=true;else throw Error('CSV_QUOTES');}
 else if(c===sep&&!quoted){out.push(v.trim());v='';closed=false;}else {if(closed&&c.trim())throw Error('CSV_QUOTES');v+=c;}}
 if(quoted)throw Error('CSV_MULTILINE_UNSUPPORTED');out.push(v.trim());return out;
}
function number(s,whole=false){const v=digits(s).replace('٫','.').replace(/^(\d+)\.0+$/,'$1');if(!(whole?/^\d+$/:/^\d+(?:\.\d+)?$/).test(v))throw Error(whole?'QUANTITY_INTEGER':'MONEY_FORMAT');const n=whole?Number(v):Math.round(Number(v)*100)/100;if(!Number.isSafeInteger(Math.round(n*100)))throw Error('NUMBER_TOO_LARGE');return n;}
export async function previewCsv(raw){const rows=[],issues=[],seen=new Set(),catalog=new Map();const lines=String(raw).replace(/^\uFEFF/,'').split(/\r?\n/);let first=lines.findIndex(l=>l.trim());
 const bad=(row,code,detail)=>issues.push({row,code,detail});if(first<0)return {rows,issues:[{row:1,code:'EMPTY_FILE'}]};if(lines.slice(first+1).filter(l=>l.trim()).length>5000)return {rows,issues:[{row:first+1,code:'FILE_TOO_LARGE'}]};
 const header=lines[first];const sep=header.includes('\t')?'\t':header.includes(';')?';':',';let headers,ignored=[];
 try{const m=mapHeaders(cells(header,sep));headers=m.fields;ignored=m.ignored;}catch(e){return {rows,issues:[{row:first+1,code:e.message}]};}
 if(!headers.some(Boolean))bad(first+1,'HEADERS','مفيش ولا عمود معروف');
 if(!headers.includes('barcode'))bad(first+1,'BARCODE_REQUIRED');
 if(headers.includes('stock')!==headers.includes('expiry'))bad(first+1,'STOCK_EXPIRY_COLUMNS');
 if(issues.length)return {rows,issues};
 for(let i=first+1;i<lines.length;i++){if(!lines[i].trim())continue;try{
  const values=cells(lines[i],sep);if(values.length>headers.length&&values.slice(headers.length).some(v=>v))throw Error('COLUMN_COUNT');const r={row:i+1};headers.forEach((h,j)=>{if(h)r[h]=values[j]==null?'':values[j];});
  if(!headers.some((h,j)=>h&&values[j]))continue;
  r.barcode=digits(r.barcode);if(!/^\d{1,64}$/.test(r.barcode))throw Error('BARCODE_REQUIRED');
  if([r.pack||'',r.category||''].some(v=>v.length>80||/[\x00-\x1f]/.test(v)))throw Error('CATALOG_TEXT_INVALID');
  const hasName=!!r.name,hasPrice=!!r.price;if(hasName!==hasPrice||!hasName)throw Error('NAME_PRICE_PAIR');
  if(hasName){if(r.name.length>160||/[\x00-\x1f]/.test(r.name))throw Error('NAME_INVALID');r.price=number(r.price);if(r.price<=0)throw Error('PRICE_POSITIVE');
   const meta=JSON.stringify([r.name,r.price,r.pack||'',r.category||'']);if(catalog.has(r.barcode)&&catalog.get(r.barcode)!==meta)throw Error('CATALOG_CONFLICT');catalog.set(r.barcode,meta);}
  let hasQty=r.stock!==undefined&&r.stock!=='';if(hasQty&&/^0+(\.0+)?$/.test(digits(r.stock))&&hasName){hasQty=false;r.stock='';r.expiry='';r.cost='';} // LEGACY-IMPORT: zero stock = catalog only
  if(hasQty){r.stock=number(r.stock,true);if(r.stock<=0)throw Error('QUANTITY_POSITIVE');r.expiry=normalizeExpiry(r.expiry);r.cost=r.cost?number(r.cost):0;r.id=await openingKey(r.barcode,r.expiry);if(seen.has(r.id))throw Error('DUPLICATE_BARCODE_EXPIRY');seen.add(r.id);}
  else{if(r.expiry||r.cost)throw Error('QUANTITY_REQUIRED');if(!hasName)throw Error('CATALOG_OR_STOCK_REQUIRED');r.id='csvcatalog:'+await hash(JSON.stringify([r.barcode,r.name,r.price,r.pack||'',r.category||'']));r.expiry='';r.stock=null;}
  rows.push(r);
 }catch(e){bad(i+1,e.message);}}
 if(!rows.length&&!issues.length)bad(first+1,'EMPTY_FILE');return {rows,issues,ignored};
}
export const templateCsv = (en=false) => '\uFEFF'+(en?'name,barcode,price,stock,expiry,cost':'الاسم,الباركود,السعر,الكمية,الصلاحية,التكلفة')+'\n'+(en?'Synthetic A':'صنف تجريبي أ')+',0622123456789,20,10,2030-01-31,8\n'+(en?'Synthetic A':'صنف تجريبي أ')+',0622123456789,20,5,30/06/2030,8\n';
/* LEGACY-IMPORT: read the file the pharmacist picked. .xlsx (first sheet) becomes tab-separated text; text files are read as UTF-8,
   or as Windows Arabic (1256), the encoding older Egyptian pharmacy programs export in. Old binary .xls is refused with a clear ask. */
const xmlText=s=>s.replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi,(m,n)=>String.fromCodePoint(parseInt(n,16))).replace(/&amp;/g,'&');
async function unzip(buf){const b=new Uint8Array(buf),v=new DataView(b.buffer,b.byteOffset,b.byteLength),out=new Map();let e=-1;
 for(let i=b.length-22;i>=Math.max(0,b.length-66000);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break;}if(e<0)throw Error('XLSX_INVALID');
 let p=v.getUint32(e+16,true);const n=v.getUint16(e+10,true),dec=new TextDecoder();
 for(let k=0;k<n;k++){if(v.getUint32(p,true)!==0x02014b50)throw Error('XLSX_INVALID');const meth=v.getUint16(p+10,true),size=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true);
  const name=dec.decode(b.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;if(!/^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/.test(name))continue;
  const start=off+30+v.getUint16(off+26,true)+v.getUint16(off+28,true),raw=b.subarray(start,start+size);
  out.set(name,meth===0?dec.decode(raw):meth===8?await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text():'');}
 return out;}
export async function xlsxToText(buf){const z=await unzip(buf);let sheet='xl/worksheets/sheet1.xml';
 const first=/<sheet\b[^>]*\br:id="([^"]+)"/.exec(z.get('xl/workbook.xml')||''),rels=z.get('xl/_rels/workbook.xml.rels')||'';
 if(first){const t=new RegExp('<Relationship\\b[^>]*Id="'+first[1]+'"[^>]*Target="([^"]+)"').exec(rels)||new RegExp('<Relationship\\b[^>]*Target="([^"]+)"[^>]*Id="'+first[1]+'"').exec(rels);if(t)sheet='xl/'+t[1].replace(/^\/?xl\//,'').replace(/^\//,'');}
 const xml=z.get(sheet);if(!xml)throw Error('XLSX_INVALID');
 const shared=[...(z.get('xl/sharedStrings.xml')||'').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m=>[...m[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(t=>xmlText(t[1])).join(''));
 const grid=[];for(const row of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)){const line=[];
  for(const c of row[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){const ref=/\br="([A-Z]+)\d+"/.exec(c[1]),type=(/\bt="([^"]+)"/.exec(c[1])||[])[1],body=c[2]||'';
   let col=line.length;if(ref){col=0;for(const ch of ref[1])col=col*26+ch.charCodeAt(0)-64;col--;}
   let val='';const vv=/<v>([\s\S]*?)<\/v>/.exec(body);
   if(type==='s')val=vv?shared[+vv[1]]||'':'';else if(type==='inlineStr')val=[...body.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(t=>xmlText(t[1])).join('');
   else if(vv){val=xmlText(vv[1]);if(type!=='str'&&/^-?\d+(\.\d+)?(e[-+]?\d+)?$/i.test(val)){const num=Number(val);val=Number.isSafeInteger(num)?String(num):String(Math.round(num*1e6)/1e6);}}
   while(line.length<col)line.push('');line[col]=val;}
  grid.push(line);}
 return grid.map(l=>l.map(c=>{c=String(c).replace(/[\r\n\t]+/g,' ').trim();return /"/.test(c)?'"'+c.replace(/"/g,'""')+'"':c;}).join('\t')).join('\n');}
export async function readFile(file){const name=String(file&&file.name||'').toLowerCase(),buf=await file.arrayBuffer(),head=new Uint8Array(buf.slice(0,8));
 if(head[0]===0x50&&head[1]===0x4b)return xlsxToText(buf);
 if(head[0]===0xd0&&head[1]===0xcf&&head[2]===0x11&&head[3]===0xe0||/\.xls$/.test(name))throw Error('XLS_OLD_FORMAT');
 try{return new TextDecoder('utf-8',{fatal:true}).decode(buf);}catch(e){return new TextDecoder('windows-1256').decode(buf);}}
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
 async function confirmPlan(model){if(!model.rows.length)throw Error('PREVIEW_HAS_ERRORS');/* LEGACY-IMPORT: rows with problems are skipped and listed; the good ones go in */if(!d.canEdit())throw Error('CATALOG_PERMISSION');const c=await context(true),{box}=adapters(c),records=read(c.journal,[]);if(!['owner','manager'].includes(c.scope.role))throw Error('IMPORT_PERMISSION_REQUIRED');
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
 const ready=async()=>{try{if(!w.sessionStorage.getItem('novaBackend.token')&&w.novaBackendFlag?.renew)await w.novaBackendFlag.renew();}catch(e){}};
 const api={preview:previewCsv,readFile,confirm:m=>ready().then(()=>get().confirm(m)),retry:()=>ready().then(()=>get().retry()),sync:()=>ready().then(()=>get().sync()),status:()=>ready().then(()=>get().status()),flush:()=>{try{return get().flush();}catch{return {queued:0};}}};w.novaOpeningImport=api;return api;
}
