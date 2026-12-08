import { useEffect, useRef, useState } from 'react'
import {
  MUSIC_TRACKS,
  readMusicSettings,
  shuffleMusicOrder,
  writeMusicSettings,
  type MusicSettings,
} from './backgroundMusic'

function trackById(id: string) {
  return MUSIC_TRACKS.find((track) => track.id === id) ?? MUSIC_TRACKS[0]
}

/** Shuffled playlist of arena music. Keeps playing until the player turns it off. */
export function BackgroundMusic() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const orderRef = useRef<string[]>([])
  const indexRef = useRef(0)
  const [settings, setSettings] = useState<MusicSettings>(readMusicSettings)
  const settingsRef = useRef(settings)
  const [trackTitle, setTrackTitle] = useState('')
  const [blocked, setBlocked] = useState(false)

  useEffect(() => {
    settingsRef.current = settings
  }, [settings])

  const persist = (next: MusicSettings) => {
    writeMusicSettings(next)
    setSettings(next)
  }

  const ensureOrder = (previousLastId?: string | null) => {
    if (orderRef.current.length === 0) {
      orderRef.current = shuffleMusicOrder(
        MUSIC_TRACKS.map((track) => track.id),
        previousLastId,
      )
      indexRef.current = 0
    }
  }

  const loadCurrentTrack = () => {
    const audio = audioRef.current
    if (!audio) return null
    ensureOrder()
    const id = orderRef.current[indexRef.current] ?? MUSIC_TRACKS[0].id
    const track = trackById(id)
    if (!audio.src.endsWith(track.url)) {
      audio.src = track.url
    }
    audio.volume = settingsRef.current.volume
    setTrackTitle(track.title)
    return track
  }

  const playCurrent = async () => {
    const audio = audioRef.current
    if (!audio || !settingsRef.current.enabled) return
    loadCurrentTrack()
    try {
      await audio.play()
      setBlocked(false)
    } catch {
      setBlocked(true)
    }
  }

  const advance = () => {
    ensureOrder()
    const finishedId = orderRef.current[indexRef.current]
    indexRef.current += 1
    if (indexRef.current >= orderRef.current.length) {
      orderRef.current = shuffleMusicOrder(
        MUSIC_TRACKS.map((track) => track.id),
        finishedId,
      )
      indexRef.current = 0
    }
  }

  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'auto'
    audioRef.current = audio

    const onEnded = () => {
      if (!settingsRef.current.enabled) return
      advance()
      void playCurrent()
    }
    audio.addEventListener('ended', onEnded)

    if (settingsRef.current.enabled) {
      void playCurrent()
    }

    const unlock = () => {
      if (!settingsRef.current.enabled) return
      if (!audio.paused) return
      void playCurrent()
    }
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)

    return () => {
      audio.removeEventListener('ended', onEnded)
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
      audio.pause()
      audioRef.current = null
    }
    // Mount once; playback state is driven through refs + explicit controls.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toggleEnabled = async () => {
    const audio = audioRef.current
    if (!audio) return
    if (settings.enabled) {
      audio.pause()
      persist({ ...settings, enabled: false })
      setBlocked(false)
      return
    }
    persist({ ...settings, enabled: true })
    await playCurrent()
  }

  const changeVolume = (volume: number) => {
    const next = { ...settings, volume }
    persist(next)
    if (audioRef.current) audioRef.current.volume = volume
  }

  return (
    <details className="music-controls">
      <summary className="music-toggle">
        {settings.enabled ? (blocked ? '♪ Music (click to start)' : '♪ Music on') : '♪ Music off'}
      </summary>
      <div className="music-controls-panel panel">
        <button type="button" className="reset-link" onClick={() => void toggleEnabled()}>
          {settings.enabled ? 'Turn music off' : 'Turn music on'}
        </button>
        <label className="music-volume">
          Volume · {Math.round(settings.volume * 100)}%
          <input
            aria-label="Music volume"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.volume}
            onChange={(event) => changeVolume(Number(event.target.value))}
          />
        </label>
        {trackTitle && settings.enabled && (
          <p className="music-now-playing" role="status">
            Now playing: {trackTitle}
          </p>
        )}
        {blocked && settings.enabled && (
          <p className="music-hint" role="status">
            Browser blocked autoplay — click anywhere or Turn music on.
          </p>
        )}
      </div>
    </details>
  )
}
