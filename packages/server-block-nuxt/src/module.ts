import { existsSync, promises as fsp } from "node:fs"
import { resolve as pathResolve } from "node:path"
import { addPlugin, addVitePlugin, createResolver, defineNuxtModule, useNitro } from "@nuxt/kit"
import ExtractSFCBlock, { extractBlockFromFile, extractBlocksFromDir } from "@hebilicious/extract-sfc-block"

import { loadFile } from "magicast"
import {
  type LowercaseSupportedMethod,
  SupportedMethods,
  getRoute,
  isPathInside,
  logger,
  makePathShortener,
  normalizeWatchPath,
  prepareGeneratedDirectory,
  writeHandlers,
} from "./utils.ts"

interface NitroHandlerEntry {
  method?: LowercaseSupportedMethod
  route?: string
  handler: string
  lazy?: boolean
}

interface NitroLike {
  options: {
    handlers: NitroHandlerEntry[]
  }
  hooks?: {
    callHook: (name: string, ...args: unknown[]) => Promise<unknown> | unknown
  }
}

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

    const extractConfig = {
      output: serverGeneratedDirectoryPath,
      sourceDir: pagesDirectoryPath,
      blockType: "server",
      defaultPath: "api",
    } as const

    logger.info(`Adding ${name} module...`)

    // 0. Create directories and .gitignore while preserving `.loader` for form-actions-nuxt
    await prepareGeneratedDirectory(serverGeneratedDirectoryPath)

    // 1. Add Volar plugin
    nuxt.options.typescript.tsConfig ||= {}
    nuxt.options.typescript.tsConfig.vueCompilerOptions ||= {}
    nuxt.options.typescript.tsConfig.vueCompilerOptions.plugins ||= []
    nuxt.options.typescript.tsConfig.vueCompilerOptions.plugins.push("@hebilicious/sfc-server-volar")

    // 2. Add vite extract-sfc-block plugin
    addVitePlugin(ExtractSFCBlock(extractConfig) as Parameters<typeof addVitePlugin>[0])

    let activeNitro: NitroLike | undefined
    let closed = false
    let updateQueue: Promise<void> = Promise.resolve()

    nuxt.hook("close", () => {
      closed = true
    })

    const enqueue = (task: () => Promise<void>) => {
      const next = updateQueue.then(async () => {
        if (closed) return
        await task()
      })
      updateQueue = next.catch(() => {})
      return next
    }

    const resolveNitro = (nitroInstance?: NitroLike): NitroLike | undefined => {
      if (nitroInstance) {
        activeNitro = nitroInstance
        return nitroInstance
      }
      if (activeNitro) return activeNitro
      try {
        activeNitro = useNitro() as unknown as NitroLike
        return activeNitro
      } catch {
        return undefined
      }
    }

    const reloadNitro = async (nitro: NitroLike) => {
      if (!nuxt.options.dev || closed) return
      // Nitro v2 listens on `rollup:reload`; Nitro v3 listens on `build:reload`.
      await nitro.hooks?.callHook("rollup:reload")
      await nitro.hooks?.callHook("build:reload")
    }

    const addHandlers = async (rawPath: string, event?: string, nitroInstance?: NitroLike) => {
      const filePath = pathResolve(rawPath)
      if (!existsSync(filePath)) return
      if (!isPathInside(filePath, serverGeneratedDirectoryPath)) return
      if (!filePath.endsWith(".ts")) return
      if (isPathInside(filePath, loaderDirectoryPath)) return
      if (SupportedMethods.map((m) => `.${m.toLowerCase()}.ts`).some((s) => filePath.endsWith(s))) return

      const nitro = resolveNitro(nitroInstance)
      if (!nitro) return

      logger.info(`[update] '@${event}'`, shortened(filePath))
      const route = getRoute(filePath, serverGeneratedDirectoryPath)
      const file = await loadFile(filePath)
      let needsReload = false
      if (file) {
        logger.info(`[update]: Adding new handler(s) @${route}`)
        const handlers = await writeHandlers(file, filePath, serverGeneratedDirectoryPath)
        for (const handler of handlers) {
          const existing = nitro.options.handlers.find((h) => h.handler === handler.handler)
          if (handler.changed || !existing) {
            needsReload = true
            logger.success(
              `[update] Wrote ${handler.method} handler @${handler.route} : ${shortened(handler.handler)}`,
            )
          }
          if (!existing) {
            nitro.options.handlers.push({
              method: handler.method,
              route: handler.route,
              handler: handler.handler,
              lazy: true,
            })
          }
        }
      }

      if (needsReload && event !== "build:before" && event !== "nitro:build:before") {
        await reloadNitro(nitro)
      }

      logger.info(
        "[update]: Nitro Handlers \n",
        nitro.options.handlers.map((h) => h.route),
      )
    }

    const scanGeneratedHandlers = async (event: string, nitro?: NitroLike) => {
      for await (const generatedPath of walkFiles(serverGeneratedDirectoryPath)) {
        await addHandlers(generatedPath, event, nitro)
      }
    }

    nuxt.hook("nitro:init", (nitro) => {
      activeNitro = nitro as unknown as NitroLike
    })

    // 3. Extract existing <server> blocks and register handlers before Nitro builds (works in dev, prod, Nitro v2 & v3)
    nuxt.hook("build:before", async () => {
      extractBlocksFromDir(nuxt.options.rootDir, pagesDirectoryPath, extractConfig)
      await scanGeneratedHandlers("build:before")
    })

    nuxt.hook("nitro:build:before", async (nitro) => {
      extractBlocksFromDir(nuxt.options.rootDir, pagesDirectoryPath, extractConfig)
      await scanGeneratedHandlers("nitro:build:before", nitro as unknown as NitroLike)
    })

    // 4. Watch pages and generated directories, split handlers and reload Nitro in dev mode
    nuxt.hook("builder:watch", async (event, watchPath) => {
      await enqueue(async () => {
        try {
          const resolvedPath = normalizeWatchPath(watchPath, {
            srcDir: nuxt.options.srcDir,
            rootDir: nuxt.options.rootDir,
            serverGeneratedDir: serverGeneratedDirectoryPath,
          })
          if (resolvedPath.endsWith(".vue") && isPathInside(resolvedPath, pagesDirectoryPath)) {
            const extracted = extractBlockFromFile(nuxt.options.rootDir, resolvedPath, extractConfig)
            if (extracted.outputPath) {
              await addHandlers(extracted.outputPath, event)
            }
            return
          }
          await addHandlers(resolvedPath, event)
        } catch (error) {
          logger.error(`error while handling '${event}'`, error)
        }
      })
    })

    addPlugin(resolve("./runtime/plugin"))

    logger.success(`Added ${name} module successfully.`)
  },
})
