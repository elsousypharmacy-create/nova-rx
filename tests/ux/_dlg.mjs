// PHASE7: the app asks its own questions (app/595 novaDialog) instead of the browser's confirm. Tests that used to
// accept (or dismiss) the browser's box answer the app's box the same way: as soon as it appears, the main button
// (or «رجوع») is pressed. The question text is kept in window.__novaDlgSeen for tests that check what was asked.
export async function autoAnswer(page, yes = true) {
  await page.addInitScript((accept) => {
    const watch = () => new MutationObserver(() => {
      if (window.__novaDlgManual) return; // the test answers this one itself (keys)
      const b = document.getElementById(accept ? 'novaDlgOk' : 'novaDlgCancel');
      if (!b || b.dataset.autoAnswer) return;
      b.dataset.autoAnswer = '1';
      const t = document.getElementById('novaDlgText');
      (window.__novaDlgSeen = window.__novaDlgSeen || []).push(t ? t.textContent : '');
      setTimeout(() => b.click(), 0);
    }).observe(document, { childList: true, subtree: true });
    watch();
  }, yes);
}
