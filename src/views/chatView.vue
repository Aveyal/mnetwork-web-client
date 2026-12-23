<script setup>
import { ref, computed, onMounted, inject, onUnmounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { popupPrompt, popupAlert, popup } from '@/utils/popup'
import { session, is_friend_online, setProfilePicture } from '@/utils/user'
import { useEditor, EditorContent } from '@tiptap/vue-3'
import { Editor } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { Markdown } from '@tiptap/markdown'
import MessageTag from '@/components/MessageTag.vue'
import FriendTag from '@/components/FriendTag.vue'
import MentionExtension from '@/utils/mention.js'
import notificationSFX from '@/assets/notification.wav'
import 'emoji-picker-element'

const route = useRoute()
const username = route.params.username
const recipientPfp = ref(null)
const mainUserInput = ref(null)
const messageHistoryEl = ref(null)
const mlpClient = inject('MLPClient')
const placeholderText = ref(`Send message to @${username}`)
const showEmojiPicker = ref(false)
const emojiPickerWrapper = ref(null)
const fetchedFriend = ref({})
const sortedFriends = computed(() => {
  return [...session.friend_list].sort((a, b) => {
    return Number(is_friend_online(b.id)) - Number(is_friend_online(a.id))
  })
})

const editor = useEditor({
  extensions: [
    StarterKit,
    Markdown,
    MentionExtension,
    Placeholder.configure({
      placeholder: () => placeholderText.value,
    }),
  ],
  content: '',
  editorProps: {
    handleKeyDown: (view, event) => {
      mlpClient?.send('typing', username)

      if (event.key !== 'Enter') return false

      const isMultiline = view.state.doc.childCount > 1

      if (!isMultiline) {
        if (event.shiftKey || event.ctrlKey) return false

        event.preventDefault()
        sendMessage()
        return true
      }

      if (event.ctrlKey) {
        event.preventDefault()
        sendMessage()
        return true
      }

      return false
    },
  },
  onUpdate: ({ editor }) => {
    const element = editor.view.dom

    element.style.height = '20px'
    element.style.height = `${element.scrollHeight}px`
  },
})
const typingRefresh = ref(0)
let unsubscribe
let messageHistory = ref([])
let chatPage = 0
let stopFetchingChat = false
let isFetchingChat = false
let typingInterval

onMounted(() => {
  typingInterval = setInterval(() => {
    typingRefresh.value++
  }, 250)
})

onUnmounted(() => {
  clearInterval(typingInterval)
})

function toggleEmojiPicker() {
  showEmojiPicker.value = !showEmojiPicker.value
}

function insertEmoji(event) {
  const emoji = event.detail.unicode

  editor.value?.chain().focus().insertContent(emoji).run()

  showEmojiPicker.value = false
}

function handleClickOutside(event) {
  if (!emojiPickerWrapper.value?.contains(event.target)) {
    showEmojiPicker.value = false
  }
}

async function fetchFriendDetails() {
  try {
    const response = await fetch(
      `https://api.maltion.com/mnetwork/get-user-profile?user=${username}`,
    )
    const response_data = await response.json()
    if (response.ok) {
      fetchedFriend.value = response_data.profile
      placeholderText.value = `Send message to ${fetchedFriend.value?.displayName || `@${username}`}`

      editor.value?.view.dispatch(editor.value.state.tr.setMeta('placeholder', true))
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

async function handleHistoryScroll() {
  const element = messageHistoryEl.value

  if (!element || element.scrollTop > 50) return

  if (isFetchingChat || stopFetchingChat) return

  const previousScrollHeight = element.scrollHeight
  const previousScrollTop = element.scrollTop

  await fetchChat()
  await nextTick()

  const newScrollHeight = element.scrollHeight
  element.scrollTop = previousScrollTop + (newScrollHeight - previousScrollHeight)
}

async function fetchChat() {
  if (isFetchingChat || stopFetchingChat) return

  isFetchingChat = true
  try {
    const response = await fetch(
      `https://api.maltion.com/get-dm?limit=50&user=${username}&page=${chatPage}`,
      {
        credentials: 'include',
      },
    )
    const response_data = await response.json()
    if (response.ok) {
      messageHistory.value.unshift(...response_data.reverse())
      chatPage++
      if (response_data.length < 50) {
        stopFetchingChat = true
      }
    } else {
      popupAlert('Error', response_data?.detail || 'An unknown error has occurred.', {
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
  } finally {
    isFetchingChat = false
  }
}

async function playNotificationAudio() {
  const notificationAudio = new Audio(notificationSFX)
  notificationAudio.currentTime = 0
  await notificationAudio.play().catch(() => {})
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

async function appendMenssage(message, preventSound = false) {
  const mhe = messageHistoryEl.value
  if (!mhe) return

  const distanceFromBottom = mhe.scrollHeight - mhe.clientHeight - mhe.scrollTop

  const shouldScroll = distanceFromBottom <= 300

  if (!message.timestamp) {
    message.timestamp = Date.now()
  }

  messageHistory.value.push({
    user_id: message.user_id,
    username: message.username,
    displayName: message.displayName,
    content: message.content,
    timestamp: message.timestamp,
  })

  await nextTick()

  if (shouldScroll) {
    mhe.scrollTo({
      top: mhe.scrollHeight,
      behavior: 'auto',
    })
  }

  if (document.hidden && !preventSound) {
    playNotificationAudio()
  }
}

function isGroupedMessage(index) {
  if (index === 0) return false

  const current = messageHistory.value[index]
  const previous = messageHistory.value[index - 1]

  if (!current || !previous) return false

  const currentAuthor = (current.username || current.author_name || '').toLowerCase()
  const previousAuthor = (previous.username || previous.author_name || '').toLowerCase()

  if (currentAuthor !== previousAuthor) return false

  const currentTime = new Date(current.timestamp).getTime()
  const previousTime = new Date(previous.timestamp).getTime()

  if (!Number.isFinite(currentTime) || !Number.isFinite(previousTime)) return false

  return Math.abs(currentTime - previousTime) < 60_000
}

async function sendMessage() {
  const message = editor.value?.getMarkdown().trim()

  if (!message) return

  try {
    mlpClient.send('direct_message', {
      username: username,
      message: message,
    })

    /*appendMenssage({
      user_id: session.user_id,
      username: session.username,
      content: message
    });*/

    editor.value.commands.clearContent()
    messageHistoryEl.value.scrollTop = messageHistoryEl.value.scrollHeight
  } catch (error) {
    console.error(error)
    popupAlert(
      'Error',
      "An error has occurred. Check your browser's Inspect console for details.",
      { type: 'error' },
    )
  }
}

function isTyping(friendUsername) {
  typingRefresh.value

  const friend = session.friend_list.find(
    (friend) => friend.username.toLowerCase() === friendUsername.toLowerCase(),
  )

  return !!friend?.lastTyped && Date.now() - friend.lastTyped < 3000
}

function setToNoLongerTyping(friendUsername) {
  const friend = session.friend_list.find(
    (friend) => friend.username.toLowerCase() == friendUsername.toLowerCase(),
  )
  if (friend) friend.lastTyped = 0
}

onMounted(async () => {
  unsubscribe = mlpClient.on('direct_message', (message) => {
    const sender = message.username?.toLowerCase()
    const recipient = message.recipient?.toLowerCase()

    const currentUser = session.username?.toLowerCase()
    const currentRecipient = username?.toLowerCase()

    if (
      (sender === currentUser && recipient === currentRecipient) ||
      (sender === currentRecipient && recipient === currentUser)
    ) {
      setToNoLongerTyping(sender)
      appendMenssage(message)
    }
  })
  mlpClient?.send('navigate', `/dm/${username.toLowerCase()}`)
  document.addEventListener('click', handleClickOutside)
  setProfilePicture(username, recipientPfp.value)
  fetchFriendDetails()
  await fetchChat()
  messageHistoryEl.value.scrollTop = messageHistoryEl.value.scrollHeight
  messageHistoryEl.value?.addEventListener('scroll', handleHistoryScroll)
})

onUnmounted(() => {
  mlpClient?.send('navigate', 'home')
  unsubscribe?.()
  messageHistoryEl.value?.removeEventListener('scroll', handleHistoryScroll)
  document.removeEventListener('click', handleClickOutside)
})
</script>

<template>
  <div class="dm-page">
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
        <FriendTag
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

    <div class="chat-wrapper">
      <div class="chat-header-wrapper">
        <div class="user-wrapper">
          <img
            src="@/assets/default-profile-picture.svg"
            ref="recipientPfp"
            class="recipient-pfp"
          />
          <div class="user-info">
            <h3>{{ fetchedFriend?.displayName || username }}</h3>
            <h5>
              <span
                :class="is_friend_online(fetchedFriend?.id) ? 'online-status' : 'offline-status'"
                >{{ is_friend_online(fetchedFriend?.id) ? '● Online' : 'Offline' }}</span
              >
              <div class="username-part">
                • @{{ fetchedFriend?.username?.toLowerCase() || username }}
              </div>
            </h5>
          </div>
        </div>
      </div>
      <div class="message-history-wrapper" ref="messageHistoryEl">
        <MessageTag
          v-for="(msg, index) in messageHistory"
          :key="`${msg.timestamp}-${msg.username}-${msg.content}`"
          :username="msg?.username || msg?.author_name"
          :displayName="msg?.displayName || msg?.username || msg?.author_name"
          :content="msg?.content"
          :timestamp="msg?.timestamp"
          :isMyMessage="msg?.username?.toLowerCase() === session.username?.toLowerCase()"
          :showInfo="!isGroupedMessage(index)"
        />
      </div>
      <div class="typing-indicator" v-if="isTyping(username)">
        <div class="ui-icon keyboard-icon"></div>
        <p>{{ fetchedFriend?.displayName || username }} is typing...</p>
      </div>
      <div class="chat-input-wrapper">
        <div class="emoji-picker-container" ref="emojiPickerWrapper">
          <button
            class="option-button icon-button emoji-button"
            @click.stop="showEmojiPicker = !showEmojiPicker"
          >
            <div class="ui-icon emoji-icon"></div>
          </button>

          <emoji-picker
            v-if="showEmojiPicker"
            class="emoji-picker"
            @emoji-click="insertEmoji"
            @click.stop
          ></emoji-picker>
        </div>
        <EditorContent
          class="editor-content"
          :editor="editor"
          :placeholder="`Send message to ${fetchedFriend?.displayName ? fetchedFriend?.displayName : `@${username}`}`"
          ref="mainUserInput"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.chat-wrapper {
  top: var(--header-height);
  left: var(--aside-width);
  position: fixed;
  width: calc(100vw - var(--aside-width) - 300px);
  height: calc(100vh - var(--header-height));
  display: flex;
  flex-direction: column;
}

.chat-header-wrapper {
  display: flex;
  align-items: center;
  height: 60px;
  border-bottom: 1px solid var(--border-color);
  flex-shrink: 0;
}

.user-wrapper {
  display: flex;
  align-items: center;
  margin: auto 8px;
  gap: 10px;
}

.user-info {
  display: flex;
  flex-direction: column;
}

h3 {
  font-weight: 600;
  font-size: 18px;
}

h5 {
  font-weight: 400;
  font-size: 12px;
  display: flex;
  gap: 4px;
}

.username-part {
  opacity: 0.5;
}

.recipient-pfp {
  width: 40px;
  height: 40px;
  border-radius: 100%;
  border: 2px solid var(--border-color);
}

.chat-input-wrapper {
  border-top: 1px solid var(--border-color);
  margin-top: auto;
  min-height: 60px;
  max-height: 200px;
  display: flex;
  align-items: center;
  overflow-y: visible;
  flex-shrink: 0;
}

.chat-input-wrapper:has(.ProseMirror:focus) {
  border-top: 1px solid var(--primary);
  outline: 1px solid var(--primary);
}

.chat-input-wrapper .editor-content {
  background-color: inherit;
  font-size: 14px;
  min-height: 20px;
  max-height: 180px;
  padding: 10px;
  border: none;
  width: 100%;
  overflow-y: auto;
  box-sizing: content-box;
}

.chat-input-wrapper :deep(.ProseMirror) {
  min-height: 20px;
  outline: none;
  overflow-wrap: anywhere;
}

.chat-input-wrapper :deep(.ProseMirror):focus-visible {
  outline: none;
}

.chat-input-wrapper :deep(.tiptap p.is-editor-empty:first-child::before) {
  content: attr(data-placeholder);
  float: left;
  pointer-events: none;
  opacity: 0.5;
  height: 0;
}

.ui-icon.emoji-icon {
  -webkit-mask-image: url('@/assets/emoji.svg');
  mask-image: url('@/assets/emoji.svg');
  width: 20px;
  height: 20px;
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  flex-shrink: 0;
}

.message-history-wrapper {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding-bottom: 31px;
  overflow-y: scroll;
  flex: 1;
}

.emoji-picker-container {
  position: relative;
  display: flex;
  align-items: center;
  margin-left: 10px;
  flex-shrink: 0;
}

.emoji-picker {
  position: absolute;
  bottom: calc(100% + 12px);
  left: 0;
  z-index: 1000;

  width: 350px;
  height: 400px;

  .emoji-picker {
    --background: var(--whites);
    --border-color: var(--border-color);
    --indicator-color: var(--primary);
    --input-border-color: var(--border-color);
    --input-font-color: var(--text-color);
    --input-placeholder-color: var(--text-subcolor);

    background: var(--whites);
    color: var(--text-color);

    border: 1px solid #444444;
    border-radius: 12px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);

    width: 350px;
    height: 400px;
  }
}

.typing-indicator {
  font-size: 0.8rem;
  padding: 5px;
  width: 100%;
  display: flex;
  bottom: 61px;
  position: fixed;
  gap: 10px;
  background-color: var(--whites);
  border-top: 1px solid var(--border-color);
}

.typing-indicator p {
  color: var(--text-color);
  opacity: 0.7;
}

@keyframes sine-opacity {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.ui-icon.keyboard-icon {
  -webkit-mask-image: url('@/assets/keyboard.svg');
  mask-image: url('@/assets/keyboard.svg');
  width: 20px;
  height: 20px;
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  flex-shrink: 0;
  margin-left: 2px;
  background-color: var(--text-color);
  animation: sine-opacity 0.5s ease-in-out infinite alternate;
}

.online-status {
  color: var(--primary);
  font-weight: 600;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.offline-status {
  font-weight: 400;
  opacity: 0.5;
}

@media screen and (max-width: 920px) {
  .friend-list-wrapper {
    display: none !important;
  }

  .chat-wrapper {
    position: fixed;
    top: var(--header-height);
    left: 0;
    right: 0;
    bottom: 0;
    width: auto;
    height: auto;
    box-sizing: border-box;
  }

  .chat-header-wrapper {
    height: 58px;
    min-height: 58px;
    padding: 0 12px;
    box-sizing: border-box;
  }

  .user-wrapper {
    margin: 0;
    gap: 10px;
    min-width: 0;
  }

  .user-info {
    min-width: 0;
  }

  .user-info h3 {
    font-size: 16px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .user-info h5 {
    font-size: 11px;
    flex-wrap: wrap;
  }

  .recipient-pfp {
    width: 36px;
    height: 36px;
    flex-shrink: 0;
  }

  .message-history-wrapper {
    min-height: 0;
    padding: 8px 0;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
  }

  .chat-input-wrapper {
    min-height: 58px;
    max-height: 160px;
    padding: 0 8px;
    box-sizing: border-box;
    padding-bottom: env(safe-area-inset-bottom);
  }

  .chat-input-wrapper .editor-content {
    min-width: 0;
    max-height: 130px;
    box-sizing: border-box;
    font-size: 16px;
  }

  .emoji-picker {
    position: fixed;
    left: 50%;
    transform: translateX(-50%);
    bottom: calc(70px + env(safe-area-inset-bottom));
    width: min(350px, calc(100vw - 24px));
    max-width: calc(100vw - 24px);
    height: min(400px, 55dvh);
    z-index: 1000;
  }

  .typing-indicator {
    box-sizing: border-box;
    padding: 6px 10px;
    font-size: 12px;
  }
}

html {
  -webkit-text-size-adjust: 100%;
}

.chat-wrapper {
  min-height: 0;
}

.message-history-wrapper {
  min-height: 0;
}
</style>

<style>
@media screen and (max-width: 920px) {
  body:has(.dm-page) .main-navigation-aside {
    display: none !important;
  }
}
</style>
