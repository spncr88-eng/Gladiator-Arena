import type { DicePoolEntry, OffensiveDieColor } from '../../../data'

const dieColors: Record<OffensiveDieColor, { light: string; body: string; lowerLeft: string; lowerRight: string; edge: string }> = {
  black: { light: '#646668', body: '#383a3b', lowerLeft: '#292c2d', lowerRight: '#1b1e20', edge: '#ad9e83' },
  white: { light: '#fff7e1', body: '#d4c9ae', lowerLeft: '#bcb097', lowerRight: '#9f927a', edge: '#b9ac90' },
  red: { light: '#c35a4e', body: '#982e27', lowerLeft: '#742720', lowerRight: '#531d19', edge: '#d67c60' },
  blue: { light: '#5682b0', body: '#24528b', lowerLeft: '#203d60', lowerRight: '#172b45', edge: '#7ca6cf' },
  green: { light: '#57916c', body: '#286544', lowerLeft: '#234d35', lowerRight: '#193725', edge: '#80b591' },
}

export function WeaponAttackDice({ pool, standard = true }: { pool: readonly DicePoolEntry[]; standard?: boolean }) {
  const colors = pool.flatMap(entry => Array.from({ length: entry.count }, () => entry.color))
  const description = [...new Set(colors)].map(color => `${colors.filter(value => value === color).length} ${color}`).join(', ')
  return <div className="weapon-ability__dice-pool" role="group" aria-label={`${standard ? 'Standard attack' : 'Attack'} dice: ${description || 'none'}`}>
    <span className="weapon-ability__dice-title">Attack dice</span>
    <div className="weapon-ability__dice">
      {colors.map((color, index) => {
        const palette = dieColors[color]
        return <svg key={`${color}-${index}`} className="weapon-ability__die" viewBox="0 0 64 68" role="img" aria-label={`${color} attack die`}>
          <path d="M32 3 61 34 32 65 3 34Z" fill={palette.body}/>
          <path d="M32 3 3 34 37 44Z" fill={palette.light}/>
          <path d="M3 34 32 65 37 44Z" fill={palette.lowerLeft}/>
          <path d="M61 34 32 65 37 44Z" fill={palette.lowerRight}/>
          <path d="M32 3 61 34 32 65 3 34Z" fill="none" stroke={palette.edge} strokeWidth=".8" strokeLinejoin="round"/>
        </svg>
      })}
      {!colors.length && <span>No attack dice equipped</span>}
    </div>
  </div>
}
