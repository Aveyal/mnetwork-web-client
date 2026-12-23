<script setup>
import { ref, onMounted, onUnmounted, computed, inject } from 'vue'
import { useRouter } from 'vue-router'
import ContextMenu from '@/components/ContextMenu.vue'
import { popupPrompt, popupAlert, popupConfirm } from '@/utils/popup'
import friendTag from '@/components/FriendTag.vue'
import { initializeSession, session, is_friend_online } from '@/utils/user'

const router = useRouter()
const mlpClient = inject('MLPClient')
const showInfoTag = inject('showInfoTag')

const onlineFriendsTab = ref(null)
const allFriendsTab = ref(null)
const incomingRequestsTab = ref(null)
const outgoingRequestsTab = ref(null)
const scratchRoomsTab = ref(null)

const onlineFriendsTabButton = ref(null)
const allFriendsTabButton = ref(null)
const incomingFriendRequestsButton = ref(null)
const outgoingFriendRequestsButton = ref(null)
const scratchRoomsTabButton = ref(null)

const friendMenuRef = ref(null)
const incomingFriendRequestMenuRef = ref(null)
const outgoingFriendRequestMenuRef = ref(null)
const scratchRoomsMenuRef = ref(null)

const sortedFriends = computed(() => {
  return [...session.friend_list].sort((a, b) => {
    return Number(is_friend_online(b.id)) - Number(is_friend_online(a.id))
  })
})

let loadedFriends = ref(false)
let success_unsubscribe = null
let error_unsubscribe = null
const selectedFRuser = ref(null)

function switchTab(tabName) {
  document.querySelectorAll('.tab-button').forEach((button) => {
    button.classList.remove('selected')
  })
  if (tabName === 'online') {
    onlineFriendsTab.value.style.display = 'flex'
    allFriendsTab.value.style.display = 'none'
    incomingRequestsTab.value.style.display = 'none'
    outgoingRequestsTab.value.style.display = 'none'
    scratchRoomsTab.value.style.display = 'none'
    onlineFriendsTabButton.value.classList.add('selected')
  } else if (tabName === 'all') {
    onlineFriendsTab.value.style.display = 'none'
    allFriendsTab.value.style.display = 'flex'
    incomingRequestsTab.value.style.display = 'none'
    outgoingRequestsTab.value.style.display = 'none'
    scratchRoomsTab.value.style.display = 'none'
    allFriendsTabButton.value.classList.add('selected')
  } else if (tabName === 'incoming') {
    onlineFriendsTab.value.style.display = 'none'
    allFriendsTab.value.style.display = 'none'
    incomingRequestsTab.value.style.display = 'flex'
    outgoingRequestsTab.value.style.display = 'none'
    scratchRoomsTab.value.style.display = 'none'
    incomingFriendRequestsButton.value.classList.add('selected')
  } else if (tabName === 'outgoing') {
    onlineFriendsTab.value.style.display = 'none'
    allFriendsTab.value.style.display = 'none'
    incomingRequestsTab.value.style.display = 'none'
    outgoingRequestsTab.value.style.display = 'flex'
    scratchRoomsTab.value.style.display = 'none'
    outgoingFriendRequestsButton.value.classList.add('selected')
  } else if (tabName === 'scratchRooms') {
    onlineFriendsTab.value.style.display = 'none'
    allFriendsTab.value.style.display = 'none'
    incomingRequestsTab.value.style.display = 'none'
    outgoingRequestsTab.value.style.display = 'none'
    scratchRoomsTab.value.style.display = 'flex'
    scratchRoomsTabButton.value.classList.add('selected')
  }
}

async function addFriend() {
  let username = await popupPrompt(
    'Send friend request',
    'Enter the username of the user you want to send a friend request to:',
    { type: 'question', yes_button_text: 'Send', no_button_text: 'Cancel' },
  )
  if (username) {
    if (username.length < 3) {
      popupAlert('Error', 'The username must be at least 3 characters long.', { type: 'error' })
      return
    }
    const body = JSON.stringify({ friend_name: username, message: 'No message added.' })
    const response = await fetch(`https://api.maltion.com/add-friend`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body,
    })
    const responseData = await response.json()
    if (response.ok) {
      session.outgoing_friend_requests.push({
        user_id: responseData?.['friend']?.['id'] ?? 0,
        username: responseData?.['friend']?.['username'] ?? username,
        displayName:
          responseData?.['friend']?.['displayName'] ??
          responseData?.['friend']?.['username'] ??
          username,
      })
      popupAlert(
        'Friend request sent',
        `A friend request has been sent to @${responseData?.['friend']?.['username'] ?? username}.`,
      )
    } else {
      popupAlert('Error', responseData.detail || 'An unknown error has occurred.', {
        type: 'error',
      })
    }
  }
}

const incomingFriendRequestMenuItems = [
  { label: 'Accept friend request', action: 'accept' },
  { label: 'Decline friend request', action: 'decline' },
  { type: 'separator' },
  { label: "Go to user's profile", action: 'profile' },
  { label: "Go to user's profile in a new tab", action: 'profile-new-tab' },
]

const outgoingFriendRequestMenuItems = [
  { label: 'Cancel friend request', action: 'cancel-friend-request' },
  { type: 'separator' },
  { label: "Go to user's profile", action: 'profile' },
  { label: "Go to user's profile in a new tab", action: 'profile-new-tab' },
]

const friendMenuItems = computed(() => [
  { label: 'Direct messaging', action: 'dm' },
  { label: 'Direct messaging in a new tab', action: 'dm-new-tab' },
  { type: 'separator' },

  selectedFRuser.value?.muted
    ? { label: 'Unsilence friend', action: 'unmute' }
    : { label: 'Silence friend', action: 'mute' },

  { label: 'Delete friend', action: 'delete' },
  { type: 'separator' },
  { label: "Go to friend's profile", action: 'profile' },
  { label: "Go to friend's profile in a new tab", action: 'profile-new-tab' },
])

const scratchRoomsMenuItems = [
  { label: 'Join', action: 'join' },
  { type: 'separator' },
  { label: "Go to user's profile", action: 'profile' },
  { label: "Go to user's profile in a new tab", action: 'profile-new-tab' },
]

async function handleFriendMenuSelect({ action }) {
  if (!selectedFRuser.value) {
    popupAlert('Error', 'You have to select a friend request first.', { type: 'error' })
    return
  }
  switch (action) {
    case 'accept': {
      const body = JSON.stringify({
        friend_name: selectedFRuser.value.username,
        message: 'No message added.',
      })
      const response = await fetch(`https://api.maltion.com/add-friend`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body,
      })
      const response_data = await response.json()
      if (response.ok) {
        popupAlert(
          'Friend request accepted',
          `You are now friends with ${selectedFRuser.value.displayName}!`,
        )
        session.friend_list.push({
          user_id: selectedFRuser.value.id,
          username: selectedFRuser.value.username,
          displayName: selectedFRuser.value.displayName,
        })
        const index = session.incoming_friend_requests.findIndex(
          (ifr) => ifr.id === selectedFRuser.value.id,
        )
        if (index !== -1) session.incoming_friend_requests.splice(index, 1)
      } else {
        popupAlert('Error', response_data.detail || 'An unknown error has occurred.', {
          type: 'error',
        })
      }
      break
    }

    case 'decline': {
      const body = JSON.stringify({ friend_name: selectedFRuser.value.username })
      const response = await fetch(`https://api.maltion.com/decline-friend-request`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body,
      })
      const response_data = await response.json()
      if (response.ok) {
        const index = session.incoming_friend_requests.findIndex(
          (ifr) => ifr.id === selectedFRuser.value.id,
        )
        if (index !== -1) session.incoming_friend_requests.splice(index, 1)
      } else {
        popupAlert('Error', response_data.detail || 'An unknown error has occurred.', {
          type: 'error',
        })
      }
      break
    }

    case 'cancel-friend-request': {
      const body = JSON.stringify({ friend_name: selectedFRuser.value.username })
      const response = await fetch(`https://api.maltion.com/cancel-friend-request`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body,
      })
      const response_data = await response.json()
      if (response.ok) {
        const index = session.outgoing_friend_requests.findIndex(
          (ifr) => ifr.id === selectedFRuser.value.id,
        )
        if (index !== -1) session.outgoing_friend_requests.splice(index, 1)
      } else {
        popupAlert('Error', response_data.detail || 'An unknown error has occurred.', {
          type: 'error',
        })
      }
      break
    }

    case 'dm': {
      router.push(`/dm/${selectedFRuser.value.username}`)
      break
    }

    case 'dm-new-tab': {
      window.open(`/dm/${selectedFRuser.value.username}`)
      break
    }

    case 'delete': {
      let choice = await popupConfirm(
        'Confirm action',
        `Are you sure you want to remove @${selectedFRuser.value.username} from your friend list?`,
        { type: 'warning' },
      )
      if (choice)
        try {
          const body = JSON.stringify({ friend_name: selectedFRuser.value.username })
          const response = await fetch(`https://api.maltion.com/remove-friend`, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body,
          })
          const response_data = await response.json()
          if (response.ok) {
            const index = session.friend_list.findIndex(
              (friend) => friend.id === selectedFRuser.value.id,
            )
            if (index !== -1) session.friend_list.splice(index, 1)
            popupAlert(
              'Friend deleted',
              `@${selectedFRuser.value.username} is no longer your friend.`,
            )
          } else {
            popupAlert('Error', response_data.detail || 'An unknown error has occurred.', {
              type: 'error',
            })
          }
        } catch (error) {
          console.error(error)
          popupAlert(
            'Error',
            "An error has occurred. Check your browser's Inspect console (F12) for details.",
            { type: 'error ' },
          )
        }
      break
    }

    case 'mute': {
      try {
        const body = JSON.stringify({ friend_name: selectedFRuser.value.username })
        const response = await fetch('https://api.maltion.com/mute-friend', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body,
        })
        const response_data = await response.json()
        if (response.ok) {
          const index = session.friend_list.findIndex(
            (friend) => friend.id === selectedFRuser.value.id,
          )
          if (index !== -1) session.friend_list[index].muted = true
        } else {
          popupAlert('Error', response_data.detail || 'An unknown error has occurred.', {
            type: 'error',
          })
        }
      } catch (error) {
        console.error(error)
        popupAlert(
          'Error',
          "An error has occurred. Check your browser's Inspect console (F12) for details.",
          { type: 'error ' },
        )
      }
      break
    }

    case 'unmute': {
      try {
        const body = JSON.stringify({ friend_name: selectedFRuser.value.username })
        const response = await fetch('https://api.maltion.com/unmute-friend', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body,
        })
        const response_data = await response.json()
        if (response.ok) {
          const index = session.friend_list.findIndex(
            (friend) => friend.id === selectedFRuser.value.id,
          )
          if (index !== -1) session.friend_list[index].muted = false
        } else {
          popupAlert('Error', response_data.detail || 'An unknown error has occurred.', {
            type: 'error',
          })
        }
      } catch (error) {
        console.error(error)
        popupAlert(
          'Error',
          "An error has occurred. Check your browser's Inspect console (F12) for details.",
          { type: 'error ' },
        )
      }
      break
    }

    case 'profile': {
      router.push(`/users/${selectedFRuser.value.username}`)
      break
    }

    case 'profile-new-tab': {
      window.open(`/users/${selectedFRuser.value.username}`)
      break
    }

    case 'join': {
      const hostId = selectedFRuser.value?.host_id

      console.log('[Scratch Rooms] Joining host:', hostId)
      console.log('[Scratch Rooms] Selected user:', selectedFRuser.value)

      if (hostId == null) {
        console.error('Missing host ID:', selectedFRuser.value)
        popupAlert('Error', 'The selected room has no host ID.', { type: 'error' })
        break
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
        localStorage.setItem('roomCredential', message.credential)
        router.push(`/rooms/${message.host_id}`)
      })

      error_unsubscribe = mlpClient.on('sgr/error', (message) => {
        console.error('[Scratch Rooms] Join error:', message)
        popupAlert('Error', message || 'An unknown error has occurred.', { type: 'error' })
      })

      mlpClient.send('sgr/join_room', payload)

      break
    }

    default:
      break
  }
}

function openIncomingFriendRequestMenu(event, user) {
  selectedFRuser.value = user
  selectedFRuser.value.username = user.author
  incomingFriendRequestMenuRef.value.open(event)
}

function openOutgoingFriendRequestMenu(event, user) {
  selectedFRuser.value = user
  selectedFRuser.value.username = user.recipient
  outgoingFriendRequestMenuRef.value.open(event)
}

function openFriendMenu(event, user) {
  selectedFRuser.value = user
  friendMenuRef.value.open(event)
}

function openScratchRoomsMenu(event, room) {
  console.log('[Scratch Rooms] Selected room:', room)

  selectedFRuser.value = {
    ...room,
    id: room.host_id,
    host_id: room.host_id,
  }

  console.log('[Scratch Rooms] Menu selection:', selectedFRuser.value)

  scratchRoomsMenuRef.value.open(event)
}

onMounted(async () => {
  switchTab(window.location.hash.slice(1))
  await initializeSession(true)
  loadedFriends.value = true
})

onUnmounted(() => {
  success_unsubscribe?.()
  error_unsubscribe?.()
})
</script>

<template>
  <div class="friend-list-wrapper">
    <div class="friend-list-title">
      <h3>{{ $t('subtitle.all_friends') }}</h3>
      <button class="option-button icon-button" @click="addFriend()">
        <div class="ui-icon add-friend"></div>
      </button>
    </div>
    <div class="friend-list-list">
      <p
        v-if="session.initialized && session.friend_list.length == 0 && loadedFriends"
        class="empty-content"
      >
        {{ $t('hint.no_friends') }}
      </p>
      <friendTag
        v-for="friend in sortedFriends"
        :key="friend.id"
        :username="friend.username"
        :displayName="friend.displayName"
        :user_id="friend.id"
        :link="`/dm/${friend.username}`"
        :muted="friend.muted"
        @contextmenu.prevent="openFriendMenu($event, friend)"
      />
    </div>
  </div>

  <div class="tab-control-wrapper">
    <button
      class="tab-button selected hide-on-mobile"
      tabindex="0"
      @click="switchTab('online')"
      ref="onlineFriendsTabButton"
    >
      <span class="show-pc">{{ $t('subtitle.online_friends') }}</span>
      <span class="show-mobile">Online</span>
    </button>
    <button
      class="tab-button all-friends-tab-button"
      tabindex="0"
      @click="switchTab('all')"
      ref="allFriendsTabButton"
    >
      {{ $t('subtitle.all_friends') }}
    </button>
    <button
      class="tab-button"
      tabindex="0"
      @click="switchTab('incoming')"
      ref="incomingFriendRequestsButton"
    >
      <span class="show-pc">{{ $t('subtitle.incoming_friend_requests') }}</span>
      <span class="show-mobile">{{ $t('subtitle.incoming_friend_requests') }}</span>
    </button>
    <button
      class="tab-button"
      tabindex="0"
      @click="switchTab('outgoing')"
      ref="outgoingFriendRequestsButton"
    >
      <span class="show-pc">{{ $t('subtitle.outgoing_friend_requests') }}</span>
      <span class="show-mobile">{{ $t('subtitle.outgoing_friend_requests') }}</span>
    </button>
    <button
      class="tab-button"
      tabindex="0"
      @click="switchTab('scratchRooms')"
      ref="scratchRoomsTabButton"
    >
      {{ $t('subtitle.scratch_cloud_rooms') }}
    </button>
  </div>

  <div class="content-wrapper" ref="onlineFriendsTab">
    <friendTag
      v-for="friend in session.online_friends"
      :key="friend.user_id"
      :username="friend.username"
      :displayName="friend.displayName"
      :user_id="friend.user_id"
      :link="`/dm/${friend.username}`"
      :muted="session.friend_list.find((f) => f.id === friend.user_id)?.muted ?? false"
      @contextmenu.prevent="
        openFriendMenu($event, session.friend_list.find((f) => f.id === friend.user_id) ?? friend)
      "
    />
    <p v-if="session.online_friends.length == 0 && loadedFriends" class="empty-content">
      {{ $t('hint.no_online_friends') }}
    </p>
  </div>

  <div class="content-wrapper" ref="allFriendsTab" style="display: none">
    <friendTag
      v-for="friend in sortedFriends"
      :key="friend.id"
      :username="friend.username"
      :displayName="friend.displayName"
      :user_id="friend.id"
      :link="`/dm/${friend.username}`"
      :muted="friend.muted"
      @contextmenu.prevent="openFriendMenu($event, friend)"
    />
    <p v-if="session.friend_list.length == 0 && loadedFriends" class="empty-content">
      {{ $t('hint.no_friends') }}
    </p>
  </div>

  <div class="content-wrapper" ref="incomingRequestsTab" style="display: none">
    <friendTag
      v-for="user in session.incoming_friend_requests"
      :key="user.id"
      :username="user.author || user.username"
      :displayName="user.displayName"
      :user_id="user.id"
      @click="openIncomingFriendRequestMenu($event, user)"
      @contextmenu.prevent="openIncomingFriendRequestMenu($event, user)"
    />
    <p v-if="session.incoming_friend_requests.length == 0 && loadedFriends" class="empty-content">
      {{ $t('hint.no_pending_incoming_friend_requests') }}
    </p>
  </div>

  <div class="content-wrapper" ref="outgoingRequestsTab" style="display: none">
    <friendTag
      v-for="user in session.outgoing_friend_requests"
      :key="user.id"
      :username="user.recipient || user.username"
      :displayName="user.displayName"
      :user_id="user.id"
      @click="openOutgoingFriendRequestMenu($event, user)"
      @contextmenu.prevent="openOutgoingFriendRequestMenu($event, user)"
    />
    <p v-if="session.outgoing_friend_requests.length == 0 && loadedFriends" class="empty-content">
      {{ $t('hint.no_pending_outgoing_friend_requests') }}
    </p>
  </div>

  <div class="content-wrapper" ref="scratchRoomsTab" style="display: none">
    <friendTag
      v-for="friend in session.room_friends"
      :key="friend.host_id"
      :username="friend.username"
      :displayName="friend.displayName"
      :user_id="friend.host_id"
      :link="`/dm/${friend.username}`"
      :muted="session.friend_list.find((f) => f.id === friend.host_id)?.muted ?? false"
      @click.prevent="openScratchRoomsMenu($event, friend)"
      @contextmenu.prevent="openScratchRoomsMenu($event, friend)"
    />
    <p v-if="session.room_friends.length == 0 && loadedFriends" class="empty-content">
      {{ $t('hint.no_game_rooms') }}
    </p>
  </div>

  <ContextMenu
    ref="incomingFriendRequestMenuRef"
    :items="incomingFriendRequestMenuItems"
    @select="handleFriendMenuSelect"
  />

  <ContextMenu
    ref="outgoingFriendRequestMenuRef"
    :items="outgoingFriendRequestMenuItems"
    @select="handleFriendMenuSelect"
  />

  <ContextMenu ref="friendMenuRef" :items="friendMenuItems" @select="handleFriendMenuSelect" />

  <ContextMenu
    ref="scratchRoomsMenuRef"
    :items="scratchRoomsMenuItems"
    @select="handleFriendMenuSelect"
  />
</template>

<style scoped>
.content-wrapper {
  display: flex;
  flex-direction: column;
  width: 100%;
  margin-top: 66px;
  padding: 5px 0;
  gap: 2px;
}

.tab-control-wrapper {
  display: flex;
  gap: 10px;
  padding: 14px 0 10px 0;
  border-bottom: 1px solid var(--border-color);
  position: fixed;
  background-color: var(--body-color-translucid);
  backdrop-filter: blur(10px);
  top: var(--header-height);
  z-index: 80;
  width: var(--content-width);
}

.tab-control-wrapper button {
  background: none;
  border: none;
  padding: 10px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  box-shadow: none;
  font-weight: 500;
  border-radius: 10px;
  user-select: none;
  color: var(--text-color);
}

.tab-control-wrapper button span {
  color: inherit;
}

.tab-control-wrapper button:hover,
.tab-control-wrapper button:focus-visible {
  color: var(--primary);
  outline: none;
}

.tab-control-wrapper button:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.tab-control-wrapper button.selected {
  color: var(--primary);
  background-color: var(--selected);
}

.empty-content {
  margin: auto;
  padding: 30px;
  opacity: 0.5;
  font-size: 14px;
}

.all-friends-tab-button {
  display: none;
}

.show-pc {
  display: block;
}

.show-mobile {
  display: none;
}

@media screen and (max-width: 920px) {
  .friend-list-wrapper,
  .hide-on-mobile {
    display: none !important;
  }

  .all-friends-tab-button {
    display: flex;
  }

  .show-pc {
    display: none;
  }

  .show-mobile {
    display: block;
  }
}
</style>
