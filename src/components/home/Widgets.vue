<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const currentTime = ref(new Date());
const quotes = ref([
  '代码是写给人看的，顺便能在机器上运行。',
  '简单是可靠的先决条件。',
  '过早的优化是万恶之源。',
  'Talk is cheap, show me the code.',
  '程序员的三大谎言：我明天就改、注释以后补、这是别人的bug。',
  '代码的优雅在于简洁明了。',
  '调试比重新写代码更费时间。'
]);
const currentQuote = ref('');

let timer = null;

function updateTime() {
  currentTime.value = new Date();
}

function getRandomQuote() {
  const index = Math.floor(Math.random() * quotes.value.length);
  currentQuote.value = quotes.value[index];
}

onMounted(() => {
  updateTime();
  getRandomQuote();
  timer = setInterval(updateTime, 1000);
});

onUnmounted(() => {
  if (timer) {
    clearInterval(timer);
  }
});

const formattedTime = () => {
  const d = currentTime.value;
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
};

const formattedDate = () => {
  const d = currentTime.value;
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${weekdays[d.getDay()]}`;
};

const weather = ref({
  temp: '26°C',
  condition: '晴',
  icon: 'sun'
});
</script>

<template>
  <div class="widgets">
    <!-- Time Widget -->
    <div class="widget widget-time ac-card">
      <div class="widget-icon">{{ 'clock' }}</div>
      <div class="time-display">{{ formattedTime() }}</div>
      <div class="date-display">{{ formattedDate() }}</div>
    </div>

    <!-- Weather Widget -->
    <div class="widget widget-weather ac-card">
      <div class="weather-icon">
        <span v-if="weather.icon === 'sun'">☀️</span>
        <span v-else-if="weather.icon === 'cloud'">☁️</span>
        <span v-else-if="weather.icon === 'rain'">🌧️</span>
        <span v-else>🌤️</span>
      </div>
      <div class="weather-info">
        <div class="weather-temp">{{ weather.temp }}</div>
        <div class="weather-condition">{{ weather.condition }}</div>
      </div>
    </div>

    <!-- Quote Widget -->
    <div class="widget widget-quote ac-card">
      <div class="quote-icon">💬</div>
      <p class="quote-text">{{ currentQuote }}</p>
      <button class="quote-refresh" @click="getRandomQuote">换一句</button>
    </div>
  </div>
</template>

<style scoped>
.widgets {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.widget {
  background-color: var(--ac-cream);
  border-radius: var(--ac-radius-lg);
  box-shadow: 4px 4px 0px rgba(0, 0, 0, 0.1);
  padding: 16px;
  text-align: center;
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.widget:hover {
  transform: translateY(-4px);
}

.widget-time {
  background: linear-gradient(135deg, var(--ac-cream), var(--ac-yellow-light));
}

.widget-icon {
  font-size: 1.5rem;
  margin-bottom: 8px;
}

.time-display {
  font-family: 'Nunito', sans-serif;
  font-size: 2rem;
  font-weight: bold;
  color: var(--ac-orange-red);
}

.date-display {
  font-size: 0.85rem;
  color: #666;
  margin-top: 4px;
}

.weather-icon {
  font-size: 2.5rem;
  margin-bottom: 8px;
}

.weather-temp {
  font-family: 'Nunito', sans-serif;
  font-size: 1.5rem;
  font-weight: bold;
  color: var(--ac-blue);
}

.weather-condition {
  font-size: 0.9rem;
  color: #666;
}

.quote-icon {
  font-size: 1.5rem;
  margin-bottom: 8px;
}

.quote-text {
  font-size: 0.9rem;
  color: #555;
  line-height: 1.4;
  margin: 0 0 12px 0;
  min-height: 50px;
}

.quote-refresh {
  background-color: var(--ac-yellow);
  color: #5a4a00;
  border: none;
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.2s ease, background-color 0.2s ease;
}

.quote-refresh:hover {
  transform: scale(1.05);
  background-color: var(--ac-orange-red);
  color: #fff;
}
</style>
