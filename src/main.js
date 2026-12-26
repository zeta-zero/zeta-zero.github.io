import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import './style.css'
import App from './App.vue'
import PlazaView from './components/views/PlazaView.vue'
import { blogArticles } from './data/islandData.js'

const routes = [
  { path: '/', component: PlazaView, meta: { title: 'Zeta 的小岛' } },
  { path: '/about', component: () => import('./components/views/HouseView.vue'), meta: { title: '关于我' } },
  { path: '/blog', component: () => import('./components/views/MuseumView.vue'), meta: { title: '岛上手记' } },
  { path: '/skills', component: () => import('./components/views/WorkshopView.vue'), meta: { title: '技能工坊' } },
  { path: '/projects', component: () => import('./components/views/CampsiteView.vue'), meta: { title: '项目营地' } },
  { path: '/relax', component: () => import('./components/views/BeachView.vue'), meta: { title: '拾贝沙滩' } },
  { path: '/relax/game2048', component: () => import('./pages/game/game2048/Game2048Component.vue'), meta: { title: '2048' } },
  { path: '/relax/life', component: () => import('./pages/game/lifesimulator/LifeSimulatorComponent.vue'), meta: { title: '人生模拟器' } },
  { path: '/relax/lifesimulator', redirect: '/relax/life' },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, saved) {
    if (saved) return saved
    if (to.path === '/skills' && from.path === '/skills') return false
    if (to.path === '/blog' && from.path === '/blog' && to.query.post === from.query.post) return false
    return { top: 0 }
  },
})

// Static hosts serve nested index files with a trailing slash.
router.beforeEach(to => {
  if (to.path.length > 1 && to.path.endsWith('/')) {
    return { path: to.path.slice(0, -1), query: to.query, hash: to.hash, replace: true }
  }
})

router.afterEach(to => {
  const article = to.path === '/blog' && blogArticles.find(a => a.slug === to.query.post)
  document.title = (article?.title || to.meta.title) + ' · Zeta Island'
})

createApp(App).use(router).mount('#app')
