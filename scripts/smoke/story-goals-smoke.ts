import assert from 'node:assert/strict'
import {
  createInitialDuelState,
  parseDuelDocumentJson,
  type DuelStep,
  type StoryGoal
} from '@shared/index'
import { useDuelStore } from '../../src/renderer/src/stores/useDuelStore'
import { useDuelEngineStore } from '../../src/renderer/src/stores/useDuelEngineStore'
import { buildDuelDocumentBranch } from '../../src/renderer/src/utils/duelDocumentBranch'

const state = createInitialDuelState(5, 'full')
const steps: DuelStep[] = ['first', 'middle', 'last'].map((id) => ({
  id,
  turn: 1,
  turnPlayer: 0,
  actionPlayer: 0,
  phase: 'M1',
  actionType: 'DIALOGUE',
  boardAfter: [],
  bookmark: { name: '标记' + id }
}))
state.steps = steps
const duel = useDuelStore.getState
duel().loadState(parseDuelDocumentJson(JSON.stringify({ state })).state)
assert.equal(duel().state.storyGoals, undefined)
duel().addStoryGoal()
assert.equal(duel().state.storyGoals?.length, 1)
const first = duel().state.storyGoals![0]
assert.equal(first.done, false)
duel().removeStoryGoal(first.id)
assert.deepEqual(duel().state.storyGoals, [])
const intro = { id: 'intro', text: '开场\n补充说明' }
duel().saveStoryGoal(intro)
duel().addStoryGoal()
const goals = parseDuelDocumentJson(JSON.stringify({ state: duel().state })).state.storyGoals!
assert.deepEqual(goals[0], intro)
assert.equal(goals[1].done, false)
duel().loadState(state)
const goal: StoryGoal = { id: 'a', text: '误导对手', done: false }
const detail = '逆转\n\n第一回合盖卡\n  留到最后再发动'
const hint: StoryGoal = { id: 'b', text: detail, done: false }
const migrated = parseDuelDocumentJson(
  JSON.stringify({
    state: {
      ...state,
      storyGoals: [
        { id: 'first', text: '', done: false },
        { id: 'a', title: '误导对手', kind: 'goal', done: false },
        {
          id: 'b',
          title: '逆转',
          note: '\n第一回合盖卡\n  留到最后再发动',
          kind: 'foreshadow',
          stepId: 'first',
          payoffId: 'last',
          done: true
        }
      ]
    }
  })
)
assert.deepEqual(migrated.state.storyGoals, [
  goal,
  { ...hint, done: true, stepId: 'first', payoffId: 'last' }
])
duel().saveStoryGoal(goal)
duel().saveStoryGoal({ ...goal, text: detail })
assert.deepEqual(duel().state.storyGoals, [{ ...goal, text: detail }])
duel().saveStoryGoal(goal)
duel().saveStoryGoal(hint)
assert.equal(duel().state.storyGoals?.[1].done, false)
duel().saveStoryGoal({ ...hint, done: true })
assert.equal(duel().state.storyGoals?.length, 2)
assert.deepEqual(duel().state.steps, steps)
const saved = parseDuelDocumentJson(JSON.stringify({ state: duel().state }))
const branch = buildDuelDocumentBranch(saved, 'middle', '分支')
const copy = branch.state.storyGoals![1]
assert.equal(copy.done, true)
assert.equal(copy.text, detail)
duel().loadState(branch.state)
duel().saveStoryGoal({ ...copy, done: false })
assert.equal(saved.state.storyGoals![1].done, true)
assert.equal(duel().state.storyGoals![1].done, false)

useDuelEngineStore.setState({ isInitialized: true })
duel().previewStepBoard(0)
assert.ok(duel().previewReturn)
duel().saveStoryGoal({ ...goal, text: '预览时修改' })
duel().removeStoryGoal(hint.id)
duel().exitPreview()
assert.deepEqual(duel().state.storyGoals, [{ ...goal, text: '预览时修改' }])
useDuelEngineStore.setState({ isInitialized: false })
duel().resetDuel()
assert.equal(duel().state.storyGoals, undefined)
console.log('story-goals-smoke passed')
