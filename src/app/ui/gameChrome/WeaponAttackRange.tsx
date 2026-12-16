/** Informational flat-top hex diagram; the red hex illustrates one possible target. */
export function WeaponAttackRange({ range, targetCount }: { range: number; targetCount: number | 'line' }) {
  if (targetCount === 'line') return <div className="weapon-ability__range-panel">
    <span className="weapon-ability__summary-heading">Range</span>
    <svg className="weapon-ability__line-diagram" viewBox={`-10 -11 ${range * 17.32 + 20} 22`}
      role="img" aria-label={`Range ${range} hexes, line attack. Blue: self. Red: all enemies in the line.`}>
      {Array.from({ length: range + 1 }, (_, index) => <path key={index}
        d="M0 -10 8.66 -5 8.66 5 0 10 -8.66 5 -8.66 -5Z" transform={`translate(${index * 17.32} 0)`}
        className={`weapon-ability__range-hex weapon-ability__range-hex--${index === 0 ? 'self' : 'target'}`}/>)}
    </svg>
    <div className="weapon-ability__range-copy"><strong>{range} Hexes</strong><small>(Line Attack)</small></div>
  </div>
  const radius = Math.max(1, range)
  const hexes: { q: number; r: number }[] = []
  for (let q = -radius; q <= radius; q++) {
    for (let r = -radius; r <= radius; r++) {
      if (Math.abs(q + r) <= radius) hexes.push({ q, r })
    }
  }
  const halfWidth = radius * 15 + 12
  const halfHeight = (radius + .5) * Math.sqrt(3) * 10 + 2
  const selfOnly = range === 0
  const targetLabel = selfOnly ? 'You only' : targetCount === 1 ? 'Single Target' : `${targetCount} Targets`
  return <div className="weapon-ability__range-panel">
    <span className="weapon-ability__summary-heading">Range</span>
    <div className="weapon-ability__range-detail">
      <div className="weapon-ability__range-copy">
        <strong>{selfOnly ? 'Self' : `${range} ${range === 1 ? 'Hex' : 'Hexes'}`}</strong>
        <small>({targetLabel})</small>
      </div>
      <svg className="weapon-ability__range-diagram" viewBox={`${-halfWidth} ${-halfHeight} ${halfWidth * 2} ${halfHeight * 2}`}
        role="img" aria-label={selfOnly ? 'Range self, you only. Blue: self.' : `Range ${range} ${range === 1 ? 'hex' : 'hexes'}, ${targetLabel.toLowerCase()}. Blue: self. Red: example target.`}>
        {hexes.map(({ q, r }) => {
          const self = q === 0 && r === 0
          const target = !self && q === range && r === -range
          return <path key={`${q},${r}`} d="M10 0 5 8.66 -5 8.66 -10 0 -5 -8.66 5 -8.66Z"
            transform={`translate(${q * 15} ${(r + q / 2) * Math.sqrt(3) * 10}) scale(.92)`}
            className={`weapon-ability__range-hex${self ? ' weapon-ability__range-hex--self' : target ? ' weapon-ability__range-hex--target' : ''}`}/>
        })}
      </svg>
    </div>
  </div>
}
