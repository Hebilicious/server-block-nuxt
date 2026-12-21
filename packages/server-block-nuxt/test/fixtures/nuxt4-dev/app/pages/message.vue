<server lang="ts">
const version = "v1"
export const GET = defineEventHandler(() => ({ version }))
export const POST = defineEventHandler(() => ({ method: "POST", version }))
</server>

<template>
  <div>Nuxt 4 Dev Page</div>
</template>
