import {
  ACTION_TYPE_NAMES,
  CardLocation,
  LOCATION_NAMES,
  POSITION_NAMES,
  isPileLocation,
  type DuelStep,
  type EngineTimelineNode,
  type LightweightCardSnapshot
} from '@shared/index'
import { cardLocationLabel } from './cardLocationLabel'
import { isSameZoneSlot } from './engineCardPosition'

type Card = LightweightCardSnapshot

export interface CardHistoryEntry {
  step?: DuelStep
  index: number
  label: string
}

interface CardHistorySource {
  instanceId: string
  engineId?: string
  masterRule: number
  opening?: Card[]
  steps: DuelStep[]
  timeline: EngineTimelineNode[]
  replay: boolean
}

function place(card: Card): string {
  const zone =
    isPileLocation(card.location) || card.location === CardLocation.HAND
      ? LOCATION_NAMES[card.location]
      : cardLocationLabel(card.location, card.sequence)
  return (card.controller === 0 ? '我方' : '对方') + zone
}

function change(before: Card | undefined, after: Card | undefined): string | undefined {
  if (!before || !after) return undefined
  const from = place(before)
  const to = place(after)
  if (from !== to) return from + ' → ' + to
  if (before.position !== after.position) {
    const position = POSITION_NAMES[after.position]
    return position ? to + ' · ' + position : '表示形式变化'
  }
  return undefined
}

type Slot = Pick<Card, 'controller' | 'location' | 'sequence'>

function slotMatcher(
  board: Card[] | undefined,
  card: Card | undefined,
  masterRule: number
): (ref: Slot) => boolean {
  const same = (a: Slot, b: Slot): boolean =>
    a.controller === b.controller && isSameZoneSlot(masterRule, a, b)
  return (ref: Slot): boolean =>
    !!card && same(card, ref) && !board?.some((other) => other !== card && same(other, ref))
}

function stepRoles(
  step: DuelStep,
  fromSlot: (ref: Slot) => boolean,
  toSlot: (ref: Slot) => boolean,
  matches: (id?: string) => boolean
): Set<string> {
  const labels = new Set<string>()
  const target = step.actionType === 'ATTACK' ? '成为攻击对象' : '成为对象'
  if (matches(step.targetInstanceId)) labels.add(target)
  if (step.costInstanceIds?.some(matches)) labels.add('作为代价')
  for (const event of step.logEvents ?? []) {
    if (event.kind === 'attack') {
      if (fromSlot(event.attacker)) labels.add('攻击宣言')
      if (event.defender && fromSlot(event.defender)) labels.add('成为攻击对象')
    } else if (event.kind === 'target' && event.cards.some(fromSlot)) {
      labels.add('成为对象')
    } else if (
      event.kind === 'move' &&
      event.move.cost &&
      event.move.from &&
      fromSlot(event.move.from) &&
      toSlot(event.move.to)
    ) {
      labels.add('作为代价')
    } else if (event.kind === 'activate' && fromSlot(event.from ?? event.card)) {
      labels.add('发动')
    }
  }
  const from =
    step.fromController !== undefined &&
    step.fromLocation !== undefined &&
    step.fromSequence !== undefined &&
    fromSlot({
      controller: step.fromController,
      location: step.fromLocation,
      sequence: step.fromSequence
    })
  const direct = step.instanceId
    ? matches(step.instanceId)
    : step.manualOps?.length
      ? step.manualOps.some(
          (op) => (op.type === 'move' || op.type === 'position') && matches(op.instanceId)
        )
      : from
  if (direct && step.actionType !== 'EVENT') {
    labels.add(ACTION_TYPE_NAMES[step.actionType])
  }
  return labels
}

export function buildCardHistory(source: CardHistorySource): CardHistoryEntry[] {
  const { steps, instanceId, engineId, masterRule, timeline, replay } = source
  const matches = (id?: string): boolean => !!id && (id === instanceId || id === engineId)
  const find = (board?: Card[]): Card | undefined => board?.find((card) => matches(card.instanceId))
  const boards = new Map(timeline.map((node) => [node.id, node.boardState.allCards]))
  const entries: CardHistoryEntry[] = []
  let previous = replay ? timeline[0]?.boardState.allCards : source.opening
  let before = find(previous)
  if (before) entries.push({ index: -1, label: '初始位置 · ' + place(before) })
  let gap = false
  steps.forEach((step, index) => {
    const actId = step.endActId ?? step.actId
    const board = step.boardAfter ?? (actId ? boards.get(actId) : undefined)
    const after = find(board)
    const labels = stepRoles(
      step,
      slotMatcher(previous, before, masterRule),
      slotMatcher(board, after, masterRule),
      matches
    )
    const movement = change(before, after)
    if (movement) labels.add(movement)
    if (after && !before) labels.add((gap ? '重新记录于' : '首次记录于') + place(after))
    if (
      before &&
      !after &&
      (board || (step.actionType !== 'TURN_CHANGE' && step.actionType !== 'PHASE_CHANGE'))
    ) {
      labels.add('后续位置未记录')
      gap = true
      before = undefined
    }
    if (labels.size) entries.push({ step, index, label: [...labels].join(' · ') })
    if (board) {
      previous = board
      before = after
    }
  })
  return entries
}
