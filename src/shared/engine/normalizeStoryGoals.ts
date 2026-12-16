import type { StoryGoal } from '../types/storyGoal'

export function normalizeStoryGoals(input: unknown): StoryGoal[] | undefined {
  if (!Array.isArray(input)) return undefined
  return input.flatMap((goal): StoryGoal[] => {
    if (!goal || typeof goal.id !== 'string') return []
    if (goal.id === 'first' && goal.text === '' && !goal.done) return []
    if (typeof goal.text === 'string') return [goal]
    if (typeof goal.title !== 'string') return []
    const text = goal.note ? goal.title + '\n' + goal.note : goal.title
    return [
      {
        id: goal.id,
        text,
        done: goal.done === true,
        ...(goal.stepId ? { stepId: goal.stepId } : {}),
        ...(goal.payoffId ? { payoffId: goal.payoffId } : {})
      }
    ]
  })
}
