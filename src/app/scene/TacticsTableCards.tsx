import { useSharedState } from '../multiplayer/client'
import { useEffect, useMemo, useState } from 'react'
import { Html, Line, Text, useTexture } from '@react-three/drei'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { CHARACTER_MAT_PLACEMENTS } from './characterMatLayout'
import { COMPONENT_ROOT } from './playerBoardLab/componentCatalog'
import { TACTICS } from './playerBoardLab/tacticsCards'
import { PLAYER_COLORS, type Player } from './tabletopEquipment'
import { TABLE } from './TableSurface'
import {
  INITIATION_STACK,
  collectTactic,
  emptyTacticsHands,
  initiationStackBounds,
  initiationStackPosition,
  returnTactics,
  tacticsCardPosition,
} from './tacticsHand'
import { prepareCardSound, playCardActionSound } from '../dice/cardSound'
import { CARD_BACK_URL } from './playerBoardLab/cardBacks'
import { TabletopPiece } from './TabletopPieces'
import { CarriedTactic } from './CarriedTactic'
import './tactics-hand.css'

function InitiationStackFrame({
  width,
  height,
  y = 0.003,
}: {
  width: number
  height: number
  y?: number
}) {
  const hw = width / 2
  const hh = height / 2
  const pts: [number, number, number][] = [
    [-hw, y, -hh],
    [hw, y, -hh],
    [hw, y, hh],
    [-hw, y, hh],
    [-hw, y, -hh],
  ]
  return (
    <group>
      <mesh position={[0, y - 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial color="#1a1510" transparent opacity={0.55} depthWrite={false} />
      </mesh>
      <Line points={pts} color="#c9a227" lineWidth={2.2} transparent opacity={0.92} />
      <Line
        points={pts.map(([x, , z]) => [x * 1.04, y + 0.001, z * 1.04] as [number, number, number])}
        color="#8a6a28"
        lineWidth={4.5}
        transparent
        opacity={0.35}
      />
    </group>
  )
}

export function TacticsTableCards({
  localPlayer,
  placements = CHARACTER_MAT_PLACEMENTS,
  stacked = false,
}: {
  localPlayer: Player
  placements?: Partial<Record<Player, { x: number; z: number; yaw: number }>>
  stacked?: boolean
}) {
  const back = useTexture(CARD_BACK_URL)
  const [played, setPlayed] = useSharedState<Record<Player, string | null>>('tactics-played', () => ({
    A: null,
    B: null,
    C: null,
    D: null,
  }))
  const [locations, setLocations] = useSharedState<Partial<Record<Player, [number, number, number]>>>(
    'tactics-locations',
    () => ({}),
  )
  const [carrying, setCarrying] = useState<{ player: Player; start: [number, number] } | null>(null)
  const source = useTexture(COMPONENT_ROOT + 'tactics.png')
  const cards = useMemo(() => {
    return TACTICS.map((spec) => {
      const [x, y, w, h] = spec.rect!
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      canvas.getContext('2d')!.drawImage(source.image as HTMLImageElement, x, y, w, h, 0, 0, w, h)
      const map = new CanvasTexture(canvas)
      map.colorSpace = SRGBColorSpace
      map.anisotropy = 8
      return { spec, map, url: canvas.toDataURL(), aspect: w / h }
    })
  }, [source])
  useEffect(() => () => cards.forEach((c) => c.map.dispose()), [cards])
  const [hands, setHands] = useSharedState('tactics-hands', emptyTacticsHands)
  const [open, setOpen] = useState(false)
  const [hover, setHover] = useState<string | null>(null)
  const [alt, setAlt] = useState(false)
  useEffect(() => {
    setHover(null)
  }, [localPlayer])
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Alt') {
        e.preventDefault()
        setAlt(true)
      }
    }
    const up = (e: KeyboardEvent) => {
      if (e.key === 'Alt' || !e.altKey) setAlt(false)
    }
    const clear = () => {
      setAlt(false)
      setHover(null)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
    }
  }, [])

  const pickupStack = (owner: Player) => {
    if (owner !== localPlayer) return
    const remaining = cards.find((c) => !hands[owner].includes(c.spec.id) && played[owner] !== c.spec.id)
    if (!remaining) return
    prepareCardSound()
    playCardActionSound('equip')
    setHands((h) => collectTactic(h, owner, localPlayer, remaining.spec.id))
    setOpen(true)
  }

  const setCardsDown = () => {
    prepareCardSound()
    playCardActionSound('drop')
    setHands((h) => returnTactics(h, localPlayer))
    setHover(null)
    setOpen(false)
  }

  const hand = hands[localPlayer].filter((id) => id !== played[localPlayer])
  const focused = cards.find((c) => c.spec.id === hover)
  const stackBounds = initiationStackBounds()
  const stackW = INITIATION_STACK.cardWidth
  const stackH = INITIATION_STACK.cardHeight

  return (
    <>
      {Object.entries(placements).map(([owner, p]) => {
        const onTable = cards.filter(
          (c) => !hands[owner as Player].includes(c.spec.id) && played[owner as Player] !== c.spec.id,
        )
        return (
          <group
            key={owner}
            name={`Tactics_${owner}`}
            position={[p.x, TABLE.topY + 0.009, p.z]}
            rotation={[0, p.yaw, 0]}
          >
            {!stacked && onTable.length > 0 && (
              <group position={[stackBounds.x, 0, stackBounds.z]}>
                <InitiationStackFrame
                  width={stackBounds.width + stackBounds.pad * 2}
                  height={stackBounds.height + stackBounds.pad * 2}
                />
                <Text
                  position={[0, 0.02, -(stackBounds.height / 2 + stackBounds.pad + 0.16)]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  fontSize={0.16}
                  color="#e8d5a8"
                  anchorX="center"
                  anchorY="middle"
                  outlineWidth={0.008}
                  outlineColor="#1a1208"
                >
                  Initiation Cards
                </Text>
                {/* Easy click target for the whole stack */}
                <mesh
                  position={[0, onTable.length * INITIATION_STACK.stepY + 0.02, 0]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  onPointerDown={(e) => {
                    if (e.button === 0) {
                      e.stopPropagation()
                      e.nativeEvent.stopPropagation()
                    }
                  }}
                  onClick={(e) => {
                    if (e.button === 0 && e.delta < 4) {
                      e.stopPropagation()
                      pickupStack(owner as Player)
                    }
                  }}
                >
                  <planeGeometry
                    args={[
                      stackBounds.width + stackBounds.pad * 2,
                      stackBounds.height + stackBounds.pad * 2,
                    ]}
                  />
                  <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                </mesh>
              </group>
            )}

            {onTable.map((c, i) => {
              if (stacked) {
                const [x, z] = [1.45 + i * 0.009, -1.25 + i * 0.009]
                return (
                  <mesh
                    key={c.spec.id}
                    name={`${owner}_${c.spec.id}`}
                    position={[x, i * 0.004 + 0.019, z]}
                    rotation={[-Math.PI / 2, 0, 0]}
                    onPointerDown={(e) => {
                      if (e.button === 0) {
                        e.stopPropagation()
                        e.nativeEvent.stopPropagation()
                      }
                    }}
                    onClick={(e) => {
                      if (e.button === 0 && e.delta < 4) {
                        e.stopPropagation()
                        pickupStack(owner as Player)
                      }
                    }}
                  >
                    <planeGeometry args={[0.504, 0.504 / c.aspect]} />
                    <meshStandardMaterial map={c.map} roughness={0.9} />
                  </mesh>
                )
              }
              const [x, y, z] = initiationStackPosition(i)
              return (
                <mesh
                  key={c.spec.id}
                  name={`${owner}_${c.spec.id}`}
                  position={[x, y + 0.01, z]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  onPointerDown={(e) => {
                    if (e.button === 0) {
                      e.stopPropagation()
                      e.nativeEvent.stopPropagation()
                    }
                  }}
                  onClick={(e) => {
                    if (e.button === 0 && e.delta < 4) {
                      e.stopPropagation()
                      pickupStack(owner as Player)
                    }
                  }}
                >
                  <planeGeometry args={[stackW, stackH]} />
                  <meshStandardMaterial map={back} transparent alphaTest={0.1} roughness={0.85} />
                </mesh>
              )
            })}

            {played[owner as Player] && carrying?.player !== owner && (
              <TabletopPiece
                key={played[owner as Player]!}
                position={
                  locations[owner as Player] ?? [
                    stacked ? 2.2 : tacticsCardPosition(7, owner as Player)[0],
                    0.025,
                    stacked ? -0.25 : tacticsCardPosition(7, owner as Player)[1],
                  ]
                }
                flippable
                flipWidth={stacked ? 0.504 : stackW}
                card={{
                  key: owner + ':played-tactic',
                  component: played[owner as Player]!,
                  player: owner as Player,
                  slot: 'played-tactic',
                }}
                preview={{
                  front: back,
                  back: cards.find((c) => c.spec.id === played[owner as Player])!.map,
                  title: 'Initiation card',
                }}
              >
                <group name={`PlacedTactic_${owner}`} rotation={[0, 0, Math.PI]}>
                  <mesh position={[0, -0.001, 0]} rotation={[Math.PI / 2, 0, Math.PI]}>
                    <planeGeometry args={[stacked ? 0.504 : stackW, (stacked ? 0.504 : stackW) * 1.45]} />
                    <meshStandardMaterial map={back} transparent alphaTest={0.1} roughness={0.8} />
                  </mesh>
                  <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                    <planeGeometry args={[stacked ? 0.504 : stackW, (stacked ? 0.504 : stackW) * 1.45]} />
                    <meshStandardMaterial
                      map={cards.find((c) => c.spec.id === played[owner as Player])!.map}
                      transparent
                      alphaTest={0.1}
                      roughness={0.8}
                    />
                  </mesh>
                </group>
              </TabletopPiece>
            )}
          </group>
        )
      })}

      {carrying && placements[carrying.player] && (
        <CarriedTactic
          map={back}
          width={stacked ? 0.504 : stackW}
          yaw={placements[carrying.player]!.yaw}
          start={carrying.start}
          onPlace={(point) => {
            const player = carrying.player,
              p = placements[player]!,
              dx = point.x - p.x,
              dz = point.z - p.z
            setLocations((old) => ({
              ...old,
              [player]: [
                Math.cos(p.yaw) * dx - Math.sin(p.yaw) * dz,
                point.y - TABLE.topY - 0.009,
                Math.sin(p.yaw) * dx + Math.cos(p.yaw) * dz,
              ],
            }))
            setCarrying(null)
            prepareCardSound()
            playCardActionSound('drop')
          }}
          onCancel={() => {
            setPlayed((p) => ({ ...p, [carrying.player]: null }))
            setCarrying(null)
          }}
        />
      )}

      <Html
        portal={{ current: document.body }}
        calculatePosition={() => [0, 0]}
        wrapperClass="tactics-overlay-root"
        style={{ pointerEvents: 'none', width: '100vw', height: '100vh' }}
        zIndexRange={[20, 20]}
      >
        <>
          <section className="tactics-hand" aria-label="Your initiation hand">
            {carrying && (
              <div className="tactics-hand-hint" role="status">
                Left-click the table to place your face-down card · Esc to cancel
              </div>
            )}
            <div className="tactics-hand-heading">
              <strong>
                {PLAYER_COLORS[localPlayer].toUpperCase()} · INITIATION · {hand.length} CARDS
              </strong>
              {hand.length > 0 && (
                <button type="button" onClick={setCardsDown}>
                  Set cards down
                </button>
              )}
              {hand.length > 0 && (
                <button type="button" onClick={() => setOpen((v) => !v)}>
                  {open ? 'Hide hand' : 'Show hand'}
                </button>
              )}
            </div>
            {open && hand.length > 0 && (
              <>
                <div className="tactics-hand-hint">
                  Click a hand card to play face down · Hover placed card + F to flip · Alt to read
                </div>
                <div className="tactics-hand-row">
                  {hand.map((id) => {
                    const c = cards.find((card) => card.spec.id === id)!
                    return (
                      <button
                        key={id}
                        type="button"
                        className="tactics-hand-card"
                        aria-label={c.spec.title}
                        onClick={(e) => {
                          setPlayed((p) => ({ ...p, [localPlayer]: id }))
                          setHands((h) => returnTactics(h, localPlayer))
                          setCarrying({ player: localPlayer, start: [e.clientX, e.clientY] })
                          setOpen(false)
                          setHover(null)
                          prepareCardSound()
                          playCardActionSound('equip')
                        }}
                        onPointerEnter={() => setHover(id)}
                        onPointerLeave={() => setHover(null)}
                        onFocus={() => setHover(id)}
                        onBlur={() => setHover(null)}
                      >
                        <img src={c.url} alt={c.spec.title} draggable={false} />
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </section>
          {open && alt && focused && (
            <div className="tactics-hand-peek" role="img" aria-label={`${focused.spec.title} close-up`}>
              <img src={focused.url} alt={focused.spec.title} />
            </div>
          )}
        </>
      </Html>
    </>
  )
}
