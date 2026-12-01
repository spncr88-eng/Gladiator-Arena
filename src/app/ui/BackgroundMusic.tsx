import { useEffect, useRef, useState } from 'react'

/** Quiet looping arena theme (user-uploaded). Starts after first gesture. */
export function BackgroundMusic() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [on, setOn] = useState(false)

  useEffect(() => {
    const audio = new Audio('/audio/arena-theme.mp3')
    audio.loop = true
    audio.volume = 0.22
    audioRef.current = audio
    return () => {
      audio.pause()
      audioRef.current = null
    }
  }, [])

  const toggle = async () => {
    const audio = audioRef.current
    if (!audio) return
    if (on) {
      audio.pause()
      setOn(false)
      return
    }
    try {
      await audio.play()
      setOn(true)
    } catch {
      setOn(false)
    }
  }

  return (
    <button
      type="button"
      className="music-toggle"
      onClick={() => void toggle()}
      title="Arena theme"
    >
      {on ? '♪ Music on' : '♪ Music'}
    </button>
  )
}
