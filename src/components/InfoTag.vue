<script setup>
import { ref, onMounted } from 'vue'
import { setProfilePicture } from '@/utils/user'

const profilePicture = ref(null)
const props = defineProps({
  text: {
    type: String,
    required: true,
  },
  username: {
    type: String,
    required: false,
  },
})

onMounted(() => {
  if (props.username) setProfilePicture(props.username, profilePicture.value)
})
</script>

<template>
  <div class="info-tag">
    <img
      v-if="username"
      src="@/assets/default-profile-picture.svg"
      @error="this.src = '@/assets/default-profile-picture.svg'"
      class="pfp"
      ref="profilePicture"
    />
    <span>{{ text }}</span>
  </div>
</template>

<style scoped>
.info-tag {
  display: flex;
  align-items: center;
  max-width: 90vw;
  padding: 10px;
  border-radius: 10px;
  background-color: var(--info-tag-background);
  color: var(--info-tag-color);
  backdrop-filter: blur(10px);
  font-size: 14px;
  box-shadow: 0 2px 10px #0003;
}

span {
  color: var(--info-tag-color);
  font-size: 14px;
  padding: 10px;
}

.pfp {
  width: 32px;
  height: 32px;
  border: 2px solid var(--border-color);
  border-radius: 100%;
}
</style>
