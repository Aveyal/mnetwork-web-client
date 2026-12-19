<script setup>
import { getProfilePicture } from '@/utils/user'
import { onMounted, ref, inject } from 'vue'
import { useRouter } from 'vue-router'
import { removePeriod } from '@/utils/string'
import { getTimeAgo } from '@/utils/time'
import { popup } from '@/utils/popup'
import copySFX from '@/assets/pop.mp3'
import ContextMenu from './ContextMenu.vue'
import { session } from '@/utils/user'

const showPopup = inject('showPopup')

const props = defineProps({
  id: { type: Number, required: true },
  title: { type: String, required: true },
  author_name: { type: String, required: true },
  activity_timestamp: { type: String, default: '0000-00-00' },
  activity_detail: { type: String, default: 'Thread was created' },
  community_name: { type: String, default: 'Unknown community' },
  community_id: { type: Number, required: true },
  is_loading: { type: Boolean, default: false },
})

const authorPfp = ref(null)
const menuRef = ref(null)
const copyAudio = new Audio(copySFX)
const router = useRouter()

async function handleCMSelect({ action }) {
  if (action === 'open') {
    window.open(`/threads/${props.id}`, '_blank')
  }
  if (action === 'profile') {
    router.push(`/users/${props.author_name?.toLowerCase()}`)
  }
  if (action === 'profile-new-tab') {
    window.open(`/users/${props.author_name?.toLowerCase()}`, '_blank')
  }
  if (action === 'community') {
    router.push(`/communities/${props.community_id}`)
  }
  if (action === 'community-new-tab') {
    window.open(`/communities/${props.community_id}`, '_blank')
  }
  if (action === 'copy') {
    navigator.clipboard.writeText(props.title)
    if (session?.settings?.disableSFX) return
    copyAudio.currentTime = 0
    await copyAudio.play().catch(() => {})
  }

  if (action === 'details') {
    showPopup({
      title: 'Thread information',
      detail: `Thread ID: ${props.id}`,
      type: 'info',
    })
  }

  if (action === 'report') {
    window.open(`https://www.maltion.com/report?from=mnetwork&type=thread&id=${props.id}`)
  }
}

const menuItems = [
  { label: 'Open thread in a new tab', action: 'open' },
  { type: 'separator' },
  { label: "Go to author's profile", action: 'profile' },
  { label: "Go to author's profile in a new tab", action: 'profile-new-tab' },
  { type: 'separator' },
  { label: 'Go to community', action: 'community' },
  { label: 'Go to community in a new tab', action: 'community-new-tab' },
  { type: 'separator' },
  { label: 'Copy title', action: 'copy', icon: 'copy' },
  { label: 'See details', action: 'details', icon: 'info' },
  { label: 'Report', action: 'report', danger: true, icon: 'report' },
]

onMounted(async () => {
  if (authorPfp.value) {
    authorPfp.value.src = await getProfilePicture(props.author_name?.toLowerCase())
  }
})
</script>

<template>
  <div v-if="props.is_loading" class="thread-tag skeleton-active">
    <div class="title side">
      <div class="skeleton-line title-bar"></div>

      <div class="author-side">
        <div class="skeleton-avatar author-avatar"></div>
        <div class="skeleton-line name-bar"></div>
      </div>
    </div>

    <div class="right-side">
      <div class="community-side">
        <div class="skeleton-line community-bar"></div>
        <div class="skeleton-line icon-bar"></div>
      </div>

      <div class="activity-side">
        <div class="skeleton-line activity-bar"></div>
        <div class="skeleton-line icon-bar"></div>
      </div>
    </div>
  </div>

  <RouterLink
    v-else
    class="thread-tag"
    :to="`/threads/${props.id}`"
    @contextmenu="
      (event) => {
        event.preventDefault()
        menuRef.open(event)
      }
    "
  >
    <div class="title side">
      <h3>{{ props.title }}</h3>

      <div class="author-side">
        <img src="@/assets/default-profile-picture.svg" ref="authorPfp" />
        <span>{{ props.author_name?.toLowerCase() }}</span>
      </div>
    </div>

    <div class="right-side">
      <div class="community-side">
        <span>{{ community_name }}</span>
        <div class="ui-icon community-icon"></div>
      </div>

      <div class="activity-side">
        <span>
          {{ `${removePeriod(activity_detail)} ${getTimeAgo(activity_timestamp)}` }}
        </span>
        <div class="ui-icon activity-icon"></div>
      </div>
    </div>
  </RouterLink>

  <ContextMenu v-if="!props.is_loading" ref="menuRef" :items="menuItems" @select="handleCMSelect" />
</template>

<style scoped>
.thread-tag {
  display: flex;
  background-color: var(--whites);
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  cursor: pointer;
  text-decoration: none;
  gap: 10px;
  min-width: 0;
}

.thread-tag:hover,
.thread-tag:focus-visible {
  background-color: var(--selected);
  z-index: 1;
  outline-offset: -2px;
}

.title.side {
  min-width: 0;
}

.title.side h3 {
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
  max-width: 480px;
}

.right-side {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
  min-width: 0;
}

.author-side,
.community-side,
.activity-side {
  display: flex;
  align-items: center;
  gap: 10px;
}

.author-side img {
  width: 16px;
  height: 16px;
  border-radius: 100%;
}

.right-side span,
.author-side span {
  font-size: 12px;
  opacity: 0.5;
}

.community-side .ui-icon,
.activity-side .ui-icon {
  width: 16px;
  height: 16px;
  mask-size: 100% 100%;
  -webkit-mask-size: 100% 100%;
  flex-shrink: 0;
}

.community-side span,
.activity-side span {
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: nowrap;
}

.activity-icon {
  -webkit-mask-image: url('@/assets/activity.svg');
  mask-image: url('@/assets/activity.svg');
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
  flex-shrink: 0;
}

.title-bar {
  width: 220px;
  height: 18px;
  margin-bottom: 4px;
}

.author-avatar {
  width: 16px;
  height: 16px;
}

.name-bar {
  width: 90px;
  height: 12px;
}

.community-bar {
  width: 100px;
  height: 12px;
}

.activity-bar {
  width: 190px;
  height: 12px;
}

.icon-bar {
  width: 16px;
  height: 16px;
  border-radius: 4px;
}

.skeleton-active {
  pointer-events: none;
  user-select: none;
}

@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

@media (max-width: 600px) {
  .title-bar {
    width: 140px;
  }

  .activity-bar {
    width: 110px;
  }

  .community-bar {
    width: 75px;
  }

  .title.side h3 {
    max-width: 200px;
  }
}
</style>
