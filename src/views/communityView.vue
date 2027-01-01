<script setup>
import { ref, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { popupAlert } from '@/utils/popup'
import { useRoute } from 'vue-router'
import { renderContent } from '@/utils/render'
import PostTag from '@/components/PostTag.vue'
import ThreadTag from '@/components/ThreadTag.vue'
import ErrorMsg from '@/components/ErrorMsg.vue'
import { RouterLink } from 'vue-router'

const ROOT_MARGIN = 300
const SAFE_GAP = 100

const threads = ref([])
const pinned_threads = ref([])
const community = ref(null)
const isFollowing = ref(false)
const isLoading = ref(true)
const isLoadingMore = ref(false)
const showError = ref(false)
const route = useRoute()
const communityId = route.params.communityId
const sortBy = ref('activity')

const page = ref(1)
const hasMore = ref(true)
const infiniteScrollTrigger = ref(null)
let observer = null
let requestId = 0
let ticking = false

let showRootPosts = ref(false)

async function fetchCommunityDetails() {
  try {
    const response = await fetch(
      `https://api.maltion.com/mnetwork/get-community?community=${communityId}`,
      {
        credentials: 'include',
      },
    )
    if (response.ok) {
      const data = await response.json()
      community.value = data.community
      isFollowing.value = Boolean(data.liked)
      showError.value = false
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

async function fetchCommunityThreads(pageNumber = 1, isInitial = false) {
  if (!hasMore.value && !isInitial) return false

  const myRequest = ++requestId

  if (isInitial) {
    isLoadingMore.value = false
    isLoading.value = true
  } else {
    isLoadingMore.value = true
  }

  try {
    const response = await fetch(
      `https://api.maltion.com/mnetwork/get-community-threads?community=${communityId}&page=${pageNumber}&sort=${sortBy.value}`,
      {
        credentials: 'include',
      },
    )

    if (myRequest !== requestId) return false

    if (response.ok) {
      const data = await response.json()
      if (myRequest !== requestId) return false

      const fetchedThreads = data.threads || []

      if (isInitial) {
        threads.value = fetchedThreads
        pinned_threads.value = data.pinned || []
      } else {
        threads.value.push(...fetchedThreads)
      }

      if (fetchedThreads.length === 0 || (data.per_page && fetchedThreads.length < data.per_page)) {
        hasMore.value = false
      }

      showError.value = false
      return true
    } else {
      if (isInitial) showError.value = true
      return false
    }
  } catch (err) {
    console.error(err)
    if (isInitial && myRequest === requestId) showError.value = true
    return false
  } finally {
    if (myRequest === requestId) {
      if (isInitial) {
        isLoading.value = false
      } else {
        isLoadingMore.value = false
      }
    }
  }
}

async function toggleFollowCommunity(following) {
  // yes I yoinked this from the old frontend
  const body = { id: communityId }
  let route = 'follow-community'
  if (following) {
    route = 'unfollow-community'
  }
  const response = await fetch(`https://api.maltion.com/mnetwork/${route}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (response.ok) {
    if (following) {
      community.value.follows--
    } else {
      community.value.follows++
    }
    return true
  } else {
    const errorDetail = await response.json()
    popupAlert(
      'Error',
      errorDetail || "An error has occurred. Check your browser's Inspect console for details.",
    )
    return false
  }
}

function distanceToViewportBottom(el) {
  return el.getBoundingClientRect().top - window.innerHeight
}

async function settleAfterLoad() {
  await nextTick()
  const el = infiniteScrollTrigger.value
  if (!el || !observer || !hasMore.value) return

  const needed = ROOT_MARGIN + SAFE_GAP
  const distance = distanceToViewportBottom(el)

  if (distance < needed) {
    const delta = Math.min(needed - distance, window.scrollY)
    if (delta > 0) {
      window.scrollBy({ top: -delta, behavior: 'instant' })
    }
  }
  if (distanceToViewportBottom(el) < ROOT_MARGIN) {
    observer.unobserve(el)
    observer.observe(el)
  }
}

async function loadMoreThreads() {
  if (isLoadingMore.value || !hasMore.value || isLoading.value) return

  const nextPage = page.value + 1
  const ok = await fetchCommunityThreads(nextPage, false)

  if (ok) {
    page.value = nextPage
    if (hasMore.value) settleAfterLoad()
  }
}

async function toggleFollow() {
  if (await toggleFollowCommunity(isFollowing.value)) {
    isFollowing.value = !isFollowing.value
  }
}

function setupObserver() {
  if (observer) {
    observer.disconnect()
  }

  observer = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting && hasMore.value && !isLoading.value && !isLoadingMore.value) {
        loadMoreThreads()
      }
    },
    {
      root: null,
      rootMargin: `${ROOT_MARGIN}px`,
      threshold: 0,
    },
  )

  nextTick(() => {
    if (infiniteScrollTrigger.value) {
      observer.observe(infiniteScrollTrigger.value)
    }
  })
}

watch(sortBy, async () => {
  page.value = 1
  hasMore.value = true
  await fetchCommunityThreads(1, true)
  setupObserver()
})

onMounted(async () => {
  fetchCommunityDetails()
  await fetchCommunityThreads(1, true)
  setupObserver()
})

watch([isLoading, infiniteScrollTrigger], () => {
  setupObserver()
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
      <h2>{{ community?.name || $t('hint.loading') }}</h2>
      <h5>
        <div class="ui-icon user-icon"></div>
        {{ community?.follows || 'Unknown' }}
        {{ community?.follows == 1 ? 'follower' : 'followers' }} •
        <RouterLink :to="`/communities/${communityId}/settings`">{{
          $t('actions.view_settings')
        }}</RouterLink>
      </h5>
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
      <RouterLink class="primary-button" :to="`/new-thread?community=${communityId}`"
        ><div class="ui-icon add-icon"></div>
        {{ $t('actions.new_thread') }}</RouterLink
      >
    </div>
  </div>
  <div class="description">
    <h5>{{ $t('subtitle.description') }}</h5>
    <div class="description-content" v-html="renderContent(community?.description)"></div>
  </div>
  <div class="view-options">
    <div class="sorting-control">
      <span>{{ $t('field.sort_threads') }}</span>
      <select v-model="sortBy">
        <option value="activity">{{ $t('option.last_active') }}</option>
        <option value="newest">{{ $t('option.newest') }}</option>
        <option value="oldest">{{ $t('option.oldest') }}</option>
        <option value="likes">{{ $t('option.most_liked') }}</option>
      </select>
    </div>
    <div class="view-control">
      <button
        class="icon-button"
        :class="!showRootPosts ? 'selected-button' : ''"
        @click="showRootPosts = false"
        :title="$t('hint.view_mode_list')"
      >
        <div class="ui-icon thread-icon"></div>
      </button>
      <button
        class="icon-button"
        :class="showRootPosts ? 'selected-button' : ''"
        @click="showRootPosts = true"
        :title="$t('hint.view_mode_post')"
      >
        <div class="ui-icon post-icon"></div>
      </button>
    </div>
  </div>
  <div class="thread-container pinned" v-if="pinned_threads && pinned_threads.length > 0">
    <template v-for="(thread, index) in pinned_threads" :key="`thread-${thread.id}`">
      <hr v-if="index > 0" />

      <ThreadTag
        :id="thread.id"
        :title="thread.title"
        :author_name="thread.author_name"
        :community_name="community?.name"
        :community_id="communityId"
        :activity_detail="thread.activity_detail"
        :activity_timestamp="thread.last_activity"
        :username_color="thread?.extra_info?.['Username color'] ?? '#888'"
      />
    </template>
  </div>
  <hr class="main-hr" v-if="pinned_threads && pinned_threads.length > 0" />
  <div
    class="thread-container"
    :class="{
      separate: showRootPosts,
      'small-tags': !showRootPosts,
    }"
  >
    <ErrorMsg v-if="showError" />

    <template v-else-if="isLoading">
      <ThreadTag v-for="n in 10" :key="n" :is_loading="true" :is_thread="true" />
    </template>

    <template v-else>
      <div v-if="threads.length === 0" class="empty-message">
        This community doesn't have any threads yet. Be the first to start a discussion!
      </div>

      <template v-else-if="showRootPosts">
        <template v-for="(thread, index) in threads" :key="`post-${thread.id}`">
          <hr v-if="index > 0" />

          <PostTag
            :id="thread.id"
            :community_id="communityId"
            :community_name="community?.name"
            :author-display-name="thread.author_name"
            :author-username="thread.author_name"
            :content="thread.content"
            :date="thread.timestamp"
            :title="thread.title"
            :likes="thread.likes"
            :activity_detail="thread.activity_detail"
            :last_activity="thread.last_activity"
            :liked="thread.liked"
            :is_thread="true"
            :image_type="thread.has_image"
            :username_color="thread?.extra_info?.['Username color'] ?? '#888'"
          />
        </template>
      </template>

      <template v-else>
        <template v-for="(thread, index) in threads" :key="`thread-${thread.id}`">
          <hr v-if="index > 0" />

          <ThreadTag
            :id="thread.id"
            :title="thread.title"
            :author_name="thread.author_name"
            :community_name="community?.name"
            :community_id="communityId"
            :activity_detail="thread.activity_detail"
            :activity_timestamp="thread.last_activity"
            :username_color="thread?.extra_info?.['Username color'] ?? '#888'"
          />
        </template>
      </template>

      <template v-if="isLoadingMore && showRootPosts">
        <PostTag v-for="n in 5" :key="`loading-more-${n}`" :is_loading="true" :is_thread="true" />
      </template>

      <template v-if="isLoadingMore && !showRootPosts">
        <ThreadTag
          v-for="n in 20"
          :key="`loading-more-${n}`"
          :is_loading="true"
          :is_thread="true"
        />
      </template>

      <div ref="infiniteScrollTrigger" class="scroll-trigger" v-if="threads.length > 0">
        <span class="end-message" v-if="!hasMore">No more threads to load</span>
      </div>
    </template>
  </div>
</template>

<style scoped>
.detail-header {
  margin-bottom: 24px;
}

.options {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10px;
}

.options button {
  width: fit-content;
}

.options .primary-button {
  width: 190px;
}

.main-hr {
  margin-bottom: 20px;
}

.thread-container {
  display: flex;
  flex-direction: column;
  border-radius: 5px;
  overflow: hidden;
}

.thread-container.separate {
  gap: 30px;
}

.thread-container:not(.separate) {
  border: 1px solid var(--border-color);
}

.content h5 {
  font-weight: 400;
  opacity: 0.5;
  display: flex;
  gap: 5px;
  align-items: center;
}

.user-icon {
  mask-image: url('@/assets/profile.svg');
  -webkit-mask-image: url('@/assets/profile.svg');
  width: 12px;
  height: 12px;
}

.view-options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: var(--whites);
  border-radius: 0 0 5px 5px;
  border: 1px solid var(--border-color);
  padding: 10px;
  margin-bottom: 20px;
}

.sorting-control {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
}

.sorting-control span,
.sorting-control select {
  font-size: 12px;
}

.sorting-control span {
  min-width: 100px;
  opacity: 0.5;
}

.view-control {
  display: flex;
  align-items: center;
  gap: 5px;
}

.icon-button {
  background-color: transparent;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 100%;
  border: none;
  box-shadow: none;
  cursor: pointer;
}

.selected-button .ui-icon {
  background-color: var(--primary);
}

.icon-button:hover,
.icon-button:focus-visible {
  background-color: var(--selected);
}

.thread-icon {
  mask-image: url('@/assets/list.svg');
  -webkit-mask-image: url('@/assets/list.svg');
  mask-size: 80% 80%;
  -webkit-mask-size: 80% 80%;
  flex-shrink: 0;
}

.post-icon {
  mask-image: url('@/assets/post.svg');
  -webkit-mask-image: url('@/assets/post.svg');
  mask-size: 80% 80%;
  -webkit-mask-size: 80% 80%;
  flex-shrink: 0;
}

.description {
  background-color: var(--whites);
  border: 1px solid var(--border-color);
  border-radius: 5px 5px 0 0;
  border-bottom: none;
  padding: 10px;
}

.description h5 {
  font-weight: 600;
  opacity: 0.5;
  font-size: 12px;
}

.description p {
  font-size: 14px;
}

.thread-container.pinned {
  margin-bottom: 20px;
}

.scroll-trigger {
  height: 20px;
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 10px 0;
  border-top: 1px solid var(--border-color);
  padding-top: 10px;
}

.end-message {
  font-size: 12px;
  opacity: 0.5;
}

.thread-container.small-tags {
  background-color: var(--whites);
}

.empty-message {
  padding: 35px 15px;
  text-align: center;
  font-size: 14px;
  opacity: 0.6;
}

.description-content {
  font-size: 0.9rem;
}
</style>
