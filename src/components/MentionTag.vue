<script setup>
import { NodeViewWrapper, nodeViewProps } from '@tiptap/vue-3'
import { RouterLink } from 'vue-router'

defineProps(nodeViewProps)
</script>

<template>
  <NodeViewWrapper as="span">
    <RouterLink
      v-if="node.attrs.platform === 'user'"
      class="mention"
      :to="`/users/${node.attrs.username?.toLowerCase()}`"
      contenteditable="false"
    >
      @{{ node.attrs.username?.toLowerCase() }}
    </RouterLink>

    <a
      v-else-if="node.attrs.platform === 'scratch'"
      class="scratch-mention"
      :href="`https://scratch.mit.edu/users/${node.attrs.username?.toLowerCase()}`"
      target="_blank"
      rel="noopener noreferrer"
      contenteditable="false"
    >
      s@{{ node.attrs.username?.toLowerCase() }}
    </a>

    <a
      v-else-if="node.attrs.platform === 'youtube'"
      class="youtube-mention"
      :href="`https://www.youtube.com/@${node.attrs.username?.toLowerCase()}`"
      target="_blank"
      rel="noopener noreferrer"
      contenteditable="false"
    >
      yt@{{ node.attrs.username?.toLowerCase() }}
    </a>
  </NodeViewWrapper>
</template>
