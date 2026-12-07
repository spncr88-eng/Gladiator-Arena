import { useCallback, useMemo, useState } from 'react'
import { MiniatureGalleryView } from '../app/scene/MiniatureGalleryView'
import { UiStudioTab } from '../ui-studio/UiStudioTab'
import '../ui-studio/collections/gladiator-arena/tokens.css'
import {
  DEFAULT_COLLECTION_ID,
  findCollection,
  STUDIO_COLLECTIONS,
} from './collections'
import { parseStudioTab, STUDIO_TABS, type StudioTabId } from './tabs'
import './AssetStudioApp.css'

function readTabFromUrl(): StudioTabId {
  const params = new URLSearchParams(location.search)
  return parseStudioTab(params.get('tab'))
}

function readCollectionFromUrl(): string {
  const params = new URLSearchParams(location.search)
  return params.get('collection') ?? DEFAULT_COLLECTION_ID
}

function writeUrl(tab: StudioTabId, collectionId: string) {
  const params = new URLSearchParams(location.search)
  params.set('tab', tab)
  params.set('collection', collectionId)
  const next = `${location.pathname}?${params.toString()}`
  history.replaceState(null, '', next)
}

/**
 * Generic Asset Studio shell: collection picker + studio tabs.
 * Not hardcoded to a single game — themes come from registered collections.
 */
export function AssetStudioApp() {
  const [tab, setTab] = useState<StudioTabId>(readTabFromUrl)
  const [collectionId, setCollectionId] = useState(readCollectionFromUrl)
  const collection = useMemo(() => findCollection(collectionId), [collectionId])

  const selectTab = useCallback(
    (next: StudioTabId) => {
      setTab(next)
      writeUrl(next, collectionId)
    },
    [collectionId],
  )

  const selectCollection = useCallback(
    (nextId: string) => {
      setCollectionId(nextId)
      writeUrl(tab, nextId)
    },
    [tab],
  )

  return (
    <div className={`asset-studio ${collection.themeClass}`}>
      <header className="asset-studio__bar">
        <div className="asset-studio__brand">
          <span className="asset-studio__product">Asset Studio</span>
          <label className="asset-studio__collection">
            Collection
            <select
              aria-label="Game collection"
              value={collection.id}
              onChange={(e) => selectCollection(e.target.value)}
            >
              {STUDIO_COLLECTIONS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <nav className="asset-studio__tabs" aria-label="Asset Studio tabs">
          {STUDIO_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={
                tab === t.id
                  ? 'asset-studio__tab asset-studio__tab--active'
                  : 'asset-studio__tab'
              }
              aria-current={tab === t.id ? 'page' : undefined}
              onClick={() => selectTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <a className="asset-studio__arena" href="/?cam=table">
          Open arena
        </a>
      </header>
      <div className="asset-studio__body">
        {tab === 'miniatures' ? <MiniatureGalleryView /> : <UiStudioTab />}
      </div>
    </div>
  )
}
