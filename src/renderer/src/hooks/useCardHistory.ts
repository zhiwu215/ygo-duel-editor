import { useMemo } from 'react'
import { useDuelStore } from '../stores/useDuelStore'
import { useDuelEngineStore } from '../stores/useDuelEngineStore'
import { toEditorToEngineMap } from '../stores/duelEngine/identityMap'
import { buildCardHistory, type CardHistoryEntry } from '../utils/cardHistory'

export function useCardHistory(instanceId: string): CardHistoryEntry[] {
  const steps = useDuelStore((s) => s.state.steps)
  const opening = useDuelStore((s) => s.state.initialBoardSnapshot)
  const masterRule = useDuelStore((s) => s.state.masterRule)
  const timeline = useDuelEngineStore((s) => s.timeline)
  const replay = useDuelEngineStore((s) => !!s.replayInfo)
  return useMemo(
    () =>
      buildCardHistory({
        instanceId,
        engineId: toEditorToEngineMap().get(instanceId),
        masterRule,
        steps: steps ?? [],
        opening,
        timeline,
        replay
      }),
    [instanceId, masterRule, steps, opening, timeline, replay]
  )
}
