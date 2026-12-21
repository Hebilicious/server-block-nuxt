# @hebilicious/server-block-nuxt

## Module and runtime

Use `@nuxt/kit` in `src/module.ts` to register the Vite extraction plugin (`@hebilicious/extract-sfc-block`), Nitro handlers, Volar plugin entry, and the runtime plugin (`src/runtime/plugin.ts`). Resolve runtime files with `createResolver(import.meta.url)` and keep runtime imports pointing to `#app` rather than `#imports`.

Preserve Nuxt 3 and Nuxt 4 compatibility (`compatibility.nuxt: ">=3.0.0"`). Resolve generated server outputs against `nuxt.options.serverDir`, resolve page sources against `nuxt.options.srcDir` + `nuxt.options.dir.pages`, and normalize `builder:watch` paths for both relative (Nuxt 3) and absolute (Nuxt 4) emissions. Keep `server/.generated/.loader` intact on setup so `@hebilicious/form-actions-nuxt` works in any module order.

## Verification

Run `moon run server-block-nuxt:build` before testing consumers; fixtures import the built workspace package. Exercise Nuxt 3 in `test/nuxt3.test.ts`, Nuxt 4 (Nitro v2) in `test/nuxt4.test.ts`, Nuxt 4 `dev` mode + HMR in `test/nuxt4-dev.test.ts`, and Nuxt 4 (Nitro v3) in `test/nuxt4-nitro-v3.test.ts`. Keep `src/module.ts` free of static runtime imports from `nitropack`. Run `moon run server-block-nuxt:lint server-block-nuxt:typecheck server-block-nuxt:test` for module changes, and keep both ESM and CommonJS entry points usable.
