const { test, expect } = require('@playwright/test');
const { execFileSync } = require('node:child_process');

test('blank customer search switches to product search', async ({ page }) => {
  // Smoke assertions are English; force EN so Arabic default UI does not flake CI.
  await page.addInitScript(() => localStorage.setItem('nova-rx-language', 'en'));
  await page.goto('http://127.0.0.1:8765/');
  await expect(page).toHaveTitle(/NOVA Rx/);
  const search = page.locator('#mainSearchInput');
  await expect(search).toBeVisible();
  await page.locator('#btnAddLoyalty').click();
  if (await page.evaluate(() => document.body.classList.contains('nova-rail'))) {
    // Sale v3 (2026-12-06): on the rail layout the customer button opens its own picker (#uxCustPick);
    // an empty Enter closes it and hands focus back to the product search.
    const pick = page.locator('#uxCustPick');
    await expect(pick).toBeVisible();
    await expect(pick).toHaveAttribute('placeholder', /Customer name or mobile/);
    await pick.press('Enter');
    await expect(pick).toBeHidden();
    await expect(search).toBeFocused();
  } else {
    await expect(search).toHaveAttribute('placeholder', /Search customer/);
    await search.fill('');
    await search.press('Enter');
  }
  await expect(search).toHaveAttribute('placeholder', /Scan barcode or type medicine/);
});

test('UX batch 1 checks (i18n, runtime language switch, sticker button, held invoices panel)', async () => {
  test.setTimeout(90000);
  execFileSync(process.execPath, ['tests/ux-batch1.mjs'], { stdio: 'inherit' });
});
