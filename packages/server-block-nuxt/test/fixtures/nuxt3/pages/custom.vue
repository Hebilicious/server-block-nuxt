<server lang="ts" path="/custom/hello">
export const GET = defineEventHandler(() => ({ ok: true, source: "nuxt3-custom" }))
</server>

<template>
  <div>Custom Nuxt 3 page</div>
</template>
