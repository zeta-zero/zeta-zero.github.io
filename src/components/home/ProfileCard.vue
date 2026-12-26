<script setup>
import { ref } from 'vue'

const interests = ref([
  '嵌入式开发',
  'RTOS',
  '蓝牙技术',
  '前端设计'
])
</script>

<template>
  <div class="profile-card ac-card">
    <div class="profile-avatar">
      <div class="avatar-ring">
        <div class="avatar-inner">
          <span class="avatar-placeholder">Z</span>
        </div>
      </div>
    </div>
    <h2 class="profile-name">Zeta-Zero</h2>
    <p class="profile-bio">热爱技术，专注于嵌入式系统与物联网开发</p>
    <div class="profile-interests">
      <span v-for="(tag, index) in interests" :key="index" class="ac-tag">
        {{ tag }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.profile-card {
  background-color: var(--ac-cream);
  border-radius: var(--ac-radius-lg);
  box-shadow: 4px 4px 0px rgba(0, 0, 0, 0.1);
  padding: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.profile-card:hover {
  transform: translateY(-4px);
}

.profile-avatar {
  margin-bottom: 16px;
}

.avatar-ring {
  width: 128px;
  height: 128px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--ac-yellow), var(--ac-orange-red));
  padding: 4px;
  box-shadow: 0 4px 12px rgba(255, 190, 11, 0.3);
}

.avatar-inner {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background-color: var(--ac-cream);
  display: flex;
  align-items: center;
  justify-content: center;
  border: 3px solid var(--ac-yellow);
}

.avatar-placeholder {
  font-family: 'Nunito', sans-serif;
  font-size: 48px;
  font-weight: bold;
  color: var(--ac-orange-red);
}

.profile-name {
  font-family: 'Nunito', sans-serif;
  font-weight: bold;
  font-size: 1.5rem;
  color: var(--ac-orange-red);
  margin: 0 0 8px 0;
}

.profile-bio {
  font-size: 0.9rem;
  color: #666;
  margin: 0 0 16px 0;
  line-height: 1.4;
}

.profile-interests {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
}

.ac-tag {
  background-color: var(--ac-yellow);
  color: #5a4a00;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 600;
  animation: tag-bounce 2s ease-in-out infinite;
  transition: transform 0.2s ease;
}

.ac-tag:nth-child(2n) {
  animation-delay: 0.2s;
  background-color: var(--ac-green);
  color: #fff;
}

.ac-tag:nth-child(3n) {
  animation-delay: 0.4s;
  background-color: var(--ac-blue);
  color: #fff;
}

.ac-tag:hover {
  transform: scale(1.1);
}

@keyframes tag-bounce {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-3px);
  }
}
</style>
