import { prepareDropSound, playSelectedDropSound } from './dropSound'
/** Procedural dice whoosh / clack — no external audio files. */

let sharedCtx: AudioContext | null = null

function ctx(): AudioContext {
  if (!sharedCtx) {
    sharedCtx = new AudioContext()
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => { /* Audio may be blocked; keep tabletop input responsive. */ })
  }
  return sharedCtx
}

/** Unlock during pickup so a browser can start audio before release. */
export function prepareTabletopAudio(): void {
  try { ctx(); prepareDropSound() } catch { /* Audio is optional. */ }
}

/** Wait for audio activation before scheduling the short impact. */
export function playMiniatureSetDownSound(): void {
  try {
    if (playSelectedDropSound()) return
    const ac = ctx()
    if (ac.state === 'running') playClackSound(1)
    else void ac.resume().then(() => { if (ac.state === 'running') playClackSound(1) }).catch(() => {})
  } catch { /* Unsupported audio must never interrupt placement. */ }
}

function noiseBuffer(ac: AudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ac.sampleRate * seconds)
  const buf = ac.createBuffer(1, len, ac.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1
  }
  return buf
}

/** Soft toss / air whoosh when a roll starts. */
export function playTossSound(): void {
  const ac = ctx()
  const src = ac.createBufferSource()
  src.buffer = noiseBuffer(ac, 0.25)
  const filter = ac.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 400
  filter.Q.value = 0.6
  const gain = ac.createGain()
  gain.gain.setValueAtTime(0.0001, ac.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.18, ac.currentTime + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.22)
  src.connect(filter)
  filter.connect(gain)
  gain.connect(ac.destination)
  src.start()
}

/** Hard clack when a die hits the tray (throttled by caller). */
export function playClackSound(intensity = 1): void {
  const ac = ctx()
  const t = ac.currentTime
  const src = ac.createBufferSource()
  src.buffer = noiseBuffer(ac, 0.08)
  const filter = ac.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.value = 900 + Math.random() * 600
  const gain = ac.createGain()
  const peak = 0.12 * Math.min(1.4, Math.max(0.25, intensity))
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(peak, t + 0.004)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07)

  // Soft wooden tone under the noise
  const osc = ac.createOscillator()
  osc.type = 'triangle'
  osc.frequency.value = 180 + Math.random() * 80
  const oscGain = ac.createGain()
  oscGain.gain.setValueAtTime(0.0001, t)
  oscGain.gain.exponentialRampToValueAtTime(peak * 0.35, t + 0.003)
  oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)

  src.connect(filter)
  filter.connect(gain)
  gain.connect(ac.destination)
  osc.connect(oscGain)
  oscGain.connect(ac.destination)
  src.start(t)
  osc.start(t)
  osc.stop(t + 0.06)
}
