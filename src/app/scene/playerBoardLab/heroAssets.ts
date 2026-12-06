import { applyStaminaBadgeColor } from './staminaBadge'
import * as THREE from 'three'
import { applyCardSilhouette } from './cardSilhouette'
import { applyEquipmentLaurels } from './equipmentLaurels'
import type { WeaponId } from './layout'
import { CATALOG, type ComponentSpec } from './componentCatalog'

export const HERO_ASSET = '/models/props/player-board-lab/hero/'
export const WEAPONS: Record<WeaponId, { title: string; sheet: number; side: number }> = {
  gladius: { title: 'Gladius', sheet: 0, side: 0 }, axe: { title: 'Battle Axe', sheet: 0, side: 1 },
  mace: { title: 'Mace', sheet: 1, side: 0 }, dagger: { title: 'Dagger', sheet: 1, side: 1 },
  greatsword: { title: 'Greatsword', sheet: 2, side: 0 }, 'war-hammer': { title: 'War Hammer', sheet: 2, side: 1 },
  spear: { title: 'Spear', sheet: 3, side: 0 }, trident: { title: 'Trident', sheet: 3, side: 1 },
}
export type HeroCardAsset = { map: THREE.CanvasTexture; url: string; title: string; sample: boolean; aspect: number; backMap?: THREE.CanvasTexture; backUrl?: string }

export type CreateComponentAssetsOptions = {
  /** Only build these component ids (board slots). Omit for full catalog. */
  onlyIds?: ReadonlySet<string>
  /** Emit PNG data URLs for the 2D inspect UI. Expensive — default false for arena mount. */
  dataUrls?: boolean
}

/** Lazily encode a card face for inspect UI; board meshes only need the CanvasTexture. */
export function ensureCardDataUrl(card: HeroCardAsset): string {
  if (card.url) return card.url
  const canvas = card.map.image as HTMLCanvasElement
  card.url = canvas.toDataURL()
  return card.url
}

/** Runtime atlas extraction only: the four original source sheets remain byte-identical. */
function atlasCard(
  source: HTMLImageElement,
  rect: readonly number[],
  title: string,
  sample = false,
  aspect?: number,
  rounded = false,
  size?: readonly [number, number],
  dataUrls = false,
): HeroCardAsset {
  const [x, y, w, h] = rect
  const canvas = document.createElement('canvas'); canvas.width = size?.[0] ?? (aspect ? 630 : w); canvas.height = size?.[1] ?? (aspect ? 880 : h)
  const ctx = canvas.getContext('2d')!
  const scale = Math.min(canvas.width / w, canvas.height / h)

  // Equipment uses one shared card size; keep the entire face without cropping rules or borders.
  if (size) ctx.drawImage(source, x, y, w, h, 0, 0, canvas.width, canvas.height)
  else ctx.drawImage(source, x, y, w, h, (canvas.width-w*scale)/2, (canvas.height-h*scale)/2, w*scale, h*scale)
  if (rounded) applyCardSilhouette(canvas)
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16
  return { map, url: dataUrls ? canvas.toDataURL() : '', title, sample, aspect: canvas.width / canvas.height }
}

/** Approved component artwork, including the compact portrait reaction set.
 * Missing sheet images are skipped so callers can load a priority subset first.
 */
export function createComponentAssets(
  sheets: Record<string, HTMLImageElement>,
  options: CreateComponentAssetsOptions = {},
): Record<string, HeroCardAsset> {
  const dataUrls = options.dataUrls === true
  const onlyIds = options.onlyIds
  return Object.fromEntries(CATALOG.filter(c => {
    if (!c.sheet || !c.rect || !sheets[c.sheet]) return false
    if (onlyIds && !onlyIds.has(c.id)) return false
    return true
  }).map(c => {
    const asset = c.category === 'Weapons'
      ? weaponCard(sheets[c.sheet!], c, dataUrls)
      : atlasCard(sheets[c.sheet!], c.rect!, c.title, false, c.category === 'Gladiators' ? 63/88 : undefined, ['Gladiators', 'Armor', 'Reactions', 'Tactics'].includes(c.category), c.category === 'Armor' ? [1070, 1470] : undefined, dataUrls)
    if (c.category === 'Gladiators') {
      const canvas = asset.map.image as HTMLCanvasElement
      applyStaminaBadgeColor(canvas, c.id, c.rect![2], c.rect![3])
      asset.map.needsUpdate = true
      if (dataUrls) asset.url = canvas.toDataURL()
    }
    if (c.category === 'Armor') {
      const laurelSource = sheets['weapon-gladius-matched']
      if (laurelSource) {
        const canvas = asset.map.image as HTMLCanvasElement
        applyEquipmentLaurels(canvas, laurelSource, c.title)
        asset.map.needsUpdate = true
        if (dataUrls) asset.url = canvas.toDataURL()
      }
    }
    return [c.id, asset]
  }))
}

/** Preserve the approved card artwork, typography, rules and hand icons intact. */
export function weaponCard(source: HTMLImageElement, spec: ComponentSpec, dataUrls = false): HeroCardAsset {
  return atlasCard(source, spec.rect!, spec.title, false, undefined, true, undefined, dataUrls)
}

export function createHeroCards(concept: HTMLImageElement, weaponSheets: HTMLImageElement[]): Record<string, HeroCardAsset> {
  const cards: Record<string, HeroCardAsset> = {}
  for (const [id, weapon] of Object.entries(WEAPONS)) {
    cards[id] = atlasCard(weaponSheets[weapon.sheet], [weapon.side ? 730 : 38, 27, 661, 1034], weapon.title)
  }
  const rects = {
    helmet: [663, 197, 139, 200], cuirass: [664, 458, 138, 199], greaves: [663, 725, 139, 188],
    shield: [488, 457, 139, 199], gladiator: [197, 267, 174, 251],
    parry: [1008, 789, 77, 101], rally: [1121, 789, 73, 101],
  }
  const names: Record<string, string> = { helmet: 'Bronze Helmet', cuirass: 'Bronze Cuirass', greaves: 'Bronze Greaves',
    shield: 'Scutum', gladiator: 'Murmillo', parry: 'Parry', rally: 'Rally' }
  for (const [id, rect] of Object.entries(rects)) cards[id] = atlasCard(concept, rect, names[id], true)
  return cards
}

/** A neutral woven material; only the physical lining is tinted per player. */
export function fabricTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!, pixels = ctx.createImageData(256, 256)
  let seed = 391
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const weave = ((x >> 2) + (y >> 2)) % 2 === 0 ? Math.cos((x % 4) * Math.PI / 3) : Math.cos((y % 4) * Math.PI / 3)
    const v = 185 + weave * 13 + (rand() - 0.5) * 22 + Math.sin(x * 0.04) * Math.cos(y * 0.07) * 4
    const i = (y * 256 + x) * 4
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = v; pixels.data[i + 3] = 255
  }
  ctx.putImageData(pixels, 0, 0)
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 16
  return map
}

export function engravingTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas'); canvas.height = 160
  const ctx = canvas.getContext('2d')!
  ctx.font = 'bold 88px Georgia'
  canvas.width = Math.ceil(ctx.measureText(text).width) + 32
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 88px Georgia'
  ctx.translate(canvas.width / 2, 80)
  // Fine lit lower edge and dark upper cut make a quiet engraved stone inscription.
  ctx.fillStyle = '#fff3cf'; ctx.fillText(text, 0, 3)
  ctx.fillStyle = '#5a3217'; ctx.fillText(text, 0, 0)
  ctx.strokeStyle = '#321b0d'; ctx.lineWidth = 0.7; ctx.strokeText(text, 0, -0.5)
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16
  return map
}

/** White dagger dice are appearance samples only; no new combat distribution is introduced. */
export function daggerFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#f5efdc'; ctx.fillRect(0, 0, 256, 256)
  ctx.save(); ctx.translate(128, 128); ctx.rotate(-0.3)
  ctx.fillStyle = '#241e18'; ctx.beginPath(); ctx.moveTo(0, -47); ctx.lineTo(12, -11); ctx.lineTo(5, 11)
  ctx.lineTo(18, 11); ctx.lineTo(18, 19); ctx.lineTo(5, 19); ctx.lineTo(5, 43)
  ctx.lineTo(-5, 43); ctx.lineTo(-5, 19); ctx.lineTo(-18, 19); ctx.lineTo(-18, 11)
  ctx.lineTo(-5, 11); ctx.lineTo(-12, -11); ctx.closePath(); ctx.fill(); ctx.restore()
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  return map
}
