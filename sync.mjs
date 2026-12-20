// Copies the shared files into a game and refreshes its offline file list.
//   node ../arcade-kit/sync.mjs [game folder]        (each game runs it as  npm run kit)
// Every file under files/ goes to the same path in the game, replacing what is there.
import { readdirSync, statSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const kit = join(dirname(fileURLToPath(import.meta.url)), 'files');
const game = process.argv[2] || '.';
if (!existsSync(join(game, 'index.html'))) { console.error(`${game} has no index.html: not a game folder`); process.exit(1); }
const walk = d => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
let changed = 0;
for (const src of walk(kit)) {
  const rel = relative(kit, src), dst = join(game, rel);
  const body = readFileSync(src);
  if (existsSync(dst) && readFileSync(dst).equals(body)) continue;
  mkdirSync(dirname(dst), { recursive: true });
  writeFileSync(dst, body);
  console.log('updated ' + rel.replace(/\\/g, '/'));
  changed++;
}
execFileSync(process.execPath, ['tools/precache.mjs'], { cwd: game, stdio: 'inherit' });
console.log(changed ? `${changed} kit file(s) updated` : 'kit files already up to date');
