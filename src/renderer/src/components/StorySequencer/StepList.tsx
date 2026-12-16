import React, { useMemo } from 'react'
import { DuelStep } from '@shared/index'
import { useDuelStore } from '../../stores/useDuelStore'
import { useDuelEngineStore } from '../../stores/useDuelEngineStore'
import { useStepPlayback } from '../../hooks/useStepPlayback'
import { useCleanupBlankReplaySteps } from '../../hooks/useCleanupBlankReplaySteps'
import { Button } from '../ui/button'
import { Bookmark, Film, PlayCircle, X } from 'lucide-react'
import { cn } from '../../lib/utils'
import { StepLogViewport } from './StepLogViewport'
import { StepPhaseHeader } from './StepPhaseHeader'
import { StepTurnHeader } from './StepTurnHeader'
import { StepLogRows } from './StepLogRows'
import { StepHoverActions } from './StepHoverActions'
import { StepBookmarkEditor } from './StepBookmarkEditor'
import { buildStepLogItems } from './stepLogItems'
import { stepLogAnchors } from './stepLogAnchors'
import { SCENE_STEP_INDEX } from '../../utils/openingScene'

interface StepListProps {
  steps: DuelStep[]
}

export const StepList: React.FC<StepListProps> = ({ steps }) => {
  const currentStepIndex = useDuelStore((state) => state.currentStepIndex)
  const sceneEditing = useDuelStore((state) => state.sceneEditing)
  const previewReturn = useDuelStore((state) => state.previewReturn)
  const exitPreview = useDuelStore((state) => state.exitPreview)
  const setHoveredInstanceId = useDuelStore((state) => state.setHoveredInstanceId)
  const { handleStepClick, handleRestartFromStep } = useStepPlayback()
  const engineActive = useDuelEngineStore((s) => s.isInitialized)
  const engineTimeline = useDuelEngineStore((s) => s.timeline)
  const engineCurrentStepId = useDuelEngineStore((s) => s.currentStepId)
  const isReplay = useDuelEngineStore((s) => s.replayInfo !== null)
  const duelists = useDuelStore((s) => s.state.duelists)
  const initialLp = useDuelStore((s) => s.state.initialLp)
  const sharedLp = useDuelStore((s) => s.state.matchConfig?.sharedLp)

  useCleanupBlankReplaySteps(steps)

  const items = useMemo(() => buildStepLogItems(steps, initialLp), [steps, initialLp])
  const anchors = useMemo(() => stepLogAnchors(items), [items])
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const editingStep = editingId ? steps.find((step) => step.id === editingId) : undefined

  const engineIndexById = useMemo(() => {
    const map = new Map<string, number>()
    engineTimeline.forEach((node, index) => map.set(node.id, index))
    return map
  }, [engineTimeline])

  const engineCursor = useMemo(() => {
    if (!engineActive || !engineCurrentStepId) return -1
    return engineIndexById.get(engineCurrentStepId) ?? -1
  }, [engineActive, engineCurrentStepId, engineIndexById])

  const futureStepCount = useMemo(() => {
    if (engineCursor < 0) return 0
    return steps.filter((step) => {
      const startId = step.startActId ?? step.actId
      const start = startId ? engineIndexById.get(startId) : undefined
      return start !== undefined && start > engineCursor
    }).length
  }, [steps, engineCursor, engineIndexById])

  const previewIndex = currentStepIndex
  const previewStep = previewIndex !== null ? steps[previewIndex] : undefined
  const isPreviewing = previewReturn !== null && previewIndex !== null && Boolean(previewStep)
  const followLatest =
    !sceneEditing &&
    !isReplay &&
    !isPreviewing &&
    (engineActive
      ? futureStepCount === 0
      : currentStepIndex === null || currentStepIndex === steps.length - 1)

  const stepState = (step: DuelStep, index: number): { current: boolean; future: boolean } => {
    if (engineActive && engineCursor >= 0) {
      const endId = step.endActId ?? step.actId
      const startId = step.startActId ?? step.actId
      const end = endId ? engineIndexById.get(endId) : undefined
      const start = startId ? engineIndexById.get(startId) : undefined
      return {
        current:
          start !== undefined && end !== undefined && engineCursor >= start && engineCursor <= end,
        future: start !== undefined && start > engineCursor
      }
    }
    return { current: currentStepIndex === index, future: false }
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {editingStep && (
        <StepBookmarkEditor
          key={editingStep.id}
          step={editingStep}
          onClose={() => setEditingId(null)}
        />
      )}
      <div className="p-2 flex min-h-0 flex-col gap-2 select-text">
        {sceneEditing ? (
          <div className="flex flex-col gap-1.5 px-2 py-1.5 rounded-md border border-amber-500/40 bg-amber-500/5 text-[10px] leading-relaxed text-amber-600 dark:text-amber-400">
            <span>
              布景中的操作不会记录为步骤。直接退出会停在开局并保留已有步骤。完成修改或从布景启动规则校验会清空已有步骤。
            </span>
          </div>
        ) : isPreviewing ? (
          <div className="flex flex-col gap-1.5 px-2 py-1.5 rounded-md border border-sky-500/40 bg-sky-500/5 text-[10px] leading-relaxed text-sky-600 dark:text-sky-400">
            <span>
              正在预览第 {previewIndex! + 1}{' '}
              步的场面（引擎当前局面没有改变；做任何引擎操作会自动退出预览）。
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                size="xs"
                variant="ghost"
                onClick={() => exitPreview()}
                className="h-6 px-2 text-[10px]"
              >
                <X className="w-3 h-3" />
                <span>退出预览</span>
              </Button>
              <Button
                size="xs"
                variant="outline"
                onClick={() => handleRestartFromStep(previewIndex!, previewStep!)}
                className="h-6 px-2 text-[10px]"
              >
                <PlayCircle className="w-3 h-3" />
                <span>以这一步继续编排</span>
              </Button>
            </div>
          </div>
        ) : (
          !isReplay &&
          futureStepCount > 0 && (
            <div className="px-2 py-1.5 rounded-md border border-dashed border-amber-500/40 bg-amber-500/5 text-[10px] leading-relaxed text-amber-600 dark:text-amber-400">
              已回退到当前步：之后 {futureStepCount} 步保留在列表里，点击可前进；
              若直接在此处展开新操作，它们会被丢弃。
            </div>
          )
        )}

        {steps.length === 0 ? (
          <div
            className={cn(
              'flex-1 h-full flex flex-col items-center justify-center p-6 text-center text-muted-foreground text-xs select-none',
              sceneEditing && 'opacity-55'
            )}
          >
            <Film className="w-10 h-10 text-muted-foreground/30 mb-2.5 animate-pulse" />
            <p className="font-semibold text-foreground/80">
              {isReplay
                ? '该回放没有可显示的步骤'
                : sceneEditing
                  ? '布景编辑中，暂无编排步骤'
                  : '暂无编排动作步骤'}
            </p>
          </div>
        ) : (
          <div
            className={cn(
              'flex flex-col overflow-hidden rounded-md border border-border/60 bg-card/30',
              sceneEditing && 'pointer-events-none select-none opacity-55'
            )}
          >
            {!engineActive &&
              !isReplay &&
              !sceneEditing &&
              currentStepIndex === SCENE_STEP_INDEX && (
                <div className="flex h-[30px] items-center justify-center border-b border-border/60 bg-muted/30 px-2 text-[11px] font-bold text-foreground/80">
                  初始局面 · 所有操作之前
                </div>
              )}

            <StepLogViewport items={items} anchors={anchors} followLatest={followLatest}>
              {(item) => {
                const anchor = anchors.get(item.step.id)
                const editable = !isReplay && anchor !== undefined && items[anchor] === item
                const editBookmark = (event: React.MouseEvent<HTMLButtonElement>): void => {
                  event.stopPropagation()
                  setEditingId(item.step.id)
                }
                const bookmark = editable && item.step.bookmark && (
                  <button
                    type="button"
                    className="flex min-w-3 max-w-[45%] items-center gap-0.5 text-[10px] font-medium leading-none text-amber-700 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300"
                    aria-label={`编辑关键节点 ${item.step.bookmark.name}`}
                    onClick={editBookmark}
                  >
                    <Bookmark className="size-3 shrink-0 fill-current" />
                    <span className="truncate">{item.step.bookmark.name}</span>
                  </button>
                )
                const actions = editable && (
                  <StepHoverActions
                    onBookmark={editBookmark}
                    belowTitle={
                      !!bookmark &&
                      item.kind === 'step' &&
                      ['single', 'attack', 'counter', 'opening-draw'].includes(item.rows[0]?.kind)
                    }
                    step={item.step}
                    index={item.index}
                    stepsLength={steps.length}
                    canReorder={!engineActive}
                  />
                )
                if (item.kind === 'turn') {
                  const { current, future } = stepState(item.step, item.index)
                  return (
                    <div
                      key={item.key}
                      className={cn(
                        'group/step relative cursor-pointer border-l-2 transition-colors',
                        current ? 'border-primary' : 'border-transparent',
                        future && 'opacity-50 hover:opacity-100'
                      )}
                      onClick={() => handleStepClick(item.index, item.step)}
                    >
                      <StepTurnHeader
                        bookmark={bookmark}
                        turn={item.turn}
                        turnPlayer={item.turnPlayer}
                        lp={item.lp}
                        duelists={duelists}
                        sharedLp={sharedLp}
                      />
                      {actions}
                    </div>
                  )
                }
                if (item.kind === 'phase') {
                  const { current, future } = stepState(item.step, item.index)
                  return (
                    <div
                      key={item.key}
                      className={cn(
                        'group/step relative cursor-pointer border-l-2 transition-colors',
                        current ? 'border-primary' : 'border-transparent',
                        future && 'opacity-50 hover:opacity-100'
                      )}
                      onClick={() => handleStepClick(item.index, item.step)}
                    >
                      <StepPhaseHeader phase={item.phase} bookmark={bookmark} />
                      {actions}
                    </div>
                  )
                }
                const { current, future } = stepState(item.step, item.index)
                return (
                  <div
                    key={item.key}
                    className={cn(
                      'group/step relative transition-colors',
                      current && 'bg-primary/[0.07] ring-1 ring-inset ring-primary/20',
                      future && 'opacity-50 hover:opacity-100'
                    )}
                    onMouseEnter={() =>
                      setHoveredInstanceId(
                        item.step.targetInstanceId ?? item.step.instanceId ?? null
                      )
                    }
                    onMouseLeave={() => setHoveredInstanceId(null)}
                  >
                    <div
                      className="cursor-pointer"
                      onClick={() => handleStepClick(item.index, item.step)}
                    >
                      <StepLogRows rows={item.rows} duelists={duelists} bookmark={bookmark} />
                    </div>
                    {actions}
                  </div>
                )
              }}
            </StepLogViewport>
          </div>
        )}
      </div>
    </div>
  )
}
