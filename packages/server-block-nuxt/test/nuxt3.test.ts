import { existsSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { $fetch, setup, useTestContext } from "@nuxt/test-utils/e2e"
import { describe, expect, it } from "vite-plus/test"

const rootDir = fileURLToPath(new URL("./fixtures/nuxt3", import.meta.url))

describe("server-block-nuxt on Nuxt 3", async () => {
  await setup({
    rootDir,
  })

  it("extracts server blocks into server/.generated and serves API routes on Nuxt 3", async () => {
    expect(useTestContext().nuxt?._version).toMatch(/^3\./)
    expect(existsSync(join(rootDir, "server/.generated/api/message.get.ts"))).toBe(true)
    await expect($fetch("/api/message")).resolves.toStrictEqual({ message: "Hello from Nuxt 3" })
    await expect($fetch("/custom/hello")).resolves.toStrictEqual({ ok: true, source: "nuxt3-custom" })
    const html = await $fetch<string>("/message")
    expect(html).toContain("Nuxt 3 Message: Hello from Nuxt 3")
  })
})
