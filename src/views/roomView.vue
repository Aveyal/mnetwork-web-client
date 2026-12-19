<script setup>
import { ref, onMounted, onUnmounted, inject } from 'vue'
import { initializeSession, session } from '@/utils/user'
import { use } from 'marked'
import { useRoute } from 'vue-router'
import { popupAlert } from '@/utils/popup'
import FriendTag from '@/components/FriendTag.vue'

const gameOn = ref(true)
const route = useRoute()
const hostId = route.params.hostId
const hosting = route.query.hosting

const mlpClient = inject('MLPClient')
const showInfoTag = inject('showInfoTag')

let success_unsubscribe = null
let error_unsubscribe = null
let room_info_unsubscribe = null
let player_list_unsubscribe = null

const cloudHost = ref(null)
const iframeSrc = ref(null)
const errorState = ref(false)
const roomInfo = ref({})

function activateGame(access_token) {
  const wsUrl = new URL(`wss://api.maltion.com/room/${hostId}`)

  wsUrl.searchParams.set('access_token', access_token)

  const embedUrl = new URL('https://turbowarp.org/489159823/embed')

  embedUrl.searchParams.set('cloud_host', wsUrl.toString())
  embedUrl.searchParams.set('username', session.username)

  iframeSrc.value = embedUrl.toString()

  gameOn.value = true
  errorState.value = false
}

function listenRoom() {
  room_info_unsubscribe = mlpClient.on('sgr/room_details', (message) => {
    roomInfo.value = message
  })
  player_list_unsubscribe = mlpClient.on('sgr/player_list', (message) => {
    roomInfo.value = message
  })
  mlpClient.send('sgr/room_details')
}

async function joinRoom(hostId) {
  if (hostId == null) {
    console.error('Missing host ID')
    popupAlert('Error', 'The selected room has no host ID.', { type: 'error' })
    errorState.value = true
    return
  }

  const payload = {
    host_id: Number(hostId),
  }

  console.log('[JOIN DEBUG] Sending:', {
    type: 'sgr/join_room',
    content: payload,
  })

  showInfoTag('Joining game...')
  success_unsubscribe?.()
  error_unsubscribe?.()
  success_unsubscribe = mlpClient.on('sgr/room_credential', (message) => {
    console.log('[Scratch Rooms] Join success:', message)
    activateGame(message.credential)
  })

  error_unsubscribe = mlpClient.on('sgr/error', (message) => {
    console.error('[Scratch Rooms] Join error:', message)
    popupAlert('Error', message || 'An unknown error has occurred.', { type: 'error' })
    errorState.value = true
  })
  mlpClient.send('sgr/join_room', payload)
}

onMounted(async () => {
  if (!session.initialized) {
    await initializeSession()
  }
  listenRoom()
  if (hosting) {
    console.log(
      'Skipping joining because the room creation form probably joined us to the game already.',
    )
    activateGame(localStorage.getItem('roomCredential'))
  } else {
    console.log('Joining to the room...')
    await joinRoom(hostId)
  }
})

onUnmounted(async () => {
  success_unsubscribe?.()
  error_unsubscribe?.()
  room_info_unsubscribe?.()
  player_list_unsubscribe?.()
})
</script>

<template>
  <div class="everything-wrapper">
    <div class="iframe-wrapper">
      <iframe
        v-if="gameOn"
        :src="iframeSrc"
        allowtransparency="true"
        frameborder="0"
        scrolling="no"
        style="color-scheme: auto"
      ></iframe>
      <div v-else-if="errorState" class="iframe-message">
        <h2>bruh</h2>
        <p>An error has occurred :(</p>
      </div>
      <div v-else class="iframe-message">
        <h2>Joining now</h2>
        <p>Just a second...</p>
      </div>
    </div>

    <div class="room-info-bar">
      <div class="player-list-header">
        <h3>Robot Destructor</h3>
      </div>
      <div class="room-player-list" style="height: 60%">
        <FriendTag
          v-for="player in roomInfo.players"
          :key="player?.user_id || player?.id"
          :user_id="player?.user_id || player?.id"
          :display-name="player?.displayName || player?.username"
          :username="player?.username"
        />
      </div>
      <hr />
      <div class="room-chat">
        <div class="message-history"></div>
        <form class="chat-form">
          <input type="text" placeholder="Send a message..." />
          <button type="submit" class="option-button"><div class="ui-icon send-icon"></div></button>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.everything-wrapper {
  width: calc(100vw - var(--aside-width));
  height: calc(100vh - var(--header-height));
  left: var(--aside-width);
  top: var(--header-height);
  position: fixed;
  display: flex;
}

.room-stage {
  display: flex;
  align-items: stretch;
  width: 100%;
  height: calc(100vh - var(--header-height, 0px));
  padding-top: 10px;
  box-sizing: border-box;
  overflow: hidden;
}

.iframe-wrapper {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  display: flex;
}

.iframe-wrapper iframe {
  width: 100%;
  height: 100%;
  border: none;
}

.room-info-bar {
  flex: 0 0 300px;
  width: 300px;
  min-width: 200px;
  max-width: 50vw;
  height: 100%;
  overflow-y: auto;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  background-color: var(--nav-color-translucid);
  backdrop-filter: blur(10px);
  border-left: 1px solid var(--border-color);
}

.room-player-list,
.room-chat {
  padding: 10px 20px;
  width: calc(100% - 40px);
  height: calc(100% - 20px);
  overflow: scroll;
}

.message-history {
  width: 100%;
  height: calc(100% - 40px);
  display: flex;
  flex-direction: column;
}

.chat-form {
  width: 100%;
  height: 40px;
  flex-shrink: 0;
  flex-grow: 0;
  display: flex;
  flex-direction: row;
}

.chat-form input[type='text'] {
  width: 100%;
  height: 100%;
  padding: 0;
  border: none;
  background-color: transparent;
}

.chat-form input[type='text']:focus-visible {
  outline: none;
}

.chat-form button {
  width: 30px;
  flex-shrink: 0;
}

.ui-icon.send-icon {
  -webkit-mask-image: url('@/assets/send.svg');
  mask-image: url('@/assets/send.svg');
  width: 20px;
  height: 20px;
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  flex-shrink: 0;
}

hr {
  border: none;
  min-width: 1px;
  min-height: 1px;
  background-color: var(--border-color);
}

.player-list-header {
  padding: 15px 20px;
  width: calc(100% - 40px);
  height: 30px;
  border-bottom: 1px solid var(--border-color);
  flex-shrink: 0;
  flex-grow: 0;
  display: flex;
  align-items: center;
}

.iframe-message {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  margin: auto;
  width: 100%;
  height: 100%;
}
</style>
