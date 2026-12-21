<server lang="ts" path="/custom/hello">
export const GET = defineEventHandler(() => ({ ok: true, source: "nuxt4-custom" }))
</server>

<template>
  <div>Custom Nuxt 4 page</div>
</template>
