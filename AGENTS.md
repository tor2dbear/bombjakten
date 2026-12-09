# AGENTS.md — Bombjakten

> **Shared rules:** this repo follows the tor2dbear shared rules, vendored in
> [`.shared/`](.shared/AGENTS.md). Read `.shared/AGENTS.md` first; this file adds what is
> particular to Bombjakten, and `## Local deviations` at the end says where it differs.

A pencil-drawn game: catch twenty bombs and three barrels before the fuse runs out. Read [`README.md`](README.md) first; the plan lives as pucks in
[`roadmap/`](roadmap/).

## Principles

- **It is Pia's drawing.** Positions, strokes and the mirrored digits are traced from the
  drawing on purpose. Don't "fix" them.
- **No third-party requests but one.** The font (Patrick Hand, OFL) is bundled through
  `@fontsource/patrick-hand`; the game fetches nothing from another origin and sends nothing
  anywhere. Names and the chosen guy stay in `localStorage` (`bombjakten-2`). The one exception is
  not the game's: Cloudflare's cookieless Web Analytics, on for the whole tor2dbear.com zone,
  injects its beacon into the page (tor2dbear/shared → rules/cloudflare.md, *Analytics*).
- **Plain JavaScript for the game.** `src/game.js` is the game as it was written, outside the
  TypeScript check; new modules may be TypeScript.

## Tests

`npm test` (Vitest). `src/game.test.ts` boots the real game in jsdom — with a no-op canvas and the
few browser APIs jsdom lacks stubbed — drives the menu as a player does, and steps the game loop
through a whole round to the end screen. With `window.__bombjaktenTest` set before the game loads,
the game hands the tests its state and `update`, so a test can stage an exact situation (two
pickups in one frame); the real page never sets it. It cannot see the drawing; look at the game in a browser
for that. The merge gate (`.github/workflows/pr-checks.yml`) runs `./scripts/check` —
the roadmap pucks, the tests and the build — and the shared fleet checks.

## Releases

The shared rule (`.shared/rules/versioning.md`). Workers Builds deploys, so there is no deploy job
for the shared release workflow to follow: after a release PR is merged and live, tag `vX.Y.Z`
and create the GitHub release by hand.

## Security boundaries

- None yet. Name each one here as it appears — anything that takes in foreign content, holds a
  secret or changes what is served.

## Local deviations

- **The game speaks Swedish** (`.shared/rules/language.md` says interface strings in English): it
  is a family game made with a Swedish child, and the words are part of the drawing. Its strings
  stay where they are in `src/game.js` and `index.html` until a second language is wanted.
