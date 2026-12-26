<script setup>
import { computed, ref } from 'vue'
import Icon from '../../../components/island/Icon.vue'
import { talents, combos } from './talents.js'
import { endings, treasures } from './lifeData.js'
import { byId } from './lifeEngine.js'
import { picture, effects } from './lifeUI.js'

const props = defineProps({ panel: String, ledger: Object, run: Object })
defineEmits(['close', 'confirm'])
const tab = ref(props.panel)
const past = ref(null)
const important = ref(false)
const tabs = { talents: '天赋', combos: '共鸣', endings: '结局', treasures: '漂流瓶' }
const titles = { help: '玩法说明', talents: '天赋图鉴', endings: '结局相册', history: '人生手账', log: '人生年表' }
const questions = {
  new: ['开启新人生？', '当前进度会保留到新一局正式启程。启程后，原来的进度将被替换。', '挑选天赋'],
  finish: ['在这里收笔？', '这段人生将存入手账，无法继续。走到 80 岁才能解锁职业结局，收到给未来的信。', '确认收笔'],
  rewind: ['使用时光贝？', '回到上一次选择之前，此后的经历会被改写。每段人生只能使用一次。', '回到那一年'],
}
const catalog = { talents, combos, endings, treasures }
const records = computed(() => [...(past.value || props.run).log].reverse().filter(e => !important.value || e.type !== '岛上日常'))
function known(item) {
  return props.ledger[tab.value].includes(item.id || item.name || item.title)
}
</script>

<template>
  <div class="life-book">
    <header>
      <h2 id="life-modal-title">{{ past ? past.log.at(-1).title : (titles[panel] || questions[panel]?.[0]) }}</h2>
      <button aria-label="关闭" @click="$emit('close')"><Icon name="close"/></button>
    </header>
    <template v-if="questions[panel]">
      <p>{{ questions[panel][1] }}</p>
      <div class="life-actions">
        <button class="button secondary" @click="$emit('close')">取消</button>
        <button class="button" @click="$emit('confirm')">{{ questions[panel][2] }}</button>
      </div>
    </template>
    <div v-else-if="panel === 'help'" class="life-guide">
      <h3>挑三张天赋卡</h3><p>点卡片选中或取消。选中的卡片换牌时会保留，标有「共鸣」的搭档会带来额外剧情。随机开局会帮你抽卡、分配属性。</p>
      <h3>决定每一个岔路口</h3><p>分配 20 点，天赋会额外改变属性。冒险选项上显示成功率，掷出的点数小于或等于目标就成功。选择还会在几年后带来回响。</p>
      <h3>听一听海浪</h3><p>退潮时可直接捡漂流瓶，也能挑战「听潮」。记住瓶子亮起的顺序，依次点对即可预览奖励，多拿 2 贝币。冒险前勾选好运糖可用 2 贝币提高成功率。</p>
      <h3>收集不同的人生</h3><p>自动播放遇到选择就停。快进会把中间的经历记入年表。每局可用一枚时光贝，回到最近的抉择。</p>
      <h3>写下你的结局</h3><p>18 岁选职业，32 岁定方向，80 岁揭晓结局。年龄和五项属性相加就是总分。进度与最近十段人生保存在这台设备的浏览器里。</p>
    </div>
    <template v-else-if="panel === 'log' || past">
      <div class="book-tabs">
        <button v-if="past" @click="past = null">返回手账</button>
        <button :aria-pressed="!important" @click="important = false">全部年份</button>
        <button :aria-pressed="important" @click="important = true">重要时刻</button>
      </div>
      <p class="life-note">{{ (past || run).ids.map(id => byId[id].name).join(' · ') }}</p>
      <p v-if="past?.age === 80 && past.letter" class="past-letter">启程时的留言　{{ past.letter }}</p>
      <article v-for="entry in records" :key="entry.age + entry.type" class="year-row">
        <strong>{{ entry.age }} 岁 · {{ entry.type }}　{{ entry.title }}</strong>
        <p>{{ entry.text }}</p>
        <small v-if="entry.note || effects(entry.delta)">{{ [entry.note, effects(entry.delta)].filter(Boolean).join('　') }}</small>
      </article>
    </template>
    <template v-else-if="panel === 'history'">
      <p class="life-note">共记录 {{ ledger.played }} 段人生，保留最近十段年表。</p>
      <div v-if="!ledger.history.length" class="life-empty"><img src="/island/gull.svg" width="82" alt=""/><p>第一页还空着，等你写下第一段人生。</p></div>
      <button v-for="(item,i) in ledger.history" :key="i" class="past-row" @click="past = item">
        <img :src="picture(item.log.at(-1).art)" alt=""/>
        <span>{{ item.log.at(-1).title }}<small>{{ item.age }} 岁 · {{ item.done.score }} 分 · {{ item.done.rank }} 级</small></span>
        <Icon name="arrow"/>
      </button>
    </template>
    <template v-else>
      <div class="book-tabs"><button v-for="(label, id) in tabs" :key="id" :aria-pressed="tab === id" @click="tab = id">{{ label }}</button></div>
      <p class="life-note">已收集 {{ ledger[tab].length }} / {{ catalog[tab].length }}</p>
      <div class="book-grid">
        <article v-for="item in catalog[tab]" :key="item.id || item.name || item.title" :class="{ undiscovered: !known(item) }">
          <img loading="lazy" :src="picture(item.art)" alt=""/>
          <div>
            <strong>{{ known(item) || tab === 'talents' ? item.name || item.title : '等待发现' }}</strong>
            <small v-if="tab === 'talents'">{{ known(item) ? '已体验 · ' : '' }}{{ effects(item.delta) }}</small>
            <small v-else-if="tab === 'combos'">{{ item.ids.map(id => byId[id].name).join(' + ') }}</small>
            <small v-else-if="tab === 'endings'">{{ item.job }} · {{ item.label }}</small>
            <small v-else>{{ known(item) ? effects(item.delta) : '在退潮时捡起一只瓶子' }}</small>
          </div>
        </article>
      </div>
    </template>
  </div>
</template>
