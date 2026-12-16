import { useMemo } from 'react'
import * as THREE from 'three'
import {
  activeCoreMaterial,
  activeShellMaterial,
  glassLensMaterial,
  glassMaterial,
  inactiveShellMaterial,
  paintPlasmaMap,
  paletteForColor,
  type EnergyPalette,
} from './energyCellMaterials'

export type ResourceChamberProps = {
  value: number
  max: number
  color: string
  /** Fixed outer chamber width — cells resize to fit `max`. */
  width: number
  /** Vertical thickness of the glass tube (Y). */
  height?: number
  /** Front-to-back depth of the tube (Z). */
  depth?: number
  position?: [number, number, number]
}

/** Gap between cells as a fraction of available inner width. */
const GAP_FRAC = 0.18
const WALL = 0.05
const GLASS_PAD = 0.024

function stadiumShape(w: number, d: number) {
  const r = Math.min(d / 2 * 0.98, w * 0.12)
  const hw = Math.max(0.001, w / 2 - r)
  const hd = Math.max(0.001, d / 2 - r)
  const shape = new THREE.Shape()
  shape.moveTo(-hw, -hd - r)
  shape.lineTo(hw, -hd - r)
  shape.absarc(hw, -hd, r, -Math.PI / 2, 0, false)
  shape.lineTo(hw + r, hd)
  shape.absarc(hw, hd, r, 0, Math.PI / 2, false)
  shape.lineTo(-hw, hd + r)
  shape.absarc(-hw, hd, r, Math.PI / 2, Math.PI, false)
  shape.lineTo(-hw - r, -hd)
  shape.absarc(-hw, -hd, r, Math.PI, Math.PI * 1.5, false)
  return shape
}

function roundedRectShape(w: number, d: number, radius: number) {
  const r = Math.min(radius, w / 2, d / 2)
  const hw = w / 2 - r
  const hd = d / 2 - r
  const shape = new THREE.Shape()
  shape.moveTo(-hw, -d / 2)
  shape.lineTo(hw, -d / 2)
  shape.absarc(hw, -hd, r, -Math.PI / 2, 0, false)
  shape.lineTo(w / 2, hd)
  shape.absarc(hw, hd, r, 0, Math.PI / 2, false)
  shape.lineTo(-hw, d / 2)
  shape.absarc(-hw, hd, r, Math.PI / 2, Math.PI, false)
  shape.lineTo(-w / 2, -hd)
  shape.absarc(-hw, -hd, r, Math.PI, Math.PI * 1.5, false)
  return shape
}

function extrudeShape(shape: THREE.Shape, h: number, bevel = false, bevelSize = 0.01) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: bevel,
    bevelThickness: bevel ? bevelSize : 0,
    bevelSize: bevel ? bevelSize : 0,
    bevelSegments: bevel ? 3 : 0,
    curveSegments: 12,
  })
  geo.rotateX(-Math.PI / 2)
  geo.translate(0, -h / 2, 0)
  return geo
}

function railRingGeometry(outerW: number, outerD: number, innerW: number, innerD: number, h: number) {
  const shape = stadiumShape(outerW, outerD)
  const holePts = stadiumShape(innerW, innerD).getPoints(28)
  let area = 0
  for (let i = 0; i < holePts.length; i++) {
    const n = holePts[(i + 1) % holePts.length]
    area += holePts[i].x * n.y - n.x * holePts[i].y
  }
  if (area > 0) holePts.reverse()
  shape.holes.push(new THREE.Path(holePts))
  return extrudeShape(shape, h, true, 0.008)
}

/** Curved highlight ribbon along the top of a capsule (specular glint). */
function glassHighlightGeometry(width: number, depth: number) {
  const r = Math.min(depth * 0.42, width * 0.1)
  const half = width / 2 - r
  const points: THREE.Vector3[] = []
  // Left arc
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI + (i / 8) * (Math.PI / 2)
    points.push(new THREE.Vector3(-half + Math.cos(a) * r, 0, Math.sin(a) * r * 0.35))
  }
  // Top straight
  points.push(new THREE.Vector3(half, 0, -r * 0.35))
  // Right arc
  for (let i = 0; i <= 8; i++) {
    const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2)
    points.push(new THREE.Vector3(half + Math.cos(a) * r, 0, Math.sin(a) * r * 0.35))
  }
  const curve = new THREE.CatmullRomCurve3(points)
  return new THREE.TubeGeometry(curve, 48, 0.008, 6, false)
}

/**
 * One resource point — glass shell, dark rim, internal emissive plasma when active.
 * Empty cells keep the same physical shell with energy off.
 */
export function EnergyCell({
  width, height, depth, color, active, palette: paletteProp,
}: {
  width: number
  height: number
  depth: number
  color: string
  active: boolean
  palette?: EnergyPalette
}) {
  const palette = paletteProp ?? paletteForColor(color)
  const corner = Math.min(width, depth) * 0.28

  const shellGeo = useMemo(
    () => extrudeShape(roundedRectShape(width, depth, corner), height, true, Math.min(width, depth) * 0.08),
    [width, depth, height, corner],
  )
  const plasmaGeo = useMemo(
    () => extrudeShape(
      roundedRectShape(width * 0.68, depth * 0.64, corner * 0.7),
      height * 0.55,
      true,
      0.01,
    ),
    [width, depth, height, corner],
  )
  const coreGeo = useMemo(
    () => extrudeShape(
      roundedRectShape(width * 0.32, depth * 0.3, corner * 0.45),
      height * 0.32,
      false,
    ),
    [width, depth, height, corner],
  )
  const glowGeo = useMemo(
    () => extrudeShape(
      roundedRectShape(width * 0.95, depth * 0.95, corner * 0.9),
      height * 0.45,
      false,
    ),
    [width, depth, height, corner],
  )

  const plasmaMap = useMemo(
    () => (active ? paintPlasmaMap(palette.mid, palette.core, palette.body) : null),
    [active, palette],
  )
  const shellMat = useMemo(
    () => (active ? activeShellMaterial(palette) : inactiveShellMaterial()),
    [active, palette],
  )
  const coreMat = useMemo(
    () => (active && plasmaMap ? activeCoreMaterial(palette, plasmaMap) : null),
    [active, palette, plasmaMap],
  )
  const hotspot = useMemo(() => new THREE.MeshBasicMaterial({
    color: palette.core, toneMapped: false, transparent: true, opacity: 0.95,
  }), [palette.core])
  const halo = useMemo(() => new THREE.MeshBasicMaterial({
    color: palette.glow, toneMapped: false, transparent: true, opacity: 0.22,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }), [palette.glow])
  const rimMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: active ? '#1a0a0c' : '#0a0c10',
    roughness: 0.45,
    metalness: 0.15,
  }), [active])

  // Thin top/bottom lips only — never a solid slab over the plasma.
  const lipH = height * 0.08
  const lipInset = 0.92

  return <group name={active ? 'EnergyCell_on' : 'EnergyCell_off'}>
    {active && coreMat && <>
      {/* Plasma volume first — glow originates inside */}
      <mesh geometry={plasmaGeo} position={[0, height * 0.02, 0]} material={coreMat} />
      <mesh geometry={coreGeo} position={[0, height * 0.1, 0]} material={hotspot} />
      <mesh geometry={glowGeo} position={[0, height * 0.05, 0]} renderOrder={2} material={halo} />
    </>}
    {!active && (
      <mesh geometry={plasmaGeo} position={[0, height * 0.02, 0]}>
        <meshPhysicalMaterial
          color="#12151c"
          metalness={0.05}
          roughness={0.35}
          transmission={0.4}
          thickness={0.04}
          transparent
          opacity={0.6}
          clearcoat={0.45}
        />
      </mesh>
    )}
    {/* Beveled outer shell — translucent so the core reads through */}
    <mesh geometry={shellGeo} castShadow receiveShadow material={shellMat} />
    {/* Dark beveled lips top & bottom for edge weight */}
    <mesh position={[0, height / 2 - lipH / 2, 0]} material={rimMat}>
      <boxGeometry args={[width * lipInset, lipH, depth * lipInset]} />
    </mesh>
    <mesh position={[0, -height / 2 + lipH / 2, 0]} material={rimMat}>
      <boxGeometry args={[width * lipInset, lipH, depth * lipInset]} />
    </mesh>
  </group>
}

/** Transparent curved capsule enclosure with specular highlight bands. */
function GlassCapsule({ width, height, depth }: { width: number; height: number; depth: number }) {
  const radius = Math.min(height, depth) * 0.48
  const length = Math.max(0.01, width - radius * 2)

  const capsule = useMemo(() => {
    const geo = new THREE.CapsuleGeometry(radius, length, 6, 20)
    geo.rotateZ(Math.PI / 2)
    // Flatten slightly so it reads as a tube nestled in the housing
    geo.scale(1, height / (radius * 2), depth / (radius * 2))
    return geo
  }, [radius, length, height, depth])

  const lens = useMemo(() => {
    // Half-pipe style top lid for extra curved glass thickness
    const shape = stadiumShape(width - 0.03, depth - 0.03)
    return extrudeShape(shape, 0.022, true, 0.006)
  }, [width, depth])

  const highlight = useMemo(
    () => glassHighlightGeometry(width * 0.92, depth * 0.85),
    [width, depth],
  )
  const highlight2 = useMemo(
    () => glassHighlightGeometry(width * 0.78, depth * 0.55),
    [width, depth],
  )

  const glass = useMemo(() => glassMaterial(), [])
  const lensMat = useMemo(() => glassLensMaterial(), [])
  const glint = useMemo(() => new THREE.MeshBasicMaterial({
    color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false,
  }), [])
  const glintSoft = useMemo(() => new THREE.MeshBasicMaterial({
    color: '#dce6f2', transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false,
  }), [])

  return <group name="GlassCapsule">
    <mesh geometry={capsule} material={glass} />
    <mesh geometry={lens} position={[0, height / 2 - 0.008, 0]} material={lensMat} />
    <mesh geometry={highlight} position={[0, height / 2 + 0.004, -depth * 0.12]} material={glint} />
    <mesh geometry={highlight2} position={[0, height / 2 - 0.01, depth * 0.08]} material={glintSoft} />
  </group>
}

/**
 * H1-style capsule energy chamber.
 * Outer dimensions stay fixed; cell count = `max`, each cell = one resource point.
 */
export function ResourceChamber({
  value,
  max,
  color,
  width,
  height = 0.36,
  depth = 0.34,
  position = [0, 0, 0],
}: ResourceChamberProps) {
  const palette = useMemo(() => paletteForColor(color), [color])
  const safeMax = Math.max(1, Math.floor(max))
  const filled = Math.max(0, Math.min(safeMax, Math.floor(value)))
  const innerW = width - WALL * 2 - GLASS_PAD * 2
  const totalGap = innerW * GAP_FRAC
  const gap = safeMax > 1 ? totalGap / (safeMax - 1) : 0
  const cellW = (innerW - totalGap) / safeMax
  const cellH = height * 0.58
  const cellD = depth * 0.52
  const startX = -innerW / 2 + cellW / 2

  const railGeo = useMemo(
    () => railRingGeometry(width + 0.06, depth + 0.06, width - 0.02, depth - 0.02, height + 0.04),
    [width, depth, height],
  )
  const bedGeo = useMemo(
    () => extrudeShape(stadiumShape(width - 0.05, depth - 0.05), 0.028, false),
    [width, depth],
  )

  const rail = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#12161c', roughness: 0.38, metalness: 0.68,
  }), [])
  const bed = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#040508', roughness: 0.9, metalness: 0.04,
  }), [])
  const accent = useMemo(() => new THREE.MeshStandardMaterial({
    color: palette.glow,
    emissive: palette.glow,
    emissiveIntensity: 0.4,
    roughness: 0.4,
    metalness: 0.2,
    toneMapped: false,
  }), [palette])

  const accentGeo = useMemo(
    () => railRingGeometry(width + 0.01, depth + 0.01, width - 0.06, depth - 0.06, 0.01),
    [width, depth],
  )

  return <group position={position} name={`ResourceChamber_${safeMax}`}>
    <mesh geometry={railGeo} castShadow receiveShadow material={rail} />
    <mesh geometry={bedGeo} position={[0, -height / 2 + 0.02, 0]} material={bed} receiveShadow />
    {/* Thin electronic accent ring — not a thick colored border plate */}
    <mesh geometry={accentGeo} position={[0, height / 2 + 0.002, 0]} material={accent} />
    {Array.from({ length: safeMax }, (_, i) => (
      <group key={i} position={[startX + i * (cellW + gap), 0.02, 0]}>
        <EnergyCell
          width={cellW}
          height={cellH}
          depth={cellD}
          color={color}
          palette={palette}
          active={i < filled}
        />
      </group>
    ))}
    <GlassCapsule width={width - 0.02} height={height * 0.9} depth={depth - 0.02} />
  </group>
}

export function cellLayout(max: number, chamberWidth: number) {
  const safeMax = Math.max(1, Math.floor(max))
  const innerW = chamberWidth - WALL * 2 - GLASS_PAD * 2
  const totalGap = innerW * GAP_FRAC
  const gap = safeMax > 1 ? totalGap / (safeMax - 1) : 0
  const cellW = (innerW - totalGap) / safeMax
  return { safeMax, innerW, cellW, gap }
}
