import { BY_ID, CATALOG, type ComponentSpec } from './componentCatalog'

// Library-only visual collection. Master approval does not register a gameplay asset.
export const WOOD_DEFENSE_APPROVED = {
  id: 'wood-defense-recessed',
  title: 'Wood Defense Die — Approved',
  category: 'Dice',
  color: '#92704b',
  faces: [...BY_ID.wood.faces!],
  text: ['Approved for the Master Design Lab visual collection on December 11, 2026. The previous version remains in the game.', 'Four shield faces and four plain wood faces, with recessed shield mounts.'],
  note: 'Approved by Spencer. Daily-game integration is separate; its current die and all rules remain unchanged.',
  status: 'approved',
  previousVersion: 'wood',
  modelUrl: '/approved/dice/wood-defense-recessed/wood-defense-die.glb',
  thumbnailUrl: '/approved/dice/wood-defense-recessed/preview.png',
  faceCheckUrl: '/approved/dice/wood-defense-recessed/eight-face-check.png',
} satisfies ComponentSpec & {
  status: 'approved'; previousVersion: string; modelUrl: string; thumbnailUrl: string; faceCheckUrl: string;
}

export const LIBRARY_CATALOG: ComponentSpec[] = CATALOG.flatMap(component =>
  component.id === 'wood' ? [component, WOOD_DEFENSE_APPROVED] : [component],
)
export const LIBRARY_BY_ID = Object.fromEntries(LIBRARY_CATALOG.map(component => [component.id, component])) as Record<string, ComponentSpec>
