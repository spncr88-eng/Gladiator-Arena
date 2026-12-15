import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })

it('preloads actual dice recordings, plays one at contact, and fades it on cancellation', async () => {
  const source = { buffer: null, playbackRate: { value: 1 }, connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(), onended: null }
  const gain = { gain: { value: 0, setTargetAtTime: vi.fn() }, connect: vi.fn(), disconnect: vi.fn() }
  const ac = { state: 'running', currentTime: 3, destination: {}, decodeAudioData: vi.fn(async () => ({ duration: .6 })), createBufferSource: () => source, createGain: () => gain }
  vi.stubGlobal('AudioContext', class { constructor() { return ac } })
  const fetch = vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }))
  vi.stubGlobal('fetch', fetch)
  const sound = await import('./attackDiceLoadingSound')
  await sound.prepareAttackDiceLoadingSound()
  await sound.prepareAttackDiceLoadingSound()
  expect(fetch.mock.calls).toEqual([['/audio/dice/dice-roll-1.ogg'], ['/audio/dice/dice-roll-2.ogg'],
    ['/audio/dice/slot-return-winch.mp3'], ['/audio/dice/slot-return-lever.mp3']])
  expect(source.start).not.toHaveBeenCalled()
  sound.playAttackDiceLoadingSound('roll')
  expect(source.buffer).toEqual({ duration: .6 })
  expect(source.start).toHaveBeenCalledOnce()
  sound.playAttackDiceLoadingSound('stop')
  expect(gain.gain.setTargetAtTime).toHaveBeenCalledWith(0, 3, .012)
  expect(source.stop).toHaveBeenCalledWith(3.05)
})

it('lets the two slam trays start and finish their rolls independently', async () => {
  const stops = [vi.fn(), vi.fn()]
  let next = 0
  vi.stubGlobal('AudioContext', class {
    state = 'running'
    currentTime = 1
    decodeAudioData() { return {} }
    createBufferSource() { return { playbackRate: {}, connect: vi.fn(), start: vi.fn(), stop: stops[next++] } }
    createGain() { return { gain: { setTargetAtTime: vi.fn() }, connect: vi.fn() } }
  })
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })))
  const sound = await import('./attackDiceLoadingSound')
  await sound.prepareAttackDiceLoadingSound()
  const first = sound.createDiceLoadingSound(), second = sound.createDiceLoadingSound()
  first('roll')
  second('roll')
  expect(stops[0]).not.toHaveBeenCalled()
  first('stop')
  expect(stops[0]).toHaveBeenCalledOnce()
  expect(stops[1]).not.toHaveBeenCalled()
  second('stop')
  expect(stops[1]).toHaveBeenCalledOnce()
})

it('keeps loading usable if audio is unsupported', async () => {
  vi.stubGlobal('AudioContext', class { constructor() { throw new Error('Audio unavailable') } })
  const sound = await import('./attackDiceLoadingSound')
  await expect(sound.prepareAttackDiceLoadingSound()).resolves.toBeUndefined()
  expect(() => sound.playAttackDiceLoadingSound('roll')).not.toThrow()
})

it('alternates the socket clips and fades their tails just after the final landing', async () => {
  const voices: { buffer: unknown; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }[] = []
  const fades: ReturnType<typeof vi.fn>[] = []
  let decoded = 0
  const ac = { state: 'running', currentTime: 3, destination: {},
    decodeAudioData: vi.fn(async () => ({ clip: decoded++ })),
    createBufferSource: () => {
      const source = { buffer: null, connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(), onended: null }
      voices.push(source); return source
    },
    createGain: () => {
      const fade = vi.fn(); fades.push(fade)
      return { gain: { value: 0, setTargetAtTime: fade }, connect: vi.fn(), disconnect: vi.fn() }
    },
  }
  vi.stubGlobal('AudioContext', class { constructor() { return ac } })
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })))
  const sound = await import('./attackDiceLoadingSound')
  await sound.prepareAttackDiceLoadingSound()
  sound.playAttackDiceLoadingSound('slot', 0)
  sound.playAttackDiceLoadingSound('slot', 1)
  expect(voices.map(voice => voice.buffer)).toEqual([{ clip: 2 }, { clip: 3 }])
  expect(voices.every(voice => voice.start.mock.calls.length === 1)).toBe(true)
  expect(voices.every(voice => voice.stop.mock.calls.length === 0)).toBe(true)
  sound.playAttackDiceLoadingSound('slot', 2)
  expect(voices[2].buffer).toEqual({ clip: 2 })
  expect(voices[0].stop).toHaveBeenCalledWith(3.05)
  sound.playAttackDiceLoadingSound('stop') // Loading cleanup must not chop the socket sounds.
  expect(voices[1].stop).not.toHaveBeenCalled()
  expect(voices[2].stop).not.toHaveBeenCalled()
  sound.playAttackDiceLoadingSound('slotsDone')
  expect(fades[1]).toHaveBeenCalledWith(0, 3.1, .015)
  expect(fades[2]).toHaveBeenCalledWith(0, 3.1, .015)
  expect(voices[1].stop).toHaveBeenCalledWith(3.18)
  expect(voices[2].stop).toHaveBeenCalledWith(3.18)
  sound.playAttackDiceLoadingSound('slotsDone')
  expect(voices[1].stop).toHaveBeenCalledOnce()
  expect(voices[2].stop).toHaveBeenCalledOnce()
  sound.playAttackDiceLoadingSound('slot', 0)
  expect(voices[3].stop).not.toHaveBeenCalled() // The old fade cannot stop a new return.
})
