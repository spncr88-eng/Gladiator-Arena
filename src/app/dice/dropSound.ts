export const DROP_SOUNDS = [
  {
    "id": "cinder",
    "label": "Cinder block",
    "url": "/audio/drop-comparison/cinder.mp3"
  },
  {
    "id": "key",
    "label": "Light key click",
    "url": "/audio/drop-comparison/key.mp3"
  },
  {
    "id": "plastic",
    "label": "Small plastic hit",
    "url": "/audio/drop-comparison/plastic.mp3"
  },
  {
    "id": "pin",
    "label": "Push pin / corkboard",
    "url": "/audio/drop-comparison/pin.mp3"
  },
  {
    "id": "brush",
    "label": "Toothbrush on counter",
    "url": "/audio/drop-comparison/brush.mp3"
  },
  {
    "id": "wood2",
    "label": "Wood tap 2",
    "url": "/audio/drop-comparison/wood2.mp3"
  },
  {
    "id": "wood3",
    "label": "Wood tap 3",
    "url": "/audio/drop-comparison/wood3.mp3"
  },
  {
    "id": "wood4",
    "label": "Wood tap 4",
    "url": "/audio/drop-comparison/wood4.mp3"
  }
]
const key = 'arena-drop-sound-comparison-v1'
// Spencer's approved drop sound: option 3 at 10% volume.
let selected = 'plastic', volume = 0.1
try { const saved = JSON.parse(localStorage.getItem(key) ?? '{}'); if ([...DROP_SOUNDS.map(s => s.id), 'original', 'off'].includes(saved.selected)) selected = saved.selected; if (typeof saved.volume === 'number') volume = Math.max(0, Math.min(1, saved.volume)) } catch { /* Defaults */ }
let audio: HTMLAudioElement | null = null
let loaded = ''
export function getDropSound() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}')
    if ([...DROP_SOUNDS.map(s => s.id), 'original', 'off'].includes(saved.selected)) selected = saved.selected
    if (typeof saved.volume === 'number') volume = Math.max(0, Math.min(1, saved.volume))
  } catch { /* Keep session settings. */ }
  return { selected, volume }
}
export function setDropSound(id: string, level: number) {
  audio?.pause()
  selected = id; volume = Math.max(0, Math.min(1, level))
  try { localStorage.setItem(key, JSON.stringify({selected,volume})) } catch { /* Session choice still works. */ }
  prepareDropSound()
}
export function prepareDropSound() {
  getDropSound()
  const clip = DROP_SOUNDS.find(s => s.id === selected)
  if (!clip || loaded === selected) return
  audio?.pause()
  audio = new Audio(clip.url)
  audio.preload = 'auto'
  loaded = selected
  audio.load()
}
export function playSelectedDropSound(): boolean {
  getDropSound()
  if (selected === 'original') return false
  if (selected === 'off') return true
  prepareDropSound()
  if (audio) {
    audio.pause(); audio.currentTime = 0; audio.volume = volume
    const label = DROP_SOUNDS.find(s => s.id === selected)?.label
    void audio.play().then(() => window.dispatchEvent(new CustomEvent('drop-sound-played', { detail: label }))).catch(() => window.dispatchEvent(new Event('drop-sound-error')))
  }
  return true
}
