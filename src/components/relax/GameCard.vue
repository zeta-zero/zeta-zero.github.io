<script setup>
defineProps({
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  image: {
    type: String,
    required: true
  },
  tags: {
    type: Array,
    default: () => []
  },
  link: {
    type: String,
    required: true
  }
})
</script>

<template>
  <router-link :to="link" class="game-card-link">
    <div class="game-card">
      <div class="game-card-inner">
        <!-- 正面 -->
        <div class="game-card-front">
          <div class="card-image">
            <img :src="image" :alt="title" />
          </div>
          <div class="card-content">
            <h3 class="card-title">{{ title }}</h3>
            <p class="card-description">{{ description }}</p>
          </div>
        </div>
        <!-- 背面 -->
        <div class="game-card-back">
          <div class="card-back-content">
            <h3 class="card-back-title">{{ title }}</h3>
            <div class="card-tags">
              <span v-for="tag in tags" :key="tag" class="card-tag">{{ tag }}</span>
            </div>
            <p class="card-back-description">{{ description }}</p>
            <span class="card-play-hint">点击开始游戏</span>
          </div>
        </div>
      </div>
    </div>
  </router-link>
</template>

<style scoped>
.game-card-link {
  text-decoration: none;
  display: block;
}

.game-card {
  perspective: 1000px;
  width: 100%;
  height: 280px;
}

.game-card-inner {
  position: relative;
  width: 100%;
  height: 100%;
  transition: transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
  transform-style: preserve-3d;
}

.game-card:hover .game-card-inner {
  transform: rotateY(180deg);
}

.game-card-front,
.game-card-back {
  position: absolute;
  width: 100%;
  height: 100%;
  backface-visibility: hidden;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1),
              box-shadow 0.3s ease;
}

.game-card:hover .game-card-front,
.game-card:hover .game-card-back {
  transform: translateY(-4px);
  box-shadow: 0 12px 24px rgba(0, 0, 0, 0.15);
}

.game-card-front {
  background: linear-gradient(145deg, #ffffff, #f5f5f5);
  display: flex;
  flex-direction: column;
}

.game-card-back {
  background: linear-gradient(145deg, var(--ac-green-dark, #2d6a4f), var(--ac-green, #40916c));
  transform: rotateY(180deg);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

.card-image {
  height: 160px;
  overflow: hidden;
  background-color: var(--ac-cream, #f5f0e1);
}

.card-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.card-content {
  padding: 16px;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.card-title {
  font-family: 'Nunito', 'Fredoka One', cursive, sans-serif;
  font-size: 1.4rem;
  font-weight: 700;
  color: var(--ac-brown, #5c4033);
  margin: 0 0 8px 0;
}

.card-description {
  font-size: 0.9rem;
  color: #666;
  margin: 0;
}

.card-back-content {
  text-align: center;
  padding: 20px;
}

.card-back-title {
  font-family: 'Nunito', 'Fredoka One', cursive, sans-serif;
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0 0 12px 0;
}

.card-tags {
  display: flex;
  gap: 8px;
  justify-content: center;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.card-tag {
  background: rgba(255, 255, 255, 0.25);
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 0.8rem;
}

.card-back-description {
  font-size: 0.95rem;
  margin: 0 0 16px 0;
  opacity: 0.9;
}

.card-play-hint {
  display: inline-block;
  background: rgba(255, 255, 255, 0.2);
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 0.85rem;
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

@media (max-width: 768px) {
  .game-card {
    height: 260px;
  }

  .card-title {
    font-size: 1.2rem;
  }
}
</style>