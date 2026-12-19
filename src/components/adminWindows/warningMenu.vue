<script setup>
import { inject, onMounted, ref } from 'vue'
import { submitAPI } from '@/utils/api'
import WarningTool from './warningTool.vue'
import { getTimeAgo } from '@/utils/time.js'

const props = defineProps({
  user_id: { type: Number, required: true },
  username: { type: String, required: true },
})

const fetchedWarns = ref({})
const warnsWereFetched = ref(false)

const createWindow = inject('adminCreateWindow')
const nextId = inject('adminWindowNextId')
const alertW = inject('adminAlert')

function warnTool() {
  createWindow({
    title: `Send warning to @${props.username}`,
    width: 400,
    height: 160,
    x: 140,
    y: 140,
    component: WarningTool,
    props: {
      window: nextId.value,
      initialUsername: props.username,
      submitFunction: loadWarnings,
    },
  })
}

async function loadWarnings() {
  fetchedWarns.value = null
  warnsWereFetched.value = false
  const response = await submitAPI(
    `admin/get-user-warns?username=${props.username}&page=0`,
    'GET',
    'include',
  )
  const data = await response.json()
  if (response.ok) {
    fetchedWarns.value = data
    warnsWereFetched.value = true
  } else {
    alertW('Error', data?.detail ?? 'An unknown error has occurred.', 'error')
  }
}

onMounted(() => {
  loadWarnings()
})
</script>

<template>
  <div class="top-options">
    <button @click="warnTool">New warning</button>
    <hr />
    <button @click="loadWarnings">Refresh</button>
    <hr />
  </div>
  <div class="all-wrapper">
    <p>Previous warnings of @{{ props.username }}#{{ props.user_id }}</p>
    <div class="warning-list">
      <template v-for="(warn, i) in fetchedWarns" :key="warn.id">
        <hr v-if="i" />
        <div class="warning" tabindex="0">
          <div class="warning-content">{{ warn.description }}</div>
          <div class="warning-timestamp">{{ getTimeAgo(warn.timestamp) }}</div>
          <div class="warning-read">
            <div class="ui-icon sent" :class="{ read: warn.is_read }"></div>
          </div>
        </div>
      </template>
      <p v-if="(!fetchedWarns || fetchedWarns.length == 0) && warnsWereFetched">
        This user never received any warning.
      </p>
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
  gap: 10px;
  margin-top: 30px;
}

.all-wrapper p {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  height: fit-content;
  flex-shrink: 0;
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

.warning-list {
  background-color: var(--whites);
  border: 1px solid var(--border-color);
  display: flex;
  flex-grow: 1;
  flex-direction: column;
  overflow-y: auto;
}

.warning-list hr {
  flex-grow: 1;
  height: 1px;
  max-height: 1px;
  background-color: var(--border-color);
}

.warning-list p {
  font-size: 0.8rem;
  opacity: 0.6;
  margin: 10px auto;
}

.warning {
  font-size: 0.8rem;
  padding: 2px 4px;
  display: flex;
  gap: 8px;
  background-color: inherit;
}

.warning:focus {
  background-color: var(--selected);
  outline: none;
}

.warning-content,
.warning-timestamp,
.warning-author,
.warning-read {
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.warning-content {
  flex-grow: 1;
  flex-shrink: 1;
}

.ui-icon.sent {
  -webkit-mask-image: url('@/assets/sent.svg');
  mask-image: url('@/assets/sent.svg');
  width: 16px;
  height: 16px;
}

.read {
  background-color: var(--primary);
}
</style>
