import type { ReactElement } from 'react'
import { ChevronDown, ChevronRight, Plus, Target } from 'lucide-react'
import { useStoryGoals } from '../../hooks/useStoryGoals'
import { Button } from '../ui/button'
import { StoryGoalRow } from './StoryGoalRow'

export function StoryGoalsPanel(): ReactElement {
  const { goals, expanded, progress, editor, toggle, add, focusLast } = useStoryGoals()
  const Chevron = expanded ? ChevronDown : ChevronRight
  return (
    <section className="shrink-0 border-b border-border/60 px-2.5 py-1" aria-label="剧情目标">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          className="flex flex-1 items-center gap-1.5 py-1 text-left"
          aria-expanded={expanded}
          onClick={toggle}
        >
          <Target className="size-3.5 text-primary" />
          <span className="font-semibold">剧情目标</span>
          <span className="text-[11px] tabular-nums text-muted-foreground">{progress}</span>
          <Chevron className="size-3.5 text-muted-foreground" />
        </button>
        <Button size="icon-xs" variant="ghost" aria-label="新增目标" onClick={add}>
          <Plus className="size-4" />
        </Button>
      </div>
      {expanded && (
        <div
          ref={editor}
          onClick={(event) => {
            if (event.target === event.currentTarget) focusLast()
          }}
          className="my-1 min-h-24 max-h-[26vh] cursor-text overflow-y-auto rounded-lg border border-input bg-background px-2 py-1.5 transition-colors focus-within:border-ring"
        >
          {goals.map((goal, index) => (
            <StoryGoalRow key={goal.id} goal={goal} number={index + 1} />
          ))}
        </div>
      )}
    </section>
  )
}
