import { existsSync, promises as fsp } from "node:fs"
import { resolve as pathResolve } from "node:path"
import { addPlugin, addVitePlugin, createResolver, defineNuxtModule, useNitro } from "@nuxt/kit"
import ExtractSFCBlock from "@hebilicious/extract-sfc-block"

import { loadFile } from "magicast"
import { type Nitro, type NitroEventHandler, writeTypes } from "nitropack"
import {
  SupportedMethods,
  getRoute,
  isPathInside,
  logger,
  makePathShortener,
  normalizeWatchPath,
  prepareGeneratedDirectory,
  writeHandlers,
} from "./utils.ts"

async function* walkFiles(dir: string): AsyncGenerator<string> {
  if (!existsSync(dir)) return
  const entries = await fsp.readdir(dir, { withFileTypes: true })
  for (const entry of entries) {
    const res = pathResolve(dir, entry.name)
    if (entry.isDirectory()) yield* walkFiles(res)
    else yield res
  }
}

const name = "server-block"

export default defineNuxtModule({
  meta: {
    name,
    compatibility: { nuxt: ">=3.0.0" },
  },
  async setup(_userOptions, nuxt) {
    const { resolve } = createResolver(import.meta.url)
    const serverDir = nuxt.options.serverDir || pathResolve(nuxt.options.rootDir, "server")
    const serverGeneratedDirectoryPath = pathResolve(serverDir, ".generated")
    const loaderDirectoryPath = pathResolve(serverGeneratedDirectoryPath, ".loader")
    const pagesDirectoryPath = pathResolve(nuxt.options.srcDir, nuxt.options.dir?.pages || "pages")
    const shortened = makePathShortener(nuxt.options.rootDir)

    logger.info(`Adding ${name} module...`)

    // 0. Create directories and .gitignore while preserving `.loader` for form-actions-nuxt
    await prepareGeneratedDirectory(serverGeneratedDirectoryPath)

    // 1. Add Volar plugin
    nuxt.options.typescript.tsConfig ||= {}
    nuxt.options.typescript.tsConfig.vueCompilerOptions ||= {}
    nuxt.options.typescript.tsConfig.vueCompilerOptions.plugins ||= []
    nuxt.options.typescript.tsConfig.vueCompilerOptions.plugins.push("@hebilicious/sfc-server-volar")

    // 2. Add vite extract-sfc-block plugin
    addVitePlugin(
      ExtractSFCBlock({
        output: serverGeneratedDirectoryPath,
        sourceDir: pagesDirectoryPath,
        blockType: "server",
        defaultPath: "api",
      }) as Parameters<typeof addVitePlugin>[0],
    )

    const allHandlers = new Map<string, NitroEventHandler>()

    const addHandlers = async (rawPath: string, event?: string, nitroInstance?: Nitro) => {
      const filePath = pathResolve(rawPath)
      if (!existsSync(filePath)) return
      if (!isPathInside(filePath, serverGeneratedDirectoryPath)) return
      if (!filePath.endsWith(".ts")) return
      if (isPathInside(filePath, loaderDirectoryPath)) return
      if (SupportedMethods.map((m) => `.${m.toLowerCase()}.ts`).some((s) => filePath.endsWith(s))) return

      const nitro = nitroInstance ?? useNitro()
      logger.info(`[update] '@${event}'`, shortened(filePath))
      const route = getRoute(filePath, serverGeneratedDirectoryPath)
      const file = await loadFile(filePath)
      if (file) {
        logger.info(`[update]: Adding new handler(s) @${route}`)
        const handlers = await writeHandlers(file, filePath, serverGeneratedDirectoryPath)
        for (const handler of handlers) {
          logger.success(
            `[update] Wrote ${handler.method} handler @${handler.route} : ${shortened(handler.handler)}`,
          )
          allHandlers.set(handler.handler, handler)
          if (nitro.options.handlers.find((h) => h.handler === handler.handler)) continue
          nitro.options.handlers.push({ ...handler, lazy: true })
        }
      }
      await writeTypes(nitro)
      logger.info(
        "[update]: Nitro Handlers \n",
        nitro.options.handlers.map((h) => h.route),
      )
    }

    const scanGeneratedHandlers = async (event: string, nitro?: Nitro) => {
      for await (const generatedPath of walkFiles(serverGeneratedDirectoryPath)) {
        await addHandlers(generatedPath, event, nitro)
      }
    }

    // 3. Register handlers before build and before Nitro builds (after Vite extraction)
    nuxt.hook("build:before", async () => {
      await scanGeneratedHandlers("build:before")
    })

    nuxt.hook("nitro:build:before", async (nitro) => {
      await scanGeneratedHandlers("nitro:build:before", nitro as Nitro)
    })

    // 4. Watch directories, split handlers and add them to Nitro/Nuxt
    nuxt.hook("builder:watch", async (event, watchPath) => {
      try {
        const resolvedPath = normalizeWatchPath(watchPath, {
          srcDir: nuxt.options.srcDir,
          rootDir: nuxt.options.rootDir,
          serverGeneratedDir: serverGeneratedDirectoryPath,
        })
        await addHandlers(resolvedPath, event)
      } catch (error) {
        logger.error(`error while handling '${event}'`, error)
      }
    })

    addPlugin(resolve("./runtime/plugin"))

    logger.success(`Added ${name} module successfully.`)
  },
})
