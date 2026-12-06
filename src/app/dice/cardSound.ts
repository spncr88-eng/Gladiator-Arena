export const CARD_SOUNDS = [
  {
    "id": "1",
    "label": "Card shuffle",
    "url": "/audio/card-comparison/card-shuffle-07-SBA-300020573.mp3"
  },
  {
    "id": "2",
    "label": "Card stack set down",
    "url": "/audio/card-comparison/card-stack-set-down-poker-table-SBA-300156334.mp3"
  },
  {
    "id": "3",
    "label": "Card slide / pick up",
    "url": "/audio/card-comparison/credit-card-slide-pick-up-table-SBA-300120428.mp3"
  },
  {
    "id": "4",
    "label": "Single card flip",
    "url": "/audio/card-comparison/playing-card-single-flip-over-SBA-300131503.mp3"
  },
  {
    "id": "5",
    "label": "Flip top card",
    "url": "/audio/card-comparison/playing-cards-flip-off-top-card-SBA-300149345.mp3"
  },
  {
    "id": "6",
    "label": "Poker card flip / set down",
    "url": "/audio/card-comparison/poker-card-flip-over-set-down-single-SBA-300120222.mp3"
  }
]
const key = 'arena-card-sound-comparison-v1'
// Separate comparison settings for cards.
let selected = '1', volume = 0.1
try { const saved = JSON.parse(localStorage.getItem(key) ?? '{}'); if ([...CARD_SOUNDS.map(s => s.id), 'off'].includes(saved.selected)) selected = saved.selected; if (typeof saved.volume === 'number') volume = Math.max(0, Math.min(1, saved.volume)) } catch { /* Defaults */ }
let audio: HTMLAudioElement | null = null
let loaded = ''
export function getCardSound() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}')
    if ([...CARD_SOUNDS.map(s => s.id), 'off'].includes(saved.selected)) selected = saved.selected
    if (typeof saved.volume === 'number') volume = Math.max(0, Math.min(1, saved.volume))
  } catch { /* Keep session settings. */ }
  return { selected, volume }
}
export function setCardSound(id: string, level: number) {
  audio?.pause()
  selected = id; volume = Math.max(0, Math.min(1, level))
  try { localStorage.setItem(key, JSON.stringify({selected,volume})) } catch { /* Session choice still works. */ }
  prepareCardSound()
}
export function prepareCardSound() {
  getCardSound()
  const clip = CARD_SOUNDS.find(s => s.id === selected)
  if (!clip || loaded === selected) return
  audio?.pause()
  audio = new Audio(clip.url)
  audio.preload = 'auto'
  loaded = selected
  audio.load()
}
export function playSelectedCardSound(): boolean {
  getCardSound()
  if (selected === 'off') return true
  prepareCardSound()
  if (audio) {
    audio.pause(); audio.currentTime = 0; audio.volume = volume
    const label = CARD_SOUNDS.find(s => s.id === selected)?.label
    void audio.play().then(() => window.dispatchEvent(new CustomEvent('card-sound-played', { detail: label }))).catch(() => window.dispatchEvent(new Event('card-sound-error')))
  }
  return true
}
