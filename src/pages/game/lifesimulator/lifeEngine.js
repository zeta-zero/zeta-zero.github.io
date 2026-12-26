import { bottleYears, careers, defaultStats, labels, milestones, treasures } from './lifeData.js'
import { talents, combos } from './talents.js'
import { forks } from './forks.js'
import { events } from './events.js'

export const byId = Object.fromEntries(talents.map(t => [t.id, t]))
export const pairFor = id => combos.find(pair => pair.ids.includes(id))
export const linked = ids => combos.find(pair => pair.ids.every(id => ids.includes(id)))
export const currentPath = run => careers[run?.job]?.paths[run?.path]
export const years = 80
export const stageName = age => age < 6 ? '幼年' : age < 12 ? '童年' : age < 18 ? '少年' : age < 35 ? '青年' : age < 60 ? '中年' : '晚年'
const choose = (list, rng = Math.random) => list[Math.floor(rng() * list.length)]
export function shuffled(list, rng = Math.random) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// Deal at least one compatible pair and one legendary card, keeping every pinned card.
export function deal(held = [], previous = []) {
  const ids = [...held]
  const pool = byGrade => talents.filter(t => !ids.includes(t.id) && (!byGrade || t.grade === byGrade))
  const fresh = list => list.filter(t => !previous.includes(t.id))
  if (!linked(held)) {
    const pair = held.length ? pairFor(choose(held)) :
      choose(combos.filter(c => c.ids.every(id => !previous.includes(id))))
    ids.push(...pair.ids.filter(id => !ids.includes(id)))
  }
  for (const grade of [3, 2, 1, 1, 2, 1, 1]) {
    if (ids.length >= 8) break
    if (grade === 3 && ids.some(id => byId[id].grade === 3)) continue
    const unseen = t => !ids.some(id => byId[id].art === t.art)
    const preferred = fresh(pool(grade))
    const candidates = [preferred.filter(unseen), preferred, fresh(pool()).filter(unseen), fresh(pool())]
    ids.push(choose(candidates.find(list => list.length)).id)
  }
  const cards = shuffled(ids.filter(id => !held.includes(id)))
  if (!previous.length) return cards
  return previous.map(id => held.includes(id) ? id : cards.pop())
}

export function rollPoints() {
  const points = { int: 0, con: 0, chr: 0, mn: 0 }
  for (let i = 0; i < 20; i++) points[choose(Object.keys(points).filter(k => points[k] < 10))]++
  return points
}

export function startingStats(ids, points = defaultStats) {
  const base = { ...points, hap: 5 }
  return Object.fromEntries(Object.entries(base).map(([key, n]) =>
    [key, Math.max(0, ids.reduce((sum, id) => sum + (byId[id].delta[key] || 0), n))]))
}

// Each save owns its random stream. Reloading or rewinding preserves the same rolls.
function random(run) {
  run.seed = (Math.imul(1664525, run.seed) + 1013904223) >>> 0
  return run.seed / 4294967296
}
function write(run, type, entry) {
  const { title, text, art, delta = {}, note } = entry
  const changes = {}
  for (const key of Object.keys(delta)) {
    const diff = Math.max(-run.stats[key], delta[key])
    if (diff) changes[key] = diff
    run.stats[key] += diff
  }
  run.log.push({ age: run.age, type, title, text, art, note, delta: changes })
}

export function createRun(ids, points, letter = '', seed = Math.floor(Math.random() * 4294967296)) {
  const run = {
    age: 0, ids, letter, seed, stats: startingStats(ids, points), log: [], pending: null,
    job: null, path: null, used: [], planned: {}, found: [], rewind: null, rewound: false,
  }
  const rng = () => random(run)
  const reserved = new Set([...milestones, ...bottleYears, 58])
  const schedule = (from, span) => choose(Array.from({ length: span }, (_, i) => i + from)
    .filter(age => !reserved.has(age) && !run.planned[age]), rng)
  shuffled(ids, rng).forEach((id, index) => {
    const talent = byId[id]
    const age = schedule([8, 20, 35][index], [11, 14, 19][index])
    run.planned[age] = { ...talent.story, type: '天赋奇遇', title: talent.name }
  })
  const pair = linked(ids)
  if (pair) run.planned[schedule(15, 38)] = { ...pair, type: '天赋共鸣', title: pair.name }
  write(run, '出生', { title: '你好，小岛！', art: 'day',
    text: '清晨第一班渡轮鸣笛时，你出生了。窗台上躺着一枚时光贝，贴近耳朵，能听见未来的潮声。' })
  return run
}

export function chance(run, key, lucky = false) {
  const points = run.stats[key]
  const base = Math.round(22 + 68 * points / (points + 8) + Math.min(10, run.stats.hap / 2))
  return Math.min(100, base + (lucky && run.stats.mn >= 2 ? 20 : 0))
}

function decision(run) {
  if (run.age === 18) {
    return {
      title: '码头上的六张船票', text: '毕业这天，六封邀请函一起塞进了信箱。带上你最喜欢的那一封，去试一种生活吧。', art: 'coast',
      choices: careers.map(job => ({ label: job.title, text: job.intro, delta: { [job.skill]: 3 }, art: job.art })),
    }
  }
  if (run.age === 32) {
    const job = careers[run.job]
    return { title: job.title + '的新计划', text: job.prompt, art: job.art,
      choices: job.paths.map((path, i) => ({ ...path, delta: i ? { chr: 2, hap: 1 } : { int: 2, con: 1 } })) }
  }
  if (bottleYears.includes(run.age)) {
    const bottles = shuffled(treasures.filter(t => !run.found.includes(t.title)), () => random(run)).slice(0, 3)
    return { bottle: true, title: '退潮后的漂流瓶', art: 'sail', text: '三只玻璃瓶在沙滩上闪闪发光。下一朵浪花扑过来之前，你只来得及捡起一只。',
      choices: bottles.map((t, i) => ({ ...t, label: ['海盐蓝', '蜜橘黄', '薄荷绿'][i] })) }
  }
  return choose(forks.filter(f => f.age === run.age), () => random(run))
}

export function advance(run) {
  if (run.pending || run.done) return
  run.age++
  const age = run.age
  if (age === years) return finish(run)
  if (milestones.includes(age) || bottleYears.includes(age)) {
    run.pending = decision(run)
  } else if (run.planned[age]) {
    const story = run.planned[age]
    write(run, story.type, story)
    delete run.planned[age]
  } else if (age === 58) {
    const path = currentPath(run)
    write(run, '岁月回响', { title: path.label, text: path.echo, art: path.art, delta: { hap: 3 } })
  } else {
    const candidates = events.filter(e => age >= e.min && age <= e.max && !run.used.includes(e.text))
    const entry = choose(candidates, () => random(run))
    run.used.push(entry.text)
    write(run, '岛上日常', entry)
  }
}

export function decide(run, index, lucky = false) {
  const fork = run.pending
  if (!fork?.choices[index] || run.done) return
  // Only the latest crossroads is recoverable. Avoid nesting earlier saves.
  if (!run.rewound) run.rewind = JSON.stringify({ ...run, rewind: null })
  const pick = fork.choices[index]
  const roll = pick.risk ? Math.ceil((1 - random(run)) * 100) : null
  const candy = pick.risk && lucky && run.stats.mn >= 2
  const odds = pick.risk && chance(run, pick.risk, candy)
  const success = !pick.risk || roll <= odds
  const result = success ? pick : pick.fail
  const delta = { ...result.delta }
  if (candy) delta.mn = (delta.mn || 0) - 2
  if (fork.bonus) delta.mn = (delta.mn || 0) + 2
  if (run.age === 18) run.job = index
  if (run.age === 32) run.path = index
  if (fork.bottle) run.found.push(pick.title)
  write(run, fork.bottle ? '漂流瓶' : '人生抉择', {
    ...result, delta, title: fork.bottle ? pick.title : pick.label, art: result.art || fork.art,
    note: pick.risk ? (candy ? '好运糖 · ' : '') + labels[pick.risk] + '挑战' + (success ? '成功' : '失手') + ' · 掷出 ' + roll + ' / 目标 ≤ ' + odds
      : fork.bonus ? '听潮成功 · 已含 2 枚奖励贝币' : '',
  })
  if (result.later) {
    // Reserve a free year, leaving career milestones and talent stories intact.
    const free = year => !run.planned[year] && !milestones.includes(year) && !bottleYears.includes(year) && year !== 58
    const options = [2, 3, 4].map(n => run.age + n).filter(free)
    let age = options.length ? choose(options, () => random(run)) : run.age + 5
    while (!free(age)) age++
    run.planned[age] = { ...result.later, title: pick.label, type: '岁月回响' }
  }
  run.pending = null
}

export function rewind(run) {
  if (!run.rewind || run.rewound || run.done) return
  Object.assign(run, JSON.parse(run.rewind), { rewound: true, rewind: null })
}

export function finish(run) {
  if (run.done || run.pending) return
  const ending = run.age === years && currentPath(run)
  const title = ending ? ending.title : '中途停靠的旅人'
  const text = ending ? ending.end : '你在此刻合上了手账，把余下的空白交给海风。下次靠岸，或许会遇见另一个自己。'
  write(run, '终章', { title, text, art: ending ? ending.art : 'sail' })
  const score = Object.values(run.stats).reduce((a, b) => a + b, 0) + run.age
  run.done = { score, rank: score >= 222 ? 'SSS' : score >= 214 ? 'SS' : score >= 206 ? 'S' : score >= 196 ? 'A' : 'B' }
  run.rewind = null
  run.used = []
  run.planned = {}
}
