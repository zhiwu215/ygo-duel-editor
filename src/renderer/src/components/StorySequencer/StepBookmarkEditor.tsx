import { useState, type ReactElement } from 'react'
import type { DuelStep } from '@shared/index'
import { useDuelStore } from '../../stores/useDuelStore'
import { Dialog, DialogContent, DialogFooter, DialogTitle } from '../ui/dialog'
import { Input } from '../ui/input'
import { Textarea } from '../ui/textarea'
import { Button } from '../ui/button'

export function StepBookmarkEditor({
  step,
  onClose
}: {
  step: DuelStep
  onClose: () => void
}): ReactElement {
  const save = useDuelStore((s) => s.setStepBookmark)
  const [name, setName] = useState(step.bookmark?.name ?? '')
  const [note, setNote] = useState(step.bookmark?.note ?? '')
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent onClick={(event) => event.stopPropagation()}>
        <DialogTitle>{step.bookmark ? '编辑关键节点' : '标记关键节点'}</DialogTitle>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (!name.trim()) return
            save(step.id, { name, note })
            onClose()
          }}
        >
          <label className="grid gap-1.5">
            名称
            <Input
              autoFocus
              value={name}
              maxLength={60}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <label className="grid gap-1.5">
            备注（可选）
            <Textarea
              className="max-h-40"
              value={note}
              maxLength={500}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
          <DialogFooter>
            {step.bookmark && (
              <Button
                type="button"
                variant="ghost"
                className="mr-auto text-destructive"
                onClick={() => {
                  save(step.id, undefined)
                  onClose()
                }}
              >
                移除标记
              </Button>
            )}
            <Button type="button" variant="outline" onClick={onClose}>
              取消
            </Button>
            <Button type="submit" disabled={!name.trim()}>
              保存
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
