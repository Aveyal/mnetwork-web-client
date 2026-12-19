<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import PostTag from '@/components/PostTag.vue'
import ErrorMsg from '@/components/ErrorMsg.vue'

const posts = ref([])
const showError = ref(false)
const isLoading = ref(true)
const isLoadingMore = ref(false)

const currentPage = ref(1)
const hasMore = ref(true)

const loadMoreTrigger = ref(null)
let observer = null

const PAGE_SIZE = 30

const sortedPosts = computed(() => {
  return [...posts.value].sort((a, b) => {
    const dateA = new Date(a.last_activity || a.timestamp || 0).getTime()
    const dateB = new Date(b.last_activity || b.timestamp || 0).getTime()

    return dateB - dateA
  })
})

async function fetchFeed(page = 1) {
  if (page > 1 && (!hasMore.value || isLoadingMore.value)) {
    return
  }

  if (page === 1) {
    isLoading.value = true
  } else {
    isLoadingMore.value = true
  }

  try {
    const response = await fetch(`https://api.maltion.com/mnetwork/get-feed?page=${page}`, {
      credentials: 'include',
    })

    if (!response.ok) {
      showError.value = true
      return
    }

    const data = await response.json()
    const newThreads = data.threads || []

    if (page === 1) {
      posts.value = newThreads
    } else {
      posts.value.push(...newThreads)
    }

    hasMore.value = newThreads.length === PAGE_SIZE

    currentPage.value = page
    showError.value = false

    console.log(`Loaded page ${page}: ${newThreads.length} threads. Has more: ${hasMore.value}`)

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

  console.log(`Loading page ${currentPage.value + 1}`)

  fetchFeed(currentPage.value + 1)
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

  console.log('Infinite scroll observer attached.')
}

watch(loadMoreTrigger, (element) => {
  if (element) {
    setupObserver()
  }
})

onMounted(() => {
  fetchFeed(1)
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
      <h2>Home</h2>
      <p>
        Here are threads you might be interested in, based on the people and communities you follow.
      </p>
    </div>

    <div class="options">
      <RouterLink class="primary-button" to="new-thread">
        <div class="ui-icon add-icon"></div>
        New thread
      </RouterLink>
    </div>
  </div>

  <hr />

  <div class="post-container">
    <ErrorMsg v-if="showError" />

    <template v-else-if="isLoading">
      <PostTag v-for="n in 3" :key="n" :is_loading="true" :is_thread="true" />
    </template>

    <template v-else>
      <template v-for="(post, index) in sortedPosts" :key="post.id">
        <hr v-if="index > 0" />

        <PostTag
          :id="post.id"
          :community_id="post.community_id"
          :community_name="post.community_name"
          :author-display-name="post.author_name"
          :author-username="post.author_name"
          :content="post.content"
          :date="post.timestamp"
          :title="post.title"
          :likes="post.likes"
          :activity_detail="post.activity_detail"
          :last_activity="post.last_activity"
          :image_type="post.has_image"
          :liked="post.liked"
          :is_thread="true"
          :username_color="post.extra_info['Username color']"
        />
      </template>

      <div v-if="hasMore" ref="loadMoreTrigger" class="load-more-trigger"></div>

      <div v-if="isLoadingMore" class="loading-more" title="Loading more pages...">
        <div class="ui-icon maltion-load"></div>
      </div>

      <div v-else-if="!hasMore" class="end-of-feed" title="You have reached the end">
        <div class="ui-icon maltion-end"></div>
      </div>
    </template>
  </div>

  <div class="nothing"></div>
</template>

<style scoped>
.post-container {
  display: flex;
  flex-direction: column;
  gap: 24px;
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
  height: 128px;
  mask-image: none;
  -webkit-mask-image: none;
}

.ui-icon.maltion-end {
  background: url('@/assets/maltion-end.svg') center / contain no-repeat;
  width: auto;
  height: 128px;
  mask-image: none;
  -webkit-mask-image: none;
}
</style>
