import { getTraySoundSettings } from './trayFlySound'

/** Spencer's vault door clip, played once when the two long edges meet. */
export const TRAY_JOIN_URL = '/audio/tray/trays-join-vault.mp3'
let joinAudio: HTMLAudioElement | null = null
let lastPlayed = -Infinity

export function prepareTrayJoinSound(): void {
  if (joinAudio || typeof Audio === 'undefined') return
  joinAudio = new Audio(TRAY_JOIN_URL)
  joinAudio.preload = 'auto'
  joinAudio.load()
}

export function playTrayJoinSound(): void {
  const volume = Math.min(1, getTraySoundSettings().landVolume * 1.25)
  const now = performance.now()
  if (volume <= 0 || now - lastPlayed < 400) return
  try {
    prepareTrayJoinSound()
    if (!joinAudio) return
    lastPlayed = now
    joinAudio.volume = volume
    joinAudio.playbackRate = 1.2
    joinAudio.currentTime = 0
    void joinAudio.play().catch(() => { /* A blocked clip stays silent. */ })
  } catch { /* Audio is optional. */ }
}
