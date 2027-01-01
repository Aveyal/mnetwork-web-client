<script setup>
import { computed, onBeforeUnmount } from 'vue'
import { useEditor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { Markdown } from '@tiptap/markdown'
import MentionExtension from '@/utils/mention.js'

const props = defineProps({
  title: { type: String, default: 'Enter content' },
  confirmButton: { type: String, default: 'Confirm' },
  placeholder: { type: String, default: 'Enter Markdown content...' },
  initialValue: { type: String, default: '' },
  minimumLength: { type: Number, default: 0 },
  maximumLength: { type: Number, default: 1000 },
  allowEmpty: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'confirm', 'cancel'])

const editor = useEditor({
  extensions: [
    StarterKit,
    Markdown,
    MentionExtension,
    Placeholder.configure({
      placeholder: props.placeholder,
    }),
  ],
  content: props.initialValue,
  contentType: 'markdown',
})

const markdown = computed(() => {
  const value = editor.value?.getMarkdown().trim() ?? ''

  const textarea = document.createElement('textarea')
  textarea.innerHTML = value

  return textarea.value
})

const currentLength = computed(() => markdown.value.length)

const isBelowMinimum = computed(() => {
  return currentLength.value < props.minimumLength
})

const isAboveMaximum = computed(() => {
  return currentLength.value > props.maximumLength
})

const canConfirm = computed(() => {
  if (!editor.value || isAboveMaximum.value || isBelowMinimum.value) {
    return false
  }

  if (!props.allowEmpty && !markdown.value) {
    return false
  }

  return true
})

onBeforeUnmount(() => {
  editor.value?.destroy()
})

function cancel() {
  emit('cancel')
  emit('close')
}

function confirm() {
  if (!canConfirm.value) return

  emit('confirm', markdown.value)
}
</script>

<template>
  <div class="popup-msg">
    <h3>{{ title }}</h3>

    <div class="community-description-wrapper">
      <EditorContent class="editor-content" :editor="editor" />

      <div class="character-counter">
        {{ currentLength }} / {{ maximumLength }}

        <span v-if="isBelowMinimum"> ({{ minimumLength - currentLength }} more required) </span>

        <span v-else-if="isAboveMaximum"> (Maximum length exceeded) </span>
      </div>
    </div>

    <div class="button-row">
      <button class="secondary-button" @click="cancel">Cancel</button>

      <button class="primary-button" :disabled="!canConfirm" @click="confirm">
        {{ confirmButton }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.popup-msg {
  background-color: var(--whites);
  width: min(600px, calc(100vw - 32px));
  border-radius: 10px;
  box-shadow: 0 0 10px 10px #0002;
  margin: auto;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.popup-msg h3 {
  padding: 16px;
  margin: 0;
}

.community-description-wrapper {
  padding: 0 20px;
}

.editor-content {
  box-sizing: border-box;
  border: 1px solid var(--border-color);
  border-radius: 5px;
  width: 100%;
  min-height: 200px;
  overflow: hidden;
  background-color: var(--whites);
}

.editor-content :deep(.tiptap) {
  min-height: 200px;
  padding: 10px;
  outline: none;
  font-family: inherit;
  font-size: 0.9rem;
  line-height: 1.5;
}

.editor-content :deep(.tiptap p) {
  margin: 0 0 8px;
}

.editor-content :deep(.tiptap h1),
.editor-content :deep(.tiptap h2),
.editor-content :deep(.tiptap h3) {
  margin: 12px 0 6px;
  font-weight: 600;
}

.editor-content :deep(.tiptap ul),
.editor-content :deep(.tiptap ol) {
  padding-left: 24px;
  margin: 8px 0;
}

.editor-content :deep(.tiptap blockquote) {
  border-left: 3px solid var(--border-color);
  padding-left: 12px;
  margin: 8px 0;
  opacity: 0.8;
}

.editor-content :deep(.tiptap pre) {
  background: var(--background-secondary);
  padding: 12px;
  border-radius: 5px;
  overflow-x: auto;
}

.editor-content :deep(.tiptap code) {
  font-family: monospace;
}

.editor-content :deep(.tiptap p.is-editor-empty:first-child::before) {
  content: attr(data-placeholder);
  float: left;
  color: var(--text-secondary);
  pointer-events: none;
  height: 0;
}

.button-row {
  display: flex;
  justify-content: space-between;
  margin: 20px;
  gap: 10px;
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

.editor-content {
  max-height: 50vh;
  overflow-y: auto;
}

.character-counter {
  font-size: 0.8rem;
  opacity: 0.6;
  margin-top: 4px;
}
</style>
