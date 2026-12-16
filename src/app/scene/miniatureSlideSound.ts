/** Wood scrape only. Keep pitch; fade with visual travel. */
export const MINIATURE_SLIDE_SOUND = {
  url: '/audio/movement/wood-heavy-slide-10.mp3',
  singleHexUrl: '/audio/movement/wood-heavy-slide-10.mp3',
  volume: 0.36,
  offsetSeconds: 0,
  responseSeconds: 0.025,
  releaseSeconds: 0.06,
}

let context: AudioContext | null = null
const loading = new Map<string, Promise<AudioBuffer | null>>()

function clips(hexCount: number) {
  return [
    { url: hexCount === 1 ? MINIATURE_SLIDE_SOUND.singleHexUrl : MINIATURE_SLIDE_SOUND.url,
      volume: MINIATURE_SLIDE_SOUND.volume, offset: MINIATURE_SLIDE_SOUND.offsetSeconds },
  ]
}

function loadClip(url: string): Promise<AudioBuffer | null> {
  try {
    const ac = context ??= new AudioContext()
    if (ac.state === 'suspended') void ac.resume().catch(() => {})
    const cached = loading.get(url)
    if (cached) return cached
    const request = fetch(url)
      .then(response => {
        if (!response.ok) throw new Error('Movement audio unavailable')
        return response.arrayBuffer()
      })
      .then(data => ac.decodeAudioData(data))
      .catch(() => { loading.delete(url); return null })
    loading.set(url, request)
    return request
  } catch { return Promise.resolve(null) }
}

/** Called on selection/commit to unlock and preload within the pointer gesture. */
export function prepareMiniatureSlideSound(hexCount = 2): Promise<AudioBuffer | null> {
  return Promise.all(clips(hexCount).map(clip => loadClip(clip.url))).then(buffers => buffers[0] ?? null)
}

export type MiniatureSlideVoice = { setSpeed: (fraction: number) => void; stop: () => void }

/** One voice for the whole route, canceled even if decoding finishes after arrival. */
export function startMiniatureSlideSound(hexCount = 2): MiniatureSlideVoice {
  let stopped = false
  let speed = 0
  const playing: { source: AudioBufferSourceNode; gain: GainNode; volume: number }[] = []
  const peak = (volume: number) => volume * Math.min(1, Math.max(0, speed))
  const voice: MiniatureSlideVoice = {
    setSpeed: fraction => {
      speed = fraction
      if (!stopped && context) for (const layer of playing) {
        layer.gain.gain.setTargetAtTime(peak(layer.volume), context.currentTime, MINIATURE_SLIDE_SOUND.responseSeconds)
      }
    },
    stop: () => {
      if (stopped) return
      stopped = true
      if (!context) return
      for (const layer of playing) {
        layer.gain.gain.setTargetAtTime(0, context.currentTime, MINIATURE_SLIDE_SOUND.releaseSeconds / 3)
        layer.source.stop(context.currentTime + MINIATURE_SLIDE_SOUND.releaseSeconds)
      }
    },
  }
  for (const clip of clips(hexCount)) void loadClip(clip.url).then(async buffer => {
    const ac = context
    if (stopped || !buffer || !ac) return
    if (ac.state === 'suspended') await ac.resume()
    if (stopped || ac.state !== 'running') return
    const source = ac.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const gain = ac.createGain()
    gain.gain.value = 0
    gain.gain.setTargetAtTime(peak(clip.volume), ac.currentTime, MINIATURE_SLIDE_SOUND.responseSeconds)
    source.connect(gain)
    gain.connect(ac.destination)
    source.onended = () => { source.disconnect(); gain.disconnect() }
    source.start(ac.currentTime, Math.min(clip.offset, Math.max(0, buffer.duration - 0.02)))
    playing.push({ source, gain, volume: clip.volume })
  }).catch(() => { /* Audio is optional; never interrupt movement. */ })
  return voice
}
