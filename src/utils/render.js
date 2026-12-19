import { marked } from 'marked'
import DOMPurify from 'dompurify'

const ALLOWED_EMBED =
  /^https:\/\/(www\.youtube\.com\/embed\/[a-zA-Z0-9_-]{11}|player\.vimeo\.com\/video\/\d+)$/

function escapeHTML(text) {
  return text.toString().replace(/[&<>'"]/g, function (char) {
    switch (char) {
      case '&':
        return '&amp;'
      case '<':
        return '&lt;'
      case '>':
        return '&gt;'
      case "'":
        return '&#39;'
      case '"':
        return '&quot;'
      default:
        return char
    }
  })
}

function unsanitizeHTML(text) {
  const textarea = document.createElement('textarea')
  textarea.innerHTML = text

  return textarea.value
}

function isDangerousUrl(href) {
  if (!href) return false

  const normalized = href
    .replace(/&#x([0-9a-f]+);?/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);?/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/[\u0000-\u0020\u007F-\u009F]/g, '')
    .toLowerCase()

  return /^(javascript|vbscript|data):/.test(normalized)
}

marked.use({
  gfm: true,
  breaks: true,
  walkTokens(token) {
    if ((token.type === 'link' || token.type === 'image') && isDangerousUrl(token.href)) {
      token.href = '#'
    }
  },
})

marked.use({
  extensions: [
    {
      name: 'highlight',
      level: 'inline',
      start(src) {
        return src.indexOf('==')
      },
      tokenizer(src) {
        const rule = /^==([^=\n]+)==/
        const match = rule.exec(src)
        if (match) {
          return {
            type: 'highlight',
            raw: match[0],
            text: match[1],
          }
        }
      },
      renderer(token) {
        return `<mark>${escapeHTML(token.text)}</mark>`
      },
    },
    {
      name: 'smallText',
      level: 'block',
      start(src) {
        return src.match(/(?:^|\n)-#/)?.index
      },
      tokenizer(src) {
        const rule = /^-#\s*([^\n]+)(?:\n|$)/
        const match = rule.exec(src)
        if (match) {
          return {
            type: 'smallText',
            raw: match[0],
            text: match[1],
          }
        }
      },
      renderer(token) {
        return `<small>${escapeHTML(token.text)}</small>\n`
      },
    },
    {
      name: 'scratchMention',
      level: 'inline',
      start(src) {
        return src.indexOf('s@')
      },
      tokenizer(src) {
        const rule = /^(?:^|[^a-zA-Z0-9_-])s@([a-zA-Z0-9_-]+)/
        const match = rule.exec(src)
        if (match) {
          return {
            type: 'scratchMention',
            raw: match[0],
            username: match[1],
          }
        }
      },
      renderer(token) {
        return `<a href="https://scratch.mit.edu/users/${token.username}" target="_blank" class="scratch-mention">s@${token.username}</a>`
      },
    },
    {
      name: 'youtubeMention',
      level: 'inline',
      start(src) {
        return src.indexOf('yt@')
      },
      tokenizer(src) {
        const rule = /^(?:^|[^a-zA-Z0-9_-])yt@([a-zA-Z0-9_-]+)/
        const match = rule.exec(src)
        if (match) {
          return {
            type: 'youtubeMention',
            raw: match[0],
            username: match[1],
          }
        }
      },
      renderer(token) {
        return `<a href="https://youtube.com/@${token.username}" target="_blank" class="youtube-mention">yt@${token.username}</a>`
      },
    },
    {
      name: 'mention',
      level: 'inline',
      start(src) {
        return src.indexOf('@')
      },
      tokenizer(src) {
        const rule = /^(?:^|[^a-zA-Z0-9_-])@([a-zA-Z0-9_-]+)/
        const match = rule.exec(src)
        if (match) {
          return {
            type: 'mention',
            raw: match[0],
            username: match[1],
          }
        }
      },
      renderer(token) {
        return `<a href="/users/${token.username}" class="mention">@${token.username}</a>`
      },
    },
    {
      name: 'youtubeEmbed',
      level: 'inline',
      start(src) {
        return src.indexOf('http')
      },
      tokenizer(src) {
        const rule =
          /^(https?:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11}))(?![a-zA-Z0-9_-])/
        const match = rule.exec(src)
        if (match) {
          return {
            type: 'youtubeEmbed',
            raw: match[0],
            videoId: match[2],
          }
        }
      },
      renderer(token) {
        return `<div class="youtube-embed-wrapper embed-wrapper"><iframe src="https://www.youtube.com/embed/${token.videoId}" title="YouTube video" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`
      },
    },
    {
      name: 'vimeoEmbed',
      level: 'inline',
      start(src) {
        return src.indexOf('http')
      },
      tokenizer(src) {
        const rule =
          /^(https?:\/\/(?:www\.)?(?:vimeo\.com\/|player\.vimeo\.com\/video\/)(\d+))(?![a-zA-Z0-9_-])/
        const match = rule.exec(src)
        if (match) {
          return {
            type: 'vimeoEmbed',
            raw: match[0],
            videoId: match[2],
          }
        }
      },
      renderer(token) {
        return `<div class="vimeo-embed-wrapper embed-wrapper"><iframe src="https://player.vimeo.com/video/${token.videoId}" title="Vimeo video" frameborder="0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div>`
      },
    },
  ],
})

DOMPurify.addHook('uponSanitizeElement', (node, data) => {
  if (data.tagName === 'iframe') {
    const src = node.getAttribute('src') || ''
    if (!ALLOWED_EMBED.test(src)) node.remove()
  }
})

export function renderContent(content) {
  if (!content) return ''

  const html = marked.parse(escapeHTML(content))
  const sanitized = DOMPurify.sanitize(html, {
    ADD_TAGS: ['iframe'],
    ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'target'],
  })

  return sanitized.replace(/(<pre\b[^>]*>)([\s\S]*?)(<\/pre>)/gi, (_, before, code, after) => {
    return before + unsanitizeHTML(code) + after
  })
}
