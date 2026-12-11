import { BY_ID, CATALOG, type ComponentSpec } from './componentCatalog'

// Library-only visual reviews. Never add these entries to the gameplay catalog.
export const WOOD_DEFENSE_CANDIDATE = {
  id: 'wood-defense-review-candidate',
  title: 'Wood Defense Die — Review Candidate',
  category: 'Dice',
  color: '#92704b',
  faces: [...BY_ID.wood.faces!],
  text: ['Unapproved visual review candidate. The current approved wooden Defense die remains in use.', 'Four shield faces and four plain wood faces, with recessed shield mounts.'],
  note: 'Awaiting explicit approval. Previewing or comparing this candidate does not promote it or change the game.',
  status: 'unapproved',
  approvedCounterpart: 'wood',
  modelUrl: '/experiments/wood-defense-die-review/wood-defense-die-review-candidate.glb',
  thumbnailUrl: '/experiments/wood-defense-die-review/preview.png',
  faceCheckUrl: '/experiments/wood-defense-die-review/eight-face-check.png',
} satisfies ComponentSpec & {
  status: 'unapproved'; approvedCounterpart: string; modelUrl: string; thumbnailUrl: string; faceCheckUrl: string;
}

export const LIBRARY_CATALOG: ComponentSpec[] = CATALOG.flatMap(component =>
  component.id === 'wood' ? [component, WOOD_DEFENSE_CANDIDATE] : [component],
)
export const LIBRARY_BY_ID = Object.fromEntries(LIBRARY_CATALOG.map(component => [component.id, component])) as Record<string, ComponentSpec>
