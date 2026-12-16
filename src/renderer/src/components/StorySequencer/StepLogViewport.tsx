import { useCallback, useLayoutEffect, useRef, type ReactNode } from 'react'
import { useDuelStore } from '../../stores/useDuelStore'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useFollowStepLog } from '../../hooks/useFollowStepLog'
import type { StepLogItem } from './stepLogItems'

interface StepLogViewportProps {
  items: StepLogItem[]
  anchors: Map<string, number>
  followLatest: boolean
  children: (item: StepLogItem) => ReactNode
}

export function StepLogViewport({
  items,
  anchors,
  followLatest,
  children
}: StepLogViewportProps): ReactNode {
  const viewport = useRef<HTMLDivElement>(null)
  const virtual = items.length > 100
  const stepToReveal = useDuelStore((s) => s.stepToReveal)
  const getItemKey = useCallback((index: number) => items[index].key, [items])
  const rows = useVirtualizer({
    enabled: virtual,
    count: items.length,
    getItemKey,
    getScrollElement: () => viewport.current,
    estimateSize: (index) => (items[index].kind === 'step' ? 48 : 30),
    overscan: 8
  })
  useFollowStepLog(viewport, items.at(-1), followLatest, virtual ? rows.scrollToEnd : undefined)

  useLayoutEffect(() => {
    if (!stepToReveal) return
    const frame = requestAnimationFrame(() => {
      const target = anchors.get(stepToReveal)
      if (target !== undefined) {
        if (virtual) rows.scrollToIndex(target, { align: 'center' })
        else viewport.current?.children[target]?.scrollIntoView({ block: 'center' })
      }
      useDuelStore.getState().revealStep(null)
    })
    return () => cancelAnimationFrame(frame)
  }, [anchors, rows, stepToReveal, virtual])
  return (
    <div ref={viewport} className="min-h-0 overflow-y-auto">
      {virtual ? (
        <div className="relative" style={{ height: rows.getTotalSize() }}>
          {rows.getVirtualItems().map((row) => (
            <div
              key={row.key}
              ref={rows.measureElement}
              data-index={row.index}
              className="absolute inset-x-0"
              style={{ top: row.start }}
            >
              {children(items[row.index])}
            </div>
          ))}
        </div>
      ) : (
        items.map(children)
      )}
    </div>
  )
}
