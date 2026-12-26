<script setup>
import { ref, onUnmounted } from 'vue'
import { aboutData, islandStats } from '../../data/islandData.js'
import IslandPhoto from '../profile/IslandPhoto.vue'

const interests = {
  BLE: 'ble_rtos', FreeRTOS: 'ble_rtos', 'C#/WPF': 'desktop', 'Vue.js': 'web', 'PCB Design': 'hardware',
}
const sections = [
  { label: '篇手记', value: islandStats.blogs, path: '/blog' },
  { label: '个项目', value: islandStats.projects, path: '/projects' },
  { label: '项技能', value: islandStats.skills, path: '/skills' },
]
const feedback = ref('')
let noticeTimer
async function copyEmail() {
  try {
    await navigator.clipboard.writeText(aboutData.email)
    feedback.value = '邮箱已复制'
  } catch {
    feedback.value = '请长按或选中邮箱手动复制'
  }
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => { feedback.value = '' }, 2800)
}
onUnmounted(() => clearTimeout(noticeTimer))
</script>

<template>
  <section class="page wrap house" aria-label="关于我">
    <div class="portrait">
      <IslandPhoto />
      <nav class="numbers" aria-label="浏览小岛">
        <RouterLink v-for="section in sections" :key="section.path" :to="section.path">
          <strong>{{ section.value }}</strong> {{ section.label }}
        </RouterLink>
      </nav>
    </div>
    <div class="bio">
      <h1 class="page-title">你好，我是 <span>Zeta<svg viewBox="0 0 130 18" aria-hidden="true">
        <path d="M3 15Q45-7 127 8L64 12l38 3" stroke="#ffcc39" fill="#ffcc39"
          stroke-linejoin="round" stroke-width="5" stroke-linecap="round" />
      </svg></span></h1>
      <p>{{ aboutData.description }}</p>
      <blockquote>{{ aboutData.quote }}</blockquote>
      <p>{{ aboutData.selfIntro }}</p>
      <nav class="tags" aria-label="查看相关技能">
        <RouterLink v-for="tag in aboutData.skillsTags" :key="tag"
          :to="{ path: '/skills', query: { category: interests[tag] || 'embedded' } }">
          {{ tag }}
        </RouterLink>
      </nav>
      <div class="contact">
        <a :href="'mailto:' + aboutData.email">
          <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="2" y="4" width="20" height="16" rx="3"/>
            <path d="m3 6 9 7 9-7" />
          </svg>
          {{ aboutData.email }}
        </a>
        <button type="button" aria-label="复制邮箱地址" title="复制邮箱地址" @click="copyEmail">
          <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="8" y="8" width="13" height="13" rx="3"/>
            <path d="M4 16Q2 16 2 13V5q0-3 3-3h8q3 0 3 2" />
          </svg>
        </button>
        <span role="status">{{ feedback }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.house {
  display: grid;
  grid-template-columns: minmax(0,.85fr) minmax(0,1.15fr);
  gap: clamp(42px,6vw,84px);
  align-items: center;
  color: var(--ink);
}
.numbers {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  margin-top: 44px;
}
.house a { color: inherit; text-decoration: none; }
.numbers a {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  padding-inline: clamp(18px,2vw,32px);
  line-height: 1.35;
  gap: 6px;
  font-size: .88rem;
  font-weight: 650;
  color: var(--muted);
}
.numbers a + a { border-left: 1px dashed #cad9d8; }
.numbers strong {
  color: #07777d;
  font: 900 1.8rem/1 var(--display);
}
h1.page-title {
  display: block;
  font-size: clamp(2.25rem,4.25vw,3.85rem);
  margin: 0 0 28px;
}
h1 span {
  display: inline-block;
  position: relative;
  color: #087f85;
}
h1 svg {
  position: absolute;
  left: 0;
  width: 105%;
  bottom: -.1em;
}
.bio p {
  font-size: clamp(1rem,1.23vw,1.09rem);
  line-height: 1.98;
  color: #3c5a6d;
}
blockquote {
  margin: 19px 0;
  padding: 14px 16px;
  background: #fff3ca;
  border-left: 4px solid var(--sun);
  border-radius: 0 14px 14px 0;
  color: #784f1c;
  font-weight: 650;
  line-height: 1.7;
}
.tags {
  display: flex;
  flex-wrap: wrap;
  margin: 21px 0 26px;
  gap: 8px;
}
.tags a {
  padding: 7px 12px;
  font: 750 .87rem/1.35 var(--display);
  color: #116d77;
  background: #dff4f1;
  border-radius: 12px;
  transition: background-color .18s ease;
}
.contact {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
}
.contact a,
.contact button {
  display: inline-flex;
  gap: 10px;
  align-items: center;
  justify-content: center;
  color: var(--ink);
  min-height: 48px;
  background: var(--sun);
  border-radius: 28px;
  padding-inline: 20px;
  font: 800 1rem/1.4 var(--display);
  transition: background-color .16s ease;
}
.contact svg {
  stroke: currentColor;
  stroke-width: 2;
  fill: none;
  stroke-linejoin: round;
  stroke-linecap: round;
}
.contact button {
  width: 48px;
  cursor: pointer;
  padding: 0;
  border: 1px solid #d7e5e7;
  background: white;
}
.contact span {
  position: absolute;
  left: 8px;
  top: calc(100% + 7px);
  font-size: .85rem;
  color: #14686e;
}
@media (hover:hover) and (pointer:fine) {
  .numbers a:hover, .numbers a:hover strong { color: var(--ink); }
  .contact a:hover { background: #ffbe26; }
  .tags a:hover, .contact button:hover { background-color: #c2efea; }
}
@media (max-width: 820px) {
  .house { grid-template-columns: minmax(0,1fr); gap: 32px; }
  .numbers { margin-top: 34px; }
  .numbers strong { font-size: 1.52rem; }
  h1.page-title { margin-bottom: 22px; font-size: clamp(2rem,8vw,2.5rem); }
  .bio { margin-bottom: 20px; }
}
@media (max-width: 390px) {
  .contact a { font-size: .89rem; padding-inline: 13px; gap: 7px; }
  .numbers a { padding-inline: 14px; }
}
</style>
