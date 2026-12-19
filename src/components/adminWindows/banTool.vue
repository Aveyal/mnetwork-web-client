<script setup>
import { onMounted, ref, inject } from 'vue'

const body = ref({
  username: null,
  module: 'MNetwork',
  reason: null,
  expiration: null,
})

const props = defineProps({
  window: { required: true },
  initialUsername: { type: String, default: null },
  submitFunction: { type: Function, default: null },
})

const createWindow = inject('adminCreateWindow')
const alertW = inject('adminAlert')
const closeW = inject('adminCloseWindow')

async function banUser() {
  if (body.value.username.length < 3 || body.value.username.length > 20) {
    alertW('Invalid username', 'Username must be between 3 and 20 characters', 'error')
  }
  try {
    const response = await fetch(`https://api.maltion.com/admin/ban`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(body.value),
    })
    const data = await response.json()
    if (response.ok) {
      props.submitFunction?.()
      closeW(props.window)
    } else {
      alertW('Error', data?.detail ?? 'An unknown error has occurred.', 'error')
    }
  } catch (error) {
    console.error(error)
    alertW('Error', error.message, 'error')
  }
}

onMounted(() => {
  body.value.username = props.initialUsername
})
</script>

<template>
  <div class="all-wrapper">
    <form @submit.prevent @submit="banUser">
      <div class="form-area">
        <label for="usernameBox">Username:</label>
        <input
          type="text"
          name="usernameBox"
          placeholder="Enter a username"
          v-model="body.username"
          maxlength="20"
        />
      </div>
      <div class="form-area">
        <label for="reasonBox">Reason:</label>
        <input
          type="text"
          name="reasonBox"
          placeholder="Enter a reason"
          v-model="body.reason"
          maxlength="2000"
        />
      </div>
      <div class="form-area">
        <label for="expirationBox">Expires on:</label>
        <input
          type="datetime-local"
          name="expirationbox"
          placeholder="Enter expiration date"
          v-model="body.expiration"
        />
      </div>
      <hr />
      <div class="form-area">
        <button type="submit" style="margin-left: auto">Send and ban user</button>
      </div>
    </form>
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

form {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-area {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10px;
}

.form-area label {
  opacity: 0.6;
  font-size: 0.9rem;
  width: 120px;
}

hr {
  width: 100%;
  height: 1px;
  background-color: var(--border-color);
  margin: 5px auto;
}
</style>
