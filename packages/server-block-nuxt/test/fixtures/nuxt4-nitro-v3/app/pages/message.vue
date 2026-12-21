<server lang="ts">
const message = "Hello from Nitro v3"
export const GET = defineEventHandler(() => ({ message }))
export const POST = defineEventHandler(() => ({ message: "Posted to Nitro v3" }))
</server>

<script setup lang="ts">
const { data } = await useFetch("/api/message")
</script>

<template>
  <div>Nitro v3 Message: {{ data?.message }}</div>
</template>
