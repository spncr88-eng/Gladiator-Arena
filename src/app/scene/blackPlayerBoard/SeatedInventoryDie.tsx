import { useMemo } from 'react'
import { Mesh } from 'three'
import { ApprovedDie, useApprovedDie } from '../../dice/approved/ApprovedDie'
import { approvedDice, approvedDieId, approvedFaceIndex, type ApprovedDieId } from '../../dice/approved/approvedDice'
import { BoardToken } from '../playerBoardLab/BoardToken'
import { BY_ID } from '../playerBoardLab/componentCatalog'
import { HERO } from '../playerBoardLab/heroLayout'
import { BLACK_BOARD_SETTINGS } from './layout'
import seats from './dice-seats.json'

const noRaycast = () => {}
function FittedDie({ id, index }: { id: ApprovedDieId; index: number }) {
  const asset = useApprovedDie(id), fit = seats[id], seat = fit.seats[index % fit.seats.length]
  const normals = useMemo(() => BY_ID[id].faces!.map((face, i) => asset.normals[approvedFaceIndex(id, face, i)]!), [asset.normals, id])
  const model = useMemo(() => {
    // The shared convex hull handles picking, avoiding rays through sculpt details.
    asset.model.traverse(object => { if (object instanceof Mesh) object.raycast = noRaycast })
    return asset.model
  }, [asset.model])
  return <mesh name={`${id}_Seated_D8`} userData={{ rollNormals: normals, rollSymbols: BY_ID[id].faces }}
    geometry={asset.geometry} material={asset.material} dispose={null}
    scale={fit.scale / approvedDice[id].scale} quaternion={seat.quaternion as [number, number, number, number]}
    position={[seat.offset[0], seat.offset[1] + BLACK_BOARD_SETTINGS.dieSeatingHeightMm * HERO.unitsPerMm, seat.offset[2]]}>
    <primitive object={model} dispose={null}/>
  </mesh>
}

/** Inventory and row loading stay unchanged; approved dice occupy the measured sockets. */
export function SeatedInventoryDie({ id, index, weapon }: { id: string; index: number; weapon?: string }) {
  const approved = approvedDieId(id)
  if (approved) return index < 7 ? <FittedDie id={approved} index={index}/>
    : <ApprovedDie id={approved} faces={BY_ID[approved].faces!} diameter={.48} index={index}/>
  return <BoardToken id={id} weapon={weapon}/>
}
