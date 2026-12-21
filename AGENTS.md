# Server Block Nuxt

This monorepo maintains three published packages under `packages/`:

- `packages/server-block-nuxt` (`@hebilicious/server-block-nuxt`) — the Nuxt module. Read `packages/server-block-nuxt/AGENTS.md` before changing the module.
- `packages/extract-sfc-block` (`@hebilicious/extract-sfc-block`) — Vite plugin extracting custom SFC blocks into generated files.
- `packages/sfc-server-volar` (`@hebilicious/sfc-server-volar`) — Volar plugin enabling IDE tooling inside `<server>` blocks.

## Development

Install the pinned toolchain with `proto install`, then run `pnpm install --frozen-lockfile`. Tool versions live in `.prototools`. Workspace development dependencies use the catalogs in `pnpm-workspace.yaml`. Preserve published package peer ranges independently of development pins.

- `moon run server-block-nuxt:build` builds `@hebilicious/extract-sfc-block`, prepares Nuxt types, builds `@hebilicious/server-block-nuxt` with `tsdown`, and copies the root `README.md` into the package.
- `moon run app:format` formats TypeScript and config files with Oxfmt. Check formatting with `moon run app:format-check`.
- `moon run :lint :typecheck` runs Oxlint and TypeScript / `vue-tsc` checks across packages.
- `moon run extract-sfc-block:test server-block-nuxt:test` runs unit and Nuxt integration tests.
- `moon run app:verify` is the complete GitHub Actions check. Run focused tests locally and verify CI on the PR head.

## Releases

The three packages share a Kazix fixed version group (`v{version}`) configured in `kazix.pkl`. For a publishable change, run `kazix note add` and select the affected package(s). Validate with `kazix check` and inspect `kazix release plan`. Kazix maintains the release PR against `main`; merging it creates the `vX.Y.Z` tag and triggers `.github/workflows/release.yaml`, which verifies the workspace and publishes packed tarballs through npm Trusted Publishing. Confirm the tag workflow and npm registry versions before announcing a release.

For maintenance, issue triage, PRs, modernization and releases, read the [Nestor skill](.agents/skills/nestor/SKILL.md).
