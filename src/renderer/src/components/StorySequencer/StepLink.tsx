import type { ReactElement, ReactNode } from 'react'
import { PHASE_SHORT_NAMES, type DuelStep } from '@shared/index'
import { useDuelEngineStore } from '../../stores/useDuelEngineStore'

interface StepLinkProps {
  step: DuelStep
  index: number
  onSelect: (step: DuelStep) => void
  children: ReactNode
}

export function StepLink({ step, index, onSelect, children }: StepLinkProps): ReactElement {
  const loading = useDuelEngineStore((s) => s.loading)
  return (
    <button
      type="button"
      className="grid w-full gap-1 rounded-md p-2 text-left hover:bg-accent disabled:opacity-50"
      disabled={loading}
      onClick={() => onSelect(step)}
    >
      <span className="text-xs text-muted-foreground">
        第 {index + 1} 步 · 第 {step.turn} 回合 · {PHASE_SHORT_NAMES[step.phase]}
      </span>
      {children}
    </button>
  )
}
