<script setup>
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import Icon from './Icon.vue'
import PostOffice from './PostOffice.vue'
import { useIslandClock } from './useIslandClock.js'
import { blogArticles } from '../../data/islandData.js'

const router = useRouter()
const { localNight, startOfPeriod } = useIslandClock()
const night = ref(localNight.value)
// A manual change lasts until the next sunrise/sunset or leaving the island.
watch(startOfPeriod, () => { night.value = localNight.value })
const scene = ref(null)
const scenery = ref(null)
const mail = ref(null)
const visible = ref(true)
let observer
let flight
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
onMounted(() => {
  observer = new IntersectionObserver(([entry]) => { visible.value = entry.isIntersecting })
  observer.observe(scene.value)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  clearTimeout(flight)
})

function wander(event) {
  const article = blogArticles[Math.floor(Math.random() * blogArticles.length)]
  const destinations = [
    { path: '/blog', query: { post: article.slug } },
    '/relax', '/skills', '/projects', '/about', '/relax/game2048',
  ]
  const target = destinations[Math.floor(Math.random() * destinations.length)]
  clearTimeout(flight)
  if (!event.detail || reduced()) return router.push(target)
  event.currentTarget.querySelector('svg').animate(
    [{ transform: 'rotate(0)' }, { transform: 'translateY(-9px) rotate(200deg)' }, { transform: 'rotate(360deg)' }],
    { duration: 360, easing: 'ease-out' },
  )
  flight = setTimeout(() => router.push(target), 375)
}

// Clicking the open sky folds a plane. On the water, leave a ripple.
function play(event) {
  if (event.target.closest('button, a') || reduced()) return
  const box = scenery.value.getBoundingClientRect()
  const x = event.clientX - box.left
  const y = event.clientY - box.top
  const water = y > box.height * .8
  const prop = scenery.value.querySelector(water ? '.splash' : '.plane').cloneNode(true)
  prop.style.left = x + 'px'
  prop.style.top = y + 'px'
  prop.style.display = 'block'
  scenery.value.appendChild(prop)
  const flip = x < box.width * .6 ? 1 : -1
  const turn = 'scaleX(' + flip + ')'
  const frames = water ? [
    { transform: 'scale(.25)', opacity: 1 },
    { transform: 'scale(2.2)', opacity: 0 },
  ] : [
    { transform: turn + ' rotate(-10deg) scale(.45)', opacity: 0 },
    { transform: turn + ' translate(30px, -25px)', opacity: 1, offset: .15 },
    { transform: turn + ' translate(115px, -84px) rotate(25deg)', opacity: 1, offset: .5 },
    { transform: turn + ' translate(210px,-80px) rotate(43deg)', opacity: .95, offset: .75 },
    { transform: turn + ' translate(310px,-108px) scale(.5)', opacity: 0 },
  ]
  const animation = prop.animate(frames, { duration: water ? 800 : 1580, easing: 'ease-out' })
  animation.onfinish = () => prop.remove()
}
</script>

<template>
  <section ref="scene" class="scene" :class="{ night, paused: !visible }" aria-label="Zeta 的海岛" @click="play">
    <div ref="scenery" class="scenery">
      <div class="landscape">
        <img class="panorama daylight" src="/island/day.webp" alt="阳光下的小岛，红白灯塔旁有一座小屋，帆船停在木栈桥边。" :aria-hidden="night" :fetchpriority="night ? 'low' : 'high'" width="1983" height="793" />
        <img class="panorama evening" src="/island/night.webp" alt="星空下的灯塔照向弯月，岛上亮起了温暖的灯光。" :aria-hidden="!night" :fetchpriority="night ? 'high' : 'low'" width="1983" height="793" />
      </div>
      <i v-for="(x,i) in [8, 19, 27, 38, 47, 55, 64, 76, 84, 93]" :key="x" class="glint" aria-hidden="true"
         :style="{ left: x+'%', top: (83 + i*7%10)+'%', animationDelay: (-i*.57)+'s' }" />
      <svg class="plane" viewBox="0 0 54 48" fill="white" aria-hidden="true">
        <path d="M2 19 52 2 37 42 24 31 15 39 14 26Z" stroke="#4183ac" stroke-width="1.7" stroke-linejoin="round"/>
        <path d="M14 26 52 2 20 29 15 39Z" fill="#92cbe4"/><path d="m20 29-5 10 9-8Z" fill="#388ab4"/>
      </svg>
      <div class="splash" aria-hidden="true" />
    </div>
    <div class="welcome wrap">
      <p class="handwriting">
        <svg viewBox="0 0 33 40" fill="none" aria-hidden="true">
          <path d="M27 16 22 3M16 23 5 14m9 18L3 31" stroke="currentColor" stroke-width="4.7" stroke-linecap="round"/>
        </svg>
        Hello, world!
      </p>
      <h1>你好，我是 <span>Zeta<svg class="swash" viewBox="0 0 205 23" aria-hidden="true">
        <path d="M4 17Q83-4 197 10Q164 9 127 16" fill="none" stroke="#ffc331" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      </svg></span>
        <button class="sun-doodle" :aria-label="night ? '迎接阳光' : '点亮灯塔，看看夜景'" @click="night = !night">
          <svg v-if="!night" viewBox="0 0 80 80" fill="none" stroke-linecap="round" aria-hidden="true">
            <path d="M42 18Q63 18 63 40T40 62Q16 61 18 39T42 18" fill="#ffda48" stroke="#ffb317" stroke-width="3.5"/>
            <path d="M39 4 40 11M15 13l6 6M4 39l7-1m1 26 7-7m20 19v-7m26-6-5-5m15-19-6 1m-4-27-5 6" stroke="#ffa91a" stroke-width="4.8"/>
            <path d="M33 35v3m15-3v3m-13 8q5 6 11 0" stroke="#5b4625" stroke-width="3.3"/>
            <path d="M26 43h3m23 0h3" stroke="#ff9565" stroke-width="4"/>
          </svg>
          <svg v-else viewBox="0 0 80 80" aria-hidden="true" fill="currentColor">
            <path d="M28 25Q30 48 47 50Q31 54 28 72Q25 54 10 50Q25 46 28 25Z" />
            <path d="M56 44Q57 54 66 56Q57 58 56 67Q55 58 46 56Q55 54 56 44Z" />
          </svg>
        </button>
      </h1>
      <p class="intro">一名嵌入式开发者，<wbr>在小岛上记录技术与生活。</p>
      <div class="choices">
        <router-link to="/blog" class="button"><Icon name="book" />阅读手记<Icon name="arrow" :size="18" /></router-link>
        <button class="button secondary" @click="wander"><Icon name="dice" />随便逛逛</button>
      </div>
    </div>
    <div class="map">
      <button class="beacon" :aria-pressed="night" aria-label="灯塔夜景" @click="night = !night">
        <span class="light"></span>
        <span class="callout"><Icon :name="night ? 'sun' : 'moon'" :size="16" />{{ night ? '迎接日出' : '点亮灯塔' }}</span>
      </button>
      <router-link class="hut" to="/about" aria-label="进入小屋，关于我"><span class="callout">关于我</span></router-link>
      <router-link class="boat" to="/relax" aria-label="坐帆船去拾贝沙滩"><span class="callout">去捡贝壳</span></router-link>
      <button class="postman" aria-label="收取海鸥明信片" @click="mail.open(night)">
        <img src="/island/gull.svg" alt=""/>
        <svg viewBox="0 0 36 28" class="letter" stroke="#18405a" stroke-width="2.5" aria-hidden="true">
          <rect x="2" y="2" width="32" height="24" rx="3.5" fill="#fff6dd"/>
          <path d="m3 4 15 12L33 4" fill="none"/>
          <circle cx="18" cy="15" r="4" stroke="none" fill="#fa6c46"/>
        </svg>
        <span class="callout">收明信片</span>
      </button>
    </div>
    <svg class="breaker" viewBox="0 0 1440 62" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 20Q130 48 320 27T670 26T1030 23T1440 19V62H0Z" fill="#fff" opacity=".56"/>
      <path d="M0 34C174 69 301 11 486 26S758 56 952 35 1217 13 1440 39V62H0Z" fill="var(--paper)"/>
    </svg>
  </section>
  <PostOffice ref="mail" />
</template>

<style scoped>
.scene {
  --height: clamp(532px,46vw,890px);
  --art-height: calc(var(--height) - 55px);
  --art-width: 100%;
  --sky: linear-gradient(110deg, #a6e4fa 3%, #9be2ff 27%, #39cbf7 64%, #26c3f8);
  position: relative;
  isolation: isolate;
  height: var(--height);
  overflow: hidden;
  background: var(--sky);
}
.scene::before {
  content: "";
  position: absolute;
  inset: 0;
  background: #030e3b;
  opacity: 0;
  transition: opacity .65s ease;
}
.night::before, .night .evening { opacity: 1 }
.scenery, .map { position: absolute; height: var(--art-height); width: var(--art-width); right: 0; bottom: 0 }
.landscape { position: absolute; inset: 0; mask-image: linear-gradient(transparent, #000 12%) }
.panorama {
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
  pointer-events: none;
  transition: opacity .75s ease;
}
.evening, .night .daylight { opacity: 0 }
.welcome {
  position: relative;
  top: 50%;
  transform: translateY(-47%);
  pointer-events: none;
  width: min(82%, 1180px);
  color: #123855;
  transition: color .35s ease;
}
.handwriting {
  display: flex;
  align-items: center;
  gap: .23em;
  font: 700 clamp(29px,2.65vw,48px)/1 var(--script);
  width: fit-content;
  color: #087c83;
  transform: rotate(-5deg);
  margin: 0 0 .48em -.32em;
}
.handwriting svg { width: .83em; color: #ffaf12 }
h1 {
  display: flex;
  align-items: baseline;
  width: fit-content;
  font-family: var(--display);
  font-size: clamp(48px,5vw,89px);
  line-height: 1.2;
  font-weight: 1000;
  letter-spacing: -.03em;
  position: relative;
  white-space: nowrap;
  -webkit-text-stroke: .009em;
}
h1 span { position: relative; font-size: 1.18em; font-weight: 930; line-height: 1; letter-spacing: -.03em; margin-left: .17em; -webkit-text-stroke: 0 }
.swash { width: 105%; left: 0; position: absolute; bottom: -.13em }
.sun-doodle {
  position: absolute;
  right: -1.18em;
  top: -.46em;
  width: 1.02em;
  height: 1.02em;
  pointer-events: auto;
  color: #ffcf47;
  transform: rotate(12deg);
  transition: transform .34s var(--ease);
  line-height: 1;
}
.sun-doodle svg { width: 100%; height: 100% }
.intro { font-size: clamp(16px,1.37vw,23px); font-weight: 500; margin: clamp(20px,1.7vw,30px) 0 clamp(29px,2.4vw,43px); letter-spacing: .04em }
.night .welcome { color: white }
.night .handwriting { color: #93e7ff }
.choices { display: flex; gap: 17px }
.choices .button { pointer-events: auto; font-size: clamp(1rem,1.2vw,1.22rem); padding: .85em 1.54em }
.map { pointer-events: none }
.map > * { position: absolute; display: block; pointer-events: auto; min-width: 44px; min-height: 44px; border-radius: 40% }
.beacon { left: 72.5%; top: 19%; width: 7.4%; height: 40% }
.light {
  position: absolute;
  inset: 16% 23% auto;
  height: 13%;
  border-radius: 50%;
  background: #ffe37e77;
  box-shadow: 0 0 20px 6px #ffd6367a;
  opacity: 0;
  transition: opacity .2s ease;
}
.boat { left: 40.2%; top: 65%; width: 7%; height: 19% }
.hut { left: 79%; top: 49%; width: 12%; height: 21% }
.postman { left: 54%; bottom: 22%; width: clamp(50px,4.6%,85px); transform: translateX(-50%) }
.postman img { width: 100%; display: block; transform: scaleX(-1); transition: transform .2s var(--ease); filter: drop-shadow(0 3px 1px #6a532333) }
.letter {
  position: absolute;
  width: 41%;
  right: 92%;
  top: 44%;
  transform: rotate(-18deg);
  transform-origin: top right;
  transition: transform .2s var(--ease);
}
.callout {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  position: absolute;
  left: 50%;
  bottom: calc(100% + 9px);
  padding: 7px 14px;
  background: #fffefb;
  border-radius: 30px;
  white-space: nowrap;
  color: var(--ink);
  font-weight: 800;
  font-size: clamp(13px,.96vw,17px);
  box-shadow: 0 4px 12px #1a537326;
  opacity: 0;
  pointer-events: none;
  transform: translate(-50%,6px);
  transition: transform .2s var(--ease), opacity .15s ease;
}
.callout::after {
  content: '';
  position: absolute;
  width: 11px;
  height: 11px;
  background: inherit;
  border-radius: 2px;
  transform: rotate(45deg);
  left: calc(50% - 5px);
  bottom: -4px;
}
.beacon .callout {
  bottom: auto;
  left: auto;
  right: 100%;
  top: 22%;
  transform: translateY(-50%);
  opacity: 1;
  pointer-events: auto;
}
.beacon .callout svg { fill: var(--sun) }
.beacon .callout::after { top: calc(50% - 5px); right: -4px; bottom: auto; left: auto }
.map > *:focus-visible .callout { opacity: 1; transform: translate(-50%,0) }
.map .beacon:focus-visible .callout { transform: translateY(-50%) }
.breaker { position: absolute; bottom: -1px; left: 0; width: 100%; height: 8.2%; pointer-events: none }
.glint {
  position: absolute;
  background: white;
  width: 13px;
  height: 17px;
  clip-path: polygon(50% 0,64% 40%,100% 50%,64% 60%,50% 100%,36% 60%,0 50%,36% 40%);
  animation: shine 3.25s ease-in-out infinite;
}
.paused .glint { animation-play-state: paused }
@keyframes shine {
  0%, 43%, 100% { opacity: 0; transform: scale(.4) }
  67% { opacity: 1; transform: scale(1.14) }
}
.plane, .splash { display: none; position: absolute; pointer-events: none }
.plane { width: 48px; margin: -24px; filter: drop-shadow(2px 3px 4px #507fb12b) }
.splash { width: 70px; height: 17px; margin: -8px -35px; border: 3px solid white; border-radius: 50% }
@media (hover:hover) and (pointer:fine) {
  .map > *:hover .callout { opacity: 1; transform: translate(-50%,0) }
  .map .beacon:hover .callout { transform: translate(-4px,-50%); background: #fff3bd }
  .beacon:hover .light { opacity: 1 }
  .postman:hover img { transform: scaleX(-1) rotate(7deg) translateY(-4px) }
  .postman:hover .letter { transform: translateY(-7px) rotate(-6deg) }
  .sun-doodle:hover { transform: rotate(33deg) scale(1.12) }
}
@media (min-width: 1440px) {
  .welcome { width: 82% }
}
@media (max-width: 1100px) {
  .welcome { width: 86% }
}
@media (max-width: 960px) {
  .scene { --height: 490px; --art-height: 390px }
  .welcome { width: 89% }
  h1 { font-size: 5.1vw }
  .intro { font-size: 1.78vw; letter-spacing: .015em }
  .choices { gap: 12px }
  .choices .button { font-size: .93rem; padding-inline: 1.28em }
}
@media (max-width: 760px) {
  .scene {
    --art-width: min(162vw, 1040px);
    --art-height: clamp(240px,67.6vw,416px);
    --height: calc(var(--art-height) + 324px);
    --sky: linear-gradient(166deg, #9de2ff, #c1ebff 37%, #82ddff 61%, #58cdf6);
  }
  .landscape { mask-image: linear-gradient(transparent, #000 28%) }
  .welcome { top: 104px; width: 100%; transform: none; text-align: center }
  .handwriting { margin: 0 auto 12px; font-size: 27px }
  h1 { margin: auto; transform: translateX(-.25em); font-size: clamp(32px,9.5vw,51px) }
  .sun-doodle { right: -1.06em; width: .95em; top: -.36em }
  .intro { max-width: none; margin: 18px auto 23px; font-size: clamp(13px, 3.7vw, 17px) }
  .choices { justify-content: center }
  .choices .button { min-height: 45px; font-size: .92rem; padding-inline: 1.35em }
  .breaker { height: 6% }
  .postman { width: 44px }
  .callout { font-size: 12px; padding: 6px 10px }
  .boat { left: 41% }
  .glint { width: 9px; height: 13px }
}
@media (min-width: 520px) and (max-width: 760px) {
  .scene { --height: calc(var(--art-height) + 361px) }
}
@media (max-width: 375px) {
  .scene { --height: calc(var(--art-height) + 301px) }
  .welcome { top: 92px }
  .choices .button { padding-inline: 1.12em; font-size: .85rem }
  .intro { letter-spacing: 0 }
}
</style>
