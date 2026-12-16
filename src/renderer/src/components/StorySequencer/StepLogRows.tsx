import React from 'react'
import { Ban, Shuffle } from 'lucide-react'
import {
  CardLocation,
  DuelLogCardRef,
  Duelist,
  isDefensePosition,
  resolveCounterName
} from '@shared/index'
import { CardThumb } from '../ui/CardThumb'
import { cn } from '../../lib/utils'
import { CARD_BACK_IMAGE } from '../../utils/cardImage'
import { resolveTeamLabel } from '../../utils/duelistNames'
import { MdLocationIcon } from './MdLocationIcon'
import { MDLOG_ASSETS, MDLOG_COLORS, maskStyle } from './mdpro3LogAssets'
import { cardLabel, sideName } from './stepLogFormat'
import type {
  StepLogAttackRow,
  StepLogBandRow,
  StepLogCounterRow,
  StepLogLpRow,
  StepLogOpeningDrawRow,
  StepLogRow,
  StepLogSingleRow,
  StepLogTargetRow,
  StepLogTextRow
} from './stepLogItems'
import targetedIcon from '../../assets/log/targeted.png'

interface StepLogRowsProps {
  rows: StepLogRow[]
  duelists: Duelist[] | undefined
  bookmark?: React.ReactNode
}

type RowProps<T> = { row: T; bookmark?: React.ReactNode }

function CardTitle({
  name,
  bookmark,
  target
}: {
  name: string
  bookmark?: React.ReactNode
  target?: boolean
}): React.JSX.Element {
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <span
        className={cn(
          'truncate leading-tight text-foreground',
          target ? 'text-[10px] font-semibold' : 'text-[11px] font-bold'
        )}
      >
        {name}
      </span>
      {bookmark}
    </div>
  )
}

function sameSlot(a: DuelLogCardRef, b: DuelLogCardRef): boolean {
  return a.controller === b.controller && a.location === b.location && a.sequence === b.sequence
}

function LogCardThumb({
  card,
  width = 34,
  height = 50
}: {
  card: DuelLogCardRef
  width?: number
  height?: number
}): React.JSX.Element {
  const defense = card.location === CardLocation.MZONE && isDefensePosition(card.position)
  return (
    <div
      className="relative shrink-0"
      style={{ width: defense ? height : width, height: defense ? width : height }}
    >
      <div
        className="absolute left-1/2 top-1/2 overflow-hidden rounded-[2px] border border-border/80 bg-muted shadow-xs"
        style={{
          width,
          height,
          transform: `translate(-50%, -50%)${defense ? ' rotate(90deg)' : ''}`
        }}
      >
        <CardThumb
          code={card.code > 0 ? card.code : undefined}
          name={cardLabel(card)}
          fallback={card.code > 0 ? undefined : CARD_BACK_IMAGE}
          nameClassName="text-[7px] leading-[8px]"
          className="h-full w-full"
        />
      </div>
    </div>
  )
}

function ZonePair({
  from,
  to
}: {
  from?: DuelLogCardRef
  to?: DuelLogCardRef
}): React.JSX.Element | null {
  if (!from && !to) return null
  const arrowOwner = to ?? from
  if (!arrowOwner) return null
  const showFrom = from !== undefined && (to === undefined || !sameSlot(from, to))
  const color = arrowOwner.controller === 0 ? MDLOG_COLORS.myArrow : MDLOG_COLORS.opArrow
  return (
    <span className="ml-auto flex shrink-0 items-center gap-1">
      {showFrom && from && <MdLocationIcon card={from} size={24} />}
      {showFrom && to && (
        <span className="h-[17px] w-[34px]" style={maskStyle(MDLOG_ASSETS.arrow, color)} />
      )}
      {to && <MdLocationIcon card={to} size={24} />}
    </span>
  )
}

function SideBar({ player }: { player: 0 | 1 }): React.JSX.Element {
  return (
    <span
      className={cn(
        'pointer-events-none absolute inset-y-0 left-0 w-[3px]',
        player === 0 ? 'bg-blue-500/80' : 'bg-rose-500/80'
      )}
    />
  )
}

function CardRow({ row, bookmark }: RowProps<StepLogSingleRow>): React.JSX.Element {
  const name = cardLabel(row.card)
  const showName = row.card.code > 0 || Boolean(row.card.name)
  const cost = row.variant === 'cost'
  const target = row.variant === 'target'
  return (
    <div
      className={cn(
        'relative flex flex-col gap-1 border-b border-border/40 px-2 py-1.5 transition-colors hover:bg-muted/30',
        row.indented && 'pl-7',
        cost && 'bg-muted/40'
      )}
    >
      {!row.indented && !cost && <SideBar player={row.player} />}
      {showName && <CardTitle name={name} target={target} bookmark={bookmark} />}
      <div className="flex min-w-0 items-end gap-2">
        <LogCardThumb card={row.card} width={target ? 28 : 34} height={target ? 41 : 50} />
        {!showName && bookmark}
        <div className="ml-auto flex min-w-0 flex-col items-end justify-end gap-0.5 pb-0.5">
          {row.label && (
            <span
              className={cn(
                'max-w-full truncate text-right text-[12px] font-bold leading-tight',
                cost ? 'text-muted-foreground' : 'text-foreground'
              )}
            >
              {row.label}
            </span>
          )}
          <ZonePair from={row.from} to={row.to} />
        </div>
      </div>
    </div>
  )
}

function AttackRow({
  row,
  bookmark,
  duelists
}: RowProps<StepLogAttackRow> & {
  duelists: Duelist[] | undefined
}): React.JSX.Element {
  const defenderName = row.defender
    ? cardLabel(row.defender)
    : (row.targetName ?? resolveTeamLabel({ duelists }, row.targetPlayer, row.turn))
  return (
    <div
      className={cn(
        'relative flex flex-col gap-1 border-b border-border/40 px-2 py-1.5 transition-colors hover:bg-muted/30',
        row.indented && 'pl-7'
      )}
    >
      {!row.indented && <SideBar player={row.player} />}
      <CardTitle name={cardLabel(row.attacker)} bookmark={bookmark} />
      <div className="flex min-w-0 items-end gap-2">
        <LogCardThumb card={row.attacker} />
        <div className="ml-auto flex min-w-0 flex-col items-end justify-end gap-0.5 pb-1">
          <span className="text-[12px] font-bold leading-tight text-foreground">攻击</span>
          <span className="max-w-full truncate text-right text-[10px] text-muted-foreground">
            {row.direct ? `直接攻击 · ${defenderName}` : `→ ${defenderName}`}
          </span>
          <ZonePair from={row.attacker} to={row.defender} />
        </div>
      </div>
    </div>
  )
}

function LpRow({
  row,
  bookmark,
  duelists
}: RowProps<StepLogLpRow> & {
  duelists: Duelist[] | undefined
}): React.JSX.Element {
  const loss = row.change < 0
  const name = resolveTeamLabel({ duelists }, row.player, row.turn) || sideName(row.player)
  return (
    <div
      className={cn(
        'relative flex items-center gap-1.5 border-b border-border/40 px-2 py-1 text-[10px] transition-colors hover:bg-muted/30',
        row.indented && 'pl-7'
      )}
    >
      {!row.indented && <SideBar player={row.player} />}
      <span className="min-w-0 truncate font-semibold text-foreground/90">{name}</span>
      {bookmark}
      <span className="shrink-0 text-muted-foreground">{row.reason}</span>
      <span
        className={cn(
          'shrink-0 font-mono text-[12px] font-bold tabular-nums',
          loss ? 'text-rose-600 dark:text-rose-400' : 'text-sky-600 dark:text-sky-400'
        )}
      >
        {row.change > 0 ? '+' : ''}
        {row.change}
      </span>
      <span className="ml-auto shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">
        LP {row.total}
      </span>
    </div>
  )
}

function LpCostRow({
  row,
  bookmark,
  duelists
}: RowProps<StepLogLpRow> & {
  duelists: Duelist[] | undefined
}): React.JSX.Element {
  const name = resolveTeamLabel({ duelists }, row.player, row.turn) || sideName(row.player)
  return (
    <div
      className={cn(
        'relative flex items-center gap-2.5 border-b border-border/40 bg-muted/25 px-2 py-2 transition-colors hover:bg-muted/35',
        row.indented && 'pl-7'
      )}
    >
      {!row.indented && <SideBar player={row.player} />}
      <span className="flex w-[58px] shrink-0 items-center">
        <span
          className={cn(
            'line-clamp-2 break-all font-bold text-foreground',
            name.length <= 2
              ? 'text-[18px] leading-[21px]'
              : name.length <= 3
                ? 'text-[16px] leading-[19px]'
                : 'text-[14px] leading-[17px]'
          )}
        >
          {name}
        </span>
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[11px] font-semibold leading-none text-foreground">代价</span>
          {bookmark}
          <span className="font-mono text-[22px] font-black leading-none tracking-tight tabular-nums text-rose-600 dark:text-rose-400">
            {Math.abs(row.change)}
          </span>
        </div>
        <div className="flex items-baseline justify-end gap-1 border-t border-border/60 pt-1">
          <span className="text-[9px] font-bold tracking-wider text-muted-foreground">LP</span>
          <span className="font-mono text-[12px] font-bold leading-none tabular-nums text-foreground">
            {row.total}
          </span>
        </div>
      </div>
    </div>
  )
}

function CounterRow({ row, bookmark }: RowProps<StepLogCounterRow>): React.JSX.Element {
  return (
    <div
      className={cn(
        'relative flex flex-col gap-1 border-b border-border/40 px-2 py-1.5 transition-colors hover:bg-muted/30',
        row.indented && 'pl-7'
      )}
    >
      {!row.indented && <SideBar player={row.player} />}
      <CardTitle name={cardLabel(row.card)} bookmark={bookmark} />
      <div className="flex min-w-0 items-end gap-2">
        <LogCardThumb card={row.card} width={28} height={41} />
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-0.5 pb-1 text-[10px]">
          <span
            className={cn(
              'font-mono font-bold',
              row.remove
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-violet-600 dark:text-violet-400'
            )}
          >
            {row.remove ? '-' : '+'}
            {row.count}
          </span>
          <span className="truncate">{resolveCounterName(row.counterType)}</span>
        </div>
        <ZonePair to={row.card} />
      </div>
    </div>
  )
}

function TargetRow({ row, bookmark }: RowProps<StepLogTargetRow>): React.JSX.Element {
  return (
    <div className="flex flex-col">
      <div
        className={cn(
          'flex items-center gap-1.5 border-b border-border/50 bg-muted/40 px-2 py-1 text-[10px] font-bold text-foreground',
          row.indented && 'pl-7'
        )}
      >
        <img src={targetedIcon} alt="" className="h-3 w-3 shrink-0 opacity-80" />
        <span>对象</span>
        {bookmark}
      </div>
      {row.cards.map((card, index) => (
        <CardRow
          key={`${card.code}-${card.controller}-${card.location}-${card.sequence}-${index}`}
          row={{
            kind: 'single',
            card,
            to: card,
            label: '',
            indented: true,
            variant: 'target',
            player: card.controller
          }}
        />
      ))}
    </div>
  )
}

function OpeningDrawRow({ row, bookmark }: RowProps<StepLogOpeningDrawRow>): React.JSX.Element {
  const hand: DuelLogCardRef = {
    code: 0,
    controller: row.player,
    location: CardLocation.HAND,
    sequence: 0
  }
  const cards = row.cards.length > 0 ? row.cards : [{ code: 0 }]
  return (
    <div className="border-b border-border/40 px-2 py-1.5">
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-bold text-foreground">抽卡</span>
        <span className="text-[10px] text-muted-foreground">×{cards.length}</span>
        {bookmark}
        <span className="ml-auto">
          <MdLocationIcon card={hand} size={24} />
        </span>
      </div>
      <div className="mt-1 flex flex-wrap items-start gap-1">
        {cards.map((card, index) => (
          <LogCardThumb
            key={`${card.code}-${index}`}
            card={{
              code: card.code,
              name: card.name,
              controller: row.player,
              location: CardLocation.HAND,
              sequence: index
            }}
            width={30}
            height={44}
          />
        ))}
      </div>
    </div>
  )
}

function TextRow({ row, bookmark }: RowProps<StepLogTextRow>): React.JSX.Element {
  const danger = row.tone === 'danger'
  const targeted = row.text.startsWith('对象')
  const shuffle = row.text.includes('手牌切洗')
  return (
    <div
      className={cn(
        'flex items-center gap-1.5 border-b border-border/40 px-2 py-1 text-[10px]',
        row.indented && 'pl-7',
        danger ? 'text-rose-600 dark:text-rose-400' : 'text-muted-foreground'
      )}
    >
      {targeted && <img src={targetedIcon} alt="" className="h-3 w-3 shrink-0 opacity-80" />}
      {shuffle && <Shuffle className="h-3 w-3 shrink-0" />}
      {danger && <Ban className="h-3 w-3 shrink-0" />}
      <span className="min-w-0 truncate">{row.text}</span>
      {bookmark}
    </div>
  )
}

function ChainBand({ row, bookmark }: RowProps<StepLogBandRow>): React.JSX.Element {
  return (
    <div className="flex h-[30px] items-center gap-2 border-b border-border/40 bg-muted/70 px-2 text-[10px] font-semibold text-foreground">
      <span className="relative h-[22px] w-[22px] shrink-0">
        <img
          src={MDLOG_ASSETS.chain}
          alt=""
          className="h-full w-full opacity-80 invert dark:invert-0"
        />
        {row.count !== undefined && row.count > 0 && (
          <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-foreground">
            {row.count}
          </span>
        )}
      </span>
      <span className="min-w-0 truncate">{row.text}</span>
      {bookmark}
      {row.card && (
        <span className="ml-auto">
          <LogCardThumb card={row.card} width={22} height={28} />
        </span>
      )}
    </div>
  )
}

function BandRow({ row, bookmark }: RowProps<StepLogBandRow>): React.JSX.Element {
  if (row.tone === 'chain' || row.tone === 'solve')
    return <ChainBand row={row} bookmark={bookmark} />
  const cost = row.tone === 'cost'
  return (
    <div
      className={cn(
        'flex h-[26px] items-center gap-2 border-b border-border/40 px-2 text-[10px] font-semibold',
        cost ? 'bg-muted/50 text-muted-foreground' : 'bg-muted/30 text-muted-foreground'
      )}
    >
      <span className="min-w-0 truncate">{row.text}</span>
      {bookmark}
    </div>
  )
}

export const StepLogRows: React.FC<StepLogRowsProps> = ({ rows, duelists, bookmark }) => (
  <div className="flex flex-col">
    {rows.map((row, index) => {
      const marker = index === 0 ? bookmark : undefined
      if (row.kind === 'single') return <CardRow key={index} row={row} bookmark={marker} />
      if (row.kind === 'attack') {
        return <AttackRow key={index} row={row} duelists={duelists} bookmark={marker} />
      }
      if (row.kind === 'lp') {
        return row.cost ? (
          <LpCostRow key={index} row={row} duelists={duelists} bookmark={marker} />
        ) : (
          <LpRow key={index} row={row} duelists={duelists} bookmark={marker} />
        )
      }
      if (row.kind === 'counter') return <CounterRow key={index} row={row} bookmark={marker} />
      if (row.kind === 'target') return <TargetRow key={index} row={row} bookmark={marker} />
      if (row.kind === 'opening-draw')
        return <OpeningDrawRow key={index} row={row} bookmark={marker} />
      if (row.kind === 'text') return <TextRow key={index} row={row} bookmark={marker} />
      return <BandRow key={index} row={row} bookmark={marker} />
    })}
  </div>
)
