<script setup>
import { computed, nextTick, ref, onBeforeUnmount } from 'vue'
import Icon from './Icon.vue'
import { postcards } from './postcards.js'

const dialog = ref(null)
const card = ref(null)
const index = ref(0)
const current = computed(() => postcards[index.value])
const album = ref(false)
const picker = ref(null)
const custom = ref(null)
const message = computed(() => custom.value || current.value.words)
const ready = ref(false)
const error = ref(false)
let picture
let oldOverflow = ''

function draw() {
  if (!picture?.naturalWidth || !card.value) return
  const ctx = card.value.getContext('2d')
  ctx.fillStyle = '#fffdf6'
  ctx.fillRect(0,0,1200,768)
  const scale = Math.max(1136 / picture.width, 466 / picture.height)
  const sw = 1136 / scale
  const sh = 466 / scale
  ctx.drawImage(picture, (picture.width - sw)/2, (picture.height - sh)/2, sw, sh, 32,32,1136,466)
  ctx.fillStyle = '#12405c'
  ctx.font = 'bold 49px "Microsoft YaHei", sans-serif'
  ctx.fillText(message.value, 60,607,1080)
  ctx.fillStyle = '#097a80'
  ctx.font = 'bold 56px Caveat, cursive'
  ctx.fillText('Zeta Island',60,708)
  ctx.font = '800 32px Nunito, sans-serif'
  ctx.fillText(new Date().toLocaleDateString('zh-CN', { year:'numeric', month:'2-digit', day:'2-digit' }),934,701,210)
  ready.value = true
}

function choose(i) {
  if (custom.value === '') custom.value = null
  if (album.value) {
    album.value = false
    nextTick(() => picker.value.focus({ preventScroll: true }))
  }
  index.value = (i + postcards.length) % postcards.length
  ready.value = false
  error.value = false
  const img = new Image()
  picture = img
  img.onload = () => { if (picture === img) draw() }
  img.onerror = () => { if (picture === img) error.value = true }
  img.src = current.value.image
}
function flip(event) {
  if (album.value || event.target.matches('input') || event.altKey || event.metaKey || event.ctrlKey) return
  if (event.key === 'ArrowLeft') choose(index.value - 1)
  if (event.key === 'ArrowRight') choose(index.value + 1)
}
function open(night) {
  oldOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  album.value = false
  dialog.value.showModal()
  choose(night ? 1 : 0)
}
function restore() {
  document.body.style.overflow = oldOverflow
}
function save() {
  const link = document.createElement('a')
  link.download = 'Zeta-Island-' + current.value.id + '.png'
  link.href = card.value.toDataURL('image/png')
  link.click()
}
onBeforeUnmount(() => {
  if (dialog.value?.open) restore()
})
defineExpose({ open })
</script>

<template>
  <dialog ref="dialog" aria-labelledby="post-title" @close="restore" @click.self="dialog.close()" @keydown="flip">
    <section>
      <header>
        <h2 id="post-title"><img src="/island/gull.svg" alt="" width="41" /> 海鸥邮局</h2>
        <button ref="picker" class="picker" :aria-expanded="album" @click="album = !album">
          <svg viewBox="0 0 18 18" width="15" fill="currentColor" aria-hidden="true">
            <rect v-for="n in 4" :key="n" :x="(n-1)%2*10" :y="n>2 ? 10 : 0" width="8" height="8" rx="2" />
          </svg>
          {{ album ? '返回预览' : '选风景' }}
        </button>
        <button aria-label="关闭明信片" @click="dialog.close()"><Icon name="close" /></button>
      </header>
      <div v-if="album" class="album" role="group" aria-label="全部风景">
        <button v-for="(item, i) in postcards" :key="item.id" :aria-pressed="i===index" @click="choose(i)">
          <span :style="{ backgroundPosition: (i%5)*25 + '% ' + Math.floor(i/5)*25 + '%' }" />
          {{ item.name }}
        </button>
      </div>
      <div v-show="!album">
        <p v-if="error" role="alert">风景加载失败，请换一张试试。</p>
        <canvas ref="card" width="1200" height="768" :class="{ loading: !ready }" :aria-label="current.name + '，' + message" />
        <div class="flips">
          <button aria-label="上一张" @click="choose(index - 1)"><Icon name="arrow" :size="19" /></button>
          <span aria-live="polite">{{ current.name }} <small>{{ index + 1 }} / {{ postcards.length }}</small></span>
          <button aria-label="下一张" @click="choose(index + 1)"><Icon name="arrow" :size="19" /></button>
        </div>
        <input :value="custom ?? current.words" maxlength="22" aria-label="明信片留言，最多 22 个字"
               placeholder="留空使用风景配文" @input="custom = $event.target.value; draw()" />
        <div class="options">
          <button class="button secondary" @click="choose(index + 1 + Math.floor(Math.random() * (postcards.length-1)))"><Icon name="shuffle" :size="18" />随机一张</button>
          <button class="button" :disabled="!ready" @click="save"><Icon name="download" :size="18" />保存明信片</button>
        </div>
      </div>
    </section>
  </dialog>
</template>

<style scoped>
dialog { color: var(--ink); width: min(92%,565px); padding: 0; border: 0; border-radius: 27px; background: #e3f6fa; max-height: 92dvh }
dialog::backdrop { background: #082f50a3 }
@media (prefers-reduced-motion: no-preference) {
  dialog[open]:not(:has(:focus-visible)) {
    transition: transform .25s var(--ease), opacity .2s ease;
    @starting-style { transform: translateY(15px) scale(.95); opacity: 0 }
  }
}
section { padding: clamp(16px,4vw,30px) }
header, h2, .options { display: flex; align-items: center; gap: 9px }
header { justify-content: space-between; margin-bottom: 18px }
header button { background: white; padding: 7px; height: 39px; width: 39px; border-radius: 50% }
canvas { display:block; width: 100%; box-shadow: 0 6px 14px #18445524; transform: rotate(-1deg) }
canvas.loading { opacity: .4 }
input { display: block; width: 100%; border: 1px solid #c2e2eb; background: white; padding: 12px; border-radius: 12px }
.picker { margin-left: auto; display: flex; align-items: center; justify-content: center; gap: 6px; padding-inline: 13px; width: auto; border-radius: 24px; font-weight: 800; font-size: .87rem; color: #076f77 }
.flips { display: flex; align-items: center; justify-content: center; gap: 10px; margin: 15px 0 9px; font-weight: 800 }
.flips span { min-width: 150px; text-align: center }
.flips small { color: #436678; margin-left: 6px; font-variant-numeric: tabular-nums }
.flips button { width: 40px; height: 40px; border-radius: 50% }
.flips button:first-child svg { transform: rotate(180deg) }
.album { display: grid; grid-template-columns: repeat(5,minmax(0,1fr)); gap: 11px 8px }
.album button { background: white; padding: 4px; border-radius: 11px; font-size: .77rem; font-weight: 700 }
.album button[aria-pressed=true] { background: var(--sun) }
.album span { display: block; aspect-ratio: 1.6; margin-bottom: 4px; border-radius: 8px; background: url('/island/cards/album.webp') 0 0 / 500% 500% }
@media (hover:hover) and (pointer:fine) {
  .album button:hover, .flips button:hover, header button:hover { background-color: #ffea9b }
}
.options { justify-content: center; gap: 16px; margin: 18px 0 6px }
@media (max-width: 510px) {
  .album { grid-template-columns: repeat(3,minmax(0,1fr)); gap: 8px }
  .picker { padding-inline: 10px; font-size: .8rem }
  header { gap: 4px }
  .options { gap: 9px }
  .options .button { font-size: .84rem; padding-inline: .9em; gap: 4px }
  h2 { font-size: 1.25rem }
}
@media (max-width: 350px) {
  h2 img { display: none }
}
</style>
