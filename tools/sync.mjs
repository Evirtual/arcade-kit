// The files the live site serves (sw.js, js/version.js) must sit in each game's repo, so they are copied, not run
// from the package. sync copies every file under runtime/ to the same path in the game and refreshes precache.json.
// With check, it changes nothing and fails if any copy differs from this (installed, pinned) kit version.
import { readdirSync, statSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { precache } from './precache.mjs';

const runtime = fileURLToPath(new URL('../runtime/', import.meta.url));
// CRLF and LF count as the same: Windows checkouts may convert line endings, CI's Linux checkout does not
const same = (a, b) => a.toString('utf8').replace(/\r\n/g, '\n') === b.toString('utf8').replace(/\r\n/g, '\n');
const walk = d => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
export const runtimeFiles = () => walk(runtime).map(f => relative(runtime, f).replace(/\\/g, '/')).sort();

// returns the exit code
export function sync({ dir = '.', check = false, version = '?' } = {}) {
  const stale = [];
  for (const rel of runtimeFiles()) {
    const body = readFileSync(join(runtime, rel)), dst = join(dir, rel);
    if (existsSync(dst) && same(readFileSync(dst), body)) continue;
    stale.push(rel);
    if (check) continue;
    mkdirSync(dirname(dst), { recursive: true });
    writeFileSync(dst, body);
    console.log('updated ' + rel);
  }
  if (check) {
    if (stale.length) {
      console.error(`${stale.join(', ')} ${stale.length > 1 ? 'differ' : 'differs'} from arcade-kit ${version}: run  npx arcade-kit sync  and commit`);
      return 1;
    }
    console.log(`${runtimeFiles().join(', ')} match arcade-kit ${version}`);
    return 0;
  }
  const code = precache({ dir });
  console.log(stale.length ? `${stale.length} kit file(s) updated to arcade-kit ${version}` : `kit files already match arcade-kit ${version}`);
  return code;
}
