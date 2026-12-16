import type { StateCreator } from 'zustand'
import type { StoryGoal } from '@shared/index'
import type { DuelStore } from './types'

export interface StoryGoalsSlice {
  addStoryGoal: () => void
  saveStoryGoal: (goal: StoryGoal) => void
  removeStoryGoal: (id: string) => void
}

export const createStoryGoalsSlice: StateCreator<DuelStore, [], [], StoryGoalsSlice> = (set) => {
  function update(change: (goals: StoryGoal[]) => StoryGoal[]): void {
    set(({ state, previewReturn }) => {
      const storyGoals = change(state.storyGoals ?? [])
      return {
        state: { ...state, storyGoals },
        previewReturn: previewReturn
          ? { ...previewReturn, state: { ...previewReturn.state, storyGoals } }
          : null
      }
    })
  }

  return {
    addStoryGoal: () =>
      update((goals) => [...goals, { id: crypto.randomUUID(), text: '', done: false }]),
    saveStoryGoal: (goal) =>
      update((goals) =>
        goals.some((item) => item.id === goal.id)
          ? goals.map((item) => (item.id === goal.id ? goal : item))
          : [...goals, goal]
      ),
    removeStoryGoal: (id) => update((goals) => goals.filter((item) => item.id !== id))
  }
}
