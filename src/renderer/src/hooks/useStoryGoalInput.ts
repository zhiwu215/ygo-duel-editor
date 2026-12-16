import type { KeyboardEvent } from 'react'
import type { StoryGoal } from '@shared/index'
import { useDuelStore } from '../stores/useDuelStore'

interface StoryGoalInput {
  changeText: (text: string) => void
  check: (done: boolean) => void
  remove: () => void
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void
}

export function useStoryGoalInput(goal: StoryGoal): StoryGoalInput {
  const save = useDuelStore((s) => s.saveStoryGoal)
  const discard = useDuelStore((s) => s.removeStoryGoal)
  const changeText = (text: string): void => {
    if (goal.done === undefined && !text) discard(goal.id)
    else save({ ...goal, text })
  }
  const remove = (): void => discard(goal.id)
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
    event.stopPropagation()
    if (!(event.ctrlKey || event.metaKey || event.altKey)) return
    event.preventDefault()
    const input = event.currentTarget
    input.setRangeText('\n', input.selectionStart, input.selectionEnd, 'end')
    changeText(input.value)
  }

  return { changeText, check: (done) => save({ ...goal, done }), remove, onKeyDown }
}
