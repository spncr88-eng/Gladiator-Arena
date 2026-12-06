import * as THREE from 'three'
import { CATALOG } from './componentCatalog'
import type { HeroCardAsset } from './heroAssets'

export const CARD_BACK_URL = '/models/props/player-board-lab/hero/card-back-crest.png'

/** Match both the pixel dimensions and cut silhouette of each existing front.
 * Skip catalog entries whose fronts are not loaded yet (priority-sheet path).
 */
export function attachCardBacks(cards: Record<string, HeroCardAsset>, source: HTMLImageElement) {
  for (const spec of CATALOG) {
    if (!['Gladiators', 'Weapons', 'Armor', 'Reactions'].includes(spec.category)) continue
    const card = cards[spec.id]
    if (!card?.map?.image) continue
    const front = card.map.image as HTMLCanvasElement
    const canvas = document.createElement('canvas')
    canvas.width = front.width; canvas.height = front.height
    const ctx = canvas.getContext('2d')!
    const mask = front.getContext('2d')!.getImageData(0, 0, front.width, front.height)
    let left = front.width, top = front.height, right = 0, bottom = 0
    for (let y = 0; y < front.height; y++) for (let x = 0; x < front.width; x++) {
      if (mask.data[(y * front.width + x) * 4 + 3] > 25) {
        left = Math.min(left, x); right = Math.max(right, x)
        top = Math.min(top, y); bottom = Math.max(bottom, y)
      }
    }
    // Antique-gold bleed fills transparent source margins; the front defines the cut.
    ctx.fillStyle = '#b77c2e'; ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(source, left, top, right - left + 1, bottom - top + 1)
    ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(front, 0, 0)
    card.backMap = new THREE.CanvasTexture(canvas)
    card.backMap.colorSpace = THREE.SRGBColorSpace; card.backMap.anisotropy = 16
    card.backUrl = canvas.toDataURL()
  }
  return cards
}
