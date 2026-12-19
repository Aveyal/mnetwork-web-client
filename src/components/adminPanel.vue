<script setup>
import { ref, provide, computed } from 'vue'
import Window from './Window.vue'
import MainMenu from './adminWindows/mainMenu.vue'
import AlertMsg from './adminWindows/alertMsg.vue'

const windows = ref([])
const nextId = ref(0)

const maxZIndex = computed(() => Math.max(0, ...windows.value.map((w) => w.zIndex)))

function createWindow(options = {}) {
  const id = nextId.value++

  windows.value.push({
    id,
    title: options.title ?? 'New Window',
    x: options.x ?? 100,
    y: options.y ?? 100,
    width: options.width ?? 300,
    height: options.height ?? 400,
    component: options.component ?? null,
    props: options.props ?? {},
    zIndex: windows.value.length + 1,
  })

  focusWindow(id)

  return id
}

function closeWindow(id) {
  windows.value = windows.value.filter((w) => w.id !== id)
}

function focusWindow(id) {
  const maxZ = Math.max(0, ...windows.value.map((w) => w.zIndex))

  const win = windows.value.find((w) => w.id === id)

  if (win) {
    win.zIndex = maxZ + 1
  }
}

function alertWindow(title, content, type = 'info') {
  return createWindow({
    title,
    width: 400,
    height: 200,
    x: 120,
    y: 120,
    component: AlertMsg,
    props: {
      content,
      type,
      window: nextId.value,
    },
  })
}

provide('adminCreateWindow', createWindow)
provide('adminCloseWindow', closeWindow)
provide('adminAlert', alertWindow)
provide('adminWindowNextId', nextId)

createWindow({
  title: 'Admin panel',
  width: 600,
  height: 314,
  x: 20,
  y: 20,
  component: MainMenu,
})
</script>

<template>
  <div class="window-wrapper-wrapper">
    <Window
      v-for="win in windows"
      :key="win.id"
      :window="win"
      :focused="win.zIndex === maxZIndex"
      @close="closeWindow"
      @focus="focusWindow"
    />
  </div>
</template>

<style scoped>
.window-wrapper-wrapper {
  position: fixed;
  inset: 0;
  pointer-events: none;
}
</style>
