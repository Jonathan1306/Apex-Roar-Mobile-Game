# XPBet — mobile / GitHub Pages build

A **behavior-identical mirror** of `../bumbridge-game/`, packaged for fast mobile
loads and for static hosting (GitHub Pages). Nothing was rewritten — the same
game code, minified:

| File        | Original  | This build | Saving |
|-------------|-----------|------------|--------|
| `game.js`   | 828 KB    | 399 KB     | −52%   |
| `styles.css`| 249 KB    | 186 KB     | −25%   |
| `index.html`| 57 KB     | 41 KB      | −29%   |
| **total**   | **~1.13 MB** | **629 KB** | **−44%** |

GitHub Pages serves gzip/brotli, so the real over-the-wire cost is roughly
100–150 KB. No render-blocking external requests: the Google Fonts links were
removed (every font stack already had a system fallback).

## Behavior proof

The mirror was verified with a behavioral diff probe: the same deterministic
scenario suite (72 sections — XP curve, zones, max bets, boost price curves,
XP Shield L0–L5, 200M XP cap, 10B coin cap, all Duel Arena scoring/win-chance,
Wishing Well bands/weights/tier rolls/dupe-comp, Flower math, slot bet splits,
jackpot tiers, max-bet counters, daily/grind, capes, buff tray HTML, tutorials,
achievements, settle-on-leave API presence) was executed inside both the
original and this minified build, and **all 72 sections produced
byte-identical results**. The original's full headless suite (7,518 asserts)
passes against the source this mirror was built from.

## Deploy to GitHub Pages

1. Copy this folder's contents to the root of a repository (or a `/docs`
   folder, depending on your Pages config).
2. Enable GitHub Pages for the repo.
3. Done — there is **no build step and no server**. The game is fully static
   (state lives in `localStorage`). `404.html` is included so refreshing any
   URL doesn't 404.

## Important: this is a snapshot

This folder is **not auto-synced** with `../bumbridge-game/`. Whenever the
original changes, regenerate it (re-run the build tool in the session
scratchpad, or simply re-copy + re-minify the three files). Don't edit the
minified files by hand.
