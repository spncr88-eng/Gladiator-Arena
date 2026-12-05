import * as THREE from 'three'
import type { CardId } from './layout'

export const LAB_ASSET = '/models/props/player-board-lab/'
export const MASTER = '/models/props/character-mat/stone-player-board.png'
export const CARD_NAMES: Record<CardId, string> = { helmet: 'Bronze Helmet', shield: 'Scutum', cuirass: 'Bronze Cuirass', weapon: 'Gladius', greaves: 'Bronze Greaves', gladiator: 'Murmillo', reaction: 'Reaction' }
export type RectPixels = readonly [number, number, number, number]
export const ICONS: Record<string, RectPixels> = {
  helmet: [434, 251, 190, 90], shield: [390, 421, 58, 98], cuirass: [486, 413, 82, 115],
  greaves: [478, 612, 101, 82],
}
export function cropTexture(source: THREE.Texture, rect: RectPixels): THREE.Texture {
  const texture = source.clone()
  const image = source.image as HTMLImageElement
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 16
  texture.repeat.set(rect[2] / image.width, rect[3] / image.height)
  texture.offset.set(rect[0] / image.width, 1 - (rect[1] + rect[3]) / image.height)
  texture.needsUpdate = true
  return texture
}
export function canvasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 16
  return map
}
export function labelTexture(text: string, theme: string, width = 1024, height = 160) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height
  const ctx = canvas.getContext('2d')!
  const colors: Record<string, string> = { red: '#701b13', blue: '#0b3b70', green: '#07533b', yellow: '#b87808', stone: '#b3834c' }
  ctx.fillStyle = colors[theme] ?? colors.red; ctx.fillRect(0, 0, width, height)
  const gradient = ctx.createLinearGradient(0, 0, 0, height)
  gradient.addColorStop(0, '#ffffff18'); gradient.addColorStop(0.45, '#ffffff00'); gradient.addColorStop(1, '#00000060')
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height)
  ctx.strokeStyle = '#d8af65'; ctx.lineWidth = 5; ctx.strokeRect(5, 5, width - 10, height - 10)
  ctx.font = `bold ${Math.min(height * 0.6, width / (text.length * 0.66))}px Georgia`
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = '#170b00'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 3
  ctx.fillStyle = theme === 'yellow' ? '#fff0c5' : '#f4d597'; ctx.fillText(text, width / 2, height / 2 + 3)
  return canvasTexture(canvas)
}

/** Lab-only sample faces: existing equipment art, readable titles, no invented rules. */
export function sampleCard(id: CardId, master: HTMLImageElement, portrait: HTMLImageElement): THREE.CanvasTexture {
  const canvas = document.createElement('canvas'); canvas.width = 700; canvas.height = 1050
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#321d0c'; ctx.fillRect(0, 0, 700, 1050)
  ctx.drawImage(master, 155, 320, 175, 350, 18, 18, 664, 1014)
  ctx.strokeStyle = '#e8b956'; ctx.lineWidth = 9; ctx.strokeRect(13, 13, 674, 1024)
  ctx.strokeStyle = '#5a3617'; ctx.lineWidth = 5; ctx.strokeRect(28, 28, 644, 994)
  ctx.fillStyle = '#63150e'; ctx.fillRect(35, 35, 630, 110)
  ctx.font = 'bold 42px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe2a0'
  ctx.fillText(CARD_NAMES[id].toUpperCase(), 350, 104)
  if (id === 'gladiator') {
    ctx.drawImage(portrait, 50, 164, 600, 652)
  } else if (ICONS[id]) {
    const r = ICONS[id]
    const scale = Math.min(540 / r[2], 520 / r[3])
    ctx.drawImage(master, ...r, 350 - r[2] * scale / 2, 450 - r[3] * scale / 2, r[2] * scale, r[3] * scale)
  } else {
    ctx.drawImage(master, 755, 777, 48, 62, 200, 250, 300, 388)
  }
  ctx.fillStyle = '#f5d6a3'; ctx.fillRect(42, 817, 616, 145)
  ctx.fillStyle = '#38210d'; ctx.font = 'bold 36px Georgia'
  ctx.fillText(id === 'gladiator' ? 'SWORD & SHIELD' : id === 'reaction' ? 'REACTION CARD' : 'ARMOR', 350, 873)
  ctx.font = '26px Georgia'; ctx.fillText('Representative layout sample', 350, 924)
  ctx.fillStyle = '#38210d'; ctx.fillRect(35, 975, 630, 42)
  ctx.font = '22px Georgia'; ctx.fillStyle = '#f5d6a3'; ctx.fillText('GLADIATOR ARENA', 350, 1004)
  return canvasTexture(canvas)
}
