<div align="center">

<img src="https://arcade.edgarasneverdauskas.com/icon-192.png" width="112" alt="">

# arcade-kit

The parts all seven arcade games share

[![Version](https://img.shields.io/github/v/tag/Evirtual/arcade-kit?label=version&color=8a63d2)](https://github.com/Evirtual/arcade-kit/tags)

[**See the arcade**](https://arcade.edgarasneverdauskas.com/) · [Design guide](DESIGN.md) · [Performance guide](PERFORMANCE.md)

</div>

Shared tooling for the free-play browser games: Nightcap, Velvet River, Lucky Foil, Jade Lattice, Lilac Lantern,
Pebble Tide and Chime Rush 40. Each game installs it as a dev dependency from this GitHub repo, pinned to
a release tag. There is no npm registry and no build step.

How the games should look and behave is in [DESIGN.md](DESIGN.md), how they stay smooth in [PERFORMANCE.md](PERFORMANCE.md).

It comes in three parts:

| Part | How a game gets it | What it is |
| --- | --- | --- |
| Tools (`bin/`, `tools/`) | installed package, run with `npx arcade-kit ...` | local server, offline file list, UI test runner, sync |
| Pipeline (`.github/workflows/deploy.yml`) | reusable workflow, `uses: ...@vX.Y.Z` | engine tests, kit file check, offline list check, UI tests in Chromium; then deploy to Pages |
| Served files (`runtime/`) | copied into the game by `arcade-kit sync`, committed there | `sw.js`, `js/version.js` and `css/safe-zone.css`, which the live site must serve |

## Commands

Run them in a game's folder (`npx arcade-kit help` lists them):

| Command | What it does |
| --- | --- |
| `arcade-kit serve <port> [dir]` | Static server on 127.0.0.1. Also takes the icon PNGs that `tools/icons.html` draws (`PUT /__icon/...`). |
| `arcade-kit precache [--check]` | Writes `precache.json`, the files `sw.js` keeps for offline play. `--check` fails if it is out of date. |
| `arcade-kit test-ui` | Runs `tests/ui.html` in a real browser and fails if any test fails, the page errors out, or nothing was tested. Locally it drives Microsoft Edge (`BROWSER_CHANNEL=chrome` for Chrome); in CI (`CI=true`) Playwright's own Chromium. |
| `arcade-kit sync [--check]` | Copies `runtime/` (`sw.js`, `js/version.js`, `css/safe-zone.css`) into the game and refreshes `precache.json`. `--check` changes nothing and fails if the game's copies differ from the installed kit version. |
| `arcade-kit install-browser [--with-deps]` | Downloads the Chromium build that matches the pinned `playwright-core` (CI uses this). |
| `arcade-kit bump vX.Y.Z` | Moves a game to another kit release: `npm install`s the tag, rewrites the `uses:` line in `.github/workflows/deploy.yml`, and runs the new kit's `sync`. |

What the served files do:

- `css/safe-zone.css`: how far every game keeps from the phone's bars. Link it before the game's own CSS and use `var(--safe-top)` and `var(--safe-bottom)`: the bar's own size, plus a gap when the bar is small. Left and right, use `var(--safe-side)` on both sides, so a phone on its side, with its camera strip on one side, still shows the game in the middle. It goes by the sizes the phone reports, never by model.
- `sw.js`: offline cache. Caches are named after the game's path, so games on the same address never delete each other's. `BUILD` is stamped with the commit id on deploy, so each release starts a fresh cache.
- `js/version.js`: `showVersion(el)` writes the version number (the Android app's, or the commit where there is no app) and the date from `version.json`, which the deploy writes.

## A game's setup

`package.json`:

```json
"scripts": {
  "test": "node --test tests/engine.test.mjs",
  "test:ui": "arcade-kit test-ui",
  "serve": "arcade-kit serve 5190",
  "precache": "arcade-kit precache",
  "kit": "arcade-kit sync"
},
"devDependencies": {
  "arcade-kit": "github:Evirtual/arcade-kit#v1.3.0"
}
```

`.github/workflows/deploy.yml`:

```yaml
name: Test and deploy
on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages-${{ github.ref }}
  cancel-in-progress: false
jobs:
  kit:
    uses: Evirtual/arcade-kit/.github/workflows/deploy.yml@v1.3.0
```

Commit `package-lock.json`: it pins the exact kit commit, and CI installs with `npm ci`.
Each game's Pages source must be "GitHub Actions" (Settings, Pages).

The pipeline only deploys `main`: on a push, or with "Run workflow" there. A pull request, or "Run workflow" on another branch, runs the tests
without deploying.

If a deploy fails after the tests passed, the pipeline tries it once more by itself. "Re-run failed jobs" on
GitHub also works: each attempt uploads the site under its own artifact name.

## Change the kit

1. Edit here. Served files live in `runtime/`, tools in `tools/`, the command line in `bin/arcade-kit.mjs`,
   the pipeline in `.github/workflows/deploy.yml`.
2. `npm test` runs the kit's own tests. If you change `runtime/sw.js` or `runtime/css/safe-zone.css`, also run `npm run test:browser` (Edge locally): it
   checks against a server that caches like GitHub Pages that a release shows at once, on a new visit and on reload,
   that offline play still works, and that a new BUILD precaches the new files.
3. To try an unreleased change in a game before tagging: `npm pack` here, then in the game
   `npm install --no-save ../arcade-kit/arcade-kit-X.Y.Z.tgz` and run its tests. `npm install` puts the pinned
   release back.

## Tag a release

1. Raise `version` in `package.json` and `KIT_WORKFLOW_VERSION` in `.github/workflows/deploy.yml` to the same
   number (`npm test` fails if they differ). Breaking change to a command or the pipeline: major; new command or
   check: minor; fix: patch.
2. Commit, then tag and push:

   ```
   git tag vX.Y.Z
   git push origin main vX.Y.Z
   ```

   Pushing the kit deploys nothing. Games only change when they are bumped.

Never move or delete a tag a game already uses: its `package-lock.json` pins the commit, and a moved tag makes
the pipeline and the package disagree.

## Bump a game

In the game's folder:

```
npx arcade-kit bump v1.3.0
npm test
npm run test:ui
```

Then review and commit `package.json`, `package-lock.json`, `.github/workflows/deploy.yml` and any synced
files. Pushing to `main` deploys, so push when the game is ready. Games move one at a time; nothing forces
them to share a version.

The pipeline warns (it does not fail) when the workflow tag and the package version differ, so a half-done bump
shows up in the run summary.

Dependabot is not set up. A bump touches two pins in two ecosystems (`npm` for `package.json`,
`github-actions` for the `uses:` line), and Dependabot would open a separate pull request for each, each one
half a bump. Its support for tag-pinned `github:` dependencies was also not tested here. `arcade-kit bump`
changes both pins in one step instead.
