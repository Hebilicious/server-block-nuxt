import path from "node:path"

import type { PluginOption, ResolvedConfig } from "vite"
import type { SFCBlock } from "vue/compiler-sfc"

import createCache from "./cache"
import type { ExtractionResult, PluginConfig } from "./utils"
import {
  extractBlockFromFile,
  extractBlocksFromDir,
  getExtractionInfo,
  logger,
  parseVueRequest,
  pluginName,
  writeExtractedBlock,
} from "./utils"

export { extractBlockFromFile, extractBlocksFromDir }
export type { ExtractionResult, PluginConfig }

export default function vueExtractSFCServer(pluginConfig: PluginConfig): PluginOption {
  const findBlockType = (block: SFCBlock) => block.type === pluginConfig.blockType
  let config: ResolvedConfig
  let cache: ReturnType<typeof createCache>
  return {
    name: `vite:${pluginName}`,

    configResolved(resolvedConfig) {
      config = resolvedConfig
    },

    buildStart() {
      cache = createCache(config)
    },
    load(id) {
      // Only match vue files
      const match = id.match(/^(.*)[/\\]([^/\\]+)\.vue$/)
      if (!match) return
      const filename = path.isAbsolute(id) ? id : path.resolve(config.root, id)

      const sfc = cache.getSFC(filename)
      const extractBlock = sfc.customBlocks.find(findBlockType)
      if (extractBlock) {
        logger.info(`Extracting block @ ${filename}`)
        const { outputPath } = getExtractionInfo(config.root, filename, pluginConfig, extractBlock)
        if (outputPath && writeExtractedBlock(outputPath, extractBlock.content)) {
          logger.success("Generated file: ", outputPath)
        }
      }
    },

    transform(code, id) {
      const request = parseVueRequest(id)
      if (request.query.type === pluginConfig.blockType) {
        logger.info(`Transforming "${pluginConfig.blockType}" block...`)
        return {
          code: "export default {}",
          map: { mappings: "" },
        }
      }
    },

    async handleHotUpdate({ modules, read, file, server }) {
      if (!cache.hasFile(file)) return modules

      logger.info("Cache hit !", file)
      const serverModules = new Set(modules.filter((m) => m.url.includes(`&type=${pluginConfig.blockType}&`)))
      const sfc = cache.getSFC(file)
      const extractBlock = sfc.customBlocks.find(findBlockType)
      if (extractBlock) {
        const { outputPath } = getExtractionInfo(config.root, file, pluginConfig, extractBlock)
        if (outputPath) {
          const newSFC = cache.updateCodeSFC(file, await read())
          const nextBlock = newSFC.customBlocks.find(findBlockType)
          if (nextBlock && writeExtractedBlock(outputPath, nextBlock.content)) {
            logger.success("Updated file", outputPath)
          }
          const mainModule = server.moduleGraph.getModuleById(file)
          if (mainModule) {
            serverModules.add(mainModule)
            logger.success("Updated module", mainModule.url)
          }
        }
        return [...serverModules]
      }
    },
  }
}
