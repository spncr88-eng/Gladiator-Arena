import * as THREE from 'three'

const cache = new Map<string, THREE.CanvasTexture>()

/**
 * Vertical parchment strip with numbers maxHealth … 0 (top → bottom).
 * One cell is shown through the dial window; UV offset scrolls the wheel.
 */
export function numberWheelTexture(maxHealth: number): THREE.CanvasTexture {
  const key = `wheel:${maxHealth}`
  const hit = cache.get(key)
  if (hit) return hit

  const cell = 128
  const count = maxHealth + 1
  const canvas = document.createElement('canvas')
  canvas.width = cell
  canvas.height = cell * count
  const ctx = canvas.getContext('2d')!

  for (let i = 0; i < count; i++) {
    const value = maxHealth - i
    const y = i * cell

    // Parchment cell
    const g = ctx.createLinearGradient(0, y, 0, y + cell)
    g.addColorStop(0, '#f0e6d0')
    g.addColorStop(0.5, '#e8dcc0')
    g.addColorStop(1, '#dccfb0')
    ctx.fillStyle = g
    ctx.fillRect(0, y, cell, cell)

    // Subtle fiber
    ctx.globalAlpha = 0.12
    ctx.strokeStyle = '#a89060'
    ctx.lineWidth = 1
    for (let n = 0; n < 5; n++) {
      ctx.beginPath()
      ctx.moveTo(8, y + 20 + n * 18)
      ctx.bezierCurveTo(40, y + 10 + n * 18, 80, y + 30 + n * 18, 120, y + 18 + n * 18)
      ctx.stroke()
    }
    ctx.globalAlpha = 1

    // Engraved number
    ctx.fillStyle = '#1a1410'
    ctx.font = `bold ${Math.floor(cell * 0.62)}px "Palatino Linotype", "Book Antiqua", Georgia, serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(value), cell / 2, y + cell / 2 + 2)

    // Soft inner shadow at cell edges (wheel groove)
    const shade = ctx.createLinearGradient(0, y, 0, y + cell)
    shade.addColorStop(0, 'rgba(0,0,0,0.18)')
    shade.addColorStop(0.12, 'rgba(0,0,0,0)')
    shade.addColorStop(0.88, 'rgba(0,0,0,0)')
    shade.addColorStop(1, 'rgba(0,0,0,0.2)')
    ctx.fillStyle = shade
    ctx.fillRect(0, y, cell, cell)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(1, 1 / count)
  tex.needsUpdate = true
  cache.set(key, tex)
  return tex
}

/** Dark red defeated plate with a large 0. */
export function defeatedPlateTexture(): THREE.CanvasTexture {
  const key = 'defeated'
  const hit = cache.get(key)
  if (hit) return hit

  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  const g = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size * 0.7)
  g.addColorStop(0, '#6a1814')
  g.addColorStop(1, '#2a0808')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)

  ctx.strokeStyle = '#4a1010'
  ctx.lineWidth = 6
  ctx.strokeRect(4, 4, size - 8, size - 8)

  ctx.fillStyle = '#f0d0c8'
  ctx.font = `bold ${Math.floor(size * 0.62)}px "Palatino Linotype", "Book Antiqua", Georgia, serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('0', size / 2, size / 2 + 2)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  cache.set(key, tex)
  return tex
}

/**
 * UV offset so `value` (0…maxHealth) is centered in the window.
 * Canvas paints maxHealth at the top of the image; with the default
 * texture flipY, v=0 is the bottom (0) and v=1 is the top (maxHealth),
 * so offset grows with the displayed value.
 */
export function wheelOffsetFor(value: number, maxHealth: number): number {
  const clamped = Math.max(0, Math.min(maxHealth, value))
  return clamped / (maxHealth + 1)
}
