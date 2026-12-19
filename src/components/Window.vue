<script setup>
import { ref } from 'vue'

const props = defineProps({
  window: {
    type: Object,
    required: true,
  },
  focused: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['close', 'focus'])

const windowRef = ref(null)

let action = null

let start = {
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  posX: 0,
  posY: 0,
}

function startDrag(e) {
  if (e.button !== 0) return

  emit('focus', props.window.id)

  action = 'drag'

  start = {
    x: e.clientX,
    y: e.clientY,
    posX: props.window.x,
    posY: props.window.y,
  }

  e.currentTarget.setPointerCapture(e.pointerId)
}

function startResize(e) {
  if (e.button !== 0) return

  e.preventDefault()
  e.stopPropagation()

  emit('focus', props.window.id)

  action = 'resize'

  start = {
    x: e.clientX,
    y: e.clientY,
    width: props.window.width,
    height: props.window.height,
  }

  e.currentTarget.setPointerCapture(e.pointerId)
}

function onPointerMove(e) {
  if (!action) return

  const dx = e.clientX - start.x
  const dy = e.clientY - start.y

  if (action === 'drag') {
    const maxX = window.innerWidth - props.window.width
    const maxY = window.innerHeight - props.window.height

    props.window.x = Math.max(0, Math.min(start.posX + dx, maxX))
    props.window.y = Math.max(0, Math.min(start.posY + dy, maxY))
  }

  if (action === 'resize') {
    props.window.width = Math.max(200, start.width + dx)
    props.window.height = Math.max(150, start.height + dy)
  }
}

function stopAction() {
  action = null
}
</script>

<template>
  <div
    ref="windowRef"
    class="window"
    :class="{ focused: focused }"
    :style="{
      left: window.x + 'px',
      top: window.y + 'px',
      width: window.width + 'px',
      height: window.height + 'px',
      zIndex: window.zIndex,
    }"
    @pointerdown="emit('focus', window.id)"
  >
    <div
      class="window-title"
      @pointerdown="startDrag"
      @pointermove="onPointerMove"
      @pointerup="stopAction"
      @pointercancel="stopAction"
    >
      <p>{{ window.title }}</p>

      <button class="close-button" @pointerdown.stop @click="emit('close', window.id)">
        <div class="ui-icon close"></div>
      </button>
    </div>

    <div class="window-content">
      <div class="icontent">
        <component :is="window.component" v-bind="window.props" />
      </div>
    </div>

    <div
      class="resize-handle"
      @pointerdown="startResize"
      @pointermove="onPointerMove"
      @pointerup="stopAction"
      @pointercancel="stopAction"
    ></div>
  </div>
</template>

<style scoped>
.window {
  position: absolute;
  background-color: var(--body-color);
  border-top-left-radius: 8px;
  border-top-right-radius: 8px;
  border: 1px solid var(--border-color);
  box-shadow: 0 0 2px 2px #0001;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  pointer-events: auto;
  box-sizing: border-box;
  user-select: none;
  opacity: 0.6;
  transition: opacity 0.1s ease;
}

.window-title {
  background-color: var(--whites);
  height: 24px;
  min-height: 24px;
  border-bottom: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 4px;
  cursor: grab;
  user-select: none;
  touch-action: none;
}

.window-title:active {
  cursor: grabbing;
}

.window-title p {
  font-size: 14px;
  text-transform: uppercase;
  letter-spacing: 1px;
  text-shadow: 0 0 3px #8884;
  font-weight: 300;
  pointer-events: none;
}

.close-button {
  cursor: pointer;
  border: none;
  background: none;
  box-shadow: none;
  font-size: 18px;
  margin-right: 0;
  padding: 0;
}

.window-content {
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 0;
}

.icontent {
  flex-grow: 1;
  margin: 10px;
  display: flex;
  flex-direction: column;
  overflow: auto;
}

.resize-handle {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 16px;
  height: 16px;
  cursor: nwse-resize;
  touch-action: none;
}

.resize-handle::after {
  content: '';
  position: absolute;
  right: 4px;
  bottom: 4px;
  width: 7px;
  height: 7px;
  border-right: 2px solid var(--border-color);
  border-bottom: 2px solid var(--border-color);
}

.window.focused {
  opacity: 1;
}
</style>
