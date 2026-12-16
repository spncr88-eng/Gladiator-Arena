import type { TraySlamSettings } from './traySlam'

let context: AudioContext | undefined
let clips: Promise<AudioBuffer[]> | undefined
let unlocked: Promise<void> | undefined
// In slam-impact.wav the first tail goes quiet at 154 ms. The next attack starts at 160 ms.
const FIRST_HIT_END = .154
const SECOND_HIT_START = .160

/** Unlock from the preview click. Both clips are cached across replays. */
export function prepareTraySlamSound() {
  if (typeof AudioContext === 'undefined') return
  try {
    const ac = context ??= new AudioContext({ latencyHint: 'interactive' })
    unlocked = ac.state === 'suspended' ? ac.resume().catch(() => {}) : undefined
    clips ??= Promise.all(['slam-whoosh', 'slam-impact'].map(async name => {
      const response = await fetch('/audio/tray/' + name + '.wav')
      if (!response.ok) throw new Error('Slam audio unavailable')
      return ac.decodeAudioData(await response.arrayBuffer())
    })).catch(() => { clips = undefined; return [] })
  } catch { /* A silent preview is still playable. */ }
}

/** The whoosh fades out at first contact. Only the landing clip supplies the hits. */
export function playTraySlamSound({ descentMs, staggerMs }: TraySlamSettings) {
  const ac = context
  if (!ac || !clips) return () => {}
  const started = performance.now()
  let cancelled = false
  const voices: AudioBufferSourceNode[] = []
  void Promise.all([clips, unlocked]).then(([[whoosh, impact]]) => {
    if (cancelled || !whoosh || !impact || ac.state !== 'running') return
    const now = ac.currentTime
    const remaining = (descentMs - (performance.now() - started)) / 1000
    const contact = now + remaining
    const play = (buffer: AudioBuffer, when: number, volume: number, offset: number, fadeIn: number, duration?: number) => {
      const source = ac.createBufferSource(), gain = ac.createGain()
      source.buffer = buffer
      gain.gain.value = volume
      if (fadeIn > 0) {
        gain.gain.setValueAtTime(0, when)
        gain.gain.linearRampToValueAtTime(volume, when + fadeIn)
      }
      if (duration !== undefined) {
        gain.gain.setValueAtTime(volume, when + duration - .012)
        gain.gain.linearRampToValueAtTime(0, when + duration)
      }
      source.connect(gain).connect(ac.destination)
      source.onended = () => { source.disconnect(); gain.disconnect() }
      source.start(when, offset, duration)
      voices.push(source)
    }
    if (remaining > .01) play(whoosh, now, .34, Math.max(0, whoosh.duration - remaining), .008)
    const secondContact = contact + staggerMs / 1000
    if (contact >= now) play(impact, contact, .54, 0, 0, FIRST_HIT_END)
    if (secondContact >= now) play(impact, secondContact, .54, SECOND_HIT_START, .001)
  }).catch(() => { /* Audio must never interrupt the drop. */ })
  return () => {
    cancelled = true
    for (const source of voices) source.stop()
  }
}
