// Runs tests/ui.html in a real browser and returns 1 if any test fails, nothing was tested, or the page could not run.
// CI uses Playwright's own Chromium (npx arcade-kit install-browser). Locally it drives your installed
// Microsoft Edge; set BROWSER_CHANNEL=chrome to use Chrome instead.
import { serve } from './serve.mjs';

export async function runUiTests({ dir = '.' } = {}) {
  const { chromium } = await import('playwright-core');
  const server = await serve({ dir, port: 0, quiet: true });
  const port = server.address().port;
  let browser, code = 1;
  try {
    browser = await chromium.launch(process.env.CI ? {} : { channel: process.env.BROWSER_CHANNEL || 'msedge' });
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const t0 = Date.now();
    await page.goto(`http://127.0.0.1:${port}/tests/ui.html`);
    // every test page ends by writing its summary into #sum
    await page.waitForFunction(() => { const s = document.getElementById('sum'); return s && !/Running/i.test(s.textContent); }, null, { timeout: 300000, polling: 250 });
    const sum = (await page.textContent('#sum')).trim();
    const rows = await page.$$eval('#out tr', trs => trs.map(tr => tr.innerText.replace(/\s+/g, ' ').trim()));
    for (const r of rows) console.log((/^(FAIL|fail)/.test(r) ? '  x ' : '  - ') + r);
    const m = sum.match(/(\d+) \/ (\d+) passed/);
    const all = sum.match(/^All (\d+) passed/);
    // a run that tested nothing is not a pass
    const ok = !/fail|not run/i.test(sum) && (m ? m[1] === m[2] && +m[2] > 0 : !!all && +all[1] > 0);
    console.log(`\n${sum} in ${((Date.now() - t0) / 1000).toFixed(1)}s` + (errors.length ? `\ntest page errors: ${errors.join(' | ')}` : ''));
    code = ok ? 0 : 1;
  } finally {
    if (browser) await browser.close();
    server.close();
  }
  return code;
}
