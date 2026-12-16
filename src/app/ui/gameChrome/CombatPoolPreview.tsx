import { Suspense, useMemo } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrthographicCamera } from '@react-three/drei'
import { Box3, Vector3 } from 'three'
import { useApprovedDie } from '../../dice/approved/ApprovedDie'
import { approvedDieId, type ApprovedDieId } from '../../dice/approved/approvedDice'
import type { PanelDicePool } from './combatPanelModel'

function PoolDie({ id, x, y }: { id: ApprovedDieId; x: number; y: number }) {
  const { model } = useApprovedDie(id)
  const scale = useMemo(() => {
    const size = new Box3().setFromObject(model).getSize(new Vector3())
    return .78 / Math.max(size.x, size.y, size.z)
  }, [model])
  return <group position={[x, y, 0]} rotation={[.25, -.35, .12]} scale={scale}><primitive object={model} dispose={null}/></group>
}

function FitPool({ columns, rows }: { columns: number; rows: number }) {
  const size = useThree(state => state.size)
  const zoom = Math.max(1, Math.min((size.width - 12) / columns, (size.height - 8) / (rows * 1.05)))
  return <OrthographicCamera makeDefault position={[0, 0, 8]} zoom={zoom}/>
}

/** Uses the same finalized models as the table, mounted only while a rating is inspected. */
export default function CombatPoolPreview({ pool }: { pool: PanelDicePool }) {
  const dice = pool.flatMap(entry => Array.from({ length: entry.count }, () => approvedDieId(entry.color))).filter(id => id !== undefined)
  const columns = Math.min(6, dice.length), rows = Math.ceil(dice.length / 6)
  if (!dice.length) return null
  return <div className="combatant-panel__dice-preview" style={{ height: rows * 52.08 }} aria-hidden="true">
    <Canvas orthographic frameloop="demand" dpr={[1, 1.5]} camera={{ position: [0, 0, 8], zoom: 58 }}
      gl={{ alpha: true, antialias: true }} fallback={<span>Dice pool listed below</span>}>
      <FitPool columns={columns} rows={rows}/>
      <ambientLight intensity={1.4}/><directionalLight position={[2, 4, 6]} intensity={3}/>
      <Suspense fallback={null}>{dice.map((id, index) => <PoolDie key={`${id}-${index}`} id={id}
        x={(index % 6 - (columns - 1) / 2) * .95} y={((rows - 1) / 2 - Math.floor(index / 6)) * 1.05}/>)}</Suspense>
    </Canvas>
  </div>
}
