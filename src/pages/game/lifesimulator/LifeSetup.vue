<script setup>
import { computed, nextTick, ref } from 'vue'
import Icon from '../../../components/island/Icon.vue'
import { grades, labels, defaultStats } from './lifeData.js'
import { byId, pairFor, linked, deal, rollPoints, startingStats } from './lifeEngine.js'
import { effects, picture } from './lifeUI.js'

const emit = defineEmits(['start'])
const ids = ref(deal())
const selected = ref([])
const allocating = ref(false)
const points = ref({ ...defaultStats })
const letter = ref('')
const intro = ref(null)
const free = computed(() => 20 - Object.values(points.value).reduce((sum, n) => sum + n, 0))
const pair = computed(() => linked(selected.value))
const finalStats = computed(() => startingStats(selected.value, points.value))
const hint = computed(() => {
  if (pair.value) return '共鸣已点亮 · ' + pair.value.name
  if (selected.value.length === 3) return '三张都选好啦，准备出发！'
  if (selected.value.length) {
    const id = selected.value.at(-1)
    const friend = pairFor(id).ids.find(other => id !== other)
    return byId[id].name + ' + ' + byId[friend].name + ' 可触发共鸣'
  }
  return '选中后会锁定卡片，换一批也会保留。'
})
function toggle(id) {
  if (selected.value.includes(id)) selected.value = selected.value.filter(i => i !== id)
  else if (selected.value.length < 3) selected.value.push(id)
}
function go(next) {
  allocating.value = next
  nextTick(() => {
    intro.value?.focus({ preventScroll: true })
    if (window.scrollY > intro.value.offsetTop) intro.value.scrollIntoView({ block: 'start' })
  })
}
</script>
<template>
  <section ref="intro" class="life-setup" tabindex="-1">
    <template v-if="!allocating">
      <div class="life-heading">
        <div><h1>挑选你的天赋 <small>{{ selected.length }} / 3</small></h1><p>八选三，合拍的天赋还能解锁隐藏奇遇。</p></div>
        <button class="button secondary" :disabled="selected.length === 3" @click="ids = deal(selected, ids)"><Icon name="shuffle" :size="18"/>换一批</button>
      </div>
      <div class="talent-deck">
        <button v-for="(id, i) in ids" :key="id" class="talent-card life-paper" :aria-pressed="selected.includes(id)"
                :style="{ '--i': i }" :disabled="selected.length === 3 && !selected.includes(id)" @click="toggle(id)">
          <div class="talent-picture">
            <img :src="picture(byId[id].art)" alt=""/>
            <small :class="'grade-' + byId[id].grade">{{ grades[byId[id].grade] }}</small>
            <b v-if="selected.includes(id)" aria-hidden="true">✓</b>
            <b v-else-if="pairFor(id).ids.some(other => selected.includes(other)) && selected.length < 3" class="link-pair">共鸣</b>
          </div>
          <div class="talent-copy">
            <strong>{{ byId[id].name }}</strong>
            <span>{{ byId[id].desc }}</span>
            <small>{{ effects(byId[id].delta) }}</small>
          </div>
        </button>
      </div>
      <div class="deck-confirm">
        <span aria-live="polite" :class="{ linked: pair }">{{ hint }}</span>
        <button class="button confirm-btn" :disabled="selected.length !== 3" @click="go(true)">下一步 · 分配属性 <Icon name="arrow"/></button>
      </div>
    </template>
    <template v-else>
      <div class="life-heading">
        <div><h1>出发前的准备</h1><p>分配 20 点初始属性。先减后加，快乐从 5 点起步。</p></div>
        <button class="button secondary" @click="go(false)">重选天赋</button>
      </div>
      <div class="prep-grid">
        <section class="life-paper prep-ticket">
          <img :src="picture(byId[selected[0]].art)" alt=""/>
          <div>
            <p class="life-script">Dear future me,</p>
            <label for="letter">给 80 岁的自己留句话 <small>选填</small></label>
            <textarea id="letter" v-model.trim="letter" maxlength="70" placeholder="等到那天，记得再来海边走一走。" rows="2"></textarea>
            <p class="life-note">{{ selected.map(id => byId[id].name).join(' · ') }}</p>
            <strong v-if="pair" class="linked">共鸣 · {{ pair.name }}</strong>
          </div>
        </section>
        <section class="life-paper prep-points">
          <div class="points-top">
            <h2>待分配 <em>{{ free }}</em></h2>
            <button @click="points = rollPoints()"><Icon name="dice" :size="19"/>随机分配</button>
          </div>
          <div v-for="(label, key) in labels" :key="key" class="attr-row">
            <strong>{{ label }}</strong>
            <button :aria-label="'减少' + label" :disabled="!points[key]" @click="points[key]--">−</button>
            <b>{{ points[key] ?? 5 }}</b>
            <button :aria-label="'增加' + label" :disabled="key === 'hap' || !free || points[key] === 10" @click="points[key]++">+</button>
            <span>开局 <b>{{ finalStats[key] }}</b></span>
          </div>
          <p class="life-note">右侧已计入天赋加成。对应属性越高，挑战越容易成功。</p>
          <button class="button enter-life" :disabled="free !== 0" @click="emit('start', selected, points, letter)">启程去小岛 <Icon name="arrow"/></button>
        </section>
      </div>
    </template>
  </section>
</template>
