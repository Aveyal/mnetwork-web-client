import Mention from '@tiptap/extension-mention'
import { VueNodeViewRenderer } from '@tiptap/vue-3'
import MentionTag from '../components/MentionTag.vue'

export default Mention.extend({
  addAttributes() {
    return {
      username: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-username'),
        renderHTML: (attributes) => ({
          'data-username': attributes.username,
        }),
      },

      platform: {
        default: 'user',
        parseHTML: (element) => element.getAttribute('data-platform') || 'user',
        renderHTML: (attributes) => ({
          'data-platform': attributes.platform,
        }),
      },
    }
  },

  addNodeView() {
    return VueNodeViewRenderer(MentionTag)
  },

  addKeyboardShortcuts() {
    const editor = this.editor

    const convertMention = (addSpace = false, newLine = false) => {
      const { selection } = editor.state
      const { $from, empty } = selection

      if (!empty) return false

      const textBeforeCursor = $from.parent.textBetween(0, $from.parentOffset)

      const match = textBeforeCursor.match(/(?:^|\s)(yt@|s@|@)([a-zA-Z0-9_-]+)$/i)

      if (!match) return false

      const prefix = match[1].toLowerCase()
      const username = match[2].toLowerCase()

      const platform = {
        '@': 'user',
        's@': 'scratch',
        'yt@': 'youtube',
      }[prefix]

      const from = $from.pos - match[0].length
      const to = $from.pos

      const content = [
        {
          type: 'mention',
          attrs: {
            username,
            platform,
          },
        },
      ]

      if (addSpace) {
        content.push({
          type: 'text',
          text: ' ',
        })
      }

      const chain = editor.chain().insertContentAt({ from, to }, content)

      if (newLine) {
        chain.splitBlock()
      }

      chain.run()

      return true
    }

    return {
      Space: () => convertMention(true, false),
      Enter: () => convertMention(false, true),
    }
  },
})
