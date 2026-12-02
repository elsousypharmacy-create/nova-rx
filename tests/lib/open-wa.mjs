// Opens WhatsApp the way a user does since Jobs batch 4 #2: phone «المزيد» sheet, desktop sale ⋯ menu.
export async function openWa(page) {
  if ((await page.evaluate(() => innerWidth)) <= 780) {
    await page.locator('[data-bnav="more"]').click();
    await page.locator('#novaMoreSheet [data-more="wa"]').click();
  } else {
    await page.locator('#btnSaleMore').click();
    await page.locator('.ux-wa-item').click();
  }
}
