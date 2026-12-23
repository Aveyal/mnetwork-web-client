<script setup>
import NotificationTag from '@/components/NotificationTag.vue'
import { session } from '@/utils/user'
import { onMounted, ref } from 'vue'
import { popup } from '@/utils/popup'
import { useI18n } from 'vue-i18n'
const { t } = useI18n()

let pushNotificationsEnabled = false
const notifications = ref(null)
const unread = ref(null)

async function getNotifications() {
  const response = await fetch('https://api.maltion.com/beta/notifications', {
    credentials: 'include',
  })
  const responseData = await response.json()
  if (response.ok) {
    notifications.value = responseData.notifications
    unread.value = responseData.unread
  } else {
    if (responseData.detail == 'You must log in to do this action.') {
      window.location.href = 'https://accounts.maltion.com/login?next=mnetwork'
    } else {
      popup.alert('An error has occurred.', responseData.detail, { type: 'error' })
    }
  }
}

onMounted(() => {
  getNotifications()
  session.notification_count = 0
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
      <button class="secondary-button">{{ $t('actions.dismiss') }}</button>
      <button class="primary-button">{{ $t('actions.subscribe') }}</button>
    </div>
  </div>
  <div class="notifications-container">
    <p v-if="notifications && notifications.length == 0">
      {{ $t('hint.never_received_notifications') }}
    </p>
    <template v-for="notification in notifications" :key="notification">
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
  </div>
  <div class="nothing"></div>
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
</style>
