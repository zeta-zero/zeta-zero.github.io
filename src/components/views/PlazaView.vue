<script setup>
import IslandScene from '../island/IslandScene.vue'
import Icon from '../island/Icon.vue'
import { blogArticles } from '../../data/islandData.js'

const featured = [
  { slug: 'z_rtos/zRTOS0', cover: 'circuits', topic: 'RTOS', title: '从零开始设计 RTOS', description: '从点亮第一颗 LED 说起，在 STM32 上一步步搭出自己的实时操作系统。' },
  { slug: 'bluetooth/BLEMesh1', cover: 'radio', topic: '蓝牙', title: 'BLE Mesh 通信协议', description: '跟着一条消息走过协议栈，看看蓝牙设备之间如何传递信息。' },
  { slug: 'piecemeal_techs/FilteringAlgorithm', cover: 'coast', topic: '算法', title: '滤波算法', description: '用位置和速度的例子，试试怎样用卡尔曼滤波从噪声中找到信号。' },
].map(item => ({ ...item, article: blogArticles.find(article => article.slug === item.slug) }))
  .filter(entry => entry.article)
</script>

<template>
  <IslandScene />
  <section class="selection wrap" aria-labelledby="notes-title">
    <header>
      <h2 id="notes-title">
        <svg class="sketch" viewBox="0 0 56 56" stroke="#153955" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">
          <g transform="rotate(-10 28 28)">
            <rect x="8" y="7" width="34" height="43" rx="5" fill="#fff"/>
            <path d="M14 6h26a3 3 0 0 1 3 3v32H14c-3 0-5 1-6 4V12a6 6 0 0 1 6-6Z" fill="#60d0c6"/>
            <path d="M16 7v33M15 46h23"/>
            <rect x="21" y="14" width="16" height="9" rx="2" fill="#fffdf1" stroke-width="2"/>
            <path d="M25 18.5h8" stroke-width="1.8"/>
          </g>
          <path d="m29 36 14-23 8 5-15 23-9 5Z" fill="#ffd04b"/>
          <path d="M29 36l7 5-9 5Z" fill="#fffce2"/>
          <path d="m43 13 1.7-3q2-2.5 5-.4l2.5 1.7q2.1 1.5.7 3.8L51 18Z" fill="#ff8b67"/>
        </svg>
        岛上手记
        <span>Island Notes</span>
      </h2>
      <router-link class="more" to="/blog">全部手记 <Icon name="arrow" :size="18" /></router-link>
    </header>
    <div class="stories">
      <router-link v-for="item in featured" :key="item.slug" class="story"
                   :to="{ path: '/blog', query: { post: item.slug } }">
        <div class="art"><img :src="'/island/' + item.cover + '.webp'" alt="" width="600" height="288" /></div>
        <div class="excerpt">
          <div class="meta">
            <span>{{ item.topic }}</span>
            <time v-if="item.article.modtime" :datetime="item.article.modtime.replaceAll('/', '-')">{{ item.article.modtime.replaceAll('/', '.') }}</time>
          </div>
          <h3>{{ item.title }}<Icon name="arrow" :size="19" /></h3>
          <p>{{ item.description }}</p>
        </div>
      </router-link>
    </div>
  </section>
</template>

<style scoped>
.selection { padding-block: clamp(19px, 2.1vw, 38px) clamp(55px,6vw,100px) }
header, h2, .meta, h3, .more { display: flex; align-items: center }
header { justify-content: space-between; margin-bottom: 24px }
h2 { gap: 12px; font-size: clamp(1.66rem,2.25vw,2.2rem); font-weight: 950; line-height: 1.3; letter-spacing: .025em }
h2 span { margin-left: 2px; color: var(--teal); font: 700 .78em/1 var(--script); transform: rotate(-4deg); letter-spacing: 0 }
.sketch { width: 1.4em; height: 1.4em }
.more { gap: 9px; font-size: .97rem; font-weight: 800; padding: 9px 0 9px 14px }
.more svg, h3 svg { transition: transform .2s var(--ease) }
.stories { display: grid; gap: clamp(20px,2vw,31px); grid-template-columns: repeat(3,minmax(0,1fr)) }
.story {
  --tag: #fff0bd;
  --text: #82510b;
  display: block;
  overflow: hidden;
  border: 1px solid #2142400f;
  border-radius: 25px;
  background: #fff;
  box-shadow: 0 4px 0 #67431408, 0 6px 24px #68542a0e;
  transition: transform .28s var(--ease), box-shadow .25s ease;
}
.story:nth-child(2) { --tag: #ddf1ff; --text: #15629b }
.story:nth-child(3) { --tag: #dff7ea; --text: #166747 }
.art { overflow: hidden; aspect-ratio: 2.02 }
.art img { width: 100%; height: 100%; object-fit: cover; object-position: 43% 50%; transition: transform .5s var(--ease) }
.excerpt { padding: 20px 22px 24px }
.meta { gap: 12px; font-size: .84rem; font-weight: 800; color: var(--muted) }
.meta span { background: var(--tag); color: var(--text); padding: 3px 12px; border-radius: 30px }
h3 { font-size: clamp(1.15rem,1.48vw,1.46rem); line-height: 1.45; font-weight: 900; margin: 13px 0 8px; justify-content: space-between; gap: 5px }
h3 svg { flex-shrink: 0; transform: rotate(-40deg) }
.excerpt p { color: var(--muted); font-size: .95rem; line-height: 1.8 }
@media (hover:hover) and (pointer:fine) {
  .story:hover { transform: translateY(-6px); box-shadow: 0 6px 0 #67431405, 0 15px 32px #68542a1c }
  .story:hover img { transform: scale(1.055) }
  .more:hover, .story:hover h3 { color: var(--teal) }
  .more:hover svg, .story:hover h3 svg { transform: translateX(3px) }
}
@media (max-width: 940px) {
  .stories { gap: 14px }
  .excerpt { padding: 16px }
  h3 svg { display: none }
}
@media (max-width: 760px) {
  .stories { grid-template-columns: 1fr; gap: 22px }
  .story { border-radius: 21px }
  .art { aspect-ratio: 2.35 }
  .excerpt { padding: 18px 20px 22px }
  h3 { margin-top: 10px; font-size: 1.32rem }
  h3 svg { display: block }
  header { margin-bottom: 18px }
  h2 { gap: 8px; font-size: 1.45rem }
  .more { font-size: .86rem; gap: 6px }
}
@media (max-width: 415px) {
  h2 span { display: none }
}
</style>
