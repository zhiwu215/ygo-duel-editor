import { useLayoutEffect, type RefObject } from 'react'
import type { StepLogItem } from '../components/StorySequencer/stepLogItems'
import { useDuelStore } from '../stores/useDuelStore'

export function useFollowStepLog(
  viewport: RefObject<HTMLDivElement | null>,
  last: StepLogItem | undefined,
  enabled: boolean,
  scrollVirtualToEnd?: () => void
): void {
  const rowCount = last?.kind === 'step' ? last.rows.length : 0
  useLayoutEffect(() => {
    const element = viewport.current
    if (!enabled || !element) return

    const follow = (): void => {
      if (useDuelStore.getState().stepToReveal) return
      if (scrollVirtualToEnd) scrollVirtualToEnd()
      else element.scrollTo({ top: element.scrollHeight })
    }
    follow()

    let height = element.clientHeight
    const observer = new ResizeObserver(() => {
      const nextHeight = element.clientHeight
      if (nextHeight < height && element.scrollHeight - element.scrollTop - height <= 1) follow()
      height = nextHeight
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [
    viewport,
    enabled,
    scrollVirtualToEnd,
    last?.step.id,
    last?.step.endActId,
    last?.key,
    rowCount
  ])
}
