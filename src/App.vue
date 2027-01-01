<script setup>
import { ref, onMounted, onUnmounted, provide } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { session, initializeSession } from '@/utils/user'
import { playAudio } from './utils/audio.js'
import { setMLPClient } from '@/router'
import defaultProfilePicture from '@/assets/default-profile-picture.svg'
import PopUpMsg from './components/PopUpMsg.vue'
import GuestDialog from './components/GuestDialog.vue'
import MarkdownDialog from './components/MarkdownDialog.vue'
import PasswordDialog from './components/PasswordDialog.vue'
import InfoTag from './components/InfoTag.vue'
import notificationSFX from '@/assets/notification.wav'
import presenceOnlineSFX from '@/assets/presence-online.mp3'
import presenceErrorSFX from '@/assets/presence-error.mp3'
import AdminPanel from './components/adminPanel.vue'
import { useI18n } from 'vue-i18n'
import {
  popupState,
  hidePopup,
  onConfirm,
  onCancel,
  popupAlert,
  popupConfirm,
  popupPrompt,
  guestPrompt,
  markdownPrompt,
  popup,
  passwordPrompt,
} from '@/utils/popup'

const myDisplayNameTag = ref(null)
const myUsernameTag = ref(null)
const lastRightClick = ref(0)

const notifications = ref([])
const notificationAudio = new Audio(notificationSFX)
const recentCommunities = ref([])
const refreshKey = ref(0)

const adminOverlay = ref(null)
const showSidebar = ref(false)
const query = ref('')
const router = useRouter()
const { t, tm } = useI18n()

let notificationId = 0
let isAdminOpen = false

function showInfoTag(text, username = null) {
  const id = ++notificationId

  notifications.value.push({
    id,
    text,
    username,
  })

  setTimeout(() => {
    notifications.value = notifications.value.filter((notification) => notification.id !== id)
  }, 5000)
}

provide('showPopup', popup.show)
provide('hidePopup', hidePopup)
provide('popupAlert', popupAlert)
provide('popupConfirm', popupConfirm)
provide('popupPrompt', popupPrompt)
provide('guestPrompt', guestPrompt)
provide('showInfoTag', showInfoTag)
provide('markdownPrompt', markdownPrompt)
provide('passwordPrompt', passwordPrompt)
provide('popup', popup)
provide('softRefresh', refreshView)

let friendStrings = tm('tip.friend_online')

let lastFriendNotification = {}
let friendNotificationCount = {}

async function getRecentCommunities() {
  try {
    const response = await fetch('https://api.maltion.com/mnetwork/get-followed-communities', {
      credentials: 'include',
    })
    if (response.ok) {
      const response_json = await response.json()
      recentCommunities.value = response_json.following
    }
  } catch (error) {
    console.error(error)
  }
}

function handleRightClick(event) {
  const now = Date.now()

  if (lastRightClick.value !== 0 && now - lastRightClick.value <= 400) {
    showInfoTag(t('tip.right_click'))

    lastRightClick.value = 0
    return
  }

  lastRightClick.value = now
}

document.addEventListener('keydown', (event) => {
  if (event.repeat || session.trust < 10) return

  if (event.altKey && event.shiftKey && event.code === 'KeyA') {
    event.preventDefault()

    isAdminOpen = !isAdminOpen
    toggleAdminPanel(isAdminOpen)
  }
})

function search() {
  if (query.value && query.value.length > 0) {
    router.push(`/search?q=${encodeURIComponent(query.value)}`)
  }
}

async function lazySearch() {
  query.value = ''
  query.value = await popupPrompt(
    'Enter query',
    "What do you want to search (I'M SORRY FOR THIS LEVEL OF UI DESIGN LAZINESS I'LL IMPROVE IT SOON I SWEAR)",
  )
  search()
}

function toggleAdminPanel(open) {
  adminOverlay.value.style.display = open ? 'flex' : 'none'
}

function toggleSidebar() {
  showSidebar.value = !showSidebar.value
}

class MLPClient {
  constructor() {
    this.ws = null
    this.listeners = {}
  }

  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = []
    }

    this.listeners[event].push(callback)

    return () => {
      this.off(event, callback)
    }
  }

  off(event, callback) {
    if (!this.listeners[event]) return

    this.listeners[event] = this.listeners[event].filter((listener) => listener !== callback)
  }

  emit(event, data) {
    this.listeners[event]?.forEach((callback) => callback(data))
  }

  connect() {
    this.ws = new WebSocket('wss://api.maltion.com/mnetwork-live-presence')

    this.ws.onopen = () => {
      console.log('[MLP] Connected!')
      this.send('navigate', window.location.pathname.toLocaleLowerCase())
      this.send('online_friends', null)
      this.send('available_rooms', null)
    }

    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data)
      console.log('[MLP] Received message:', data)
      this.handleMessage(data)
    }

    this.ws.onclose = (event) => {
      console.warn('[MLP] Disconnected :/ (Attempting to reconnect in 5 seconds...)')
      console.warn('Code:', event.code)
      console.warn('Reason:', event.reason)
      console.warn('Clean:', event.wasClean)

      setTimeout(() => {
        this.connect()
      }, 5000)
    }

    this.ws.onerror = (error) => {
      console.error('[MLP] Error:', error)
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
  }

  send(type, content) {
    if (this.ws?.readyState !== WebSocket.OPEN) {
      console.error('[MLP] WebSocket is not open. Cannot send message.')
      return
    }

    this.ws.send(JSON.stringify({ type: type, content: content }))
  }

  handleMessage(data) {
    switch (data.type) {
      case 'status': {
        break
      }

      case 'notification_count': {
        session.notification_count = data.content
        break
      }

      case 'online_friends': {
        session.online_friends = data.content
        break
      }

      case 'available_rooms': {
        session.room_friends = data.content
        break
      }

      case 'online_friend': {
        const exists = session.online_friends.some(
          (friend) => friend.user_id === data.content.user_id,
        )
        if (!exists) {
          session.online_friends.push(data.content)
          const currentTime = Date.now()
          if (
            friendNotificationCount[data.content.id] <= 5 ||
            !friendNotificationCount[data.content.id]
          ) {
            if (friendNotificationCount[data.content.id] == 5) playAudio(presenceErrorSFX)
            else playAudio(presenceOnlineSFX)
            showInfoTag(
              `${friendStrings[friendNotificationCount[data.content.id] || 0].replace('{user}', data.content.displayName)}`,
              data.content.username,
            )
          }
          if (currentTime - lastFriendNotification[data.content.id] < 30000) {
            if (lastFriendNotification[data.content.id]) {
              friendNotificationCount[data.content.id]++
            } else {
              lastFriendNotification[data.content.id] = 1
            }
          } else friendNotificationCount[data.content.id] = 0
          lastFriendNotification[data.content.id] = currentTime
        }
        break
      }

      case 'offline_friend': {
        session.online_friends = session.online_friends.filter(
          (friend) => friend.user_id !== data.content.user_id,
        )
        break
      }

      case 'notification': {
        if (!session?.settings?.disableSFX) {
          notificationAudio.currentTime = 0
          notificationAudio.play().catch(() => {})
        }
        showInfoTag(data.content)
        session.notification_count++
        break
      }

      case 'direct_message': {
        break
      }

      case 'typing': {
        const friend = session.friend_list.find((friend) => friend.id === data.content.id)

        if (friend) {
          friend.lastTyped = Date.now()
        }

        break
      }

      case 'error': {
        console.error('[MLP] Error:', data.content)
        break
      }

      case 'function_response': {
        break
      }

      default:
        console.warn(
          '[MLP] Server sent an unknown message type, so it was ignored. Your client might be outdated. Message type:',
          data.type,
        )
    }

    this.emit(data.type, data.content)
  }
}

function refreshView() {
  refreshKey.value++
}

const mlpClient = new MLPClient()
provide('MLPClient', mlpClient)
setMLPClient(mlpClient)

onMounted(async () => {
  window.addEventListener('contextmenu', handleRightClick)
  popupAlert(
    'MNetwork Beta (Dev build)',
    "You are currently using a development test build of the new MNetwork frontend. This build is highly unstable, incomplete, has lots of weird visual bugs, and isn't meant for your use at the moment. You're allowed to use this frontend, but be ware of possible future changes or incompatibilities (MNetwork Live Presence or Markdown everywhere will not work with the old frontend).",
    { type: 'warning' },
  )
  await initializeSession()
  getRecentCommunities()
  if (session.loggedIn) mlpClient.connect()
})

onUnmounted(() => {
  window.removeEventListener('contextmenu', handleRightClick)
})
</script>

<template>
  <div class="admin-overlay" style="display: none" ref="adminOverlay">
    <AdminPanel />
  </div>
  <Transition name="overlay">
    <div
      v-if="popupState.overlayVisible"
      class="overlay"
      :class="{ 'is-password-dialog': popupState.passwordDialogVisible }"
      @click.self="onCancel"
    >
      <PasswordDialog
        v-if="popupState.passwordDialogVisible"
        :endpoint="popupState.popup.endpoint"
        :body="popupState.popup.body"
        :title="popupState.popup.title"
        :confirm-button="popupState.popup.yes_button_text"
        @confirm="onConfirm"
        @cancel="onCancel"
        @close="hidePopup"
      />

      <GuestDialog
        v-else-if="popupState.guestDialogVisible"
        @confirm="onConfirm"
        @cancel="onCancel"
        @close="hidePopup"
      />

      <MarkdownDialog
        v-else-if="popupState.markdownDialogVisible"
        :title="popupState.popup.title"
        :initial-value="popupState.popup.input_value"
        :placeholder="popupState.popup.input_placeholder"
        :confirm-button="popupState.popup.yes_button_text"
        :minimum-length="popupState.popup.minimumLength"
        :maximum-length="popupState.popup.maximumLength"
        @close="hidePopup"
        @confirm="onConfirm"
        @cancel="onCancel"
      />

      <PopUpMsg
        v-else
        :title="popupState.popup.title"
        :detail="popupState.popup.detail"
        :type="popupState.popup.type"
        :is_question="popupState.popup.is_question"
        :use_primary_button="popupState.popup.use_primary_button"
        :input="popupState.popup.input"
        :input_placeholder="popupState.popup.input_placeholder"
        :input_value="popupState.popup.input_value"
        :yes_button_text="popupState.popup.yes_button_text"
        :no_button_text="popupState.popup.no_button_text"
        @close="hidePopup"
        @confirm="onConfirm"
        @cancel="onCancel"
      />
    </div>
  </Transition>

  <TransitionGroup name="info-tag" tag="div" class="info-tag-container">
    <InfoTag
      v-for="notification in notifications"
      :key="notification.id"
      :text="notification.text"
      :username="notification.username"
    />
  </TransitionGroup>

  <header
    :class="{ 'grayscale-bg': popupState.overlayVisible && popupState.passwordDialogVisible }"
  >
    <div class="left-side">
      <button class="option-button nav-toggler show-on-small-screen" @click="toggleSidebar">
        <div class="ui-icon menu" />
      </button>
      <div class="logo-wrapper">
        <RouterLink to="/">
          <h2 class="logo">
            <!--<span>M</span>Network--><img src="@/assets/xmas-logo.png" alt="MNetwork" />
          </h2>
        </RouterLink>
      </div>

      <button class="option-button mobile-search" @click="lazySearch">
        <div class="ui-icon search"></div>
      </button>

      <a tabindex="0" class="skip-navigation-link" href="#main-content">
        {{ $t('actions.skip_navigation') }}
      </a>
    </div>

    <div class="middle">
      <form class="search-bar" @submit.prevent @submit="search">
        <input type="text" maxlength="500" :placeholder="$t('actions.search')" v-model="query" />
        <hr />
        <button type="submit">
          <div class="ui-icon search"></div>
        </button>
      </form>
    </div>

    <div class="account-side">
      <div class="sign-buttons" v-if="session.initialized && !session.loggedIn">
        <a class="option-button" href="https://accounts.maltion.com/register">
          {{ $t('actions.signup') }}
        </a>

        <a class="tertiary-button" href="https://accounts.maltion.com/login?next=mnetwork">
          {{ $t('actions.signin') }}
        </a>
      </div>

      <a
        class="user-button"
        v-if="session.initialized && session.loggedIn"
        href="https://accounts.maltion.com/"
        target="_blank"
      >
        <img
          :src="session.profilePicture"
          @error="session.profilePicture = defaultProfilePicture"
        />

        <div class="text">
          <h5 ref="myDisplayNameTag">
            {{ session.displayName }}
          </h5>

          <h6 ref="myUsernameTag">@{{ session.username }}</h6>
        </div>
      </a>
    </div>
  </header>

  <div class="search-suggestions">
    <a>Suggestion 1</a>
    <a>Suggestion 2</a>
    <a>Suggestion 3</a>
  </div>

  <aside
    class="main-navigation-aside"
    :class="{
      'grayscale-bg': popupState.overlayVisible && popupState.passwordDialogVisible,
      reduced: !showSidebar,
    }"
  >
    <nav class="main-navigation-bar">
      <RouterLink to="/">
        <div class="ui-icon home"></div>
        <span>{{ $t('nav.home') }}</span>
      </RouterLink>

      <RouterLink to="/communities">
        <div class="ui-icon communities"></div>
        <span>{{ $t('nav.communities') }}</span>
      </RouterLink>

      <RouterLink to="/notifications">
        <div class="ui-icon notifications"></div>
        <span>{{ $t('nav.notifications') }}</span>
        <div
          class="count notifications"
          v-if="session.initialized && session.loggedIn && session.notification_count > 0"
        >
          {{ session.notification_count < 1000 ? session.notification_count : 'uhh' }}
        </div>
      </RouterLink>

      <RouterLink to="/friends">
        <div class="ui-icon friends"></div>
        <span>{{ $t('nav.friends') }}</span>
        <div class="count online" v-if="session.online_friends.length > 0">
          {{ session.online_friends.length }}
        </div>
      </RouterLink>

      <RouterLink to="/profile">
        <div class="ui-icon profile"></div>
        <span>{{ $t('nav.profile') }}</span>
      </RouterLink>
    </nav>

    <hr />

    <h4 class="rc-title">{{ $t('nav.favorite_communities') }}</h4>
    <nav class="recent-navigation-bar">
      <h5 v-if="!session.loggedIn && 0" class="not-logged-in-rc-message">
        {{ $t('hint.favcomm_signin') }}
      </h5>
      <h5 v-else-if="recentCommunities.length == 0" class="not-logged-in-rc-message">
        {{ $t('hint.favcomm_empty') }}
      </h5>
      <div v-else class="recent-communities-list">
        <RouterLink
          v-for="comm in recentCommunities"
          :key="comm.community_id"
          :to="`/communities/${comm.community_id}`"
        >
          {{ comm.name }}
        </RouterLink>
      </div>
    </nav>
  </aside>

  <main :class="{ 'grayscale-bg': popupState.overlayVisible && popupState.passwordDialogVisible }">
    <div class="content" id="main-content" tabindex="-1">
      <RouterView :key="`${$route.fullPath}-${refreshKey}`" />
    </div>
  </main>
</template>

<style scoped>
header {
  width: calc(100vw - 40px);
  height: var(--header-height);
  padding: 0 20px;
  display: flex;
  align-items: center;
  background-color: var(--header-color);
  border-bottom: 1px solid var(--border-color);
  position: fixed;
  top: 0;
  left: 0;
  user-select: none;
  justify-content: space-between;
  z-index: 100;
  box-shadow: 0 0 5px 3px #0004;
}

header .logo {
  color: var(--header-text-color);
  font-weight: 700;
  font-size: 24px;
}

header .logo span {
  color: var(--header-accent-color);
  opacity: 0.5;
}

header a {
  text-decoration: none;
  color: var(--text-color);
}

header .option-button {
  color: #fff;
}

aside {
  position: fixed;
  display: flex;
  flex-direction: column;
  width: var(--aside-width);
  height: calc(100vh - var(--header-height));
  top: var(--header-height);
  left: 0;
  border-right: 1px solid var(--border-color);
  background-color: var(--nav-color-translucid);
  backdrop-filter: blur(10px);
  overflow: hidden;
  z-index: 90;
}

aside nav {
  display: flex;
  flex-direction: column;
  margin: 10px;
  gap: 5px;
}

aside nav a {
  padding: 8px 10px;
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  text-decoration: none;
  color: var(--text-color);
  user-select: none;
  gap: 10px;
  font-weight: 600;
  letter-spacing: 1px;
}

aside nav a span,
aside nav a .ui-icon {
  opacity: 0.8;
}

aside nav a:hover {
  background-color: #8882;
}

aside nav a:hover span,
aside nav a:hover .ui-icon,
aside nav a.router-link-active span,
aside nav a.router-link-exact-active .ui-icon {
  opacity: 1;
}

aside nav a.router-link-active span,
aside nav a.router-link-exact-active .ui-icon {
  color: var(--primary);
}

aside nav a.router-link-active,
aside nav a.router-link-exact-active {
  background-color: var(--selected);
  opacity: 1;
}

aside nav a.router-link-active .ui-icon,
aside nav a.router-link-exact-active .ui-icon {
  background-color: var(--primary);
}

aside hr {
  border-bottom: 1px solid var(--border-color);
  margin: 5px auto;
  width: 90%;
}

.account-side {
  display: flex;
  align-items: center;
}

.sign-buttons {
  display: flex;
  gap: 2px;
}

.user-button {
  display: flex;
  align-items: center;
  gap: 8px;
  user-select: none;
  cursor: pointer;
  text-decoration: none;
  padding: 5px;
  padding-right: 12px;
  border-radius: 10px;
}

.user-button:hover {
  background-color: #8884;
}

.user-button h3,
.user-button h4,
.user-button h5,
.user-button h6 {
  color: var(--header-text-color);
}

.user-button h6 {
  opacity: 0.5;
}

.user-button img {
  border-radius: 100vh;
  width: 32px;
  height: 32px;
  border: 2px solid var(--border-color);
}

.rc-title {
  margin: 16px;
  font-weight: 400;
  opacity: 0.5;
  font-size: 12px;
  margin-bottom: 0;
}

.recent-navigation-bar h5 {
  margin: 8px;
  margin-top: 0;
  font-weight: 400;
  opacity: 0.5;
  font-size: 12px;
}

.recent-navigation-bar {
  height: calc(100% - 305px);
}

.logo-wrapper {
  display: flex;
  align-items: center;
  gap: 20px;
}

.skip-navigation-link {
  position: absolute;
  opacity: 0;
  color: var(--primary);
  text-decoration: underline;
  pointer-events: none;
}

.skip-navigation-link:focus {
  position: relative;
  opacity: 1;
}

.overlay {
  width: 100vw;
  height: 100vh;
  position: fixed;
  top: 0;
  left: 0;
  background-color: #0008;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.overlay-enter-active,
.overlay-leave-active {
  transition: opacity 0.25s ease;
}

.overlay-enter-from,
.overlay-leave-to {
  opacity: 0;
}

.overlay-enter-active .popup-msg,
.overlay-leave-active .popup-msg {
  transition:
    transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1),
    opacity 0.25s ease;
}

.overlay-enter-from .popup-msg,
.overlay-leave-to .popup-msg {
  transform: scale(0.85);
  opacity: 0;
}

.ui-icon {
  width: 24px;
  height: 24px;
  background-color: var(--text-color);
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  -webkit-mask-size: 80% 80%;
  mask-size: 80% 80%;
  display: flex;
  align-items: center;
  justify-content: center;
  mask-position: center;
}

.ui-icon.home {
  -webkit-mask-image: url('@/assets/home.svg');
  mask-image: url('@/assets/home.svg');
}

.ui-icon.communities {
  -webkit-mask-image: url('@/assets/communities.svg');
  mask-image: url('@/assets/communities.svg');
}

.ui-icon.notifications {
  -webkit-mask-image: url('@/assets/notifications.svg');
  mask-image: url('@/assets/notifications.svg');
}

.ui-icon.friends {
  -webkit-mask-image: url('@/assets/friends.svg');
  mask-image: url('@/assets/friends.svg');
}

.ui-icon.profile {
  -webkit-mask-image: url('@/assets/profile.svg');
  mask-image: url('@/assets/profile.svg');
}

aside .ui-icon {
  flex-shrink: 0;
}

.count {
  background-color: #8888;
  color: #fff;
  margin-left: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 12px;
  height: 24px;
  border-radius: 100vh;
  font-weight: 500;
  padding: 0 6px;
}

.count.online {
  background-color: var(--primary);
  box-shadow: 0 0 5px 5px var(--selected);
}

.count.notifications {
  background-color: #f31;
  box-shadow: 0 0 5px 5px #f312;
}

.info-tag-container {
  position: fixed;
  z-index: 9999;
  bottom: 3vh;
  right: 3vh;

  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 10px;

  max-width: 90vw;
  pointer-events: none;
}

.info-tag-enter-active,
.info-tag-leave-active {
  transition:
    opacity 0.3s ease,
    transform 0.3s ease;
}

.info-tag-enter-from {
  opacity: 0;
  transform: translateX(40px);
}

.info-tag-leave-to {
  opacity: 0;
  transform: translateX(40px);
}

.info-tag-leave-active {
  right: 0;
}

.info-tag-move {
  transition: transform 0.3s ease;
}

.recent-communities-list {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: auto;
  gap: 5px;
}

.recent-communities-list a {
  letter-spacing: 0;
  font-weight: 400;
  font-size: 0.9rem;
  color: var(--text-subcolor);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  display: inline;
  flex-shrink: 0;
}

.not-logged-in-rc-message {
  margin-top: 10px;
}

.overlay.is-password-dialog {
  backdrop-filter: grayscale(100%);
  -webkit-backdrop-filter: grayscale(100%);
}

.grayscale-bg {
  filter: grayscale(100%);
  transition: filter 0.25s ease;
}

.admin-overlay {
  z-index: 10000;
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background-color: #8884;
}

.left-side {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ui-icon.menu {
  -webkit-mask-image: url('@/assets/menu.svg');
  mask-image: url('@/assets/menu.svg');
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  flex-shrink: 0;
  background-color: #888;
}

.ui-icon.search {
  -webkit-mask-image: url('@/assets/search.svg');
  mask-image: url('@/assets/search.svg');
  -webkit-mask-size: 80% 80%;
  mask-size: 80% 80%;
  flex-shrink: 0;
  background-color: #fff;
}

.nav-toggler {
  width: 32px;
}

.show-on-small-screen {
  display: none;
}

.search-bar {
  display: flex;
  align-items: center;
  width: 400px;
  height: 32px;
  border: 1px solid var(--border-color);
  overflow: hidden;
  padding-left: 4px;
  border-radius: 8px;
  background-color: #8882;
}

.search-bar:has(:focus-visible) {
  border-color: var(--primary);
}

.search-bar button {
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 5px;
  height: 100%;
  border: none;
  box-shadow: none;
  background-color: transparent;
  flex-shrink: 0;
}

.search-bar input {
  border-radius: 0;
  border: none;
  flex-grow: 1;
  color: #fff;
  background-color: transparent;
}

.search-bar hr {
  width: 1px;
  max-width: 1px;
  height: 24px;
  flex-grow: 1;
  background-color: var(--border-color);
}

.search-bar button:active {
  box-shadow: 0 0 4px 4px #0002 inset;
  transform: none;
}

.search-bar input:focus {
  outline: none;
}

.search-suggestions {
  position: fixed;
  z-index: 95;
  background-color: var(--whites);
  width: 400px;
  height: 200px;
  top: var(--header-height);
  display: none;
  flex-direction: column;
  left: 50%;
  transform: translateX(-61%);
  box-shadow: 0 0 4px 4px #0002;
  border-radius: 0 0 8px 8px;
}

.search-suggestions a {
  height: 36px;
  padding: 0 10px;
  display: flex;
  align-items: center;
  cursor: pointer;
  font-size: 0.9rem;
}

.search-suggestions a:hover,
.search-suggestions a:focus-visible {
  filter: brightness(0.8);
  background-color: inherit;
}

.mobile-search {
  display: none;
  width: 32px;
}

.mobile-search .ui-icon {
  flex-shrink: 0;
}

.logo img {
  height: 30px;
  margin-top: 5px;
}

@media (max-width: 1340px) and (min-width: 920px) {
  .show-on-small-screen {
    display: flex;
  }

  header {
    width: calc(100% - 10px);
    padding: 0 5px;
  }

  .menu-hide {
    opacity: 0;
  }

  aside {
    width: var(--aside-full-width);
    transition: width 0.1s ease;
  }

  aside .main-navigation-bar {
    transition: margin 0.1s ease;
  }

  aside.reduced .main-navigation-bar {
    margin: 10px 0;
  }

  aside .main-navigation-bar a {
    transition: background-color 0.3s ease;
  }

  aside.reduced .main-navigation-bar a span,
  aside.reduced h4,
  aside.reduced .recent-navigation-bar,
  aside.reduced hr {
    display: none;
  }

  aside.reduced {
    width: 44px;
  }

  aside.reduced .main-navigation-bar a {
    background-color: transparent;
  }

  aside.reduced .count {
    transform: translateX(-26px) translateY(-8px) scale(0.7);
    width: fit-content;
    flex-shrink: 0;
  }
}

@media (max-width: 920px) {
  main {
    margin-left: 0;
    padding-bottom: 80px;
  }

  main .content {
    max-width: calc(100vw - 20px);
  }

  aside {
    top: auto;
    bottom: 0;
    left: 0;

    width: 100%;
    height: 65px;

    flex-direction: row;

    border-right: none;
    border-top: 1px solid var(--border-color);
  }

  aside hr,
  aside .rc-title,
  aside .recent-navigation-bar {
    display: none;
  }

  aside .main-navigation-bar {
    width: 100%;
    margin: 0;

    display: flex;
    flex-direction: row;
    justify-content: space-around;
    align-items: center;
    overflow: hidden;

    gap: 0;
  }

  aside .main-navigation-bar a {
    flex: 1;
    height: 100%;

    padding: 8px 0;
    border-radius: 0;

    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;

    gap: 0;
  }

  aside .main-navigation-bar a span {
    display: none;
  }

  aside .main-navigation-bar .ui-icon {
    width: 26px;
    height: 26px;
  }

  aside .count {
    position: absolute;
    margin-left: 20px;
    margin-top: -20px;

    min-width: 14px;
    height: 14px;
    font-size: 10px;
    padding: 0 3px;
  }

  header {
    width: calc(100% - 24px);
    padding: 0 12px;
  }

  header .logo {
    font-size: 20px;
  }

  .user-button .text {
    display: none;
  }

  .search-bar {
    display: none;
  }

  .mobile-search {
    display: flex;
  }
}
</style>
