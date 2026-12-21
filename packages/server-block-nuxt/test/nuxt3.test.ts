import { fileURLToPath } from "node:url"
import { $fetch, setup, useTestContext } from "@nuxt/test-utils/e2e"
import { describe, expect, it } from "vite-plus/test"

describe("server-block-nuxt on Nuxt 3", async () => {
  await setup({
    rootDir: fileURLToPath(new URL("./fixtures/nuxt3", import.meta.url)),
  })

  it("boots Nuxt 3 and renders the page", async () => {
    expect(useTestContext().nuxt?._version).toMatch(/^3\./)
    const html = await $fetch<string>("/")
    expect(html).toContain("Hello World")
  })
})
