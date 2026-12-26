<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import Icon from '../../../components/island/Icon.vue'
import Keepsake from './Keepsake.vue'
import LifeSetup from './LifeSetup.vue'
import LifeSimulator from './LifeSimulator.vue'
import LifeBook from './LifeBook.vue'
import { createRun, advance, decide, deal, rollPoints, rewind, finish, byId } from './lifeEngine.js'
import { talents } from './talents.js'
import { endings } from './lifeData.js'
import { picture, readLedger, remember, ledgerKey, downloadCard } from './lifeUI.js'
import './life.css'

const ledger = ref(readLedger())
const screen = ref('welcome')
const run = ref(ledger.value.run)
const panel = ref('')
const modal = ref()
const root = ref()
const saved = ref(true)
const auto = ref(false)
const speed = ref(1)
const error = ref('')
let timer
const last = computed(() => run.value?.log.at(-1))
const shelves = computed(() => [
  ['talents', '天赋图鉴', ledger.value.talents.length + ' / ' + talents.length + ' 已体验'],
  ['endings', '结局相册', ledger.value.endings.length + ' / ' + endings.length + ' 已解锁'],
  ['history', '人生手账', ledger.value.played ? '已记录 ' + ledger.value.played + ' 段人生' : '还没有故事'],
])

function pause() {
  auto.value = false
  clearTimeout(timer)
}
function show(next) {
  pause()
  screen.value = next
  error.value = ''
  nextTick(() => {
    root.value?.focus({ preventScroll: true })
    if (window.scrollY > root.value.offsetTop) root.value.scrollIntoView({ block: 'start' })
  })
}
function open(name) {
  pause()
  panel.value = name
  nextTick(() => modal.value?.showModal())
}
function close() {
  modal.value?.close()
  panel.value = ''
}
function save() {
  remember(ledger.value, run.value)
  try {
    localStorage.setItem(ledgerKey, JSON.stringify(ledger.value))
    saved.value = true
  } catch { saved.value = false }
  if (run.value.done) show('summary')
}
function start(ids, points, letter) {
  run.value = createRun(ids, points, letter)
  save()
  show('play')
}
function step(skip = false) {
  const r = run.value
  if (r.pending || r.done) return
  do {
    advance(r)
  } while (skip && !r.done && !r.pending)
  if (r.pending || r.done) pause()
  save()
}
function schedule() {
  timer = setTimeout(() => {
    if (!auto.value) return
    step()
    if (auto.value) schedule()
  }, 1800 / speed.value)
}
function toggle() {
  if (auto.value) return pause()
  auto.value = true
  schedule()
}
function act(action, index, lucky) {
  if (action === 'auto') return toggle()
  if (action === 'speed') {
    speed.value = speed.value === 4 ? 1 : speed.value * 2
    if (auto.value) { clearTimeout(timer); schedule() }
    return
  }
  pause()
  if (action === 'bonus' && run.value.pending?.bottle) {
    run.value.pending.bonus = true
    save()
  } else if (action === 'choice') {
    decide(run.value, index, lucky)
    save()
  } else if (action === 'step' || action === 'skip') step(action === 'skip')
  else open(action)
}
function confirm() {
  const type = panel.value
  close()
  if (type === 'new') return show('setup')
  if (type === 'rewind') rewind(run.value)
  if (type === 'finish') finish(run.value)
  save()
}
async function download() {
  try { await downloadCard(run.value, run.value.ids.map(id => byId[id].name)) }
  catch { error.value = '纪念卡没能生成，请稍后重试。' }
}
function visibility() { if (document.hidden) pause() }
onMounted(() => document.addEventListener('visibilitychange', visibility))
onBeforeUnmount(() => {
  pause()
  document.removeEventListener('visibilitychange', visibility)
})
</script>

<template>
  <section ref="root" class="wrap isle-life" tabindex="-1" aria-label="小岛人生模拟器">
    <div class="life-bar">
      <RouterLink v-if="screen === 'welcome'" to="/relax"><Icon name="arrow"/>拾贝沙滩</RouterLink>
      <button v-else @click="show('welcome')"><Icon name="arrow"/>返回封面</button>
      <div class="life-tools">
        <button v-if="screen === 'play' || screen === 'summary'" @click="open('log')"><Icon name="book" :size="18"/>查看年表</button>
        <button @click="open('help')"><span class="help-icon">?</span>玩法说明</button>
      </div>
    </div>
    <p v-if="!saved" class="life-note" role="status">浏览器存储不可用，当前进度仅在本页保留。</p>
    <div v-if="screen === 'welcome'" class="life-welcome">
      <div class="life-cover">
        <img src="/island/life.webp" alt="戴草帽的小海鸥背着行囊，在灯塔对岸展开一张地图" width="1961" height="802" fetchpriority="high"/>
        <div class="cover-copy">
          <div class="life-script">My Island Life</div>
          <h1>小岛人生<svg viewBox="0 0 50 56" aria-hidden="true"><path d="M6 28 14 8M21 32 39 17M25 46l17-2"/></svg></h1>
          <p>抽三张天赋卡，过一段不一样的人生。<br/>这一次，海风会把你带到哪里？</p>
          <div class="life-actions">
            <template v-if="ledger.run">
              <button class="button" @click="show('play')">继续人生 · {{ run.age }} 岁 <Icon name="arrow"/></button>
              <button class="button secondary" @click="open('new')"><Icon name="dice"/>新开一局</button>
            </template>
            <template v-else>
              <button class="button start-btn" @click="show('setup')">开启人生 <Icon name="arrow"/></button>
              <button class="button secondary" @click="start(deal().slice(0, 3), rollPoints())"><Icon name="dice"/>随机开局</button>
            </template>
          </div>
        </div>
      </div>
      <div class="life-shelves">
        <button v-for="[id, title, info] in shelves" :key="id" @click="open(id)">
          <Keepsake :kind="id"/>
          <span><strong>{{ title }}</strong><small>{{ info }}</small></span>
          <Icon name="arrow" :size="19"/>
        </button>
      </div>
    </div>
    <LifeSetup v-else-if="screen === 'setup'" @start="start"/>
    <LifeSimulator v-else-if="screen === 'play'" :run="run" :auto="auto" :speed="speed" @act="act"/>
    <section v-else class="life-paper life-result">
      <img :src="picture(last.art)" alt=""/>
      <div>
        <p class="life-script">Bon voyage!</p>
        <h1>{{ last.title }}</h1>
        <p class="life-result-score">{{ run.age }} 岁　·　{{ run.done.score }} 分　·　{{ run.done.rank }} 级</p>
        <p>{{ last.text }}</p>
        <blockquote v-if="run.letter && run.age === 80"><small>启程时的你寄来一封信</small>{{ run.letter }}</blockquote>
        <p class="life-note">{{ run.ids.map(id => byId[id].name).join('　·　') }}</p>
        <div class="life-actions">
          <button class="button" @click="show('setup')"><Icon name="dice"/>再来一局</button>
          <button class="button secondary" @click="download"><Icon name="download"/>保存纪念卡</button>
        </div>
        <p v-if="error" role="alert">{{ error }}</p>
      </div>
    </section>
    <dialog ref="modal" class="life-modal" aria-labelledby="life-modal-title" @cancel.prevent="close" @click.self="close">
      <LifeBook v-if="panel" :panel="panel" :run="run" :ledger="ledger" @close="close" @confirm="confirm"/>
    </dialog>
  </section>
</template>
