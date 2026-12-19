<script setup>
import { ref, inject, onMounted } from 'vue'
import { popupAlert } from '@/utils/popup'
import { session, setProfilePicture } from '@/utils/user'
import { playAudio } from '@/utils/audio'
import authorizeSFX from '@/assets/authorize.mp3'

const props = defineProps({
  title: { type: String, default: 'Confirm your identity' },
  confirmButton: { type: String, default: 'Proceed' },
  endpoint: { type: String, required: true },
  body: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['close', 'confirm', 'cancel'])

const showInfoTag = inject('showInfoTag')

const passwordInput = ref(null)

const errorFromServer = ref(null)
const isLoading = ref(false)

const profilePicture = ref(null)

function cancel() {
  emit('cancel')
}

function confirm(responseData) {
  emit('confirm', responseData)
}

async function proceedWithAction() {
  if (isLoading.value) return

  const password = passwordInput.value?.value

  if (!password) {
    errorFromServer.value = 'Please enter your password.'
    return
  }

  errorFromServer.value = null
  isLoading.value = true

  try {
    const response = await fetch(`https://api.maltion.com/${props.endpoint}`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...props.body,
        password,
      }),
    })

    const responseData = await response.json()

    if (response.ok) {
      emit('confirm', responseData)
      emit('close')
      window.location.reload()
    } else {
      errorFromServer.value =
        responseData?.detail ?? responseData?.message ?? 'An error has occurred.'
    }
  } catch (error) {
    console.error(error)

    popupAlert(
      'Error',
      "An unknown error has occurred. Check your browser's Inspect console for details.",
      { type: 'error' },
    )
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  if (!session.loggedIn) {
    popupAlert('Error', 'You have to sign in first to authorize this.', { type: 'error' })
  } else {
    playAudio(authorizeSFX)
    setProfilePicture(session.username?.toLowerCase(), profilePicture.value)
  }
})
</script>

<template>
  <div class="popup-wrapper">
    <div class="popup-msg">
      <h3>{{ title }}</h3>
      <p>
        You have to verify your identity to proceed with this operation. Please re-enter your
        Maltion.com account's password.
      </p>

      <form @submit.prevent="proceedWithAction">
        <div class="password-wrapper">
          <div class="user-card">
            <img src="@/assets/default-profile-picture.svg" ref="profilePicture" />
            <div class="user-text">
              <h3>
                {{
                  (session?.displayName
                    ? session.displayName
                    : `@${session?.username?.toLowerCase()}`) || 'Guest'
                }}
              </h3>
              <h5>@{{ session?.username?.toLowerCase() || 'Guest user' }}</h5>
            </div>
          </div>

          <input
            ref="passwordInput"
            type="password"
            placeholder="Password"
            autocomplete="current-password"
            :disabled="isLoading"
            required
          />

          <h5 v-if="errorFromServer">
            {{ errorFromServer }}
          </h5>
        </div>

        <div class="button-row">
          <button class="secondary-button" type="button" :disabled="isLoading" @click="cancel">
            Cancel
          </button>

          <button class="primary-button" type="submit" :disabled="isLoading">
            {{ isLoading ? 'Processing...' : confirmButton }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
* {
  color: #fff;
}

.popup-msg {
  background-color: #202024;
  color: #fff;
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

.password-wrapper {
  padding: 0 20px;
}

.password-wrapper p {
  margin-top: 0;
}

.password-wrapper input {
  box-sizing: border-box;
  width: 100%;
  padding: 10px;
  border: 1px solid #8896;
  border-radius: 5px;
  font-family: inherit;
  font-size: 0.9rem;
  margin-top: 20px;
  background-color: #303038;
  color: #fff;
}

.password-wrapper input:focus {
  outline: 1px solid #8896;
}

h5 {
  color: #f51;
  font-weight: 400;
  font-size: 0.9rem;
  margin-top: 10px;
  margin-bottom: 0;
}

.button-row {
  display: flex;
  justify-content: space-between;
  margin: 20px;
  margin-top: 40px;
  gap: 10px;
}

.button-row button {
  width: 100%;
}

.primary-button,
.secondary-button {
  outline: 1px solid #8896;
}

.button-row button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.user-card {
  display: flex;
  gap: 15px;
  align-items: center;
  padding: 10px 14px;
  border-radius: 10px;
  border: 1px solid #8896;
  margin: 20px auto;
  margin-bottom: 0;
  color: #fff;
}

.user-card img {
  width: 64px;
  height: 64px;
  border-radius: 100%;
  border: 2px solid #8896;
}

.user-text {
  display: flex;
  flex-direction: column;
}

.user-text h3 {
  font-weight: 600;
  padding: 0;
  margin: 0;
  color: #fff;
}

.user-text h5 {
  font-weight: 400;
  opacity: 0.5;
  padding: 0;
  margin: 0;
  color: #fff;
}

p {
  margin: 0 20px;
}

.popup-wrapper {
  position: fixed;
  inset: 0;
  background-color: #0008;
  backdrop-filter: grayscale(100%);
  -webkit-backdrop-filter: grayscale(100%);
  z-index: 9999;
  width: 100vw;
  height: 100vh;
  top: 0;
  left: 0;
  display: flex;
}

.secondary-button {
  background-color: inherit;
  color: #fff;
}
</style>
