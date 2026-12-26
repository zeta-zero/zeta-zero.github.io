// Run from the project root with node --test tests/islandLife.test.js
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  advance, createRun, deal, decide, finish, linked, rewind, rollPoints, years, byId, chance,
} from '../src/pages/game/lifesimulator/lifeEngine.js'
import { bottleYears, careers, milestones } from '../src/pages/game/lifesimulator/lifeData.js'
import { talents, combos } from '../src/pages/game/lifesimulator/talents.js'
import { forks } from '../src/pages/game/lifesimulator/forks.js'

const reload = value => JSON.parse(JSON.stringify(value))
const ids = talents.map(t => t.id)
const party = [...combos[0].ids, ids.find(id => !combos[0].ids.includes(id))]
const make = (seed = 1) => createRun(party, undefined, '还记得小时候的风筝吗？', seed)

test('发牌和换牌保留已选位置，每手包含传说与一组共鸣', () => {
  assert.equal(new Set(ids).size, ids.length)
  let hand = deal()
  for (let i = 0; i < 120; i++) {
    const held = hand.slice(1, 1 + (i % 4))
    const next = deal(held, hand)
    assert.equal(next.length, 8)
    assert.equal(new Set(next).size, 8)
    assert.ok(linked(next))
    assert.ok(next.some(id => byId[id].grade === 3))
    for (const id of held) assert.equal(next.indexOf(id), hand.indexOf(id))
    hand = next
    const points = Object.values(rollPoints())
    assert.equal(points.reduce((a, b) => a + b), 20)
    assert.ok(points.every(n => Number.isInteger(n) && n >= 0 && n <= 10))
  }
})

test('每局抵达八十岁，逐年记账，剧情回响与实际选择一致', () => {
  const endings = new Set()
  for (let seed = 0; seed < 240; seed++) {
    const group = seed % 2 ? party : [0, 1, 2].map(i => ids[(seed + i * 7) % ids.length])
    const run = createRun(group, undefined, '', seed)
    const totals = { ...run.stats }
    const echoes = []
    for (let age = 1; age <= years; age++) {
      advance(run)
      assert.equal(run.age, age)
      assert.equal(Boolean(run.pending), milestones.includes(age) || bottleYears.includes(age))
      if (run.pending) {
        const { choices } = run.pending
        const index = age === 18 ? seed % careers.length
          : age === 32 ? Math.floor(seed / careers.length) % choices.length
          : (seed + age) % choices.length
        const choice = choices[index]
        decide(run, index)
        const result = run.log.at(-1).text === choice.text ? choice : choice.fail
        assert.ok(result && result.text === run.log.at(-1).text)
        if (result.later) echoes.push({ age, label: choice.label, text: result.later.text })
      }
      const entry = run.log.at(-1)
      assert.equal(entry.age, age)
      assert.ok(entry.text && entry.art)
      for (const [key, delta] of Object.entries(entry.delta)) totals[key] += delta
      assert.deepEqual(run.stats, totals)
      assert.ok(Object.values(totals).every(n => Number.isInteger(n) && n >= 0))
    }
    assert.equal(run.log.length, years + 1)
    assert.ok(run.done.rank && Number.isFinite(run.done.score))
    assert.equal(run.found.length, bottleYears.length)
    assert.equal(new Set(run.found).size, run.found.length)
    const entries = type => run.log.filter(e => e.type === type)
    const daily = entries('岛上日常')
    assert.equal(new Set(daily.map(e => e.text)).size, daily.length)
    assert.deepEqual(entries('天赋奇遇').map(e => e.title).sort(), group.map(id => byId[id].name).sort())
    assert.equal(entries('天赋共鸣').length, linked(group) ? 1 : 0)
    assert.equal(echoes.length, new Set(forks.map(e => e.age)).size)
    const actual = entries('岁月回响')
    assert.equal(actual.length, echoes.length + 1)
    for (const expected of echoes) {
      const echo = actual.find(e => e.title === expected.label && e.text === expected.text)
      assert.ok(echo && echo.age >= expected.age + 2 && echo.age <= expected.age + 7)
    }
    const path = careers[run.job].paths[run.path]
    assert.equal(run.log[58].text, path.echo)
    assert.equal(run.log.at(-1).title, path.title)
    endings.add(path.title)
  }
  assert.equal(endings.size, careers.flatMap(job => job.paths).length)
})

test('存档后继续与连续游玩得到相同的挑战结果、纪念品和结局', () => {
  const run = make(91)
  let resumed = reload(run)
  for (let i = 0; i < years; i++) {
    advance(run)
    advance(resumed)
    if (run.pending) {
      resumed = reload(resumed)
      const index = Math.max(0, run.pending.choices.findIndex(c => c.risk))
      decide(run, index)
      decide(resumed, index)
    }
    resumed = reload(resumed)
  }
  assert.deepEqual(resumed, reload(run))
})

test('反悔还原最近一次选择前的状态，重复同一选择不会重掷，且只能反悔一次', () => {
  const run = make(23)
  for (let age = 1; age <= years; age++) {
    advance(run)
    if (!run.pending) continue
    const index = run.pending.choices.findIndex(c => c.risk)
    if (index < 0) { decide(run, 0); continue }
    const before = reload(run)
    decide(run, index)
    const after = reload(run)
    advance(run)
    rewind(run)
    assert.deepEqual(reload(run), { ...before, rewind: null, rewound: true })
    decide(run, index)
    assert.deepEqual(reload(run), { ...after, rewind: null, rewound: true })
    const snapshot = reload(run)
    rewind(run)
    assert.deepEqual(reload(run), snapshot)
    return
  }
  assert.fail('没有遇到冒险选项')
})

test('读档后改选只留下新剧情的回响，旧选择的后续不会串入新人生', () => {
  const run = make(7)
  for (let i = 0; i < milestones[0]; i++) advance(run)
  const previous = run.pending.choices[0].label
  decide(run, 0)
  advance(run)
  const resumed = reload(run)
  rewind(resumed)
  const replacement = resumed.pending.choices[1].label
  decide(resumed, 1)
  for (let i = resumed.age; i < years; i++) {
    advance(resumed)
    if (resumed.pending) decide(resumed, 0)
  }
  assert.ok(!resumed.log.some(entry => entry.title === previous))
  assert.deepEqual(resumed.log.filter(entry => entry.title === replacement).map(entry => entry.type),
    ['人生抉择', '岁月回响'])
})

test('暂停在抉择时不能跳年或结算，提早收笔后也不能重复结算', () => {
  const run = make()
  for (let i = 0; i < milestones[0]; i++) advance(run)
  const waiting = reload(run)
  advance(run)
  finish(run)
  decide(run, -1)
  assert.deepEqual(reload(run), waiting)
  decide(run, 0)
  finish(run)
  assert.ok(run.done)
  const ended = reload(run)
  finish(run)
  advance(run)
  rewind(run)
  assert.deepEqual(reload(run), ended)
})

test('听潮奖励随瓶子结算，回到过去后不能重复叠加', () => {
  const run = make(55)
  while (run.age < bottleYears[0]) {
    if (run.pending) decide(run, 0)
    advance(run)
  }
  const before = run.stats.mn
  const prize = run.pending.choices[0].delta.mn || 0
  run.pending.bonus = true
  decide(run, 0)
  assert.equal(run.stats.mn, before + prize + 2)
  rewind(run)
  decide(run, 0)
  assert.equal(run.stats.mn, before + prize + 2)
})

test('好运糖只在参与挑战时扣费，贝币不足时不会生效', () => {
  const run = make(12)
  while (!run.done) {
    advance(run)
    if (!run.pending) continue
    const risky = run.pending.choices.findIndex(c => c.risk)
    if (risky < 0) { decide(run, 0); continue }
    const option = run.pending.choices[risky]
    run.stats.mn = 1
    assert.equal(chance(run, option.risk), chance(run, option.risk, true))
    run.stats.mn = 8
    assert.equal(chance(run, option.risk, true), Math.min(100, chance(run, option.risk) + 20))
    const safe = reload(run)
    decide(safe, 0, true)
    assert.equal(safe.stats.mn, 8 + (run.pending.choices[0].delta.mn || 0))
    decide(run, risky, true)
    const result = run.log.at(-1).text === option.text ? option : option.fail
    assert.equal(run.stats.mn, 6 + (result.delta.mn || 0))
    return
  }
  assert.fail('未出现挑战选项')
})
