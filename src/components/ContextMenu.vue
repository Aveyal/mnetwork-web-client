<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'

const props = defineProps({
  items: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['select'])

const visible = ref(false)
const position = ref({ x: 0, y: 0 })
const activeContextData = ref(null)
const menuRef = ref(null)
const isMobile = ref(false)

const updateMobile = () => {
  isMobile.value = window.matchMedia('(max-width: 768px)').matches
}

const menuStyle = computed(() => {
  if (isMobile.value) return {}

  return {
    top: `${position.value.y}px`,
    left: `${position.value.x}px`,
  }
})

const close = () => {
  visible.value = false
}

const open = async (event, data = null) => {
  close()

  const x = event?.clientX ?? event?.x ?? 0
  const y = event?.clientY ?? event?.y ?? 0

  activeContextData.value = data

  position.value = { x, y }
  visible.value = true

  await nextTick()

  const menu = menuRef.value
  if (!menu) return

  const rect = menu.getBoundingClientRect()
  if (isMobile.value) return
  const margin = 8

  let left = x
  let top = y

  if (left + rect.width > window.innerWidth - margin) {
    left = window.innerWidth - rect.width - margin
  }

  if (top + rect.height > window.innerHeight - margin) {
    top = y - rect.height
  }

  left = Math.max(margin, left)
  top = Math.max(margin, top)

  position.value = { x: left, y: top }

  await nextTick()

  if (!isMobile.value) {
    menuRef.value?.querySelector('[role="menuitem"]')?.focus()
  }
}

const handleSelect = (item) => {
  if (item.type === 'separator') return

  emit('select', {
    action: item.action,
    data: activeContextData.value,
  })

  close()
}

const handleOutsideInteraction = (event) => {
  if (!visible.value) return

  if (menuRef.value?.contains(event.target)) return

  close()
}

const handleRightClick = (event) => {
  if (!visible.value) return

  if (menuRef.value?.contains(event.target)) return

  close()
}

onMounted(() => {
  document.addEventListener('pointerdown', handleOutsideInteraction, true)

  document.addEventListener('contextmenu', handleRightClick, true)

  updateMobile()
  window.addEventListener('resize', updateMobile)
})

onUnmounted(() => {
  document.removeEventListener('pointerdown', handleOutsideInteraction, true)

  document.removeEventListener('contextmenu', handleRightClick, true)

  window.removeEventListener('resize', updateMobile)
})

defineExpose({ open, close })
</script>

<template>
  <Teleport to="body">
    <Transition name="context-backdrop">
      <div v-if="visible && isMobile" class="context-menu-backdrop" @click.self="close"></div>
    </Transition>

    <ul
      v-if="visible"
      ref="menuRef"
      class="context-menu"
      :class="{ 'mobile-menu': isMobile }"
      role="menu"
      :style="menuStyle"
      @click.stop
      @contextmenu.stop.prevent
    >
      <template v-for="(item, index) in items" :key="item.action ?? `separator-${index}`">
        <li v-if="item.type === 'separator'" class="context-menu-separator" role="separator"></li>

        <li
          v-else
          role="menuitem"
          tabindex="0"
          :class="{ danger: item.danger }"
          @click="handleSelect(item)"
          @keydown.enter="handleSelect(item)"
          @keydown.space.prevent="handleSelect(item)"
        >
          <div v-if="item.icon" :class="`ui-icon ${item.icon}`"></div>

          <span class="context-menu-label">
            {{ item.label }}
          </span>
        </li>
      </template>
    </ul>
  </Teleport>
</template>

<style scoped>
.context-menu-overlay {
  position: fixed;
  inset: 0;
  z-index: 9998;
  pointer-events: none;
}

.context-menu-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9998;

  background-color: #0008;
  backdrop-filter: blur(3px);
  -webkit-backdrop-filter: blur(3px);
}

.context-menu {
  position: fixed;
  z-index: 9999;

  background: var(--whites);
  border: 1px solid var(--border-color);
  border-radius: 10px;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);

  padding: 4px;
  min-width: 160px;
  list-style: none;
}

.context-menu li {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
  font-size: 0.9rem;
  cursor: pointer;
  color: #374151;
  border-radius: 10px;
}

.context-menu li:hover {
  background-color: var(--selected);
}

.context-menu-label {
  flex: 1;
}

.context-menu li.danger,
.context-menu li.danger .context-menu-label {
  color: #dc2626;
}

.context-menu li.danger .ui-icon {
  background-color: #dc2626;
}

.ui-icon {
  width: 16px;
  height: 16px;
}

.ui-icon.info {
  mask-image: url('@/assets/info.svg');
  -webkit-mask-image: url('@/assets/info.svg');
}

.ui-icon.copy {
  mask-image: url('@/assets/copy.svg');
  -webkit-mask-image: url('@/assets/copy.svg');
}

.ui-icon.report {
  mask-image: url('@/assets/report.svg');
  -webkit-mask-image: url('@/assets/report.svg');
}

.ui-icon.image {
  mask-image: url('@/assets/image.svg');
  -webkit-mask-image: url('@/assets/image.svg');
}

.ui-icon.open-in-new {
  mask-image: url('@/assets/open-in-new.svg');
  -webkit-mask-image: url('@/assets/open-in-new.svg');
}

.ui-icon.tab {
  mask-image: url('@/assets/tab.svg');
  -webkit-mask-image: url('@/assets/tab.svg');
}

.ui-icon.user,
.ui-icon.profile {
  mask-image: url('@/assets/profile.svg');
  -webkit-mask-image: url('@/assets/profile.svg');
}

.ui-icon.edit {
  mask-image: url('@/assets/edit.svg');
  -webkit-mask-image: url('@/assets/edit.svg');
}

.ui-icon.lock {
  mask-image: url('@/assets/lock.svg');
  -webkit-mask-image: url('@/assets/lock.svg');
}

.ui-icon.lock-open {
  mask-image: url('@/assets/lock-open.svg');
  -webkit-mask-image: url('@/assets/lock-open.svg');
}

.ui-icon.trash {
  mask-image: url('@/assets/delete.svg');
  -webkit-mask-image: url('@/assets/delete.svg');
}

.ui-icon.community,
.ui-icon.communities {
  mask-image: url('@/assets/communities.svg');
  -webkit-mask-image: url('@/assets/communities.svg');
}

.ui-icon.link {
  mask-image: url('@/assets/link.svg');
  -webkit-mask-image: url('@/assets/link.svg');
}

.context-menu-separator {
  height: 1px;
  background-color: var(--border-color);
  margin: 5px 8px;
  padding: 0 !important;
  cursor: default !important;
  border-radius: 0 !important;
  pointer-events: none;
}

.context-menu li:focus-visible {
  outline: 2px solid var(--selected);
  outline-offset: -2px;
  background-color: var(--selected);
}

.context-backdrop-enter-active,
.context-backdrop-leave-active {
  transition: opacity 0.2s ease;
}

.context-backdrop-enter-from,
.context-backdrop-leave-to {
  opacity: 0;
}

@media (max-width: 768px) {
  .context-menu.mobile-menu {
    position: fixed;

    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);

    width: calc(100% - 40px);
    max-width: 340px;
    min-width: 0;

    max-height: 75vh;
    overflow-y: auto;

    padding: 8px;
    border-radius: 16px;

    box-shadow: 0 15px 40px #0005;
    box-sizing: border-box;
  }

  .context-menu.mobile-menu li {
    min-height: 48px;
    box-sizing: border-box;

    padding: 12px 14px;
    font-size: 15px;
    border-radius: 10px;
  }

  .context-menu.mobile-menu li:hover {
    background-color: transparent;
  }

  .context-menu.mobile-menu li:active {
    background-color: var(--selected);
  }

  .context-menu.mobile-menu .context-menu-separator {
    margin: 7px 8px;
  }

  .context-menu.mobile-menu .context-menu-separator {
    min-height: 0;
    height: 1px;
    padding: 0;
    margin: 7px 8px;
    flex-shrink: 0;
  }
}
</style>
