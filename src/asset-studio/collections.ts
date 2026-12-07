/**
 * Game / theme collections registered in Asset Studio.
 * The shell is collection-agnostic — Gladiator Arena is the first entry, not the host.
 */
export type StudioCollection = {
  id: string
  label: string
  /** Applied to the studio root so CSS tokens scope per collection. */
  themeClass: string
}

export const STUDIO_COLLECTIONS: readonly StudioCollection[] = [
  {
    id: 'gladiator-arena',
    label: 'Gladiator Arena',
    themeClass: 'theme-gladiator-arena',
  },
] as const

export const DEFAULT_COLLECTION_ID = STUDIO_COLLECTIONS[0]!.id

export function findCollection(id: string | null | undefined): StudioCollection {
  return STUDIO_COLLECTIONS.find((c) => c.id === id) ?? STUDIO_COLLECTIONS[0]!
}
