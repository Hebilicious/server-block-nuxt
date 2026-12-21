import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { parseModule } from "magicast"
import { describe, expect, it } from "vite-plus/test"
import { getRoute, normalizeWatchPath, prepareGeneratedDirectory, writeHandlers } from "../src/utils.ts"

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

  it("isolates GET, POST, and loader exports into separate files without cross-export leakage", async () => {
    const tempDir = mkdtempSync(join(tmpdir(), "server-block-nuxt-handlers-"))
    try {
      const generatedDir = join(tempDir, "server", ".generated")
      const sourcePath = join(generatedDir, "api", "message.ts")
      const mod = parseModule(`
        const shared = "ok"
        export const GET = () => ({ method: "GET", shared })
        export const POST = () => ({ method: "POST", shared })
        export const loader = () => ({ loader: shared })
      `)
      const first = await writeHandlers(mod, sourcePath, generatedDir)
      expect(first.map((h) => [h.method, h.route, h.changed])).toStrictEqual([
        ["get", "/api/message", true],
        ["post", "/api/message", true],
        ["get", "/_nitro/loader/message", true],
      ])
      const getSource = readFileSync(join(generatedDir, "api", "message.get.ts"), "utf8")
      const postSource = readFileSync(join(generatedDir, "api", "message.post.ts"), "utf8")
      expect(getSource).toContain("export default")
      expect(getSource).not.toContain("export const POST")
      expect(postSource).toContain("export default")
      expect(postSource).not.toContain("export const GET")

      // Writing identical source a second time reports changed=false
      const second = await writeHandlers(mod, sourcePath, generatedDir)
      expect(second.every((h) => h.changed === false)).toBe(true)
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })
})
