import { Suspense, useMemo, type ComponentProps } from 'react'
import { useGLTF, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { HeroBoardCards, type HeroBoard } from '../playerBoardLab/HeroBoard'
import { CARD_BACK_URL } from '../playerBoardLab/cardBacks'
import { SeatedInventoryDie } from './SeatedInventoryDie'
import { TabletopPiece, useEquipmentCards } from '../TabletopPieces'
import { equipmentDice } from '../tabletopEquipment'
import { boardTrackDice } from '../boardDiceInventory'
import { useDiceBox } from '../DiceBoxContext'
import { DigitalVitals } from '../digitalVitals/DigitalVitals'
import { createAdjustableCardFloors } from './CardSlotFloors'
import { createOuterRimFinish } from './outerRimFinish'
import { blackLayout, blackReactions, blackDiePositions, BLACK_BOARD_FIT as fit, BLACK_BOARD_SETTINGS as saved } from './layout'
import { HERO } from '../playerBoardLab/heroLayout'

type Props = ComponentProps<typeof HeroBoard>
const prepared = new WeakMap<THREE.Group, THREE.Group>()
const noRaycast = () => {}

function ImportedShell() {
  const { scene } = useGLTF('/models/props/black-player-board/board.glb')
  const model = useMemo(() => {
    let template = prepared.get(scene)
    if (!template) {
      const floors = createAdjustableCardFloors(scene, {
        scale: fit.model.scale, position: fit.model.position as [number, number, number], rotation: fit.model.rotation as [number, number, number],
      }, HERO.unitsPerMm)
      floors.setHeights(saved.cardFloorHeightsMm, saved.equipmentSlotSettings, saved.reactionSlotEdges)
      template = floors.model
      // Floor setup owns cloned materials; chain the approved finish before world placement.
      createOuterRimFinish(template, {
        scale: fit.model.scale, position: fit.model.position as [number, number, number], rotation: fit.model.rotation as [number, number, number],
      }).setSatin(true)
      // The shell is decorative; selection stays with cards and inventory pieces.
      template.traverse(object => { if (object instanceof THREE.Mesh) object.raycast = noRaycast })
      prepared.set(scene, template)
    }
    const clone = template.clone(true)
    clone.traverse(object => { if (object instanceof THREE.Mesh) object.raycast = noRaycast })
    return clone
  }, [scene])
  return <group position={fit.model.position as [number, number, number]} rotation={fit.model.rotation as [number, number, number]} scale={fit.model.scale}>
    <primitive object={model} dispose={null}/>
  </group>
}

function Contents({ settings, player, loadout, resources, onCards, onInspect }: Props) {
  const back = useTexture(CARD_BACK_URL)
  const box = useDiceBox(), equipped = useEquipmentCards()
  const supplied = player ? equipmentDice(equipped, player) : []
  return <>
    <HeroBoardCards settings={settings} player={player} loadout={loadout} back={back}
      onCards={onCards} onInspect={onInspect} layout={blackLayout} reactionPositions={blackReactions}/>
    {resources && <DigitalVitals resources={resources} screen={{ ...fit.screen,
      position: fit.screen.position as [number, number, number], rotation: fit.screen.rotation as [number, number, number] }}/> }
    {blackLayout.tracks.map(track => {
      const dice = loadout ? loadout.dice.filter(die => die.track === track.id).slice(0, 10) : boardTrackDice(track, settings, supplied, player)
      const positions = blackDiePositions(track)
      return <group key={track.id}>
        {box && player && <mesh position={[track.x, .83, track.z - .45]} rotation={[-Math.PI / 2, 0, 0]}
          onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); box.load(player, track.id, dice.map(die => die.color)) }}>
          <planeGeometry args={[track.width, .25]}/><meshBasicMaterial transparent opacity={0} depthWrite={false}/>
        </mesh>}
        {dice.map((die, i) => <Suspense key={die.key} fallback={null}><TabletopPiece dieTrack={track.id} position={[positions[i].x, positions[i].y, positions[i].z]}>
          <group userData={{ attackTrayDie: { team: player, track: track.id, color: die.color } }}>
            <SeatedInventoryDie id={die.color} index={i} weapon={settings.weapon}/>
          </group>
        </TabletopPiece></Suspense>)}
      </group>
    })}
  </>
}

/** Live adapter: approved shell and saved fit, existing game state and interactions. */
export function BlackPlayerBoard(props: Props) {
  return <group name="Approved_Black_Player_Board">
    {/* Cheap contact surface for unslotted drops; detailed shell never blocks selection. */}
    <mesh position={[0, .77, 0]}>
      <boxGeometry args={[18, .02, 9]}/><meshBasicMaterial transparent opacity={0} colorWrite={false} depthWrite={false}/>
    </mesh>
    <Suspense fallback={null}><ImportedShell/></Suspense>
    <Suspense fallback={null}><Contents {...props}/></Suspense>
  </group>
}
