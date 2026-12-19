<script setup>
import { ref, computed, onMounted } from 'vue'
import { getTimeAgo } from '@/utils/time'
import { renderContent } from '@/utils/render'
import { setProfilePicture } from '@/utils/user'

const props = defineProps({
  username: { type: String, required: true },
  content: { type: String, required: true },
  timestamp: { type: String, required: false },
  displayName: { type: String, required: false },
  isMyMessage: { type: Boolean, default: false },
  showInfo: { type: Boolean, default: true },
})

const profilePicture = ref(null)

const parsedContent = computed(() => {
  return props.content ? renderContent(props.content).trim() : ''
})

onMounted(() => {
  setProfilePicture(props.username?.toLowerCase(), profilePicture.value)
})
</script>

<template>
  <div
    class="message-wrapper"
    :class="{ 'showing-info': props.showInfo, 'my-message': props.isMyMessage }"
    tabindex="0"
  >
    <RouterLink :to="`/users/${props.username?.toLowerCase()}`" class="pfp-wrapper">
      <img src="@/assets/default-profile-picture.svg" class="pfp" ref="profilePicture" />
    </RouterLink>
    <div class="message-text-wrapper">
      <div class="message-information" v-if="props.showInfo">
        <RouterLink class="author-name" :to="`/users/${props.username?.toLowerCase()}`">{{
          props.displayName || props.username?.toLowerCase()
        }}</RouterLink>
        <span class="THE-DOT">•</span>
        <span class="timestamp">{{ getTimeAgo(props.timestamp) }}</span>
      </div>
      <div class="message-box" v-html="parsedContent"></div>
    </div>
  </div>
</template>

<style scoped>
.message-wrapper {
  padding: 3px 20px;
  width: 100%;
  box-sizing: border-box;
  display: flex;
  gap: 10px;
}

.my-message {
  flex-direction: row-reverse;
}

.showing-info {
  margin-top: 10px;
}

.message-wrapper:hover {
  background-color: var(--whites-selected);
}

.message-text-wrapper {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  max-width: 75%;
}

.my-message .message-text-wrapper {
  align-items: flex-end;
}

.message-box {
  border-radius: 10px;
  border-top-left-radius: 0;
  background-color: var(--whites);
  padding: 10px 14px;
  font-size: 0.9rem;
  width: fit-content;
  max-width: 100%;
  box-sizing: border-box;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.my-message .message-box {
  background-color: var(--my-message-color);
  border-top-left-radius: 10px;
  border-top-right-radius: 0;
}

.pfp {
  width: 32px;
  height: 32px;
  border: 2px solid var(--border-color);
  border-radius: 100%;
  transition: 0.1s ease-in;
}

.pfp:hover,
.pfp:focus-visible,
.pfp-wrapper:focus-visible .pfp {
  border-color: var(--primary);
  box-shadow: 0 0 5px 5px var(--selected);
}

.pfp-wrapper:focus-visible {
  outline: none;
}

.pfp-wrapper {
  flex-shrink: 0;
  pointer-events: none;
  opacity: 0;
}

.showing-info .pfp-wrapper {
  pointer-events: all;
  cursor: pointer;
  opacity: 1;
}

.message-information {
  font-size: 0.9rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
}

.author-name {
  text-decoration: none;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.author-name:hover,
.author-name:focus-visible {
  text-decoration: underline;
}

.author-name:focus-visible {
  outline: none;
  color: var(--primary);
}

.author-username,
.THE-DOT,
.timestamp {
  font-weight: 400;
  font-size: 0.7rem;
  opacity: 0.5;
  flex-shrink: 0;
}

.message-box :deep(p:first-child),
.message-box :deep(ul:first-child),
.message-box :deep(ol:first-child),
.message-box :deep(pre:first-child),
.message-box :deep(table:first-child),
.message-box :deep(blockquote:first-child) {
  margin-top: 0;
}

.message-box :deep(p:last-child),
.message-box :deep(ul:last-child),
.message-box :deep(ol:last-child),
.message-box :deep(pre:last-child),
.message-box :deep(table:last-child),
.message-box :deep(blockquote:last-child) {
  margin-bottom: 0;
}

.message-box :deep(ul),
.message-box :deep(ol) {
  padding-left: 20px;
  padding-right: 8px;
}

.message-box :deep(table) {
  display: block;
  max-width: 100%;
  overflow-x: auto;
  border-collapse: collapse;
}

.message-box :deep(th),
.message-box :deep(td) {
  padding: 6px 12px;
  text-align: left;
  vertical-align: top;
}

.message-box :deep(pre) {
  max-width: 100%;
  overflow-x: auto;
  padding: 8px 10px;
  border-radius: 6px;
  background-color: rgba(0, 0, 0, 0.06);
}

.message-box :deep(code) {
  font-family: monospace;
  font-size: 0.85em;
}

.message-box :deep(img),
.message-box :deep(video) {
  display: block;
  max-width: 100%;
  height: auto;
  border-radius: 6px;
}
</style>
