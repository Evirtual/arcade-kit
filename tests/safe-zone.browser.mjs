// The safe zone in a real browser: a small bar gets a gap, a tall one needs none.  npm run test:browser
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const css = readFileSync(new URL('../runtime/css/safe-zone.css', import.meta.url), 'utf8');

test('a small bar gets a gap, a tall one is enough by itself, and nothing goes under a bar', async () => {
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
    assert.deepEqual(await zone(412, 919, 66, 36), ['66px', '36px'], 'tall bars, as on a Pixel 10 Pro');
    for (let bar = 0; bar <= 80; bar += 4) { const z = (await zone(412, 919, bar, bar)).map(parseFloat); assert.ok(z.every(v => v >= bar && v >= 12 && v <= bar + 12), bar + ': ' + z); }
    assert.deepEqual(await zone(851, 393, 24, 24), ['30px', '30px'], 'on its side');
    const sides = (left, right) => page.evaluate(([left, right]) => {
      const r = document.documentElement.style; r.setProperty('--safe-area-inset-left', left + 'px'); r.setProperty('--safe-area-inset-right', right + 'px');
      const e = document.getElementById('a'); e.style.paddingLeft = e.style.paddingRight = 'max(10px,var(--safe-side))';
      const s = getComputedStyle(e); return [s.paddingLeft, s.paddingRight];
    }, [left, right]);
    assert.deepEqual(await sides(66, 0), ['66px', '66px'], 'camera on the left: still in the middle');
    assert.deepEqual(await sides(0, 66), ['66px', '66px'], 'camera on the right');
    assert.deepEqual(await sides(66, 48), ['66px', '66px'], 'camera on one side, buttons on the other');
    assert.deepEqual(await sides(0, 0), ['10px', '10px'], 'nothing at the sides');
  } finally { await browser.close(); }
});
