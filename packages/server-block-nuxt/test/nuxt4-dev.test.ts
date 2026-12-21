import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { $fetch, setup } from "@nuxt/test-utils/e2e"
import { describe, expect, it } from "vite-plus/test"

const rootDir = fileURLToPath(new URL("./fixtures/nuxt4-dev", import.meta.url))
const pagePath = join(rootDir, "app/pages/message.vue")

async function waitForMessageVersion(expected: string, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs
  let lastError: unknown
  let lastValue: unknown
  while (Date.now() < deadline) {
    try {
      const value = await $fetch<{ version?: string }>("/api/message")
      lastValue = value
      if (value?.version === expected) return value
    } catch (error) {
      lastError = error
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error(
    `Timed out waiting for /api/message version=${expected}; lastValue=${JSON.stringify(lastValue)} lastError=${String(lastError)}`,
  )
}

describe("server-block-nuxt in nuxt dev on Nuxt 4", async () => {
  await setup({
    rootDir,
    dev: true,
  })

  it("serves initial GET/POST server block routes and hot-reloads on page edit", async () => {
    const initial = await waitForMessageVersion("v1")
    expect(initial).toStrictEqual({ version: "v1" })
    await expect($fetch("/api/message", { method: "POST" })).resolves.toStrictEqual({
      method: "POST",
      version: "v1",
    })

    const originalSource = readFileSync(pagePath, "utf8")
    try {
      writeFileSync(pagePath, originalSource.replace('const version = "v1"', 'const version = "v2"'))
      const updated = await waitForMessageVersion("v2")
      expect(updated).toStrictEqual({ version: "v2" })
      await expect($fetch("/api/message", { method: "POST" })).resolves.toStrictEqual({
        method: "POST",
        version: "v2",
      })
    } finally {
      writeFileSync(pagePath, originalSource)
      await waitForMessageVersion("v1")
    }
  })
})
