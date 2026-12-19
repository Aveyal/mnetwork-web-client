import { session } from './user'

export async function playAudio(SFX) {
  if (session?.settings?.disableSFX) return
  const audio = new Audio(SFX)
  audio.currentTime = 0
  await audio.play().catch(() => {})
}
