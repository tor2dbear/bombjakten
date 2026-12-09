# AGENTS.md — Bombjakten

> **Shared rules:** this repo follows the tor2dbear shared rules, vendored in
> [`.shared/`](.shared/AGENTS.md). Read `.shared/AGENTS.md` first; this file adds what is
> particular to Bombjakten, and `## Local deviations` at the end says where it differs.

A pencil-drawn game: catch twenty bombs and three barrels before the fuse runs out. Read [`README.md`](README.md) first; the plan lives as pucks in
[`roadmap/`](roadmap/).

## Principles

- (What every change to Bombjakten must respect. Write them down as they are decided.)

## Tests

`npm test` (Vitest). The merge gate (`.github/workflows/pr-checks.yml`) runs `./scripts/check` —
the roadmap pucks, the tests and the build — and the shared fleet checks.

## Releases

The shared rule (`.shared/rules/versioning.md`). Workers Builds deploys, so there is no deploy job
for the shared release workflow to follow: after a release PR is merged and live, tag `vX.Y.Z`
and create the GitHub release by hand.

## Security boundaries

- None yet. Name each one here as it appears — anything that takes in foreign content, holds a
  secret or changes what is served.

## Local deviations

None. Name a shared rule here, with the reason, the day Bombjakten does it differently.
