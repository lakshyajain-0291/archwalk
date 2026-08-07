# Contributing to archwalk

Thanks for helping. Issues and pull requests are both welcome; for anything larger than a fix, open an issue
first so we can agree on the shape before you write the code.

## Setup

```bash
corepack enable && pnpm install
pnpm playground                      # gallery, editor and docs at http://localhost:5174
pnpm -r typecheck && pnpm -r lint && pnpm -r test
pnpm size && pnpm check:packages     # gzip budgets; publint and arethetypeswrong
```

The playground and the packages' tests resolve the packages from `src/`, so no build is needed while you work.
The playground's `test` script also runs axe-core in Chrome on the built site (`CHROME_PATH`, default
`/usr/bin/google-chrome`).

## Ground rules

- `archwalk` (`packages/core`) has **no runtime dependencies**, and `@archwalk/react` peers on React only.
  three.js stays behind `@archwalk/react/three`, which must not import it statically.
- The SVG and the React figure come from the same `drawLayout` output: change the drawing there, not in a renderer.
- Accessibility is part of the feature: anything shown in the drawing must also be reachable from the text list
  or the step list, with the keyboard, and must not depend on colour alone.
- Every code sample in the docs is a file in `apps/playground/examples/` that a test runs.
- Record user-facing changes with `pnpm changeset`. Small, focused commits with
  [Conventional Commit](https://www.conventionalcommits.org/) messages (`feat:`, `fix:`, `docs:` …) please.

## Adding a node kind

1. `packages/core/src/types.ts`: add it to `ArchNodeKind`, with a word on what it is for.
2. `packages/core/src/validate.ts`: add it to `KINDS`, so `parseSpec` accepts it.
3. `packages/core/src/draw.ts`: give it a label in `KIND_LABEL` and, if it needs one, a shape in the node
   outline code (see how `store` gets a lid and `cluster` a second box).
4. `packages/react/src/three/AutoScene.tsx` and `autoLayout.ts`: its 3D shape and height.
5. Tests: a layout or drawing test in `packages/core/test/`, and a gallery spec in the playground that uses it.
6. `pnpm --filter playground reference` regenerates the spec reference page.

## Reporting a security problem

Please do not open an issue: see [SECURITY.md](SECURITY.md).

By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).
