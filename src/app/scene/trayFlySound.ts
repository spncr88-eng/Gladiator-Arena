import { COMBAT_TRAY_LIFT_MS } from '../../rules/combatTrayLift'
import { ATTACK_TRAY_FLIGHT_SECONDS, ATTACK_TRAY_TRAVEL_START } from './attackTrayFlight'
import { whooshPeakPlayback, whooshPeakSeconds } from './trayWhooshSync'

/** Low boom as the attack tray starts to lift off its board. */
export const TRAY_LIFT_OFF_URL = '/audio/tray/lift-off.mp3'

/** Whoosh once the attack tray leaves its lift and slides. The return trip plays it backwards. */
export const TRAY_FLY_IN_URL = '/audio/tray/fly-in-whoosh.mp3'

/** Two landings. The tray sound panel flips between them. */
export const TRAY_LAND_CLIPS = {
  sand: '/audio/tray/land-sand.mp3',
  hood: '/audio/tray/land-hood.mp3',
} as const

export type TrayLandClip = keyof typeof TRAY_LAND_CLIPS

/** Whooshes to try on the X key. The tray sound panel cycles this list. */
export const X_MOTION_ORDER = ['deep', 'whoosh', 'air', 'fire', 'low'] as const

export type XMotionClip = (typeof X_MOTION_ORDER)[number]

export const X_MOTION_CLIPS: Record<XMotionClip, string> = {
  deep: '/audio/tray/x-deep.mp3',
  whoosh: '/audio/tray/x-whoosh.mp3',
  air: '/audio/tray/x-air.wav',
  fire: '/audio/tray/x-fire.mp3',
  low: '/audio/tray/x-low.wav',
}

export const X_MOTION_LABELS: Record<XMotionClip, string> = {
  deep: 'Deep blow',
  whoosh: 'Whoosh',
  air: 'Air spell',
  fire: 'Fire whoosh',
  low: 'Low air',
}

export function nextXMotionClip(clip: XMotionClip): XMotionClip {
  const index = X_MOTION_ORDER.indexOf(clip)
  return X_MOTION_ORDER[(index + 1) % X_MOTION_ORDER.length] ?? 'deep'
}

/** Longest opening that can be skipped, leaving a short tail so the clip still starts. */
export const X_MOTION_TRIM_MAX: Record<XMotionClip, number> = {
  deep: 12.8,
  whoosh: 0.22,
  air: 1.55,
  fire: 2.02,
  low: 3.64,
}

export function xMotionOffset(clip: XMotionClip, trim: number): number {
  return clamp(trim, 0, X_MOTION_TRIM_MAX[clip])
}

function isXMotionClip(value: unknown): value is XMotionClip {
  return typeof value === 'string' && (X_MOTION_ORDER as readonly string[]).includes(value)
}

const STORAGE_KEY = 'arena-tray-sound-v2'

export type TraySoundSettings = {
  /** 0–1. Zero stays silent. */
  liftVolume: number
  flyVolume: number
  /** Seconds after that flight begins. */
  liftStart: number
  flyStart: number
  /** Seconds after the tray starts back toward its board. */
  flyBackStart: number
  /** Seconds skipped from the start of the reversed whoosh. */
  flyBackTrim: number
  /** 0–1. Plays when the tray lands back on its home board. */
  landVolume: number
  landClip: TrayLandClip
  /** 0–1. The whoosh tried on X, both lifting off and setting down. */
  xVolume: number
  xClip: XMotionClip
  /** Seconds skipped from the start of each X whoosh. */
  xTrim: Record<XMotionClip, number>
}

export const DEFAULT_TRAY_SOUND: TraySoundSettings = {
  liftVolume: 0.05,
  flyVolume: 0.35,
  liftStart: 0,
  flyStart: ATTACK_TRAY_TRAVEL_START * ATTACK_TRAY_FLIGHT_SECONDS,
  flyBackStart: ATTACK_TRAY_TRAVEL_START * ATTACK_TRAY_FLIGHT_SECONDS,
  flyBackTrim: 0,
  landVolume: 0.4,
  landClip: 'sand',
  xVolume: 0.4,
  xClip: 'deep',
  xTrim: { deep: 0, whoosh: 0, air: 0, fire: 0, low: 0 },
}

function sanitizeXTrim(raw: unknown): Record<XMotionClip, number> {
  const source = raw && typeof raw === 'object' ? raw as Partial<Record<XMotionClip, number>> : {}
  return {
    deep: typeof source.deep === 'number' ? xMotionOffset('deep', source.deep) : 0,
    whoosh: typeof source.whoosh === 'number' ? xMotionOffset('whoosh', source.whoosh) : 0,
    air: typeof source.air === 'number' ? xMotionOffset('air', source.air) : 0,
    fire: typeof source.fire === 'number' ? xMotionOffset('fire', source.fire) : 0,
    low: typeof source.low === 'number' ? xMotionOffset('low', source.low) : 0,
  }
}

/** The return clip is about 1.93s. This leaves a short tail so playback can still start. */
export const RETURN_WHOOSH_TRIM_MAX = 1.9

/** Skip `trim` seconds of a reversed whoosh, keeping a sliver so the clip still starts. */
export function returnWhooshOffset(duration: number, trim: number): number {
  if (!(duration > 0)) return 0
  return clamp(trim, 0, Math.max(0, Math.min(RETURN_WHOOSH_TRIM_MAX, duration - 0.02)))
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function sanitize(raw: Partial<TraySoundSettings> | null | undefined): TraySoundSettings {
  const source = raw ?? {}
  return {
    liftVolume: typeof source.liftVolume === 'number' ? clamp(source.liftVolume, 0, 1) : DEFAULT_TRAY_SOUND.liftVolume,
    flyVolume: typeof source.flyVolume === 'number' ? clamp(source.flyVolume, 0, 1) : DEFAULT_TRAY_SOUND.flyVolume,
    liftStart: typeof source.liftStart === 'number' ? clamp(source.liftStart, 0, ATTACK_TRAY_FLIGHT_SECONDS) : DEFAULT_TRAY_SOUND.liftStart,
    flyStart: typeof source.flyStart === 'number' ? clamp(source.flyStart, 0, ATTACK_TRAY_FLIGHT_SECONDS) : DEFAULT_TRAY_SOUND.flyStart,
    flyBackStart: typeof source.flyBackStart === 'number' ? clamp(source.flyBackStart, 0, ATTACK_TRAY_FLIGHT_SECONDS) : DEFAULT_TRAY_SOUND.flyBackStart,
    flyBackTrim: typeof source.flyBackTrim === 'number' ? clamp(source.flyBackTrim, 0, RETURN_WHOOSH_TRIM_MAX) : DEFAULT_TRAY_SOUND.flyBackTrim,
    landVolume: typeof source.landVolume === 'number' ? clamp(source.landVolume, 0, 1) : DEFAULT_TRAY_SOUND.landVolume,
    landClip: source.landClip === 'hood' || source.landClip === 'sand' ? source.landClip : DEFAULT_TRAY_SOUND.landClip,
    xVolume: typeof source.xVolume === 'number' ? clamp(source.xVolume, 0, 1) : DEFAULT_TRAY_SOUND.xVolume,
    xClip: isXMotionClip(source.xClip) ? source.xClip : DEFAULT_TRAY_SOUND.xClip,
    xTrim: sanitizeXTrim(source.xTrim),
  }
}

function loadSettings(): TraySoundSettings {
  try {
    return sanitize(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '') as Partial<TraySoundSettings>)
  } catch {
    return { ...DEFAULT_TRAY_SOUND }
  }
}

let settings = loadSettings()

export function getTraySoundSettings(): TraySoundSettings {
  return { ...settings }
}

export function setTraySoundSettings(patch: Partial<TraySoundSettings>): TraySoundSettings {
  settings = sanitize({ ...settings, ...patch })
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch { /* The open controls still hold the levels. */ }
  return getTraySoundSettings()
}

type TrayClipCue = { at: number; channel?: { active?: HTMLAudioElement } }

/**
 * Play one flight clip at its saved volume. A second call for that same clip
 * in the same moment is ignored so a remounted flight does not double it.
 */
function playTrayClip(url: string, volume: number, played: TrayClipCue, startAt = 0, playbackRate = 1): void {
  if (volume <= 0) return
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
  if (now - played.at < 400) return
  played.at = now
  try {
    const audio = new Audio(url)
    const { channel } = played
    if (channel) {
      // A slowed clip can outlast several tray movements. Only one vertical cue may play.
      channel.active?.pause()
      channel.active = audio
      // Let the pitch follow the speed to avoid time-stretch artifacts on short transients.
      audio.preservesPitch = false
    }
    audio.volume = volume
    audio.playbackRate = playbackRate
    const start = () => {
      // An older clip may finish seeking after the next motion has started.
      if (channel && channel.active !== audio) return
      void audio.play().catch(() => { /* A blocked clip stays silent. */ })
    }
    if (startAt <= 0) {
      start()
      return
    }
    const seek = () => {
      if (channel && channel.active !== audio) return
      const duration = audio.duration
      const at = Number.isFinite(duration) ? Math.min(startAt, Math.max(0, duration - 0.02)) : startAt
      if (at <= 0) {
        start()
        return
      }
      audio.addEventListener('seeked', start, { once: true })
      audio.currentTime = at
    }
    if (audio.readyState >= 1) seek()
    else audio.addEventListener('loadedmetadata', seek, { once: true })
  } catch { /* Audio is optional. */ }
}

const verticalWhoosh = {}
const liftOffPlayed = { at: 0, channel: verticalWhoosh }
const landPlayed = { at: 0, channel: verticalWhoosh }
const xPlayed = { at: 0, channel: verticalWhoosh }
const flyInPlayed = { at: 0 }
const flyBackPlayed = { at: 0 }

/** Reverse each channel in place. The return whoosh is the inbound clip played backwards. */
export function reverseAudioChannels(channels: Float32Array[]): void {
  for (const channel of channels) channel.reverse()
}

let audioContext: AudioContext | null = null
let reversedWhoosh: AudioBuffer | null = null
let reversedLoading: Promise<AudioBuffer | null> | null = null
let reversedPeak = 0
let incomingWhoosh: AudioBuffer | null = null
let incomingLoading: Promise<AudioBuffer | null> | null = null
let incomingPeak = 0

function trayAudioContext(): AudioContext | null {
  const Ctx = typeof AudioContext !== 'undefined' ? AudioContext : null
  if (!Ctx) return null
  if (!audioContext) audioContext = new Ctx()
  return audioContext
}

function loadReversedWhoosh(context: AudioContext): Promise<AudioBuffer | null> {
  if (reversedWhoosh) return Promise.resolve(reversedWhoosh)
  if (!reversedLoading) {
    reversedLoading = fetch(TRAY_FLY_IN_URL)
      .then((response) => response.arrayBuffer())
      .then((data) => context.decodeAudioData(data.slice(0)))
      .then((decoded) => {
        const channels = Array.from({ length: decoded.numberOfChannels }, (_, index) => decoded.getChannelData(index))
        reverseAudioChannels(channels)
        reversedPeak = whooshPeakSeconds(channels, decoded.sampleRate)
        reversedWhoosh = decoded
        return decoded
      })
      .catch(() => null)
  }
  return reversedLoading
}

function loadIncomingWhoosh(context: AudioContext): Promise<AudioBuffer | null> {
  if (incomingWhoosh) return Promise.resolve(incomingWhoosh)
  if (!incomingLoading) {
    incomingLoading = fetch(TRAY_FLY_IN_URL)
      .then(response => response.arrayBuffer())
      .then(data => context.decodeAudioData(data.slice(0)))
      .then(decoded => {
        const channels = Array.from({ length: decoded.numberOfChannels }, (_, index) => decoded.getChannelData(index))
        incomingPeak = whooshPeakSeconds(channels, decoded.sampleRate)
        incomingWhoosh = decoded
        return decoded
      })
      .catch(() => null)
  }
  return incomingLoading
}

/** Prepare the forward clip independently; the approved return stays reversed. */
export function prepareTrayIncomingSound(): void {
  const context = trayAudioContext()
  if (context) void loadIncomingWhoosh(context)
}

/** Prepare the return clip while the trays are still loading dice. No playback. */
export function prepareTrayReturnSound(): void {
  const context = trayAudioContext()
  if (context) void loadReversedWhoosh(context)
}

/** Match the return swish's audible peak to the tray's fastest movement. */
export function playTrayReturnSoundSynced(secondsUntilPeak: number): () => void {
  return playTrayWhooshSynced(secondsUntilPeak, true)
}

/** Match the incoming swish to the forward zoom after the lift finishes. */
export function playTrayIncomingSoundSynced(secondsUntilPeak: number): () => void {
  return playTrayWhooshSynced(secondsUntilPeak, false)
}

function playTrayWhooshSynced(secondsUntilPeak: number, reversed: boolean): () => void {
  let canceled = false, source: AudioBufferSourceNode | null = null
  const cancel = () => { canceled = true; source?.stop() }
  const volume = settings.flyVolume
  if (volume <= 0 || secondsUntilPeak < 0) return cancel
  const now = performance.now()
  const played = reversed ? flyBackPlayed : flyInPlayed
  if (now - played.at < 400) return cancel
  played.at = now
  const deadline = now / 1000 + secondsUntilPeak
  const context = trayAudioContext()
  if (!context) return cancel
  void (async () => {
    if (context.state === 'suspended') await context.resume()
    const buffer = await (reversed ? loadReversedWhoosh(context) : loadIncomingWhoosh(context))
    if (!buffer || canceled) return
    const remaining = deadline - performance.now() / 1000
    if (remaining < 0) return // A suspended/background tab must not play a stale swish.
    const peak = reversed ? reversedPeak : incomingPeak
    const trim = reversed ? returnWhooshOffset(buffer.duration, settings.flyBackTrim) : 0
    const playback = whooshPeakPlayback(peak, remaining, trim)
    if (playback.offset >= buffer.duration) return
    source = context.createBufferSource()
    source.buffer = buffer
    const gain = context.createGain()
    gain.gain.value = volume
    source.connect(gain).connect(context.destination)
    source.start(context.currentTime + playback.delay, playback.offset)
  })().catch(() => { /* Audio is optional. */ })
  return cancel
}

function playReversedWhoosh(volume: number): void {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
  if (now - flyBackPlayed.at < 400) return
  flyBackPlayed.at = now
  const context = trayAudioContext()
  if (!context) return
  void loadReversedWhoosh(context).then((buffer) => {
    if (!buffer) return
    if (context.state === 'suspended') void context.resume().catch(() => { /* A blocked clip stays silent. */ })
    const source = context.createBufferSource()
    source.buffer = buffer
    const gain = context.createGain()
    gain.gain.value = volume
    source.connect(gain).connect(context.destination)
    source.start(context.currentTime, returnWhooshOffset(buffer.duration, settings.flyBackTrim))
  })
}

// Keep vertical cues independent of the horizontal flight sounds.
const TRAY_ARRIVAL_WHOOSH_RATE = 0.825

/** Flight lift-off uses the selected X whoosh and that whoosh's trim. */
export function playTrayLiftOffSound(): void {
  const clip = settings.xClip
  playTrayClip(X_MOTION_CLIPS[clip], settings.liftVolume, liftOffPlayed, xMotionOffset(clip, settings.xTrim[clip] ?? 0), TRAY_ARRIVAL_WHOOSH_RATE)
}

function landingWhooshRate(durationMs?: number): number {
  return durationMs ? TRAY_ARRIVAL_WHOOSH_RATE * COMBAT_TRAY_LIFT_MS / durationMs : 1
}

/** Home landing uses the same X whoosh and trim. The inward and return whooshes stay separate. */
export function playTrayLandSound(durationMs?: number): void {
  const clip = settings.xClip
  playTrayClip(X_MOTION_CLIPS[clip], settings.landVolume, landPlayed, xMotionOffset(clip, settings.xTrim[clip] ?? 0), landingWhooshRate(durationMs))
}

/** Stretch the whoosh with the incoming descent. Manual moves and the return rise use normal speed. */
export function playTrayXSound(durationMs?: number): void {
  const clip = settings.xClip
  const playbackRate = landingWhooshRate(durationMs)
  playTrayClip(X_MOTION_CLIPS[clip], settings.xVolume, xPlayed, xMotionOffset(clip, settings.xTrim[clip] ?? 0), playbackRate)
}

/** `reversed` is the trip back to the board. The clip itself is unchanged. */
export function playTrayFlyInSound(reversed = false): void {
  if (settings.flyVolume <= 0) return
  if (reversed) {
    playReversedWhoosh(settings.flyVolume)
    return
  }
  playTrayClip(TRAY_FLY_IN_URL, settings.flyVolume, flyInPlayed)
}
