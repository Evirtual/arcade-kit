// Browser test of runtime/sw.js against a server that caches like GitHub Pages (max-age=600, ETag, 304s):
//   npm run test:browser       (drives Microsoft Edge locally; CI=true uses Playwright's Chromium)
// A new release must show at once (no 10-minute-old copies from the HTTP cache), both for files and for the page,
// and a new BUILD must precache the new files, not HTTP-cached old ones.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { chromium } from 'playwright-core';

const sw = readFileSync(new URL('../runtime/sw.js', import.meta.url), 'utf8');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };

function site() {
  const root = mkdtempSync(join(tmpdir(), 'kit-sw-'));
  const dir = join(root, 'game');
  mkdirSync(join(dir, 'js'), { recursive: true });
  const write = (f, s) => writeFileSync(join(dir, f), s);
  const release = (build, v) => {
    write('sw.js', sw.replace("const BUILD = 'dev';", `const BUILD = '${build}';`));
    write('index.html', `<!doctype html><title>${v}</title><script src="js/app.js"></script>`);
    write('js/app.js', `window.APP = '${v}';`);
    write('manifest.webmanifest', '{}');
    write('precache.json', JSON.stringify(['./', 'index.html', 'manifest.webmanifest', 'js/app.js']));
  };
  const server = createServer((req, res) => {
    if (process.env.SW_DEBUG) console.log('  srv', req.method, req.url, req.headers['if-none-match'] || '', req.headers['service-worker'] || '', req.headers['sec-fetch-dest'] || '');
    let p = new URL(req.url, 'http://x').pathname;
    if (!p.startsWith('/game/')) { res.writeHead(404).end(); return; }
    if (p.endsWith('/')) p += 'index.html';
    const file = join(root, p);
    if (!existsSync(file)) { res.writeHead(404).end(); return; }
    const body = readFileSync(file);
    const etag = '"' + createHash('sha1').update(body).digest('hex').slice(0, 12) + '"';
    const headers = { 'cache-control': 'max-age=600', etag, 'content-type': TYPES[extname(file)] || 'application/octet-stream' };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, headers).end(); return; }
    res.writeHead(200, headers).end(body);
  });
  return { root, release, server };
}

test('sw.js: a new release shows at once, and a new BUILD precaches the new files', async () => {
  const { root, release, server } = site();
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}/game/`;
  const browser = await chromium.launch(process.env.CI ? {} : { channel: process.env.BROWSER_CHANNEL || 'msedge' });
  try {
    const context = await browser.newContext();
    let page = await context.newPage();
    release('b1', 'v1');
    await page.goto(base);
    await page.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; });
    await page.reload();                      // now controlled by the service worker
    assert.ok(await page.evaluate(() => !!navigator.serviceWorker.controller), 'page is controlled');
    assert.equal(await page.evaluate(() => window.APP), 'v1');

    // a release that only changes files (same BUILD): a later visit must show it, not the HTTP-cached copy
    release('b1', 'v2');
    await page.close();
    page = await context.newPage();
    await page.goto(base);
    assert.equal(await page.title(), 'v2', 'new visit: page is current');
    assert.equal(await page.evaluate(() => window.APP), 'v2', 'new visit: js/app.js is current');

    // and so must reloading a tab that is already open
    release('b1', 'v2b');
    await page.reload();
    assert.equal(await page.title(), 'v2b', 'reload: page is current');
    assert.equal(await page.evaluate(() => window.APP), 'v2b', 'reload: js/app.js is current');

    // offline, a new visit still plays from the cache
    await context.setOffline(true);
    const off = await context.newPage();
    await off.goto(base);
    assert.equal(await off.title(), 'v2b', 'offline: page from cache');
    assert.equal(await off.evaluate(() => window.APP), 'v2b', 'offline: js/app.js from cache');
    await off.close();
    await context.setOffline(false);

    // a release with a new BUILD: the new cache must hold the new files
    release('b2', 'v3');
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg.update();
      for (let i = 0; i < 100 && !(await caches.keys()).some(k => k.endsWith(':b2')); i++) await new Promise(r => setTimeout(r, 100));
      const w = reg.installing || reg.waiting;
      if (w) await new Promise(r => { w.addEventListener('statechange', () => w.state === 'activated' && r()); if (w.state === 'activated') r(); });
    });
    const cached = await page.evaluate(async () => {
      const name = (await caches.keys()).find(k => k.endsWith(':b2'));
      const r = name && await (await caches.open(name)).match('js/app.js');
      return r ? r.text() : 'no b2 cache entry';
    });
    assert.equal(cached, "window.APP = 'v3';", 'precached under b2');
  } finally {
    await browser.close();
    server.close();
    rmSync(root, { recursive: true, force: true });
  }
});
