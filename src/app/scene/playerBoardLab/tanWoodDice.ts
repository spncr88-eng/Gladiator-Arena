import * as THREE from 'three'

export const TAN_WOOD_VARIANTS = [
  { name: 'Matte black', color: '#11100f', base: [17, 16, 15], grain: 0, roughness: .78 },
  { name: 'Warm oak', color: '#ab753f', base: [171, 117, 63], grain: .34, roughness: .55 },
  { name: 'Dark walnut', color: '#49301e', base: [73, 48, 30], grain: .42, roughness: .48 },
  { name: 'Charcoal wood', color: '#302e29', base: [48, 46, 41], grain: .38, roughness: .65 },
  { name: 'Aged bronze', color: '#59351d', base: [89, 53, 29], grain: .3, roughness: .6 },
  { name: 'Smoked bronze', color: '#37271c', base: [55, 39, 28], grain: .2, roughness: .46 },
  { name: 'Burnished bronze', color: '#703b20', base: [112, 59, 32], grain: .22, roughness: .34 },
  { name: 'Hammered lorica', color: '#686052', base: [104, 96, 82], grain: .5, roughness: .7 },
  { name: 'Campaign iron', color: '#51483c', base: [81, 72, 60], grain: .55, roughness: .78 },
  { name: 'Oiled forge iron', color: '#383a35', base: [56, 58, 53], grain: .3, roughness: .43 },
  { name: 'Ash-forged iron', color: '#77756b', base: [119, 117, 107], grain: .32, roughness: .72 },
  { name: 'Bronze-bound iron', color: '#333632', base: [51, 54, 50], grain: .35, roughness: .52 },
  { name: 'Red oxide iron', color: '#573b2e', base: [87, 59, 46], grain: .55, roughness: .8 },
  { name: 'Quenched iron', color: '#35434b', base: [53, 67, 75], grain: .24, roughness: .4 },
  { name: 'Worn armory iron', color: '#615d51', base: [97, 93, 81], grain: .28, roughness: .48 },
  { name: 'Ivory-inlaid iron', color: '#292c29', base: [41, 44, 41], grain: .4, roughness: .64 },
  { name: 'Brushed pewter', color: '#757a78', base: [117, 122, 120], grain: .18, roughness: .48 },
  { name: 'Pale forge ash', color: '#969082', base: [150, 144, 130], grain: .23, roughness: .78 },
  { name: 'Hematite red', color: '#77483e', base: [119, 72, 62], grain: .3, roughness: .65 },
  { name: 'Storm slate', color: '#506674', base: [80, 102, 116], grain: .22, roughness: .58 },
  { name: 'Olive patina', color: '#6b7055', base: [107, 112, 85], grain: .38, roughness: .74 },
  { name: 'Smoked umber', color: '#726052', base: [114, 96, 82], grain: .27, roughness: .52 },
  { name: 'Brushed iron gray', color: '#727272', base: [114, 114, 114], grain: .16, roughness: .4 },
  { name: 'Satin gunmetal', color: '#4b4d4e', base: [75, 77, 78], grain: .12, roughness: .35 },
  { name: 'Graphite iron', color: '#363738', base: [54, 55, 56], grain: .24, roughness: .6 },
  { name: 'Blackened iron', color: '#222323', base: [34, 35, 35], grain: .28, roughness: .7 },
  { name: 'Polished black iron', color: '#151616', base: [21, 22, 22], grain: .06, roughness: .26 },
  { name: 'Hammered charcoal', color: '#454545', base: [69, 69, 69], grain: .38, roughness: .65 },
  { name: 'Blackened steel', color: '#20252a', base: [32, 37, 42], grain: .14, roughness: .62 },
  { name: 'Satin graphite steel', color: '#383e44', base: [56, 62, 68], grain: .12, roughness: .46 },
  { name: 'Brushed gunmetal steel', color: '#555f69', base: [85, 95, 105], grain: .28, roughness: .38 },
  { name: 'Blued steel', color: '#27394c', base: [39, 57, 76], grain: .1, roughness: .32 },
  { name: 'Smoked polished steel', color: '#45494f', base: [69, 73, 79], grain: .05, roughness: .23 },
  { name: 'Forged tungsten steel', color: '#66635d', base: [102, 99, 93], grain: .35, roughness: .53 },
  { name: 'Deep satin graphite', color: '#2c3238', base: [44, 50, 56], grain: .12, roughness: .46 },
  { name: 'Neutral satin graphite', color: '#414243', base: [65, 66, 67], grain: .1, roughness: .48 },
  { name: 'Silken gunmetal', color: '#48515a', base: [72, 81, 90], grain: .16, roughness: .42 },
  { name: 'Dark brushed gunmetal', color: '#3e4852', base: [62, 72, 82], grain: .28, roughness: .38 },
  { name: 'Neutral brushed steel', color: '#5c5e60', base: [92, 94, 96], grain: .25, roughness: .4 },
  { name: 'Fine brushed slate', color: '#606b76', base: [96, 107, 118], grain: .18, roughness: .34 },
] as const
export const STEEL_FINISH_METALNESS: Record<number, number> = {28: .2, 29: .35, 30: .65, 31: .55, 32: .8, 33: .5, 34: .35, 35: .35, 36: .45, 37: .65, 38: .6, 39: .65}
export const APPROVED_ARMOR_FINISHES: Record<string, number> = { wood: 2, bronze: 4, iron: 26, steel: 38 }
export const ARMOR_FINISH_STUDIES: Record<string, readonly number[]> = { wood: [2, 3], bronze: [4], iron: [26], steel: [38] }
export const APPROVED_IRON_SHIELD = [.37, .38, .36] as const
export const IRON_FINISH_NOTES: Record<number, string> = {
  10: 'Ash-gray forged body · dark iron shield',
  11: 'Soot-dark iron · antique bronze shield',
  12: 'Earthy oxide patina · dark gunmetal shield',
  13: 'Cool quenched iron · warm pewter shield',
  14: 'Worn warm-gray iron · polished iron shield',
  15: 'Dark hammered iron · aged ivory shield inlay',
  16: 'Cool medium gray · fine brushed finish',
  17: 'Pale warm gray · soft matte texture',
  18: 'Deep mineral red · mottled oxide finish',
  19: 'Muted blue-gray · satin forged texture',
  20: 'Dusty olive-gray · weathered patina',
  21: 'Warm smoky brown · subtle tool marks',
  22: 'Neutral medium gray · fine brushed metal',
  23: 'Dark gray metal · smooth satin finish',
  24: 'Deep graphite gray · fine forged grain',
  25: 'Soft iron black · subtle worn texture',
  26: 'Near-black metal · polished highlights',
  27: 'Charcoal gray · shallow hammer marks',
}

// Named presets remain available independently of the current preview selection.
export const SAVED_WOOD_DICE = { darkWalnut: 2, charcoal: 3 } as const
const surfaceCache = new Map<string, { map: THREE.CanvasTexture; bump: THREE.CanvasTexture }>()

/** Sample the actual printed Armor icon, retaining its wood, outline and highlights.
 * The clipping contour removes the surrounding parchment without redrawing the icon.
 */
export function tanWoodSurface(source: HTMLImageElement, face: string, variant: number, seed: number, tier = 'wood') {
  const key = `${source.src}:${tier}:${face}:${variant}:${seed}`
  const cached = surfaceCache.get(key)
  if (cached) return { map: cached.map.clone(), bump: cached.bump.clone() }
  const finish = TAN_WOOD_VARIANTS[variant]
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512
  const height = document.createElement('canvas'); height.width = height.height = 512
  const ctx = canvas.getContext('2d')!, hc = height.getContext('2d')!
  const pixels = ctx.createImageData(512, 512), relief = hc.createImageData(512, 512)
  const hash = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + seed) * 43758.5453; return v - Math.floor(v) }
  const noise = (x: number, y: number) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy)
    return (hash(ix, iy) * (1-u) + hash(ix+1, iy) * u) * (1-v)
      + (hash(ix, iy+1) * (1-u) + hash(ix+1, iy+1) * u) * v
  }
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const i = (y * 512 + x) * 4
    const flow = x + (noise(x * .012, y * .006) - .5) * 22
    const broad = noise(flow * .045, y * .004) - .5
    const strands = noise(flow * .5, y * .013) - .5
    const pores = Math.pow(noise(flow * .8, y * .04), 8)
    const woodFiber = broad * 1.1 + strands * .45 - pores * .5 + (hash(x, y) - .5) * .1
    const mottling = noise(x * .035, y * .035) - .5
    const fine = hash(x, y) - .5
    const fiber = variant === 27 || variant === 33 ? (noise(x * .12, y * .12) - .5) * 1.2 + fine * .1
      : variant >= 22 ? (noise(x * .004, y * .9) - .5) * .6 + mottling * .25 + fine * .08
      : variant < 4 ? woodFiber : variant === 5 ? mottling * .25 + fine * .08
      : variant === 6 ? Math.sin(x * .018 + y * .024 + noise(x * .007, y * .009) * 6) * .24 + fine * .05
      : variant === 7 ? (noise(x * .11, y * .11) - .5) * 1.1 + fine * .24
      : variant === 8 ? (noise(x * .16, y * .16) - .5) * .9 + fine * .25
      : mottling * .8 + fine * .3
    const tone = 1 + fiber * finish.grain
    for (let k = 0; k < 3; k++) pixels.data[i+k] = finish.base[k] * tone
    if ([22, 23, 26].includes(variant)) {
      const sheen = Math.exp(-Math.pow((x + y * .35 - 245) / 100, 2)) * (variant === 26 ? 7 : 13)
      for (let k = 0; k < 3; k++) pixels.data[i+k] += sheen
    }
    if (tier === 'iron' && variant >= 7 && variant < 16) {
      const oxide = Math.max(0, noise(x * .025 + 20, y * .025 + 20) - (variant === 8 ? .57 : .76)) * (variant === 8 ? 2 : .7)
      for (let k = 0; k < 3; k++) pixels.data[i+k] = pixels.data[i+k] * (1-oxide) + [111, 59, 30][k] * oxide
      // Fine interrupted tool marks across an uneven forged surface.
      if ([9, 13, 14].includes(variant) && noise(x * .004, y * .85) > .76) for (let k = 0; k < 3; k++) pixels.data[i+k] *= 1.14
    }
    if ([16, 21].includes(variant)) {
      const brushing = noise(x * .006, y * 1.2) - .5
      for (let k = 0; k < 3; k++) pixels.data[i+k] *= 1 + brushing * .15
    }
    pixels.data[i+3] = relief.data[i+3] = 255
    relief.data[i] = relief.data[i+1] = relief.data[i+2] = 128 + fiber * (finish.grain === 0 ? 0 : 14)
  }
  ctx.putImageData(pixels, 0, 0); hc.putImageData(relief, 0, 0)
  if (face === 'Block' || face === 'Double block') {
    // Source coordinates on armor-shield-matched.png (979 × 1607).
    const icon = defenseShieldArtwork(source, tier, variant)
    if (face === 'Double block') {
      ctx.drawImage(icon, 163, 194, 90, 98)
      ctx.drawImage(icon, 259, 194, 90, 98)
    } else ctx.drawImage(icon, 177, 161, 158, 171)
  }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16
  const bump = new THREE.CanvasTexture(height); bump.anisotropy = 16
  surfaceCache.set(key, { map, bump })
  return { map: map.clone(), bump: bump.clone() }
}

/** Exact shield cutout shared by dice faces and physical shield tokens. */
export function defenseShieldArtwork(source: HTMLImageElement, tier: string, variant: number) {
    const icon = document.createElement('canvas'); icon.width = 114; icon.height = 123
    const ink = icon.getContext('2d')!
    ink.beginPath(); ink.moveTo(57, 3); ink.quadraticCurveTo(38, 18, 5, 17)
    ink.quadraticCurveTo(0, 18, 2, 29); ink.lineTo(4, 63)
    ink.quadraticCurveTo(8, 96, 56, 119); ink.quadraticCurveTo(104, 98, 109, 65)
    ink.lineTo(110, 19); ink.quadraticCurveTo(78, 19, 57, 3); ink.closePath(); ink.clip()
    if (tier === 'wood') ink.drawImage(source, 596, 914, 114, 123, 0, 0, 114, 123)
    else ink.drawImage(source, 593, 903, 113, 123, 0, 0, 114, 123)
    if ((tier === 'iron' && variant !== 11) || tier === 'steel') {
      const metal = ink.getImageData(0, 0, 114, 123)
      for (let i = 0; i < metal.data.length; i += 4) {
        const luminance = metal.data[i] * .2126 + metal.data[i+1] * .7152 + metal.data[i+2] * .0722
        // Preserve the source's shading and black contour; vary only its metal palette.
        const palettes: Record<number, readonly number[]> = {
          10: [.32, .33, .31], 12: [.37, .38, .36], 13: [.75, .71, .61],
          14: [.9, .87, .79], 15: [1.17, 1.06, .84],
        }
        const palette = tier === 'steel' ? [.96, 1, 1.055] : variant >= 16 || variant === 12 ? APPROVED_IRON_SHIELD : palettes[variant] ?? [.5616, .52, .4368]
        const value = tier === 'steel' ? Math.min(255, luminance * 1.14) : luminance * (variant === 26 ? 1.55 : 1)
        for (let k = 0; k < 3; k++) metal.data[i+k] = Math.min(255, value * palette[k])
      }
      ink.putImageData(metal, 0, 0)
    }

  return icon
}
