import type { DuelStep } from '@shared/index'
import { useDuelStore } from '../stores/useDuelStore'
import { useDuelEngineStore } from '../stores/useDuelEngineStore'
import { useStepPlayback } from './useStepPlayback'

export function useRevealStep(): (step: DuelStep) => void {
  const { handleStepClick } = useStepPlayback()
  return (step) => {
    const duel = useDuelStore.getState()
    const index = duel.state.steps?.findIndex((item) => item.id === step.id) ?? -1
    if (index < 0 || duel.sceneEditing || useDuelEngineStore.getState().loading) return
    duel.revealStep(step.id)
    handleStepClick(index, step)
  }
}
