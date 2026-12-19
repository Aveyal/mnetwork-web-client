<script setup>
import { onMounted, computed, onBeforeUnmount, ref, inject } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import { EditorContent } from '@tiptap/vue-3'
import { createGuestProfile } from '@/utils/user'
import { popup } from '@/utils/popup'
import { session } from '@/utils/user'

const router = useRouter()
const route = useRoute()
const showPopup = inject('showPopup')
const showPrompt = inject('popupPrompt')
const guestDialog = inject('guestPrompt')

const threadTitleInput = ref(null)
const communitySelect = ref(null)
const imageInput = ref(null)
const communityId = computed(() => route.query.community)

const selectedCommunityId = ref(3)
const imageFile = ref(null)
const followedCommunities = ref([
  {
    community_id: 3,
    name: 'General Community',
    timestamp: '2025-11-04T21:30:03',
  },
])

const editor = new Editor({
  extensions: [
    StarterKit,
    Markdown.configure({
      markedOptions: {
        gfm: true,
        breaks: true,
      },
    }),
  ],
})

const editorState = ref(0)

editor.on('selectionUpdate', () => {
  editorState.value++
})

editor.on('transaction', () => {
  editorState.value++
})

const isBold = computed(() => {
  editorState.value
  return editor.isActive('bold')
})

const isItalic = computed(() => {
  editorState.value
  return editor.isActive('italic')
})

const isStrike = computed(() => {
  editorState.value
  return editor.isActive('strike')
})

const isHeading = computed(() => {
  editorState.value
  return editor.isActive('heading', { level: 2 })
})

function toggleBold() {
  editor.chain().focus().toggleBold().run()
}

function toggleItalic() {
  editor.chain().focus().toggleItalic().run()
}

function toggleStrikeThrough() {
  editor.chain().focus().toggleStrike().run()
}

function toggleHeading() {
  editor.chain().focus().toggleHeading({ level: 2 }).run()
}

function selectImage() {
  imageInput.value?.click()
}

function handleImageChange(event) {
  const file = event.target.files?.[0]

  if (!file) {
    imageFile.value = null
    return
  }

  if (!file.type.startsWith('image/')) {
    alert('Please select an image file.')
    event.target.value = ''
    imageFile.value = null
    return
  }

  imageFile.value = file
}

function removeImage() {
  imageFile.value = null

  if (imageInput.value) {
    imageInput.value.value = ''
  }
}

async function getFollowedCommunities() {
  console.log('[Communities] Function called')

  try {
    const response = await fetch('https://api.maltion.com/mnetwork/get-followed-communities', {
      credentials: 'include',
    })

    console.log('[Communities] Response status:', response.status)
    console.log('[Communities] Response OK:', response.ok)

    const responseData = await response.json()

    console.log('[Communities] Raw response:', responseData)

    const communities = Array.isArray(responseData) ? responseData : responseData.following

    console.log('[Communities] Parsed communities:', communities)

    if (Array.isArray(communities)) {
      followedCommunities.value = communities

      const generalCommunity = communities.find(
        (community) => community.name === 'General Community',
      )

      if (generalCommunity) {
        selectedCommunityId.value = generalCommunity.community_id
      } else if (communities.length > 0) {
        selectedCommunityId.value = communities[0].community_id
      }
    }
  } catch (error) {
    console.error('[Communities] Fetch failed:', error)
  }
}

async function createThread() {
  const title = threadTitleInput.value?.value.trim()
  const content = editor.getMarkdown()

  if (!title) {
    popup.alert('Cannot post', "The thread title can't be empty. Ensure to enter a title.")
    threadTitleInput.value?.focus()
    return
  }

  if (!selectedCommunityId.value) {
    popup.alert('Cannot post', 'Please select a community.')
    return
  }

  try {
    const body = new FormData()

    body.append('title', title)
    body.append('content', content)
    body.append('community_id', String(selectedCommunityId.value))

    if (imageFile.value) {
      body.append('image', imageFile.value)
    }

    const response = await fetch('https://api.maltion.com/mnetwork/create-thread', {
      method: 'POST',
      credentials: 'include',
      body,
    })

    if (response.ok) {
      const responseData = await response.json().catch(() => null)

      if (responseData?.thread_id) {
        router.push(`/thread/${responseData.thread_id}`)
      } else {
        router.back()
      }

      return
    }

    const responseData = await response.json().catch(() => null)

    if (responseData?.detail === 'Choose a guest nickname first.') {
      const nickname = await guestDialog()
      if (nickname.length() > 4) {
        createGuestProfile(nickname)
      } else {
        popup.alert(
          'Cannot post',
          "No guest nickname has been specified. The content wasn't created.",
          { type: 'warning', is_question: false },
        )
      }
      return
    }

    popup.alert('Failed to create thread', responseData?.detail || 'Unknown error.', {
      type: 'error',
    })
  } catch (error) {
    popup.alert('An error has occurred', error || 'Unknown error', { type: 'error' })
  }
}

function goBack() {
  router.back()
}

async function fetchCommunityDetails() {
  try {
    const response = await fetch(
      `https://api.maltion.com/mnetwork/get-community?community=${communityId.value}`,
      { credentials: 'include' },
    )

    if (!response.ok) {
      console.error('[Community Details] Request failed:', response.status)
      return
    }

    const data = await response.json()

    if (!data?.community) {
      console.error('[Community Details] Community does not exist')
      return
    }

    const id = Number(communityId.value)

    const existing = followedCommunities.value.filter((c) => Number(c.community_id) !== id)

    followedCommunities.value = [
      {
        ...data.community,
        ...data,
        community_id: id,
      },
      ...existing,
    ]

    selectedCommunityId.value = id
  } catch (err) {
    console.error('[Community Details] Error:', err)
  }
}

onBeforeUnmount(() => {
  editor.destroy()
})

onMounted(async () => {
  if (session.initialized && !session.loggedIn && session.guestName === null) {
    router.push('/profile')
  }
  await getFollowedCommunities()

  if (communityId.value) {
    await fetchCommunityDetails()
  }
})

/*
  showPopup?.({
    title: 'DO NOT UPLOAD NSFW CONTENT!',
    detail: `The uploaded image seems to contain NSFW imagery, so it cannot be uploaded.
Please keep in mind that NSFW content is against MNetwork's rules, and succeeding to upload it can result in severe consequences.`,
    type: 'nsfw',
  })
  */
</script>

<template>
  <div class="detail-header">
    <h2>New thread</h2>
  </div>

  <section>
    <div class="title-and-community-input">
      <input
        type="text"
        placeholder="Thread title"
        ref="threadTitleInput"
        maxlength="64"
        @keydown.enter.prevent="createThread"
      />

      <div class="community-selector">
        <div class="ui-icon community-icon"></div>

        <select ref="communitySelect" v-model="selectedCommunityId">
          <option
            v-for="community in followedCommunities"
            :key="community.community_id"
            :value="community.community_id"
          >
            {{ community.name }}
          </option>
        </select>
      </div>
    </div>

    <div class="editor">
      <div class="toolbar">
        <button type="button" :class="{ active: isBold }" title="Bold" @click="toggleBold">
          <strong>B</strong>
        </button>

        <button type="button" :class="{ active: isItalic }" title="Italic" @click="toggleItalic">
          <em>I</em>
        </button>

        <button
          type="button"
          :class="{ active: isStrike }"
          title="Strikethrough"
          @click="toggleStrikeThrough"
        >
          <s>S</s>
        </button>

        <button type="button" :class="{ active: isHeading }" title="Heading" @click="toggleHeading">
          <b>H</b>
        </button>
      </div>

      <EditorContent class="editor-content" :editor="editor" />
    </div>

    <div v-if="imageFile" class="selected-image">
      <span>{{ imageFile.name }}</span>

      <button type="button" class="remove-image-button" @click="removeImage">Remove</button>
    </div>

    <input ref="imageInput" type="file" accept="image/*" hidden @change="handleImageChange" />

    <div class="button-row">
      <div class="button-group">
        <button type="button" class="option-button" title="Add image" @click="selectImage">
          <div class="ui-icon add-image-icon"></div>
        </button>
      </div>

      <div class="button-group" style="padding-bottom: 20px">
        <button type="button" class="secondary-button" @click="goBack">Go back</button>

        <button type="button" class="primary-button" @click="createThread">Create thread</button>
      </div>
    </div>
  </section>
</template>

<style>
.editor {
  border: 1px solid #ccc;
  border-radius: 4px;
  background-color: var(--whites);
}

.editor button {
  box-shadow: none;
  border: none;
}

.editor button.active {
  background-color: var(--selected);
  color: var(--primary);
}

.editor button.active strong,
.editor button.active em,
.editor button.active s,
.editor button.active b {
  color: var(--primary);
}

.toolbar {
  display: flex;
  gap: 4px;
  padding: 5px;
  border-bottom: 1px solid #ccc;
}

.ProseMirror {
  min-height: 180px;
  padding: 10px;

  font-family: Poppins, sans-serif;
  font-size: 14px;
  line-height: 1.5;

  outline: none;
}

.ProseMirror p {
  margin: 0;
}

.ProseMirror h2 {
  margin: 0;
}

.editor-content {
  padding: 3px;
}

section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.title-and-community-input {
  display: flex;
  gap: 10px;
}

.title-and-community-input > input {
  flex: 1;
  min-width: 0;
}

.community-selector {
  width: 300px;
  padding: 0 5px;
  background-color: var(--whites);
  border-radius: 5px;
  border: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  overflow: hidden;
  gap: 5px;
}

select {
  border: none;
  height: 100%;
  width: 100%;
  background-color: transparent;
}

select:focus-visible {
  outline: none;
}

.community-selector:has(select:focus-visible) {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.selected-image {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;

  padding: 8px 12px;

  border: 1px solid var(--border-color);
  border-radius: 5px;
  background-color: var(--whites);

  font-size: 13px;
}

.remove-image-button {
  padding: 4px 8px;
}

.button-row {
  display: flex;
  width: 100%;
  justify-content: space-between;
  gap: 10px;
  margin-top: 10px;
  align-items: center;
}

.button-group {
  display: flex;
  gap: 10px;
  align-items: center;
}

.button-group .option-button {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
}

.option-button .ui-icon {
  width: 24px !important;
  height: 24px !important;
  mask-size: 100% 100%;
  -webkit-mask-size: 100% 100%;
  flex-shrink: 0;
}

.add-image-icon {
  -webkit-mask-image: url('@/assets/add-image.svg');
  mask-image: url('@/assets/add-image.svg');
}

@media (max-width: 700px) {
  .title-and-community-input {
    flex-direction: column;
  }

  .community-selector {
    width: 100%;
    height: 40px;
  }

  .button-row {
    align-items: stretch;
  }

  .button-row > .button-group:last-child {
    flex: 1;
    justify-content: flex-end;
  }
}

select {
  padding: 0;
}
</style>
