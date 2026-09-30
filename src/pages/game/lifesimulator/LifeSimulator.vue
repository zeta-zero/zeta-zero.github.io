<script setup>
import { ref, computed, onUnmounted, nextTick } from 'vue'
import { TALENT_POOL, DILEMMAS, RANDOM_EVENTS } from './lifeData.js'

// 阶段: 'welcome' | 'talents' | 'allocate' | 'playing' | 'dilemma' | 'summary'
const gameStage = ref('welcome')

const availableTalents = ref([])
const selectedTalents = ref([])

const totalPoints = 20
const allocated = ref({ int: 5, con: 5, chr: 5, mn: 5 })
const remainingPoints = computed(() => {
  return totalPoints - (allocated.value.int + allocated.value.con + allocated.value.chr + allocated.value.mn)
})

const age = ref(0)
const stats = ref({ int: 5, con: 5, chr: 5, mn: 5, hap: 5 })
const activeFlags = ref(new Set())
const lifeLogs = ref([])
const currentDilemma = ref(null)

const isAutoPlaying = ref(false)
let playTimer = null
const logContainer = ref(null)

function startNewGame() {
  const shuffled = [...TALENT_POOL].sort(() => 0.5 - Math.random())
  availableTalents.value = shuffled.slice(0, 10)
  selectedTalents.value = []
  gameStage.value = 'talents'
}

function toggleTalent(talent) {
  const idx = selectedTalents.value.findIndex(t => t.id === talent.id)
  if (idx !== -1) {
    selectedTalents.value.splice(idx, 1)
  } else if (selectedTalents.value.length < 3) {
    selectedTalents.value.push(talent)
  }
}

function confirmTalents() {
  allocated.value = { int: 5, con: 5, chr: 5, mn: 5 }
  gameStage.value = 'allocate'
}

function adjustPoint(key, delta) {
  if (delta > 0 && remainingPoints.value > 0) {
    if (allocated.value[key] < 10) allocated.value[key]++
  } else if (delta < 0 && allocated.value[key] > 0) {
    allocated.value[key]--
  }
}

function randomAllocate() {
  allocated.value = { int: 0, con: 0, chr: 0, mn: 0 }
  let rem = totalPoints
  const keys = ['int', 'con', 'chr', 'mn']
  while (rem > 0) {
    const k = keys[Math.floor(Math.random() * keys.length)]
    if (allocated.value[k] < 10) {
      allocated.value[k]++
      rem--
    }
  }
}

function enterLife() {
  stats.value = {
    int: allocated.value.int,
    con: allocated.value.con,
    chr: allocated.value.chr,
    mn: allocated.value.mn,
    hap: 5
  }

  selectedTalents.value.forEach(t => {
    if (t.effect) {
      for (const [k, v] of Object.entries(t.effect)) {
        if (stats.value[k] !== undefined) stats.value[k] += v
      }
    }
  })

  age.value = 0
  activeFlags.value = new Set()
  lifeLogs.value = []
  currentDilemma.value = null

  const talentNames = selectedTalents.value.map(t => t.name).join('、')
  lifeLogs.value.push({
    age: 0,
    text: `你出生在了一座蔚蓝海风环抱的海滨小城。携带的天赋有：【${talentNames}】。`,
    type: 'birth'
  })

  gameStage.value = 'playing'
}

function stepNextYear() {
  if (gameStage.value !== 'playing') return
  age.value++

  const maxNaturalAge = 75 + Math.floor(stats.value.con * 2.8) + Math.floor(Math.random() * 8)
  if (stats.value.con <= 0) {
    finishLife('体质耗尽，积劳成疾，在平静的海风中与世长辞。')
    return
  }
  if (stats.value.hap <= 0) {
    if (selectedTalents.value.some(t => t.id === 't_koi')) {
      stats.value.hap = 3
      lifeLogs.value.push({
        age: age.value,
        text: '你感到极度的沮丧与迷茫，但【锦鲤附体】的天赋让你在沙滩边捡到了一只神奇的海螺，重新燃起对生活的热爱！',
        type: 'lucky'
      })
    } else {
      finishLife('由于长期的抑郁与苦闷，心力交瘁，离开了这个世界。')
      return
    }
  }
  if (age.value >= maxNaturalAge) {
    finishLife('你度过了充实完满的一生，在温暖的阳光与亲友的簇拥中寿终正寝。')
    return
  }

  // 关键偶发抉择事件
  const dilemma = DILEMMAS.find(d => d.age === age.value)
  if (dilemma) {
    stopAutoPlay()
    currentDilemma.value = dilemma
    gameStage.value = 'dilemma'
    return
  }

  // 动态因果关联随机事件
  const candidates = RANDOM_EVENTS.filter(e => {
    if (age.value < e.minAge || age.value > e.maxAge) return false
    if (e.reqFlag && !activeFlags.value.has(e.reqFlag)) return false
    return true
  })

  if (candidates.length > 0) {
    const ev = candidates[Math.floor(Math.random() * candidates.length)]
    if (ev.effect) {
      for (const [k, v] of Object.entries(ev.effect)) {
        if (stats.value[k] !== undefined) stats.value[k] = Math.max(0, stats.value[k] + v)
      }
    }
    if (ev.setFlag) activeFlags.value.add(ev.setFlag)

    lifeLogs.value.push({
      age: age.value,
      text: ev.text,
      type: ev.reqFlag ? 'causal' : 'normal'
    })
  } else {
    lifeLogs.value.push({
      age: age.value,
      text: '这一年风平浪静，海浪拍打着礁石，你在日复一日的生活中默默积蓄力量。',
      type: 'normal'
    })
  }

  scrollLogToBottom()
}

function chooseDilemma(choice) {
  if (choice.flag) activeFlags.value.add(choice.flag)
  if (choice.statEffect) {
    for (const [k, v] of Object.entries(choice.statEffect)) {
      if (stats.value[k] !== undefined) stats.value[k] = Math.max(0, stats.value[k] + v)
    }
  }

  lifeLogs.value.push({
    age: age.value,
    text: `【重大抉择】你选择了【${choice.tag}】。${choice.feedback}`,
    type: 'choice'
  })

  currentDilemma.value = null
  gameStage.value = 'playing'
  scrollLogToBottom()
}

function toggleAutoPlay() {
  if (isAutoPlaying.value) {
    stopAutoPlay()
  } else {
    isAutoPlaying.value = true
    playTimer = setInterval(() => { stepNextYear() }, 700)
  }
}

function stopAutoPlay() {
  isAutoPlaying.value = false
  if (playTimer) {
    clearInterval(playTimer)
    playTimer = null
  }
}

function finishLife(reason) {
  stopAutoPlay()
  lifeLogs.value.push({
    age: age.value,
    text: `【人生终局】${reason}`,
    type: 'death'
  })
  gameStage.value = 'summary'
  scrollLogToBottom()
}

function scrollLogToBottom() {
  nextTick(() => {
    if (logContainer.value) {
      logContainer.value.scrollTop = logContainer.value.scrollHeight
    }
  })
}

onUnmounted(() => { stopAutoPlay() })

const lifeSummary = computed(() => {
  const s = stats.value
  const totalScore = s.int * 2 + s.con * 2 + s.chr * 1.5 + s.mn * 1.5 + s.hap * 2.5 + age.value * 1.2

  let rank = 'B'
  if (totalScore > 170) rank = 'SSS'
  else if (totalScore > 140) rank = 'SS'
  else if (totalScore > 110) rank = 'S'
  else if (totalScore > 80) rank = 'A'

  let title = '平凡而真挚的海岛居民'
  if (activeFlags.value.has('space_kernel_contributor')) title = '深空级操作系统传奇架构师'
  else if (activeFlags.value.has('startup_chip')) title = '硬核半导体芯片行业领军者'
  else if (activeFlags.value.has('island_builder')) title = '蔚蓝知识小岛的缔造者'
  else if (activeFlags.value.has('island_philosopher')) title = '海岛自然算法大哲学家'
  else if (activeFlags.value.has('career_open_source')) title = '全球开源硬件殿堂级极客'
  else if (age.value >= 90) title = '长寿无忧的海岛长者'

  return { rank, title, totalScore: Math.round(totalScore) }
})
</script>

<template>
  <div class="life-sim-card card">
    <div class="sim-header">
      <div class="sim-title-group">
        <span class="sim-badge">MINI GAME · 轻松一刻</span>
        <h2>🌴 岛民人生重来模拟器</h2>
        <p class="sim-sub">每一次偶发选择，都将深刻影响并改变你未来的命运走向。</p>
      </div>
      <div v-if="gameStage === 'playing' || gameStage === 'dilemma'" class="sim-status-bar">
        <div class="stat-pill"><span class="stat-name">年龄</span> <strong>{{ age }}</strong></div>
        <div class="stat-pill"><span class="stat-name">智力</span> <strong>{{ stats.int }}</strong></div>
        <div class="stat-pill"><span class="stat-name">体质</span> <strong>{{ stats.con }}</strong></div>
        <div class="stat-pill"><span class="stat-name">颜值</span> <strong>{{ stats.chr }}</strong></div>
        <div class="stat-pill"><span class="stat-name">家境</span> <strong>{{ stats.mn }}</strong></div>
        <div class="stat-pill"><span class="stat-name">快乐</span> <strong>{{ stats.hap }}</strong></div>
      </div>
    </div>

    <!-- 1. 欢迎开场页 -->
    <div v-if="gameStage === 'welcome'" class="stage-box welcome-stage">
      <div class="poly-dice">🎲</div>
      <p class="welcome-desc">
        在阳光沙滩上拾到一只泛着时空光芒的金色海螺。如果生命能够重新选择，你会成为芯片专家、开源极客，还是海岛建设者？
      </p>
      <button class="btn-3d btn-3d-mint start-btn" @click="startNewGame">
        开启重开人生 🚀
      </button>
    </div>

    <!-- 2. 天赋抽选页 -->
    <div v-else-if="gameStage === 'talents'" class="stage-box talents-stage">
      <div class="stage-header">
        <h3>挑选 3 个初始天赋</h3>
        <p>命运的馈赠在暗中标注了属性与奇遇（已选：{{ selectedTalents.length }}/3）</p>
      </div>

      <div class="talents-grid">
        <div
          v-for="t in availableTalents"
          :key="t.id"
          class="talent-item"
          :class="[
            `rarity-${t.rarity}`,
            { selected: selectedTalents.some(s => s.id === t.id) }
          ]"
          @click="toggleTalent(t)"
        >
          <div class="talent-top">
            <span class="talent-name">{{ t.name }}</span>
            <span class="talent-tag">{{ t.rarity.toUpperCase() }}</span>
          </div>
          <div class="talent-desc">{{ t.desc }}</div>
        </div>
      </div>

      <button
        class="btn-3d btn-3d-mint confirm-btn"
        :disabled="selectedTalents.length !== 3"
        @click="confirmTalents"
      >
        确认天赋，分配属性点 →
      </button>
    </div>

    <!-- 3. 属性点分配页 -->
    <div v-else-if="gameStage === 'allocate'" class="stage-box allocate-stage">
      <div class="stage-header">
        <h3>分配初始属性点</h3>
        <p>剩余可用点数：<strong class="rem-pts">{{ remainingPoints }}</strong>（总可用 20 点）</p>
      </div>

      <div class="allocate-grid">
        <div class="attr-row">
          <span class="attr-label">🧠 智力 (逻辑推导与算法)</span>
          <div class="attr-ctrl">
            <button class="point-btn" @click="adjustPoint('int', -1)">-</button>
            <span class="attr-val">{{ allocated.int }}</span>
            <button class="point-btn" @click="adjustPoint('int', 1)">+</button>
          </div>
        </div>
        <div class="attr-row">
          <span class="attr-label">💪 体质 (健康精力与寿命)</span>
          <div class="attr-ctrl">
            <button class="point-btn" @click="adjustPoint('con', -1)">-</button>
            <span class="attr-val">{{ allocated.con }}</span>
            <button class="point-btn" @click="adjustPoint('con', 1)">+</button>
          </div>
        </div>
        <div class="attr-row">
          <span class="attr-label">✨ 颜值 (气质魅力与人缘)</span>
          <div class="attr-ctrl">
            <button class="point-btn" @click="adjustPoint('chr', -1)">-</button>
            <span class="attr-val">{{ allocated.chr }}</span>
            <button class="point-btn" @click="adjustPoint('chr', 1)">+</button>
          </div>
        </div>
        <div class="attr-row">
          <span class="attr-label">💰 家境 (物质支持与起点)</span>
          <div class="attr-ctrl">
            <button class="point-btn" @click="adjustPoint('mn', -1)">-</button>
            <span class="attr-val">{{ allocated.mn }}</span>
            <button class="point-btn" @click="adjustPoint('mn', 1)">+</button>
          </div>
        </div>
      </div>

      <div class="allocate-actions">
        <button class="btn-3d" @click="randomAllocate">
          随机分配 🎲
        </button>
        <button
          class="btn-3d btn-3d-mint"
          :disabled="remainingPoints !== 0"
          @click="enterLife"
        >
          踏入新的人生 🌟
        </button>
      </div>
    </div>

    <!-- 4. 人生进行中 (时间轴与事件流) -->
    <div v-else-if="gameStage === 'playing' || gameStage === 'dilemma'" class="stage-box play-stage">
      <!-- 突发偶发抉择模态卡片 -->
      <div v-if="gameStage === 'dilemma' && currentDilemma" class="dilemma-card">
        <div class="dilemma-badge">⚠️ 关键偶发抉择 · {{ currentDilemma.age }} 岁</div>
        <h3 class="dilemma-title">{{ currentDilemma.title }}</h3>
        <p class="dilemma-story">{{ currentDilemma.story }}</p>

        <div class="dilemma-choices">
          <button
            v-for="(c, idx) in currentDilemma.choices"
            :key="idx"
            class="dilemma-choice-btn"
            @click="chooseDilemma(c)"
          >
            <span class="choice-idx">{{ ['A', 'B', 'C'][idx] }}</span>
            <span class="choice-text">{{ c.text }}</span>
          </button>
        </div>
      </div>

      <!-- 时间轴日志列表 -->
      <div ref="logContainer" class="log-stream">
        <div
          v-for="(item, idx) in lifeLogs"
          :key="idx"
          class="log-row"
          :class="`log-${item.type}`"
        >
          <span class="log-age">{{ item.age }} 岁</span>
          <span class="log-text">{{ item.text }}</span>
        </div>
      </div>

      <!-- 控制台底栏 -->
      <div v-if="gameStage === 'playing'" class="play-controls">
        <button class="btn-3d btn-3d-mint" @click="stepNextYear">
          下一岁 ⏩
        </button>
        <button
          class="btn-3d"
          :class="{ 'btn-3d-yellow': isAutoPlaying }"
          @click="toggleAutoPlay"
        >
          {{ isAutoPlaying ? '暂停自动 ⏸' : '自动推进 ▶' }}
        </button>
        <button class="btn-3d" @click="finishLife('在人生的中途，选择驻足看海，安然结束了这一程。')">
          提前结算
        </button>
      </div>
    </div>

    <!-- 5. 人生总结结算页 -->
    <div v-else-if="gameStage === 'summary'" class="stage-box summary-stage">
      <div class="summary-badge">LIFE MILESTONE</div>
      <h2 class="summary-title">人生画卷·圆满落幕</h2>
      <div class="summary-card">
        <div class="summary-rank-wrap">
          <span class="rank-label">人生评级</span>
          <div class="rank-val">{{ lifeSummary.rank }}</div>
        </div>
        <div class="summary-main">
          <div class="summary-epitaph">{{ lifeSummary.title }}</div>
          <div class="summary-stats-grid">
            <div>享年：<strong>{{ age }}</strong> 岁</div>
            <div>智力：<strong>{{ stats.int }}</strong></div>
            <div>体质：<strong>{{ stats.con }}</strong></div>
            <div>颜值：<strong>{{ stats.chr }}</strong></div>
            <div>财富：<strong>{{ stats.mn }}</strong></div>
            <div>快乐：<strong>{{ stats.hap }}</strong></div>
          </div>
        </div>
      </div>

      <div class="summary-actions">
        <button class="btn-3d btn-3d-mint" @click="startNewGame">
          再次重开一次 🔄
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.life-sim-card {
  padding: clamp(16px, 3vw, 28px);
  background: var(--c-bg-content);
  border: 2px solid var(--c-border-card);
  border-radius: 20px 28px 22px 26px;
  box-shadow: 0 6px 0 0 var(--c-shadow-btn);
  margin-bottom: var(--space-lg);
  position: relative;
  overflow: hidden;
}

.sim-header {
  border-bottom: 2px dashed #ebdccb;
  padding-bottom: 14px;
  margin-bottom: 16px;
}

.sim-badge {
  display: inline-block;
  font-size: 0.7rem;
  font-weight: 800;
  color: var(--c-accent-mint);
  background: #e6f5ee;
  padding: 2px 8px;
  border-radius: 6px;
  letter-spacing: 0.08em;
  margin-bottom: 4px;
  border: 1px solid #c2e2d4;
}

.sim-header h2 {
  font-size: 1.45rem;
  color: var(--c-text-heading);
  margin-bottom: 3px;
}

.sim-sub {
  font-size: 0.88rem;
  color: var(--c-text-muted);
}

.sim-status-bar {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid #f0e6d6;
}

.stat-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #fbf7ee;
  border: 1px solid #ebdccb;
  border-radius: 8px;
  padding: 4px 10px;
  font-size: 0.82rem;
  color: var(--c-text-heading);
}

.stat-name {
  color: var(--c-text-light);
  font-size: 0.75rem;
}

/* Welcome Stage */
.welcome-stage {
  text-align: center;
  padding: 24px 10px;
}

.poly-dice {
  font-size: 3.5rem;
  margin-bottom: 12px;
  animation: float 3s ease-in-out infinite;
}

.welcome-desc {
  max-width: 520px;
  margin: 0 auto 22px;
  font-size: 0.95rem;
  line-height: 1.8;
  color: var(--c-text-body);
}

/* Talents Stage */
.stage-header {
  margin-bottom: 14px;
}

.stage-header h3 {
  font-size: 1.15rem;
  color: var(--c-text-heading);
  margin-bottom: 4px;
}

.stage-header p {
  font-size: 0.85rem;
  color: var(--c-text-muted);
}

.talents-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 10px;
  margin-bottom: 18px;
}

.talent-item {
  background: #fffefb;
  border: 2px solid var(--c-border-card);
  border-radius: 12px 18px 12px 16px;
  padding: 12px 14px;
  cursor: pointer;
  box-shadow: 0 3px 0 0 var(--c-shadow-btn);
  transition: all 0.15s ease;
  user-select: none;
}

.talent-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 5px 0 0 var(--c-shadow-btn);
}

.talent-item.selected {
  border-color: var(--c-accent-mint);
  background: #f0f9f5;
  box-shadow: 0 4px 0 0 #286b55;
}

.talent-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.talent-name {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--c-text-heading);
}

.talent-tag {
  font-size: 0.65rem;
  font-weight: 800;
  padding: 1px 6px;
  border-radius: 4px;
}

.rarity-gold .talent-tag { background: #fef3d6; color: #b87b14; border: 1px solid #f6cf7e; }
.rarity-purple .talent-tag { background: #f3ebfa; color: #7f39b8; border: 1px solid #d8b8f2; }
.rarity-blue .talent-tag { background: #e8f4fc; color: #1e70a8; border: 1px solid #b2dbf7; }
.rarity-white .talent-tag { background: #f0ede8; color: #786f68; border: 1px solid #d4cdc4; }

.talent-desc {
  font-size: 0.78rem;
  color: var(--c-text-muted);
  line-height: 1.4;
}

/* Allocation Stage */
.allocate-grid {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 440px;
  margin-bottom: 20px;
}

.attr-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  background: #fbf8f0;
  border: 1.5px solid var(--c-border-card);
  border-radius: 12px;
}

.attr-label {
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--c-text-heading);
}

.attr-ctrl {
  display: flex;
  align-items: center;
  gap: 10px;
}

.point-btn {
  width: 28px;
  height: 28px;
  border: 2px solid var(--c-shadow-btn);
  background: #fff;
  border-radius: 8px;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 2px 0 0 var(--c-shadow-btn);
}

.point-btn:active {
  transform: translateY(1px);
  box-shadow: none;
}

.attr-val {
  font-size: 1.05rem;
  font-weight: 800;
  min-width: 22px;
  text-align: center;
  color: var(--c-accent-mint);
}

.rem-pts {
  color: var(--c-accent-mint);
  font-size: 1.1rem;
}

.allocate-actions {
  display: flex;
  gap: 12px;
}

/* Play Stage & Dilemma */
.play-stage {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.dilemma-card {
  background: #fffcf2;
  border: 2px solid #e5b972;
  border-radius: 16px 24px 16px 20px;
  padding: 18px 20px;
  box-shadow: 0 5px 0 0 #d9a34f;
  animation: bounce-in 0.4s ease;
}

.dilemma-badge {
  font-size: 0.72rem;
  font-weight: 800;
  color: #ad7012;
  background: #fcedd0;
  display: inline-block;
  padding: 2px 8px;
  border-radius: 6px;
  margin-bottom: 8px;
}

.dilemma-title {
  font-size: 1.15rem;
  color: var(--c-text-heading);
  margin-bottom: 6px;
}

.dilemma-story {
  font-size: 0.9rem;
  color: var(--c-text-body);
  line-height: 1.6;
  margin-bottom: 14px;
}

.dilemma-choices {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.dilemma-choice-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: #fff;
  border: 2px solid #ecd8be;
  border-radius: 10px 14px 10px 12px;
  cursor: pointer;
  text-align: left;
  box-shadow: 0 3px 0 0 #ddc4a3;
  transition: all 0.15s ease;
}

.dilemma-choice-btn:hover {
  transform: translateY(-2px);
  border-color: var(--c-accent-mint);
  box-shadow: 0 4px 0 0 #286b55;
  background: #f7fbf9;
}

.choice-idx {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: #eef6f2;
  color: var(--c-accent-mint);
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.78rem;
  flex-shrink: 0;
}

.choice-text {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--c-text-heading);
  line-height: 1.4;
}

/* Log Stream */
.log-stream {
  max-height: 380px;
  overflow-y: auto;
  padding: 12px;
  background: #fdfaf2;
  border: 1.5px solid var(--c-border-card);
  border-radius: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.log-row {
  display: flex;
  align-items: baseline;
  gap: 12px;
  font-size: 0.88rem;
  line-height: 1.6;
  padding: 5px 8px;
  border-radius: 6px;
  animation: fade-in 0.3s ease;
}

.log-age {
  font-weight: 800;
  color: var(--c-accent-mint);
  font-size: 0.78rem;
  min-width: 44px;
  flex-shrink: 0;
}

.log-text {
  color: var(--c-text-body);
}

.log-birth {
  background: #f0f7f3;
  font-weight: 600;
}

.log-choice {
  background: #fcf4e6;
  border-left: 3px solid #e5a44e;
}

.log-causal {
  background: #f5f9fb;
  border-left: 3px solid #7eb8da;
}

.log-lucky {
  background: #faf3fb;
  border-left: 3px solid #c48bd9;
}

.log-death {
  background: #fdf1f0;
  font-weight: 700;
  color: #c94436;
}

.play-controls {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

/* Summary Stage */
.summary-stage {
  text-align: center;
  padding: 20px 10px;
}

.summary-badge {
  font-size: 0.75rem;
  font-weight: 800;
  color: var(--c-accent-mint);
  letter-spacing: 0.1em;
  margin-bottom: 4px;
}

.summary-title {
  font-size: 1.45rem;
  color: var(--c-text-heading);
  margin-bottom: 18px;
}

.summary-card {
  display: flex;
  align-items: center;
  gap: 20px;
  background: #fcf8ee;
  border: 2px solid var(--c-border-card);
  border-radius: 18px 24px 18px 22px;
  padding: 20px 24px;
  box-shadow: 0 5px 0 0 var(--c-shadow-btn);
  margin-bottom: 22px;
  text-align: left;
}

.summary-rank-wrap {
  text-align: center;
  padding: 10px 18px;
  background: #fff;
  border: 2px solid #ecd8be;
  border-radius: 14px;
  box-shadow: 0 3px 0 0 #d9c3a3;
  flex-shrink: 0;
}

.rank-label {
  font-size: 0.72rem;
  color: var(--c-text-light);
  display: block;
}

.rank-val {
  font-size: 2.2rem;
  font-weight: 900;
  color: #df9825;
  font-family: var(--font-display);
}

.summary-main {
  flex: 1;
}

.summary-epitaph {
  font-size: 1.25rem;
  font-weight: 800;
  color: var(--c-text-heading);
  margin-bottom: 8px;
}

.summary-stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
  gap: 6px;
  font-size: 0.85rem;
  color: var(--c-text-muted);
}

.summary-stats-grid strong {
  color: var(--c-text-heading);
}

@media (max-width: 600px) {
  .summary-card {
    flex-direction: column;
    text-align: center;
  }
}
</style>
