<script setup>
import { computed, ref, watch } from 'vue'
import Icon from '../../../components/island/Icon.vue'
import TideGame from './TideGame.vue'
import { careers, labels } from './lifeData.js'
import { stageName, chance, byId, linked, years } from './lifeEngine.js'
import { picture, effects } from './lifeUI.js'

const props = defineProps({ run: Object, auto: Boolean, speed: Number })
const emit = defineEmits(['act'])
const current = computed(() => props.run.pending || props.run.log.at(-1))
const recent = computed(() => props.run.log.slice(props.run.pending ? -3 : -4, props.run.pending ? undefined : -1).reverse())
const combo = computed(() => linked(props.run.ids))
const story = ref(null)
watch(() => props.run.pending, () => {
  const pane = story.value
  if (pane && pane.getBoundingClientRect().top < -8) pane.scrollIntoView({ block: 'start' })
}, { flush: 'post' })
const lucky = ref(false)
watch(() => props.run.pending, () => { lucky.value = false })
</script>

<template>
  <div class="life-play">
    <aside class="life-paper life-pass">
      <div class="life-age">
        <img src="/island/gull.svg" width="56" height="56" alt=""/>
        <h1>{{ run.age }} <small>岁</small></h1>
        <div>{{ careers[run.job]?.title || stageName(run.age) }}<small>小岛人生</small></div>
      </div>
      <progress :value="run.age" :max="years" aria-label="人生进度"></progress>
      <dl class="life-stats">
        <div v-for="(label, key) in labels" :key="key">
          <dt>{{ label }}</dt>
          <dd>{{ run.stats[key] }}</dd>
        </div>
      </dl>
      <div class="pocket">
        <h2>随行天赋</h2>
        <div v-for="id in run.ids" :key="id"><img :src="picture(byId[id].art)" alt=""/>{{ byId[id].name }}</div>
        <strong v-if="combo" class="linked">共鸣 · {{ combo.name }}</strong>
      </div>
      <div class="pass-tools">
        <button :disabled="!run.rewind || run.rewound" @click="emit('act','rewind')">{{ run.rewound ? '时光贝已用' : '使用时光贝' }}</button>
        <button :disabled="!!run.pending" @click="emit('act','finish')">提前收笔</button>
      </div>
    </aside>
    <section ref="story" class="life-paper life-story">
      <div class="story-picture" :class="{ compact: run.pending }">
        <img :key="current.art" :src="picture(current.art)" alt=""/>
        <strong>{{ run.age }} 岁 · {{ current.type || (current.bottle ? '意外发现' : '人生抉择') }}</strong>
      </div>
      <div class="story-content">
        <div :key="run.age + (run.pending ? 'Q' : 'A')" class="story-text" aria-live="polite">
          <h2 v-if="current.title">{{ current.title }}</h2>
          <p>{{ current.text }}</p>
          <small v-if="current.note" class="life-note">{{ current.note }}</small>
          <div v-if="current.delta" class="story-delta">
            <span v-for="(value, key) in current.delta" :key="key" :class="{ negative: value < 0 }">{{ labels[key] }} {{ value > 0 ? '+' : '' }}{{ value }}</span>
          </div>
        </div>
        <TideGame v-if="current.bottle" :key="run.age" :fork="current" :age="run.age"
                  @bonus="emit('act','bonus')" @pick="i => emit('act','choice', i)"/>
        <div v-else-if="run.pending" class="life-choices" :class="{ careers: run.age === 18 }">
          <button v-for="(choice, i) in current.choices" :key="i" @click="emit('act', 'choice', i, lucky)">
            <img v-if="choice.art" :src="picture(choice.art)" alt=""/>
            <b v-else>{{ 'ABC'[i] }}</b>
            <span>{{ choice.label }}</span>
            <small v-if="choice.risk" class="risk">{{ labels[choice.risk] }}挑战 · {{ chance(run, choice.risk, lucky) }}%</small>
            <small v-else>{{ effects(choice.delta) }}</small>
          </button>
          <label v-if="current.choices.some(choice => choice.risk)" class="life-candy">
            <input v-model="lucky" type="checkbox" :disabled="run.stats.mn < 2"/>
            好运糖 · 选挑战时花 2 贝币，成功率 +20%{{ run.stats.mn < 2 ? '（贝币不足）' : '' }}
          </label>
        </div>
        <div v-else class="life-controls">
          <button class="button step-btn" @click="emit('act', 'step')">下一岁<Icon name="arrow" :size="18"/></button>
          <button class="button secondary auto-btn" :aria-pressed="auto" @click="emit('act', 'auto')">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><path :d="auto ? 'M4 3h4v14H4zM12 3h4v14h-4z' : 'M4 2v16l14-8Z'"/></svg>
            {{ auto ? '暂停' : '自动' }}
          </button>
          <button class="speed-btn" :aria-label="'自动播放速度 ' + speed + ' 倍，点击切换'" @click="emit('act', 'speed')">{{ speed }}×</button>
          <button class="fast-btn" @click="emit('act', 'skip')">快进到抉择 <span>»</span></button>
        </div>
      </div>
    </section>
    <section v-if="recent.length" class="life-recent">
      <h2>刚刚发生</h2>
      <p v-for="entry in recent" :key="entry.age"><b>{{ entry.age }} 岁</b><span>{{ entry.text }}</span></p>
    </section>
  </div>
</template>
