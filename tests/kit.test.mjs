// The kit's own tests:  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { serve } from '../tools/serve.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const bin = join(root, 'bin', 'arcade-kit.mjs');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const cli = (cwd, ...args) => spawnSync(process.execPath, [bin, ...args], { cwd, encoding: 'utf8' });

function game() {
  const dir = mkdtempSync(join(tmpdir(), 'kit-game-'));
  writeFileSync(join(dir, 'index.html'), '<!doctype html><title>t</title>');
  writeFileSync(join(dir, 'manifest.webmanifest'), '{}');
  mkdirSync(join(dir, 'js'));
  writeFileSync(join(dir, 'js', 'game.js'), '');
  return dir;
}

test('the reusable workflow says the same release as package.json', () => {
  const wf = readFileSync(join(root, '.github', 'workflows', 'deploy.yml'), 'utf8');
  assert.match(wf, /^\s*workflow_call:/m);
  assert.equal(wf.match(/KIT_WORKFLOW_VERSION: '([^']+)'/)[1], pkg.version);
});

test('the deploy looks for the artifact it uploaded, under a name of its own per attempt', () => {
  const wf = readFileSync(join(root, '.github', 'workflows', 'deploy.yml'), 'utf8');
  const up = wf.match(/upload-pages-artifact@\S+\s+with:\s+name: (.+)/)[1].trim();
  assert.match(up, /github\.run_attempt/);
  const names = [...wf.matchAll(/artifact_name: (.+)/g)].map(m => m[1].trim());
  assert.deepEqual(names, [up, up]);
  assert.equal(wf.match(/uses: actions\/deploy-pages@/g).length, names.length);
});

test('--version prints the package version', () => {
  const r = cli(root, '--version');
  assert.equal(r.status, 0);
  assert.equal(r.stdout.trim(), pkg.version);
});

test('commands that need a game refuse a folder without index.html', () => {
  const dir = mkdtempSync(join(tmpdir(), 'kit-empty-'));
  for (const c of ['sync', 'precache', 'test-ui']) assert.equal(cli(dir, c).status, 1, c);
  rmSync(dir, { recursive: true });
});

test('sync --check fails on a fresh game, sync copies, then --check passes', () => {
  const dir = game();
  let r = cli(dir, 'sync', '--check');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /css\/safe-zone\.css, js\/version\.js, sw\.js differ/);
  r = cli(dir, 'sync');
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(readFileSync(join(dir, 'sw.js')), readFileSync(join(root, 'runtime', 'sw.js')));
  r = cli(dir, 'sync', '--check');
  assert.equal(r.status, 0, r.stderr);
  // a Windows checkout's CRLF line endings are the same content
  writeFileSync(join(dir, 'sw.js'), readFileSync(join(dir, 'sw.js'), 'utf8').replace(/\n/g, '\r\n'));
  writeFileSync(join(dir, 'precache.json'), readFileSync(join(dir, 'precache.json'), 'utf8').replace(/\n/g, '\r\n'));
  r = cli(dir, 'sync', '--check');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(cli(dir, 'precache', '--check').status, 0);
  // one changed byte fails the check again
  writeFileSync(join(dir, 'sw.js'), readFileSync(join(dir, 'sw.js'), 'utf8') + ' ');
  r = cli(dir, 'sync', '--check');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^sw\.js differs/);
  rmSync(dir, { recursive: true });
});

test('precache writes the list sync made, and --check catches a new file', () => {
  const dir = game();
  assert.equal(cli(dir, 'sync').status, 0);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'precache.json'), 'utf8')),
    ['./', 'index.html', 'manifest.webmanifest', 'css/safe-zone.css', 'js/game.js', 'js/version.js']);
  assert.equal(cli(dir, 'precache', '--check').status, 0);
  writeFileSync(join(dir, 'js', 'more.js'), '');
  assert.equal(cli(dir, 'precache', '--check').status, 1);
  assert.equal(cli(dir, 'precache').status, 0);
  assert.equal(cli(dir, 'precache', '--check').status, 0);
  rmSync(dir, { recursive: true });
});

test('serve serves the folder and nothing outside it', async () => {
  const dir = game();
  const server = await serve({ dir, port: 0, quiet: true });
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    let r = await fetch(base + '/');
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type'), /text\/html/);
    writeFileSync(join(dir, 'og-image.jpg'), 'x');
    assert.equal((await fetch(base + '/og-image.jpg')).headers.get('content-type'), 'image/jpeg');
    r = await fetch(base + '/%2e%2e/%2e%2e/etc/passwd');
    assert.ok([403, 404].includes(r.status));
    r = await fetch(base + '/__icon/evil.png', { method: 'PUT', body: 'x' });
    assert.equal(r.status, 403);
  } finally { server.close(); rmSync(dir, { recursive: true }); }
});

test('bump refuses a tag that is not vX.Y.Z and changes nothing', () => {
  const dir = game();
  mkdirSync(join(dir, '.github', 'workflows'), { recursive: true });
  const wf = 'jobs:\n  kit:\n    uses: Evirtual/arcade-kit/.github/workflows/deploy.yml@v1.0.0\n';
  writeFileSync(join(dir, '.github', 'workflows', 'deploy.yml'), wf);
  assert.equal(cli(dir, 'bump', 'main').status, 1);
  assert.equal(readFileSync(join(dir, '.github', 'workflows', 'deploy.yml'), 'utf8'), wf);
  rmSync(dir, { recursive: true });
});

test('the version line shows the app\'s number, or the commit where there is none', async () => {
  const src = readFileSync(join(root, 'runtime', 'js', 'version.js'), 'utf8');
  const show = async v => {
    const el = {};
    new Function('fetch', 'el', `${src}\nshowVersion(el)`)(async () => ({ ok: true, json: async () => v }), el);
    await new Promise(r => setTimeout(r, 5));
    return el.textContent.split(' \u00b7 ')[0];
  };
  const date = '2026-12-27T13:09:53+07:00';
  assert.equal(await show({ version: '1.0.10', commit: 'a74fc4c', date }), 'Version 1.0.10');
  assert.equal(await show({ version: '', commit: 'a74fc4c', date }), 'Version a74fc4c');
  assert.equal(await show({ commit: '1.0.10 (a74fc4c)', date }), 'Version 1.0.10');
  assert.equal(await show({ commit: '1.0.10 (a74fc4c, changed since)', date }), 'Version 1.0.10 (a74fc4c, changed since)');
});
