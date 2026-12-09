import { useSharedState } from '../multiplayer/client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Html, Line, Text, useTexture } from '@react-three/drei'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { ARENA_CONFIG } from '../../data'
import type { GameState } from '../../rules'
import { CHARACTER_MAT_PLACEMENTS } from './characterMatLayout'
import { COMPONENT_ROOT } from './playerBoardLab/componentCatalog'
import { TACTICS } from './playerBoardLab/tacticsCards'
import { PLAYER_COLORS, type Player } from './tabletopEquipment'
import { TABLE } from './TableSurface'
import { TILE_METRICS, tileSurfaceY } from './beveledHexGeometry'
import {
  INITIATION_STACK,
  collectTactic,
  emptyTacticsHands,
  initiationStackBounds,
  initiationStackPosition,
  returnTactics,
  tacticsCardPosition,
} from './tacticsHand'
import { playerGladiator, tacticDropWorld } from './tacticPlacement'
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

type WorldDrop = { x: number; z: number }

export function TacticsTableCards({
  localPlayer,
  placements = CHARACTER_MAT_PLACEMENTS,
  stacked = false,
  state,
  onLocked,
}: {
  localPlayer: Player
  placements?: Partial<Record<Player, { x: number; z: number; yaw: number }>>
  stacked?: boolean
  /** Arena match state — drives choose-tactic phase. */
  state?: GameState
  /** Fired after a successful lock-in (card placed face down). */
  onLocked?: (tacticId: string) => void
}) {
  const choosing = state?.phase === 'chooseTactic'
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
  const [worldDrops, setWorldDrops] = useSharedState<Partial<Record<Player, WorldDrop>>>(
    'tactics-world-drops',
    () => ({}),
  )
  const [carrying, setCarrying] = useState<{ player: Player; start: [number, number] } | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [restingId, setRestingId] = useState<string | null>(null)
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
  const hoverRef = useRef<string | null>(null)
  const altRef = useRef(false)
  /** Card that was just put back; ignore the leave caused by it sliding down. */
  const pinnedLeaveRef = useRef<string | null>(null)
  const awayMoveRef = useRef<((ev: PointerEvent) => void) | null>(null)
  // The gold hover glow is CSS. Only the Alt peek needs React state, so a plain
  // mouseover does not re-render the table before the highlight can paint.
  const trackHover = (id: string | null) => {
    hoverRef.current = id
    if (altRef.current) setHover(id)
  }

  useEffect(() => {
    setHover(null)
    setSelectedId(null)
    setRestingId(null)
  }, [localPlayer])

  const seat = state ? playerGladiator(state, localPlayer) : null
  const seatNeedsTactic = Boolean(choosing && seat && !seat.tacticId)
  const everyoneLocked = Boolean(
    state &&
      state.gladiators.some((g) => !g.defeated) &&
      state.gladiators.every((g) => g.defeated || g.tacticId),
  )
  // Once both tactics are locked, the fan is done. Later phases keep it closed.
  const handRetired =
    everyoneLocked ||
    state?.phase === 'initiative' ||
    state?.phase === 'chooseOrder' ||
    state?.phase === 'activation' ||
    state?.phase === 'betweenRound' ||
    state?.phase === 'matchOver'

  // Fresh enter into choose-tactic (including Jump to → Initiation) clears every seat.
  const prevPhase = useRef(state?.phase)
  useEffect(() => {
    const prev = prevPhase.current
    prevPhase.current = state?.phase
    if (state?.phase !== 'chooseTactic' || prev === 'chooseTactic') return
    setPlayed({ A: null, B: null, C: null, D: null })
    setWorldDrops(() => ({}))
    setLocations(() => ({}))
    setSelectedId(null)
    setRestingId(null)
  }, [state?.phase, setPlayed, setWorldDrops, setLocations])

  // The open hand follows the clicked color. A previous Ready on this seat must not
  // hide the cards once the match asks that gladiator to choose again.
  useEffect(() => {
    if (handRetired) {
      setOpen(false)
      setSelectedId(null)
      setRestingId(null)
      return
    }
    if (!choosing) return
    if (!seatNeedsTactic) {
      setOpen(false)
      return
    }
    if (played[localPlayer]) {
      setPlayed((p) => (p[localPlayer] ? { ...p, [localPlayer]: null } : p))
      setWorldDrops((w) => {
        if (!(localPlayer in w)) return w
        const next = { ...w }
        delete next[localPlayer]
        return next
      })
      setLocations((locs) => {
        if (!(localPlayer in locs)) return locs
        const next = { ...locs }
        delete next[localPlayer]
        return next
      })
    }
    setHands((h) => {
      if (h[localPlayer].length === TACTICS.length) return h
      const first = TACTICS[0]?.id
      if (!first) return h
      return collectTactic(h, localPlayer, localPlayer, first)
    })
    setOpen(true)
  }, [handRetired, choosing, seatNeedsTactic, localPlayer, played, setHands, setPlayed, setWorldDrops, setLocations])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Alt') {
        e.preventDefault()
        altRef.current = true
        setAlt(true)
        setHover(hoverRef.current)
      }
    }
    const up = (e: KeyboardEvent) => {
      if (e.key === 'Alt' || !e.altKey) {
        altRef.current = false
        setAlt(false)
      }
    }
    const clear = () => {
      altRef.current = false
      setAlt(false)
      hoverRef.current = null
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
    if (owner !== localPlayer || choosing) return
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
    setSelectedId(null)
    setRestingId(null)
    setOpen(false)
  }

  const lockInTactic = () => {
    if (!choosing || !state || !selectedId || !seatNeedsTactic) return
    const gladiator = playerGladiator(state, localPlayer)
    if (!gladiator) return
    const drop = tacticDropWorld(state, gladiator.id)
    if (!drop) return
    prepareCardSound()
    playCardActionSound('drop')
    setPlayed((p) => ({ ...p, [localPlayer]: selectedId }))
    setWorldDrops((w) => ({ ...w, [localPlayer]: { x: drop.x, z: drop.z } }))
    setHands((h) => returnTactics(h, localPlayer))
    setOpen(false)
    setHover(null)
    setSelectedId(null)
    setRestingId(null)
    onLocked?.(selectedId)
  }

  const hand = hands[localPlayer].filter((id) => id !== played[localPlayer])
  const focused = cards.find((c) => c.spec.id === hover)
  const stackBounds = initiationStackBounds()
  const stackW = INITIATION_STACK.cardWidth
  const stackH = INITIATION_STACK.cardHeight
  const cardY = tileSurfaceY(ARENA_CONFIG.hexSize, TILE_METRICS) + 0.012

  return (
    <>
      {Object.entries(placements).map(([owner, p]) => {
        const onTable = cards.filter(
          (c) => !hands[owner as Player].includes(c.spec.id) && played[owner as Player] !== c.spec.id,
        )
        const world = worldDrops[owner as Player]
        return (
          <group
            key={owner}
            name={`Tactics_${owner}`}
            position={[p.x, TABLE.topY + 0.009, p.z]}
            rotation={[0, p.yaw, 0]}
          >
            {!stacked && onTable.length > 0 && !choosing && (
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
              if (choosing) return null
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

            {played[owner as Player] && carrying?.player !== owner && !world && (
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

      {/* Face-down locks sit on the arena in front of the fighter (world space). */}
      {(Object.keys(worldDrops) as Player[]).map((owner) => {
        const id = played[owner]
        const drop = worldDrops[owner]
        if (!id || !drop) return null
        const face = cards.find((c) => c.spec.id === id)
        if (!face) return null
        return (
          <group key={`world-drop-${owner}`} position={[drop.x, cardY, drop.z]} name={`TacticDrop_${owner}`}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[stackW, stackH]} />
              <meshStandardMaterial map={back} transparent alphaTest={0.1} roughness={0.85} />
            </mesh>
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

      {!handRetired && <Html
        portal={{ current: document.body }}
        calculatePosition={() => [0, 0]}
        wrapperClass="tactics-overlay-root"
        style={{ pointerEvents: 'none', width: '100vw', height: '100vh' }}
        zIndexRange={[20, 20]}
      >
        <>
          <section
            className={'tactics-hand' + (choosing ? ' tactics-hand--choose' : '')}
            aria-label={choosing ? 'Choose your initiation tactic' : 'Your initiation hand'}
          >
            {carrying && (
              <div className="tactics-hand-hint" role="status">
                Left-click the table to place your face-down card · Esc to cancel
              </div>
            )}

            {!choosing && (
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
            )}

            {open && hand.length > 0 && (
              <>
                {!choosing && (
                  <div className="tactics-hand-hint">
                    Click a hand card to play face down · Hover placed card + F to flip · Alt to read
                  </div>
                )}
                <div className="tactics-hand-row">
                  {hand.map((id) => {
                    const c = cards.find((card) => card.spec.id === id)!
                    const selected = choosing && selectedId === id
                    const resting = choosing && restingId === id
                    return (
                      <button
                        key={id}
                        type="button"
                        className={
                          'tactics-hand-card' +
                          (selected ? ' tactics-hand-card--selected' : '') +
                          (resting ? ' tactics-hand-card--resting' : '')
                        }
                        aria-label={c.spec.title}
                        aria-pressed={choosing ? selected : undefined}
                        onClick={(e) => {
                          if (choosing) {
                            if (selectedId === id) {
                              setSelectedId(null)
                              setRestingId(id)
                              pinnedLeaveRef.current = id
                              e.currentTarget.blur()
                            } else {
                              pinnedLeaveRef.current = null
                              if (awayMoveRef.current) {
                                window.removeEventListener('pointermove', awayMoveRef.current)
                                awayMoveRef.current = null
                              }
                              setSelectedId(id)
                              setRestingId(null)
                            }
                            return
                          }
                          setPlayed((p) => ({ ...p, [localPlayer]: id }))
                          setHands((h) => returnTactics(h, localPlayer))
                          setCarrying({ player: localPlayer, start: [e.clientX, e.clientY] })
                          setOpen(false)
                          setHover(null)
                          prepareCardSound()
                          playCardActionSound('equip')
                        }}
                        onPointerEnter={() => {
                          trackHover(id)
                          if (pinnedLeaveRef.current === `away:${id}`) {
                            pinnedLeaveRef.current = null
                            if (awayMoveRef.current) {
                              window.removeEventListener('pointermove', awayMoveRef.current)
                              awayMoveRef.current = null
                            }
                            setRestingId((current) => (current === id ? null : current))
                          }
                        }}
                        onPointerLeave={(e) => {
                          trackHover(null)
                          if (pinnedLeaveRef.current === id) {
                            pinnedLeaveRef.current = `away:${id}`
                            const button = e.currentTarget
                            if (awayMoveRef.current) {
                              window.removeEventListener('pointermove', awayMoveRef.current)
                            }
                            const onMove = (ev: PointerEvent) => {
                              if (ev.composedPath().includes(button)) return
                              window.removeEventListener('pointermove', onMove)
                              if (awayMoveRef.current === onMove) awayMoveRef.current = null
                              if (pinnedLeaveRef.current === `away:${id}`) pinnedLeaveRef.current = null
                              setRestingId((current) => (current === id ? null : current))
                            }
                            awayMoveRef.current = onMove
                            window.addEventListener('pointermove', onMove)
                            return
                          }
                          setRestingId((current) => (current === id ? null : current))
                        }}
                        onFocus={() => trackHover(id)}
                        onBlur={() => trackHover(null)}
                      >
                        <img src={c.url} alt={c.spec.title} draggable={false} />
                      </button>
                    )
                  })}
                </div>
                {choosing && selectedId && (
                  <button
                    type="button"
                    className="tactics-lock-in"
                    disabled={!selectedId}
                    onClick={lockInTactic}
                  >
                    <span>✓ Ready</span>
                  </button>
                )}
              </>
            )}
          </section>
          {open && alt && focused && (
            <div className="tactics-hand-peek" role="img" aria-label={`${focused.spec.title} close-up`}>
              <img src={focused.url} alt={focused.spec.title} />
            </div>
          )}
        </>
      </Html>}
    </>
  )
}
