<server lang="ts">
const message = "Hello from Nuxt 3"
export const GET = defineEventHandler(() => ({ message }))
</server>

<script setup lang="ts">
const { data } = await useFetch("/api/message")
</script>

<template>
  <div>Nuxt 3 Message: {{ data?.message }}</div>
</template>
