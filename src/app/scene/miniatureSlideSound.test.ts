import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })

function audioMock() {
  const makeSource = () => ({ buffer: null, loop: false, connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(), onended: null })
  const makeGain = () => ({ gain: { value: 0, setTargetAtTime: vi.fn() }, connect: vi.fn(), disconnect: vi.fn() })
  const sources: ReturnType<typeof makeSource>[] = []
  const gains: ReturnType<typeof makeGain>[] = []
  const ac = { state: 'running', currentTime: 4, destination: {},
    decodeAudioData: vi.fn(async () => ({ duration: 6 })),
    createBufferSource: vi.fn(() => { const source = makeSource(); sources.push(source); return source }),
    createGain: () => { const gain = makeGain(); gains.push(gain); return gain } }
  vi.stubGlobal('AudioContext', class { constructor() { return ac } })
  const fetch = vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }))
  vi.stubGlobal('fetch', fetch)
  return { ac, sources, gains, fetch }
}

it('loads only the wood scrape, follows slide speed, and fades once on arrival', async () => {
  const { sources, gains, fetch } = audioMock()
  const sound = await import('./miniatureSlideSound')
  await sound.prepareMiniatureSlideSound()
  await sound.prepareMiniatureSlideSound()
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(fetch).toHaveBeenCalledWith('/audio/movement/wood-heavy-slide-10.mp3')
  expect(sources).toHaveLength(0)
  const voice = sound.startMiniatureSlideSound()
  voice.setSpeed(0.5)
  await Promise.resolve()
  expect(sources).toHaveLength(1)
  for (const source of sources) {
    expect(source.start).toHaveBeenCalledExactlyOnceWith(4, 0)
    expect(source.loop).toBe(true)
  }
  expect(gains[0].gain.setTargetAtTime).toHaveBeenLastCalledWith(0.18, 4, 0.025)
  voice.setSpeed(1)
  expect(gains[0].gain.setTargetAtTime).toHaveBeenLastCalledWith(0.36, 4, 0.025)
  voice.stop()
  voice.stop()
  for (const gain of gains) expect(gain.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 4, 0.02)
  for (const source of sources) expect(source.stop).toHaveBeenCalledExactlyOnceWith(4.06)
})

it('never starts a stale scrape if the move ends while audio is loading', async () => {
  const { ac, sources } = audioMock()
  const finishes: ((buffer: { duration: number }) => void)[] = []
  ac.decodeAudioData.mockImplementation(() => new Promise(resolve => { finishes.push(resolve) }))
  const sound = await import('./miniatureSlideSound')
  const voice = sound.startMiniatureSlideSound()
  const ready = sound.prepareMiniatureSlideSound()
  voice.stop()
  await vi.waitFor(() => expect(finishes).toHaveLength(1))
  for (const finish of finishes) finish({ duration: 6 })
  await ready
  await Promise.resolve()
  expect(sources).toHaveLength(0)
})

it('uses the cached wood recording for one-hex and longer journeys', async () => {
  const { ac, sources, fetch } = audioMock()
  const wood = { duration: 6 }
  ac.decodeAudioData.mockResolvedValue(wood)
  const sound = await import('./miniatureSlideSound')
  await sound.prepareMiniatureSlideSound(1)
  await sound.prepareMiniatureSlideSound(3)
  const short = sound.startMiniatureSlideSound(1)
  await Promise.resolve()
  expect(sources.map(source => source.buffer)).toEqual([wood])
  short.stop()
  const long = sound.startMiniatureSlideSound(2)
  await Promise.resolve()
  expect(sources.map(source => source.buffer)).toEqual([wood, wood])
  long.stop()
  expect(fetch.mock.calls).toEqual([
    ['/audio/movement/wood-heavy-slide-10.mp3'],
  ])
})

it('retries after a failed load', async () => {
  const { sources, fetch } = audioMock()
  fetch.mockResolvedValueOnce({ ok: false, arrayBuffer: async () => new ArrayBuffer(0) })
    .mockResolvedValue({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })
  const sound = await import('./miniatureSlideSound')
  await expect(sound.prepareMiniatureSlideSound()).resolves.toBeNull()
  await sound.prepareMiniatureSlideSound()
  const voice = sound.startMiniatureSlideSound()
  await Promise.resolve()
  expect(sources).toHaveLength(1)
  expect(sources[0].start).toHaveBeenCalledOnce()
  voice.stop()
})

it('keeps movement usable when audio is unavailable', async () => {
  vi.stubGlobal('AudioContext', class { constructor() { throw new Error('No audio') } })
  const sound = await import('./miniatureSlideSound')
  await expect(sound.prepareMiniatureSlideSound()).resolves.toBeNull()
  const voice = sound.startMiniatureSlideSound()
  expect(() => { voice.setSpeed(1); voice.stop() }).not.toThrow()
})
