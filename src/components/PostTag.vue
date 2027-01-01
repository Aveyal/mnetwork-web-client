<script setup>
import { session } from '@/utils/user.js'
import defaultPfp from '@/assets/default-profile-picture.svg'
import likeSFX from '@/assets/like.mp3'
import unlikeSFX from '@/assets/remove.mp3'
import copySFX from '@/assets/pop.mp3'

import errorImg from '@/assets/image-error.png'
import PostInterface from './PostInterface.vue'
import ContextMenu from './ContextMenu.vue'

import { onMounted, ref, computed, inject, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { getTimeAgo } from '@/utils/time.js'
import { marked } from 'marked'
import { getProfilePicture } from '@/utils/user.js'
import { renderContent } from '@/utils/render.js'
import { removePeriod } from '@/utils/string.js'
import { popup } from '@/utils/popup.js'
import { submitAPI } from '@/utils/api'

const router = useRouter()
const props = defineProps({
  id: { type: Number, required: false },
  thread_id: { type: Number, required: false },
  is_thread: { type: Boolean, required: false },
  is_root_post: { type: Boolean, required: false },
  is_thread_locked: { type: Boolean, required: false },
  is_reply: { type: Boolean, required: false },
  image_type: { type: Number, required: false },
  community_id: { type: Number, required: false },
  community_name: { type: String, required: false, default: '' },
  authorDisplayName: { type: String, required: false, default: '' },
  authorUsername: { type: String, required: false, default: '' },
  title: { type: String, required: false, default: '' },
  content: { type: String, required: false, default: '' },
  date: { type: String, required: false, default: '' },
  likes: { type: Number, required: false, default: 0 },
  activity_detail: { type: String, required: false, default: '' },
  last_activity: { type: String, required: false, default: '' },
  is_loading: { type: Boolean, required: false, default: false },
  replies: { type: Array, required: false, default: () => [] },
  liked: { type: [Boolean, Number], default: false },
  parent_id: { type: Number, required: false },
  username_color: { type: String, default: '#888' },
  click2go2thread: { type: Boolean, default: false },
})

marked.setOptions({
  gfm: true,
  breaks: true,
  headerIds: false,
})

const menuRef = ref(null)
const menuItems = computed(() => {
  const items = [
    { label: 'Open in a new tab', action: 'open', icon: 'open-in-new' },
    { type: 'separator' },
    { label: "Go to author's profile", action: 'profile', icon: 'user' },
    {
      label: "Go to author's profile in a new tab",
      action: 'profile-new-tab',
      icon: 'open-in-new',
    },
    { type: 'separator' },
    { label: 'Go to community', action: 'community', icon: 'community' },
    { label: 'Go to community in a new tab', action: 'community-new-tab', icon: 'open-in-new' },
    { type: 'separator' },
    { label: 'Copy text', action: 'copy', icon: 'copy' },
    { label: 'Copy link', action: 'copy-link', icon: 'link' },
    { label: 'See details', action: 'details', icon: 'info' },
    { label: 'Report', action: 'report', danger: true, icon: 'report' },
  ]

  const isOwnThread =
    (props.is_thread || props.is_root_post) &&
    session?.username &&
    props.authorUsername?.toLowerCase() === session.username?.toLowerCase()

  if (isOwnThread || session.trust >= 10) {
    items.push(
      { type: 'separator' },
      { label: 'Edit title', action: 'edit-title', icon: 'edit' },
      { label: 'Edit content', action: 'edit-content', icon: 'edit' },
      { label: 'Delete thread', action: 'delete-thread', danger: true, icon: 'trash' },
    )
    if (props.is_thread_locked)
      items.push({ label: 'Unlock thread', action: 'unlock-thread', icon: 'lock-open' })
    else items.push({ label: 'Lock thread', action: 'lock-thread', icon: 'lock' })
  }

  if (clickedImageUrl.value) {
    items.unshift(
      { label: 'Open image in a new tab', action: 'open-image', icon: 'open-in-new' },
      { type: 'separator' },
    )
  }

  return items
})

const parsedContent = computed(() => {
  return props.content ? renderContent(props.content).trim() : ''
})

const clickedImageUrl = ref(null)

function handleContextMenu(event) {
  const image = event.target.closest('.img-container img')

  clickedImageUrl.value = image ? image.src : null

  event.preventDefault()
  menuRef.value.open(event, props)
}

function handleContentClick(event) {
  const mentionLink = event.target.closest('a.mention')

  if (mentionLink) {
    const href = mentionLink.getAttribute('href')
    if (href && href.startsWith('/')) {
      event.preventDefault()
      event.stopPropagation()
      router.push(href)
    }
  }
}

const imageUrl = computed(() => {
  const prefix = props.is_thread || props.is_root_post ? `thread_${props.id}` : props.id
  let url
  if (props.image_type === 1) {
    url = `https://uploads.maltion.com/pictures/${prefix}.jpg`
  } else if (props.image_type === 2) {
    url = `https://uploads.maltion.com/pictures/${prefix}.gif`
  } else {
    url = null
  }
  return url
})

const isLiked = ref(Boolean(props.liked))
const localLikes = ref(Number(props.likes))
const isLikeLoading = ref(false)
const emit = defineEmits(['replyParent', 'posted'])

const likeAudio = new Audio(likeSFX)
const unlikeAudio = new Audio(unlikeSFX)
const copyAudio = new Audio(copySFX)

const isExpanded = ref(false)
const showReplyBox = ref(false)
const replyUsername = ref('')
const showPopup = inject('showPopup')
const profilePicture = ref(null)

const CHARACTER_LIMIT = 300
const isAnimating = ref(false)

const softRefresh = inject('softRefresh')

function toggleExpand() {
  isExpanded.value = !isExpanded.value
}

function handlePfpError(event) {
  event.target.src = defaultPfp
}

function handleImageError(event) {
  event.target.src = errorImg
}

function toggleReplyBox(replyData = null) {
  if (replyData?.username) {
    replyUsername.value = replyData.username
  } else {
    replyUsername.value = props.authorUsername?.toLowerCase()
  }

  showReplyBox.value = !showReplyBox.value
}

function toggleParentReplyBox() {
  emit('replyParent', { username: props.authorUsername?.toLowerCase() })
}

async function like() {
  if (isLikeLoading.value || !props.id) return

  const wasLiked = isLiked.value
  const action = wasLiked ? 'unlike' : 'like'

  const endpoint =
    props.is_thread || props.is_root_post
      ? `https://api.maltion.com/mnetwork/${action}-thread`
      : `https://api.maltion.com/mnetwork/${action}-post`

  isLikeLoading.value = true

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        id: props.id,
      }),
    })

    if (!response.ok) {
      throw new Error(`Failed to ${action}: ${response.status}`)
    }

    isLiked.value = !wasLiked
    localLikes.value += wasLiked ? -1 : 1

    isAnimating.value = false
    await nextTick()
    isAnimating.value = true

    if (!session?.settings?.disableSFX) {
      if (isLiked.value) {
        likeAudio.currentTime = 0
        await likeAudio.play().catch(() => {})
      } else {
        unlikeAudio.currentTime = 0
        await unlikeAudio.play().catch(() => {})
      }
    }
  } catch (error) {
    console.error(`Unable to ${action} content:`, error)
    popup.alert('An error has occurred', error, { type: 'error' })
  } finally {
    isLikeLoading.value = false
  }
}

const isLongContent = computed(() => {
  return props.content ? props.content.length > CHARACTER_LIMIT : false
})

function share() {
  let link = `https://network.maltion.com/threads/${props.thread_id || props.id}`
  if (!(props.is_thread || props.is_root_post)) link = `${link}#${props.id}`

  navigator.clipboard.writeText(link)

  showPopup({
    title: 'Share content',
    detail: `A link to this content has been copied to your clipboard.`,
    type: 'info',
  })
}

async function handleCMSelect({ action }) {
  if (action === 'open') {
    window.open(`/threads/${props.thread_id || props.id}`, '_blank')
  }
  if (action === 'profile') {
    router.push(`/users/${props.authorUsername?.toLowerCase()}`)
  }
  if (action === 'profile-new-tab') {
    window.open(`/users/${props.authorUsername?.toLowerCase()}`, '_blank')
  }
  if (action === 'community') {
    router.push(`/communities/${props.community_id}`)
  }
  if (action === 'community-new-tab') {
    window.open(`/communities/${props.community_id}`, '_blank')
  }
  if (action === 'copy') {
    navigator.clipboard.writeText(props.content)
    if (session?.settings?.disableSFX) return
    copyAudio.currentTime = 0
    await copyAudio.play().catch(() => {})
  }
  if (action === 'copy-link') {
    navigator.clipboard.writeText(
      `https://mnetwork-beta.maltion.com/threads/${props.is_thread || props.is_root_post ? props.id : props.thread_id + '#' + props.id}`,
    )
    if (session?.settings?.disableSFX) return
    copyAudio.currentTime = 0
    await copyAudio.play().catch(() => {})
  }

  if (action === 'edit-title') {
    const newTitle = await popup.prompt('Edit title', 'Enter a new title for this thread:', {
      type: 'input',
      defaultValue: props.title,
    })
    if (newTitle) {
      const response = await submitAPI('mnetwork/update-thread-title', 'POST', 'include', {
        thread_id: props.id,
        value: newTitle,
      })
      if (response.ok) softRefresh()
    }
  }

  if (action === 'edit-content') {
    const newContent = await popup.markdown('Edit content', props.content, {
      maximumLength: 10000,
    })
    if (newContent) {
      const response = await submitAPI('mnetwork/update-thread-description', 'POST', 'include', {
        thread_id: props.id,
        value: newContent,
      })
      if (response.ok) softRefresh()
    }
  }

  if (action === 'delete-thread') {
    if (
      await popup.confirm(
        'Delete thread',
        'Are you sure you want to delete this thread? This action cannot be undone.',
        { type: 'warning' },
      )
    ) {
      const response = await submitAPI('mnetwork/delete-thread', 'POST', 'include', {
        thread_id: props.id,
      })
      if (response.ok) {
        popup.alert('Thread deleted', 'The thread has been successfully deleted.', {
          type: 'success',
        })
        router.push('/')
      }
    }
  }

  if (action === 'lock-thread') {
    const response = await submitAPI('mnetwork/lock-thread', 'POST', 'include', {
      thread_id: props.id,
    })
    if (response.ok) softRefresh()
  }

  if (action === 'unlock-thread') {
    const response = await submitAPI('mnetwork/unlock-thread', 'POST', 'include', {
      thread_id: props.id,
    })
    if (response.ok) softRefresh()
  }

  if (action === 'details') {
    showPopup({
      title: 'Content information',
      detail: `Content ID: ${props.id}`,
      type: 'info',
    })
  }

  if (action === 'report') {
    window.open(
      `https://www.maltion.com/report?from=mnetwork&type=${props.is_thread || props.is_root_post ? 'thread' : 'post'}&id=${props.id}`,
    )
  }

  if (action === 'open-image' && clickedImageUrl.value) {
    window.open(clickedImageUrl.value, '_blank', 'noopener,noreferrer')
  }
}

onMounted(async () => {
  if (profilePicture.value) {
    profilePicture.value.src = await getProfilePicture(props.authorUsername?.toLowerCase())
  }
})
</script>

<template>
  <div v-if="is_loading" class="post skeleton-active">
    <div v-if="is_thread" class="thread-heading">
      <div class="skeleton-line title-bar"></div>
      <div class="skeleton-line community-bar"></div>
    </div>

    <div class="post-root">
      <div class="side-content">
        <div class="skeleton-avatar profile-picture"></div>
      </div>
      <div class="main-content">
        <div class="information-text">
          <div class="skeleton-line name-bar"></div>
          <div class="skeleton-line date-bar"></div>
        </div>

        <div class="post-text">
          <div class="post-content skeleton-card">
            <div class="skeleton-line text-line line-100"></div>
            <div class="skeleton-line text-line line-95"></div>
            <div class="skeleton-line text-line line-85"></div>
            <div class="skeleton-line text-line line-40"></div>
          </div>

          <div class="post-options">
            <div class="skeleton-line option-pill"></div>
            <div class="skeleton-line option-pill short"></div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div v-else class="post">
    <div class="post-root" @contextmenu="handleContextMenu">
      <div class="side-content" :class="{ 'thread-side-content': props.is_thread }">
        <RouterLink class="name-label" :to="`/users/${authorUsername?.toLowerCase()}`">
          <img
            v-if="props.content || props.title"
            :src="defaultPfp"
            :alt="`${authorUsername?.toLowerCase()}'s profile picture`"
            class="profile-picture"
            ref="profilePicture"
            @error="handlePfpError"
          />
        </RouterLink>

        <div v-if="props.replies && props.replies.length > 0" class="parent-tree-line"></div>
      </div>

      <div class="main-content">
        <div class="information-text">
          <RouterLink
            class="name-label"
            :to="`/users/${authorUsername?.toLowerCase()}`"
            :style="`color: ${props.username_color || '#888'}`"
          >
            {{ authorDisplayName }}
          </RouterLink>
          -
          <span class="date-label" :title="date">{{ getTimeAgo(date) }}</span>
        </div>

        <div v-if="is_thread" class="thread-heading">
          <RouterLink :to="`/threads/${id}`"
            ><h3>{{ title }}</h3></RouterLink
          >
          <RouterLink class="community-link" :to="`/communities/${community_id}`">
            <div class="ui-icon community-icon"></div>
            <h5>{{ community_name }}</h5>
          </RouterLink>
        </div>

        <div
          :class="[
            'post-text',
            {
              'clickable-text': is_thread || click2go2thread,
              'no-content': !(content || image_type),
            },
          ]"
          @click="click2go2thread && $router.push(`/threads/${props.thread_id}#${props.id}`)"
        >
          <RouterLink :to="`/threads/${id}`" class="content-link" v-if="props.is_thread">
            <div v-if="content || props.image_type" class="post-content">
              <div :class="['content-body', { 'is-collapsed': !isExpanded && isLongContent }]">
                <div v-html="parsedContent" @click="handleContentClick"></div>
              </div>

              <button v-if="isLongContent" class="read-more-btn" @click.prevent="toggleExpand">
                {{ isExpanded ? 'Read Less' : 'Read More' }}
              </button>

              <div class="img-container" v-if="image_type">
                <img :src="imageUrl" @error="handleImageError" />
              </div>
            </div>
          </RouterLink>

          <div v-else class="text-content-wrapper">
            <div v-if="content || props.image_type" class="post-content">
              <div :class="['content-body', { 'is-collapsed': !isExpanded && isLongContent }]">
                <div v-html="parsedContent" @click="handleContentClick"></div>
              </div>

              <button v-if="isLongContent" class="read-more-btn" @click.prevent="toggleExpand">
                {{ isExpanded ? 'Read Less' : 'Read More' }}
              </button>

              <div class="img-container" v-if="image_type">
                <img :src="imageUrl" @error="handleImageError" />
              </div>
            </div>
          </div>

          <div class="post-options">
            <div
              class="post-option with-text"
              tabindex="0"
              @click.stop="like"
              role="button"
              @keydown.enter.prevent.stop="like"
              @keydown.space.prevent.stop="like"
              :class="{
                liked: isLiked,
                'animate-like': isAnimating && isLiked,
                'animate-unlike': isAnimating && !isLiked,
              }"
            >
              <div class="like-anim-layer"></div>

              <div class="ui-icon like-icon"></div>
              <span class="counter">{{ localLikes }}</span>
            </div>
            <div
              v-if="!is_thread && !is_root_post && !is_reply"
              class="post-option with-text"
              tabindex="0"
              role="button"
              @click.stop="toggleReplyBox"
              @keydown.enter.prevent.stop="toggleReplyBox"
              @keydown.space.prevent.stop="toggleReplyBox"
            >
              <div class="ui-icon reply-icon"></div>
              <span>Reply</span>
            </div>
            <div
              v-if="!is_thread && !is_root_post && is_reply"
              class="post-option with-text"
              tabindex="0"
              role="button"
              @click.stop="toggleParentReplyBox"
              @keydown.enter.prevent.stop="toggleParentReplyBox"
              @keydown.space.prevent.stop="toggleParentReplyBox"
            >
              <div class="ui-icon mention-icon"></div>
              <span>Reply</span>
            </div>
            <div class="post-option" tabindex="0" role="button" @click="share">
              <div class="ui-icon share-icon"></div>
            </div>
            <div v-if="is_thread" class="post-option with-text not-an-option">
              <div class="ui-icon activity-icon"></div>
              <span>{{
                `${removePeriod(props.activity_detail)} ${getTimeAgo(props.last_activity)}.`
              }}</span>
            </div>

            <div class="post-option more-option" @click.stop="(e) => menuRef.open(e, props)">
              <div class="ui-icon more-icon"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="replies-section">
      <div
        v-if="showReplyBox"
        :class="['reply-interface', { 'has-replies': props.replies && props.replies.length > 0 }]"
      >
        <PostInterface
          :reply="replyUsername"
          :thread_id="props.thread_id"
          :parent_id="props.parent_id || props.id"
          :initial-content="`@${replyUsername} `"
          @cancel="showReplyBox = false"
          @posted="$emit('posted')"
        />
      </div>

      <div class="reply-tree" v-if="props.replies && props.replies.length > 0">
        <div v-for="reply in props.replies" :key="reply.id" class="reply-thread-item">
          <div class="thread-connector"></div>
          <PostTag
            :id="reply?.id"
            :thread_id="props?.thread_id"
            :parent_id="reply?.parent_id"
            :authorUsername="reply?.author_name?.toLowerCase()"
            :authorDisplayName="reply?.author_name?.toLowerCase()"
            :content="reply?.content"
            :date="reply?.timestamp"
            :likes="reply?.like_count || reply?.likes"
            :image_type="reply?.has_image"
            :replies="reply?.replies"
            :is_thread="false"
            :is_root_post="false"
            :is_reply="true"
            :liked="reply?.liked"
            :username_color="reply?.extra_info?.['Username color'] ?? '#888'"
            @replyParent="toggleReplyBox"
            @posted="emit('posted')"
          />
        </div>
      </div>
    </div>
  </div>

  <ContextMenu ref="menuRef" :items="menuItems" @select="handleCMSelect" />
</template>

<style scoped>
.skeleton-bar,
.skeleton-circle {
  background: linear-gradient(90deg, #8882 25%, #8884 50%, #8882 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite linear;
  border-radius: 4px;
}

.skeleton-circle {
  border-radius: 50%;
}

.title-bar {
  width: 180px;
  height: 20px;
}
.community-bar {
  width: 80px;
  height: 24px;
  border-radius: 10px;
}
.name-bar {
  width: 120px;
  height: 14px;
}
.skeleton-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 80px;
}
.line-full {
  width: 100%;
  height: 12px;
}
.line-half {
  width: 50%;
  height: 12px;
}

@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

@keyframes pulse-out {
  0% {
    transform: scale(1);
    opacity: 0.6;
  }
  100% {
    transform: scale(1.6);
    opacity: 0;
  }
}

@keyframes pulse-in {
  0% {
    transform: scale(1.6);
    opacity: 0;
  }
  100% {
    transform: scale(1);
    opacity: 0.6;
  }
}

.post {
  display: flex;
  flex-direction: column;
  gap: 10px;
  position: relative;
}

.post-content {
  white-space: pre-wrap;
  word-wrap: break-word;
  background-color: var(--whites);
  padding: 10px 15px;
  border-top-right-radius: 10px;
  font-size: 14px;
  display: block;
  user-select: text;
  -webkit-user-select: text;
}

.post-root {
  display: flex;
  gap: 10px;
  position: relative;
}

.side-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  width: var(--pfp-size, 40px);
  flex-shrink: 0;
}

.parent-tree-line {
  position: absolute;
  top: 20px;
  bottom: -15px;
  left: 19px;
  width: 2px;
  background-color: var(--reply-line-color);
  z-index: 0;
}

.main-content {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
}

.information-text {
  display: flex;
  font-size: 12px;
  gap: 5px;
  align-items: center;
}

.post-text {
  display: flex;
  flex-direction: column;
  width: 100%;
  color: var(--text-color);
  border: 1px solid var(--light-border-color);
  text-decoration: none;
  cursor: default;
  box-shadow: 0 1px 5px 1px #0001;
  border-radius: 0 10px 10px 10px;
  overflow: hidden;
}

.content-link {
  text-decoration: none;
  color: var(--text-color);
  -webkit-user-drag: none;
}

.clickable-text,
.clickable-text .post-content {
  cursor: pointer !important;
}

.post-options {
  display: flex;
  width: calc(100% - 20px);
  gap: 5px;
  align-items: center;
  background-color: var(--whites);
  padding: 10px;
  padding-top: 2px;
  border-radius: 0 0 10px 10px;
}

.post-text.no-content {
  box-shadow: none;
  overflow: visible;
  border: none;
}

.post-text.no-content .post-options {
  padding: 0;
  width: 100%;
  background-color: transparent;
}

.post-text.no-content .post-options .post-option {
  box-shadow: 0 1px 5px 1px #0001;
}

.profile-picture {
  position: relative;
  z-index: 1;
  width: var(--pfp-size, 40px);
  height: var(--pfp-size, 40px);
  border-radius: 100vh;
  border: 2px solid #8888;
  background-color: var(--whites, #fff);
}

.name-label {
  font-weight: 600;
  text-decoration: none;
  color: var(--text-color);
}

.name-label:hover {
  text-decoration: underline;
}

.date-label {
  opacity: 0.5;
}

.post-option {
  position: relative;
  background-color: #8892;
  min-width: 20px;
  padding: 0 5px;
  display: flex;
  align-items: center;
  cursor: pointer;
  user-select: none;
  transition: 0.1s ease-in;
  font-size: 14px;
  font-weight: 500;
  color: var(--option-text-color, #444);
  min-height: 28px;
  border-radius: 10px;
  max-width: 600px;
  overflow: visible;
}

.post-option span {
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
  max-width: 300px;
}

.post-option.with-text {
  padding-right: 10px;
}

.like-anim-layer {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background-color: inherit;
  pointer-events: none;
  opacity: 0;
}

.post-option.animate-like .like-anim-layer {
  animation: pulse-out 0.25s cubic-bezier(0.25, 1, 0.5, 1) forwards;
}

.post-option.animate-unlike .like-anim-layer {
  animation: pulse-in 0.25s cubic-bezier(0.25, 1, 0.5, 1) forwards;
}

.post-option:not(.not-an-option):not(.liked):hover {
  background-color: #8888;
}

.not-an-option {
  cursor: default;
  background-color: #8882;
}

.post-option .counter {
  font-size: 14px;
  color: var(--option-text-color, #444);
  font-weight: 500;
  min-width: 8px;
  display: flex;
  justify-content: center;
}

.post-option .like-icon {
  -webkit-mask-image: url('@/assets/unset-star.svg');
  mask-image: url('@/assets/unset-star.svg');
  transition: 0.1s ease-in;
}

.post-option:hover .like-icon {
  transform: scale(1.1);
}

.post-option:hover.liked .like-icon {
  transform: scale(1);
}

.liked {
  background-color: var(--primary);
}

.liked .counter {
  color: #fff;
}

.liked .like-icon {
  background-color: #fff;
  -webkit-mask-image: url('@/assets/set-star.svg');
  mask-image: url('@/assets/set-star.svg');
  transition: 0.2s ease-out;
}

.post-option .share-icon {
  -webkit-mask-image: url('@/assets/share.svg');
  mask-image: url('@/assets/share.svg');
  -webkit-mask-size: 60% 60%;
  mask-size: 60% 60%;
}

.post-option .more-icon {
  -webkit-mask-image: url('@/assets/more-h.svg');
  mask-image: url('@/assets/more-h.svg');
  -webkit-mask-size: 70% 70%;
  mask-size: 70% 70%;
}

.post-option .activity-icon {
  -webkit-mask-image: url('@/assets/activity.svg');
  mask-image: url('@/assets/activity.svg');
  -webkit-mask-size: 75% 75%;
  mask-size: 75% 75%;
}

.post-option .reply-icon {
  -webkit-mask-image: url('@/assets/reply.svg');
  mask-image: url('@/assets/reply.svg');
  -webkit-mask-size: 75% 75%;
  mask-size: 75% 75%;
}

.mention-icon {
  -webkit-mask-image: url('@/assets/mention.svg');
  mask-image: url('@/assets/mention.svg');
  -webkit-mask-size: 75% 75%;
  mask-size: 75% 75%;
}

.more-option {
  margin-left: auto;
}

.community-link {
  padding: 5px 10px;
  background-color: #8884;
  border-radius: 10px;
  text-decoration: none;
  max-width: fit-content;
  min-width: fit-content;
  width: fit-content;
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: nowrap;
  height: fit-content;
  text-align: center;
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--option-text-color, #444);
}

.community-link:hover {
  text-decoration: underline;
  opacity: 1;
}

.community-link h5 {
  font-weight: 500;
}

.thread-heading {
  display: flex;
  justify-content: space-between;
  margin-bottom: 4px;
  align-items: center;
}

.thread-heading h3,
.thread-heading a {
  font-weight: 600;
  color: var(--text-color);
  text-decoration: none;
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: nowrap;
  width: calc(100% - 10px);
}

.thread-heading h3:hover,
.thread-heading a:hover {
  text-decoration: underline;
}

.post-options h5 {
  font-weight: 500;
  opacity: 0.5;
  margin-left: 10px;
}

.post-option hr {
  border-right: 2px solid var(--border-color);
  height: 16px;
  margin: 0 10px;
}

.post-text .img-container {
  width: 100%;
  border-radius: 5px;
  margin-top: 10px;
  border: 2px solid #888;
  display: flex;
  justify-content: center;
  background-color: #000;
  overflow: hidden;
  margin-bottom: 5px;
}

.img-container img {
  width: 100%;
  max-height: 800px;
}

.content-body {
  position: relative;
  transition: max-height 0.3s ease;
}

.content-body.is-collapsed {
  max-height: 150px;
  overflow: hidden;
  mask-image: linear-gradient(to bottom, black 60%, transparent 100%);
  -webkit-mask-image: linear-gradient(to bottom, black 60%, transparent 100%);
}

.read-more-btn {
  background: none;
  border: none;
  color: #888;
  font-weight: 400;
  font-size: 13px;
  letter-spacing: 1px;
  cursor: pointer;
  padding: 4px 0;
  margin-top: 4px;
  display: inline-block;
  box-shadow: none;
  margin-left: 3px;
}

.read-more-btn:hover {
  text-decoration: underline;
}

.post-content :deep(ol),
.post-content :deep(ul) {
  padding-left: 1.25rem;
  margin: 0.5rem 0;
}

.post-content :deep(li) {
  margin-bottom: 0.25rem;
}

.post-content :deep(pre) {
  overflow: auto;
}

.replies-section {
  position: relative;
  margin-top: 5px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.reply-interface {
  position: relative;
  padding-left: 20px;
  margin-left: 20px;
}

.reply-interface.has-replies::before {
  content: '';
  position: absolute;
  top: -12px;
  bottom: -12px;
  left: -1px;
  width: 2px;
  background-color: var(--reply-line-color);
  z-index: 0;
}

.reply-tree {
  display: flex;
  flex-direction: column;
  position: relative;
  padding-left: 20px;
  margin-left: 20px;
}

.reply-thread-item {
  position: relative;
  display: flex;
  flex-direction: column;
}

.reply-thread-item:not(:last-child)::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: -12px;
  left: -21px;
  width: 2px;
  background-color: var(--reply-line-color);
  z-index: 0;
}

.thread-connector {
  position: absolute;
  top: -15px;
  left: -21px;
  width: 22px;
  height: 35px;
  box-sizing: border-box;
  border-left: 2px solid var(--reply-line-color);
  border-bottom: 2px solid var(--reply-line-color);
  border-bottom-left-radius: 12px;
  pointer-events: none;
  z-index: 0;
}

.skeleton-line,
.skeleton-avatar {
  background: linear-gradient(90deg, #8882 25%, #8884 50%, #8882 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite linear;
  border-radius: 4px;
}

.skeleton-avatar {
  border-radius: 100vh;
}

.title-bar {
  width: 180px;
  height: 18px;
  margin-bottom: 4px;
}
.community-bar {
  width: 90px;
  height: 22px;
  border-radius: 10px;
}
.name-bar {
  width: 110px;
  height: 12px;
}
.date-bar {
  width: 50px;
  height: 12px;
}

.skeleton-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 15px;
}

.text-line {
  height: 11px;
  border-radius: 3px;
}

.line-100 {
  width: 100%;
}
.line-95 {
  width: 95%;
}
.line-85 {
  width: 85%;
}
.line-40 {
  width: 40%;
}

.option-pill {
  height: 28px;
  width: 60px;
  border-radius: 10px;
}
.option-pill.short {
  width: 36px;
}

.post-content :deep(a.mention) {
  color: var(--primary);
  background-color: var(--default-link-bg);
  border-radius: 1vh;
  padding-left: 0.3vh;
  padding-right: 0.3vh;
  text-decoration: none;
  transition: background-color 0.15s ease;
}

.post-content :deep(a.mention:hover),
.post-content :deep(a.mention:focus-visible) {
  text-decoration: underline;
}

.post-content :deep(code) {
  font-family: Inconsolata, monospace;
  background-color: var(--code-bg);
}

.post-content :deep(pre) {
  background-color: var(--code-bg);
  padding: 5px 8px;
  border-radius: 2px;
  user-select: text !important;
}

.post-content :deep(table) {
  width: 100%;
  border-collapse: collapse;
  border: 1px solid var(--border-color);
  overflow: hidden;
  margin: 1.5rem 0;
}

.post-content :deep(th),
.post-content :deep(td) {
  padding: 0.75rem 1rem;
  text-align: left;
  border: 1px solid var(--border-color);
}

.post-content :deep(th) {
  font-weight: 600;
  background: var(--surface-color);
}

.post-content :deep(tbody tr:nth-child(even)) {
  background: color-mix(in srgb, var(--surface-color) 50%, transparent);
}

.post-content :deep(tbody tr:hover) {
  background: var(--surface-color);
}

.post-content :deep(tbody tr) {
  transition: background-color 0.15s ease;
}

.post-content :deep(blockquote) {
  background-color: #8882;
  border-left: 4px solid var(--primary);
  padding: 0 10px;
  border-radius: 4px;
}

.text-content-wrapper {
  cursor: text;
  user-select: text;
  -webkit-user-select: text;
}

.no-shadows {
  box-shadow: none !important;
}

@media screen and (max-width: 768px) {
  .thread-side-content {
    display: none;
  }
}
</style>
