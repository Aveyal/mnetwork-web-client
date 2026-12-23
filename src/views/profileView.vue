<script setup>
import { useRoute, useRouter } from 'vue-router'
import { ref, onMounted, computed, watch } from 'vue'
import { popup } from '@/utils/popup'
import { getProfilePicture, setProfilePicture } from '@/utils/user'
import { getTimeAgo } from '@/utils/time'
import { renderContent } from '@/utils/render'
import CommunityTag from '@/components/CommunityTag.vue'
import ThreadTag from '@/components/ThreadTag.vue'
import PostTag from '@/components/PostTag.vue'
import UserTag from '@/components/UserTag.vue'
import { session, initializeSession } from '@/utils/user'
import { submitAPI } from '@/utils/api'

const route = useRoute()
const router = useRouter()
const username = computed(() => {
  return route.params.username || session.username || 'System'
})
const authorPfp = ref(null)
const user = ref(null)
const isLoading = ref(true)

const currentTab = ref('communities')
const tabs = [
  {
    key: 'communities',
    label: 'Communities',
    endpoint: 'get-user-communities',
    component: CommunityTag,
  },
  { key: 'threads', label: 'Threads', endpoint: 'get-user-threads', component: ThreadTag },
  { key: 'posts', label: 'Posts', endpoint: 'get-user-posts', component: PostTag },
  { key: 'followers', label: 'Followers', endpoint: 'get-user-followers', component: UserTag },
  { key: 'following', label: 'Following', endpoint: 'get-user-following', component: UserTag },
]

const tabData = ref({
  communities: { items: [], page: 1, hasMore: true, isLoadingMore: false },
  threads: { items: [], page: 1, hasMore: true, isLoadingMore: false },
  posts: { items: [], page: 1, hasMore: true, isLoadingMore: false },
  followers: { items: [], page: 1, hasMore: true, isLoadingMore: false },
  following: { items: [], page: 1, hasMore: true, isLoadingMore: false },
})

const sentinelRef = ref(null)
const badgeList = ref(null)
let observer = null

async function getUserInformation() {
  try {
    const response = await fetch(
      `https://api.maltion.com/mnetwork/get-user-profile?user=${username.value}`,
    )
    const data = await response.json()

    if (response.ok) {
      user.value = data
    } else {
      popup.alert('An error has occurred', data.detail || 'Failed to fetch user', { type: 'error' })
    }
  } catch (e) {
    console.error('Fetch error:', e)
  } finally {
    isLoading.value = false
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
    const response = await fetch(
      `https://api.maltion.com/mnetwork/${currentConfig.endpoint}?user=${username.value}&page=${tabInfo.page}`,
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
      popup.alert('Error', data.detail || 'Failed to load content', { type: 'error' })
      tabInfo.hasMore = false
    }
  } catch (e) {
    console.error('Fetch content error:', e)
    tabInfo.hasMore = false
  } finally {
    tabInfo.isLoadingMore = false
  }
}

async function followUser() {
  const response = await submitAPI('mnetwork/follow-user', 'POST', 'include', {
    user: user.value.profile.username,
  })
  if (response.ok) user.value.profile.following = true
}

async function unfollowUser() {
  const response = await submitAPI('mnetwork/unfollow-user', 'POST', 'include', {
    user: user.value.profile.username,
  })
  if (response.ok) user.value.profile.following = false
}

function getComponentProps(item) {
  if (currentTab.value === 'communities') {
    return {
      id: item.id,
      name: item.name || '',
      description: item.description || '',
      lastActivityDetail: item.activity_detail || item.lastActivityDetail || '',
      lastActivityTimestamp: item.last_activity || item.lastActivityTimestamp || '',
    }
  }
  if (currentTab.value === 'posts') {
    return {
      id: item.id,
      thread_id: item.thread_id,
      content: item.content,
      authorDisplayName: item.author_name,
      authorUsername: item.author_name,
      username_color: item.extra_info['Username color'],
      click2go2thread: true,
    }
  }
  return {
    ...item,
    lastActivityDetail: item.activity_detail || item.lastActivityDetail,
    lastActivityTimestamp: item.last_activity || item.lastActivityTimestamp,
  }
}

function switchTab(tabKey) {
  currentTab.value = tabKey
  if (tabData.value[tabKey].items.length === 0 && tabData.value[tabKey].hasMore) {
    fetchTabContent(tabKey)
  }
}

const activeComponent = computed(() => {
  const t = tabs.find((tab) => tab.key === currentTab.value)
  return t ? t.component : null
})

const currentItems = computed(() => tabData.value[currentTab.value]?.items || [])
const currentHasMore = computed(() => tabData.value[currentTab.value]?.hasMore || false)
const currentLoadingMore = computed(() => tabData.value[currentTab.value]?.isLoadingMore || false)

const parsedBiography = computed(() => {
  return user.value?.profile.biography ? renderContent(user.value.profile.biography).trim() : ''
})

onMounted(async () => {
  await initializeSession()
  if (!route.params.username && (!session.loggedIn || !session.initialized)) {
    router.push('guest-profile')
  }
  getUserInformation()
  fetchTabContent('communities')
  setProfilePicture(username.value, authorPfp.value)

  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && currentHasMore.value && !currentLoadingMore.value) {
          fetchTabContent(currentTab.value)
        }
      })
    },
    { rootMargin: '200px' },
  )

  if (sentinelRef.value) {
    observer.observe(sentinelRef.value)
  }
})

watch(sentinelRef, (newVal) => {
  if (observer) observer.disconnect()
  if (newVal && observer) {
    observer.observe(newVal)
  }
})
</script>

<template>
  <div class="detail-header profile-container">
    <div class="profile-wrapper">
      <img
        src="@/assets/default-profile-picture.svg"
        @error="$event.target.src = '@/assets/default-profile-picture.svg'"
        ref="authorPfp"
        class="pfp"
      />
      <div class="user-text">
        <h1 v-if="isLoading">{{ $t('hint.loading') }}</h1>
        <div class="names-string" v-else>
          <h1 :style="`color: ${user?.username_color || 'var(--text-color)'}`">
            {{
              user?.profile.displayName || user?.profile.username?.toLowerCase() || 'Unknown User'
            }}
          </h1>
          <h5>@{{ user?.profile?.username?.toLowerCase() || username?.toLowerCase() }}</h5>
        </div>
        <div class="facts-string">
          <div class="text-facts">
            <h5>
              <div class="ui-icon follower-icon"></div>
              {{ user?.follower_count ?? 'Unknown amount of' }}
            </h5>
            <h5>
              <div class="ui-icon joined-icon"></div>
              {{ getTimeAgo(user?.profile.createdOn) }}.
            </h5>
          </div>
          <div class="badge-list" ref="badgeList">
            <img v-for="badge in user?.badges" :key="badge" :src="`/badges/${badge}.png`" />
          </div>
        </div>
      </div>
    </div>
    <div class="profile-options">
      <button class="option-button icon-button"><div class="ui-icon add-friend"></div></button>
      <button class="primary-button" v-if="!user?.profile.following" @click="followUser">
        {{ $t('actions.follow') }}
      </button>
      <button class="secondary-button" v-else @click="unfollowUser">
        {{ $t('actions.unfollow') }}
      </button>
    </div>
  </div>

  <div class="biography-box">
    <h4>{{ $t('subtitle.biography') }}</h4>
    <div class="biography-content" v-html="parsedBiography"></div>
  </div>

  <div class="user-content-wrapper">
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
      <div v-if="currentItems.length === 0 && currentLoadingMore" class="loading-state">
        Loading {{ currentTab }}...
      </div>
      <div v-else-if="currentItems.length === 0" class="empty-state">
        No {{ currentTab }} found.
      </div>

      <div
        v-for="(item, index) in currentItems"
        :key="`${currentTab}-${item.id ?? index}`"
        class="item-wrapper"
      >
        <component :is="activeComponent" v-bind="getComponentProps(item)" />
      </div>

      <div ref="sentinelRef" class="scroll-sentinel" v-if="currentItems.length > 0">
        <div v-if="currentLoadingMore" class="loading-more">Loading more...</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.profile-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.profile-wrapper {
  display: flex;
  align-items: center;
  width: 100%;
  height: 100px;
  gap: 20px;
}

.pfp {
  border-radius: 100%;
  border: 2px solid #888;
  width: 90px;
  height: 90px;
  object-fit: cover;
}

.user-text {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.user-text h5 {
  font-weight: 400;
  opacity: 0.5;
  display: flex;
  flex-shrink: 0;
  gap: 4px;
  align-items: center;
}

.biography-box {
  background-color: var(--whites);
  padding: 20px;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  margin-bottom: 20px;
}

.biography-content {
  font-size: 14px;
}

.user-content-wrapper {
  border-radius: 10px;
  overflow: hidden;
}

.profile-options {
  display: flex;
  gap: 10px;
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

.content.showing-threads,
.content.showing-followers,
.content.showing-following {
  gap: 0;
  border-radius: 10px;
  padding: 0;
}

.loading-state,
.empty-state,
.loading-more {
  text-align: center;
  padding: 20px;
  color: #666;
}

.scroll-sentinel {
  height: 20px;
  width: 100%;
}

.follower-icon {
  -webkit-mask-image: url('@/assets/profile.svg');
  mask-image: url('@/assets/profile.svg');
  width: 16px;
  height: 16px;
}

.joined-icon {
  -webkit-mask-image: url('@/assets/calendar.svg');
  mask-image: url('@/assets/calendar.svg');
  width: 16px;
  height: 16px;
}

.ui-icon.add-friend {
  -webkit-mask-image: url('@/assets/add-friend.svg');
  mask-image: url('@/assets/add-friend.svg');
  width: 20px;
  height: 20px;
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  flex-shrink: 0;
}

.names-string {
  display: flex;
  gap: 8px;
  align-items: center;
  max-width: 75%;
  overflow: hidden;
}

.names-string h1 {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.names-string h5 {
  margin-top: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.facts-string,
.text-facts {
  display: flex;
  gap: 10px;
  align-items: center;
}

.text-facts {
  flex-shrink: 0;
}

.badge-list {
  display: flex;
  width: 100%;
  gap: 10px;
}

.badge-list img {
  width: 24px;
  height: 24px;
}

@media screen and (max-width: 920px) {
  .detail-header {
    flex-direction: column;
    gap: 20px;
  }

  .names-string {
    flex-direction: column;
    gap: 0;
    max-width: 100%;
    align-items: flex-start;
  }

  .names-string h1 {
    font-size: 1.5rem;
  }

  .names-string h5 {
    margin-top: 0;
  }

  .profile-options {
    flex-direction: row-reverse;
    width: 100%;
  }

  .profile-options .primary-button {
    width: 100%;
  }

  .facts-string {
    flex-direction: column;
    align-items: flex-start;
    gap: 0;
    margin-top: 2px;
  }

  .profile-wrapper {
    height: fit-content;
  }

  .user-text {
    max-width: calc(100% - 136px);
  }

  .badge-list {
    margin-top: 6px;
  }
}
</style>
