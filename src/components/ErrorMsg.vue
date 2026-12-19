<script setup>
const props = defineProps({
  detail: { type: String, required: true },
})
</script>

<template>
  <p>{{ props.detail }}</p>
</template>
