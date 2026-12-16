import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import type { StoryGoal } from '@shared/index'
import { useDuelStore } from '../stores/useDuelStore'

const blankEditor: StoryGoal[] = [{ id: 'intro', text: '' }]

interface StoryGoals {
  goals: StoryGoal[]
  expanded: boolean
  progress: string
  editor: RefObject<HTMLDivElement | null>
  toggle: () => void
  add: () => void
  focusLast: () => void
}

export function useStoryGoals(): StoryGoals {
  const stored = useDuelStore((s) => s.state.storyGoals)
  const append = useDuelStore((s) => s.addStoryGoal)
  const [expanded, setExpanded] = useState(true)
  const editor = useRef<HTMLDivElement>(null)
  const adding = useRef(false)
  const goals = stored?.length ? stored : blankEditor
  const filled = goals.filter((goal) => goal.done !== undefined && goal.text.trim())
  const progress = filled.length
    ? `${filled.filter((goal) => goal.done).length}/${filled.length}`
    : ''

  const focusLast = (): void => {
    const fields = editor.current?.querySelectorAll('textarea')
    const last = fields?.[fields.length - 1]
    if (!last) return
    last.focus()
    last.setSelectionRange(last.value.length, last.value.length)
    if (editor.current) editor.current.scrollTop = editor.current.scrollHeight
  }

  useLayoutEffect(() => {
    if (!adding.current) return
    adding.current = false
    focusLast()
  }, [stored, expanded])

  const add = (): void => {
    adding.current = true
    setExpanded(true)
    append()
  }

  return { goals, expanded, progress, editor, toggle: () => setExpanded(!expanded), add, focusLast }
}
