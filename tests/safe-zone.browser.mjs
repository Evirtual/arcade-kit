// The safe zone in a real browser: the gap is added to the phone's bar, whatever its size.  npm run test:browser
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const css = readFileSync(new URL('../runtime/css/safe-zone.css', import.meta.url), 'utf8');

test('the zone is the bar plus the gap, with a swipe bar, buttons, or no bar', async () => {
  const browser = await chromium.launch(process.env.CI ? {} : { channel: process.env.BROWSER_CHANNEL || 'msedge' });
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style><div id="a" style="padding-top:var(--safe-top);padding-bottom:var(--safe-bottom)"></div>`);
    const zone = (w, h, top, bottom) => page.setViewportSize({ width: w, height: h }).then(() => page.evaluate(([top, bottom]) => {
      const r = document.documentElement.style;
      for (const [k, v] of [['top', top], ['bottom', bottom]]) v === null ? r.removeProperty('--safe-area-inset-' + k) : r.setProperty('--safe-area-inset-' + k, v + 'px');
      const s = getComputedStyle(document.getElementById('a')); return [s.paddingTop, s.paddingBottom];
    }, [top, bottom]));
    assert.deepEqual(await zone(412, 919, null, null), ['12px', '12px'], 'a browser without bars');
    assert.deepEqual(await zone(412, 919, 48, 24), ['60px', '36px'], 'swipe bar');
    assert.deepEqual(await zone(393, 851, 32, 48), ['44px', '60px'], 'three buttons');
    assert.deepEqual(await zone(851, 393, 24, 24), ['30px', '30px'], 'on its side');
  } finally { await browser.close(); }
});
