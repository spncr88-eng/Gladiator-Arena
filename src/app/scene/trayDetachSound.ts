import { getTraySoundSettings } from './trayFlySound'

/** Mechanical release as the joined trays begin separating for the return. */
export const TRAY_DETACH_URL = '/audio/tray/trays-detach-crate.mp3'
let detachAudio: HTMLAudioElement | null = null
let lastPlayed = -Infinity

export function prepareTrayDetachSound(): void {
  if (detachAudio || typeof Audio === 'undefined') return
  detachAudio = new Audio(TRAY_DETACH_URL)
  detachAudio.preload = 'auto'
  detachAudio.load()
}

export function playTrayDetachSound(): void {
  const volume = Math.min(1, getTraySoundSettings().landVolume * 1.25)
  const now = performance.now()
  if (volume <= 0 || now - lastPlayed < 400) return
  try {
    prepareTrayDetachSound()
    if (!detachAudio) return
    lastPlayed = now
    detachAudio.volume = volume
    detachAudio.currentTime = 0
    void detachAudio.play().catch(() => { /* A blocked clip stays silent. */ })
  } catch { /* Audio is optional. */ }
}
