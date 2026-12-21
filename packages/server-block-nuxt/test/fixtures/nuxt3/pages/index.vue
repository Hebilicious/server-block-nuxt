<server lang="ts">
const message = "Hello from Nuxt 3 server block"
export const GET = defineEventHandler(() => ({ message }))
</server>

<script setup lang="ts">
const { data } = await useFetch("/api/index")
</script>

<template>
  <div>Hello World {{ data?.message }}</div>
</template>
