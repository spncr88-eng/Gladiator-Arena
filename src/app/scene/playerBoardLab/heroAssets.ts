import * as THREE from 'three'
import type { WeaponId } from './layout'
import { CATALOG, type ComponentSpec } from './componentCatalog'

export const HERO_ASSET = '/models/props/player-board-lab/hero/'
export const WEAPONS: Record<WeaponId, { title: string; sheet: number; side: number }> = {
  gladius: { title: 'Gladius', sheet: 0, side: 0 }, axe: { title: 'Battle Axe', sheet: 0, side: 1 },
  mace: { title: 'Mace', sheet: 1, side: 0 }, dagger: { title: 'Dagger', sheet: 1, side: 1 },
  greatsword: { title: 'Greatsword', sheet: 2, side: 0 }, 'war-hammer': { title: 'War Hammer', sheet: 2, side: 1 },
  spear: { title: 'Spear', sheet: 3, side: 0 }, trident: { title: 'Trident', sheet: 3, side: 1 },
}
export type HeroCardAsset = { map: THREE.CanvasTexture; url: string; title: string; sample: boolean; aspect: number }

/** Runtime atlas extraction only: the four original source sheets remain byte-identical. */
function atlasCard(source: HTMLImageElement, rect: readonly number[], title: string, sample = false, aspect?: number): HeroCardAsset {
  const [x, y, w, h] = rect
  const canvas = document.createElement('canvas'); canvas.width = aspect ? 630 : w; canvas.height = aspect ? 880 : h
  const ctx = canvas.getContext('2d')!
  const scale = Math.min(canvas.width / w, canvas.height / h)
  if (aspect) { ctx.fillStyle = '#17120d'; ctx.fillRect(0, 0, canvas.width, canvas.height) }
  ctx.drawImage(source, x, y, w, h, (canvas.width-w*scale)/2, (canvas.height-h*scale)/2, w*scale, h*scale)
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16
  return { map, url: canvas.toDataURL(), title, sample, aspect: canvas.width / canvas.height }
}

/** Exact atlas artwork, with typeset portrait reaction cards adapted from the reference rows. */
export function createComponentAssets(sheets: Record<string, HTMLImageElement>): Record<string, HeroCardAsset> {
  return Object.fromEntries(CATALOG.filter(c => c.sheet && c.rect).map(c => [c.id,
    c.category === 'Reactions' ? reactionCard(sheets.reactions, c) : c.category === 'Weapons' ? weaponCard(sheets[c.sheet!], c) : atlasCard(sheets[c.sheet!], c.rect!, c.title, false, c.category === 'Gladiators' ? 63/88 : undefined)]))
}

/** Approved artwork; typeset rules from the unchanged catalog, never generated copy. */
export function weaponCard(source: HTMLImageElement, spec: ComponentSpec): HeroCardAsset {
  const canvas = document.createElement('canvas'); canvas.width = 620; canvas.height = 852
  const ctx = canvas.getContext('2d')!
  const [x,y,w,h] = spec.rect!
  ctx.drawImage(source,x,y,w,h,0,0,620,852)
  // Clean parchment sampled from the approved sheet, inside the existing rule panel.
  // Keep the title, ability icon, dice profiles and ornamental frame untouched.
  const dagger = spec.id === 'dagger'
  const row = Math.floor(y / 450)
  const panelTop = [588, 540, 550][row]
  ctx.drawImage(source,145,1260,175,40,38,panelTop,542,764-panelTop)
  const [ability, ...rule] = spec.text[1].split(' — ')
  if (!dagger) {
    ctx.drawImage(source,x+26,y+[300,274,278][row],52,48,50,panelTop+4,72,66)
    ctx.font = 'bold 34px Georgia'; ctx.fillStyle = '#531b0e'; ctx.textBaseline = 'top'
    ctx.fillText(ability.toUpperCase(),146,panelTop+6,414)
  }
  const left = dagger ? 48 : 146, top = dagger ? panelTop+4 : panelTop+48
  const width = dagger ? 520 : 418, height = 760-top
  const description = rule.join(' — ')
  let lines: string[] = [], size = 30
  for (; size >= 20; size--) {
    ctx.font = `italic bold ${size}px Georgia`
    lines = []; let line = ''
    for (const word of description.split(' ')) {
      const next = line ? `${line} ${word}` : word
      if (line && ctx.measureText(next).width > width-8) { lines.push(line); line = word } else line = next
    }
    if (line) lines.push(line)
    if (lines.length * size * 1.12 <= height) break
  }
  ctx.fillStyle = '#29170b'; ctx.textBaseline = 'top'
  lines.forEach((line,i) => ctx.fillText(line,left+3,top+i*size*1.12))
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16
  return {map,url:canvas.toDataURL(),title:spec.title,sample:false,aspect:620/852}
}

function reactionCard(source: HTMLImageElement, spec: ComponentSpec): HeroCardAsset {
  const canvas = document.createElement('canvas'); canvas.width = 492; canvas.height = 756
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ad8140'; ctx.fillRect(0,0,492,756)
  ctx.drawImage(source, 510, 273, 215, 304, 9,9,474,738)
  ctx.fillStyle = '#ead4ad'; ctx.fillRect(16,100,460,597)
  for (let i=0;i<14000;i++) { ctx.fillStyle=i%2?'#845b2920':'#fff7dc25'; ctx.fillRect(17+(i*137)%458,101+(i*331)%595,2,2) }
  ctx.fillStyle = '#641d18'; ctx.fillRect(16,16,460,88)
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffe2a5'
  ctx.font = 'bold 32px Georgia'; ctx.fillText(spec.title.toUpperCase(),246,63,424)
  const [x,y] = spec.rect!
  ctx.drawImage(source,x+10,y+5,101,98,141,143,210,204)
  ctx.fillStyle = '#69251c'; ctx.fillRect(38,375,416,59)
  ctx.font = 'bold 28px Georgia'; ctx.fillStyle = '#ffe8be'; ctx.fillText(spec.text[0],246,405)
  ctx.font = '28px Georgia'; ctx.fillStyle = '#332318'
  const words = spec.text[1].split(' '); let line = '', row = 481
  for (const word of words) {
    const next = `${line} ${word}`.trim()
    if (ctx.measureText(next).width > 368) { ctx.fillText(line,246,row); row += 38; line = word } else line = next
  }
  ctx.fillText(line,246,row)
  ctx.font = '19px Georgia'; ctx.fillStyle = '#7a4928'; ctx.fillText('REACTION',246,666)
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16
  return { map,url:canvas.toDataURL(),title:spec.title,sample:false,aspect:492/756 }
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
