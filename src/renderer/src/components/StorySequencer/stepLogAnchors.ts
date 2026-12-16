import type { StepLogItem } from './stepLogItems'

export function stepLogAnchors(items: StepLogItem[]): Map<string, number> {
  const anchors = new Map<string, number>()
  items.forEach((item, index) => {
    const previous = anchors.get(item.step.id)
    if (previous === undefined || (item.kind === 'step' && items[previous].kind !== 'step')) {
      anchors.set(item.step.id, index)
    }
  })
  return anchors
}
