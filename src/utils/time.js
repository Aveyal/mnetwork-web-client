function parseTimestampWithFallbackOffset(input, fallbackOffset = '+01:00') {
  if (typeof input !== 'string' || !input.trim()) return Number.NaN
  const trimmed = input.trim()

  if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed)) {
    return new Date(trimmed).getTime()
  }

  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(trimmed)) {
    return new Date(`${trimmed.replace(' ', 'T')}${fallbackOffset}`).getTime()
  }

  return new Date(trimmed).getTime()
}

export function getTimeAgo(utcString, locale = undefined) {
  const timestamp = parseTimestampWithFallbackOffset(utcString)
  if (Number.isNaN(timestamp)) return 'some time ago'

  const diffSeconds = Math.round((timestamp - Date.now()) / 1000)
  if (Math.abs(diffSeconds) < 60) return 'just now'

  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const intervals = [
    { unit: 'year', seconds: 31536000 },
    { unit: 'month', seconds: 2592000 },
    { unit: 'week', seconds: 604800 },
    { unit: 'day', seconds: 86400 },
    { unit: 'hour', seconds: 3600 },
    { unit: 'minute', seconds: 60 },
  ]

  for (const { unit, seconds } of intervals) {
    if (Math.abs(diffSeconds) >= seconds) {
      return rtf.format(Math.trunc(diffSeconds / seconds), unit)
    }
  }

  return 'just now'
}
