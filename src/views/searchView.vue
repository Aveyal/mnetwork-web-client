<script setup>
import { onMounted, ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { session } from '@/utils/user'
import CommunityTag from '@/components/CommunityTag.vue'
import ThreadTag from '@/components/ThreadTag.vue'
import PostTag from '@/components/PostTag.vue'
import UserTag from '@/components/UserTag.vue'
import { popupAlert } from '@/utils/popup'
const route = useRoute()
const query = ref(route.query.q)
const currentTab = ref('communities')
const tabs = [
  {
    key: 'communities',
    label: 'Communities',
    endpoint: 'search-community',
    component: CommunityTag,
  },
  { key: 'threads', label: 'Threads', endpoint: 'search-thread', component: ThreadTag },
  { key: 'posts', label: 'Posts', endpoint: 'search-post', component: PostTag },
  { key: 'users', label: 'Users', endpoint: 'search-users', component: UserTag },
]

const tabData = ref({
  communities: { items: [], page: 1, hasMore: true, isLoadingMore: false },
  threads: { items: [], page: 1, hasMore: true, isLoadingMore: false },
  posts: { items: [], page: 1, hasMore: true, isLoadingMore: false },
  users: { items: [], page: 1, hasMore: true, isLoadingMore: false },
})

const activeTab = computed(() => tabs.find((tab) => tab.key === currentTab.value))

const activeComponent = computed(() => activeTab.value?.component)

const currentItems = computed(() => tabData.value[currentTab.value].items)

const currentLoadingMore = computed(() => tabData.value[currentTab.value].isLoadingMore)

const sentinelRef = ref(null)

function getComponentProps(item, tabKey) {
  switch (tabKey) {
    case 'communities':
      return {
        id: item.id,
        name: item.name,
        description: item.description,
        lastActivityDetail: item.activity_detail,
        lastActivityTimestamp: item.last_activity,
      }

    case 'threads':
      return {
        id: item.id,
        title: item.title,
        author_name: item.author_name,
        activity_timestamp: item.last_activity ?? item.timestamp,
        activity_detail: item.activity_detail,
        community_name: item.community_name ?? 'Unknown community',
        community_id: item.community_id,
      }

    case 'posts':
      return {
        id: item.id,
        thread_id: item.thread_id,
        is_thread: item.is_thread,
        is_root_post: item.is_root_post,
        is_reply: item.is_reply,
        image_type: item.image_type,
        community_id: item.community_id,
        community_name: item.community_name,
        authorDisplayName: item.authorDisplayName ?? item.author_display_name ?? item.author_name,
        authorUsername: item.author_name,
        title: item.title,
        content: item.content,
        date: item.date ?? item.timestamp,
        likes: item.likes,
        activity_detail: item.activity_detail,
        last_activity: item.last_activity,
        replies: item.replies,
        liked: item.liked,
        parent_id: item.parent_id,
        username_color: item.username_color,
        click2go2thread: item.click2go2thread,
      }

    case 'users':
      return {
        username: item.username,
        displayName: item.displayName,
      }

    default:
      return item
  }
}

async function fetchTabContent(tabKey, reset = false) {
  const tabInfo = tabData.value[tabKey]
  if (!tabInfo.hasMore || tabInfo.isLoadingMore) return

  const currentConfig = tabs.find((t) => t.key === tabKey)
  if (!currentConfig) return

  if (reset) {
    tabInfo.page = 1
    tabInfo.items = []
    tabInfo.hasMore = true
  }

  tabInfo.isLoadingMore = true

  try {
    const params = new URLSearchParams({
      query: query.value,
      page: String(tabInfo.page),
    })
    const response = await fetch(
      `https://api.maltion.com/mnetwork/${currentConfig.endpoint}?${params}`,
    )
    const data = await response.json()

    if (response.ok) {
      const results =
        data[tabKey] || data.items || data.results || (Array.isArray(data) ? data : [])

      if (results.length === 0) {
        tabInfo.hasMore = false
      } else {
        tabInfo.items.push(...results)
        tabInfo.page += 1
      }
    } else {
      popupAlert('Error', data.detail || 'Failed to load content', { type: 'error' })
      tabInfo.hasMore = false
    }
  } catch (e) {
    console.error('Fetch content error:', e)
    tabInfo.hasMore = false
  } finally {
    tabInfo.isLoadingMore = false
  }
}

function switchTab(tabKey) {
  currentTab.value = tabKey
  if (tabData.value[tabKey].items.length === 0 && tabData.value[tabKey].hasMore) {
    fetchTabContent(tabKey)
  }
}

onMounted(() => {
  fetchTabContent(currentTab.value)
})
</script>

<template>
  <section>
    <div class="danger-zone red-zone">
      <div class="ui-icon warning-icon"></div>
      <div class="text-part">
        <h3>Search functionality is still under construction!</h3>
        <p>
          It's currently really bad and yeah I just made it public in this state to not have to
          switch to the old frontend just for searching things.
        </p>
      </div>
    </div>
  </section>
  <section>
    <div class="detail-header">
      <h2>Search results</h2>
      <p>Showing search results for "{{ query }}"</p>
    </div>
  </section>
  <div class="search-content-wrapper">
    <div class="tab-selector">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        :class="{ 'active-tab': currentTab === tab.key }"
        @click="switchTab(tab.key)"
      >
        {{ tab.label }}
      </button>
    </div>

    <div :class="['content', `showing-${currentTab}`]">
      <div v-if="currentItems?.length === 0 && currentLoadingMore" class="loading-state">
        Loading {{ currentTab }}...
      </div>
      <div v-else-if="currentItems?.length === 0" class="empty-state">
        No {{ currentTab }} found.
      </div>

      <div
        v-for="(item, index) in currentItems"
        :key="`${currentTab}-${item.id ?? index}`"
        class="item-wrapper"
      >
        <component :is="activeComponent" v-bind="getComponentProps(item, currentTab)" />
      </div>

      <div ref="sentinelRef" class="scroll-sentinel" v-if="currentItems?.length > 0">
        <div v-if="currentLoadingMore" class="loading-more">Loading more...</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.detail-header {
  display: flex;
  flex-direction: column;
}

p {
  opacity: 0.6;
}

.search-content-wrapper {
  border-radius: 10px;
  overflow: hidden;
}

.tab-selector {
  display: flex;
  margin: 0 auto;
  width: 100%;
}

.tab-selector button {
  width: 100%;
  border: none;
  border-radius: 0;
  box-shadow: none;
  padding: 10px 0;
  background: transparent;
  border-bottom: 2px solid var(--border-color);
  cursor: pointer;
  font-weight: 400;
  color: var(--text-subcolor);
}
.tab-selector button:active {
  transform: translateY(0);
}

.tab-selector button:hover,
.tab-selector button:focus-visible {
  border-color: var(--primary);
  color: var(--primary);
  opacity: 0.5;
}

.tab-selector button.active-tab {
  border-color: var(--primary);
  color: var(--primary);
  font-weight: 600;
  opacity: 1;
}

.content {
  padding: 20px 0;
  min-height: 150px;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.danger-zone {
  display: flex;
  flex-direction: column;
  gap: 50px;
}

.red-zone {
  border-radius: 10px;
  padding: 20px;
  background-color: #f501;
  border: 1px solid #f504;
  display: flex;
  flex-direction: row;
  gap: 30px;
  align-items: center;
  margin-top: 50px;
}

.red-zone .text-part {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.red-zone .text-part h3,
.red-zone .text-part p {
  margin: 0;
}

.warning-icon {
  -webkit-mask-image: url('@/assets/warning.svg');
  mask-image: url('@/assets/warning.svg');
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  width: 64px;
  height: 64px;
  flex-shrink: 0;
  background-color: #fa1;
}
</style>
