# Bombjakten

A pencil-drawn game: catch twenty bombs and three barrels before the fuse runs out.

Made by Pia and Torbjörn. The sheet, the hill, the timer and its mirrored digits are traced from
Pia's drawing; the game lives on that sheet, on the kitchen table.

**How to play:** write your name, pick a guy — green is the dangerous one, brown the kind one — and
press *Spela*. Arrow keys (or A/D) run, space jumps; on a phone there are buttons under the sheet.
Collect 20 bombs and 3 BOMB barrels before the time runs out.

Lives at [bombjakten.tor2dbear.com](https://bombjakten.tor2dbear.com). Part of the
[tor2dbear workshop](https://tor2dbear.com). It follows the shared rules of
[tor2dbear/shared](https://github.com/tor2dbear/shared), vendored in `.shared/`; what is
particular to this project is in [`AGENTS.md`](AGENTS.md).

## Run it

```bash
npm install
npm run dev       # local dev server
npm test          # vitest
npm run build     # type-check + build to dist/
./scripts/check   # the merge gate, run by hand
```

`scripts/check` is what CI runs on every pull request: it validates the roadmap
pucks against the aggregator's parser, then runs the tests and the build.

## Layout

```
index.html        the page: the sheet, its hit areas and the menu
src/main.ts       entry: the self-hosted font, the styles, the game
src/game.js       the game, plain JavaScript (canvas drawing, physics, sound)
src/styles.css    the sheet on the table
src/table.jpg     the kitchen table
src/game.test.ts  boots the game in jsdom, plays the menu and a round
```

## Deploy

Static-assets Worker; `wrangler.jsonc` is committed, so production and previews
share one config. The flow is the fleet flow: branch → preview → PR → merge to
`main` → production. A release is a pull request of its own that rolls `## [Unreleased]` in
`CHANGELOG.md` into a version (`.shared/rules/versioning.md`).

```bash
npm run deploy            # production (from main)
npm run versions:upload   # preview URL for a branch
```

The custom domain and its DNS record are declared in `wrangler.jsonc` under
`routes` and created on the first deploy — no dashboard step.

## Roadmap

Planned work lives in [`roadmap/`](roadmap/) as one file per item. See
[`roadmap/README.md`](roadmap/README.md).
