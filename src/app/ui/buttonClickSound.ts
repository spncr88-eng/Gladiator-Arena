/**
 * Quiet tick played whenever a game button is pressed.
 *
 * Edit BUTTON_CLICK to try a different click. `frequency` is the pitch in Hz
 * (higher is brighter), `volume` is 0–1, and `duration` is how long it lasts
 * in seconds.
 */
export const BUTTON_CLICK = {
  volume: 0.14,
  frequency: 1400,
  duration: 0.035,
}

let sharedCtx: AudioContext | null = null

function audioContext(): AudioContext {
  if (!sharedCtx) sharedCtx = new AudioContext()
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => { /* A blocked click stays silent. */ })
  }
  return sharedCtx
}

/** Soft filtered tick. Failures stay silent so a click still does its job. */
export function playButtonClickSound(): void {
  try {
    const { volume, frequency, duration } = BUTTON_CLICK
    if (volume <= 0 || duration <= 0 || frequency <= 0) return
    const ac = audioContext()
    const t = ac.currentTime
    const samples = Math.max(1, Math.floor(ac.sampleRate * duration))
    const buffer = ac.createBuffer(1, samples, ac.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < samples; i++) {
      const env = 1 - i / samples
      data[i] = (Math.random() * 2 - 1) * env * env
    }
    const src = ac.createBufferSource()
    src.buffer = buffer
    const filter = ac.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = 0.8
    const gain = ac.createGain()
    gain.gain.setValueAtTime(volume, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    src.connect(filter)
    filter.connect(gain)
    gain.connect(ac.destination)
    src.start(t)
  } catch { /* Audio is optional. */ }
}

/** The pressed button, when the event landed on one that can activate. */
export function buttonFromClick(target: EventTarget | null): HTMLButtonElement | null {
  if (!(target instanceof Element)) return null
  const button = target.closest('button')
  if (!(button instanceof HTMLButtonElement) || button.disabled) return null
  return button
}

const installed = new WeakMap<EventTarget, () => void>()

/** Play the tick for every enabled `<button>` under `root`. Safe to call twice. */
export function installButtonClickSound(root: Document | HTMLElement = document): () => void {
  const existing = installed.get(root)
  if (existing) return existing
  const onClick = (event: Event) => {
    if (buttonFromClick(event.target)) playButtonClickSound()
  }
  root.addEventListener('click', onClick, true)
  const remove = () => {
    root.removeEventListener('click', onClick, true)
    installed.delete(root)
  }
  installed.set(root, remove)
  return remove
}
