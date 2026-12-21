import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, expect, it } from "vite-plus/test"
import { getRoute, normalizeWatchPath, prepareGeneratedDirectory } from "../src/utils.ts"

describe("server-block-nuxt utils", () => {
  it("normalizes relative (Nuxt 3) and absolute (Nuxt 4) builder:watch paths", () => {
    const nuxt3Options = {
      srcDir: "/project",
      rootDir: "/project",
      serverGeneratedDir: "/project/server/.generated",
    }
    expect(normalizeWatchPath("server/.generated/api/message.ts", nuxt3Options)).toBe(
      "/project/server/.generated/api/message.ts",
    )
    expect(normalizeWatchPath("/project/server/.generated/api/message.ts", nuxt3Options)).toBe(
      "/project/server/.generated/api/message.ts",
    )

    const nuxt4Options = {
      srcDir: "/project/app",
      rootDir: "/project",
      serverGeneratedDir: "/project/server/.generated",
    }
    expect(normalizeWatchPath("/project/server/.generated/api/message.ts", nuxt4Options)).toBe(
      "/project/server/.generated/api/message.ts",
    )
    expect(normalizeWatchPath("server/.generated/api/message.ts", nuxt4Options)).toBe(
      "/project/server/.generated/api/message.ts",
    )
  })

  it("extracts routes relative to the configured generated directory", () => {
    expect(getRoute("/project/server/.generated/api/message.ts", "/project/server/.generated")).toBe(
      "/api/message",
    )
    expect(
      getRoute("/project/custom-server/.generated/custom/hello.ts", "/project/custom-server/.generated"),
    ).toBe("/custom/hello")
  })

  it("preserves existing .loader directory while cleaning stale generated handlers", async () => {
    const tempDir = mkdtempSync(join(tmpdir(), "server-block-nuxt-"))
    try {
      const generatedDir = join(tempDir, "server", ".generated")
      const loaderDir = join(generatedDir, ".loader")
      const staleApiDir = join(generatedDir, "api")
      mkdirSync(loaderDir, { recursive: true })
      mkdirSync(staleApiDir, { recursive: true })
      writeFileSync(join(loaderDir, "index.get.ts"), "export default {}")
      writeFileSync(join(staleApiDir, "stale.get.ts"), "export default {}")

      await prepareGeneratedDirectory(generatedDir)

      expect(existsSync(join(loaderDir, "index.get.ts"))).toBe(true)
      expect(existsSync(staleApiDir)).toBe(false)
      expect(existsSync(join(generatedDir, ".gitignore"))).toBe(true)
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })
})
