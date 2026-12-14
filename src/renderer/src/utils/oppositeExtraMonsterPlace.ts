import {
  CardLocation,
  extraMonsterZonePlaces,
  MASTER_RULES,
  type RequestPlace,
  type FieldCard
} from '@shared/index'
import type { DuelStore } from '../stores/duel/types'

export function oppositeExtraMonsterPlace(
  card: FieldCard,
  { state }: DuelStore
): RequestPlace | null {
  if (card.location !== CardLocation.MZONE || !MASTER_RULES[state.masterRule].hasEMZ) return null

  const { left, right } = extraMonsterZonePlaces(card.controller)
  const target = [left, right].find(([current]) => current.sequence === card.sequence)?.[1]
  if (!target) return null
  const occupied = state.cards.some(
    (other) =>
      other.controller === target.controller &&
      other.location === target.location &&
      other.sequence === target.sequence
  )
  return occupied ? null : target
}
