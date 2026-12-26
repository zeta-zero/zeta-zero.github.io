<script setup>
import WorkshopArt from '../profile/WorkshopArt.vue'

defineProps({ project: { type: Object, required: true } })

const resources = {
  rtos: { label: '从零开始设计 RTOS', query: { series: 'rtos' } },
  ota: { label: 'NRF52 的存储布局', query: { post: 'piecemeal_techs/NRF52Des' } },
  btn: { label: '一个按键的自白', query: { post: 'piecemeal_techs/BtnManager' } },
  eeprom: { label: '备份 SRAM 的断电保持', query: { post: 'piecemeal_techs/stm32Debug' } },
  protocol: { label: 'USB 通信笔记', query: { post: 'piecemeal_techs/USB' } },
  web: { label: '回到小岛首页', path: '/' },
}
</script>

<template>
  <article class="tent">
    <WorkshopArt :kind="project.id" />
    <div class="story">
      <h2>{{ project.title }}</h2>
      <p>{{ project.description }}</p>
      <ul>
        <li v-for="tag in project.tags" :key="tag">{{ tag }}</li>
      </ul>
      <RouterLink v-if="resources[project.id]"
        :to="{ path: resources[project.id].path || '/blog', query: resources[project.id].query }">
        {{ resources[project.id].label }}
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 12h17m-7-7 7 7-7 7" stroke="currentColor" stroke-linecap="round"
            stroke-linejoin="round" stroke-width="2.5" fill="none" />
        </svg>
      </RouterLink>
    </div>
  </article>
</template>

<style scoped>
.tent {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: white;
  border-radius: 26px;
  border: 1px solid #e3eae6;
  box-shadow: 0 5px 0 #28465c08, 0 12px 32px #274d6208;
}
.story {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 22px clamp(19px, 2vw, 26px) 0;
}
h2 {
  font: 850 clamp(1.24rem, 1.65vw, 1.45rem)/1.3 var(--display);
  color: var(--ink);
}
p {
  margin: 11px 0 16px;
  color: #4b6679;
  font-size: .92rem;
  line-height: 1.85;
  overflow-wrap: anywhere;
}
ul {
  margin-top: auto;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 0;
  list-style: none;
}
li {
  padding: 4px 9px;
  border-radius: 8px;
  font-size: .76rem;
  font-weight: 650;
  color: #4b6679;
  background: #f2f7f7;
}
a {
  color: #08777c;
  margin-top: 17px;
  padding-block: 15px 17px;
  border-top: 1px dashed #d6e2e0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  text-decoration: none;
  font-size: .89rem;
  font-weight: 750;
}
a svg { transition: transform .16s ease; }
a:focus-visible { outline-offset: -2px; }
@media (hover:hover) and (pointer:fine) {
  a:hover { color: #034e5c; }
  a:hover svg { transform: translateX(4px); }
}
</style>
