import type { ReactElement } from 'react'
import type { FieldCard } from '@shared/index'
import { useCardHistory } from '../../../hooks/useCardHistory'
import { useRevealStep } from '../../../hooks/useRevealStep'
import { resolveCardName } from '../../../utils/cardNames'
import { StepLink } from '../../StorySequencer/StepLink'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '../../ui/dialog'

export function CardHistoryDialog({
  card,
  onClose
}: {
  card: FieldCard
  onClose: () => void
}): ReactElement {
  const entries = useCardHistory(card.instanceId)
  const reveal = useRevealStep()
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogTitle className="pr-6 break-all">
          卡片轨迹 · {card.card?.name ?? resolveCardName(card.code)}
        </DialogTitle>
        <DialogDescription>
          按步骤记录此卡的经历，点击记录可定位到对应步骤。缺少实例记录时，轨迹可能不完整。
        </DialogDescription>
        <div className="max-h-[60vh] overflow-y-auto divide-y">
          {entries.length === 0 && (
            <p className="p-3 text-sm text-muted-foreground">尚无这张卡的轨迹记录</p>
          )}
          {entries.map(({ step, index, label }) =>
            step ? (
              <StepLink
                key={step.id}
                step={step}
                index={index}
                onSelect={(target) => {
                  onClose()
                  reveal(target)
                }}
              >
                <span>{label}</span>
                {step.bookmark && (
                  <span className="truncate text-xs text-amber-600 dark:text-amber-400">
                    ★ {step.bookmark.name}
                  </span>
                )}
              </StepLink>
            ) : (
              <p key="opening" className="p-2 font-medium">
                {label}
              </p>
            )
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
