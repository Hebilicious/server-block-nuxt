import type { SFCBlock } from "vue/compiler-sfc"
import { describe, expect, it } from "vite-plus/test"
import { getExtractionInfo, parseVueRequest } from "../src/utils"

describe("extract-sfc-block utils", () => {
  it("parses custom block vue requests", () => {
    const parsed = parseVueRequest("/app/pages/message.vue?vue&type=server&index=0&lang.ts")
    expect(parsed.filename).toBe("/app/pages/message.vue")
    expect(parsed.query.vue).toBe(true)
    expect(parsed.query.type).toBe("server")
    expect(parsed.query.index).toBe(0)
  })

  it("computes extraction paths for Nuxt 3 pages and custom paths", () => {
    const block = { type: "server", content: "", attrs: {}, lang: "ts" } as unknown as SFCBlock
    const info = getExtractionInfo(
      "/project",
      "/project/pages/message.vue",
      { output: "server/.generated", sourceDir: "pages", blockType: "server", defaultPath: "api" },
      block,
    )
    expect(info.outputPath).toBe("/project/server/.generated/api/message.ts")

    const customBlock = {
      type: "server",
      content: "",
      attrs: { path: "/custom/hello" },
      lang: "ts",
    } as unknown as SFCBlock
    const customInfo = getExtractionInfo(
      "/project",
      "/project/pages/message.vue",
      { output: "server/.generated", sourceDir: "pages", blockType: "server", defaultPath: "api" },
      customBlock,
    )
    expect(customInfo.outputPath).toBe("/project/server/.generated/custom/hello.ts")
  })

  it("supports Nuxt 4 app/pages sourceDir and root server/.generated output", () => {
    const block = { type: "server", content: "", attrs: {}, lang: "ts" } as unknown as SFCBlock
    const info = getExtractionInfo(
      "/project",
      "/project/app/pages/nested/message.vue",
      {
        output: "/project/server/.generated",
        sourceDir: "/project/app/pages",
        blockType: "server",
        defaultPath: "api",
      },
      block,
    )
    expect(info.outputPath).toBe("/project/server/.generated/api/nested/message.ts")
  })

  it("returns null outputPath for files outside sourceDir without a custom path", () => {
    const block = { type: "server", content: "", attrs: {}, lang: "ts" } as unknown as SFCBlock
    const info = getExtractionInfo(
      "/project",
      "/project/app/components/Card.vue",
      {
        output: "/project/server/.generated",
        sourceDir: "/project/app/pages",
        blockType: "server",
        defaultPath: "api",
      },
      block,
    )
    expect(info.outputPath).toBeNull()
    expect(info.outputDirectory).toBeNull()
  })
})
