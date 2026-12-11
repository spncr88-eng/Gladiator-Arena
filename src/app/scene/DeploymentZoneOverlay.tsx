import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import { ARENA_CONFIG, type HexCoord } from '../../data'
import { hexKey } from '../../rules'
import { hexToWorld } from './hexMath'
import {
  clearPendingOccupiedIfMatched,
  getDeploymentDragHover,
  getPendingOccupiedKey,
  getSuppressOccupiedKey,
  subscribeDeploymentDragHover,
} from './deploymentDragHover'
import {
  flatTopCorners,
  outlinePolylines,
} from './deploymentZoneGeometry'
import {
  HEX_OVERLAY_LIFT,
  HEX_ZONE_MESH,
  HEX_ZONE_OUTLINE,
  HEX_ZONE_STYLE,
  hexOverlaySurfaceY,
  highlightPresence,
  perimeterTeamColor,
  type HexOverlayVisual,
} from './hexOverlayTokens'

const ZONE_Y = hexOverlaySurfaceY()

export type DeploymentZoneSpec = {
  color: string
  hexes: HexCoord[]
  /** Hexes that should stay brighter (placed gladiators). */
  occupiedKeys: ReadonlySet<string>
  /** 1 is the acting gladiator's hex. Lower keeps the same rim, just quieter. */
  strength?: number
  /**
   * `zone` is the original red/blue deploy look: wash, drag-hover neon, placed neon.
   * `aura` is the later gladiator floor glow (turn highlights, all-colors).
   */
  look?: 'zone' | 'aura'
}

type HexVisualState = HexOverlayVisual

function hexFillGeometry(hex: HexCoord, y: number, scale: number): THREE.BufferGeometry {
  const corners = flatTopCorners(hex, ARENA_CONFIG.hexSize, scale)
  const [cx, , cz] = hexToWorld(hex, ARENA_CONFIG.hexSize)
  const positions = [cx, y, cz]
  for (const c of corners) positions.push(c.x, y, c.z)
  const indices: number[] = []
  for (let i = 0; i < 6; i++) indices.push(0, i + 1, (i + 1) % 6 + 1)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  return geo
}

/** Thin additive band just inside the rim — light bleeding onto the stone edge. */
function hexBleedGeometry(
  hex: HexCoord,
  y: number,
  innerScale: number,
  peak: number,
): THREE.BufferGeometry {
  const outer = flatTopCorners(hex, ARENA_CONFIG.hexSize, HEX_ZONE_MESH.bleedOuterScale)
  const inner = flatTopCorners(hex, ARENA_CONFIG.hexSize, innerScale)
  const positions: number[] = []
  const colors: number[] = []
  for (let i = 0; i < 6; i++) {
    const o = outer[i]!
    const n = inner[i]!
    positions.push(o.x, y, o.z, n.x, y, n.z)
    colors.push(peak, peak, peak, 0, 0, 0)
  }
  const indices: number[] = []
  for (let i = 0; i < 6; i++) {
    const o0 = i * 2
    const i0 = o0 + 1
    const o1 = ((i + 1) % 6) * 2
    const i1 = o1 + 1
    indices.push(o0, i0, o1, i0, i1, o1)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  return geo
}

/** Shared clock so every highlighted hex advances one uniform, not its own timer. */
const AURA_TIME = { value: 0 }

const AURA_VERT = /* glsl */ `
varying vec2 vP;
void main() {
  vP = vec2(position.x, -position.z);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const AURA_FRAG = /* glsl */ `
precision highp float;
varying vec2 vP;
uniform vec3 uColor;
uniform float uTime;
uniform float uStrength;
uniform float uSeed;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = m * p * 2.02 + uSeed;
    a *= 0.5;
  }
  return v;
}

// 1 on the tile rim. Flat-top, vertex radius 1, matching flatTopCorners.
float hexEdge(vec2 p) {
  p = abs(p);
  float c = dot(p, vec2(0.86602540378, 0.5));
  return max(p.y, c) / 0.86602540378;
}

void main() {
  float edge = hexEdge(vP);
  if (edge > 1.34 || edge < 0.58) discard;

  float ang = atan(vP.y, vP.x);
  vec2 circ = vec2(cos(ang), sin(ang));
  float t = uTime;

  // Two streams travel the ring in opposite directions. A third curls off them.
  float stream = fbm(circ * 2.4 + vec2(t * 0.27, uSeed));
  float counter = fbm(circ * 4.6 + vec2(-t * 0.34, t * 0.09));
  float curl = fbm(circ * 7.2 + vec2(t * 0.16, -t * 0.4) + counter);

  float wisp = smoothstep(0.46, 0.84, stream) * 0.7;
  wisp += smoothstep(0.55, 0.9, curl) * 0.45;
  wisp = clamp(wisp, 0.0, 1.0);

  // Quiet where the energy is thin. Wisps reach farther in and a little farther out.
  float innerStart = mix(0.82, 0.64, wisp);
  float inward = smoothstep(innerStart, 0.98, edge);
  float reach = mix(0.045, 0.16, smoothstep(0.15, 0.85, wisp));
  float outer = 1.0 - smoothstep(0.98, 1.0 + reach, edge);

  float life = 0.38 + wisp * 0.8;
  float alpha = inward * outer * life * 0.92 * uStrength;
  if (alpha < 0.012) discard;
  gl_FragColor = vec4(uColor, alpha);
}
`

let auraGeometry: THREE.BufferGeometry | null = null

function getAuraGeometry(): THREE.BufferGeometry {
  if (auraGeometry) return auraGeometry
  const radius = ARENA_CONFIG.hexSize * HEX_ZONE_MESH.auraRadius
  const positions = [0, 0, 0]
  for (let i = 0; i <= 6; i++) {
    const a = (i % 6) * (Math.PI / 3)
    positions.push(Math.cos(a) * radius, 0, -Math.sin(a) * radius)
  }
  const indices: number[] = []
  for (let i = 0; i < 6; i++) indices.push(0, i + 1, i + 2)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  auraGeometry = geo
  return geo
}

/** Floor-hugging team-colored aura. Wisps travel the rim; the hex line stays soft. */
export function HexEnergyAura({
  hex,
  color,
  strength,
}: {
  hex: HexCoord
  color: string
  strength: number
}) {
  const [x, , z] = hexToWorld(hex, ARENA_CONFIG.hexSize)
  const material = useMemo(() => {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: true,
      toneMapped: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uTime: AURA_TIME,
        uStrength: { value: strength },
        uSeed: { value: (hex.q * 12.9898 + hex.r * 78.233) % 17 },
      },
      vertexShader: AURA_VERT,
      fragmentShader: AURA_FRAG,
    })
    return mat
  }, [color, strength, hex.q, hex.r])

  useEffect(() => () => material.dispose(), [material])

  return (
    <mesh
      geometry={getAuraGeometry()}
      material={material}
      position={[x, ZONE_Y + HEX_OVERLAY_LIFT.aura, z]}
      renderOrder={HEX_ZONE_MESH.auraRenderOrder}
      raycast={() => null}
    />
  )
}

function hexOutlinePoints(
  hex: HexCoord,
  y: number,
  scale = 1,
): [number, number, number][] {
  const corners = flatTopCorners(hex, ARENA_CONFIG.hexSize, scale)
  const pts = corners.map((c) => [c.x, y, c.z] as [number, number, number])
  pts.push(pts[0]!)
  return pts
}

function SoftLine({
  points,
  color,
  lineWidth,
  opacity,
  additive = false,
}: {
  points: [number, number, number][]
  color: string
  lineWidth: number
  opacity: number
  additive?: boolean
}) {
  return (
    <Line
      points={points}
      color={color}
      lineWidth={lineWidth}
      transparent
      opacity={opacity}
      depthWrite={false}
      toneMapped={false}
      onUpdate={(obj: THREE.Object3D) => {
        const mat = (obj as THREE.Object3D & { material?: THREE.Material }).material
        if (!mat) return
        mat.depthWrite = false
        mat.transparent = true
        if (additive) mat.blending = THREE.AdditiveBlending
      }}
    />
  )
}

function ZoneHex({
  hex,
  color,
  visual,
  strength,
  look,
  interactive,
  onHexClick,
}: {
  hex: HexCoord
  color: string
  visual: HexVisualState
  strength: number
  look: 'zone' | 'aura'
  interactive: boolean
  onHexClick?: (hex: HexCoord) => void
}) {
  const style = HEX_ZONE_STYLE[visual]
  const fillGeo = useMemo(
    () => hexFillGeometry(hex, ZONE_Y + HEX_OVERLAY_LIFT.fill, HEX_ZONE_MESH.fillScale),
    [hex],
  )
  const rim = useMemo(
    () => hexOutlinePoints(hex, ZONE_Y + HEX_OVERLAY_LIFT.rim, 1),
    [hex],
  )
  const glowPts = useMemo(
    () =>
      style.outerGlow.map((g) => ({
        ...g,
        points: hexOutlinePoints(hex, ZONE_Y + HEX_OVERLAY_LIFT.glow, g.scale),
      })),
    [hex, style.outerGlow],
  )
  const bleedGeo = useMemo(() => {
    if (!style.bleed) return null
    return hexBleedGeometry(
      hex,
      ZONE_Y + HEX_OVERLAY_LIFT.bleed,
      style.bleed.inner,
      style.bleed.peak * strength,
    )
  }, [hex, style.bleed, strength])

  const aura = look === 'aura' && visual === 'occupied'
  const presence = aura ? highlightPresence(color) : { glow: 1, fill: 1 }
  const handle = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive || !onHexClick) return
    e.stopPropagation()
    onHexClick(hex)
  }

  return (
    <group>
      {/* Hit target + barely-there zone tint */}
      <mesh
        geometry={fillGeo}
        onClick={handle}
        onPointerOver={(e) => {
          e.stopPropagation()
          if (!interactive) return
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto'
        }}
      >
        <meshBasicMaterial
          color={color}
          transparent
          opacity={style.fill * strength * presence.fill}
          depthWrite={false}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Hover keeps the static edge bleed. Occupied hexes use the aura instead. */}
      {bleedGeo && !aura && (
        <mesh geometry={bleedGeo} raycast={() => null}>
          <meshBasicMaterial
            color={color}
            transparent
            depthWrite={false}
            toneMapped={false}
            side={THREE.DoubleSide}
            vertexColors
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      )}

      {aura ? (
        <HexEnergyAura hex={hex} color={color} strength={strength * presence.glow} />
      ) : (
        glowPts.map((g, i) => (
          <SoftLine
            key={i}
            points={g.points}
            color={color}
            lineWidth={g.width}
            opacity={g.opacity * strength}
            additive
          />
        ))
      )}

      {/* Hover keeps a line. Occupied highlights use the soft aura as the edge. */}
      {style.rimWidth > 0 && !aura && (
        <SoftLine
          points={rim}
          color={color}
          lineWidth={style.rimWidth}
          opacity={style.rimOpacity * strength}
        />
      )}
    </group>
  )
}

function ZonePerimeter({
  hexes,
  color,
  strength,
  showGlow,
}: {
  hexes: HexCoord[]
  color: string
  strength: number
  /** Larger areas keep a static silhouette. A fully lit hex lets the aura be the glow. */
  showGlow: boolean
}) {
  const borderColor = useMemo(() => perimeterTeamColor(color), [color])
  const polylines = useMemo(
    () => outlinePolylines(hexes, ARENA_CONFIG.hexSize, ZONE_Y + HEX_OVERLAY_LIFT.perimeterCore),
    [hexes],
  )
  const softPolylines = useMemo(
    () => outlinePolylines(hexes, ARENA_CONFIG.hexSize, ZONE_Y + HEX_OVERLAY_LIFT.perimeterSoft),
    [hexes],
  )
  return (
    <group>
      {showGlow &&
        HEX_ZONE_OUTLINE.glow.map((g, gi) =>
          softPolylines.map((points, i) => (
            <SoftLine
              key={`glow-${gi}-${i}`}
              points={points}
              color={borderColor}
              lineWidth={g.width}
              opacity={g.opacity * strength}
              additive
            />
          )),
        )}
      {showGlow &&
        polylines.map((points, i) => (
          <SoftLine
            key={`core-${i}`}
            points={points}
            color={borderColor}
            lineWidth={HEX_ZONE_OUTLINE.coreWidth}
            opacity={HEX_ZONE_OUTLINE.coreOpacity * strength}
          />
        ))}
    </group>
  )
}

type Props = {
  zones: DeploymentZoneSpec[]
  onHexClick?: (hex: HexCoord) => void
}

/**
 * Area highlighter for deployment, and the reuse point for future abilities / AoE.
 * Pass any `hexes` + team `color`. `look: 'zone'` is the original deploy neon;
 * `look: 'aura'` is the gladiator floor glow. Drag-hover lights a hex only while
 * a miniature is dragged (`deploymentDragHover`).
 */
export function DeploymentZoneOverlay({ zones, onHexClick }: Props) {
  useFrame(({ clock }) => {
    AURA_TIME.value = clock.elapsedTime
  })
  const zoneKeySet = useMemo(() => {
    const set = new Set<string>()
    for (const zone of zones) for (const hex of zone.hexes) set.add(hexKey(hex))
    return set
  }, [zones])
  const occupiedAll = useMemo(() => {
    const set = new Set<string>()
    for (const zone of zones) for (const key of zone.occupiedKeys) set.add(key)
    return set
  }, [zones])

  const drag = useSyncExternalStore(
    subscribeDeploymentDragHover,
    getDeploymentDragHover,
    getDeploymentDragHover,
  )
  const pendingOccupied = useSyncExternalStore(
    subscribeDeploymentDragHover,
    getPendingOccupiedKey,
    getPendingOccupiedKey,
  )
  const suppressOccupied = useSyncExternalStore(
    subscribeDeploymentDragHover,
    getSuppressOccupiedKey,
    getSuppressOccupiedKey,
  )

  useEffect(() => {
    clearPendingOccupiedIfMatched(occupiedAll)
  }, [occupiedAll])

  const dragHoverKey =
    drag?.hoverKey && zoneKeySet.has(drag.hoverKey) ? drag.hoverKey : null
  const stickyOccupied =
    pendingOccupied && zoneKeySet.has(pendingOccupied) ? pendingOccupied : null
  const suppressedKey = suppressOccupied ?? drag?.sourceKey ?? null

  return (
    <group>
      {zones.map((zone) => {
        const strength = zone.strength ?? 1
        const look = zone.look ?? 'zone'
        const showPerimeterGlow =
          look === 'zone' ||
          zone.hexes.some((hex) => !zone.occupiedKeys.has(hexKey(hex)))
        return (
        <group key={zone.color + zone.hexes.map(hexKey).join('|')}>
          {zone.hexes.map((hex) => {
            const key = hexKey(hex)
            // Suppress lift-off hex through the drop handoff so stale occupiedKeys can't flash it.
            const occupied =
              stickyOccupied === key ||
              (zone.occupiedKeys.has(key) && key !== suppressedKey)
            const visual: HexVisualState = occupied
              ? 'occupied'
              : dragHoverKey === key
                ? 'hover'
                : 'idle'
            return (
              <ZoneHex
                key={key}
                hex={hex}
                color={zone.color}
                visual={visual}
                strength={strength}
                look={look}
                interactive={Boolean(onHexClick)}
                onHexClick={onHexClick}
              />
            )
          })}
          <ZonePerimeter
            hexes={zone.hexes}
            color={zone.color}
            strength={strength}
            showGlow={showPerimeterGlow}
          />
        </group>
        )
      })}
    </group>
  )
}
