<script setup>
import { ref, onMounted } from 'vue'
import { setProfilePicture } from '@/utils/user'
import { is_friend_online } from '@/utils/user'
import { RouterLink } from 'vue-router'

const props = defineProps({
  displayName: { type: String, required: true },
  username: { type: String, required: true },
  user_id: { type: Number, required: true },
  link: { type: String, required: false },
  muted: { type: Boolean, required: false },
})

const emit = defineEmits(['click', 'contextmenu'])

const profilePicture = ref(null)

onMounted(async () => {
  await setProfilePicture(props.username, profilePicture.value)
})
</script>

<template>
  <component
    :is="props.link ? RouterLink : 'div'"
    class="friend-tag"
    :class="{ muted: props.muted }"
    v-bind="props.link ? { to: props.link } : {}"
    @click="emit('click', $event)"
    @contextmenu="emit('contextmenu', $event)"
  >
    <img src="@/assets/default-profile-picture.svg" class="pfp" ref="profilePicture" />

    <div class="text" :class="is_friend_online(user_id) ? 'online-status' : 'offline-status'">
      <h4>{{ props.displayName || props.username?.toLowerCase() }}</h4>
      <h5>
        <span class="online-indicator">{{
          is_friend_online(user_id) ? '● Online' : 'Offline'
        }}</span
        ><span class="light-text"> • @{{ props.username?.toLowerCase() }}</span>
      </h5>
    </div>
    <div class="ui-icon notifications-off-icon"></div>
  </component>
</template>

<style scoped>
.friend-tag {
  display: flex;
  align-items: center;
  padding: 5px;
  cursor: pointer;
  user-select: none;
  border-radius: 10px;
  text-decoration: none;
}

.friend-tag:hover,
.friend-tag:focus-visible {
  background-color: var(--selected);
}

.pfp {
  width: 32px;
  height: 32px;
  border-radius: 100vh;
  border: 2px solid var(--border-color);
}

.muted .pfp {
  filter: grayscale(100%);
}

.text {
  display: flex;
  flex-direction: column;
  margin-left: 10px;
}

h4 {
  font-weight: 500;
}

h5 {
  font-size: 12px;
}

.online-status .online-indicator {
  color: var(--primary);
  font-weight: 600;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.offline-status .online-indicator,
.light-text {
  font-weight: 400;
  opacity: 0.5;
}

.muted {
  opacity: 0.5;
}

.notifications-off-icon {
  -webkit-mask-image: url('@/assets/notifications-off.svg');
  mask-image: url('@/assets/notifications-off.svg');
  -webkit-mask-size: 75% 75%;
  mask-size: 75% 75%;
  margin-left: auto;
  display: none;
}

.muted .notifications-off-icon {
  display: block;
}
</style>
