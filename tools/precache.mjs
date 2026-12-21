// Writes precache.json: the files sw.js keeps for offline play. With check, fails if the list is out of date.
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export function precacheList(dir = '.') {
  const list = d => existsSync(join(dir, d)) ? readdirSync(join(dir, d)).sort() : [];
  return ['./', 'index.html', 'manifest.webmanifest',
    ...list('.').filter(f => f.endsWith('.png')),
    ...list('css').filter(f => f.endsWith('.css')).map(f => 'css/' + f),
    ...list('js').filter(f => f.endsWith('.js')).map(f => 'js/' + f),
    ...list('sounds').filter(f => f.endsWith('.ogg')).map(f => 'sounds/' + f)];
}

// returns the exit code
export function precache({ dir = '.', check = false } = {}) {
  const files = precacheList(dir);
  const text = JSON.stringify(files, null, 1) + '\n';
  const path = join(dir, 'precache.json');
  if (check) {
    const now = existsSync(path) ? readFileSync(path, 'utf8').replace(/\r\n/g, '\n') : '';
    if (now !== text) { console.error('precache.json is out of date: run  npx arcade-kit precache'); return 1; }
    console.log(`precache.json lists all ${files.length} files`);
    return 0;
  }
  writeFileSync(path, text);
  console.log(`precache.json: ${files.length} files`);
  return 0;
}
