<script setup>
import { ref } from 'vue'

const emit = defineEmits(['close', 'confirm', 'cancel'])

const inputValue = ref('')

function cancel() {
  emit('cancel')
  emit('close')
}

function confirm() {
  const nickname = inputValue.value.trim()

  if (!nickname) {
    return
  }

  if (/\s/.test(nickname)) {
    return
  }

  emit('confirm', nickname)
}
</script>

<template>
  <div class="popup-msg">
    <h3>Choose a guest nickname</h3>

    <div class="content">
      <div class="ui-icon question-icon"></div>

      <div class="text">
        <p>
          You have not signed in. To create threads or posts, you first have to choose a guest
          nickname, or sign in.
        </p>

        <input
          v-model="inputValue"
          class="popup-input"
          type="text"
          placeholder="Enter guest nickname (Spaces not allowed)"
          @keyup.enter="confirm"
        />
      </div>
    </div>

    <div class="button-row">
      <button type="button" class="secondary-button" @click="cancel">Cancel</button>

      <button
        type="button"
        class="primary-button"
        :disabled="!inputValue.trim() || /\s/.test(inputValue)"
        @click="confirm"
      >
        Confirm
      </button>
    </div>
  </div>
</template>

<style scoped>
.popup-msg {
  background-color: var(--whites);
  max-width: 600px;
  border-radius: 10px;
  box-shadow: 0 0 10px 10px #0002;
  margin: auto;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.popup-msg h3 {
  padding: 16px;
}

.popup-msg .content {
  padding: 20px;
  padding-right: 40px;
  height: 100%;
  display: flex;
  align-items: center;
  gap: 24px;
}

.content .text {
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: 12px;
}

.content .text p {
  white-space: pre-line;
}

.popup-input {
  width: 100%;
  box-sizing: border-box;
  padding: 10px 12px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  background: var(--whites);
  color: inherit;
  font: inherit;
}

.button-row {
  display: flex;
  justify-content: space-between;
  margin: 20px;
  gap: 10px;
  width: calc(100% - 40px);
}

.button-row button {
  width: 100%;
}

.primary-button,
.secondary-button {
  outline: 1px solid var(--border-color);
}

.primary-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.info-icon {
  -webkit-mask-image: url('@/assets/info.svg');
  mask-image: url('@/assets/info.svg');
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  width: 64px;
  height: 64px;
}

.warning-icon {
  -webkit-mask-image: url('@/assets/warning.svg');
  mask-image: url('@/assets/warning.svg');
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  width: 64px;
  height: 64px;
  background-color: #fa1;
}

.error-icon {
  -webkit-mask-image: url('@/assets/error.svg');
  mask-image: url('@/assets/error.svg');
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  width: 64px;
  height: 64px;
  background-color: #f52;
}

.nsfw-icon {
  -webkit-mask-image: url('@/assets/nsfw.svg');
  mask-image: url('@/assets/nsfw.svg');
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  width: 64px;
  height: 64px;
  background-color: #f52;
}

.question-icon {
  -webkit-mask-image: url('@/assets/question.svg');
  mask-image: url('@/assets/question.svg');
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  width: 64px;
  height: 64px;
  background-color: var(--primary);
}

.ui-icon {
  flex-shrink: 0;
}
</style>
