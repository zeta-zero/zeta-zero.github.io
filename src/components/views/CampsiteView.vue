<script setup>
import { computed, ref } from 'vue'
import { projects } from '../../data/islandData.js'
import SectionTitle from '../profile/SectionTitle.vue'
import ProjectTent from '../shared/ProjectTent.vue'

const groups = [
  { name: '全部', ids: null },
  { name: '嵌入式', ids: ['rtos', 'ota', 'btn', 'eeprom', 'protocol'] },
  { name: '通信', ids: ['ota', 'protocol'] },
  { name: '组件库', ids: ['btn', 'eeprom'] },
  { name: 'Web', ids: ['web'] },
]
const current = ref(groups[0].name)
const visibleProjects = computed(() => {
  const { ids } = groups.find(group => group.name === current.value)
  return ids ? projects.filter(project => ids.includes(project.id)) : projects
})
</script>

<template>
  <section class="wrap page">
    <SectionTitle title="项目营地" note="从单片机上的第一盏灯，到你脚下的这座小岛。"
      post="others/ProjectEXP" link="项目履历与获奖记录" />
    <div class="filter" role="group" aria-label="按项目类型筛选">
      <button v-for="group in groups" :key="group.name" type="button"
        :aria-pressed="current === group.name" @click="current = group.name">
        {{ group.name }}
      </button>
      <span role="status">{{ visibleProjects.length }} 个项目</span>
    </div>
    <div class="tents">
      <ProjectTent v-for="project in visibleProjects" :key="project.id" :project="project" />
    </div>
  </section>
</template>

<style scoped>
.filter {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--muted);
  font-size: .92rem;
  margin-bottom: 22px;
}
.filter button {
  border: 0;
  color: var(--ink);
  font: inherit;
  font-weight: 750;
  border-radius: 24px;
  min-height: 42px;
  padding-inline: clamp(10px, 1.7vw, 21px);
  background: transparent;
  cursor: pointer;
  transition: background-color .16s ease;
}
.filter button[aria-pressed=true] { background: var(--sun); }
.filter span { margin-left: auto; }
.tents {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(18px, 2vw, 26px);
}
@media (hover:hover) and (pointer:fine) {
  .filter button[aria-pressed=false]:hover { background: #ffefb5; }
}
@media (max-width: 960px) {
  .tents { grid-template-columns: repeat(2, minmax(0,1fr)); }
}
@media (max-width: 660px) {
  .tents { grid-template-columns: minmax(0,1fr); }
  .filter { gap: 2px; font-size: .88rem; margin-bottom: 14px; flex-wrap: wrap; }
  .filter button { padding-inline: clamp(6px, 2.5vw, 14px); min-height: 39px; }
  .filter span { position: absolute; clip-path: inset(50%); }
}
</style>
