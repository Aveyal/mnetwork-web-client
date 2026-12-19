<script setup>
import { getTimeAgo } from '@/utils/time.js'

const props = defineProps({
  name: { type: String, required: true },
  description: { type: String, required: true },
  lastActivityDetail: { type: String, required: true },
  lastActivityTimestamp: { type: String, required: true },
  id: { type: Number, required: true },
})
</script>

<template>
  <RouterLink class="community-tag" :to="`/communities/${id}`">
    <h3>
      <div class="ui-icon community-icon"></div>
      {{ props.name }}
    </h3>
    <p>{{ props.description }}</p>
    <h6>
      <div class="ui-icon activity-icon"></div>
      <span>{{ getTimeAgo(props.lastActivityTimestamp) }}: </span>{{ props.lastActivityDetail }}
    </h6>
  </RouterLink>
</template>

<style scoped>
.community-tag {
  padding: 12px 16px;
  width: calc(100% - 32px);
  border-radius: 10px;
  text-decoration: none;
  color: var(--text-color);
  display: flex;
  flex-direction: column;
  transition: 0.1s ease-in;
  background-color: var(--whites);
  box-shadow: 0 2px 10px #0001;
  gap: 4px;
}

.community-tag:hover {
  filter: brightness(0.9);
}

.activity-icon {
  -webkit-mask-image: url('@/assets/activity.svg');
  mask-image: url('@/assets/activity.svg');
  -webkit-mask-size: 90% 90%;
  mask-size: 90% 90%;
  width: 16px;
  height: 16px;
}

p {
  opacity: 0.7;
}

h3 {
  display: flex;
  align-items: center;
  gap: 10px;
}

h6 {
  opacity: 0.4;
  display: flex;
  align-items: center;
  gap: 2px;
  font-size: 12px;
}

h6 span {
  opacity: 0.8;
  font-weight: 600;
}

.community-icon {
  width: 24px;
  height: 24px;
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
}
</style>
