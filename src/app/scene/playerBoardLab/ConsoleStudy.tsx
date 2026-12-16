import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import { ConsoleBoard } from './ConsoleBoard'
import { CONSOLES, createConsoleLayout, type ConsoleId, type ConsoleLayout } from './consoleLayouts'
import './lab.css'

type View = { azimuth: number; elevation: number; distance: number; targetX: number; targetZ: number }
const ids = Object.keys(CONSOLES) as ConsoleId[]

function CameraRig({ view, onView }: { view: View; onView: (view: View) => void }) {
  const { camera } = useThree()
  const orbit = useRef<OrbitControlsImpl>(null)
  useEffect(() => {
    const az = THREE.MathUtils.degToRad(view.azimuth)
    const el = THREE.MathUtils.degToRad(view.elevation)
    camera.position.set(
      view.targetX + Math.sin(az) * Math.cos(el) * view.distance,
      Math.sin(el) * view.distance,
      view.targetZ + Math.cos(az) * Math.cos(el) * view.distance,
    )
    camera.lookAt(view.targetX, 0, view.targetZ)
    orbit.current?.target.set(view.targetX, 0, view.targetZ)
    orbit.current?.update()
  }, [camera, view])
  return <OrbitControls ref={orbit} makeDefault enablePan enableDamping={false}
    minPolarAngle={0.05} maxPolarAngle={Math.PI * 0.45} minDistance={2.2} maxDistance={48}
    mouseButtons={{ LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.PAN }}
    onEnd={() => {
      const controls = orbit.current
      if (!controls) return
      const offset = camera.position.clone().sub(controls.target)
      onView({
        azimuth: THREE.MathUtils.radToDeg(Math.atan2(offset.x, offset.z)),
        elevation: THREE.MathUtils.radToDeg(Math.asin(offset.y / offset.length())),
        distance: offset.length(), targetX: controls.target.x, targetZ: controls.target.z,
      })
    }} />
}

function Scene({ mode, layouts, view, onView }: { mode: ConsoleId | 'all'; layouts: Record<ConsoleId, ConsoleLayout>; view: View; onView: (view: View) => void }) {
  const col = Math.max(...ids.map(id => layouts[id].width)) + 1.8
  const row = Math.max(...ids.map(id => layouts[id].depth)) + 1.8
  return <Canvas shadows dpr={[1, 1.5]} camera={{ fov: 38, near: 0.1, far: 120 }}
    gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}>
    <color attach="background" args={['#241c16']} />
    <hemisphereLight args={['#f4f0e6', '#3a2c22', 0.55]} />
    <ambientLight intensity={0.28} color="#f0e6d4" />
    <directionalLight castShadow position={[-7, 16, 9]} intensity={2.4} color="#fff4e4"
      shadow-mapSize={[2048, 2048]} shadow-bias={-0.00015} shadow-normalBias={0.02}>
      <orthographicCamera attach="shadow-camera" args={[-22, 22, 22, -22, 0.5, 40]} />
    </directionalLight>
    <directionalLight position={[8, 10, -6]} intensity={0.35} color="#d5e4ff" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
      <planeGeometry args={[80, 80]} />
      <meshStandardMaterial color="#3a2a1e" roughness={0.92} />
    </mesh>
    {mode === 'all' ? ids.map((id, index) => <group key={id} position={[(index % 2 - 0.5) * col, 0, (Math.floor(index / 2) - 0.5) * row]}>
      <ConsoleBoard layout={layouts[id]} />
    </group>) : <ConsoleBoard layout={layouts[mode]} />}
    <CameraRig view={view} onView={onView} />
  </Canvas>
}

function viewFor(mode: ConsoleId | 'all', layouts: Record<ConsoleId, ConsoleLayout>): View {
  if (mode === 'all') return { azimuth: -20, elevation: 64, distance: 56, targetX: 0, targetZ: 0 }
  const board = layouts[mode]
  return { azimuth: -8, elevation: 55, distance: Math.max(board.width, board.depth) * 1.42, targetX: 0, targetZ: 0 }
}

export function ConsoleStudy() {
  const layouts = useMemo(() => Object.fromEntries(ids.map(id => [id, createConsoleLayout(id)])) as Record<ConsoleId, ConsoleLayout>, [])
  const [mode, setMode] = useState<ConsoleId | 'all'>('all')
  const [view, setView] = useState<View>(() => viewFor('all', layouts))
  const choose = (next: ConsoleId | 'all') => { setMode(next); setView(viewFor(next, layouts)) }
  const board = mode === 'all' ? null : layouts[mode]
  const cups = board?.tracks[0]
  return <div className="lab-app">
    <header className="lab-header">
      <div><span className="eyebrow">Player board proposals</span><h1>Four console boards</h1></div>
      <div className="header-actions"><a href="/player-board-lab.html">Approved hero board</a></div>
    </header>
    <nav className="layout-tabs" aria-label="Board proposals">
      <button aria-pressed={mode === 'all'} className={mode === 'all' ? 'active' : ''} onClick={() => choose('all')}>
        <span className="layout-number">All</span><span><strong>Compare</strong><small>Four at once</small></span>
      </button>
      {ids.map((id, index) => <button key={id} aria-pressed={mode === id} className={mode === id ? 'active' : ''} onClick={() => choose(id)}>
        <span className="layout-number">0{index + 1}</span><span><strong>{CONSOLES[id].name}</strong><small>{CONSOLES[id].subtitle}</small></span>
      </button>)}
    </nav>
    <main className="lab-workspace">
      <section className="viewport" aria-label={mode === 'all' ? 'All four player board proposals' : `${CONSOLES[mode].name} player board`}>
        <Scene mode={mode} layouts={layouts} view={view} onView={setView} />
        <div className="viewport-help">Drag to orbit · Right-drag to pan · Scroll to zoom</div>
      </section>
      <aside className="controls" aria-label="Proposal notes">
        <div className="design-intro">
          <span className="eyebrow">{mode === 'all' ? 'Choose one to inspect' : CONSOLES[mode].subtitle}</span>
          <h2>{mode === 'all' ? 'Same pieces, four arrangements' : CONSOLES[mode].name}</h2>
          <p>{mode === 'all' ? 'Each board uses the real card sizes and a dice cup cut from the lower half of our D8. The faces on the cards are samples.' : CONSOLES[mode].description}</p>
        </div>
        <section>
          <h3>What is fitted</h3>
          <p className="hint">Equipment cards are 41 × 56.3 mm. The gladiator card is 63 × 88 mm. Reaction pockets match the current reaction cards. Dice cups and sample dice use the standard 16 mm face-to-face D8. Each cup is the lower half of that die, mouth flush with the surface. Health, stamina, and focus readouts are examples.</p>
        </section>
        <section>
          <h3>Camera</h3>
          <div className="camera-presets">
            <button onClick={() => choose(mode)}>Player view</button>
            <button onClick={() => setView({ ...viewFor(mode, layouts), elevation: 86, azimuth: 0 })}>Overhead</button>
            {cups && <button onClick={() => {
              const slot = cups.wells[Math.floor(cups.wells.length / 2)]
              setView({ azimuth: 28, elevation: 24, distance: 3.4, targetX: slot.x, targetZ: slot.z })
            }}>Dice cups</button>}
          </div>
        </section>
      </aside>
    </main>
  </div>
}
