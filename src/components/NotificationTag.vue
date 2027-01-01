<script setup>
import { ref, onMounted } from 'vue'
import { computed } from 'vue'
import PostTag from './PostTag.vue'
import { renderContent } from '@/utils/render.js'
import { getUserById } from '@/utils/user.js'
import { getTimeAgo } from '@/utils/time.js'

const typeToShow = ref(null)
const fetchedContent = ref({})
const targetURL = ref(null)

const props = defineProps({
  content: { type: String, required: true },
  reference_type: { type: String },
  reference_id: { type: Number },
  timestamp: { type: String },
  is_new: { type: Boolean, default: false },
  content_extra_info: { type: Object },
})

const referenceIcons = {
  'mnetwork/thread/mention': 'mention',
  'mnetwork/thread/activity': 'post',
  'mnetwork/post/mention': 'mention',
  'mnetwork/user/follow': 'user',
  'mnetwork/community/user_is_manager': 'community',
  'mnetwork/friend/incoming_request': 'friends',
  'mnetwork/friend/accepted_outgoing_request': 'friends',
  'mnetwork/friend/dm': 'message',
}

const iconClass = computed(() => {
  return referenceIcons[props.reference_type] || 'info-icon'
})

function getContentLink() {
  switch (props.reference_type) {
    case 'mnetwork/thread/mention': {
      return `/threads/${props?.reference_id}`
    }
    case 'mnetwork/thread/activity': {
      return `/threads/${fetchedContent?.value?.thread?.id}#${fetchedContent?.value?.id}`
    }
    case 'mnetwork/post/mention': {
      return `/threads/${fetchedContent?.value?.post?.thread_id}#${props.reference_id}`
    }
    case 'mnetwork/user/follow': {
      return `/users/${fetchedContent?.value?.username?.toLowerCase()}`
    }
    case 'mnetwork/community/user_is_manager': {
      return `/communities/${fetchedContent?.value?.thread_id}`
    }
    case 'mnetwork/friend/incoming_request': {
      return '/friends#incoming'
    }
    case 'mnetwork/friend/accepted_outgoing_request': {
      return '/friends'
    }
    case 'mnetwork/friend/dm': {
      return `/dm/${fetchedContent?.value?.dm?.author_name?.toLowerCase() ?? props?.content_extra_info?.username}`
    }
    default: {
      return ''
    }
  }
}

async function getContent(id, contentType) {
  try {
    const response = await fetch(
      `https://api.maltion.com/mnetwork/get-${contentType}?${contentType == 'post' || contentType == 'dm' ? 'id' : contentType}=${id}`,
      { credentials: 'include' },
    )
    const response_json = await response.json()
    if (response.ok) {
      return response_json
    } else {
      console.error(response_json)
      return response_json
    }
  } catch (error) {
    console.error()
    return error
  }
}

onMounted(async () => {
  switch (props.reference_type) {
    case 'mnetwork/thread/mention': {
      fetchedContent.value = await getContent(props.reference_id, 'thread')
      typeToShow.value = 'thread'
      break
    }

    case 'mnetwork/thread/activity': {
      fetchedContent.value = await getContent(props.reference_id, 'post')
      typeToShow.value = 'post'
      break
    }

    case 'mnetwork/post/mention': {
      fetchedContent.value = await getContent(props.reference_id, 'post')
      typeToShow.value = 'post'
      break
    }

    case 'mnetwork/friend/dm': {
      fetchedContent.value = await getContent(props.reference_id, 'dm')
      break
    }

    case 'mnetwork/user/follow': {
      fetchedContent.value.username = await getUserById(props.reference_id)
      break
    }

    default: {
      typeToShow.value = null
    }
  }
  targetURL.value = getContentLink()
})
</script>

<template>
  <div
    :class="props.is_new ? 'notification-tag new-notification' : 'notification-tag'"
    tabindex="0"
  >
    <RouterLink :to="targetURL" class="root-link"
      ><h4>
        <div class="ui-icon" :class="iconClass"></div>
        <span v-html="renderContent(props.content)"></span>
      </h4>
      <h5 v-if="props.timestamp">{{ getTimeAgo(props.timestamp) }}</h5></RouterLink
    >
    <div class="no-shadows" v-if="typeToShow == 'post' || typeToShow == 'thread'">
      <PostTag
        :id="fetchedContent?.[typeToShow]?.id"
        :authorUsername="
          fetchedContent?.[typeToShow]?.author_name?.toLowerCase() ||
          fetchedContent?.[typeToShow]?.username?.toLowerCase()
        "
        :authorDisplayName="
          fetchedContent?.[typeToShow]?.author_displayName ||
          fetchedContent?.[typeToShow]?.author_name?.toLowerCase()
        "
        :content="fetchedContent?.[typeToShow]?.content"
        :likes="fetchedContent?.[typeToShow]?.likes"
        :liked="fetchedContent?.liked"
        :username_color="fetchedContent?.[typeToShow]?.extra_info?.['Username color']"
        :date="fetchedContent?.[typeToShow]?.timestamp || fetchedContent?.[typeToShow]?.createdOn"
        :is_thread="[typeToShow] == 'thread'"
        :title="fetchedContent?.[typeToShow]?.title"
        :community_id="fetchedContent?.community?.id"
        :community_name="fetchedContent?.community?.name"
        :last_activity="fetchedContent?.[typeToShow]?.last_activity"
        :activity_detail="fetchedContent?.[typeToShow]?.activity_detail"
      />
    </div>
  </div>
</template>

<style scoped>
.notification-tag {
  padding: 16px;
  display: flex;
  flex-direction: column;
  outline-offset: 0;
  gap: 20px;
  text-decoration: none;
  color: var(--text-color);
}

.root-link {
  text-decoration: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.root-link:hover,
.root-link:focus-visible {
  text-decoration: underline;
}

.root-link:focus-within,
.root-link:has(a:hover) {
  text-decoration: none !important;
}

.new-notification {
  background-color: var(--new-notification-bg);
}

h4 {
  opacity: 0.8;
  display: flex;
  align-items: center;
  font-weight: normal;
  gap: 16px;
  font-size: 1rem;
  margin-right: 20px;
}

h5 {
  opacity: 0.5;
  font-size: 0.9rem;
  margin-left: auto;
  flex-shrink: 0;
  flex-grow: 0;
  font-weight: 400;
}

.ui-icon {
  width: 24px;
  height: 24px;
  min-width: 24px;
  min-height: 24px;
  flex-shrink: 0;
  flex-grow: 0;
}

.ui-icon.info-icon {
  -webkit-mask-image: url('@/assets/info.svg');
  mask-image: url('@/assets/info.svg');
  background-color: var(--primary);
}

.ui-icon.post {
  -webkit-mask-image: url('@/assets/post.svg');
  mask-image: url('@/assets/post.svg');
  background-color: var(--primary);
}

.ui-icon.mention {
  -webkit-mask-image: url('@/assets/mention.svg');
  mask-image: url('@/assets/mention.svg');
  background-color: var(--primary);
}

.ui-icon.user {
  -webkit-mask-image: url('@/assets/profile.svg');
  mask-image: url('@/assets/profile.svg');
  background-color: var(--primary);
}

.ui-icon.friends {
  -webkit-mask-image: url('@/assets/add-friend.svg');
  mask-image: url('@/assets/add-friend.svg');
  background-color: var(--primary);
}

.ui-icon.community {
  -webkit-mask-image: url('@/assets/communities.svg');
  mask-image: url('@/assets/communities.svg');
  background-color: var(--primary);
}

.ui-icon.message {
  -webkit-mask-image: url('@/assets/message.svg');
  mask-image: url('@/assets/message.svg');
  background-color: var(--primary);
}

.balance-icon {
  -webkit-mask-image: url('@/assets/balance.svg');
  mask-image: url('@/assets/balance.svg');
  background-color: #d84315;
}

.warning-icon {
  -webkit-mask-image: url('@/assets/warning.svg');
  mask-image: url('@/assets/warning.svg');
  background-color: #ff8d00;
}

.error-icon {
  -webkit-mask-image: url('@/assets/error.svg');
  mask-image: url('@/assets/error.svg');
  background-color: #d84315;
}

.no-shadows :deep(*),
.no-shadows :deep(.post-text) {
  box-shadow: none !important;
}
</style>
