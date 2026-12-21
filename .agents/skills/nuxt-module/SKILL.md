---
name: nuxt-module
description: Maintain this Moon and pnpm Nuxt module workspace, adapted from Hebilicious/nuxt-module-template.
---

# Nuxt Module

Read `packages/server-block-nuxt/AGENTS.md`. Register Vite plugins, Nitro hooks, Volar config, and app plugins in `src/module.ts`. Import runtime helpers from `#app`, never `#imports`. Keep `extract-sfc-block` built before `server-block-nuxt:prepare` and `server-block-nuxt:build`. Verify changes with `moon run server-block-nuxt:build server-block-nuxt:typecheck server-block-nuxt:lint server-block-nuxt:test`. Release through Kazix and `.github/workflows/release.yaml`.
