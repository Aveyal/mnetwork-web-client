<script setup>
import { inject } from 'vue'

const closeW = inject('adminCloseWindow')

function close() {
  closeW(props.window)
}

const props = defineProps({
  content: { type: String, default: 'No further information.' },
  type: { type: String, default: 'info' },
  window: { type: Number, required: true },
})
</script>

<template>
  <div class="all-wrapper">
    <div class="msg-wrapper">
      <div :class="`ui-icon ${props.type}`"></div>
      <span>{{ content }}</span>
    </div>
    <div class="options-wrapper">
      <button @click="close">OK</button>
    </div>
  </div>
</template>

<style scoped>
.all-wrapper {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  gap: 10px;
}

.msg-wrapper {
  display: flex;
  align-items: center;
  width: 90%;
  margin: auto;
  flex-grow: 1;
  gap: 20px;
}

.msg-wrapper span {
  font-size: 0.9rem;
  opacity: 0.6;
}

.options-wrapper {
  display: flex;
  align-items: center;
  flex-grow: 1;
  max-height: 32px;
  justify-content: center;
}

.options-wrapper button {
  width: 20%;
}

.ui-icon {
  width: 48px;
  height: 48px;
}

.ui-icon.error {
  -webkit-mask-image: url('@/assets/error.svg');
  mask-image: url('@/assets/error.svg');
}

.ui-icon.warning {
  -webkit-mask-image: url('@/assets/warning.svg');
  mask-image: url('@/assets/warning.svg');
}

.ui-icon.info {
  -webkit-mask-image: url('@/assets/info.svg');
  mask-image: url('@/assets/info.svg');
}
</style>
