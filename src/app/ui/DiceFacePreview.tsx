import { useEffect, useRef, useState } from 'react'
import type { DieColor, FaceSymbol } from '../../data'
import { FACE_LABELS } from '../../data'
import { renderFacePreview } from '../dice/materials/faceTexture'
import {
  ensureFinesseGlyphs,
  whenFinesseGlyphsReady,
} from '../dice/symbols/glyphImages'

const BLUE_FACES: FaceSymbol[] = [
  'recover',
  'precision',
  'kick',
  'sand',
  'instinct',
]

const BLACK_FACES: FaceSymbol[] = ['blank', 'hit', 'critical']

const GREEN_FACES: FaceSymbol[] = [
  'reroll',
  'lock',
  'commit',
  'special',
  'wild',
]

const BRONZE_FACES: FaceSymbol[] = ['blank', 'shield']
const SILVER_FACES: FaceSymbol[] = ['blank', 'shield']
const GOLD_FACES: FaceSymbol[] = ['blank', 'shield', 'doubleShield']

const COMPARE: { color: DieColor; symbol: FaceSymbol; label: string }[] = [
  { color: 'red', symbol: 'hit', label: 'Red Hit' },
  { color: 'black', symbol: 'hit', label: 'Black Hit' },
  { color: 'blue', symbol: 'kick', label: 'Blue Kick' },
  { color: 'green', symbol: 'special', label: 'Green Special' },
  { color: 'bronze', symbol: 'shield', label: 'Bronze Shield' },
  { color: 'silver', symbol: 'shield', label: 'Silver Shield' },
  { color: 'gold', symbol: 'doubleShield', label: 'Gold ×2 Shield' },
  { color: 'green', symbol: 'lock', label: 'Green Lock' },
]

function FaceCell({
  color,
  symbol,
  caption,
  size = 256,
}: {
  color: DieColor
  symbol: FaceSymbol
  caption: string
  size?: number
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [glyphGen, setGlyphGen] = useState(0)
  useEffect(() => {
    void ensureFinesseGlyphs()
    return whenFinesseGlyphsReady(() => setGlyphGen((g) => g + 1))
  }, [])
  useEffect(() => {
    const host = ref.current
    if (!host) return
    const rendered = renderFacePreview(color, symbol, size)
    const ctx = host.getContext('2d')!
    host.width = size
    host.height = size
    ctx.clearRect(0, 0, size, size)
    ctx.drawImage(rendered, 0, 0)
  }, [color, symbol, size, glyphGen])

  return (
    <div className="face-preview-cell">
      <canvas ref={ref} width={size} height={size} />
      <div className="face-preview-caption">{caption}</div>
    </div>
  )
}

function FaceRow({
  title,
  color,
  faces,
}: {
  title: string
  color: DieColor
  faces: FaceSymbol[]
}) {
  return (
    <>
      <h3 className="face-preview-sub">{title}</h3>
      <div className="face-preview-row">
        {faces.map((symbol) => (
          <FaceCell
            key={`${color}-${symbol}`}
            color={color}
            symbol={symbol}
            caption={FACE_LABELS[symbol]}
          />
        ))}
      </div>
    </>
  )
}

/** Side-by-side sheet of all seven die colors. */
export function DiceFacePreview() {
  return (
    <aside className="panel face-preview-panel">
      <h2>Face preview</h2>
      <p className="muted tiny">
        Same texture pipeline as the 3D dice · seven-type set
      </p>

      <FaceRow title="Blue Finesse" color="blue" faces={BLUE_FACES} />
      <FaceRow title="Black Martial" color="black" faces={BLACK_FACES} />
      <FaceRow title="Green Mastery" color="green" faces={GREEN_FACES} />
      <FaceRow title="Bronze Armor" color="bronze" faces={BRONZE_FACES} />
      <FaceRow title="Silver Armor" color="silver" faces={SILVER_FACES} />
      <FaceRow title="Gold Armor" color="gold" faces={GOLD_FACES} />

      <h3 className="face-preview-sub">Set cohesion</h3>
      <div className="face-preview-row">
        {COMPARE.map((c) => (
          <FaceCell
            key={`${c.color}-${c.symbol}-${c.label}`}
            color={c.color}
            symbol={c.symbol}
            caption={c.label}
            size={200}
          />
        ))}
      </div>
    </aside>
  )
}
