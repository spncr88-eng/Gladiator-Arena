export type MusicTrack = {
  id: string
  title: string
  url: string
}

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: 'blood-and-sand',
    title: 'Blood and Sand',
    url: '/audio/music/blood-and-sand.mp3',
  },
  {
    id: 'the-arenas-pulse',
    title: "The Arena's Pulse",
    url: '/audio/music/the-arenas-pulse.mp3',
  },
  {
    id: 'the-arenas-resolve',
    title: "The Arena's Resolve",
    url: '/audio/music/the-arenas-resolve.mp3',
  },
  {
    id: 'the-highland-lament',
    title: 'The Highland Lament',
    url: '/audio/music/the-highland-lament.mp3',
  },
  {
    id: 'the-unresolved-loop',
    title: 'The Unresolved Loop',
    url: '/audio/music/the-unresolved-loop.mp3',
  },
]

export const MUSIC_SETTINGS_KEY = 'gladiator-arena-music-v1'
export const DEFAULT_MUSIC_VOLUME = 0.22

export type MusicSettings = {
  enabled: boolean
  volume: number
}

/** Fisher–Yates shuffle. When reshuffling, avoid starting with the track that just finished. */
export function shuffleMusicOrder(
  trackIds: string[],
  previousLastId?: string | null,
  random: () => number = Math.random,
): string[] {
  const order = [...trackIds]
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }

  if (
    previousLastId &&
    order.length > 1 &&
    order[0] === previousLastId
  ) {
    const swapWith = 1 + Math.floor(random() * (order.length - 1))
    ;[order[0], order[swapWith]] = [order[swapWith], order[0]]
  }

  return order
}

export function readMusicSettings(): MusicSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(MUSIC_SETTINGS_KEY) ?? '{}') as Partial<MusicSettings>
    return {
      enabled: saved.enabled !== false,
      volume:
        typeof saved.volume === 'number'
          ? Math.max(0, Math.min(1, saved.volume))
          : DEFAULT_MUSIC_VOLUME,
    }
  } catch {
    return { enabled: true, volume: DEFAULT_MUSIC_VOLUME }
  }
}

export function writeMusicSettings(settings: MusicSettings) {
  try {
    localStorage.setItem(
      MUSIC_SETTINGS_KEY,
      JSON.stringify({
        enabled: settings.enabled,
        volume: Math.max(0, Math.min(1, settings.volume)),
      }),
    )
  } catch {
    /* Session preference still works. */
  }
}
