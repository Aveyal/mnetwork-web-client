<script setup>
import { ref, onMounted } from 'vue'

const props = defineProps({
  href: {
    type: String,
    default: '',
  },
})

const mnetworkIframe = ref(null)

const mnetworkIframeURL = ref(`https://mnetwork-beta.maltion.com/${props.href}`)

function updateURL() {
  try {
    mnetworkIframeURL.value = mnetworkIframe.value.contentWindow.location.href
  } catch (error) {
    //
  }
}

function iframeNavigate() {
  if (!mnetworkIframe.value) return

  mnetworkIframe.value.src = mnetworkIframeURL.value
}

onMounted(() => {
  iframeNavigate()
})

console.log('Browser received href:', props.href)
</script>

<template>
  <div class="all-wrapper">
    <div class="options">
      <input type="text" v-model="mnetworkIframeURL" placeholder="Enter MNetwork URL" />
      <button @click="iframeNavigate">Go</button>
    </div>
    <div class="iframe-wrapper">
      <iframe ref="mnetworkIframe" @load="updateURL"></iframe>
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
}

.options {
  display: flex;
  gap: 4px;
}

.iframe-wrapper {
  flex-grow: 1;
  display: flex;
}

.iframe-wrapper iframe {
  flex-grow: 1;
  border: none;
}
</style>
