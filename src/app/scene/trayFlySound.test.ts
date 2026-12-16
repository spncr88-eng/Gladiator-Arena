/** @vitest-environment jsdom */
import { afterEach, expect, it, vi } from 'vitest'
import { COMBAT_TRAY_LANDING_MS, COMBAT_TRAY_LIFT_MS, openingCombatTrayLift } from '../../rules/combatTrayLift'
import { returnWhooshOffset, reverseAudioChannels } from './trayFlySound'
import { ATTACK_TRAY_FLIGHT_SECONDS, ATTACK_TRAY_TRAVEL_START } from './attackTrayFlight'

afterEach(() => {
  localStorage.clear()
  vi.unstubAllGlobals()
  vi.resetModules()
})

it('reverses each whoosh channel', () => {
  const left = new Float32Array([1, 2, 3])
  const right = new Float32Array([4, 5])
  reverseAudioChannels([left, right])
  expect(Array.from(left)).toEqual([3, 2, 1])
  expect(Array.from(right)).toEqual([5, 4])
})

it('trims the opening of the reversed whoosh and keeps a playable tail', () => {
  expect(returnWhooshOffset(1.93, 0)).toBe(0)
  expect(returnWhooshOffset(1.93, 0.8)).toBeCloseTo(0.8)
  expect(returnWhooshOffset(1.93, 9)).toBeCloseTo(1.9)
  expect(returnWhooshOffset(0.5, 0.8)).toBeCloseTo(0.48)
  expect(returnWhooshOffset(0, 0.4)).toBe(0)
})

it('plays each clip once at its own volume', async () => {
  const played: { src: string; volume: number }[] = []
  vi.stubGlobal('Audio', class {
    src: string
    volume = 1
    constructor(src: string) { this.src = src }
    play() { played.push({ src: this.src, volume: this.volume }); return Promise.resolve() }
  })
  const sound = await import('./trayFlySound')
  sound.setTraySoundSettings({ liftVolume: 0, flyVolume: 0 })
  sound.playTrayLiftOffSound()
  sound.playTrayFlyInSound()
  expect(played).toEqual([])
  sound.setTraySoundSettings({ liftVolume: 0.2, flyVolume: 0.45 })
  sound.playTrayLiftOffSound()
  sound.playTrayLiftOffSound()
  sound.playTrayFlyInSound()
  sound.playTrayFlyInSound()
  expect(played).toEqual([
    { src: sound.X_MOTION_CLIPS.deep, volume: 0.2 },
    { src: sound.TRAY_FLY_IN_URL, volume: 0.45 },
  ])
})

it('keeps the levels and start times, and stays inside the flight', async () => {
  const first = await import('./trayFlySound')
  expect(first.getTraySoundSettings()).toEqual(first.DEFAULT_TRAY_SOUND)
  expect(first.DEFAULT_TRAY_SOUND.flyStart).toBeCloseTo(ATTACK_TRAY_TRAVEL_START * ATTACK_TRAY_FLIGHT_SECONDS)
  first.setTraySoundSettings({ liftVolume: 4, flyVolume: -1, liftStart: 9, flyStart: 0.4 })
  vi.resetModules()
  const second = await import('./trayFlySound')
  expect(second.getTraySoundSettings()).toEqual({
    liftVolume: 1,
    flyVolume: 0,
    liftStart: ATTACK_TRAY_FLIGHT_SECONDS,
    flyStart: 0.4,
    flyBackStart: ATTACK_TRAY_TRAVEL_START * ATTACK_TRAY_FLIGHT_SECONDS,
    flyBackTrim: 0,
    landVolume: 0.4,
    landClip: 'sand',
    xVolume: 0.4,
    xClip: 'deep',
    xTrim: { deep: 0, whoosh: 0, air: 0, fire: 0, low: 0 },
  })
})

it('cycles the X whooshes and plays the selected one', async () => {
  const played: { src: string; volume: number }[] = []
  vi.stubGlobal('Audio', class {
    src: string
    volume = 1
    constructor(src: string) { this.src = src }
    play() { played.push({ src: this.src, volume: this.volume }); return Promise.resolve() }
  })
  const sound = await import('./trayFlySound')
  expect(sound.nextXMotionClip('deep')).toBe('whoosh')
  expect(sound.nextXMotionClip('whoosh')).toBe('air')
  expect(sound.nextXMotionClip('air')).toBe('fire')
  expect(sound.nextXMotionClip('fire')).toBe('low')
  expect(sound.nextXMotionClip('low')).toBe('deep')
  expect(sound.xMotionOffset('deep', 4)).toBe(4)
  expect(sound.xMotionOffset('whoosh', 5)).toBeCloseTo(0.22)
  expect(sound.xMotionOffset('low', -1)).toBe(0)
  sound.setTraySoundSettings({ xVolume: 0, xClip: 'fire' })
  sound.playTrayXSound()
  expect(played).toEqual([])
  sound.setTraySoundSettings({ xVolume: 0.5, xClip: 'fire' })
  sound.playTrayXSound()
  expect(played).toEqual([{ src: sound.X_MOTION_CLIPS.fire, volume: 0.5 }])
})

it('plays a single vertical whoosh for the pair and stops each tail before the next cue', async () => {
  let now = 1000
  vi.stubGlobal('performance', { now: () => now })
  const active = new Set<object>()
  const starts: number[] = []
  vi.stubGlobal('Audio', class {
    preservesPitch = true
    pause() { active.delete(this) }
    play() {
      active.add(this)
      starts.push(active.size)
      return Promise.resolve()
    }
  })
  const sound = await import('./trayFlySound')
  for (const cue of [
    sound.playTrayLiftOffSound,
    () => sound.playTrayXSound(COMBAT_TRAY_LANDING_MS),
    () => sound.playTrayLandSound(COMBAT_TRAY_LANDING_MS),
  ]) {
    cue()
    cue()
    now += 2100
  }
  expect(starts).toEqual([1, 1, 1])
  expect([...active]).toMatchObject([{ preservesPitch: false }])
})

it('does not restart an old trimmed whoosh when its seek finishes late', async () => {
  const pending: (() => void)[] = []
  const play = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('performance', { now: () => 1000 })
  vi.stubGlobal('Audio', class {
    readyState = 1
    play = play
    pause = vi.fn()
    addEventListener(_event: string, callback: () => void) { pending.push(callback) }
  })
  const sound = await import('./trayFlySound')
  sound.setTraySoundSettings({ xTrim: { ...sound.DEFAULT_TRAY_SOUND.xTrim, deep: 0.1 } })
  sound.playTrayLiftOffSound()
  sound.playTrayLandSound(COMBAT_TRAY_LANDING_MS)
  expect(pending).toHaveLength(2)
  pending[1]()
  pending[0]()
  expect(play).toHaveBeenCalledOnce()
})

it('matches the home and arena descent whooshes while keeping manual moves at normal speed', async () => {
  const rates: number[] = []
  vi.stubGlobal('Audio', class {
    playbackRate = 1
    pause = vi.fn()
    play() { rates.push(this.playbackRate); return Promise.resolve() }
  })
  let now = 1000
  vi.stubGlobal('performance', { now: () => now })
  const sound = await import('./trayFlySound')
  sound.playTrayLiftOffSound()
  sound.playTrayXSound(openingCombatTrayLift(true, now)!.durationMs)
  now += COMBAT_TRAY_LANDING_MS
  sound.playTrayXSound()
  sound.playTrayLandSound(COMBAT_TRAY_LANDING_MS)
  const takeoffRate = 0.825
  const landingRate = takeoffRate * COMBAT_TRAY_LIFT_MS / COMBAT_TRAY_LANDING_MS
  expect(rates).toEqual([takeoffRate, landingRate, 1, landingRate])
})

it('plays the selected X whoosh for lift off and the home landing', async () => {
  const played: { src: string; volume: number }[] = []
  vi.stubGlobal('Audio', class {
    pause = vi.fn()
    src: string
    volume = 1
    constructor(src: string) { this.src = src }
    play() { played.push({ src: this.src, volume: this.volume }); return Promise.resolve() }
  })
  const sound = await import('./trayFlySound')
  sound.setTraySoundSettings({ landVolume: 0, liftVolume: 0.2, xClip: 'air' })
  sound.playTrayLandSound()
  sound.playTrayLiftOffSound()
  expect(played).toEqual([{ src: sound.X_MOTION_CLIPS.air, volume: 0.2 }])
  sound.setTraySoundSettings({ landVolume: 0.4 })
  sound.playTrayLandSound()
  expect(played).toEqual([
    { src: sound.X_MOTION_CLIPS.air, volume: 0.2 },
    { src: sound.X_MOTION_CLIPS.air, volume: 0.4 },
  ])
})
