import { useLayoutEffect, useState, type ComponentProps } from 'react'
import { Html } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import type { GoldDistributionId, PlaytestSettings } from '../../data'
import type { RolledFace } from '../../rules'
import { DiceTrayContents } from '../dice/DiceTrayContents'
import { TRAY } from '../dice/CombatDie'
import type { TrayFrame } from '../dice/trayFrame'
import { TABLE } from './TableSurface'

/**
 * Drei Html can apply a wrong distanceFactor scale on the first layout pass
 * (fixed only after the camera moves). Defer mount one frame and remount when
 * the canvas size settles so fresh loads match post-orbit sizing.
 */
function StableHtml(props: ComponentProps<typeof Html>) {
  const { camera, invalidate, size } = useThree()
  const [ready, setReady] = useState(false)
  useLayoutEffect(() => {
    setReady(false)
    const id = requestAnimationFrame(() => {
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      invalidate()
      setReady(true)
    })
    return () => cancelAnimationFrame(id)
  }, [camera, invalidate, size.width, size.height])
  if (!ready) return null
  return <Html key={`${size.width}x${size.height}`} {...props} />
}

export type DiceStationControls = {
  playtest: PlaytestSettings
  rolling: boolean
  totalDice: number
  onRedCount: (n: number) => void
  onBlueCount: (n: number) => void
  onBlackCount: (n: number) => void
  onGreenCount: (n: number) => void
  onBronzeCount: (n: number) => void
  onSilverCount: (n: number) => void
  onGoldCount: (n: number) => void
  onGoldDistribution: (d: GoldDistributionId) => void
  onRoll: () => void
}

export type DiceStationState = {
  rolls: RolledFace[]
  tossNonce: number
  onDieSettled: (id: number) => void
  controls: DiceStationControls
}

/**
 * World placement: near the +X / +Z table corner, inset from the edges
 * so the tray doesn't kiss the rim.
 *
 * Physics uses DICE_STATION_FRAME explicitly — Rapier setTranslation is
 * world-space and does not inherit this group transform.
 */
const TRAY_SCALE = 0.92
const EDGE_INSET = 1.65
export const DICE_STATION_POS: [number, number, number] = [
  TABLE.width / 2 - EDGE_INSET - TRAY.halfW * TRAY_SCALE,
  TABLE.topY + 0.04,
  TABLE.depth / 2 - EDGE_INSET - TRAY.halfD * TRAY_SCALE,
]
export const DICE_STATION_FRAME: TrayFrame = {
  origin: DICE_STATION_POS,
  scale: TRAY_SCALE,
}

const MAX = 8

function ColorStepper({
  label,
  className,
  value,
  rolling,
  onChange,
}: {
  label: string
  className: string
  value: number
  rolling: boolean
  onChange: (n: number) => void
}) {
  return (
    <div className="table-dice-row">
      <span className={`table-dice-label ${className}`}>{label}</span>
      <button
        type="button"
        className="table-dice-chip"
        disabled={rolling || value <= 0}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <span className="table-dice-count">{value}</span>
      <button
        type="button"
        className="table-dice-chip"
        disabled={rolling || value >= MAX}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  )
}

type Props = {
  station: DiceStationState
}

/**
 * Physical dice tray on the table + HTML controls beside it.
 * Sits outside the hex cluster; does not change board rules.
 */
export function TableDiceStation({ station }: Props) {
  const { playtest, rolling, totalDice } = station.controls
  const c = station.controls

  return (
    <group position={DICE_STATION_POS}>
      {/* Scale tray slightly so it reads as a table accessory.
          Dice physics use DICE_STATION_FRAME (world) — not parent transforms. */}
      <group scale={TRAY_SCALE}>
        <DiceTrayContents
          rolls={station.rolls}
          redDistribution={playtest.redDistribution}
          goldDistribution={playtest.goldDistribution}
          tossNonce={station.tossNonce}
          onDieSettled={station.onDieSettled}
          trayFrame={DICE_STATION_FRAME}
        />
      </group>

      {/* Keep controls beside the outer tray edge, clear of playable hexes. */}
      <StableHtml
        center
        position={[TRAY.halfW * TRAY_SCALE + 0.5, 2.5, 0]}
        distanceFactor={10}
        style={{ pointerEvents: 'auto', userSelect: 'none' }}
        zIndexRange={[40, 0]}
      >
        <div
          className="table-dice-panel"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="table-dice-title">Dice box</div>
          <div className="table-dice-section">Offensive</div>
          <ColorStepper
            label="Red"
            className="die-red"
            value={playtest.redDiceCount}
            rolling={rolling}
            onChange={c.onRedCount}
          />
          <ColorStepper
            label="Black"
            className="die-black"
            value={playtest.blackDiceCount}
            rolling={rolling}
            onChange={c.onBlackCount}
          />
          <ColorStepper
            label="Blue"
            className="die-blue"
            value={playtest.blueDiceCount}
            rolling={rolling}
            onChange={c.onBlueCount}
          />
          <ColorStepper
            label="Green"
            className="die-green"
            value={playtest.greenDiceCount}
            rolling={rolling}
            onChange={c.onGreenCount}
          />
          <div className="table-dice-section">Armor</div>
          <ColorStepper
            label="Bronze"
            className="die-bronze"
            value={playtest.bronzeDiceCount}
            rolling={rolling}
            onChange={c.onBronzeCount}
          />
          <ColorStepper
            label="Silver"
            className="die-silver"
            value={playtest.silverDiceCount}
            rolling={rolling}
            onChange={c.onSilverCount}
          />
          <ColorStepper
            label="Gold"
            className="die-gold"
            value={playtest.goldDiceCount}
            rolling={rolling}
            onChange={c.onGoldCount}
          />
          <div className="table-dice-row">
            <span className="table-dice-label">Gold</span>
            {(['doubleHeavy', 'singleHeavy'] as const).map((id) => (
              <button
                key={id}
                type="button"
                className={
                  playtest.goldDistribution === id
                    ? 'table-dice-chip active'
                    : 'table-dice-chip'
                }
                disabled={rolling}
                onClick={() => c.onGoldDistribution(id)}
              >
                {id === 'doubleHeavy' ? 'A' : 'B'}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="table-dice-roll"
            disabled={rolling || totalDice <= 0}
            onClick={c.onRoll}
          >
            {rolling ? 'Rolling…' : `Roll ${totalDice || 0}`}
          </button>
        </div>
      </StableHtml>
    </group>
  )
}
