import { originalCardBack } from '../cardRendering/cardArtwork'
import type { HeroCardAsset } from './heroAssets'
export const CARD_BACK_URL = '/models/props/player-board-lab/hero/card-back-crest.png'
/** Shared native-resolution back. Every card category inherits this behavior. */
export function attachCardBacks(cards: Record<string, HeroCardAsset>, source: HTMLImageElement, _options: {dataUrls?: boolean; fast?: boolean} = {}) {
  const back = originalCardBack(source)
  for (const card of Object.values(cards)) {
    if (card.backMap) continue
    card.backMap = back; card.backUrl = CARD_BACK_URL
  }
  return cards
}
