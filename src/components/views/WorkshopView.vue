<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { skillCategories } from '../../data/islandData.js'
import SectionTitle from '../profile/SectionTitle.vue'
import SkillCard from '../shared/SkillCard.vue'

const route = useRoute()
const router = useRouter()
const selected = computed(() => skillCategories.find(group => group.id === route.query.category) || skillCategories[0])

function choose(category) {
  router.replace({ query: { ...route.query, category } })
}

const icons = {
  embedded: 'M6 6h12v12H6zM9 3v3m6-3v3M9 18v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3M10 10h4v4h-4Z',
  ble_rtos: 'M5 17 17 7l-5-5v20l5-5L5 7',
  desktop: 'M3 4h18v13H3zM12 17v4m-4 0h8M3 13h18',
  web: 'M8 7l-5 5 5 5m8-10 5 5-5 5m-2-13-4 16',
  scripting: 'M3 4h18v16H3zM7 9l3 3-3 3m6 0h4',
  hardware: 'M3 3h18v18H3zM7 3v6h6m4 12v-6h-6M3 15h3m12-6h3',
}
</script>

<template>
  <section class="wrap page">
    <SectionTitle title="技能工坊" note="挑一个方向，看看我用过哪些工具、做过哪些尝试。"
      post="others/SkillTree" link="阅读技能树原文" />
    <div class="bench">
      <div class="categories" role="group" aria-label="切换技能方向">
        <button v-for="group in skillCategories" :key="group.id" type="button"
          :aria-pressed="selected.id === group.id" aria-controls="skill-panel" @click="choose(group.id)">
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path :d="icons[group.id]" />
          </svg>
          {{ group.title }}
          <span>{{ group.skills.length }}</span>
        </button>
      </div>
      <SkillCard id="skill-panel" :category="selected" />
    </div>
  </section>
</template>

<style scoped>
.bench {
  display: grid;
  grid-template-columns: minmax(240px, 25%) minmax(0, 1fr);
  gap: clamp(20px, 3vw, 36px);
  align-items: start;
}
.categories {
  display: grid;
  gap: 7px;
  background: #fff;
  border: 1px solid #e3eae6;
  padding: 12px;
  border-radius: 26px;
  box-shadow: 0 5px 0 #28465c08, 0 12px 32px #274d6208;
}
.categories button {
  min-height: 59px;
  padding: 0 17px;
  font: 750 1rem/1.4 var(--display);
  border-radius: 17px;
  border: 0;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 12px;
  background: transparent;
  color: var(--ink);
  transition: background-color .16s ease;
}
.categories svg {
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  fill: none;
  stroke: #087f86;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.categories span {
  margin-left: auto;
  font-size: .86rem;
  color: #496271;
}
.categories [aria-pressed=true] { background-color: var(--sun); }
.categories [aria-pressed=true] svg { stroke: currentColor; }
@media (hover:hover) and (pointer:fine) {
  .categories [aria-pressed=false]:hover { background-color: #e8f8f5; }
}
@media (max-width: 850px) {
  .bench { grid-template-columns: minmax(0, 1fr); }
  .categories { grid-template-columns: repeat(3, minmax(0,1fr)); padding: 8px; }
  .categories button { min-height: 48px; justify-content: center; padding-inline: 5px; font-size: .92rem; gap: 7px; }
  .categories span { display: none; }
}
@media (max-width: 575px) {
  .categories { grid-template-columns: repeat(2, minmax(0,1fr)); gap: 3px; border-radius: 21px; }
  .categories button { min-height: 41px; font-size: .85rem; border-radius: 13px; }
  .categories svg { width: 18px; height: 18px; }
}
</style>
