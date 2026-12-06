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
let context: AudioContext | null = null
let source: AudioBufferSourceNode | null = null
let request = 0
const buffers = new Map<string, AudioBuffer>()
const loading = new Map<string, Promise<AudioBuffer>>()
const failed = () => window.dispatchEvent(new Event('card-sound-error'))
function load(id: string, ac: AudioContext): Promise<AudioBuffer> {
  const ready = buffers.get(id)
  if (ready) return Promise.resolve(ready)
  let pending = loading.get(id)
  if (!pending) {
    const clip = CARD_SOUNDS.find(s=>s.id===id)!
    pending = fetch(clip.url).then(response=>{
      if(!response.ok)throw new Error('Card audio unavailable')
      return response.arrayBuffer()
    }).then(data=>ac.decodeAudioData(data)).then(buffer=>{buffers.set(id,buffer);return buffer})
      .catch(error=>{loading.delete(id);throw error})
    loading.set(id,pending)
  }
  return pending
}
export function getCardSound() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}')
    if ([...CARD_SOUNDS.map(s => s.id), 'off'].includes(saved.selected)) selected = saved.selected
    if (typeof saved.volume === 'number') volume = Math.max(0, Math.min(1, saved.volume))
  } catch { /* Keep session settings. */ }
  return { selected, volume }
}
export function setCardSound(id: string, level: number) {
  request++; source?.stop(); source=null
  selected = id; volume = Math.max(0, Math.min(1, level))
  try { localStorage.setItem(key, JSON.stringify({selected,volume})) } catch { /* Session choice still works. */ }
  prepareCardSound()
}
export function prepareCardSound() {
  getCardSound()
  try {
    const ac = context ??= new AudioContext({latencyHint:'interactive'})
    if(ac.state==='suspended')void ac.resume().catch(()=>{})
    // Decode ahead of the gesture; releasing a card never has to seek an MP3.
    for(const clip of CARD_SOUNDS)void load(clip.id,ac).catch(()=>{})
  } catch { /* Sound must not interrupt dragging. */ }
}
export const CARD_ACTION_SOUNDS = { flip: '4', drop: '2', equip: '3' } as const
export function playCardActionSound(action: keyof typeof CARD_ACTION_SOUNDS): boolean {
  return playSelectedCardSound(CARD_ACTION_SOUNDS[action])
}
export function playSelectedCardSound(clipId = selected): boolean {
  if (selected === 'off') return true
  try {
    const ac = context ??= new AudioContext({latencyHint:'interactive'})
    const id=clipId, level=volume, ticket=++request
    const play = (buffer: AudioBuffer) => {
      if(ticket!==request)return
      source?.stop()
      const next=ac.createBufferSource(),gain=ac.createGain()
      next.buffer=buffer;gain.gain.value=level
      next.connect(gain);gain.connect(ac.destination);source=next
      next.onended=()=>{next.disconnect();gain.disconnect();if(source===next)source=null}
      next.start()
      window.dispatchEvent(new CustomEvent('card-sound-played',{detail:CARD_SOUNDS.find(s=>s.id===id)?.label}))
    }
    const ready=buffers.get(id)
    if(ready&&ac.state==='running')play(ready)
    else void Promise.all([load(id,ac),ac.resume()]).then(([buffer])=>play(buffer)).catch(failed)
  } catch { failed() }
  return true
}
