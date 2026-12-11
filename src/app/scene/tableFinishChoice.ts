import { isTableFinishId, type TableFinishId } from './tableFinishes'

const STORAGE_KEY = 'arena-table-finish'

function readStoredFinish(): TableFinishId {
  try {
    const saved = globalThis.localStorage?.getItem(STORAGE_KEY)
    if (saved && isTableFinishId(saved)) return saved
  } catch {
    /* Private mode keeps espresso for this visit. */
  }
  return 'espresso'
}

function writeStoredFinish(id: TableFinishId): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, id)
  } catch {
    /* The choice still applies for this visit. */
  }
}

const listeners = new Set<() => void>()
let current = readStoredFinish()

export function getTableFinishId(): TableFinishId {
  return current
}

export function subscribeTableFinish(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function setTableFinish(id: TableFinishId): void {
  if (id === current) return
  current = id
  writeStoredFinish(id)
  for (const listener of listeners) listener()
}
