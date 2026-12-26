<script setup>
import { onBeforeUnmount, ref } from 'vue'
import Keepsake from './Keepsake.vue'
import { effects } from './lifeUI.js'

const props = defineProps({ fork: Object, age: Number })
const emit = defineEmits(['pick', 'bonus'])
const colors = ['#6bcdf3', '#ffbe60', '#51d9b2']
const pattern = Array.from({ length: 3 + Math.floor(props.age / 22) }, () => Math.floor(Math.random() * 3))
if (new Set(pattern).size === 1) pattern[1] = (pattern[0] + 1) % 3
const mode = ref('ready')
const lit = ref(-1)
const count = ref(0)
let timer

function play() {
  count.value = 0
  mode.value = 'show'
  function light(i) {
    if (i === pattern.length) {
      mode.value = 'repeat'
      return
    }
    lit.value = pattern[i]
    timer = setTimeout(() => {
      lit.value = -1
      timer = setTimeout(() => light(i + 1), 210)
    }, 680)
  }
  light(0)
}

function tap(index) {
  if (mode.value === 'show') return
  if (mode.value !== 'repeat') return emit('pick', index)
  if (pattern[count.value] !== index) {
    mode.value = 'miss'
    return
  }
  count.value++
  if (count.value === pattern.length) {
    mode.value = 'ready'
    emit('bonus')
  }
}

function cancel() {
  clearTimeout(timer)
  lit.value = -1
  mode.value = 'ready'
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="tide-game">
    <div class="life-choices bottles">
      <button v-for="(item, i) in fork.choices" :key="i" :class="{ glow: lit === i }"
              :aria-disabled="mode === 'show'" @click="tap(i)">
        <Keepsake kind="bottle" :hue="colors[i]"/>
        <span>{{ fork.bonus ? item.title : item.label }}</span>
        <small v-if="fork.bonus">{{ effects(item.delta) }}</small>
      </button>
    </div>
    <div class="tide-prompt" role="status">
      <span v-if="fork.bonus">听潮成功！挑一只瓶子，额外获得 2 贝币。</span>
      <template v-else-if="mode === 'ready' || mode === 'miss'">
        <span>{{ mode === 'miss' ? '浪花抢先了一步。可再试或直接选瓶。' : '直接选瓶，或记顺序赢 2 贝币。' }}</span>
        <button @click="play">{{ mode === 'miss' ? '再试一次' : '听潮挑战' }}</button>
      </template>
      <template v-else>
        <span v-if="mode === 'show'">记住 {{ pattern.length }} 次亮光 · {{ fork.choices[lit]?.label || '…' }}</span>
        <span v-else>轮到你了，按顺序点瓶子！ {{ count }} / {{ pattern.length }}</span>
        <button @click="cancel">退出挑战</button>
      </template>
    </div>
  </div>
</template>
<style scoped>
.tide-prompt { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 13px; color: var(--tide); font-size: .9rem; font-weight: 750 }
.tide-prompt button { border-radius: 30px; color: var(--ink); background: #ffdc74; padding: 9px 16px; white-space: nowrap }
.tide-game .bottles button.glow { background: #ffde76; box-shadow: 0 0 0 3px #ffb92d; transform: translateY(-4px) }
.tide-game .bottles button[aria-disabled=true] { cursor: wait }
.tide-game .bottles small { margin: 0; text-align: center }
@media (max-width: 480px) { .tide-prompt { font-size: .8rem } }
</style>
