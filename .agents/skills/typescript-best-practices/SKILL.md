---
name: typescript-best-practices
description: Check TypeScript contracts for Server Block Nuxt packages and consumer apps.
---

# Typescript Best Practices

Use type-only imports for Nuxt, Nitro, Vite, and Vue compiler contracts. Keep published types and peer ranges compatible across Nuxt 3 and Nuxt 4. Validate parsed paths and external data before narrowing. Run `moon run :typecheck` to verify `extract-sfc-block`, `sfc-server-volar`, and `server-block-nuxt` (including generated `.nuxt` declarations).
