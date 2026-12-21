<server lang="ts">
const message = "Hello from Nuxt 4"
const posted = "Posted to Nuxt 4"
export const GET = defineEventHandler(() => ({ message }))
export const POST = defineEventHandler(() => ({ message: posted }))
export const loader = defineEventHandler(() => ({ loaderData: "Nuxt 4 loader" }))
</server>

<script setup lang="ts">
const { data } = await useFetch("/api/message")
</script>

<template>
  <div>Nuxt 4 Message: {{ data?.message }}</div>
</template>
