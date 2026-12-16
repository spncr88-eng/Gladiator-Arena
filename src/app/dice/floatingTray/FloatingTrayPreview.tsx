import { Canvas } from '@react-three/fiber'
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei'
import { useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import * as THREE from 'three'
import { FloatingDiceTray } from './FloatingDiceTray'
import {
  DEFAULT_FLOATING_TRAY,
  floatingTrayInterior,
  type FloatingTrayParams,
} from './floatingTrayTypes'
import {
  GLADIATOR_GLOW_COLORS,
  glowHexForGladiator,
  type GladiatorGlowId,
} from './playerGlowColors'
import { PreviewDiceInTray } from './PreviewDice'
import { requestedTrayVisual, type FloatingTrayVisual } from './tripoTrayVisual'
import { TrayPreviewCamera, TrayPreviewGuides, type TrayPreviewView } from './TrayPreviewGuides'

type SliderDef = {
  key: keyof FloatingTrayParams
  label: string
  min: number
  max: number
  step: number
}

const SLIDERS: SliderDef[] = [
  { key: 'width', label: 'Width', min: 2.4, max: 7, step: 0.05 },
  { key: 'depth', label: 'Depth', min: 1.6, max: 4.5, step: 0.05 },
  { key: 'wallHeight', label: 'Wall height', min: 0.2, max: 0.9, step: 0.01 },
  { key: 'wallThickness', label: 'Wall thickness', min: 0.1, max: 0.45, step: 0.01 },
  { key: 'cornerChamfer', label: 'Corner chamfer', min: 0.1, max: 0.9, step: 0.01 },
  { key: 'bevelSize', label: 'Bevel', min: 0, max: 0.1, step: 0.005 },
  { key: 'bodyRoughness', label: 'Body roughness', min: 0.1, max: 1, step: 0.01 },
  { key: 'bodyMetalness', label: 'Body metalness', min: 0, max: 1, step: 0.01 },
  { key: 'floorRoughness', label: 'Floor roughness', min: 0.2, max: 1, step: 0.01 },
  { key: 'glowIntensity', label: 'Rim glow', min: 0.2, max: 2.5, step: 0.05 },
  { key: 'underglowIntensity', label: 'Underglow', min: 0, max: 2, step: 0.05 },
  { key: 'floatHeight', label: 'Float height', min: 0.15, max: 1.4, step: 0.02 },
  { key: 'rimSize', label: 'Rim size', min: 0.015, max: 0.08, step: 0.005 },
]

function PreviewScene({
  params,
  showDice, visual, showGuides, view,
}: {
  params: FloatingTrayParams
  showDice: boolean
  visual: FloatingTrayVisual
  showGuides: boolean
  view: TrayPreviewView
}) {
  const interior = useMemo(() => floatingTrayInterior(params), [params])
  const floorY = params.floatHeight + interior.floorY

  return (
    <>
      <color attach="background" args={['#050608']} />
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[4.5, 8, 3.5]}
        intensity={1.35}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-3, 4, -2]} intensity={0.35} />
      <Environment preset="city" environmentIntensity={0.28} />

      <TrayPreviewCamera view={view} />
      <FloatingDiceTray params={params} visual={visual} />
      {showGuides && <TrayPreviewGuides params={params} />}
      <group position={[0, 0, 0]}>
        <PreviewDiceInTray
          interior={interior}
          floorY={floorY}
          visible={showDice}
        />
      </group>

      <ContactShadows
        position={[0, 0.005, 0]}
        opacity={0.45}
        scale={12}
        blur={2.4}
        far={4}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#08090c" roughness={1} metalness={0} />
      </mesh>

      <OrbitControls
        key={view}
        makeDefault
        target={[0, params.floatHeight * 0.55, 0]}
        minDistance={2.5}
        maxDistance={30}
        maxPolarAngle={Math.PI * 0.49}
      />
    </>
  )
}

function App() {
  const [visual, setVisual] = useState<FloatingTrayVisual>(() => requestedTrayVisual(window.location.search))
  const [view, setView] = useState<TrayPreviewView>('perspective')
  const [showGuides, setShowGuides] = useState(false)
  const [gladiatorColor, setGladiatorColor] = useState<GladiatorGlowId>('B')
  const [showDice, setShowDice] = useState(true)
  const [showBounds, setShowBounds] = useState(true)
  const [params, setParams] = useState<FloatingTrayParams>(() => ({
    ...DEFAULT_FLOATING_TRAY,
    glowColor: glowHexForGladiator('B'),
  }))

  const interior = useMemo(() => floatingTrayInterior(params), [params])

  const setField = <K extends keyof FloatingTrayParams>(
    key: K,
    value: FloatingTrayParams[K],
  ) => {
    setParams((p) => ({ ...p, [key]: value }))
  }

  const chooseColor = (id: GladiatorGlowId) => {
    setGladiatorColor(id)
    setField('glowColor', glowHexForGladiator(id))
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(230px, 280px) minmax(0, 1fr)',
        height: '100vh',
        background: '#0a0b0e',
        color: '#d8d0c4',
        fontFamily: 'Georgia, "Times New Roman", serif',
      }}
    >
      <aside
        style={{
          padding: '20px 18px',
          borderRight: '1px solid #2a3038',
          overflow: 'auto',
          background: '#12151a',
        }}
      >
        <h1 style={{ margin: '0 0 6px', fontSize: 22, color: '#f2ebe0' }}>
          Floating dice tray
        </h1>
        <p style={{ margin: '0 0 16px', color: '#8a929c', fontSize: 13, lineHeight: 1.45 }}>
          Compare tray models. Drag to orbit and scroll to zoom.
        </p>

        <label style={{ display: 'block', marginBottom: 12 }}>
          Tray model
          <select aria-label="Tray model" value={visual} onChange={e => setVisual(e.target.value as FloatingTrayVisual)}
            style={{ display: 'block', width: '100%', padding: 8, marginTop: 5, background: '#202630', color: '#eee', border: '1px solid #556' }}>
            <option value="original">Original tray</option>
            <option value="wooden">Wooden tray</option>
            <option value="tripo">Tripo — experimental</option>
          </select>
        </label>
        {visual !== 'original' && <p style={{ fontSize: 12, color: '#c7bd9e', lineHeight: 1.45 }}>
          Uses the original tray’s rolling area.
          <br /><a href={`/?tray=${visual}`} target="_blank" rel="noreferrer" style={{ color: '#a8c9ff' }}>Try this tray in game</a>
        </p>}
        <label style={{ display: 'block', marginBottom: 12 }}>
          Inspection view
          <select aria-label="Inspection view" value={view} onChange={e => setView(e.target.value as TrayPreviewView)}
            style={{ display: 'block', width: '100%', padding: 6, marginTop: 5 }}>
            <option value="perspective">Perspective</option>
            <option value="top">Top — footprint</option>
            <option value="front">Front — level floor</option>
          </select>
        </label>
        <label style={{ display: 'block', fontSize: 13, marginBottom: 14 }}>
          <input type="checkbox" checked={showGuides} onChange={e => setShowGuides(e.target.checked)} /> Show gameplay bounds
        </label>
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12, color: '#8a929c', marginBottom: 6 }}>
            Gladiator glow
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {GLADIATOR_GLOW_COLORS.map((color) => (
              <button
                key={color.id}
                type="button"
                onClick={() => chooseColor(color.id)}
                style={{
                  padding: '6px 10px',
                  borderRadius: 6,
                  border:
                    gladiatorColor === color.id
                      ? `1px solid ${color.hex}`
                      : '1px solid #3a424c',
                  background:
                    gladiatorColor === color.id ? '#1c222a' : '#15191f',
                  color: color.hex,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                {color.name}
              </button>
            ))}
          </div>
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 8,
            fontSize: 13,
          }}
        >
          <input
            type="checkbox"
            checked={showDice}
            onChange={(e) => setShowDice(e.target.checked)}
          />
          Sample dice (black / white / red / bronze / wood)
        </label>
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 14,
            fontSize: 13,
          }}
        >
          <input
            type="checkbox"
            checked={showBounds}
            onChange={(e) => setShowBounds(e.target.checked)}
          />
          Show interior bounds readout
        </label>

        {SLIDERS.filter(s => visual === 'original' || ['width', 'depth', 'wallHeight', 'glowIntensity', 'underglowIntensity', 'floatHeight', 'rimSize'].includes(s.key)).map((s) => (
          <label
            key={s.key}
            style={{ display: 'block', marginBottom: 10, fontSize: 12 }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: 3,
                color: '#a8b0ba',
              }}
            >
              <span>{s.label}</span>
              <span style={{ color: '#e8e0d4', fontVariantNumeric: 'tabular-nums' }}>
                {Number(params[s.key]).toFixed(s.step < 0.01 ? 3 : 2)}
              </span>
            </div>
            <input
              type="range"
              min={s.min}
              max={s.max}
              step={s.step}
              value={Number(params[s.key])}
              onChange={(e) =>
                setField(s.key, Number(e.target.value) as FloatingTrayParams[typeof s.key])
              }
              style={{ width: '100%' }}
            />
          </label>
        ))}

        <button
          type="button"
          onClick={() =>
            setParams({
              ...DEFAULT_FLOATING_TRAY,
              glowColor: glowHexForGladiator(gladiatorColor),
            })
          }
          style={{
            marginTop: 8,
            width: '100%',
            padding: '8px 10px',
            borderRadius: 6,
            border: '1px solid #3a424c',
            background: '#1a1f26',
            color: '#d8d0c4',
            cursor: 'pointer',
            fontFamily: 'inherit',
          }}
        >
          Reset defaults
        </button>

        {showBounds && (
          <pre
            style={{
              marginTop: 16,
              padding: 10,
              background: '#0c0e12',
              border: '1px solid #2a3038',
              borderRadius: 8,
              fontSize: 11,
              color: '#9aa6b2',
              overflow: 'auto',
              lineHeight: 1.45,
            }}
          >
            {`interior (local)
halfW: ${interior.halfW.toFixed(3)}
halfD: ${interior.halfD.toFixed(3)}
floorY: ${interior.floorY.toFixed(3)}
wallInnerH: ${interior.wallInnerH.toFixed(3)}
wallThickness: ${interior.wallThickness.toFixed(3)}
cornerChamfer: ${interior.cornerChamfer.toFixed(3)}
outerHalfW: ${interior.outerHalfW.toFixed(3)}
outerHalfD: ${interior.outerHalfD.toFixed(3)}`}
          </pre>
        )}
      </aside>

      <div style={{ position: 'relative', minWidth: 0, height: '100vh' }}>
        <Canvas
          shadows
          dpr={[1, 1.75]}
          camera={{ position: [3.6, 3.2, 4.8], fov: 35, near: 0.1, far: 80 }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
        >
          <PreviewScene params={params} showDice={showDice} visual={visual} showGuides={showGuides} view={view} />
        </Canvas>
        <div
          style={{
            position: 'absolute',
            left: 16,
            bottom: 14,
            color: '#6a7380',
            fontSize: 12,
            pointerEvents: 'none',
          }}
        >
          Drag to orbit · Scroll to zoom · Experimental comparison
        </div>
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
