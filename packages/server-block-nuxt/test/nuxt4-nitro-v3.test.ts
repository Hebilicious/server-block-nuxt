import { existsSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { $fetch, setup, useTestContext } from "@nuxt/test-utils/e2e"
import { describe, expect, it } from "vite-plus/test"

const rootDir = fileURLToPath(new URL("./fixtures/nuxt4-nitro-v3", import.meta.url))

describe("server-block-nuxt on Nuxt 4 (Nitro v3)", async () => {
  await setup({
    rootDir,
  })

  it("extracts and serves GET and POST server block routes on Nitro v3", async () => {
    expect(useTestContext().nuxt?._version).toMatch(/^4\./)
    expect(existsSync(join(rootDir, "app/server/.generated"))).toBe(false)
    expect(existsSync(join(rootDir, "server/.generated/api/message.get.ts"))).toBe(true)
    expect(existsSync(join(rootDir, "server/.generated/api/message.post.ts"))).toBe(true)

    await expect($fetch("/api/message")).resolves.toStrictEqual({ message: "Hello from Nitro v3" })
    await expect($fetch("/api/message", { method: "POST" })).resolves.toStrictEqual({
      message: "Posted to Nitro v3",
    })

    const html = await $fetch<string>("/message")
    expect(html).toContain("Nitro v3 Message: Hello from Nitro v3")
  })
})
