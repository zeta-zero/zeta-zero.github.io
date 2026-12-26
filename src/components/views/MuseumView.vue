<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { posts, sections, seriesPosts } from '../reading/library.js'
import Notebook from '../reading/Notebook.vue'

const BlogExhibit = defineAsyncComponent(() => import('../shared/BlogExhibit.vue'))
const route = useRoute()
const router = useRouter()
const current = computed(() => posts.find(post => post.slug === route.query.post))
const active = computed(() => sections.find(item => item.id === route.query.series))
const introductions = {
  ble: '从读懂一条广播开始，连接开发板，最后用 Mesh 点亮一盏灯。',
  techs: '从按键消抖到网络通信，把开发板上遇到的问题拆开来试。',
}
const search = computed({
  get: () => typeof route.query.q === 'string' ? route.query.q : '',
  set: q => router.replace({ path: '/blog', query: { ...route.query, q: q || undefined } }),
})
const listLink = computed(() => ({
  path: '/blog',
  query: { series: active.value?.id, q: search.value || undefined },
}))
const matches = computed(() => {
  const term = search.value.trim().toLowerCase()
  const scope = active.value ? seriesPosts(active.value.id) : posts
  const list = scope.filter(post => !term || post.searchable.includes(term))
  if (term) list.sort((a, b) =>
    Number(b.title.toLowerCase().includes(term)) - Number(a.title.toLowerCase().includes(term)))
  return list
})
function postLink(slug) {
  return { path: '/blog', query: { ...listLink.value.query, post: slug } }
}
function shuffle() {
  const i = Math.floor(Math.random() * matches.value.length)
  router.push(postLink(matches.value[i].slug))
}
</script>

<template>
  <div class="page wrap">
    <template v-if="route.query.post">
      <router-link class="return" :to="listLink">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 12H4l7-7m-7 7 7 7"/></svg>
        返回手记列表
      </router-link>
      <BlogExhibit v-if="current" :key="current.slug" :article="current" />
      <div v-else class="blank">
        <Notebook series="others" />
        <h1>没有找到这篇手记</h1>
        <p>链接可能已失效，去列表里找找吧。</p>
        <router-link class="button" to="/blog">浏览全部手记</router-link>
      </div>
    </template>
    <template v-else>
      <header class="heading">
        <div>
          <h1 class="page-title">
            岛上手记
            <svg viewBox="0 0 41 51" aria-hidden="true" fill="none">
              <path d="M4 22q2-9 7-17m3 23 16-12M19 36q8-2 17-2" stroke="#ffb634" stroke-linecap="round" stroke-width="6"/>
            </svg>
          </h1>
          <p>{{ introductions[active?.id] || '从点亮第一颗 LED，到自己写一个 RTOS。' }}</p>
        </div>
        <div class="tools">
          <label class="find">
            <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">
              <circle cx="10" cy="10" r="7.5" /><path d="m16 16 5 5"/>
            </svg>
            <input v-model="search" type="search" aria-label="搜索标题和正文" placeholder="搜索标题和正文" />
          </label>
          <button class="button" type="button" :disabled="!matches.length" @click="shuffle">
            <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">
              <g transform="rotate(-12 12 12)">
                <rect x="3" y="3" width="18" height="18" rx="4.5" />
                <path d="M8 8h.2M12 12h.2M16 16h.2" stroke-width="3.5" />
              </g>
            </svg>
            随机一篇
          </button>
        </div>
      </header>

      <nav class="categories" aria-label="手记分类">
        <router-link v-for="item in [{ id: undefined, label: '全部', count: posts.length }, ...sections]"
          :key="item.id || 'all'" :class="{ selected: active?.id === item.id }"
          :aria-current="active?.id === item.id ? 'true' : 'false'"
          :to="{ path: '/blog', query: { series: item.id, q: search || undefined } }">
          {{ item.label }} <span>{{ item.count }}</span>
        </router-link>
      </nav>

      <p class="result" role="status" v-if="search.trim()">找到 {{ matches.length }} 篇相关手记</p>
      <div v-if="matches.length" class="shelf">
        <router-link v-for="post in matches" :key="post.slug" class="entry" :to="postLink(post.slug)">
          <Notebook class="cover" :series="post.series" />
          <div class="text">
            <div class="meta">{{ post.label }}
              <time v-if="post.date" :datetime="post.date">{{ post.date.replaceAll('-', '.') }}</time>
            </div>
            <h2>{{ post.title }}</h2>
            <p v-if="active && post.summary">{{ post.summary }}</p>
          </div>
          <svg class="arrow" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M4 12h16l-7-7m7 7-7 7"/>
          </svg>
        </router-link>
      </div>
      <div v-else class="blank">
        <Notebook series="ble" />
        <h2>没找到匹配的手记</h2>
        <p>试试更短的关键词，或换个分类找找。</p>
        <router-link class="button" to="/blog">清除筛选</router-link>
      </div>
    </template>
  </div>
</template>

<style scoped>
.heading, .tools, .find, .categories, .entry, .meta, .return { display: flex; align-items: center }
.heading { justify-content: space-between; flex-wrap: wrap; gap: 22px }
.heading h1 { position: relative; display: block; width: fit-content; margin: 0 }
.heading h1 svg { position: absolute; width: .86em; height: 1em; top: -.16em; left: calc(100% + .08em) }
.heading p { color: var(--muted); margin-top: 10px; line-height: 1.7 }
.tools { gap: 12px; min-width: 0 }
.tools .button { white-space: nowrap; flex: none; min-height: 46px; gap: 8px }
.tools .button:disabled { opacity: .5; cursor: default }
:is(.tools,.entry,.return) svg:not(.cover) { stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 2.2; fill: none; flex: none }
.find {
  width: clamp(230px, 23vw, 310px); min-width: 0; color: var(--muted); gap: 10px;
  padding: 0 18px; background: white; border: 1px solid #d7e7e8; border-radius: 32px;
  box-shadow: 0 3px 10px #16395506;
}
.find:focus-within { border-color: var(--teal); box-shadow: 0 0 0 4px #078c9115 }
input {
  outline: none; border: none; background: transparent; padding: 0;
  font: inherit; font-size: 1rem; color: var(--ink); width: 100%; min-width: 0; height: 46px;
}
input::placeholder { color: var(--muted); font-size: .9rem }
.categories { gap: 6px; flex-wrap: wrap; margin: 28px 0 26px; font-size: .97rem; font-weight: 700 }
.categories a {
  padding: 10px 16px; border-radius: 24px; text-decoration: none; color: var(--ink);
  transition: background-color .18s ease;
}
.categories .selected { color: white; background-color: #087d83 }
.categories span { margin-left: 3px; font-size: .86em; opacity: .8; font-family: var(--display) }
.result { font-size: .92rem; margin-bottom: 14px; color: var(--muted) }
.shelf { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 22px }
.entry {
  gap: clamp(12px, 1.4vw, 22px); background: white; border: 1px solid #e2edec; border-radius: 24px;
  padding: clamp(18px, 2vw, 28px); box-shadow: 0 5px 0 #244d6307, 0 9px 24px #244d6305;
  color: var(--ink); text-decoration: none;
  transition: transform .25s cubic-bezier(.22,1,.36,1);
}
.cover {
  width: clamp(56px, 5vw, 76px); flex: none;
  transition: transform .32s cubic-bezier(.25,1.55,.55,1);
}
.arrow { margin-left: auto; color: var(--teal); transition: transform .25s cubic-bezier(.22,1,.36,1) }
.meta { color: #087d83; font-size: .84rem; line-height: 1.5; font-weight: 700; gap: 10px }
.meta time { color: var(--muted); font-family: var(--display); font-weight: 600; letter-spacing: .01em }
.meta time::before { content: '·'; margin-right: 10px }
.entry h2 { font: 800 clamp(1.02rem, 1.35vw, 1.2rem)/1.42 var(--display); margin-top: 6px; overflow-wrap: anywhere }
.entry p { margin-top: 8px; font-size: .89rem; line-height: 1.65; color: var(--muted); overflow-wrap: anywhere }
.return { width: fit-content; gap: 8px; margin-bottom: 22px; color: #087d83; font-weight: 700; text-decoration: none }
.blank { text-align: center; padding: 54px 8px }
.blank svg { width: 76px; margin: 0 auto 8px }
.blank p { color: var(--muted); margin: 10px 0 24px }
@media (hover:hover) and (pointer:fine) {
  .entry:hover { transform: translateY(-3px); border-color: #a4d6d7 }
  .entry:hover .cover { transform: rotate(11deg) scale(1.08) }
  .entry:hover .arrow { transform: translateX(4px) }
  .categories a:not(.selected):hover { background-color: #d5f4ef }
  .tools .button:hover:not(:disabled) svg { transform: rotate(36deg) }
  .tools .button svg { transition: transform .3s cubic-bezier(.22,1,.36,1) }
  .return:hover { text-decoration: underline; text-underline-offset: .28em }
}
@media (max-width: 860px) {
  .shelf { grid-template-columns: 1fr; gap: 14px }
  .categories { margin: 20px 0; gap: 4px }
  .categories a { padding: 8px 12px; font-size: .91rem }
}
@media (max-width: 680px) {
  .tools { width: 100%; gap: 8px }
  .tools .button { padding-inline: 14px; font-size: .9rem; gap: 5px }
  .find { width: auto; flex: 1; padding: 0 12px; gap: 6px }
  .entry { border-radius: 19px; padding: 17px 14px; gap: 11px }
  .cover { width: 48px }
  .arrow { width: 18px }
  .meta { font-size: .79rem }
  .entry h2 { margin-top: 4px }
}
@media (max-width: 370px) { .tools .button svg { display: none } }
@media (prefers-reduced-motion: reduce) {
  .entry, .cover, .arrow, .tools .button svg { transition: none; transform: none !important }
}
</style>
