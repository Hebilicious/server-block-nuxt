<server lang="ts">
const message = "Hello from Nuxt 4"
export const GET = defineEventHandler(() => ({ message }))
</server>

<script setup lang="ts">
const { data } = await useFetch("/api/message")
</script>

<template>
  <div>Nuxt 4 Message: {{ data?.message }}</div>
</template>
