<script setup>
import { ref, onMounted, onUnmounted, inject } from 'vue'
import { useRouter } from 'vue-router'
import { useEditor, EditorContent } from '@tiptap/vue-3'
import { Editor } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { Markdown } from '@tiptap/markdown'
import MentionExtension from '@/utils/mention.js'
import { popupAlert } from '@/utils/popup'

const editor = useEditor({
  extensions: [
    StarterKit,
    Markdown,
    MentionExtension,
    Placeholder.configure({
      placeholder: () => 'Community description (Optional)',
    }),
  ],
  content: '',
})

const router = useRouter()
const mainForm = ref(null)
const cNameInput = ref(null)
const cDescriptionInput = ref(null)
const showInfoTag = inject('showInfoTag')

const submitHandler = async (e) => {
  e.preventDefault()
  const cName = cNameInput.value.value
  const cDescription = editor.value?.getMarkdown().trim()
  if (cName.length < 3 || cName.length > 64) {
    popupAlert(
      'Invalid community name',
      "Your community's name must be between 3 and 64 characters long.",
      { type: 'error' },
    )
    return
  }
  if (cDescription.length > 1000) {
    popupAlert(
      'Invalid community description',
      "Your community's description cannot be longer than 1000 characters.",
    )
    return
  }
  try {
    const body = {
      name: cName,
      description: cDescription,
    }
    const response = await fetch('https://api.maltion.com/mnetwork/create-community', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(body),
    })
    const response_data = await response.json()
    if (response.ok) {
      const communityId = response_data.community_id
      showInfoTag(response_data.message || response_data.detail || 'Success!')
      router.push(`/communities/${communityId}`)
    } else {
      popupAlert('Error', response_data.detail || 'An unknown error has occurred.', {
        type: 'error',
      })
    }
  } catch (error) {
    console.error(error)
    popupAlert(
      'Error',
      "An error has occurred. Check your browser's Inspect console for details.",
      { type: 'error' },
    )
  }
}

function goBack() {
  router.back()
}

onMounted(() => {
  mainForm.value.addEventListener('submit', submitHandler)
})

onUnmounted(() => {
  removeEventListener('submit', mainForm)
})
</script>

<template>
  <div class="detail-header">
    <h2>New community</h2>
    <p>Fill this short form to create a new community.</p>
  </div>
  <form ref="mainForm">
    <input
      type="text"
      placeholder="Community name (Obligatory - Must be between 3 and 64 characters)"
      minlength="3"
      maxlength="64"
      required
      ref="cNameInput"
    />
    <EditorContent class="editor-content" :editor="editor" ref="cDescriptionInput" />
    <div class="button-row">
      <button type="button" class="secondary-button" @click="goBack">Cancel</button>
      <button type="submit" class="primary-button">Submit</button>
    </div>
  </form>
</template>

<style scoped>
.detail-header {
  display: flex;
  flex-direction: column;
}

form {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-bottom: 20px;
}

input[type='text'],
.editor-content {
  box-sizing: border-box;
  border: 1px solid var(--border-color);
  border-radius: 5px;
  width: 100%;
  padding: 5px;
  font-size: 0.9rem;
  font-family: inherit;
}

.editor-content {
  min-height: 200px;
  padding: 0;
  overflow: hidden;
  background-color: var(--whites);
}
.editor-content :deep(.tiptap) {
  min-height: 200px;
  padding: 5px;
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

.editor-content :deep(.tiptap p.is-editor-empty:first-child::before) {
  content: attr(data-placeholder);
  float: left;
  pointer-events: none;
  opacity: 0.5;
  height: 0;
}

.button-row {
  display: flex;
  gap: 10px;
  margin-top: 10px;
  justify-content: flex-end;
  align-items: center;
}
</style>
