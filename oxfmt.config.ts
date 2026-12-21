import { defineConfig } from "oxfmt"

export default defineConfig({
  semi: false,
  printWidth: 110,
  ignorePatterns: ["**/.nuxt/**", "**/.output/**", "**/dist/**", ".tmp/**", ".worktrees/**"],
})
