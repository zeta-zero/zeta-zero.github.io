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
        <span>返回休憩沙滩</span>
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
  width: 68%;
  min-width: 340px;
  max-width: 900px;
  margin: 0 auto;
  padding: var(--space-md) 0 var(--space-xl);
  animation: fade-in-up 0.4s ease;
}

.life-breadcrumb {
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

@media (max-width: 900px) {
  .life-game-container {
    width: 94%;
  }
}
</style>
