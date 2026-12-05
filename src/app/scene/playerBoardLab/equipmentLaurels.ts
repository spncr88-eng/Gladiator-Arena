/** Reuse the approved weapon banner ornaments without changing any equipment content. */
export function applyEquipmentLaurels(canvas: HTMLCanvasElement, weapon: HTMLImageElement, title: string) {
  const ctx = canvas.getContext('2d')!
  ctx.save()
  ctx.scale(canvas.width / 1070, canvas.height / 1470)
  // Stay inside the armor's existing gold nameplate; retain its outer frame.
  ctx.beginPath(); ctx.roundRect(88, 52, 894, 105, 40); ctx.clip()
  ctx.drawImage(weapon, 86, 57, 898, 130, 88, 52, 894, 105)
  // A letter-free burgundy patch retains the weapon banner's painted texture.
  ctx.drawImage(weapon, 267, 66, 30, 112, 255, 54, 560, 101)
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.font = 'bold 66px Georgia'
  const gold = ctx.createLinearGradient(0, 72, 0, 137)
  gold.addColorStop(0, '#fff4cf'); gold.addColorStop(0.48, '#f9dfa0'); gold.addColorStop(1, '#bd8139')
  ctx.shadowColor = '#160600'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 4
  ctx.strokeStyle = '#2e1305'; ctx.lineWidth = 5
  ctx.strokeText(title.toUpperCase(), 535, 107, 544)
  ctx.fillStyle = gold; ctx.fillText(title.toUpperCase(), 535, 107, 544)
  ctx.restore()
}
