import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { autoAnswer } from './_dlg.mjs';

const origin = process.env.NOVA_RECEIVING_URL || 'http://127.0.0.1:8790';
// desktop: «استلام جديد» shows as a rail copy that clicks the header button; press the header button itself (2026-12-09)
const newReceipt = page => page.evaluate(() => document.querySelector('.rcv-head [data-rcv=new]').click());
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
try {
  for (const [linked, width, height] of [[false, 1280, 800], [true, 1280, 800], [false, 1440, 900], [true, 1440, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: width === 1280 });
    await context.route('**/*', route => route.request().url().startsWith(origin) ? route.continue() : route.abort());
    const page = await context.newPage();
    page.on('dialog', dialog => dialog.accept());
    await autoAnswer(page);
    await page.goto(origin + '/purchases.html');
    if (linked) {
      await page.evaluate(() => { const d = document.getElementById('draftsDialog'); if (d && !d.open) d.showModal(); });
      await page.locator('#openPo').click();
      await page.locator('#poSupplier').fill('Test supplier');
      await page.locator('#poLines').fill('6281001234567,4,25\n6281001234568,4,25');
      await page.locator('#poCreate').click();
      await page.locator('#poList [data-state="draft"]').getByRole('button', { name: 'إرسال', exact: true }).click();
      await page.locator('#poList [data-state="sent"]').getByRole('button', { name: 'قبول المورد', exact: true }).click();
      await page.locator('#poList [data-state="accepted"]').waitFor();
      await page.locator('#closePo').click();
    } else {
      await page.evaluate(() => { const d = document.getElementById('needsFilterDialog'); if (d && !d.open) d.showModal(); });
      await page.locator('#modeManual').click();
      assert.equal(await page.locator('#modeManual').getAttribute('aria-pressed'), 'true');
      await page.locator('#closeFilterDialog').click();
    }
    // #novaOpsNav was removed by the top-bar round: open receiving directly (as receiving-controls.mjs does)
    await page.goto(origin + '/index.html#receiving');
    await page.locator('#novaSplash').waitFor({ state: 'hidden' });
    await page.locator('.rcv-head [data-rcv=new]').waitFor({ state: 'attached' });
    if (linked) await page.locator('[data-rcv-po]').first().click(); else await newReceipt(page);
    { const sup = page.locator('#rcvSup'); if (await sup.isDisabled()) assert.equal(await sup.inputValue(), 'Test supplier'); else await sup.selectOption({ index: 1 }); } // linked to an order (#551): the supplier is fixed; otherwise pick a known supplier from the select
    await page.locator('#rcvInv').fill('TEST-RESUME');
    const codes = ['6281001234567', '6281001234568'];
    for (const [index, code] of codes.entries()) {
      if (!linked && index) await page.locator('[data-rcv-add]').click();
      const row = page.locator('.rcv-line').nth(index);
      if (!linked) {
        await row.locator('[data-f=q]').fill(code);
        await row.locator('[data-pick]').first().click();
      }
      const quantity = row.locator('[data-f=qty]');
      await quantity.fill('4');
      await quantity.press('Enter');
      // RCV-WS: Enter on qty moves to the next field of the same row (bonus in the full form, expiry inline)
      assert.ok(await row.evaluate(r => r.contains(document.activeElement) && ['bonus', 'exp'].includes(document.activeElement.getAttribute('data-f'))));
      await row.locator('[data-f=exp]').fill('2035-12');
      await row.locator('[data-f=cost]').fill('25');
    }
    await page.evaluate(() => {
      const write = Storage.prototype.setItem;
      let attempts = 0;
      Storage.prototype.setItem = function (key, value) {
        if (key === 'nova-rx-lots-v1' && ++attempts === 2) throw new Error('simulated storage failure');
        return write.call(this, key, value);
      };
    });
    await page.locator('#rcvOk').click();
    await page.locator('#rcvMsg').getByText('اتحفظ 1 من 2', { exact: false }).waitFor();
    await page.reload();
    await page.locator('[data-rcv-resume]').click();
    assert.equal(await page.locator('.rcv-line:visible').count(), 1);
    assert.equal(await page.locator('#rcvInv').inputValue(), 'TEST-RESUME');
    await page.locator('#rcvOk').click();
    await page.locator('#rcvForm').waitFor({ state: 'hidden' });
    const receipt = await page.evaluate(() => {
      const [entry] = JSON.parse(localStorage.getItem('nova-rx-receipts-v1'));
      return { pending: entry.pending, stock: entry.lines.map(line => window.novaStock.lots(line.key).find(lot => lot.lot === line.lot)?.onHand) };
    });
    assert.deepEqual(receipt, { pending: false, stock: [4, 4] });
    if (linked) assert.equal(await page.locator('[data-rcv-po]').count(), 0);
    await newReceipt(page);
    await page.locator('#rcvSup').selectOption(await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-receipts-v1'))[0].supplier)); // same supplier + invoice as the saved receipt
    await page.locator('#rcvInv').fill('TEST-RESUME');
    { const row = page.locator('.rcv-line').first(); // the confirm button stays disabled until an item and an expiry are valid
      await row.locator('[data-f=q]').fill('6281001234567'); await row.locator('[data-pick]').first().click();
      await row.locator('[data-f=qty]').fill('1'); await row.locator('[data-f=exp]').fill('12/35'); }
    await page.locator('#rcvOk').click();
    await page.locator('#rcvMsg').getByText('اتسجلت قبل كده', { exact: false }).waitFor();
    console.log(`PASS ${width}×${height}: ${linked ? 'linked order' : 'manual receipt'} resumes exactly once`);
    await context.close();
  }
} finally { await browser.close(); }
