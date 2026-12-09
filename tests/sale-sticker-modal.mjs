import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';

// One-screen sticker flow: all medicines visible, one "review and print" button,
// print from a hidden frame (no popup), text shrinks to fit, clipped text is never printed.
const root=process.cwd();
const candidates=[process.env.CHROME_PATH,'/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].filter(Boolean);
const executablePath=candidates.find(existsSync);
assert(executablePath,'Set CHROME_PATH to an installed Chromium browser');
const server=spawn(process.execPath,['scripts/dev-server.mjs','--port','8766'],{cwd:root,stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const check=(name,cond)=>{assert(cond,name);console.log('PASS '+name)};
const VIEWPORTS=[
  {name:'desktop',width:1280,height:860},
  {name:'tablet-landscape',width:1180,height:820},
  {name:'mobile',width:390,height:844},
];
const FIELDS={dose:'قرص',frequency:'مرتين يوميًا',duration:'٣ أيام',instructions:'بعد الأكل'};
// 5b1fba0: printing needs the pharmacist's approval tick first (any edit clears it)
const approve=async page=>{await page.evaluate(()=>{const a=document.getElementById('nlPharmacistApproval');if(a&&!a.checked){a.checked=true;a.dispatchEvent(new Event('change',{bubbles:true}))}})};
const toastText=async page=>{await sleep(250);return page.$eval('#novaLabelsPanel',el=>[...el.querySelectorAll('.nlx-toast')].map(t=>t.textContent).join(' | '))};

// A real print closes the sticker window 400ms later (by design); bring it back with its state.
async function reopenAfterPrint(page){
  await page.waitForFunction(()=>!document.getElementById('novaLabelsPanel').classList.contains('open'),null,{timeout:3000});
  await page.$eval('#btnSaleLabels',b=>b.click());await sleep(300);
}

async function openModal(page){
  await page.goto('http://127.0.0.1:8766/index.html#sale',{waitUntil:'domcontentloaded'});
  await sleep(900);
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('nova:invoice-completed',{detail:{id:777,customer:'أحمد علي',items:[{name:'Panadol Extra'},{name:'Augmentin 1g'},{name:'بيبي جوي 1 مقاس 60 قطع'}]}})));
  await sleep(400);
  await page.evaluate(()=>{window.__ai=0});
}

// Wide screens show medicines as a list; tapping a row opens its edit window.
async function closeEditing(page){const d=await page.$('#nlMedicineList .med-card.editing .med-done');if(d)await d.click();await page.waitForTimeout(200)}
async function ensureEditing(page,card){
  if(await page.isVisible(`${card} [data-field="name"]`))return;
  const open=await page.$('#nlMedicineList .med-card.editing .med-done');
  if(open)await open.click();
  await page.click(`${card} .med-sum`);
}

async function fillCard(page,index,name,over={}){
  const card=`#nlMedicineList .med-card:nth-child(${index})`;
  const vals={name,...FIELDS,...over};
  await ensureEditing(page,card);
  for(const [field,value] of Object.entries(vals)){
    await page.fill(`${card} [data-field="${field}"]`,value);
    await page.dispatchEvent(`${card} [data-field="${field}"]`,'input');
  }
  await closeEditing(page);
}

async function answerSafety(page){
  if(await page.isVisible('.nl-quick')){await page.click('.nl-quick button[data-q="adult"]');return}
  await page.click('input[name="nlPregnancy"][value="no"]');
  await page.click('input[name="nlBreastfeeding"][value="no"]');
}

async function geometry(page){
  return page.evaluate(()=>{
    const box=s=>{const el=document.querySelector(s);if(!el)return null;const b=el.getBoundingClientRect();return{top:b.top,bottom:b.bottom,w:b.width,h:b.height,sw:el.scrollWidth,cw:el.clientWidth}};
    const shown=s=>{const el=document.querySelector(s);if(!el)return false;const b=el.getBoundingClientRect();const st=getComputedStyle(el);return b.width>0&&b.height>0&&st.display!=='none'&&st.visibility!=='hidden'};
    return{
      sheet:box('#novaLabelsPanel .labels-sheet'),bar:box('#novaLabelsPanel .action-bar'),btn:box('#nlPrintAll'),
      barShown:shown('#novaLabelsPanel .action-bar'),btnShown:shown('#nlPrintAll'),
      stepper:shown('#novaLabelsPanel .stepper'),tabs:shown('#nlMedTabs'),approval:shown('#novaLabelsPanel .approval'),
      cards:[...document.querySelectorAll('#nlMedicineList .med-card')].filter(c=>c.getBoundingClientRect().height>0).length,
      moreOpen:!!document.querySelector('#novaLabelsPanel .nl-more')?.open,
      rtl:getComputedStyle(document.querySelector('#novaLabelsPanel .labels-sheet')).direction==='rtl',
    };
  });
}

async function runFlow(page,vp,errors){
  const L=vp.name;
  check(`${L}: the sticker screen stays closed after payment (the pharmacist decides)`,!(await page.$eval('#novaLabelsPanel',el=>el.classList.contains('open'))));
  await page.evaluate(()=>document.getElementById('novaAiLaunch').click());
  await new Promise(r=>setTimeout(r,500));
  check(`${L}: modal opens from the sale flow`,await page.$eval('#novaLabelsPanel',el=>el.classList.contains('open')));
  const g0=await geometry(page);
  check(`${L}: no stepper, no tabs, no separate approval box`,!g0.stepper&&!g0.tabs&&!g0.approval);
  check(`${L}: no sticker preview step`,await page.locator('#nlPreviewGrid, .nl-prevtoggle, .med-prev').count()===0);
  check(`${L}: sheet fits viewport`,g0.sheet.w<=vp.width+2&&g0.sheet.h<=vp.height+2);
  check(`${L}: print button visible and at least 44px high`,g0.btnShown&&g0.btn.h>=44);
  check(`${L}: RTL`,g0.rtl);

  check(`${L}: invoice medicines are loaded automatically (no add step)`,(await geometry(page)).cards===3);
  if(L==='tablet-landscape'){
    const fit=await page.evaluate(()=>{const l=document.querySelector('#novaLabelsPanel .layout');return l.scrollHeight<=l.clientHeight+2});
    check(`${L}: three invoice items fit without scrolling`,fit);
  }
  const why0=await page.$eval('#nlBarWhy',e=>e.textContent);
  check(`${L}: blocked button explains why (age + safety)`,(why0.includes('اكتب العمر')&&why0.includes('الحمل والرضاعة'))||why0.includes('نوع العميل'));
  await page.click('#nlPrintAll',{force:true});
  { const tt=await toastText(page); check(`${L}: blocked click shows the reason`,tt.includes('عمر')||tt.includes('نوع العميل')||tt.includes('اعتماد الصيدلي')); } // 5b1fba0: the pharmacist approval gate comes first
  check(`${L}: no AI call before age and safety are answered`,(await page.evaluate(()=>window.__ai))===0);

  if(!(await page.isVisible('.nl-quick'))){await page.fill('#nlPatientAge','30');await page.dispatchEvent('#nlPatientAge','input');}
  await answerSafety(page);
  await page.waitForFunction(()=>document.getElementById('nlPrintLabel').textContent.includes('(1)'),null,{timeout:8000});
  check(`${L}: diaper is not sent to AI`,(await page.evaluate(()=>window.__ai))===2);
  check(`${L}: AI failure leaves one ready label and one to review`,(await page.$eval('#nlBarWhy',e=>e.textContent)).includes('1 تحتاج مراجعة'));
  check(`${L}: non-medical item is visibly skipped`,(await page.$eval('#nlMedicineList .med-card:nth-child(3)',e=>e.textContent)).includes('صنف غير دوائي'));

  await page.click('#nlOpenSettings');
  await page.selectOption('#nlPreset','100x50');
  await page.evaluate(()=>{window.__printEvents=[];window.addEventListener('nova:sticker-print',e=>window.__printEvents.push(e.detail))});
  await page.click('#nlPrintAll'); // the tap is the approval (2026-12-09: the tick is hidden, so no test may tick it by script)
  check(`${L}: the print tap approved the review`,await page.$eval('#nlPharmacistApproval',e=>e.checked));
  await page.waitForFunction(()=>window.__printEvents.length>0,null,{timeout:6000});
  check(`${L}: prints only the ready medicine`,await page.evaluate(()=>window.__printEvents[0].count===1&&window.__printEvents[0].partial&&document.getElementById('nlPrintFrame').contentDocument.querySelector('.med').textContent==='Panadol Extra'));
  await page.waitForTimeout(500);
  check(`${L}: partial print keeps the review open`,await page.$eval('#novaLabelsPanel',e=>e.classList.contains('open')));
  await fillCard(page,2,'Augmentin 1g');
  await page.evaluate(()=>{window.__printEvents=[]});
  await page.click('#nlPrintAll'); // the tap is the approval (2026-12-09: the tick is hidden, so no test may tick it by script)
  await page.waitForFunction(()=>window.__printEvents.length>0,null,{timeout:6000});
  check(`${L}: manual recovery prints just the remaining medicine`,await page.evaluate(()=>window.__printEvents[0].count===1&&!window.__printEvents[0].partial&&document.getElementById('nlPrintFrame').contentDocument.querySelector('.med').textContent==='Augmentin 1g'));
  await reopenAfterPrint(page);

  await fillCard(page,1,'Panadol Extra');
  await fillCard(page,2,'Augmentin 1g');
  check(`${L}: counts both medicines after re-enabling the first`,(await page.$eval('#nlPrintLabel',e=>e.textContent)).includes('(2)')&&await page.$eval('#nlPrintAll',e=>!e.classList.contains('is-blocked')));

  // Print: one tap is the approval; no popup is opened
  await page.evaluate(()=>{window.__opens=0;window.open=()=>{window.__opens++;return null};window.__printEvents=[];window.addEventListener('nova:sticker-print',e=>window.__printEvents.push(e.detail))});
  await page.click('#nlPrintAll'); // the tap is the approval (2026-12-09: the tick is hidden, so no test may tick it by script)
  await page.waitForFunction(()=>window.__printEvents.length>0,null,{timeout:6000});
  check(`${L}: printing started for both medicines`,(await page.evaluate(()=>window.__printEvents[0].count))===2);
  check(`${L}: no popup window used`,(await page.evaluate(()=>window.__opens))===0);
  check(`${L}: the print tap approved the review`,await page.$eval('#nlPharmacistApproval',e=>e.checked));
  check(`${L}: print frame holds one label per medicine`,await page.evaluate(()=>document.getElementById('nlPrintFrame').contentDocument.querySelectorAll('.label').length===2));
  await reopenAfterPrint(page);
  check(`${L}: editing a medicine revokes the approval`,await (async()=>{await ensureEditing(page,'#nlMedicineList .med-card:nth-child(1)');await page.fill('#nlMedicineList .med-card:nth-child(1) [data-field="dose"]','نصف قرص');await page.dispatchEvent('#nlMedicineList .med-card:nth-child(1) [data-field="dose"]','input');await closeEditing(page);return page.$eval('#nlPharmacistApproval',e=>!e.checked)})());

  // Long text: shrinks when it can, refuses when it cannot (never prints clipped text)
  const long=n=>'يؤخذ بعد الأكل مع كوب ماء '.repeat(n).trim();
  await page.evaluate(()=>{const n=document.getElementById('nlPatientName');n.value='';n.dispatchEvent(new Event('input',{bubbles:true}))});
  await page.selectOption('#nlPreset','50x30');
  await fillCard(page,1,'Panadol Extra',{instructions:long(3)});
  check(`${L}: long text shows a card hint`,await page.$eval('#nlMedicineList .med-card:nth-child(1)',c=>c.textContent.includes('النص طويل')));
  await page.evaluate(()=>{window.__printEvents=[]});
  await page.click('#nlPrintAll'); // the tap is the approval (2026-12-09: the tick is hidden, so no test may tick it by script)
  await page.waitForFunction(()=>window.__printEvents.length>0,null,{timeout:6000}).catch(async e=>{console.log('DEBUG ai',await page.evaluate(()=>window.__ai),await page.evaluate(()=>document.querySelector('#nlPrintAll').className+'|'+!!document.getElementById('nlPrintFrame')),'toast:',await toastText(page),'| why:',await page.$eval('#nlBarWhy',x=>x.textContent));throw e});
  const shrunk=await page.evaluate(()=>{const i=document.getElementById('nlPrintFrame').contentDocument.querySelector('.instruction');return parseFloat(i.style.fontSize||'7')});
  check(`${L}: long text is shrunk, not refused`,shrunk<7&&shrunk>=4.8);
  await reopenAfterPrint(page);

  await fillCard(page,1,'Panadol Extra',{instructions:long(10)});
  await page.evaluate(()=>{window.__printEvents=[]});
  await page.click('#nlPrintAll'); // the tap is the approval (2026-12-09: the tick is hidden, so no test may tick it by script)
  await sleep(1500);
  check(`${L}: text too long even when shrunk is refused with a clear message`,(await toastText(page)).includes('مقاسًا أكبر')&&(await page.evaluate(()=>window.__printEvents.length))===0);
  check(`${L}: refused print leaves no frame behind`,await page.evaluate(()=>!document.getElementById('nlPrintFrame')));

  // Settings are one link away
  await page.click('#nlOpenSettings');
  check(`${L}: size link opens the print settings`,await page.$eval('.nl-print-settings',e=>e.open&&!!e.querySelector('#nlPreset')));
  await page.selectOption('#nlPreset','100x50');
  await page.evaluate(()=>{window.__printEvents=[]});
  await page.click('#nlPrintAll'); // the tap is the approval (2026-12-09: the tick is hidden, so no test may tick it by script)
  await page.waitForFunction(()=>window.__printEvents.length>0,null,{timeout:6000});
  check(`${L}: a bigger size prints the long text`,true);
  await reopenAfterPrint(page);
  check(`${L}: size summary in the bar follows the choice`,(await page.$eval('#nlSizeBrief',e=>e.textContent)).includes('100'));
  await page.selectOption('#nlPreset','50x30');

  const g1=await geometry(page);
  check(`${L}: no horizontal clipping`,g1.sheet.sw<=g1.sheet.cw+2);
  check(`${L}: action bar still visible`,g1.barShown);
  if(L==='desktop'&&process.env.STICKER_SCREENSHOT) await page.screenshot({path:process.env.STICKER_SCREENSHOT});
  await page.keyboard.press('Escape');
  check(`${L}: Escape closes the modal`,await page.$eval('#novaLabelsPanel',el=>!el.classList.contains('open')));
  check(`${L}: no page errors`,errors.length===0);
}

let browser;
try{
  await sleep(700);
  browser=await chromium.launch({headless:true,executablePath,args:['--no-sandbox']});
  for(const vp of VIEWPORTS){
    const context=await browser.newContext({viewport:{width:vp.width,height:vp.height},locale:'ar-EG',hasTouch:vp.name!=='desktop'});
    await context.addInitScript(()=>{window.confirm=()=>true});
    const page=await context.newPage();
    await page.route(/^https:\/\//,r=>r.abort());
    await page.route('**/api/ai/medication-label',async r=>{await page.evaluate(()=>{window.__ai=(window.__ai||0)+1}).catch(()=>{});await r.fulfill({json:{ok:true,instruction:{dose:'قرص',frequency:'مرتين يوميًا',duration:'٣ أيام',instructions:'بعد الأكل',warnings:[]}}})});
    await page.route('**/api/ai/medication-labels',async r=>{const body=JSON.parse(r.request().postData()||'{}');const n=(body.medications||[]).length;await page.evaluate(k=>{window.__ai=(window.__ai||0)+k},n).catch(()=>{});await r.fulfill({json:{ok:true,items:(body.medications||[]).map((m,i)=>i===1?{index:i}:{index:i,dose:'قرص',frequency:'مرتين يوميًا',duration:'٣ أيام',instructions:'بعد الأكل',warnings:[]}),interactions:[]}})});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await context.addInitScript(()=>{try{localStorage.setItem('nova.stickerStudio.draft.v1',JSON.stringify({patient:{age:'6',pregnancy:'no',breastfeeding:'no'},medications:[{name:'Old'}]}))}catch(e){}});
    await page.goto('http://127.0.0.1:8766/index.html#sale',{waitUntil:'domcontentloaded'});await sleep(900);
    check(`${vp.name}: the app exposes the open cart to the sticker screen`,await page.evaluate(()=>Array.isArray(window.novaCartItems())));
    await page.evaluate(()=>{window.__realCart=window.novaCartItems;window.novaCartItems=()=>[{name:'Cart Med A'},{name:'Cart Med B'}]});
    await page.$eval('#btnSaleLabels',b=>b.click());await sleep(300);
    check(`${vp.name}: opening by hand starts with an empty age`,await page.$eval('#nlPatientAge',e=>e.value===''));
    check(`${vp.name}: opening by hand loads the medicines of the open cart`,(await page.$$eval('#nlMedicineList [data-field="name"]',a=>a.map(i=>i.value))).join()==='Cart Med A,Cart Med B');
    await page.evaluate(()=>{window.novaCartItems=window.__realCart});
    await page.keyboard.press('Escape');
    await openModal(page);
    check(`${vp.name}: an old saved draft never pre-fills age or safety answers`,await page.evaluate(()=>document.getElementById('nlPatientAge').value===''&&!document.querySelector('input[name="nlPregnancy"]:checked')));
    await runFlow(page,vp,errors);
    await context.close();
  }
  console.log('ALL SALE-STICKER-MODAL CHECKS PASSED');
}catch(e){
  console.error('FAIL',e.message);
  process.exitCode=1;
}finally{
  if(browser) await browser.close();
  server.kill();
}
