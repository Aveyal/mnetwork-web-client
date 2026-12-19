<script setup>
import { popup, popupAlert } from '@/utils/popup'
import { onMounted, onUnmounted, ref, inject } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const showInfoTag = inject('showInfoTag')
const mlpClient = inject('MLPClient')

const formProjectID = ref(null)
const formAllowedUsers = ref(null)
const formMaxPlayers = ref(null)

let error_unsubscribe = null
let success_unsubscribe = null

function goBack() {
  router.back()
}

async function createRoom(e) {
  e.preventDefault()
  const projectID = formProjectID.value.value
  const joinRule = formAllowedUsers.value.value
  if (!projectID) {
    popupAlert(
      'Error',
      "A project ID is required to start. (For example, Robot Destructor's ID is 489159823).",
    )
    return
  }
  const maxPlayers = formMaxPlayers.value.value
  if (maxPlayers < 2 || maxPlayers > 30) {
    popupAlert('Error', 'Your room should have a player limit of 2 to 30 players.')
  }
  showInfoTag('Creating room...')
  try {
    mlpClient.send('sgr/create_room', {
      project_id: projectID,
      join_rule: joinRule,
      max_players: maxPlayers,
    })
  } catch (error) {
    console.error(error)
    popupAlert(
      'Error',
      "An error has occurred. Check your browser's Inspect console for details.",
      { type: 'error' },
    )
  }
}

onMounted(() => {
  success_unsubscribe = mlpClient.on('sgr/room_created', (message) => {
    localStorage.setItem('roomCredential', message.credential)
    console.log('Room created.')
    router.push(`/rooms/${message.host_id}?hosting=true`)
  })

  error_unsubscribe = mlpClient.on('sgr/error', (message) => {
    console.error(`MLP Room error: ${message}`)
    popupAlert('Error', message || 'An unknown error has occurred.', { type: 'error' })
  })
})

onUnmounted(() => {
  success_unsubscribe?.()
  error_unsubscribe?.()
})
</script>

<template>
  <div class="detail-header">
    <h2>New room</h2>
    <p>
      Fill the required details below to start playing. MNetwork rooms are powered by
      <a href="https://turbowarp.org/" target="_blank">turbowarp.org</a>.
    </p>
  </div>
  <form ref="mainForm" @submit="createRoom">
    <div class="form-area">
      <label for="project-id-input"> Project ID: </label>
      <input
        type="text"
        placeholder="The number that comes after “projects“ in “scratch.mit.edu/projects/...”"
        name="project-id-input"
        ref="formProjectID"
      />
    </div>
    <div class="double-area">
      <div class="form-area">
        <label for="who-can-join-input"> Who can join? </label>
        <select name="who-can-join-input" ref="formAllowedUsers" value="friends">
          <option value="friends">Friend list</option>
          <option value="invited">Only the friends I invite</option>
          <option value="none">No one (offline)</option>
        </select>
      </div>
      <hr />
      <div class="form-area player-limit-area">
        <label for="player-limit-input"> Player limit: </label>
        <input type="number" placeholder="8" min="2" max="30" value="8" ref="formMaxPlayers" />
      </div>
    </div>
    <div class="button-row">
      <button class="secondary-button" type="button" @click="goBack">Cancel</button>
      <button class="primary-button" type="submit">Start!</button>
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
  gap: 10px;
}

.form-area,
.double-area {
  display: flex;
  align-items: center;
  width: 100%;
}

.double-area {
  gap: 10px;
}

.double-area hr {
  border: none;
  outline: none;
  padding: 0;
  width: 1px;
  height: 20px;
  background-color: var(--border-color);
}

.form-area label {
  width: 150px;
  flex-shrink: 0;
}

.player-limit-area {
  width: 50%;
}

select {
  margin: 0;
  border-radius: 5px;
  width: 100%;
}

.button-row {
  margin-top: 20px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  margin-bottom: 10px;
}
</style>
