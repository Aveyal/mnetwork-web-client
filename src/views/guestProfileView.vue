<script setup>
import { session, createGuestProfile } from '@/utils/user'
import { useRouter } from 'vue-router'
import { popup, popupAlert } from '@/utils/popup'
import { ref, onMounted } from 'vue'

const guestRegistrationForm = ref(null)
const router = useRouter()

onMounted(() => {
  if (session.initialized && session.loggedIn) {
    router.push('/profile')
  }

  guestRegistrationForm.value?.addEventListener('submit', async (event) => {
    event.preventDefault()
    const guestNameInput = guestRegistrationForm.value.querySelector('#guest-name')
    const guestName = guestNameInput.value.trim()

    if (guestName && guestName.length > 3) {
      const result = await createGuestProfile(guestName)
      if (result) {
        popupAlert(
          'Error',
          result.detail ||
            "An unknown error has occurred and the server did not return details. You can also use your browser's Inspect tool for details (pay attention to the network tab).",
          { type: 'error' },
        )
      } else {
        window.location.reload()
      }
    } else {
      popupAlert('Error', 'Please enter a valid guest name.', { type: 'error' })
    }
  })
})

function signIn() {
  window.location.href = 'https://accounts.maltion.com/login?next=mnetwork'
}
</script>

<template>
  <div class="guest-registered" v-if="session.guestName != null">
    <div class="detail-header">
      <h2>Guest profile</h2>
      <p>You have not signed in, so a guest profile is being used at the moment.</p>
    </div>

    <div class="guest-card">
      <img
        src="@/assets/default-profile-picture.svg"
        alt="Guest profile picture"
        class="guest-pfp"
      />
      <div class="guest-info">
        <h2>{{ session.guestName || 'Anonymous' }}</h2>
        <p>Guest user #{{ session.guestId || '???' }}</p>
      </div>
    </div>
  </div>
  <div class="guest-not-registered" v-else>
    <div class="detail-header">
      <h2>Create a guest profile or sign in</h2>
      <p>
        You can create a guest profile simply by specifying a name that doesn't need to be unique.
        Guest profiles allow you to stay anonymous and avoid using a full Maltion.com account, which
        requires an unique username and other information some may not want to provide. However,
        guest profiles are limited in functionality and don't have control over their posts.
        Although guest profiles do not use browser storage like cookies or localStorage,
        consequently, it means your network will share the same guest profile. If you want to keep
        your profile and data, consider signing in with a full account instead.
      </p>
      <form ref="guestRegistrationForm">
        <div class="form-group">
          <label for="guest-name">Guest name:</label>
          <input
            type="text"
            id="guest-name"
            name="guest-name"
            placeholder="Enter a guest name"
            required
          />
        </div>
        <div class="form-group">
          <div class="push-right"></div>
          <button class="secondary-button" type="button" @click="signIn()">Sign in instead</button>
          <button class="primary-button" type="submit">Create guest profile</button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.detail-header {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-bottom: 20px;
}

.detail-header p {
  font-size: 14px;
}

.guest-card {
  background-color: var(--whites);
  padding: 20px;
  border-radius: 10px;
  box-shadow: 0 0 5px 2px #0001;
  display: flex;
  align-items: center;
  gap: 20px;
}

.guest-pfp {
  width: 80px;
  height: 80px;
  border-radius: 100vh;
  border: 2px solid var(--border-color);
}

.sign-in-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-text {
  display: flex;
  flex-direction: column;
}

.sign-in-card button {
  height: 40px;
}

hr {
  margin: 20px 0;
}

form {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 20px 0;
}

.form-group {
  display: flex;
  flex-direction: row;
  align-items: center;
  width: 100%;
  gap: 20px;
}

.form-group label {
  width: 150px;
}

form button {
  margin-top: 20px;
}
</style>
