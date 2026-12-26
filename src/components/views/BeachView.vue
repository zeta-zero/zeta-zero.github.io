<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import BeachShell from '../beach/BeachShell.vue'

const shells = [
  { name: '桃桃扇贝', note: '一把粉红小扇子，扇出来的风有蜜桃味。' },
  { name: '薄荷海螺', note: '把它贴近耳朵，听见了远方的汽笛。' },
  { name: '芋泥塔螺', note: '海底的小小灯塔，螺旋楼梯通往哪里？' },
  { name: '橘子宝螺', note: '橘子糖似的斑点，在太阳下闪闪发光。' },
  { name: '蓝纹鹦鹉螺', note: '小小的漩涡里，藏着一整片海。' },
  { name: '金色珍珠贝', note: '稀有！退潮时才能看见的海上小月亮。' },
]
const key = 'zeta.beach.album.v1'
function readAlbum() {
  let stored
  try { stored = JSON.parse(localStorage.getItem(key)) } catch { /* Private browsing */ }
  return shells.map((_, i) => Number.isSafeInteger(stored?.[i]) && stored[i] > 0 ? stored[i] : 0)
}

const album = ref(readAlbum())
const found = computed(() => album.value.filter(Boolean).length)
const selected = ref(null)
const message = ref('')
const wave = ref(null)
const washing = ref(false)
const pointer = ref(false)
let tide
let dryTides = 0

// 新一波必有没见过的普通贝壳，珍珠贝最迟在第三波出现。
function newSpots() {
  const pool = [0, 1, 2, 3, 4]
  const pull = list => list.splice(Math.floor(Math.random() * list.length), 1)[0]
  const missing = pool.filter(i => !album.value[i])
  const deck = [missing.length ? pull(missing) : pull([...pool])]
  pool.splice(pool.indexOf(deck[0]), 1)
  while (deck.length < 4) deck.push(pull(pool))
  const pearl = dryTides >= 2 || Math.random() < .18
  dryTides = pearl ? 0 : dryTides + 1
  deck.push(pearl ? 5 : pull([...deck]), pull([...deck]))
  return Array.from({ length: 6 }, () => ({ kind: pull(deck), dug: false }))
}

const spots = ref(newSpots())
const cleared = computed(() => spots.value.every(s => s.dug))

function inspect(kind) {
  selected.value = kind
  message.value = shells[kind].note
}

function dig(spot, event) {
  if (washing.value) return
  inspect(spot.kind)
  if (spot.dug) return
  pointer.value = event.detail > 0
  spot.dug = true
  album.value[spot.kind]++
  if (found.value === shells.length && album.value[spot.kind] === 1) {
    message.value = '六种贝壳集齐啦！你找到了这片海的全部宝藏。'
  } else if (cleared.value) {
    message.value = '这片沙滩找遍啦，点「再来一浪」继续寻宝。'
  }
  try { localStorage.setItem(key, JSON.stringify(album.value)) } catch { /* Keep playing in memory */ }
}

async function nextTide(event) {
  if (washing.value) return
  washing.value = true
  const animate = event.detail > 0 && wave.value.animate &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  try {
    if (animate) {
      tide = wave.value.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(83%)' }],
        { duration: 400, easing: 'cubic-bezier(.35,0,.25,1)', fill: 'forwards' })
      await tide.finished
    }
    spots.value = newSpots()
    selected.value = null
    if (animate) {
      tide.reverse()
      await tide.finished
    }
  } catch (error) {
    if (error.name !== 'AbortError') throw error
  } finally {
    tide?.cancel()
    washing.value = false
  }
}
onBeforeUnmount(() => tide?.cancel())
</script>

<template>
  <div class="wrap page shore">
    <h1 class="page-title">
      拾贝沙滩
      <svg viewBox="0 0 41 51" aria-hidden="true" fill="none">
        <path d="M4 22q2-9 7-17m3 23 16-12M19 36q8-2 17-2" stroke="#ffb634" stroke-linecap="round" stroke-width="6"/>
      </svg>
    </h1>
    <p class="intro">点开闪光的小沙丘，看看潮水留下了什么。</p>
    <div class="beach-layout">
      <section class="play-area" aria-label="赶海寻宝">
        <div class="scene" :class="{ pointer }">
          <div ref="wave" class="wave" :class="{ washing }"></div>
          <button class="tide-toggle" :aria-disabled="washing" @click="nextTide">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" aria-hidden="true">
              <path d="M2 15q4 0 6-6c3-9 14-6 13 1-2-3-7-2-6 2q1 4 7 3M2 19q2 2 5 0t5 0 5 0 5 0"/>
            </svg>
            再来一浪
          </button>
          <svg class="starfish" viewBox="0 0 96 92" aria-hidden="true">
            <path fill="#ff8761" stroke="#d86532" stroke-width="3"
                  d="M44 8Q50-2 54 12L59 33L82 36Q95 37 84 46L64 57L68 80Q69 93 59 83L45 69L24 81Q12 89 16 74L25 54L9 40Q0 31 13 31L34 33Z"/>
            <path fill="none" stroke="#ffcd8b" stroke-width="5" stroke-dasharray="1 8" stroke-linecap="round"
                  d="M48 18L46 42M18 38L36 43M26 71L38 55M60 72L54 56M75 42L57 46"/>
            <circle cx="46" cy="51" r="4" fill="#ffdc98"/>
          </svg>
          <button v-for="(spot, index) in spots" :key="index" class="spot"
                  :class="{ dug: spot.dug }" :aria-disabled="washing"
                  :aria-label="spot.dug ? shells[spot.kind].name : '挖开第 ' + (index + 1) + ' 个沙丘'"
                  @click="dig(spot, $event)">
            <BeachShell :kind="spot.kind" class="treasure"/>
            <svg v-if="!spot.dug" class="mound" viewBox="0 0 128 92" aria-hidden="true">
              <path fill="#dc9b53" opacity=".64" d="M7 69Q44 57 119 67Q121 79 72 78T7 69"/>
              <path fill="#f8be5e" stroke="#d79542" stroke-width="2.6" d="M6 66Q19 64 25 54T43 44Q60 23 84 43Q99 44 104 56Q107 62 120 64Q127 70 105 71Q73 67 47 74Q3 76 6 66Z"/>
              <path fill="#ffdc82" d="M16 64Q24 61 32 51L44 46Q63 28 84 45Q72 47 66 57Q58 62 43 60Q29 61 16 64"/>
              <path d="M28 56L36 50L45 49Q53 38 67 39" fill="none" stroke="#ffefb8" stroke-width="4" stroke-linecap="round"/>
              <path d="M36 66h4M81 55h3M92 62h.5M60 54h.5M12 79h2M112 80h6" stroke="#d89243" stroke-width="4" stroke-linecap="round"/>
              <path class="shine" d="M93 5Q94 21 106 22Q94 23 93 39Q92 23 80 22Q92 21 93 5Z" fill="#fffdf4" stroke="#e8a224" stroke-width="2"/>
              <path d="M111 29L113 35L119 37L113 39L111 45L109 39L103 37L109 35Z" fill="white"/>
            </svg>
          </button>
        </div>
        <div class="report" role="status">
          <template v-if="selected !== null">
            <BeachShell :kind="selected"/>
            <div><strong>{{ shells[selected].name }}</strong><p>{{ message }}</p></div>
          </template>
          <template v-else-if="found === shells.length">
            <BeachShell :kind="5"/>
            <div><strong>贝壳图鉴已集齐</strong><p>点一点图鉴里的贝壳，看看每一枚的小故事。</p></div>
          </template>
          <template v-else>
            <BeachShell :kind="5"/>
            <div><strong>{{ album[5] ? '收集六种贝壳' : '寻找金色珍珠贝' }}</strong><p>涨潮后，再来沙滩找找看。</p></div>
          </template>
        </div>
      </section>

      <aside class="sidebar">
        <section class="album">
          <h2>贝壳图鉴 <span>{{ found }} / {{ shells.length }}</span></h2>
          <div class="slots">
            <button v-for="(shell, i) in shells" :key="i" :disabled="!album[i]"
                    :class="{ chosen: selected === i }" @click="inspect(i)">
              <BeachShell :kind="i"/>
              <span>{{ album[i] ? shell.name : '未发现' }}</span>
              <small v-if="album[i]">×{{ album[i] }}</small>
            </button>
          </div>
        </section>
        <RouterLink to="/relax/game2048" class="game-link">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <g transform="rotate(-14 34 65)">
              <rect x="10" y="24" width="56" height="58" rx="13" fill="#e2a529"/>
              <rect x="10" y="20" width="56" height="56" rx="13" fill="#ffd555"/>
              <path d="M20 33q0-4 5-4h13" fill="none" stroke="#fff4bd" stroke-width="4" stroke-linecap="round"/>
            </g>
            <g transform="rotate(11 66 58)">
              <rect x="30" y="31" width="61" height="63" rx="15" fill="#e46e51"/>
              <rect x="30" y="26" width="61" height="61" rx="15" fill="#ff936a"/>
              <path d="M39 40q0-5 6-5h10" fill="none" stroke="#ffd2a4" stroke-width="4" stroke-linecap="round"/>
              <text x="60" y="69" font-weight="900" fill="#fff" font-size="34" text-anchor="middle">8</text>
            </g>
          </svg>
          <div><h2>2048</h2><p>来一局数字合并</p></div>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12H19M12 5L19 12L12 19"/></svg>
        </RouterLink>
        <RouterLink to="/relax/life" class="game-link life-link">
          <img src="/island/life.webp" alt="" width="68" height="68"/>
          <div><h2>人生模拟器</h2><p>抽三张卡，重选人生</p></div>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12H19M12 5L19 12L12 19"/></svg>
        </RouterLink>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.page-title { position: relative; display: block; width: fit-content; margin: 0; }
.page-title svg { position: absolute; width: .86em; height: 1em; top: -.16em; left: calc(100% + .08em); }
.intro { margin: 10px 0 clamp(24px, 3vw, 36px); color: var(--muted); line-height: 1.7; }
.beach-layout { display: grid; grid-template-columns: minmax(0, 2.12fr) minmax(326px, 1fr); gap: 24px; }
.play-area, .album, .game-link {
  border-radius: 28px;
  background: white;
  border: 1px solid #dfebe9;
  box-shadow: 0 8px 24px #2868720a, 0 3px 0 #d7eae956;
}
.play-area { overflow: hidden; display: flex; flex-direction: column; }
.scene {
  position: relative;
  overflow: hidden;
  background: #ffe596 url('../beach/sand.svg') 0 0 / 100% 100%;
  min-height: 325px;
  aspect-ratio: 800/440;
  width: 100%;
  flex: 1 0 auto;
}
.wave { position: absolute; inset: 0; background: url('../beach/wave.svg') 0 0 / 100% 100%; pointer-events: none; }
.wave::before { content: ""; position: absolute; inset: -100% 0 calc(100% - 1px); background: linear-gradient(#45d8d5,#0eb6cd); }
.wave.washing { z-index: 2; }
.starfish { position: absolute; width: 10%; bottom: 5%; left: 3%; transform: rotate(-23deg); }
.tide-toggle {
  position: absolute;
  z-index: 3;
  right: 16px;
  top: 16px;
  color: var(--ink);
  background: #fffef4;
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 800;
  font-size: 14px;
  border-radius: 40px;
  box-shadow: 0 3px 0 #04637138;
  padding: 10px 16px;
  transition: transform .15s ease-out;
}
.tide-toggle svg { color: var(--teal); }
.spot {
  position: absolute;
  width: clamp(68px, 16%, 133px);
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: transparent;
  -webkit-tap-highlight-color: transparent;
}
.spot:nth-of-type(2) { left: 19%; top: 49%; }
.spot:nth-of-type(3) { left: 49%; top: 42%; }
.spot:nth-of-type(4) { left: 77%; top: 49%; }
.spot:nth-of-type(5) { left: 27%; top: 78%; }
.spot:nth-of-type(6) { left: 57%; top: 72%; }
.spot:nth-of-type(7) { left: 84%; top: 78%; }
.treasure, .mound { position: absolute; pointer-events: none; transition: transform .25s cubic-bezier(.22,1,.36,1); }
.treasure { width: 50%; left: 25%; bottom: 26%; }
.spot:not(.dug) .treasure { clip-path: inset(0 10% 52% 10%); }
.mound { width: 100%; left: 0; bottom: 16%; }
.shine { transform-box: fill-box; transform-origin: center; transition: transform .25s ease-out; }
.spot.dug::before { content: ""; position: absolute; inset: 66% 16% 20%; background: #e8ac56; border-radius: 50%; opacity: .55; }
.dug .treasure { width: 81%; left: 9.5%; bottom: 18%; }
.pointer .dug .treasure { animation: pop .4s cubic-bezier(.2,.75,.3,1); }
@keyframes pop {
  from { transform: translateY(20%) rotate(-14deg) scale(.7); }
  45% { transform: translateY(-23%) rotate(8deg) scale(1.05); }
  74% { transform: translateY(2%) rotate(-2deg); }
}
.report { padding: 16px 22px; display: flex; align-items: center; gap: 16px; }
.report svg { width: 52px; flex-shrink: 0; }
.report p, .game-link p { color: var(--muted); font-size: 14px; line-height: 1.6; margin-top: 2px; }
.sidebar { display: flex; flex-direction: column; gap: 20px; }
.album { padding: 24px; flex: 1; display: flex; flex-direction: column; gap: 20px; }
.album h2 { display: flex; align-items: center; justify-content: space-between; font-size: 21px; }
.album h2 span { font-size: 15px; color: #097778; background: #e0f8f1; padding: 4px 13px; border-radius: 20px; }
.slots { flex: 1; display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 10px; }
.slots button {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
  border-radius: 18px;
  padding: 16px 4px 10px;
  background: #fff8df;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.5;
  gap: 7px;
}
.slots button.chosen { box-shadow: inset 0 0 0 2px var(--sun); }
.slots button:disabled { cursor: default; background: #f0f6f6; color: #607782; }
.slots svg { width: 82%; max-width: 66px; transition: transform .2s ease-out; }
.slots button:disabled svg { filter: brightness(0) saturate(0); opacity: .11; }
.slots small { position: absolute; top: 3px; right: 8px; font-size: 12px; }
.game-link {
  display: flex;
  gap: 17px;
  align-items: center;
  padding: 16px 23px 18px;
  background: #d6f6f4;
  transition: transform .2s ease-out;
}
.game-link h2 { font: 900 32px/1.1 var(--display); }
.game-link svg:first-child { width: 27%; max-width: 95px; }
.game-link svg:last-child { margin-left: auto; }
.life-link { background: #fff1c9; gap: 12px; }
.life-link img { width: min(23%, 68px); aspect-ratio: 1; height: auto; object-fit: cover; object-position: 94% center; border: 3px solid white; border-radius: 50%; box-shadow: 0 3px 0 #e3b85547; transform: rotate(-8deg); }
.life-link h2 { font-size: clamp(19px, 3vw, 24px); }
@media (hover: hover) and (pointer: fine) {
  .spot:hover .mound, .dug:hover .treasure, .slots button:enabled:hover svg { transform: translateY(-4px) rotate(-5deg); }
  .spot:hover .shine { transform: rotate(36deg) scale(1.2); }
  .game-link:hover, .tide-toggle:hover { transform: translateY(-3px); }
}
.tide-toggle:active, .game-link:active { transform: scale(.97); }
@media (max-width: 960px) {
  .album { padding: 18px; }
  .report { padding: 12px 16px; }
  .beach-layout, .sidebar { gap: 16px; }
}
@media (max-width: 820px) {
  .beach-layout { grid-template-columns: minmax(0,1fr); }
  .slots { grid-template-columns: repeat(6,minmax(0,1fr)); }
  .game-link svg:first-child { width: 75px; }
  .scene { min-height: 290px; }
}
@media (max-width: 600px) {
  .slots { grid-template-columns: repeat(3,minmax(0,1fr)); }
  .slots button { padding: 12px 4px 8px; gap: 3px; }
  .slots svg { max-width: 48px; }
  .report svg { width: 42px; }
  .report { gap: 10px; min-height: 98px; }
  .album { gap: 12px; }
  .tide-toggle { right: 12px; top: 12px; }
  .intro { font-size: 14px; margin-bottom: 18px; }
}
</style>
