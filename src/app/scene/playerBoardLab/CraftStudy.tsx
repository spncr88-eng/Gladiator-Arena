import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import { FloatingDiceTray } from '../../dice/floatingTray/FloatingDiceTray'
import { ConceptCBoardPreview } from './ConceptCBoard'
import { createConceptCLayout } from './conceptCLayout'
import { CraftBloom } from './CraftBloom'
import { CraftHousing } from './CraftHousing'
import { CraftSocketDiagnostic, CraftSocketStudy, DIAG_FACE_COLORS } from './CraftSocket'
import { CraftStatPanel } from './CraftStatPanel'
import { CraftCardBay } from './CraftCardBay'
import {
  ALT_MAX_VITALS,
  ALT_MAX_VITALS_20,
  CraftVitalsDisplay,
  PREVIEW_VITALS,
} from './CraftVitalsDisplay'
import { CellMaterialStudy } from './CellMaterialStudy'
import { ENERGY_COLORS } from './energyCellMaterials'
import './lab.css'

type Shot =
  | 'cellStudy'
  | 'cellOblique'
  | 'vitals'
  | 'vitalsOblique'
  | 'vitalsScale'
  | 'boardClose'
  | 'boardPlay'
  | 'diagOblique'
  | 'diagCut'
  | 'sockets'
  | 'panel'
  | 'card'
  | 'housing'
  | 'tray'

const LAYOUT = createConceptCLayout()

/** Enlarged isolated module — H1 inspection, not board-embedded. */
const VITALS_LAB = {
  width: 3.55,
  height: 3.65,
  faceY: 0.55,
  chamberScale: 1.45,
} as const

const SHOTS: Record<Shot, {
  label: string
  note: string
  azimuth: number
  elevation: number
  distance: number
  target: [number, number, number]
  arenaLight?: boolean
  /** Selective bloom — only for isolated vitals (no board titles/labels in scene). */
  bloom?: boolean
}> = {
  cellStudy: {
    label: 'Cell material', note: 'Active vs off', azimuth: 18, elevation: 28, distance: 2.4,
    target: [0, 0.45, 0.1], bloom: true,
  },
  cellOblique: {
    label: 'Cell glass', note: 'Lens + depth', azimuth: 48, elevation: 18, distance: 2.55,
    target: [0, 0.42, 0], bloom: true,
  },
  vitals: {
    label: 'Vitals inspect', note: 'H1 · 10/10 · 4/6 · 3/8', azimuth: -4, elevation: 62, distance: 5.4,
    target: [0, 0.7, 0], bloom: true,
  },
  vitalsOblique: {
    label: 'Vitals oblique', note: 'Chamber depth', azimuth: 36, elevation: 26, distance: 5.2,
    target: [0, 0.55, 0], bloom: true,
  },
  vitalsScale: {
    label: 'Vitals scale', note: 'Max 10 / 13 / 20', azimuth: 6, elevation: 38, distance: 7.2,
    target: [0, 0.5, 0], bloom: true,
  },
  boardClose: {
    label: 'Board close-up', note: 'Assembled Concept C', azimuth: -26, elevation: 40, distance: Math.max(11.5, LAYOUT.width * 0.82),
    target: [LAYOUT.slab.x * 0.05, 0.5, LAYOUT.slab.z * 0.02],
  },
  boardPlay: {
    label: 'Gameplay scale', note: 'Arena lighting + tray', azimuth: 12, elevation: 48, distance: Math.max(18, LAYOUT.width * 1.35),
    target: [LAYOUT.slab.width * 0.12, 0.4, LAYOUT.slab.z * 0.05], arenaLight: true,
  },
  diagOblique: { label: 'Diag oblique', note: '4 face colors', azimuth: 38, elevation: 32, distance: 2.4, target: [0, 0.55, 0] },
  diagCut: { label: 'Diag cutaway', note: 'Cross section', azimuth: 78, elevation: 22, distance: 2.55, target: [0, 0.42, 0] },
  sockets: { label: 'D8 sockets', note: 'Gunmetal + occupied', azimuth: 28, elevation: 34, distance: 3.2, target: [-0.35, 0.5, 0.05] },
  panel: { label: 'Stat panel', note: 'Legacy canvas study', azimuth: -12, elevation: 38, distance: 4.2, target: [4.4, 0.45, 0] },
  card: { label: 'Card bay', note: 'Real equipment fit', azimuth: 8, elevation: 40, distance: 3.8, target: [-4.3, 0.35, 2.6] },
  housing: { label: 'Housing', note: 'Layered gunmetal', azimuth: -22, elevation: 38, distance: 5.8, target: [-4.2, 0.35, -0.2] },
  tray: { label: 'Tray compare', note: 'Quality benchmark', azimuth: 28, elevation: 42, distance: 7.2, target: [0, 0.4, 4] },
}

function CameraRig({ shot }: { shot: Shot }) {
  const { camera } = useThree()
  const orbit = useRef<OrbitControlsImpl>(null)
  const view = SHOTS[shot]
  useEffect(() => {
    const az = THREE.MathUtils.degToRad(view.azimuth)
    const el = THREE.MathUtils.degToRad(view.elevation)
    const [tx, ty, tz] = view.target
    camera.position.set(
      tx + Math.sin(az) * Math.cos(el) * view.distance,
      ty + Math.sin(el) * view.distance,
      tz + Math.cos(az) * Math.cos(el) * view.distance,
    )
    camera.lookAt(tx, ty, tz)
    orbit.current?.target.set(tx, ty, tz)
    orbit.current?.update()
  }, [camera, view])
  return <OrbitControls ref={orbit} makeDefault enablePan enableDamping={false}
    minPolarAngle={0.02} maxPolarAngle={Math.PI * 0.49} minDistance={1.2} maxDistance={36}
    mouseButtons={{ LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.PAN }} />
}

function Ground() {
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
    <planeGeometry args={[56, 56]} />
    <meshStandardMaterial color="#2a241c" roughness={0.92} metalness={0.04} />
  </mesh>
}

function ArenaLights() {
  return <>
    <ambientLight intensity={0.8} color="#f4f0e8" />
    <directionalLight castShadow position={[10, 18, 7]} intensity={1.7} color="#ffd9a3"
      shadow-mapSize={[2048, 2048]} shadow-bias={-0.00015} shadow-normalBias={0.025}>
      <orthographicCamera attach="shadow-camera" args={[-18, 18, 18, -18, 0.5, 50]} />
    </directionalLight>
    <hemisphereLight args={['#edf1f7', '#7a6a56', 0.5]} />
    <directionalLight position={[-7, 9, -5]} intensity={0.35} color="#e4eaf2" />
  </>
}

function InspectionLights({ cellClose = false }: { cellClose?: boolean }) {
  return <>
    <ambientLight intensity={cellClose ? 0.35 : 0.55} color="#d8dde6" />
    <directionalLight castShadow position={[6, 12, 5]} intensity={cellClose ? 1.1 : 1.35} color="#fff0dc"
      shadow-mapSize={[2048, 2048]} shadow-bias={-0.00015} shadow-normalBias={0.02}>
      <orthographicCamera attach="shadow-camera" args={[-10, 10, 10, -10, 0.5, 40]} />
    </directionalLight>
    <hemisphereLight args={['#e8ecf2', '#3a342c', cellClose ? 0.3 : 0.45]} />
    <directionalLight position={[-5, 8, -3]} intensity={0.35} color="#c8d0dc" />
    {cellClose && <directionalLight position={[2, 4, 6]} intensity={0.55} color="#ffffff" />}
  </>
}

/** Standalone enlarged vitals hardware — not embedded in the board. */
function VitalsInspectionModule() {
  const { width, height, faceY, chamberScale } = VITALS_LAB
  return <group name="VitalsInspectionModule">
    {/* Pedestal only — stays below the face so chambers remain open */}
    <mesh position={[0, faceY - 0.28, 0]} castShadow receiveShadow>
      <boxGeometry args={[width + 0.7, 0.36, height + 0.7]} />
      <meshStandardMaterial color="#1c2128" roughness={0.48} metalness={0.55} />
    </mesh>
    <mesh position={[0, faceY - 0.18, 0]} castShadow receiveShadow>
      <boxGeometry args={[width + 0.4, 0.12, height + 0.4]} />
      <meshStandardMaterial color="#2a3038" roughness={0.4} metalness={0.65} />
    </mesh>
    <CraftVitalsDisplay
      resources={PREVIEW_VITALS}
      width={width}
      height={height}
      faceY={faceY}
      chamberScale={chamberScale}
    />
  </group>
}

function VitalsScaleBench() {
  const w = 2.6
  const h = 3.15
  const faceY = 0.48
  const scale = 1.15
  return <group name="VitalsScaleBench">
    {([
      [-3.0, PREVIEW_VITALS] as const,
      [0, ALT_MAX_VITALS] as const,
      [3.0, ALT_MAX_VITALS_20] as const,
    ]).map(([x, resources]) => (
      <group key={x} position={[x, 0, 0]}>
        <mesh position={[0, faceY - 0.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[w + 0.4, 0.18, h + 0.4]} />
          <meshStandardMaterial color="#1c2128" roughness={0.45} metalness={0.55} />
        </mesh>
        <CraftVitalsDisplay
          resources={resources}
          width={w}
          height={h}
          faceY={faceY}
          chamberScale={scale}
        />
      </group>
    ))}
  </group>
}

function Stage({ shot }: { shot: Shot }) {
  const diag = shot === 'diagOblique' || shot === 'diagCut'
  const board = shot === 'boardClose' || shot === 'boardPlay'
  const cell = shot === 'cellStudy' || shot === 'cellOblique'
  const vitalsIso = shot === 'vitals' || shot === 'vitalsOblique'
  const parts = shot === 'sockets' || shot === 'panel' || shot === 'card' || shot === 'housing' || shot === 'tray'
  return <group>
    {cell && <CellMaterialStudy palette={ENERGY_COLORS.health} />}
    {vitalsIso && <VitalsInspectionModule />}
    {shot === 'vitalsScale' && <VitalsScaleBench />}
    {board && <>
      <ConceptCBoardPreview vitals={PREVIEW_VITALS} />
      {shot === 'boardPlay' && (
        <group position={[LAYOUT.slab.x + LAYOUT.slab.width / 2 + 3.6, 0, LAYOUT.slab.z]}>
          <FloatingDiceTray position={[0, 0, 0]} showGroundCatch />
        </group>
      )}
    </>}
    {diag && <group position={[0, 0, 0]}>
      <CraftSocketDiagnostic crossSection={shot === 'diagCut'} />
    </group>}
    {parts && <>
      <group position={[-4.2, 0, -0.2]}><CraftHousing /></group>
      <group position={[-4.3, 0, 2.7]}><CraftCardBay /></group>
      <group position={[0.2, 0, 0]}><CraftSocketStudy /></group>
      <group position={[4.4, 0, 0]}><CraftStatPanel /></group>
      <group position={[0, 0, 4.2]}><FloatingDiceTray position={[0, 0, 0]} showGroundCatch /></group>
    </>}
  </group>
}

/** Concept C craft bench — vitals H1 inspection first; board assembly retained. */
export function CraftStudy() {
  const [shot, setShot] = useState<Shot>('cellStudy')
  const shots = useMemo(() => Object.entries(SHOTS) as [Shot, typeof SHOTS[Shot]][], [])
  const arena = !!SHOTS[shot].arenaLight
  const bloom = !!SHOTS[shot].bloom
  const cellFocus = shot.startsWith('cell')
  const vitalsFocus = shot.startsWith('vitals') || cellFocus
  return <div className="lab-app">
    <header className="lab-header">
      <div>
        <span className="eyebrow">Concept C · Energy cell materials</span>
        <h1>Player board quality study</h1>
      </div>
      <div className="header-actions">
        <span className="status-pill">Not for publish · Preview only</span>
        <a href="/player-board-lab.html">Hero board</a>
      </div>
    </header>
    <nav className="layout-tabs" aria-label="Camera shots">
      {shots.map(([id, meta]) => <button key={id} aria-pressed={shot === id} className={shot === id ? 'active' : ''} onClick={() => setShot(id)}>
        <span className="layout-number">{id.startsWith('board') ? 'B' : id.startsWith('cell') ? 'C' : id.startsWith('vitals') ? 'V' : id.startsWith('diag') ? 'D' : id === 'tray' ? 'T' : id.slice(0, 1).toUpperCase()}</span>
        <span><strong>{meta.label}</strong><small>{meta.note}</small></span>
      </button>)}
    </nav>
    <main className="lab-workspace">
      <section className="viewport" aria-label="Concept C board study">
        <Canvas shadows dpr={[1, 2]} camera={{ fov: cellFocus ? 28 : vitalsFocus ? 32 : arena ? 40 : 36, near: 0.05, far: 120 }}
          gl={{
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: cellFocus ? 0.88 : vitalsFocus ? 0.92 : arena ? 0.98 : 1.12,
            powerPreference: 'high-performance',
            localClippingEnabled: true,
          }}>
          <color attach="background" args={[vitalsFocus ? '#1a1612' : arena ? '#2a241c' : '#2f2920']} />
          {arena ? <ArenaLights /> : <InspectionLights cellClose={cellFocus} />}
          <Ground />
          <Stage shot={shot} />
          <CameraRig shot={shot} />
          {/* Tight bloom: internal cores only — keep cell edges and labels crisp */}
          {bloom && <CraftBloom strength={cellFocus ? 0.28 : 0.16} radius={0.2} threshold={cellFocus ? 0.82 : 0.9} />}
        </Canvas>
        <div className="viewport-help">
          {arena ? 'Arena lighting' : 'Inspection lighting'} · Drag to orbit · Right-drag to pan · Scroll to zoom
        </div>
      </section>
      <aside className="controls" aria-label="Craft notes">
        <div className="design-intro">
          <span className="eyebrow">Preview only</span>
          <h2>{SHOTS[shot].label}</h2>
          <p>{cellFocus
            ? 'Material gate: one active cell (internal plasma core) vs one inactive cell (same shell, energy off). Compare against the H1 reference.'
            : shot === 'vitals' || shot === 'vitalsOblique'
              ? 'Full module with shared cell/glass materials. Thin electronic accents, crisp labels, prominent values.'
              : shot === 'vitalsScale'
                ? 'Same outer chamber size; cell count follows max — 10 / 13 / 20 health demos.'
                : shot.startsWith('board')
                  ? 'Assembled board (unchanged this pass). Materials work is in the cell/vitals shots.'
                  : shot.startsWith('diag')
                    ? 'Temporary diagnostic: each triangular cavity face is a different bright color.'
                    : 'Component studies retained for comparison against the assembled board.'}</p>
        </div>
        {shot.startsWith('diag') && <section>
          <h3>Face colors</h3>
          <div className="swatches" aria-label="Cavity face colors">
            {DIAG_FACE_COLORS.map((color, i) => <button key={color} className="swatch" style={{ background: color, color: '#111' }} type="button">{i + 1}</button>)}
          </div>
          <p className="hint">1 red · 2 green · 3 cyan · 4 magenta.</p>
        </section>}
        {(cellFocus || shot.startsWith('vitals')) && <section>
          <h3>Materials</h3>
          <p className="hint">Emissive plasma cores · beveled glass shells · curved capsule lens with specular glints · empty cells keep physical form.</p>
        </section>}
        <section>
          <h3>Status</h3>
          <p className="hint">Craft preview only. Board components paused; hero board and live arena unchanged.</p>
        </section>
      </aside>
    </main>
  </div>
}
