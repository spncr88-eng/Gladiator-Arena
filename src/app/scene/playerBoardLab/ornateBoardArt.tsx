import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { HERO } from './heroLayout'
import { chamferPath } from './heroGeometry'
import type { Rect, Settings } from './layout'
import { ornateMaterial } from './ornateMaterial'

function PrintedMaterial({ map, cutout = false, doubleSided = false }: { map: THREE.Texture; cutout?: boolean; doubleSided?: boolean }) {
  const material = useMemo(() => ornateMaterial({ map, transparent: cutout, alphaTest: cutout ? 0.1 : 0,
    side: doubleSided ? THREE.DoubleSide : THREE.FrontSide }), [map, cutout, doubleSided])
  useEffect(() => () => material.dispose(), [material])
  return <primitive object={material} attach="material" />
}

type Crop = readonly [number, number, number, number]
type Panel = { outer: Crop; inner: Crop; tab?: boolean }

/** Atlas coordinates from the approved artwork. Nine-slicing preserves the carving
 * while the playable opening comes from the physical card/tray dimensions. */
export const ORNATE_PANELS: Record<string, Panel> = {
  gladiator: { outer: [123, 164, 282, 396], inner: [145, 220, 234, 313] },
  helmet: { outer: [611, 155, 199, 249], inner: [630, 196, 160, 186] },
  shield: { outer: [464, 404, 166, 250], inner: [484, 447, 125, 184] },
  cuirass: { outer: [629, 404, 166, 250], inner: [649, 447, 125, 184] },
  weapon: { outer: [794, 404, 165, 250], inner: [813, 447, 125, 184] },
  greaves: { outer: [607, 656, 205, 268], inner: [629, 700, 162, 192] },
  attack: { outer: [963, 132, 522, 114], inner: [984, 181, 478, 46], tab: true },
  power: { outer: [963, 248, 522, 108], inner: [984, 291, 478, 46], tab: true },
  mastery: { outer: [963, 359, 522, 108], inner: [984, 401, 478, 46], tab: true },
  'gladiator-dice': { outer: [963, 470, 522, 108], inner: [984, 512, 478, 46], tab: true },
  defense: { outer: [963, 578, 522, 108], inner: [984, 622, 478, 46], tab: true },
  stamina: { outer: [83, 605, 372, 162], inner: [110, 655, 320, 96], tab: true },
  focus: { outer: [83, 768, 372, 162], inner: [110, 818, 320, 96], tab: true },
  reaction: { outer: [958, 751, 127, 162], inner: [974, 771, 94, 128] },
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h)
  return c
}
function texture(c: HTMLCanvasElement) {
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16
  return map
}

/** Source art stays intact on disk; extraction is part of the board renderer. */
export function ornateCrop(source: HTMLImageElement, crop: Crop, theme: Settings['theme'] = 'red') {
  const [x, y, w, h] = crop, c = canvas(w * 2, h * 2), ctx = c.getContext('2d')!
  ctx.drawImage(source, x, y, w, h, 0, 0, c.width, c.height)
  if (theme !== 'red') {
    const tint = { blue: [0.16, 0.48, 1], green: [0.24, 0.9, 0.48], yellow: [1, 0.76, 0.15] }[theme]
    const pixels = ctx.getImageData(0, 0, c.width, c.height)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const r = pixels.data[i], g = pixels.data[i + 1], b = pixels.data[i + 2]
      if (g < r * 0.5 && b < r * 0.8) for (let j = 0; j < 3; j++) pixels.data[i + j] = r * tint[j]
    }
    ctx.putImageData(pixels, 0, 0)
  }
  return texture(c)
}

function panelTexture(source: HTMLImageElement, panel: Panel, rect: Rect, top: number, bottom: number) {
  const side = 0.105, scale = 220
  const w = rect.width + side * 2, h = rect.depth + top + bottom
  const c = canvas(w * scale, h * scale), ctx = c.getContext('2d')!
  const [x, y, sw, sh] = panel.outer, [ix, iy, iw, ih] = panel.inner
  const sx = [x, ix, ix + iw, x + sw], sy = [y, iy, iy + ih, y + sh]
  const dx = [0, side * scale, (side + rect.width) * scale, c.width]
  const dy = [0, top * scale, (top + rect.depth) * scale, c.height]
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
    if (row === 1 && col === 1) continue
    ctx.drawImage(source, sx[col], sy[row], sx[col + 1] - sx[col], sy[row + 1] - sy[row],
      dx[col], dy[row], dx[col + 1] - dx[col], dy[row + 1] - dy[row])
  }
  return texture(c)
}

export function OrnatePocket({ source, id, rect, floorY = HERO.trayFloorY, theme, wells = false }: {
  source: HTMLImageElement; id: string; rect: Rect; floorY?: number; theme: Settings['theme']; wells?: boolean
}) {
  const panel = ORNATE_PANELS[id], top = id === 'reaction' ? 0.10 : 0.36, bottom = 0.10
  const { width, depth } = rect, outerW = width + 0.21, outerH = depth + top + bottom
  const zOffset = (bottom - top) / 2
  const art = useMemo(() => {
    const map = panelTexture(source, panel, rect, top, bottom)
    const floor = ornateCrop(source, wells ? [1000, 192, 12, 23] : panel.inner, theme)
    const shape = panel.tab ? (() => {
      const l = -outerW / 2, r = outerW / 2, b = -outerH / 2, t = outerH / 2
      const body = t - 0.24, tab = width * (id === 'stamina' || id === 'focus' ? 0.42 : 0.32)
      return new THREE.Shape([
        [l + 0.10, b], [r - 0.10, b], [r, b + 0.10], [r, body - 0.08], [r - 0.08, body],
        [tab, body], [tab - 0.07, t], [-tab + 0.07, t], [-tab, body], [l + 0.08, body], [l, body - 0.08], [l, b + 0.10],
      ].map(([x, y]) => new THREE.Vector2(x, y)))
    })() : chamferPath(outerW, outerH, 0.12)
    shape.holes.push(new THREE.Path(chamferPath(width, depth, 0.065, 0, zOffset).getPoints().reverse()))
    const frame = new THREE.ShapeGeometry(shape)
    const p = frame.getAttribute('position'), uv = frame.getAttribute('uv')
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / outerW + 0.5, p.getY(i) / outerH + 0.5)
    const lining = new THREE.ShapeGeometry(chamferPath(width, depth, 0.065))
    const fp = lining.getAttribute('position'), fuv = lining.getAttribute('uv')
    for (let i = 0; i < fp.count; i++) fuv.setXY(i, fp.getX(i) / width + 0.5, fp.getY(i) / depth + 0.5)
    return { map, floor, frame, lining }
  }, [source, panel, rect, top, bottom, outerW, outerH, zOffset, width, depth, wells, theme, id])
  useEffect(() => () => { art.map.dispose(); art.floor.dispose(); art.frame.dispose(); art.lining.dispose() }, [art])
  return <group name={`Approved_art_${id}`}>
    <mesh position={[rect.x, HERO.topY + 0.005, rect.z + zOffset]} rotation={[-Math.PI / 2, 0, 0]} geometry={art.frame}>
      <PrintedMaterial map={art.map} cutout />
    </mesh>
    <mesh position={[rect.x, floorY, rect.z]} rotation={[-Math.PI / 2, 0, 0]} geometry={art.lining}>
      <PrintedMaterial map={art.floor} />
    </mesh>
  </group>
}

export function OrnateWell({ map, x, z, width, depth }: { map: THREE.Texture; x: number; z: number; width: number; depth: number }) {
  return <mesh position={[x, HERO.trayFloorY + 0.004, z]} rotation={[-Math.PI / 2, 0, 0]}>
    <planeGeometry args={[width, depth]} /><PrintedMaterial map={map} />
  </mesh>
}

export function OrnateReactionsLabel({ source, rect }: { source: HTMLImageElement; rect: Rect }) {
  const map = useMemo(() => ornateCrop(source, [1039, 696, 365, 55]), [source])
  useEffect(() => () => map.dispose(), [map])
  return <mesh position={[rect.x, HERO.topY + 0.008, rect.z - 0.68]} rotation={[-Math.PI / 2, 0, 0]}>
    <planeGeometry args={[2.8, 2.8 * 55 / 365]} /><PrintedMaterial map={map} />
  </mesh>
}

export function OrnateCrest({ source, width, depth }: { source: HTMLImageElement; width: number; depth: number }) {
  const map = useMemo(() => {
    const map = ornateCrop(source, [568, 8, 424, 141]), c = map.image as HTMLCanvasElement, ctx = c.getContext('2d')!
    const pixels = ctx.getImageData(0, 0, c.width, c.height)
    // The helmet protrudes above the board. Remove only charcoal backdrop pixels.
    for (let i = 0; i < pixels.data.length; i += 4) {
      const r = pixels.data[i], g = pixels.data[i + 1], b = pixels.data[i + 2]
      if (Math.max(r, g, b) < 54 && Math.max(r, g, b) - Math.min(r, g, b) < 12) pixels.data[i + 3] = 0
    }
    ctx.putImageData(pixels, 0, 0); map.needsUpdate = true
    return map
  }, [source])
  useEffect(() => () => map.dispose(), [map])
  return <mesh position={[0.03, HERO.topY + 0.01, -depth / 2 + (78.5 - 60) * depth / 924]} rotation={[-Math.PI / 2, 0, 0]}>
    <planeGeometry args={[424 * width / 1494, 141 * depth / 924]} /><PrintedMaterial map={map} cutout doubleSided />
  </mesh>
}
