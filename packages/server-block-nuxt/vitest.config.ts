import { defineConfig } from "vite-plus/test/config"

export default defineConfig({
  test: {
    environment: "node",
    hookTimeout: 120_000,
    include: ["test/**/*.test.ts"],
    retry: 0,
  },
})
