<script setup>
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import { addNewTile, canMove, moveTile, resetGame } from './gamectrl.js'

const storageKey = 'zeta.2048.best'
function readBest() {
  try {
    const value = Number(localStorage.getItem(storageKey))
    if (Number.isSafeInteger(value) && value > 0) return value
  } catch { /* Private browsing */ }
  return 0
}
const best = ref(readBest())
const board = shallowRef(resetGame())
const score = ref(0)
const previous = shallowRef(null)
const won = ref(false)
const lost = computed(() => !canMove(board.value))
const animate = ref(false)
const tiles = computed(() => board.value.map((tile, i) => tile && {
  ...tile,
  transform: 'translate(' + (i % 4) * 100 + '%, ' + Math.floor(i / 4) * 100 + '%)',
}).filter(Boolean))

function restart() {
  animate.value = false
  board.value = resetGame()
  previous.value = null
  score.value = 0
  won.value = false
}

function undo() {
  if (!previous.value) return
  animate.value = false
  score.value = previous.value.score
  board.value = previous.value.board
  previous.value = null
  won.value = false
}

function move(direction, pointer = false) {
  if (won.value || lost.value) return
  const next = moveTile(board.value, direction)
  if (!next.changed) return

  previous.value = { board: board.value, score: score.value }
  animate.value = pointer
  won.value = next.board.some(tile => tile?.value === 2048) &&
    !board.value.some(tile => tile?.value >= 2048)
  addNewTile(next.board)
  board.value = next.board
  score.value += next.points
  if (score.value > best.value) {
    best.value = score.value
    try { localStorage.setItem(storageKey, String(best.value)) } catch { /* Session only */ }
  }
}

const keys = {
  ArrowUp: 'up', KeyW: 'up', ArrowLeft: 'left', KeyA: 'left',
  ArrowDown: 'down', KeyS: 'down', ArrowRight: 'right', KeyD: 'right',
}
function onKey(event) {
  if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey || event.isComposing ||
      event.target.closest?.('input, textarea, select, [contenteditable], dialog')) return
  if (event.code === 'KeyN' && !event.repeat) restart()
  const direction = keys[event.code]
  if (direction) {
    event.preventDefault()
    move(direction)
  }
}
onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))

let swipe = null
function startSwipe(event) {
  if (swipe || !event.isPrimary || event.button !== 0 || won.value || lost.value) return
  event.currentTarget.setPointerCapture(event.pointerId)
  swipe = { id: event.pointerId, x: event.clientX, y: event.clientY, start: event.timeStamp }
}
function endSwipe(event) {
  if (event.pointerId !== swipe?.id) return
  const dx = event.clientX - swipe.x
  const dy = event.clientY - swipe.y
  const elapsed = event.timeStamp - swipe.start
  swipe = null
  const length = Math.max(Math.abs(dx), Math.abs(dy))
  if (length < 18 || (length < 34 && length / elapsed < .12)) return
  if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left', true)
  else move(dy > 0 ? 'down' : 'up', true)
}
function cancelSwipe(event) {
  if (event.pointerId === swipe?.id) swipe = null
}
</script>

<template>
  <div class="game wrap page">
    <div class="game-info">
      <RouterLink to="/relax" class="back">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" aria-hidden="true"><path d="M20 12H4L11 5M4 12L11 19"/></svg>
        返回沙滩
      </RouterLink>
      <h1>2048</h1>
      <p>用方向键或滑动棋盘，让相同的数字碰在一起，合出 2048！</p>
      <dl class="scores">
        <div><dt>得分</dt><dd aria-live="polite">{{ score }}</dd></div>
        <div><dt>最高分</dt><dd>{{ best }}</dd></div>
      </dl>
      <div class="controls">
        <button class="button" @click="restart">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 5v6h6M4 10a8 8 0 1 1 2 8"/></svg>
          重新开始
        </button>
        <button class="button secondary" :disabled="!previous" @click="undo">撤销一步</button>
      </div>
    </div>

    <div class="board" :class="{ animate }" role="group" aria-label="2048 棋盘"
         @pointerdown="startSwipe" @pointerup="endSwipe"
         @pointercancel="cancelSwipe" @lostpointercapture="cancelSwipe">
      <div class="field">
        <div v-for="i in 16" :key="i" class="cell" aria-hidden="true"></div>
        <div v-for="tile in tiles" :key="'tile' + tile.id" class="tile" :style="{ transform: tile.transform }">
          <strong :key="tile.value" :data-tile="tile.value">{{ tile.value }}</strong>
        </div>
      </div>
      <div v-if="won || lost" class="result" role="status">
        <h2>{{ won ? '合出 2048 啦！' : '没有空位啦' }}</h2>
        <p>本局得分 {{ score }}</p>
        <button v-if="won && !lost" class="button" @click="won = false">继续挑战</button>
        <button v-else class="button" @click="restart">再来一局</button>
      </div>
    </div>
  </div>
</template>

<style scoped src="./game_2048.css"></style>
