<script setup>
import { ref, inject, onMounted } from 'vue'
import { submitAPI } from '@/utils/api'
import { getTimeAgo } from '@/utils/time'

const communitiesTab = ref(null)
const threadsTab = ref(null)
const postsTab = ref(null)
const messagesTab = ref(null)
const tabButtons = ref(null)

const fetchedContent = ref([])
const fcType = ref(null)
const props = defineProps({
  user_id: { type: Number, required: true },
  username: { type: String, required: true },
})

const createWindow = inject('adminCreateWindow')
const nextId = inject('adminWindowNextId')
const alertW = inject('adminAlert')
const currentPage = ref(1)
const loadMore = ref(true)

const contentEndpoints = {
  community: { url: 'mnetwork/get-user-communities', type: 'communities', sp: 1, key: 'user' },
  thread: { url: 'mnetwork/get-user-threads', type: 'threads', sp: 1, key: 'user' },
  post: { url: 'mnetwork/get-user-posts', type: 'posts', sp: 1, key: 'user' },
  dm: { url: 'admin/get-user-dms', type: 'dms', sp: 0, key: 'username' },
}

async function fetchContent() {
  const response = await submitAPI(
    `${contentEndpoints[fcType.value].url}?${contentEndpoints[fcType.value].key}=${props.username}&page=${currentPage.value}`,
    'GET',
    'include',
    null,
    true,
  )
  const data = await response.json()
  if (response.ok) {
    const newData = data[contentEndpoints[fcType.value].type]
    fetchedContent.value.push(...newData)
    loadMore.value = newData.length >= 50
    currentPage.value++
  } else {
    alertW('Error', data?.detail ?? 'An unknown error has occurred', 'error')
    return
  }
}

function switchTab(tab, s_tab) {
  tabButtons.value.querySelectorAll('.tab').forEach((tabButton) => {
    tabButton.classList.remove('selected')
  })
  tab.classList.add('selected')
  fcType.value = s_tab

  fetchedContent.value = []
  loadMore.value = true
  currentPage.value = contentEndpoints[fcType.value].sp
  fetchContent()
}

onMounted(() => {
  fcType.value = 'community'
  fetchContent()
})
</script>

<template>
  <div class="all-wrapper">
    <form @submit.prevent>
      <input type="text" placeholder="Search content" />
      <button type="submit">Go</button>
    </form>
    <div class="content-tabs" ref="tabButtons">
      <button
        class="tab selected"
        ref="communitiesTab"
        @click="switchTab(communitiesTab, 'community')"
      >
        Communities
      </button>
      <button class="tab" ref="threadsTab" @click="switchTab(threadsTab, 'thread')">Threads</button>
      <button class="tab" ref="postsTab" @click="switchTab(postsTab, 'post')">Posts</button>
      <button class="tab" ref="messagesTab" @click="switchTab(messagesTab, 'dm')">Messages</button>
      <div class="border" />
    </div>
    <div class="content-list">
      <template v-for="(content, i) in fetchedContent" :key="content.id">
        <hr v-if="i" />
        <div class="content" tabindex="0">
          <div class="content-content">
            {{
              content?.name ??
              content?.title ??
              content?.content ??
              content?.username ??
              content?.recipient_name ??
              '(Unknown content)'
            }}
          </div>
          <div class="content-timestamp">
            {{ getTimeAgo(content?.timestamp ?? content?.createdOn) }}
          </div>
        </div>
      </template>
      <div class="content" tabindex="0" @click="fetchContent" v-if="loadMore">(Load more...)</div>
      <p v-if="fetchedContent && fetchedContent?.length == 0">No data.</p>
    </div>
  </div>
</template>

<style scoped>
.all-wrapper {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  flex-grow: 1;
}

.top-options {
  display: flex;
  background-color: var(--whites);
  width: 100%;
  height: 30px;
  position: absolute;
  top: 24px;
  left: 0;
  border-bottom: 1px solid var(--border-color);
  overflow: hidden;
}

.top-options button {
  border: none;
  background-color: inherit;
  border-radius: 0;
  box-shadow: none;
}

.top-options button:hover,
.top-options button:focus-visible {
  filter: brightness(0.8);
}

.top-options hr {
  width: 1px;
  height: 60%;
  margin: auto 0;
  background-color: var(--border-color);
}

.content-list {
  background-color: var(--whites);
  border: 1px solid var(--border-color);
  border-top: none;
  display: flex;
  flex-grow: 1;
  flex-direction: column;
  z-index: 2;
}

.content-list p {
  font-size: 0.8rem;
  opacity: 0.6;
  margin: 10px auto;
}

.content-tabs {
  display: flex;
}

.content-tabs button {
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
  background-color: var(--body-color);
  transition: none;
  transform: none;
}

.content-tabs button:hover:not(.selected),
.content-tabs button:focus-visible:not(.selected) {
  filter: brightness(1.2);
}

.content-tabs button.selected {
  border-bottom: none;
  background-color: var(--whites);
}

.content-tabs .border {
  flex-grow: 1;
  height: 1px;
  background-color: var(--border-color);
  margin-top: auto;
}

form {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

.content-list hr {
  flex-grow: 1;
  height: 1px;
  max-height: 1px;
  background-color: var(--border-color);
}

.content {
  font-size: 0.8rem;
  padding: 2px 4px;
  display: flex;
  gap: 8px;
  background-color: inherit;
}

.content:focus {
  background-color: var(--selected);
  outline: none;
}

.content-content,
.content-timestamp,
.content-author,
.content-read {
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.content-content {
  flex-grow: 1;
  flex-shrink: 1;
}
</style>
