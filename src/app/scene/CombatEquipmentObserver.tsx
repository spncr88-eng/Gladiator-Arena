import { useEffect } from 'react'
import { useEquipmentCards } from './TabletopPieces'
import type { CardPlacement } from './tabletopEquipment'

export function CombatEquipmentObserver({ onChange }: { onChange?: (cards: readonly CardPlacement[]) => void }) {
  const cards = useEquipmentCards()
  useEffect(() => { onChange?.(cards) }, [cards, onChange])
  return null
}
