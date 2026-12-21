import { existsSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { $fetch, setup, useTestContext } from "@nuxt/test-utils/e2e"
import { describe, expect, it } from "vite-plus/test"

const rootDir = fileURLToPath(new URL("./fixtures/nuxt4", import.meta.url))

describe("server-block-nuxt on Nuxt 4", async () => {
  await setup({
    rootDir,
  })

  it("writes generated routes to root server/.generated (not app/server/.generated) and serves API routes", async () => {
    expect(useTestContext().nuxt?._version).toMatch(/^4\./)
    expect(existsSync(join(rootDir, "app/server/.generated"))).toBe(false)
    expect(existsSync(join(rootDir, "server/.generated/api/message.get.ts"))).toBe(true)
    await expect($fetch("/api/message")).resolves.toStrictEqual({ message: "Hello from Nuxt 4" })
    await expect($fetch("/custom/hello")).resolves.toStrictEqual({ ok: true, source: "nuxt4-custom" })
    const html = await $fetch<string>("/message")
    expect(html).toContain("Nuxt 4 Message: Hello from Nuxt 4")
  })
})
