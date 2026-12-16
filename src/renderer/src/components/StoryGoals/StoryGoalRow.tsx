import type { ReactElement } from 'react'
import { X } from 'lucide-react'
import type { StoryGoal } from '@shared/index'
import { useStoryGoalInput } from '../../hooks/useStoryGoalInput'
import { cn } from '../../lib/utils'
import { Button } from '../ui/button'
import { Checkbox } from '../ui/checkbox'

export function StoryGoalRow({ goal, number }: { goal: StoryGoal; number: number }): ReactElement {
  const { changeText, check, remove, onKeyDown } = useStoryGoalInput(goal)
  return (
    <div className="group/goal flex items-start gap-2 py-0.5">
      {goal.done !== undefined && (
        <Checkbox
          checked={goal.done}
          onCheckedChange={check}
          disabled={!goal.done && !goal.text.trim()}
          aria-label={`完成第 ${number} 项`}
          className="mt-1 size-3.5 rounded-[3px] border-muted-foreground/70 after:inset-0 disabled:opacity-100"
        />
      )}
      <textarea
        rows={1}
        spellCheck={false}
        value={goal.text}
        aria-label={`剧情目标 ${number}`}
        className={cn(
          'field-sizing-content min-h-5 min-w-0 flex-1 resize-none overflow-hidden bg-transparent text-[13px] leading-5 outline-none select-text',
          goal.done && 'text-muted-foreground line-through'
        )}
        onChange={(event) => changeText(event.target.value)}
        onKeyDown={onKeyDown}
      />
      {goal.done !== undefined && (
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label={`删除第 ${number} 项`}
          className="size-5 text-muted-foreground opacity-0 group-hover/goal:opacity-100 focus-visible:opacity-100 hover:text-destructive"
          onClick={remove}
        >
          <X />
        </Button>
      )}
    </div>
  )
}
