<script setup>
import { ref } from 'vue'
import VillagerCard from './VillagerCard.vue'

const villagerData = ref([
  {
    name: 'Zeta-Zero',
    nickname: 'Zeta',
    birthday: '保密',
    interests: '嵌入式开发 / RTOS / 蓝牙技术 / 前端设计',
    quote: '代码即艺术，技术即生活',
    signature: '热爱技术的开发者',
    accentColor: 'yellow'
  },
  {
    name: 'Tech',
    nickname: 'Tech',
    birthday: '1月1日',
    interests: '解决问题 / 写代码 / 学习新知识',
    quote: '保持好奇心，永远在学习',
    signature: '技术路上不断前行',
    accentColor: 'green'
  },
  {
    name: 'Maker',
    nickname: 'Maker',
    birthday: '6月15日',
    interests: '物联网 / 智能硬件 / 创意设计',
    quote: '让想法变成现实',
    signature: '创客精神',
    accentColor: 'blue'
  }
])
</script>

<template>
  <div class="about-view">
    <!-- Background Decorations -->
    <div class="bg-decorations">
      <i class="bi bi-star-fill decoration decoration-1"></i>
      <i class="bi bi-star-fill decoration decoration-2"></i>
      <i class="bi bi-star-fill decoration decoration-3"></i>
      <i class="bi bi-snow2 decoration decoration-4"></i>
      <i class="bi bi-snow2 decoration decoration-5"></i>
      <i class="bi bi-flower1 decoration decoration-6"></i>
      <i class="bi bi-flower1 decoration decoration-7"></i>
      <i class="bi bi-tree decoration decoration-8"></i>
    </div>

    <!-- Header -->
    <div class="about-header">
      <h1 class="about-title">Island Resident Directory</h1>
      <p class="about-subtitle">欢迎来到我的小岛，这里有一些关于我的信息</p>
    </div>

    <!-- Cards Grid -->
    <div class="villager-grid">
      <VillagerCard
        v-for="(villager, index) in villagerData"
        :key="index"
        :name="villager.name"
        :nickname="villager.nickname"
        :birthday="villager.birthday"
        :interests="villager.interests"
        :quote="villager.quote"
        :signature="villager.signature"
        :accentColor="villager.accentColor"
        class="villager-item"
        :class="`villager-${index}`"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
.about-view {
  min-height: 100vh;
  padding: 40px 20px;
  position: relative;
  overflow: hidden;
  background: linear-gradient(180deg, var(--ac-cream) 0%, #FFF8E7 100%);
}

/* Background Decorations */
.bg-decorations {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
}

.decoration {
  position: absolute;
  color: var(--ac-yellow);
  opacity: 0.3;
  animation: float-decor 6s ease-in-out infinite;
}

.decoration-1 {
  top: 10%;
  left: 5%;
  font-size: 24px;
  animation-delay: 0s;
  color: var(--ac-yellow);
}

.decoration-2 {
  top: 20%;
  right: 10%;
  font-size: 18px;
  animation-delay: 1s;
  color: var(--ac-green);
}

.decoration-3 {
  top: 60%;
  left: 8%;
  font-size: 20px;
  animation-delay: 2s;
  color: var(--ac-blue);
}

.decoration-4 {
  top: 80%;
  right: 5%;
  font-size: 22px;
  animation-delay: 0.5s;
  color: var(--ac-orange-red);
}

.decoration-5 {
  bottom: 15%;
  left: 15%;
  font-size: 16px;
  animation-delay: 1.5s;
  color: var(--ac-yellow);
}

.decoration-6 {
  top: 40%;
  right: 8%;
  font-size: 24px;
  animation-delay: 2.5s;
  color: var(--ac-green);
}

.decoration-7 {
  bottom: 30%;
  left: 5%;
  font-size: 20px;
  animation-delay: 3s;
  color: var(--ac-blue);
}

.decoration-8 {
  top: 5%;
  right: 20%;
  font-size: 28px;
  animation-delay: 1s;
  color: var(--ac-orange-red);
}

@keyframes float-decor {
  0%, 100% {
    transform: translateY(0) rotate(0deg);
  }
  25% {
    transform: translateY(-8px) rotate(5deg);
  }
  75% {
    transform: translateY(-8px) rotate(-5deg);
  }
}

/* Header */
.about-header {
  text-align: center;
  margin-bottom: 50px;
  position: relative;
  z-index: 1;
}

.about-title {
  font-family: var(--ac-font-family);
  font-size: 2.5rem;
  font-weight: bold;
  color: var(--ac-orange-red);
  margin: 0 0 12px 0;
  text-shadow: 2px 2px 0px var(--ac-yellow);
}

.about-subtitle {
  font-size: 1rem;
  color: #666;
  margin: 0;
}

/* Grid */
.villager-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 40px;
  max-width: 1200px;
  margin: 0 auto;
  position: relative;
  z-index: 1;
}

.villager-item {
  transition: transform 0.3s ease;
}

.villager-0 {
  grid-column: span 1;
}

.villager-1 {
  grid-column: span 1;
}

.villager-2 {
  grid-column: span 1;
}

@media (max-width: 768px) {
  .about-view {
    padding: 20px 16px;
  }

  .about-title {
    font-size: 1.8rem;
  }

  .villager-grid {
    grid-template-columns: 1fr;
    gap: 30px;
  }
}
</style>
