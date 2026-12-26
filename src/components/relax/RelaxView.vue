<script setup>
import GameCard from './GameCard.vue'

const gameList = [
  {
    id: 1,
    title: '2048',
    description: '益智小游戏',
    image: '/src/pages/game/game2048/game_2048.png',
    tags: ['游戏'],
    link: '/relax/game2048'
  }
]
</script>

<template>
  <div class="relax-container">
    <h1 class="relax-title">游戏与作品</h1>
    <div class="relax-grid">
      <GameCard
        v-for="item in gameList"
        :key="item.id"
        :title="item.title"
        :description="item.description"
        :image="item.image"
        :tags="item.tags"
        :link="item.link"
      />
    </div>
  </div>
</template>

<style scoped>
.relax-container {
  padding: 20px;
  min-height: 100%;
}

.relax-title {
  font-family: 'Fredoka One', 'Nunito', cursive, sans-serif;
  font-size: 2.5rem;
  color: var(--ac-brown, #5c4033);
  text-align: center;
  margin-bottom: 40px;
  position: relative;
  animation: titleBounce 0.8s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.relax-title::after {
  content: '';
  display: block;
  width: 80px;
  height: 4px;
  background: linear-gradient(90deg, var(--ac-yellow, #ffbe0b), var(--ac-orange, #fb8500));
  margin: 12px auto 0;
  border-radius: 2px;
}

@keyframes titleBounce {
  0% {
    opacity: 0;
    transform: translateY(-20px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

.relax-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 24px;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

/* 桌面端2-4列 */
@media screen and (min-width: 800px) {
  .relax-grid {
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 32px;
  }

  .relax-title {
    font-size: 3rem;
  }
}

/* 移动端单列 */
@media (max-width: 480px) {
  .relax-grid {
    grid-template-columns: 1fr;
    gap: 20px;
    padding: 0 10px;
  }

  .relax-title {
    font-size: 2rem;
    margin-bottom: 24px;
  }

  .relax-container {
    padding: 12px;
  }
}
</style>