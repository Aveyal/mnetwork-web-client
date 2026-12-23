<script setup>
import NotificationTag from '@/components/NotificationTag.vue'
import { session } from '@/utils/user'
import { onMounted, onUnmounted, ref } from 'vue'
import { popup } from '@/utils/popup'
import { useI18n } from 'vue-i18n'
const { t } = useI18n()

let pushNotificationsEnabled = false
let currentPage = 0

const notifications = ref([])
const unread = ref(0)
const loading = ref(false)
const hasMore = ref(true)

const loadMoreTrigger = ref(null)

let observer = null

async function getNotifications() {
  if (loading.value || !hasMore.value) return

  loading.value = true

  try {
    const response = await fetch(`https://api.maltion.com/beta/notifications?page=${currentPage}`, {
      credentials: 'include',
    })

    const responseData = await response.json()

    if (response.ok) {
      notifications.value.push(...responseData.notifications)

      unread.value = responseData.unread

      currentPage++

      hasMore.value = responseData.notifications.length > 0
    } else {
      if (responseData.detail == 'You must log in to do this action.') {
        window.location.href = 'https://accounts.maltion.com/login?next=mnetwork'
      } else {
        popup.alert('An error has occurred.', responseData.detail, {
          type: 'error',
        })
      }

      hasMore.value = false
    }
  } catch (error) {
    popup.alert('An error has occurred.', error.message, {
      type: 'error',
    })
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  observer = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) {
        getNotifications()
      }
    },
    {
      root: null,
      rootMargin: '200px',
      threshold: 0,
    },
  )

  if (loadMoreTrigger.value) {
    observer.observe(loadMoreTrigger.value)
  }

  getNotifications()

  session.notification_count = 0
})

onUnmounted(() => {
  observer?.disconnect()
})
</script>

<template>
  <div class="detail-header">
    <h2>{{ $t('title.notifications') }}</h2>
    <p>{{ t('hint.unread_notifications', { count: unread }) }}</p>
  </div>
  <div class="notice" v-if="pushNotificationsEnabled">
    <div class="content">
      <div class="ui-icon no-notifications"></div>
      <div class="text">
        <h3>{{ $t('subtitle.push_notifications_disabled') }}</h3>
        <p>{{ $t('msg.push_notifications_disabled') }}</p>
      </div>
    </div>
    <div class="button-column">
      <button class="secondary-button">
        {{ $t('actions.dismiss') }}
      </button>
      <button class="primary-button">
        {{ $t('actions.subscribe') }}
      </button>
    </div>
  </div>
  <div class="notifications-container">
    <p v-if="!loading && notifications.length === 0">
      {{ $t('hint.never_received_notifications') }}
    </p>

    <template v-for="notification in notifications" :key="notification.id">
      <NotificationTag
        :content="notification.description"
        :reference_type="notification.reference_type"
        :reference_id="notification.reference_id"
        :is_new="!notification.is_read"
        :user_id="notification.user_id"
        :timestamp="notification.timestamp"
      />
      <hr />
    </template>

    <p v-if="loading">
      {{ $t('hint.loading') }}
    </p>

    <div ref="loadMoreTrigger" class="load-more-trigger"></div>
  </div>
</template>

<style scoped>
.notifications-container {
  background-color: var(--whites);
  min-height: 40px;
  border-radius: 10px;
  box-shadow: 0 0 5px 2px #0001;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.detail-header {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-bottom: 20px;
}

p {
  color: #888;
  font-size: 14px;
}

.notifications-container p {
  margin: auto;
}

.notice {
  padding: 20px;
  min-height: 40px;
  border-radius: 10px;
  border: 1px solid var(--border-color);
  background-color: var(--selected);
  margin-bottom: 30px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.notice h3 {
  color: var(--text-subcolor);
  font-weight: 500;
}

.notice p {
  color: var(--text-subcolor);
}

.button-column {
  display: flex;
  gap: 10px;
  align-items: center;
}

.notice .content {
  display: flex;
  gap: 15px;
  align-items: center;
  margin-left: 0;
  max-width: 60%;
}

.ui-icon.no-notifications {
  -webkit-mask-image: url('@/assets/notifications-off.svg');
  mask-image: url('@/assets/notifications-off.svg');
  width: 48px;
  height: 48px;
}

.load-more-trigger {
  height: 1px;
}
</style>
