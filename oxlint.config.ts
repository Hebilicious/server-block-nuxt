import { defineConfig } from "oxlint"

export default defineConfig({
  categories: { correctness: "error" },
  ignorePatterns: ["**/.nuxt/**", "**/.output/**", "**/dist/**", ".tmp/**", ".worktrees/**"],
})
