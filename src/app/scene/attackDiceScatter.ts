import type { FloatingTrayInterior } from '../dice/floatingTray/floatingTrayTypes'

/** Presentation randomness only: color clusters never consume the combat RNG. */
export function attackDiceScatter(colors: readonly string[], interior: FloatingTrayInterior, random = Math.random) {
  const groups = [...new Set(colors)].map(color => ({ color, count: colors.filter(value => value === color).length }))
  if (!groups.length) return []
  const roomX = interior.halfW * 2 - .9, roomZ = interior.halfD * 2 - .9
  const pitch = .5, gap = .18
  const options = Array.from({ length: Math.min(5, Math.max(...groups.map(group => group.count))) }, (_, i) => {
    const rows = i + 1
    const columns = groups.map(group => Math.ceil(group.count / rows))
    const width = (columns.reduce((a, b) => a + b, 0) - 1) * pitch + (groups.length - 1) * gap
    const depth = (rows - 1) * pitch + .12
    return { rows, columns, width, depth, fit: Math.max((width + .16) / roomX, (depth + .16) / roomZ) }
  })
  const plan = options.sort((a, b) => a.fit - b.fit)[0]
  const scale = Math.min(1, 1 / plan.fit)
  const jitter = .1 * Math.min(1, Math.max(.2, (scale - .6) / .4))
  const centerX = (random() - .5) * .08, centerZ = (random() - .5) * .08
  const byColor = new Map<string, { x: number; z: number; yaw: number }[]>()
  let left = -plan.width / 2
  groups.forEach((group, groupIndex) => {
    const columns = plan.columns[groupIndex]
    const rows = Math.min(plan.rows, group.count)
    const shiftZ = (random() - .5) * .12
    const points = Array.from({ length: group.count }, (_, i) => {
      const column = Math.floor(i / rows), row = i % rows
      return {
        x: (left + column * pitch + (random() - .5) * jitter) * scale + centerX,
        z: ((row - (rows - 1) / 2) * pitch + (column % 2 ? .06 : -.06) + shiftZ + (random() - .5) * jitter) * scale + centerZ,
        yaw: (random() - .5) * Math.PI * 2,
      }
    })
    byColor.set(group.color, points)
    left += columns * pitch + gap
  })
  return colors.map(color => byColor.get(color)!.shift()!)
}
