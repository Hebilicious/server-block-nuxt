import { defineNuxtPlugin } from "#app"

export default defineNuxtPlugin((nuxt) => {
  nuxt.hook("app:suspense:resolve", async () => {
    await nuxt.callHook("app:data:refresh")
  })
})
