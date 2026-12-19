<script setup>
import { getProfilePicture } from '@/utils/user'
import { onMounted, ref } from 'vue'

const props = defineProps({
  username: { type: String, require: true },
  displayName: { type: String, require: false },
})
const profilePicture = ref(null)

const emit = defineEmits(['click', 'contextmenu'])

onMounted(async () => {
  profilePicture.value.src = await getProfilePicture(props.username?.toLowerCase())
})
</script>

<template>
  <RouterLink
    class="user-tag"
    :to="`/users/${username?.toLowerCase()}`"
    @click="emit('click', $event)"
    @contextmenu="emit('contextmenu', $event)"
  >
    <img
      src="@/assets/default-profile-picture.svg"
      @error="this.src = '@/assets/default-profile-picture.svg'"
      ref="profilePicture"
    />
    <div class="text">
      <h4>{{ props.displayName || `@${props.username?.toLowerCase()}` || 'Unknown user' }}</h4>
      <h5>@{{ props?.username?.toLowerCase() || 'unknown' }}</h5>
    </div>
  </RouterLink>
</template>

<style scoped>
.user-tag {
  display: flex;
  background-color: var(--whites);
  padding: 10px;
  gap: 10px;
  align-items: center;
  cursor: pointer;
  transition: 0.05s ease-in;
  text-decoration: none;
}

.user-tag:hover,
.user-tag:focus-visible {
  background-color: var(--selected);
}

.user-tag:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: -2px;
}

.user-tag:hover h5,
.user-tag:focus-visible h5 {
  color: var(--primary);
  opacity: 1;
}

img {
  border-radius: 100vh;
  width: 32px;
  height: 32px;
  border: 2px solid var(--border-color);
}

.text {
  flex-direction: column;
  user-select: none;
}

h4 {
  font-weight: 600;
}

h5 {
  font-weight: 400;
  font-size: 12px;
  opacity: 0.5;
}
</style>
