// Opens WhatsApp via the single prominent #novaWaBtn header control (Owner 2026-12-02: desktop + mobile).
export async function openWa(page) {
  await page.locator('#novaWaBtn').click();
}
