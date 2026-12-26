<script setup>
import { ref } from 'vue'
import portrait from '../../assets/imgs/profilephoto.png'

const greetings = [
  '点我，去晒太阳！',
  '墨镜一戴，谁也不爱。',
  '今天的鱼也放假了。',
  '中断响应中……喵！',
  '关掉闹钟，再睡五分钟。',
  '收到了！给你一颗小太阳。',
]
const mood = ref(0)
const cat = ref(null)

function greet(event) {
  mood.value = (mood.value + 1) % greetings.length
  if (!event.detail || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  cat.value.getAnimations().forEach(animation => animation.cancel())
  cat.value.animate([
    { transform: 'translateY(0)' },
    { transform: 'translateY(-10px) rotate(3deg)', offset: .4 },
    { transform: 'translateY(0)' },
  ], { duration: 310, easing: 'cubic-bezier(.25,1,.5,1)' })
}
</script>

<template>
  <button class="snapshot" type="button" @click="greet" aria-label="摸摸岛主的猫，听它说话">
    <span class="scene">
      <svg viewBox="0 0 400 340" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
        <path fill="#9be0f8" d="M0 0h400v183H0Z" />
        <circle cx="337" cy="64" r="37" fill="#ffda50" stroke="#fff5ae" stroke-width="5" />
        <path d="m335 13 1-9m32 20 5-8m4 23 12-6m1 31h8m-58 49v14m-54-65h-11m17-26-9-6"
          stroke="#fffcce" stroke-width="5" />
        <path fill="#fff" d="M0 94V56q16-12 32 3c9-29 53-30 55 7 20-3 31 8 33 20q11-3 22 8Z
          M400 115h-130q3-12 21-13 7-20 27-11c7-24 49-27 56 1q17-5 26 8ZM153 133q4-16 23-11c2-23 38-24 43-5q15-4 20 8 13-1 14 8Z" />
        <path d="M206 103q9-3 13 6 5-10 13-8m10-14q8 0 11 5 1-7 10-9"
          stroke="#28748a" stroke-width="3.5" fill="none" />
        <path d="M0 159q21-24 47-6t49 4q30-17 52 14H0Zm400-25q-27-9-56 21-21-12-57 18h113Z" fill="#78caa0" />
        <path d="M0 168h400v140H0Z" fill="#36c8d4" />
        <path d="M0 184h38m15 0h20m167 7h65m34 21h15m13 0h11M9 237h37m16 0h39M314 245h18"
          stroke="#d6fff7" stroke-width="4" fill="none" />
        <path d="M0 269q72-14 146-4c93 14 200-13 254 2v73H0Z" fill="#ffdf8b" stroke="#fffbda" stroke-width="12" />
        <g transform="rotate(-17 110 226)">
          <path d="M108 103v176" stroke="#af6541" stroke-width="9" />
          <path d="M25 172q13-59 82-59 65-1 84 59-22 10-42 0-39 11-84 0-23 12-40 0Z" fill="#ff6954" />
          <path d="M107 113q-33 11-42 59 45 11 84 0-13-50-42-59Z" fill="#fff5e7" />
          <path d="M25 172q18 11 40 0 45 11 84 0 18 10 42 0" stroke="#e96645" stroke-width="4" fill="none" />
        </g>
        <path d="M277 194h55l-8 9h-37Z" fill="#f66f57" />
        <path d="M305 194v-54l-23 48h41l-12-26v26Z" fill="#fff" />
        <ellipse cx="211" cy="291" rx="112" ry="12" fill="#e39354" opacity=".52" />
        <path d="M4 319q22-8 40-5m215-9h9m75-22 25 4m-244 33h11" fill="none" stroke="#eba460" stroke-width="5" />
        <path d="m320 282 10 11 14-3-6 13 8 13-16-2-10 11-2-15-13-7 14-6Z" fill="#f67c55" stroke="#eb7046" stroke-width="2" />
        <g ref="cat" class="cat">
          <image :href="portrait" x="90" y="88" width="242" height="210" />
          <g v-if="mood % 2" fill="#173954" stroke="#173954" stroke-width="6">
            <path d="M161 236h96m-88 0q0 30 31 12l3-12Zm43 0q4 28 31 13l4-13Z" />
            <path d="m180 240-4 6m10-6-3 4m39-4-4 6m10-6-3 4" stroke="#bce8f9" stroke-width="2" />
          </g>
        </g>
      </svg>
      <span class="bubble" role="status">{{ greetings[mood] }}</span>
    </span>
    <span class="caption">
      <svg width="28" height="24" viewBox="0 0 32 26" aria-hidden="true">
        <path fill="#ff8464" d="M16 25C6 19 0 13 1 8q3-14 15-3 13-11 15 3 2 8-15 17Z" />
      </svg>
      Zeta-Zero
    </span>
  </button>
</template>

<style scoped>
.snapshot {
  position: relative;
  display: block;
  width: 91%;
  margin: 20px auto;
  max-width: 430px;
  background: white;
  color: var(--ink);
  box-shadow: 0 14px 34px #1850701c, 0 4px 0 #19395d0c;
  border: 1px solid #dae4e4;
  border-radius: 12px;
  padding: 14px 14px 0;
  transform: rotate(-4deg);
  transition: transform .26s cubic-bezier(.22,1,.36,1);
  cursor: pointer;
}
.snapshot::after {
  position: absolute;
  content: '';
  width: 36%;
  height: 32px;
  left: 31%;
  top: -13px;
  transform: rotate(8deg);
  background: repeating-linear-gradient(115deg, #ffdb62da 0 8px, #ffe996df 8px 16px);
}
.scene {
  display: block;
  position: relative;
}
.scene > svg { display: block; width: 100%; border-radius: 5px; }
.cat { transform-origin: center bottom; transform-box: fill-box; }
.bubble {
  position: absolute;
  top: 9%;
  left: 6%;
  color: var(--ink);
  font-size: clamp(.72rem,1.06vw,1rem);
  border-radius: 25px;
  padding: 8px 13px;
  background: white;
  font-weight: 750;
  box-shadow: 0 3px 0 #1561861a;
}
.bubble::after {
  position: absolute;
  content: '';
  bottom: -10px;
  left: 68%;
  border-right: 16px solid white;
  border-bottom: 16px solid transparent;
  transform: rotate(-18deg);
}
.caption {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 11px;
  min-height: clamp(56px,6vw,78px);
  font: 700 clamp(1.75rem,2.65vw,2.4rem)/1 var(--script);
  letter-spacing: -.02em;
}
@media (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) {
  .snapshot:hover { transform: rotate(-2deg) translateY(-4px); }
}
@media (max-width: 820px) {
  .snapshot { max-width: 344px; padding: 10px 10px 0; }
  .bubble { font-size: clamp(.74rem, 3.3vw, .9rem); }
}
</style>
