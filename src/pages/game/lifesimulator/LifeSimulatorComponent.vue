<script setup>
import { useRouter } from 'vue-router'
import LifeSimulator from './LifeSimulator.vue'

const router = useRouter()

function goBack() {
  router.push('/relax')
}
</script>

<template>
  <div class="life-game-container">
    <!-- Top breadcrumb / navigation -->
    <div class="life-breadcrumb">
      <button class="btn-3d btn-3d-mint back-btn" @click="goBack">
        <span class="back-arrow">←</span>
        <span>返回拾贝沙滩</span>
      </button>
      <span class="breadcrumb-sep">/</span>
      <span class="breadcrumb-current">🎲 岛民人生重来模拟器</span>
    </div>

    <!-- Simulator Component -->
    <div class="simulator-wrapper">
      <LifeSimulator />
    </div>
  </div>
</template>

<style scoped>
.life-game-container {
  --space-md: 24px;
  --space-lg: 32px;
  --space-xl: 64px;
  --font-display: var(--display);
  --c-text-muted: var(--muted);
  --c-text-light: var(--muted);
  --c-text-heading: var(--ink);
  --c-text-body: var(--ink);
  --c-bg-content: #fff;
  --c-accent-mint: #087d72;
  --c-border-card: #d7e6e3;
  --c-shadow-btn: #c5dcd8;
  width: 86%;
  max-width: 900px;
  margin: 0 auto;
  padding: var(--space-md) 0 var(--space-xl);
  animation: fade-in-up 0.4s ease;
}

.life-game-container :deep(.btn-3d) {
  padding: 9px 15px;
  font-weight: 800;
  border-radius: 14px;
  background: #edf7f4;
  box-shadow: 0 3px var(--c-shadow-btn);
}
.life-game-container :deep(.btn-3d-mint) { background: var(--c-accent-mint); color: white; }
.life-game-container :deep(.btn-3d-yellow) { background: var(--sun); }
.life-game-container :deep(.btn-3d:disabled) { opacity: .55; }
.life-game-container :deep(.btn-3d:enabled:active) { transform: translateY(2px); box-shadow: none; }
.life-game-container :deep(.allocate-actions) { flex-wrap: wrap; }
.life-breadcrumb {
  flex-wrap: wrap;
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: var(--space-md);
}

.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  font-size: 0.88rem;
  border-radius: 12px 16px 12px 14px;
}

.back-arrow {
  font-weight: 800;
  transition: transform 0.2s ease;
}

.back-btn:hover .back-arrow {
  transform: translateX(-3px);
}

.breadcrumb-sep {
  color: var(--c-text-light);
  font-weight: 600;
}

.breadcrumb-current {
  font-family: var(--font-display);
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--c-text-muted);
}

.simulator-wrapper {
  margin-top: 4px;
}

@media (max-width: 480px) {
  .breadcrumb-sep, .breadcrumb-current { display: none; }
}
@media (max-width: 900px) {
  .life-game-container {
    width: 94%;
  }
}
</style>
