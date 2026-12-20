# arcade-kit

Shared tooling for the free-play browser games Nightcap 21, Velvet River 6 and Chime Rush 40.
No dependencies, no build step. Everything under `files/` is copied to the same path in each game.

| File | What it does |
| --- | --- |
| `sw.js` | Offline cache. Caches are named after the game's folder, so games on the same address never delete each other's. `BUILD` is stamped with the commit id on deploy. |
| `tools/precache.mjs` | Writes `precache.json`, the list of files kept offline. `--check` fails if it is out of date. |
| `tools/serve.mjs` | Local static server: `node tools/serve.mjs . <port>`. |
| `tools/run-ui-tests.mjs` | Runs `tests/ui.html` in headless Chromium (Playwright) and fails if any test fails. |
| `js/version.js` | `showVersion(el)` writes the release commit and date from `version.json`. |
| `.github/workflows/deploy.yml` | On push: engine tests, offline list check, UI tests; then publish to GitHub Pages only if all pass. |

## Use

Keep this folder next to the games, change a file under `files/`, then in each game run `npm run kit`.
That copies the changed files and refreshes `precache.json`. Review and commit in each game as usual.
Each game's Pages source must be "GitHub Actions" (Settings, Pages).
