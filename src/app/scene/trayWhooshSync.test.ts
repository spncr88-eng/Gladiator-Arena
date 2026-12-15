/** @vitest-environment jsdom */
import { afterEach, expect, it, vi } from 'vitest'
import { whooshPeakPlayback, whooshPeakSeconds } from './trayWhooshSync'
import { ATTACK_TRAY_FLIGHT_SECONDS, ATTACK_TRAY_TRAVEL_START, ATTACK_TRAY_TRAVEL_DURATION } from './attackTrayFlight'

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.resetModules()
})

it('finds the sustained swish instead of an isolated waveform spike', () => {
  const channel = new Float32Array(2000)
  channel[100] = 1
  channel.fill(0.5, 500, 520)
  expect(whooshPeakSeconds([channel], 1000)).toBeCloseTo(0.51)
})

it('keeps the audible peak on target with buildup, trimming and late decoding', () => {
  for (const peak of [0.2, 0.8, 1.4]) for (const remaining of [0.1, 0.4, 0.9]) {
    const { delay, offset } = whooshPeakPlayback(peak, remaining, 0.05)
    expect(delay + peak - offset).toBeCloseTo(remaining)
  }
})

async function delayedAudio() {
  const pending: (() => void)[] = []
  vi.stubGlobal('fetch', vi.fn(() => new Promise(resolve => {
    pending.push(() => resolve({ arrayBuffer: async () => new ArrayBuffer(0) }))
  })))
  const channel = new Float32Array(2000)
  channel.fill(0.5, 1480, 1500) // Reversed swish peaks at 0.51 seconds.
  const start = vi.fn(), stop = vi.fn()
  const context = {
    currentTime: 10.2, state: 'running', destination: {},
    decodeAudioData: async () => {
      const decoded = channel.slice()
      return { duration: 2, sampleRate: 1000, numberOfChannels: 1, getChannelData: () => decoded }
    },
    createBufferSource: () => ({ buffer: null, connect: () => ({ connect: () => {} }), start, stop }),
    createGain: () => ({ gain: { value: 1 } }),
  }
  vi.stubGlobal('AudioContext', class { constructor() { return context } })
  const now = vi.spyOn(performance, 'now').mockReturnValue(1000)
  const sound = await import('./trayFlySound')
  return { sound, now, start, stop, finish: () => pending.splice(0).forEach(finish => finish()) }
}

it('aligns the incoming swish with the forward zoom while preserving the return timing', async () => {
  const audio = await delayedAudio()
  audio.sound.prepareTrayReturnSound()
  audio.sound.prepareTrayIncomingSound()
  const incomingPeakAt = (ATTACK_TRAY_TRAVEL_START + ATTACK_TRAY_TRAVEL_DURATION / 2) * ATTACK_TRAY_FLIGHT_SECONDS
  audio.sound.playTrayIncomingSoundSynced(incomingPeakAt)
  audio.sound.playTrayReturnSoundSynced(0.9)
  audio.now.mockReturnValue(1200)
  audio.finish()
  await vi.waitFor(() => expect(audio.start).toHaveBeenCalledTimes(2))
  // The long forward buildup is trimmed; reversing a separately decoded copy
  // must retain the return peak and its already-approved deadline.
  const incoming = audio.start.mock.calls.find(([, offset]) => offset > 0)!
  const returning = audio.start.mock.calls.find(([, offset]) => offset === 0)!
  expect(incoming[0] + 1.49 - incoming[1]).toBeCloseTo(10 + incomingPeakAt)
  expect(returning[0] + 0.51 - returning[1]).toBeCloseTo(10.9)
})

it('compensates for decoding time so the return peak still coincides with peak movement speed', async () => {
  const audio = await delayedAudio()
  audio.sound.prepareTrayReturnSound()
  audio.sound.playTrayReturnSoundSynced(0.9)
  audio.now.mockReturnValue(1200)
  audio.finish()
  await vi.waitFor(() => expect(audio.start).toHaveBeenCalledOnce())
  const [when, offset] = audio.start.mock.calls[0]
  expect(when + 0.51 - offset).toBeCloseTo(10.9)
})

it('cancels queued return audio when its tray is dismissed', async () => {
  const audio = await delayedAudio()
  const cancel = audio.sound.playTrayReturnSoundSynced(0.9)
  cancel()
  audio.finish()
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(audio.start).not.toHaveBeenCalled()
})

it('does not play a delayed swish after the movement peak has passed', async () => {
  const audio = await delayedAudio()
  audio.sound.playTrayReturnSoundSynced(0.9)
  audio.now.mockReturnValue(2100)
  audio.finish()
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(audio.start).not.toHaveBeenCalled()
})
