# Bombjakten

A pencil-drawn game: catch twenty bombs and three barrels before the fuse runs out.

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
