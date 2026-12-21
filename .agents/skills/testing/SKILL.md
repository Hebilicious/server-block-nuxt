---
name: testing
description: Exercise Server Block Nuxt fixtures, extraction utilities, and Nitro route generation.
---

# Testing

Build with `moon run server-block-nuxt:build`. Run `moon run extract-sfc-block:test` for extraction unit tests and `moon run server-block-nuxt:test` for module tests. For focused fixture checks, run `pnpm exec vp test run test/nuxt3.test.ts`, `test/nuxt4.test.ts`, `test/nuxt4-dev.test.ts`, or `test/nuxt4-nitro-v3.test.ts` inside `packages/server-block-nuxt`. Verify real `<server>` blocks generate working Nitro routes, dev HMR reloads, and SSR output without a static `nitropack` runtime import.
