<script setup>
import { ref, onMounted, onUnmounted, computed, nextTick, watch, inject } from 'vue'
import { useRoute } from 'vue-router'
import { getTimeAgo } from '@/utils/time.js'
import PostTag from '@/components/PostTag.vue'
import PostInterface from '@/components/PostInterface.vue'
import ErrorMsg from '@/components/ErrorMsg.vue'
import defaultPfp from '@/assets/default-profile-picture.svg'
import bellSFX from '@/assets/bell.wav'
import { submitAPI } from '@/utils/api.js'
import { playAudio } from '@/utils/audio'
import { useI18n } from 'vue-i18n'
const { t } = useI18n()

const posts = ref([])
const thread = ref(null)
const community = ref(null)
const postingInterfaceWrapper = ref(null)
const mainPostingInterface = ref(null)
const mainPostButton = ref(null)
const isFollowing = ref(false)
const isLoading = ref(true)
const isLoadingMore = ref(false)
const showError = ref(false)

const currentPage = ref(1)
const hasMore = ref(true)

const loadMoreTrigger = ref(null)
let observer = null

const PAGE_SIZE = 50

const route = useRoute()
const threadId = route.params.threadId

const showInfoTag = inject('showInfoTag')

let authorPfpUrl = ref('')
let showMainPostInterface = ref(false)

async function fetchThreadDetails() {
  try {
    const response = await fetch(`https://api.maltion.com/mnetwork/get-thread?thread=${threadId}`, {
      credentials: 'include',
    })

    if (response.ok) {
      const data = await response.json()

      thread.value = data.thread
      thread.value.liked = data.liked
      community.value = data.community
      isFollowing.value = Boolean(data.followed)
      showError.value = false
      mainPostButton.value.disabled = data.thread.locked
      if (data.thread.locked)
        mainPostButton.value.title = 'This thread is locked, so you cannot post in it.'

      if (thread.value?.author_name) {
        authorPfpUrl.value = `https://uploads.maltion.com/pfp/${thread.value.author_name}.jpg`
      }
    } else {
      showError.value = true
    }
  } catch (err) {
    console.error(err)
    showError.value = true
  } finally {
    isLoading.value = false
  }
}

async function fetchThreadPosts(page = 1) {
  if (page > 1 && (!hasMore.value || isLoadingMore.value)) {
    return
  }

  if (page === 1) {
    isLoading.value = true
  } else {
    isLoadingMore.value = true
  }

  try {
    const response = await fetch(
      `https://api.maltion.com/mnetwork/get-thread-posts?thread=${threadId}&page=${page}`,
      {
        credentials: 'include',
      },
    )

    if (!response.ok) {
      showError.value = true
      return
    }

    const data = await response.json()
    const newPosts = data.posts || []

    if (page === 1) {
      posts.value = newPosts
    } else {
      posts.value.push(...newPosts)
    }

    hasMore.value = newPosts.length === PAGE_SIZE
    currentPage.value = page
    showError.value = false

    console.log(
      `Loaded thread posts page ${page}: ${newPosts.length} posts. Has more: ${hasMore.value}`,
    )

    await nextTick()

    setupObserver()
  } catch (err) {
    console.error(err)
    showError.value = true
  } finally {
    isLoading.value = false
    isLoadingMore.value = false
  }
}

function loadNextPage() {
  if (!hasMore.value || isLoadingMore.value) {
    return
  }

  console.log(`Loading thread posts page ${currentPage.value + 1}`)

  fetchThreadPosts(currentPage.value + 1)
}

function setupObserver() {
  if (!loadMoreTrigger.value) {
    console.warn('Load-more trigger does not exist yet.')
    return
  }

  if (observer) {
    observer.disconnect()
  }

  observer = new IntersectionObserver(
    (entries) => {
      const entry = entries[0]

      if (entry.isIntersecting) {
        loadNextPage()
      }
    },
    {
      root: null,
      rootMargin: '500px 0px',
      threshold: 0,
    },
  )

  observer.observe(loadMoreTrigger.value)

  console.log('Thread infinite scroll observer attached.')
}

watch(loadMoreTrigger, (element) => {
  if (element) {
    setupObserver()
  }
})

function scrollUp() {
  window.scrollTo({
    top: 0,
    behavior: 'smooth',
  })

  mainPostButton.value?.focus()
}

function focusPostBox() {
  if (mainPostButton.value.disabled) {
    showInfoTag('This thread is currently locked, so you cannot post in it.')
    playAudio(bellSFX)
    return
  }
  showMainPostInterface.value = true
  mainPostingInterface.value?.focusTextarea()
}

async function handlePosted() {
  if (observer) {
    observer.disconnect()
    observer = null
  }

  posts.value = []
  currentPage.value = 1
  hasMore.value = true

  isLoading.value = true
  isLoadingMore.value = false

  try {
    await fetchThreadPosts(1)

    while (hasMore.value) {
      await fetchThreadPosts(currentPage.value + 1)
    }
  } finally {
    await nextTick()
    setupObserver()

    scrollUp()
  }
}

async function followThread() {
  const response = await submitAPI('mnetwork/follow-thread', 'POST', 'include', {
    id: threadId,
  })
  if (response.ok) {
    isFollowing.value = true
  }
}

async function unfollowThread() {
  const response = await submitAPI('mnetwork/unfollow-thread', 'POST', 'include', {
    id: threadId,
  })
  if (response.ok) {
    isFollowing.value = false
  }
}

function toggleFollow() {
  if (isFollowing.value) {
    unfollowThread()
  } else {
    followThread()
  }
}

function handlePfpError(event) {
  event.target.src = defaultPfp
}

function hidePostingInterface() {
  showMainPostInterface.value = false
}

const userPfpUrl = computed(() => {
  return thread.value?.author_name
    ? `https://uploads.maltion.com/pfp/${thread.value.author_name.toLowerCase()}.jpg`
    : defaultPfp
})

onMounted(() => {
  fetchThreadDetails()
  fetchThreadPosts(1)
})

onUnmounted(() => {
  if (observer) {
    observer.disconnect()
  }
})
</script>

<template>
  <div class="detail-header">
    <div class="content">
      <h2>{{ thread?.title || t('hint.loading') }}</h2>

      <div class="author-tag" v-if="thread">
        <img
          v-if="!thread?.content && thread"
          :src="userPfpUrl"
          @error="handlePfpError"
          class="profile-picture"
        />

        <h5>
          By
          <RouterLink :to="`/users/${thread?.author_name?.toLowerCase()}`">
            @{{ thread?.author_name?.toLowerCase() }}
          </RouterLink>
          {{ getTimeAgo(thread?.timestamp) }}
          in
          <RouterLink :to="`/communities/${community?.id}`"> {{ community?.name }} </RouterLink>.
        </h5>
      </div>
    </div>

    <div class="options">
      <button
        :class="isFollowing ? 'option-button' : 'secondary-button'"
        :disabled="isLoading"
        @click="toggleFollow"
      >
        {{
          isLoading
            ? $t('hint.loading')
            : isFollowing
              ? $t('actions.unfollow')
              : $t('actions.follow')
        }}
      </button>

      <button class="primary-button" @click="focusPostBox()" ref="mainPostButton">
        {{ $t('actions.post') }}
      </button>
    </div>
  </div>

  <div class="thread-container">
    <PostTag
      v-if="thread"
      :id="thread?.id"
      :community_id="community?.id"
      :community_name="community?.name"
      :author-display-name="thread?.author_name"
      :author-username="thread?.author_name"
      :content="thread?.content"
      :date="thread?.timestamp"
      :likes="thread?.likes"
      :image_type="thread?.has_image"
      :is_root_post="true"
      :is_thread_locked="thread?.locked"
      :liked="thread?.liked"
      :username_color="thread.extra_info['Username color']"
    />
  </div>

  <hr class="thread-hr" />

  <div
    class="posting-interface-wrapper show"
    ref="postingInterfaceWrapper"
    v-if="showMainPostInterface"
  >
    <PostInterface
      ref="mainPostingInterface"
      :thread_id="Number(threadId)"
      @posted="handlePosted"
      @cancel="hidePostingInterface"
    />

    <hr class="thread-hr" />
  </div>

  <div class="thread-container">
    <p v-if="posts && posts.length === 0 && !isLoading" class="load-msg">
      This thread is empty. Be the first one to post!
    </p>

    <ErrorMsg v-if="showError" />

    <template v-else-if="isLoading">
      <PostTag v-for="n in 3" :key="n" :is_loading="true" :is_thread="true" />
    </template>

    <template v-else>
      <template v-for="post in posts" :key="post.id">
        <PostTag
          :id="post?.id"
          :thread_id="threadId"
          :author-display-name="post?.author_name"
          :author-username="post?.author_name"
          :content="post?.content"
          :date="post?.timestamp"
          :likes="post?.likes"
          :replies="post?.replies"
          :liked="post?.liked"
          :is_thread_locked="thread?.locked"
          :image_type="post?.has_image"
          :username_color="post.extra_info['Username color']"
          @posted="handlePosted"
        />
      </template>

      <div v-if="hasMore" ref="loadMoreTrigger" class="load-more-trigger"></div>

      <div v-if="isLoadingMore" class="loading-more" title="Loading more pages...">
        <div class="ui-icon maltion-load"></div>
      </div>

      <div
        v-else-if="!hasMore && posts.length > 0 && posts.length > 30"
        class="end-of-feed"
        title="You have reached the end"
      >
        <div class="ui-icon maltion-end"></div>
      </div>
    </template>
  </div>

  <div class="nothing"></div>
</template>

<style scoped>
.options {
  display: flex;
  flex-direction: row;
  gap: 10px;
  width: fit-content;
  align-items: center;
}

.options button {
  width: 120px;
}

.main-hr {
  margin-bottom: 20px;
}

.thread-hr {
  margin: 30px 0;
}

.thread-container {
  display: flex;
  flex-direction: column;
  gap: 30px;
}

.load-more-trigger {
  width: 100%;
  height: 1px;
}

.loading-more,
.end-of-feed {
  text-align: center;
  padding: 16px;
}

.ui-icon.maltion-load {
  background: url('@/assets/maltion-wait.svg') center / contain no-repeat;
  width: auto;
  height: 64px;
  mask-image: none;
  -webkit-mask-image: none;
}

.ui-icon.maltion-end {
  background: url('@/assets/maltion-end.svg') center / contain no-repeat;
  width: auto;
  height: 64px;
  mask-image: none;
  -webkit-mask-image: none;
}

.content h5 {
  font-weight: 400;
  opacity: 0.5;
}

.content h4 {
  font-weight: 400;
  opacity: 0.8;
}

.author-tag {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 5px;
}

.profile-picture {
  width: 32px;
  height: 32px;
  border-radius: 100vh;
  border: 2px solid #8888;
}

.detail-header {
  margin-bottom: 30px;
  display: flex;
  align-self: center;
  justify-content: space-between;
}

.content {
  margin: 0;
  width: 65%;
}

.posting-interface-wrapper {
  display: none;
}

.posting-interface-wrapper.show {
  display: flex;
  flex-direction: column;
  margin-bottom: 20px;
}
</style>
