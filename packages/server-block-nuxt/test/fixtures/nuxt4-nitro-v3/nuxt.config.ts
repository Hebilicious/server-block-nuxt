export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  modules: ["@hebilicious/server-block-nuxt"],
  server: {
    builder: "@nuxt/nitro-v3-server",
  },
})
