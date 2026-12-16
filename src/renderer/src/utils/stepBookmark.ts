import type { DuelPuzzleState, DuelStep } from '@shared/index'

export function withStepBookmark(
  state: DuelPuzzleState,
  stepId: string,
  bookmark: DuelStep['bookmark']
): DuelPuzzleState {
  const steps = state.steps
  const index = steps?.findIndex((step) => step.id === stepId) ?? -1
  if (!steps || index < 0) return state
  const name = bookmark?.name.trim()
  const note = bookmark?.note?.trim() || undefined
  if (bookmark && !name) return state
  const step = steps[index]
  if (step.bookmark?.name === name && step.bookmark?.note === note) return state
  const next = steps.slice()
  next[index] = { ...step, bookmark: name ? { name, note } : undefined }
  return { ...state, steps: next }
}
