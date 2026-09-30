<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { shellMessages } from '../../data/islandData.js'

const router = useRouter()

const clickedShell = ref(false)
const shellMessage = ref('')

function clickShell() {
  shellMessage.value = shellMessages[Math.floor(Math.random() * shellMessages.length)]
  clickedShell.value = true
}

function goGame2048() {
  router.push('/relax/game2048')
}

function goLifeSimulator() {
  router.push('/relax/life')
}
</script>

<template>
  <div class="beach-view">
    <!-- Header -->
    <div class="beach-header">
      <h1 class="view-title">
        <img src="/assets/icons/icon-beach-wave.svg" class="title-icon" width="36" height="36" alt="" />
        休憩沙滩
      </h1>
      <p class="view-sub">海浪声是最好的白噪音——吹吹海风，在时间的潮汐中重开一段全新人生</p>
    </div>

    <!-- Stylized Wave Banner -->
    <div class="wave-container" aria-hidden="true">
      <svg
        viewBox="-100 0 660 80"
        class="wave-svg"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M-100,40 Q-50,22 0,40 Q50,58 100,40 Q150,22 200,40 Q250,58 300,40 Q350,22 400,40 Q450,58 500,40 Q530,22 550,40 L550,80 L-100,80 Z"
          fill="#82d5bb"
          opacity="0.45"
          class="wave wave-1"
        />
        <path
          d="M-100,46 Q-40,30 20,46 Q80,62 140,46 Q200,30 260,46 Q320,62 380,46 Q440,30 500,46 Q530,30 550,46 L550,80 L-100,80 Z"
          fill="#a4d8f0"
          opacity="0.4"
          class="wave wave-2"
        />
        <path
          d="M-100,52 Q-30,40 40,52 Q110,64 180,52 Q250,40 320,52 Q390,64 460,52 Q510,40 550,52 L550,80 L-100,80 Z"
          fill="#7ec8e3"
          opacity="0.3"
          class="wave wave-3"
        />
      </svg>
    </div>

    <!-- Beach interactive shell area -->
    <div class="beach-area card">
      <div class="beach-hint">
        <span>点击沙滩上的发光贝壳，看看里面藏着什么？</span>
      </div>

      <div class="sand-decorations">
        <!-- Clickable Shell -->
        <div
          class="shell"
          :class="{ clicked: clickedShell }"
          @click="clickShell"
          title="点击拾取贝壳"
        >
          <img src="/assets/icons/icon-beach-shell.svg" width="42" height="32" alt="" />
        </div>

        <!-- Decorative Starfish -->
        <div class="starfish" title="慵懒的海星">
          <img src="/assets/icons/icon-beach-starfish.svg" width="38" height="38" alt="" />
        </div>
      </div>

      <!-- Shell bubble popup -->
      <transition name="pop">
        <div v-if="clickedShell" class="shell-bubble">
          <p>{{ shellMessage }}</p>
          <div class="shell-bubble-actions">
            <button class="btn-3d btn-3d-teal mini-action-btn" @click="goGame2048">
              玩玩 2048 🎮
            </button>
            <button class="btn-3d btn-3d-mint mini-action-btn" @click="goLifeSimulator">
              人生重来 🎲
            </button>
          </div>
        </div>
      </transition>
    </div>

    <!-- Beach Arcade Games Section -->
    <div class="beach-games-section">
      <div class="section-title-wrap">
        <span class="arcade-badge">BEACH ARCADE · 游乐角</span>
        <h2 class="arcade-title">海边小憩游戏</h2>
        <p class="arcade-sub">点击卡片进入对应独立游戏界面，尽情享受片刻的松弛与心流</p>
      </div>

      <div class="games-stack">
        <!-- Game 1: 2048 entry card -->
        <div class="game-entry card card-teal" @click="goGame2048">
          <div class="game-icon">
            <img src="/assets/icons/icon-beach-game2048.svg" width="42" height="42" alt="2048" />
          </div>
          <div class="game-info">
            <div class="game-tag-row">
              <span class="game-tag tag-teal">经典数字合成</span>
              <span class="game-tag tag-sub">滑动益智</span>
            </div>
            <h3>数字方块 2048</h3>
            <p>经典 4×4 滑动合并方块游戏——在轻柔海浪声中挑战 2048 乃至更高分！</p>
          </div>
          <div class="game-arrow" aria-hidden="true">
            <img src="/assets/icons/icon-beach-arrow.svg" width="18" height="18" alt="" />
          </div>
        </div>

        <!-- Game 2: Life Simulator entry card (放到 2048 下面) -->
        <div class="game-entry card card-mint" @click="goLifeSimulator">
          <div class="game-icon game-icon-mint">
            <img src="/assets/icons/icon-beach-lifesim.svg" width="42" height="42" alt="人生重来模拟器" />
          </div>
          <div class="game-info">
            <div class="game-tag-row">
              <span class="game-tag tag-mint">Roguelike · 偶发事件</span>
              <span class="game-tag tag-badge-new">NEW 全新上线</span>
            </div>
            <h3>岛民人生重来模拟器</h3>
            <p>抽取专属天赋、自由分配属性点，在环环相扣的偶发事件抉择中重开别样的人生！</p>
          </div>
          <div class="game-arrow" aria-hidden="true">
            <img src="/assets/icons/icon-beach-arrow.svg" width="18" height="18" alt="" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 占比约为屏幕可视区域的 60% 左右 */
.beach-view {
  width: 60%;
  min-width: 340px;
  max-width: 960px;
  margin: 0 auto;
  padding: var(--space-lg) 0;
  animation: fade-in-up 0.5s ease;
}

.beach-header {
  margin-bottom: var(--space-xs);
}

.view-title {
  font-family: var(--font-display);
  font-size: 2.2rem;
  font-weight: 800;
  color: var(--c-text-heading);
  margin-bottom: var(--space-xs);
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.title-icon {
  flex-shrink: 0;
}

.view-sub {
  color: var(--c-text-muted);
  font-size: 0.98rem;
  margin-bottom: 16px;
  line-height: 1.6;
}

/* Wave banner */
.wave-container {
  overflow: hidden;
  position: relative;
  z-index: 1;
  border-radius: 18px 24px 0 0;
}

.wave-svg {
  width: 110%;
  height: 70px;
  display: block;
}

.wave-1 {
  animation: wave-drift 4s ease-in-out infinite;
}

.wave-2 {
  animation: wave-drift 5s ease-in-out infinite reverse;
}

.wave-3 {
  animation: wave-drift 6s ease-in-out infinite 0.5s;
}

/* Beach area */
.beach-area {
  background: linear-gradient(180deg, #fff9df 0%, #f6e8cd 100%);
  border: 2px solid var(--c-border-card);
  border-radius: 20px 28px 22px 26px;
  box-shadow: 0 6px 0 0 var(--c-shadow-btn);
  padding: 30px var(--space-lg);
  position: relative;
  min-height: 160px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin-bottom: var(--space-xl);
  overflow: visible;
}

.beach-hint {
  font-size: 0.88rem;
  color: var(--c-text-muted);
  margin-bottom: 16px;
  font-weight: 600;
}

.sand-decorations {
  display: flex;
  align-items: center;
  gap: 40px;
}

/* Shell */
.shell {
  cursor: pointer;
  padding: 10px;
  background: rgba(255, 255, 255, 0.4);
  border-radius: 50%;
  border: 1px dashed rgba(200, 170, 130, 0.5);
  transition: transform var(--transition-bounce), background 0.2s ease;
}

.shell:hover {
  transform: scale(1.25) rotate(-10deg);
  background: rgba(255, 255, 255, 0.7);
}

.shell:active {
  transform: scale(1.1);
}

.shell.clicked {
  transform: scale(1.35);
  background: rgba(255, 255, 255, 0.9);
}

/* Starfish */
.starfish {
  transition: transform var(--transition-bounce);
  cursor: pointer;
}

.starfish:hover {
  transform: rotate(18deg) scale(1.18);
}

/* Shell bubble */
.shell-bubble {
  position: absolute;
  bottom: 85%;
  left: 50%;
  transform: translateX(-50%);
  background: var(--card-default);
  border-radius: var(--radius-card);
  padding: 16px 20px;
  box-shadow: 0 8px 24px rgba(90, 74, 58, 0.15);
  text-align: center;
  width: 90%;
  max-width: 360px;
  z-index: var(--z-bubble);
  border: 2px solid var(--c-border-card);
}

.shell-bubble p {
  font-size: 0.92rem;
  color: var(--c-text-body);
  margin-bottom: 12px;
  line-height: 1.5;
}

.shell-bubble-actions {
  display: flex;
  gap: 8px;
  justify-content: center;
}

.mini-action-btn {
  padding: 6px 12px;
  font-size: 0.82rem;
}

/* Beach Arcade Section */
.beach-games-section {
  margin-top: var(--space-md);
}

.section-title-wrap {
  margin-bottom: 16px;
}

.arcade-badge {
  display: inline-block;
  font-size: 0.7rem;
  font-weight: 800;
  color: var(--c-accent-mint);
  background: #e6f5ee;
  padding: 3px 8px;
  border-radius: 6px;
  letter-spacing: 0.08em;
  margin-bottom: 4px;
  border: 1px solid #c2e2d4;
}

.arcade-title {
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 800;
  color: var(--c-text-heading);
  margin-bottom: 4px;
}

.arcade-sub {
  font-size: 0.88rem;
  color: var(--c-text-muted);
}

/* Games Stack */
.games-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* Game Entry Card */
.game-entry {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 22px 26px;
  cursor: pointer;
  border-radius: 18px 24px 20px 22px;
  border: 2px solid #a8d9cb;
  background: #f2faf7;
  box-shadow: 0 6px 0 0 #90c4b5;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.game-entry.card-mint {
  border-color: #8ed3be;
  background: #eef9f5;
  box-shadow: 0 6px 0 0 #7ec5af;
}

.game-entry:hover {
  transform: translateY(-3px);
  box-shadow: 0 9px 0 0 #90c4b5;
}

.game-entry.card-mint:hover {
  box-shadow: 0 9px 0 0 #7ec5af;
}

.game-entry:active {
  transform: translateY(2px);
  box-shadow: 0 2px 0 0 #90c4b5;
}

.game-entry.card-mint:active {
  box-shadow: 0 2px 0 0 #7ec5af;
}

.game-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  background: #fff;
  border-radius: 16px;
  border: 1px solid #c2e4d8;
  flex-shrink: 0;
  box-shadow: 0 3px 6px rgba(40, 100, 80, 0.06);
}

.game-icon-mint {
  background: #f5fcf9;
  border-color: #bfe5d7;
}

.game-info {
  flex: 1;
}

.game-tag-row {
  display: flex;
  gap: 6px;
  align-items: center;
  margin-bottom: 4px;
}

.game-tag {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 6px;
}

.tag-teal {
  background: #e2f4ee;
  color: #2b7a63;
  border: 1px solid #bce2d5;
}

.tag-sub {
  background: #f0ebe1;
  color: #7d6b53;
  border: 1px solid #e2dac9;
}

.tag-mint {
  background: #d8f3e8;
  color: #1e7057;
  border: 1px solid #b3e7d2;
}

.tag-badge-new {
  background: #ffeacc;
  color: #b86214;
  border: 1px solid #ffd59e;
}

.game-info h3 {
  font-family: var(--font-display);
  font-size: 1.22rem;
  font-weight: 800;
  color: var(--c-text-heading);
  margin-bottom: 4px;
}

.game-info p {
  font-size: 0.88rem;
  color: var(--c-text-body);
  margin: 0;
  line-height: 1.5;
}

.game-arrow {
  margin-left: auto;
  display: flex;
  align-items: center;
  opacity: 0.6;
  transition: opacity 0.2s ease, transform 0.2s ease;
  flex-shrink: 0;
}

.game-entry:hover .game-arrow {
  opacity: 1;
  transform: translateX(4px);
}

/* Animations */
.pop-enter-active {
  animation: bounce-in 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.pop-leave-active {
  transition: opacity 0.2s ease;
}
.pop-leave-to {
  opacity: 0;
}

/* 屏幕较窄时，保证手机端和中等屏幕下体验优良 */
@media (max-width: 900px) {
  .beach-view {
    width: 92%;
  }

  .game-entry {
    padding: 16px 18px;
    gap: 14px;
  }

  .game-icon {
    padding: 8px;
  }

  .game-icon img {
    width: 34px;
    height: 34px;
  }
}
</style>
