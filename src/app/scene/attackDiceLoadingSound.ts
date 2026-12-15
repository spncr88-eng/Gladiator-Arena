import type { AttackDiceSound } from './attackDiceLoading'

const clips = ['/audio/dice/dice-roll-1.ogg', '/audio/dice/dice-roll-2.ogg',
  '/audio/dice/slot-return-winch.mp3', '/audio/dice/slot-return-lever.mp3']
let context: AudioContext | null = null
let loading: Promise<void> | null = null
let buffers: (AudioBuffer | null)[] = []
type RollChannel = { active: { source: AudioBufferSourceNode; gain: GainNode } | null }
const slotVoices: { source: AudioBufferSourceNode; gain: GainNode }[] = []

/** Unlock on the Attack click and decode while the dice are still in the air. */
export function prepareAttackDiceLoadingSound(): Promise<void> {
  try {
    const ac = context ??= new AudioContext()
    if (ac.state === 'suspended') void ac.resume().catch(() => {})
    return loading ??= Promise.all(clips.map(async url => {
      const response = await fetch(url)
      if (!response.ok) throw new Error('Dice audio unavailable')
      return ac.decodeAudioData(await response.arrayBuffer())
    }).map(request => request.catch(() => null))).then(decoded => {
      buffers = decoded
      if (decoded.some(buffer => !buffer)) loading = null
    })
  } catch { return Promise.resolve() }
}

/** Staggered trays can finish independently without cutting off one another's rolls. */
export function createDiceLoadingSound(): AttackDiceSound {
  const channel: RollChannel = { active: null }
  return (kind, slotIndex) => play(channel, kind, slotIndex)
}

export const playAttackDiceLoadingSound = createDiceLoadingSound()

/** Rolling on tray contact; alternate the supplied mechanical clips on socket contact. */
function play(channel: RollChannel, kind: Parameters<AttackDiceSound>[0], slotIndex = 0) {
  try {
    const ac = context
    if (!ac) return
    if (kind === 'slotsDone') {
      // Let the final socket contact speak for a beat, then fade every remaining
      // mechanical tail. Audio-clock scheduling survives the tray's unmount.
      for (const voice of slotVoices.splice(0)) {
        voice.gain.gain.setTargetAtTime(0, ac.currentTime + .1, .015)
        voice.source.stop(ac.currentTime + .18)
      }
      return
    }
    if (kind === 'slot') {
      if (ac.state !== 'running') return
      const buffer = buffers[2 + slotIndex % 2] ?? buffers[2] ?? buffers[3]
      if (!buffer) return
      // Keep both voices audible without stacking a full recording for every die.
      if (slotVoices.length >= 2) {
        const oldest = slotVoices.shift()!
        oldest.gain.gain.setTargetAtTime(0, ac.currentTime, .012)
        oldest.source.stop(ac.currentTime + .05)
      }
      const source = ac.createBufferSource(), gain = ac.createGain()
      source.buffer = buffer
      gain.gain.value = .4
      source.connect(gain); gain.connect(ac.destination)
      const voice = { source, gain }
      slotVoices.push(voice)
      source.onended = () => {
        const index = slotVoices.indexOf(voice)
        if (index >= 0) slotVoices.splice(index, 1)
        source.disconnect(); gain.disconnect()
      }
      source.start()
      return
    }
    if (channel.active) {
      const previous = channel.active
      channel.active = null
      previous.gain.gain.setTargetAtTime(0, ac.currentTime, .012)
      previous.source.stop(ac.currentTime + .05)
    }
    const rolls = buffers.slice(0, 2).filter((buffer): buffer is AudioBuffer => buffer !== null)
    if (kind === 'stop' || ac.state !== 'running' || !rolls.length) return
    const source = ac.createBufferSource(), gain = ac.createGain()
    source.buffer = rolls[Math.floor(Math.random() * rolls.length)]
    source.playbackRate.value = .94 + Math.random() * .1
    gain.gain.value = .55
    source.connect(gain); gain.connect(ac.destination)
    const playing = { source, gain }
    channel.active = playing
    source.onended = () => {
      if (channel.active === playing) channel.active = null
      source.disconnect(); gain.disconnect()
    }
    source.start()
  } catch { /* Audio is optional. */ }
}
