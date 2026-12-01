import { useEffect, useRef, useState } from 'react'
import type { DieColor, FaceSymbol } from '../../data'
import { FACE_LABELS } from '../../data'
import { renderFacePreview } from '../dice/materials/faceTexture'
import {
  ensureFinesseGlyphs,
  whenFinesseGlyphsReady,
} from '../dice/symbols/glyphImages'

const BLUE_FACES: FaceSymbol[] = [
  'hit',
  'precision',
  'poise',
  'critical',
  'hitPoise',
]

const COMPARE: { color: DieColor; symbol: FaceSymbol; label: string }[] = [
  { color: 'red', symbol: 'hit', label: 'Red Hit' },
  { color: 'blue', symbol: 'hit', label: 'Blue Hit' },
  { color: 'red', symbol: 'critical', label: 'Red Crit' },
  { color: 'blue', symbol: 'critical', label: 'Blue Crit' },
  { color: 'blue', symbol: 'precision', label: 'Precision' },
  { color: 'blue', symbol: 'poise', label: 'Poise' },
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

/** Side-by-side sheet of blue Finesse faces + red/blue cohesion check. */
export function DiceFacePreview() {
  return (
    <aside className="panel face-preview-panel">
      <h2>Blue face preview</h2>
      <p className="muted tiny">
        Same texture pipeline as the 3D dice · compare to reference art
      </p>
      <div className="face-preview-row">
        {BLUE_FACES.map((symbol) => (
          <FaceCell
            key={symbol}
            color="blue"
            symbol={symbol}
            caption={FACE_LABELS[symbol]}
          />
        ))}
      </div>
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
