import { useState, type ReactElement } from 'react'
import { Bookmark } from 'lucide-react'
import type { DuelStep } from '@shared/index'
import { useRevealStep } from '../../hooks/useRevealStep'
import { StepLink } from './StepLink'
import { Dialog, DialogContent, DialogTitle } from '../ui/dialog'
import { Button } from '../ui/button'

export function StepBookmarkList({ steps }: { steps: DuelStep[] }): ReactElement | null {
  const [open, setOpen] = useState(false)
  const reveal = useRevealStep()
  const bookmarks = steps.flatMap((step, index) =>
    step.bookmark ? [{ step, index, bookmark: step.bookmark }] : []
  )
  if (!bookmarks.length) return null
  return (
    <>
      <Button
        variant="ghost"
        size="xs"
        className="gap-1 px-1.5 text-[10px]"
        onClick={() => setOpen(true)}
      >
        <Bookmark className="size-3 fill-current text-amber-500" />
        关键节点 {bookmarks.length}
      </Button>
      {open && (
        <Dialog open onOpenChange={setOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogTitle>关键节点</DialogTitle>
            <div className="max-h-[60vh] overflow-y-auto divide-y">
              {bookmarks.map(({ step, index, bookmark }) => (
                <StepLink
                  key={step.id}
                  step={step}
                  index={index}
                  onSelect={() => {
                    setOpen(false)
                    reveal(step)
                  }}
                >
                  <span className="font-semibold break-all">{bookmark.name}</span>
                  {bookmark.note && (
                    <span className="whitespace-pre-wrap break-all text-xs text-muted-foreground">
                      {bookmark.note}
                    </span>
                  )}
                </StepLink>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
