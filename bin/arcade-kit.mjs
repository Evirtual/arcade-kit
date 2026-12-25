#!/usr/bin/env node
// arcade-kit: shared tooling for the free-play games. Run it from a game's folder, usually as  npx arcade-kit <command>.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';

const kit = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const [cmd, ...args] = process.argv.slice(2);
const flag = f => args.includes(f);
const plain = args.filter(a => !a.startsWith('--'));

const HELP = `arcade-kit ${kit.version}: run it in a game's folder.

  arcade-kit serve <port> [dir]     static server on 127.0.0.1 (also takes icon PNGs from tools/icons.html)
  arcade-kit precache [--check]     write precache.json, the offline file list; --check fails if it is out of date
  arcade-kit test-ui                run tests/ui.html in a real browser; fails if any test fails or none ran
  arcade-kit sync [--check]         copy the served files (sw.js, js/version.js, css/safe-zone.css) from this kit version, refresh precache.json;
                                    --check changes nothing and fails if the game's copies differ
  arcade-kit install-browser [--with-deps]   download the Chromium the UI tests use in CI
  arcade-kit bump <tag>             move the game to another kit release: package.json, the deploy workflow, sync
  arcade-kit --version`;

const needGame = () => {
  if (!existsSync('index.html')) { console.error(`${process.cwd()} has no index.html: run arcade-kit in a game's folder`); process.exit(1); }
};

async function main() {
  switch (cmd) {
    case 'serve': {
      const port = plain[0] === undefined ? 5190 : Number(plain[0]);
      if (!Number.isInteger(port) || port < 0 || port > 65535) { console.error('usage: arcade-kit serve <port> [dir]'); return 1; }
      const { serve } = await import('../tools/serve.mjs');
      await serve({ dir: plain[1] || '.', port });
      return null; // keep running
    }
    case 'precache': {
      needGame();
      const { precache } = await import('../tools/precache.mjs');
      return precache({ check: flag('--check') });
    }
    case 'sync': {
      needGame();
      const { sync } = await import('../tools/sync.mjs');
      return sync({ check: flag('--check'), version: kit.version });
    }
    case 'test-ui': {
      needGame();
      const { runUiTests } = await import('../tools/run-ui-tests.mjs');
      return runUiTests();
    }
    case 'install-browser': {
      const cli = join(dirname(createRequire(import.meta.url).resolve('playwright-core/package.json')), 'cli.js');
      return spawnSync(process.execPath, [cli, 'install', ...(flag('--with-deps') ? ['--with-deps'] : []), 'chromium'], { stdio: 'inherit' }).status ?? 1;
    }
    case 'bump': return bump(plain[0]);
    case '--version': case '-v': console.log(kit.version); return 0;
    case undefined: case 'help': case '--help': case '-h': console.log(HELP); return 0;
    default: console.error(`unknown command: ${cmd}\n\n${HELP}`); return 1;
  }
}

// Pins the game to another kit release in both places that name it, then syncs the served files from it.
function bump(tag) {
  needGame();
  if (!/^v\d+\.\d+\.\d+$/.test(tag || '')) { console.error('usage: arcade-kit bump vX.Y.Z  (a tag of ' + kit.repository + ')'); return 1; }
  const repo = kit.repository.replace(/^github:/, '');
  const wf = '.github/workflows/deploy.yml';
  if (!existsSync(wf)) { console.error(`${wf} not found`); return 1; }
  const text = readFileSync(wf, 'utf8');
  const re = new RegExp(`(uses:\\s*${repo.replace('/', '\\/')}/\\.github/workflows/deploy\\.yml@)\\S+`);
  if (!re.test(text)) { console.error(`${wf} does not use ${repo}/.github/workflows/deploy.yml: not changed`); return 1; }
  const npm = spawnSync('npm', ['install', '--save-dev', `github:${repo}#${tag}`], { stdio: 'inherit', shell: true });
  if (npm.status !== 0) { console.error('npm install failed: nothing else changed'); return 1; }
  writeFileSync(wf, text.replace(re, `$1${tag}`));
  console.log(`${wf} now uses ${repo}/.github/workflows/deploy.yml@${tag}`);
  // run the newly installed kit's sync, not this (old) one
  const s = spawnSync(process.execPath, [join('node_modules', 'arcade-kit', 'bin', 'arcade-kit.mjs'), 'sync'], { stdio: 'inherit' });
  if (s.status !== 0) return 1;
  console.log(`\nNow on arcade-kit ${tag}. Run npm test and npm run test:ui, then review and commit package.json, package-lock.json, ${wf} and any synced files.`);
  return 0;
}

main().then(code => { if (code !== null) process.exit(code); }, e => { console.error(e?.stack || e); process.exit(1); });
