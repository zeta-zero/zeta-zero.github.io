<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import Icon from './Icon.vue'
import SurfSound from './SurfSound.vue'
import { useIslandClock } from './useIslandClock.js'

const links = [
  ['/', '首页', 'home'], ['/blog', '手记', 'book'], ['/projects', '项目', 'project'],
  ['/skills', '技能', 'skills'], ['/relax', '休闲', 'game'], ['/about', '关于', 'user'],
]
const route = useRoute()
const nav = ref(null)
const toggle = ref(null)
const expanded = ref(false)
const { time, localNight } = useIslandClock()

function closeOutside(e) {
  if (!nav.value?.contains(e.target)) expanded.value = false
}
function escape() {
  if (!expanded.value) return
  expanded.value = false
  toggle.value?.focus()
}
watch(() => route.fullPath, () => { expanded.value = false })
onMounted(() => {
  document.addEventListener('pointerdown', closeOutside)
  document.addEventListener('focusin', closeOutside)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', closeOutside)
  document.removeEventListener('focusin', closeOutside)
})
</script>

<template>
  <header ref="nav" class="mast" @keydown.esc="escape">
    <router-link to="/" class="wordmark" aria-label="Zeta Island 首页" @click="expanded = false">
      <img src="/island/gull.svg" width="50" height="50" alt="" />
      Zeta Island
    </router-link>
    <div class="actions">
      <time :datetime="time" class="clock" title="你的当地时间"><Icon :name="localNight ? 'moon' : 'sun'" :size="21"/>{{ time }}</time>
      <SurfSound />
      <a class="nav-action" href="https://github.com/zeta-zero" target="_blank" rel="noopener noreferrer" title="GitHub" aria-label="GitHub">
        <Icon name="github" :size="23" />
      </a>
      <button ref="toggle" aria-controls="island-nav" :aria-expanded="expanded" aria-label="导航菜单" class="nav-action toggle" @click="expanded = !expanded">
        <Icon :name="expanded ? 'close' : 'menu'" />
      </button>
    </div>
    <nav id="island-nav" :class="{ expanded }" aria-label="主要导航">
      <router-link v-for="[path, label, icon] in links" :key="path" :to="path"
                   :class="{ current: path === route.path || (path === '/relax' && route.path.startsWith('/relax/')) }"
                   @click="expanded = false">
        <Icon :name="icon" :size="18" />{{ label }}
      </router-link>
    </nav>
  </header>
</template>

<style scoped>
.mast {
  position: relative;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: min(91%, 1300px);
  min-height: 72px;
  border-radius: 60px;
  margin: 22px auto 0;
  padding: 10px 22px 10px 26px;
  background: #fffffff0;
  border: 1px solid #fff;
  box-shadow: 0 7px 26px #226c8e16, 0 2px 4px #226c8e09;
}
.landing .mast { position: absolute; top: 0; left: 0; right: 0 }
.wordmark, nav, nav a, .actions, .clock, :deep(.nav-action) {
  display: flex;
  align-items: center;
  justify-content: center;
}
.wordmark {
  font-size: 1.52rem;
  font-weight: 950;
  letter-spacing: -.03em;
  gap: 9px;
  line-height: 1;
  white-space: nowrap;
}
.wordmark img { transition: transform .25s var(--ease) }
nav { gap: clamp(3px,.4vw,10px) }
nav a {
  gap: 7px;
  font-weight: 800;
  padding: 9px clamp(11px,1.15vw,20px);
  border-radius: 60px;
  white-space: nowrap;
  transition: background-color .18s ease, transform .18s var(--ease);
}
nav a.current { background-color: var(--sun) }
.actions { order: 2; gap: 4px }
:deep(.nav-action) {
  width: 41px;
  height: 41px;
  border-radius: 50%;
  transition: background-color .2s ease, transform .2s var(--ease);
}
:deep(.nav-action.playing) { background: #cff6ef; color: #02696c }
.clock {
  gap: 8px;
  font-size: 1rem;
  font-weight: 900;
  border-right: 1px solid #cedfe4;
  padding-right: 17px;
  margin-right: 7px;
  font-variant-numeric: tabular-nums;
}
.clock svg { color: #ec990d; fill: var(--sun) }
.nav-action.toggle { display: none }
@media (hover:hover) and (pointer:fine) {
  nav a:not(.current):hover, :deep(.nav-action:hover) { background-color: #e6f6fb; transform: translateY(-2px) }
  .wordmark:hover img { transform: rotate(-10deg) translateY(-3px) }
}
@media (max-width: 1140px) {
  .mast { width: 94%; padding-inline: 18px; min-height: 64px; margin-top: 16px }
  .wordmark { font-size: 1.3rem; gap: 6px }
  .wordmark img { width: 42px; height: 42px }
  nav a { font-size: .94rem; gap: 5px; padding: 9px 10px }
  .clock { padding-right: 9px; margin-right: 2px; gap: 5px }
  :deep(.nav-action) { width: 36px; height: 36px }
}
@media (max-width: 990px) {
  .clock { display: none }
}
@media (max-width: 845px) {
  .nav-action.toggle { display: flex }
  .clock { display: flex }
  .mast { width: 92%; padding: 8px 14px; min-height: 58px }
  nav {
    display: none;
    position: absolute;
    top: calc(100% + 9px);
    right: 0;
    padding: 12px;
    border-radius: 24px;
    background: white;
    box-shadow: 0 8px 30px #183e5a30;
    grid-template-columns: repeat(2, minmax(112px, 1fr));
    gap: 6px;
  }
  nav.expanded { display: grid }
  nav a { padding: 13px; gap: 10px }
}
@media (max-width: 510px) {
  .clock { display: none }
  .wordmark { font-size: 1.19rem }
  .wordmark img { width: 37px; height: 37px }
  .mast { margin-top: 12px; padding: 7px 10px 7px 14px; min-height: 54px }
  .actions { gap: 1px }
}
@media (max-width: 345px) {
  .wordmark { font-size: 1rem }
  .wordmark img { width: 30px }
  :deep(.nav-action) { width: 33px }
}
</style>
