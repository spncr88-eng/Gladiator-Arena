import { BY_ID } from '../../scene/playerBoardLab/componentCatalog'
import { originalCardUrl } from '../../scene/cardRendering/cardArtwork'
import type { MiniatureId } from '../../scene/gladiatorModels'

/** Face and upper-shoulder windows in the original cards; no derived or replacement art. */
const crops: Record<MiniatureId, string> = {
  felix: '410 155 340 440', cassius: '410 48 340 440', varro: '430 48 340 440',
  decimus: '430 48 340 440', titus: '400 48 340 440', livia: '380 48 340 440',
  brutus: '390 48 340 440', talon: '390 48 340 440',
}

export function CombatPortrait({ character, name }: { character: MiniatureId; name: string }) {
  const card = BY_ID[character]
  return <svg className="combatant-panel__portrait" viewBox={crops[character]} preserveAspectRatio="xMidYMid slice"
    role="img" aria-label={`${name} portrait`}>
    <image href={originalCardUrl(card)} width={card.rect?.[2]} height={card.rect?.[3]}/>
  </svg>
}
