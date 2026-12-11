import { BY_ID, CATALOG, type ComponentSpec } from './componentCatalog'

// Library-only visual collection. Master approval does not register a gameplay asset.
export const WOOD_DEFENSE_APPROVED = {
  id: 'wood-defense-black-walnut',
  title: 'Wood Defense Die — Approved',
  category: 'Dice',
  color: '#493c32',
  faces: [...BY_ID.wood.faces!],
  text: ['Approved for the Master Design Lab visual collection on December 11, 2026. The previous version remains in the game.', 'Black Walnut v1.1: darker wood body, original round buckler and bright bronze center. Four shield faces and four plain wood faces with unchanged recessed mounts.'],
  note: 'Approved by Spencer. Daily-game integration is separate; its current die and all rules remain unchanged.',
  status: 'approved',
  previousVersion: 'wood',
  downloadBytes: 307807880,
  modelUrl: '/approved/dice/wood-defense-black-walnut/wood-defense-die.glb',
  thumbnailUrl: '/approved/dice/wood-defense-black-walnut/preview.png',
  faceCheckUrl: '/approved/dice/wood-defense-black-walnut/eight-face-check.png',
} satisfies ComponentSpec & {
  status: 'approved'; previousVersion: string; downloadBytes: number; modelUrl: string; thumbnailUrl: string; faceCheckUrl: string;
}

export const LIBRARY_CATALOG: ComponentSpec[] = CATALOG.flatMap(component =>
  component.id === 'wood' ? [component, WOOD_DEFENSE_APPROVED] : [component],
)
export const LIBRARY_BY_ID = Object.fromEntries(LIBRARY_CATALOG.map(component => [component.id, component])) as Record<string, ComponentSpec>
