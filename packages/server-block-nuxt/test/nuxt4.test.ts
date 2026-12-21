import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { $fetch, setup, useTestContext } from "@nuxt/test-utils/e2e"
import { describe, expect, it } from "vite-plus/test"

const rootDir = fileURLToPath(new URL("./fixtures/nuxt4", import.meta.url))
const moduleDistPath = fileURLToPath(new URL("../dist/module.mjs", import.meta.url))

describe("server-block-nuxt on Nuxt 4 (Nitro v2)", async () => {
  await setup({
    rootDir,
  })

  it("has no runtime dependency on nitropack in the built module", () => {
    const built = readFileSync(moduleDistPath, "utf8")
    expect(built).not.toMatch(/from\s+["']nitropack["']/)
    expect(built).not.toMatch(/import\(["']nitropack["']\)/)
  })

  it("writes generated routes to root server/.generated and serves GET, POST, loader, and custom routes", async () => {
    expect(useTestContext().nuxt?._version).toMatch(/^4\./)
    expect(existsSync(join(rootDir, "app/server/.generated"))).toBe(false)
    expect(existsSync(join(rootDir, "server/.generated/api/message.get.ts"))).toBe(true)
    expect(existsSync(join(rootDir, "server/.generated/api/message.post.ts"))).toBe(true)
    expect(existsSync(join(rootDir, "server/.generated/.loader/message.get.ts"))).toBe(true)

    await expect($fetch("/api/message")).resolves.toStrictEqual({ message: "Hello from Nuxt 4" })
    await expect($fetch("/api/message", { method: "POST" })).resolves.toStrictEqual({
      message: "Posted to Nuxt 4",
    })
    await expect($fetch("/_nitro/loader/message")).resolves.toStrictEqual({
      loaderData: "Nuxt 4 loader",
    })
    await expect($fetch("/custom/hello")).resolves.toStrictEqual({ ok: true, source: "nuxt4-custom" })

    const html = await $fetch<string>("/message")
    expect(html).toContain("Nuxt 4 Message: Hello from Nuxt 4")
  })
})
