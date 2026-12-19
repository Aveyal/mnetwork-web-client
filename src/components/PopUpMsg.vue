<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  title: { type: String, required: true },
  detail: { type: String, required: false },
  type: { type: String, required: false },
  is_question: { type: Boolean, required: false },
  use_primary_button: { type: Boolean, required: false },

  input: { type: Boolean, required: false, default: false },
  input_placeholder: { type: String, required: false, default: '' },
  input_value: { type: String, required: false, default: '' },

  no_button_text: { type: String, default: 'No' },
  yes_button_text: { type: String, default: 'Yes' },
})

const emit = defineEmits(['close', 'confirm', 'cancel'])

const inputValue = ref(props.input_value)

const iconClass = computed(() => {
  return (
    {
      info: 'info-icon',
      warning: 'warning-icon',
      error: 'error-icon',
      question: 'question-icon',
      nsfw: 'nsfw-icon',
    }[props.type] || 'info-icon'
  )
})

const buttonClass = computed(() => {
  return props.use_primary_button ? 'primary-button' : 'secondary-button'
})

function confirm() {
  emit('confirm', props.input ? inputValue.value : undefined)
}
</script>

<template>
  <div class="popup-msg">
    <h3>{{ props.title }}</h3>

    <div class="content">
      <div class="ui-icon" :class="iconClass"></div>

      <div class="text">
        <p v-if="props.detail">{{ props.detail }}</p>

        <input
          v-if="props.input"
          v-model="inputValue"
          class="popup-input"
          type="text"
          :placeholder="props.input_placeholder"
          @keyup.enter="confirm"
        />
      </div>
    </div>

    <div class="button-row">
      <button
        v-if="!props.is_question"
        :class="buttonClass"
        @click="props.input ? confirm() : emit('close')"
      >
        {{ props.input ? 'OK' : 'OK' }}
      </button>

      <button v-if="props.is_question" class="secondary-button" @click="emit('cancel')">
        {{ props.no_button_text }}
      </button>

      <button v-if="props.is_question" :class="buttonClass" @click="confirm">
        {{ props.yes_button_text }}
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
  margin-top: 20px;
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
