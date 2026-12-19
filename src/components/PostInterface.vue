<script setup>
import { onMounted, computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { popupAlert } from '@/utils/popup'
import defaultProfilePicture from '@/assets/default-profile-picture.svg'
import { session } from '@/utils/user'

const props = defineProps({
  thread_id: { type: Number, required: true },
  parent_id: { type: Number, required: false },
  reply: { type: String, required: false },
  initialContent: { type: String, required: false },
})

const emit = defineEmits(['cancel', 'posted', 'go-up'])

const placeholderText = computed(() => {
  return props.reply ? `Reply to @${props.reply}` : "What's on your mind?"
})

const submitButtonText = computed(() => {
  return props.reply ? 'Reply' : 'Post'
})

const textareaWithContent = ref(null)
const fileInput = ref(null)
const selectedImage = ref(null)
const router = useRouter()

function triggerFileInput() {
  fileInput.value.click()
}

function handleImageSelected(event) {
  const file = event.target.files[0]
  if (file) {
    selectedImage.value = file
  }
}

function removeImage() {
  selectedImage.value = null
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

async function createPost() {
  const content = textareaWithContent.value.value

  if (content.trim() === '' && !selectedImage.value) {
    popupAlert('Empty post', "You can't create an empty post.", { type: 'warning' })
    return
  }

  const body = new FormData()
  body.append('thread_id', props.thread_id)
  body.append('content', content)
  body.append('parent_post_id', props.parent_id || 0)

  if (selectedImage.value) {
    body.append('image', selectedImage.value)
  }

  const response = await fetch('https://api.maltion.com/mnetwork/create-post', {
    method: 'POST',
    credentials: 'include',
    body: body,
  })

  if (response.ok) {
    textareaWithContent.value.value = ''
    removeImage()
    emit('posted')
  } else {
    const response_data = await response.json()
    popupAlert('Error', `Failed to post: ${response_data.detail}`, { type: 'error' })
  }
}

function focusTextarea() {
  textareaWithContent.value?.focus()
}

defineExpose({
  focusTextarea,
})

onMounted(() => {
  if (session.initialized && !session.loggedIn && session.guestName === null) {
    router.push('/profile')
  }
  if (props.initialContent) textareaWithContent.value.value = props.initialContent
  textareaWithContent.value.focus()
})
</script>

<template>
  <div class="post-interface">
    <img
      :src="session.profilePicture"
      @error="session.profilePicture = defaultProfilePicture"
      class="profile-picture"
    />
    <div class="post-box">
      <textarea
        :placeholder="placeholderText"
        class="post-textarea"
        ref="textareaWithContent"
      ></textarea>

      <div v-if="selectedImage" class="image-preview-badge">
        <span>{{ selectedImage.name }}</span>
        <button class="option-button remove-image-btn" @click="removeImage">×</button>
      </div>

      <div class="options">
        <div class="icons">
          <input
            type="file"
            ref="fileInput"
            accept="image/*"
            style="display: none"
            @change="handleImageSelected"
          />
          <button class="option-button icon-button" @click="triggerFileInput">
            <div class="ui-icon add-image-icon" tabindex="0"></div>
          </button>
        </div>
        <div class="buttons">
          <button class="secondary-button" @click="emit('cancel')">Cancel</button>
          <button class="primary-button" @click="createPost()">{{ submitButtonText }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.post-interface {
  display: flex;
  flex-direction: row;
  gap: 10px;
  margin: 20px 0;
}

.options {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
}

.options .buttons {
  display: flex;
  flex-direction: row;
  gap: 10px;
}

.options .icons {
  display: flex;
  flex-direction: row;
  gap: 10px;
  align-items: center;
}

.post-box {
  display: flex;
  flex-direction: column;
  gap: 15px;
  border-radius: 10px;
  width: calc(100% - 32px);
}

.add-image-icon {
  -webkit-mask-image: url('@/assets/add-image.svg');
  mask-image: url('@/assets/add-image.svg');
}

.post-textarea {
  height: 100px;
  border: none;
  outline: none;
  resize: none;
  background-color: var(--whites);
  padding: 20px;
  border-radius: 10px;
  font-size: 14px;
  box-shadow: 0 0 5px 1px #0001;
}

.profile-picture {
  width: var(--pfp-size);
  height: var(--pfp-size);
  border-radius: 100vh;
  border: 2px solid #8888;
}

.icon-button {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
}

.image-preview-badge {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--whites);
  border: 1px solid var(--border-color);
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 13px;
  justify-content: space-between;
  width: calc(100% - 26px);
}

.remove-image-btn {
  font-size: 16px;
  cursor: pointer;
  width: 24px;
  height: 24px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: inherit;
  margin-bottom: 5px;
}

.remove-image-btn:hover,
.remove-image-btn:focus-visible {
  background-color: var(--selected);
}
</style>
