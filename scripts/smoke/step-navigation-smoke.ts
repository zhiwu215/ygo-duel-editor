import assert from 'node:assert/strict'
import {
  CardLocation,
  CardPosition,
  createInitialDuelState,
  parseDuelDocumentJson,
  type DuelStep,
  type LightweightCardSnapshot,
  type EngineTimelineNode
} from '@shared/index'
import { useDuelStore } from '../../src/renderer/src/stores/useDuelStore'
import { useDuelEngineStore } from '../../src/renderer/src/stores/useDuelEngineStore'
import { buildDuelDocumentBranch } from '../../src/renderer/src/utils/duelDocumentBranch'
import { buildCardHistory } from '../../src/renderer/src/utils/cardHistory'
import { buildStepLogItems } from '../../src/renderer/src/components/StorySequencer/stepLogItems'
import { stepLogAnchors } from '../../src/renderer/src/components/StorySequencer/stepLogAnchors'
import { findHostStep } from '../../src/renderer/src/stores/duelEngine/stepRecords'

function card(instanceId: string, location: number, sequence: number): LightweightCardSnapshot {
  return {
    instanceId,
    code: 89631139,
    controller: 0,
    location,
    sequence,
    position: CardPosition.FACEUP_ATTACK,
    overlayMaterials: []
  }
}

const a = card('a', CardLocation.HAND, 0)
const b = card('b', CardLocation.HAND, 1)
const field = card('a', CardLocation.MZONE, 2)
const other = card('b', CardLocation.MZONE, 1)
const grave = card('b', CardLocation.GRAVE, 0)

function step(id: string, patch: Partial<DuelStep>): DuelStep {
  return {
    id,
    actionType: 'EVENT',
    turn: 1,
    phase: 'M1',
    actionPlayer: 0,
    turnPlayer: 0,
    description: id,
    ...patch
  }
}

const steps = [
  step('summon', {
    actionType: 'NORMAL_SUMMON',
    manualOps: [
      { type: 'move', instanceId: 'a', toLocation: field.location, toSequence: field.sequence }
    ],
    boardAfter: [field, { ...b, sequence: 0 }]
  }),
  step('second', { actionType: 'SPECIAL_SUMMON', instanceId: 'b', boardAfter: [field, other] }),
  step('attack', {
    actionType: 'ATTACK',
    instanceId: 'a',
    targetInstanceId: 'b',
    manualOps: [
      { type: 'move', instanceId: 'b', toLocation: grave.location, toSequence: grave.sequence }
    ],
    boardAfter: [field, grave]
  })
]
const source = { masterRule: 5, opening: [a, b], steps, timeline: [], replay: false }
const first = buildCardHistory({ ...source, instanceId: 'a' })
const second = buildCardHistory({ ...source, instanceId: 'b' })
assert.deepEqual(
  first.map((entry) => entry.index),
  [-1, 0, 2]
)
assert.deepEqual(
  second.map((entry) => entry.index),
  [-1, 1, 2]
)
assert.match(first[1].label, /通常召唤.*手牌.*怪兽区/)
assert.match(first[2].label, /攻击宣言/)
assert.match(second[2].label, /成为攻击对象.*墓地/)
assert.doesNotMatch(second[2].label, /攻击宣言/)
assert.deepEqual(buildCardHistory({ ...source, instanceId: 'unknown' }), [])

function node(id: string, allCards: LightweightCardSnapshot[]): EngineTimelineNode {
  return { id, boardState: { allCards } } as EngineTimelineNode
}

const attack = step('engine', {
  origin: 'engine',
  actId: 'hit',
  actionType: 'ATTACK',
  logEvents: [{ kind: 'attack', attacker: field, defender: other, direct: false }]
})
const replay = {
  ...source,
  steps: [attack],
  replay: true,
  timeline: [node('root', [field, other]), node('hit', [field, grave])]
}
const target = buildCardHistory({ ...replay, instanceId: 'editor-b', engineId: 'b' })
assert.match(target[0].label, /怪兽区/)
assert.match(target[1].label, /成为攻击对象.*墓地/)
assert.doesNotMatch(target[1].label, /攻击宣言/)
assert.equal(buildCardHistory({ ...replay, instanceId: 'a' })[1].label, '攻击宣言')
const gap = buildCardHistory({
  ...source,
  instanceId: 'a',
  steps: [step('gap', { boardAfter: [b] }), steps[0]]
})
assert.match(gap[1].label, /未记录/)
assert.doesNotMatch(gap[2].label, /→/)
const incomplete = buildCardHistory({
  ...source,
  instanceId: 'a',
  steps: [step('missing', {}), step('later', { boardAfter: [field] })]
})
assert.match(incomplete[2].label, /重新记录于/)
assert.doesNotMatch(incomplete[2].label, /→/)
const sharedSlot = [a, { ...b, sequence: a.sequence }]
const ambiguous = buildCardHistory({
  ...source,
  opening: sharedSlot,
  instanceId: 'a',
  steps: [step('target', { logEvents: [{ kind: 'target', cards: [a] }], boardAfter: sharedSlot })]
})
assert.equal(ambiguous.length, 1)

const state = createInitialDuelState(5, 'full')
state.steps = [...steps, attack]
state.initialBoardSnapshot = source.opening
useDuelStore.setState({ state })
const { setStepBookmark } = useDuelStore.getState()
setStepBookmark('summon', { name: '  开场  ', note: '  伏笔  ' })
setStepBookmark('second', { name: '第二张' })
const saved = parseDuelDocumentJson(JSON.stringify({ state: useDuelStore.getState().state }))
const branch = buildDuelDocumentBranch(saved, 'summon', '分支')
assert.equal(branch.state.steps?.length, 1)
assert.deepEqual(branch.state.steps?.[0].bookmark, { name: '开场', note: '伏笔' })
setStepBookmark('summon', undefined)
assert.equal(useDuelStore.getState().state.steps?.[0].bookmark, undefined)
assert.equal(useDuelStore.getState().state.steps?.[0].boardAfter, steps[0].boardAfter)

useDuelEngineStore.setState({ isInitialized: true })
useDuelStore.getState().previewStepBoard(0)
setStepBookmark('summon', { name: '预览时添加' })
useDuelStore.getState().exitPreview()
assert.equal(useDuelStore.getState().state.steps?.[0].bookmark?.name, '预览时添加')
setStepBookmark('engine', { name: '反击' })
const child = { ...node('child', []), parentId: 'hit' }
assert.equal(findHostStep(child, [...replay.timeline, child])?.step.bookmark?.name, '反击')
assert.equal(useDuelStore.getState().state.steps?.at(-1)?.origin, 'engine')
useDuelEngineStore.setState({ isInitialized: false })
const long = Array.from({ length: 200 }, (_, i) => step('step' + i, {}))
const items = buildStepLogItems(long)
const anchors = stepLogAnchors(items)
assert.equal(anchors.size, 200)
assert.equal(items[anchors.get('step0')!].kind, 'step')
assert.equal(items[anchors.get('step175')!].index, 175)
console.log('step-navigation-smoke passed')
