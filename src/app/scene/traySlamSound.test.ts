import { afterEach, expect, it, vi } from 'vitest'
import { DEFAULT_TRAY_SLAM } from './traySlam'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.resetModules()
})

async function audioPreview() {
  const now = vi.spyOn(performance, 'now').mockReturnValue(1000)
  const start = vi.fn(), stop = vi.fn()
  vi.stubGlobal('fetch', async (url: string) => ({ ok: true, arrayBuffer: async () => url }))
  vi.stubGlobal('AudioContext', class {
    state = 'running'
    currentTime = 5
    decodeAudioData = async (url: string) => ({ url, duration: .69 })
    createGain = () => ({ gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() } })
    createBufferSource = () => ({
      buffer: { url: '' }, connect: () => ({ connect: vi.fn() }), stop,
      start(when: number, offset: number, duration?: number) { start(this.buffer.url, when, offset, duration) },
    })
  })
  const audio = await import('./traySlamSound')
  audio.prepareTraySlamSound()
  return { ...audio, start, stop, now }
}

it('ends the whoosh at first contact even after decoding delay, then plays the staggered landing', async () => {
  const audio = await audioPreview()
  const cancel = audio.playTraySlamSound(DEFAULT_TRAY_SLAM)
  audio.now.mockReturnValue(1040)
  await vi.waitFor(() => expect(audio.start).toHaveBeenCalledTimes(3))
  const [lead, first, second] = audio.start.mock.calls
  expect(lead[0]).toContain('slam-whoosh')
  expect(first[0]).toContain('slam-impact')
  expect(second[0]).toBe(first[0])
  expect(first[2]).toBe(0)
  expect(first[3]).toBeGreaterThan(.1)
  expect(first[3]).toBeLessThanOrEqual(second[2])
  expect(second[2]).toBeCloseTo(.160, 3)
  expect(second[3]).toBeUndefined()
  expect(lead[1] + .69 - lead[2]).toBeCloseTo(first[1], 5)
  expect(first[1] - 5).toBeCloseTo(.225, 5)
  expect(second[1] - first[1]).toBeCloseTo(.060, 5)
  cancel()
  expect(audio.stop).toHaveBeenCalledTimes(3)
})

it('skips cancelled drops and aligns the two distinct hits at zero stagger', async () => {
  const audio = await audioPreview()
  audio.playTraySlamSound(DEFAULT_TRAY_SLAM)()
  audio.playTraySlamSound({ ...DEFAULT_TRAY_SLAM, descentMs: 600, staggerMs: 0 })
  await vi.waitFor(() => expect(audio.start).toHaveBeenCalledTimes(3))
  expect(audio.start.mock.calls[0][2]).toBeCloseTo(.09, 5)
  expect(audio.start.mock.calls[1][1]).toBeCloseTo(5.6, 5)
  expect(audio.start.mock.calls[2][1]).toBe(audio.start.mock.calls[1][1])
  expect(audio.start.mock.calls[2][2]).toBeGreaterThan(audio.start.mock.calls[1][2])
})
