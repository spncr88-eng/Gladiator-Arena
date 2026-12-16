import { useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import type { DraftInventory } from '../openingDraft/draftHandoff'
import type { Player } from './tabletopEquipment'
import { Card } from './playerBoardLab/HeroBoard'
import { originalCardArtwork } from './cardRendering/cardArtwork'
import { BY_ID, COMPONENT_ROOT } from './playerBoardLab/componentCatalog'
import { CARD_BACK_URL } from './playerBoardLab/cardBacks'
import { blackCards, blackReactions } from './blackPlayerBoard/layout'
import { HERO } from './playerBoardLab/heroLayout'

const ignore = () => {}
function DraftCard({ id, player, cardKey, slot, x, z }: {
  id: string; player: Player; cardKey: string; slot?: typeof blackCards[number]; x?: number; z?: number
}) {
  const spec = BY_ID[id]
  const source = useTexture(spec.imageUrl ?? COMPONENT_ROOT + spec.sheet + '.png')
  const back = useTexture(CARD_BACK_URL)
  const asset = useMemo(() => ({ ...originalCardArtwork(source.image as HTMLImageElement, spec), backMap: back }), [source, spec, back])
  const position = slot ?? { id: 'weapon' as const, label: spec.title, x: x!, z: z!, y: .01,
    width: HERO.equipmentMm.width * HERO.unitsPerMm, depth: HERO.equipmentMm.height * HERO.unitsPerMm }
  return <Card slot={position} asset={asset} player={player} cardKey={cardKey}
    cardSlot={slot?.id ?? 'loose'} inspectionId={'component:' + id} onInspect={ignore}/>
}

/** Physical copies stay mounted through every phase; equipment and poses stay with their keys. */
export function DraftedCards({ inventory, player }: { inventory: DraftInventory; player: Player }) {
  const hand = inventory[player]
  if (!hand) return null
  return <>
    <DraftCard id={hand.gladiator} player={player} cardKey={`${player}:draft:gladiator`} slot={blackCards.find(s => s.id === 'gladiator')!}/>
    {hand.cards.map((id, i) => <DraftCard key={i} id={id} player={player} cardKey={`${player}:draft:${i}`} x={(i - 2) * 2.6} z={7}/>) }
    {['dodge-1', 'block'].map((id, i) => <DraftCard key={id} id={id} player={player} cardKey={`${player}:draft:reaction:${i}`}
      slot={{ ...blackReactions[i], id: `reaction-${i}` as typeof blackCards[number]['id'], label: id }}/>) }
  </>
}
