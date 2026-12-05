import * as THREE from 'three'

/** Small burgundy and gold plaques matching the approved card headers. */
export function compactBoardLabel(text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  ctx.font = 'bold 76px Georgia'
  canvas.width = Math.ceil(ctx.measureText(text).width) + 110
  canvas.height = 130
  const w = canvas.width
  ctx.beginPath()
  ctx.moveTo(28, 6); ctx.lineTo(w - 28, 6); ctx.lineTo(w - 6, 65)
  ctx.lineTo(w - 28, 124); ctx.lineTo(28, 124); ctx.lineTo(6, 65); ctx.closePath()
  const fill = ctx.createLinearGradient(0, 0, 0, 130)
  fill.addColorStop(0, '#812b25'); fill.addColorStop(.5, '#50120f'); fill.addColorStop(1, '#6b201c')
  ctx.fillStyle = fill; ctx.fill()
  ctx.strokeStyle = '#997344'; ctx.lineWidth = 5; ctx.stroke()
  ctx.font = 'bold 76px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillStyle = '#d8bd88'; ctx.fillText(text, w / 2, 68)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  return map
}
