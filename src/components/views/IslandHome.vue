<script setup>
import { greetings, islandStats, recentUpdates } from '../../data/islandData.js'

const greeting = greetings[Math.floor(Math.random() * greetings.length)]

const destinations = [
  { number: '01', name: '博物馆', description: '从嵌入式到算法，把一路收集的知识摆上展台。', route: '/blog', icon: 'museum-building.svg', theme: 'museum', action: '去读文章' },
  { number: '02', name: '岛民小屋', description: '认识岛主，看看这座岛为什么存在。', route: '/about', icon: 'icon-house-title.svg', theme: 'house', action: '认识我' },
  { number: '03', name: '技能工坊', description: '翻翻工具箱，看看我常用的技术与手艺。', route: '/skills', icon: 'workshop-gear.svg', theme: 'workshop', action: '查看技能' },
  { number: '04', name: '项目营地', description: '一些真正动手做过的东西，围着营火慢慢看。', route: '/projects', icon: 'icon-campsite-tent.svg', theme: 'camp', action: '探索项目' },
  { number: '05', name: '休憩沙滩', description: '脑袋需要放空时，到海边体验人生重来模拟器或玩一局 2048。', route: '/relax', icon: 'icon-beach-wave.svg', theme: 'beach', action: '去海滩散步' },
]
</script>

<template>
  <div class="island-home">
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-copy">
        <p class="hero-kicker"><span class="kicker-mark"></span> 欢迎登岛 · ZETA ZERO'S ISLAND</p>
        <h1 id="hero-title">把好奇心，<br /><span>种成一座岛。</span></h1>
        <p class="hero-description">这里收藏着我的嵌入式笔记、开发手记和一些好玩的尝试。沿着小路走走，也许能找到你正在寻找的灵感。</p>
        <div class="hero-actions">
          <router-link to="/blog" class="hero-primary">开始探索 <span aria-hidden="true">↗</span></router-link>
          <router-link to="/about" class="hero-secondary">认识岛主 <span aria-hidden="true">→</span></router-link>
        </div>
        <div class="hero-stats" aria-label="岛屿内容统计">
          <span><strong>{{ islandStats.blogs }}</strong> 篇文章</span>
          <span><strong>{{ islandStats.skills }}</strong> 项技能</span>
          <span><strong>{{ islandStats.projects }}</strong> 个项目</span>
        </div>
      </div>

      <div class="hero-art" aria-hidden="true">
        <div class="art-sun"></div>
        <div class="art-cloud cloud-one"></div>
        <div class="art-cloud cloud-two"></div>
        <svg class="island-scene" viewBox="0 0 620 490" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="315" cy="435" rx="275" ry="35" fill="#7a9e8c" opacity=".18" />
          <path d="M38 338 121 281 268 266 426 280 573 342 498 393 323 427 128 390Z" fill="#72b895" />
          <path d="M38 338 128 390 323 427 323 456 128 421 38 362Z" fill="#509979" />
          <path d="M323 427 498 393 573 342 573 364 498 421 323 456Z" fill="#42886e" />
          <path d="M38 338 121 281 268 266 290 340 128 390Z" fill="#a4d5a1" />
          <path d="M290 340 268 266 426 280 573 342 498 393 323 427Z" fill="#89c994" />
          <path d="M128 390 290 340 323 427Z" fill="#76b784" />
          <path d="M415 321 501 335 552 360 501 392 420 383 386 351Z" fill="#f5dda4" />
          <path d="M420 383 501 392 552 360 539 378 502 409 413 398Z" fill="#e9c784" />
          <path d="M190 332 245 318 306 329 362 348 387 365 348 379 278 373 225 358Z" fill="#f4dfaf" />
          <path d="M227 344 299 338 352 357 309 367Z" fill="#ead09a" />
          <path d="M75 340 92 312 118 309 139 335 119 356Z" fill="#77b881" />
          <path d="M76 339 119 356 139 335 138 348 118 368 76 352Z" fill="#5b9f73" />

          <path d="M252 320 260 198 281 198 291 329 274 337Z" fill="#9d6b50" />
          <path d="M260 198 270 203 274 337 252 320Z" fill="#b7805a" />
          <path d="M270 203 281 198 291 329 274 337Z" fill="#865943" />
          <path d="M128 170 153 118 224 88 297 98 348 132 373 184 343 238 275 265 192 251 140 218Z" fill="#4e9b74" />
          <path d="M153 118 224 88 232 161 176 188 128 170Z" fill="#93d3a0" />
          <path d="M224 88 297 98 348 132 296 171 232 161Z" fill="#7ac48e" />
          <path d="M348 132 373 184 343 238 296 171Z" fill="#367e65" />
          <path d="M128 170 176 188 192 251 140 218Z" fill="#62ac7d" />
          <path d="M176 188 232 161 296 171 275 265 192 251Z" fill="#70b987" />
          <path d="M296 171 343 238 275 265Z" fill="#438c6b" />
          <path d="M232 161 224 88 297 98 296 171Z" fill="#a2d8a2" opacity=".45" />
          <path d="M177 122 187 112 201 117 206 130 194 139 181 134Z" fill="#f6b5aa" />
          <path d="M310 139 321 132 334 140 330 153 316 155Z" fill="#f4d28c" />
          <path d="M190 204 202 195 215 201 216 214 203 222Z" fill="#f2d48b" />
          <path d="M302 212 314 202 327 211 322 225 309 228Z" fill="#f6b5aa" />

          <path d="M366 314 366 267 419 247 470 272 470 331 418 345Z" fill="#f4cf9a" />
          <path d="M418 247 470 272 470 331 418 345Z" fill="#dfa975" />
          <path d="M345 273 418 217 491 269 470 280 418 246 365 287Z" fill="#d98370" />
          <path d="M418 217 491 269 470 280 418 246Z" fill="#b96561" />
          <path d="M384 296 398 290 398 308 384 314Z" fill="#fff3d4" />
          <path d="M426 301 448 294 448 338 426 342Z" fill="#786451" />
          <path d="M426 301 436 298 436 340 426 342Z" fill="#9c7658" />
          <path d="M93 304 126 260 155 307Z" fill="#f4b884" />
          <path d="M126 260 155 307 126 318Z" fill="#d99070" />
          <path d="M93 304 126 318 155 307 151 317 125 327 94 315Z" fill="#c57c63" />
          <path d="M119 312 126 284 133 315Z" fill="#73645a" />

          <path d="M457 378 483 369 501 378 485 388Z" fill="#fff0c5" />
          <path d="M512 367 528 357 540 362 528 374Z" fill="#fff0c5" />
          <path d="M153 345 161 338 170 342 169 352 158 354Z" fill="#f5d180" />
          <path d="M330 395 345 389 356 394 349 401Z" fill="#e8f0cb" />
          <path d="M46 285 57 279 64 285 55 291Z" fill="#f5c3b4" />
          <path d="M355 259 363 251 371 259 363 267Z" fill="#f5c3b4" />
          <path d="M82 375 106 385 89 390 63 383Z" fill="#89cbd3" />
          <path d="M528 411 555 401 571 406 545 418Z" fill="#89cbd3" />
        </svg>
        <span class="scene-label">✦ 一座会慢慢生长的知识岛</span>
      </div>
    </section>

    <section class="explore" aria-labelledby="explore-title">
      <div class="section-intro">
        <div>
          <p class="section-kicker">ISLAND MAP / 岛屿地图</p>
          <h2 id="explore-title">今天想去哪里逛逛？</h2>
        </div>
        <p>每条小路，都通往一段新的发现。</p>
      </div>
      <div class="destination-grid">
        <router-link
          v-for="place in destinations"
          :key="place.route"
          :to="place.route"
          class="destination"
          :class="`destination-${place.theme}`"
        >
          <span class="destination-number">{{ place.number }} / EXPLORE</span>
          <span class="destination-icon"><img :src="`/assets/icons/${place.icon}`" width="52" height="52" alt="" /></span>
          <span class="destination-content">
            <strong>{{ place.name }}</strong>
            <span>{{ place.description }}</span>
          </span>
          <span class="destination-action">{{ place.action }} <span aria-hidden="true">↗</span></span>
        </router-link>
      </div>
    </section>

    <section class="island-notes" aria-label="岛屿近况">
      <div class="welcome-note">
        <span class="note-label">岛民来信 · {{ greeting.speaker }}</span>
        <p>“{{ greeting.text }}”</p>
        <span class="note-decoration" aria-hidden="true">✿</span>
      </div>
      <div class="recent-note">
        <div class="note-heading">
          <span class="note-label">LATEST NOTES</span>
          <h2>最近长出的新果实</h2>
        </div>
        <ul>
          <li v-for="(item, index) in recentUpdates" :key="index">
            <span class="update-dot" :class="`dot-${item.cardColor}`"></span>
            <span>{{ item.text }}</span>
            <small>{{ item.year }}</small>
          </li>
        </ul>
      </div>
    </section>
    <p class="home-footer">慢慢逛，不着急。岛上的路总会通向新的风景。</p>
  </div>
</template>

<style scoped>
.island-home { max-width: 1160px; margin: 0 auto; animation: fade-in-up .6s ease both; }
.hero { position: relative; display: grid; grid-template-columns: minmax(0, .86fr) minmax(0, 1.14fr); align-items: center; min-height: 570px; padding: 38px 32px 58px 56px; overflow: hidden; isolation: isolate; background: #e8f2e2; border: 2px solid #d4e4cf; border-radius: 38px 56px 44px 52px; box-shadow: 0 12px 0 #d7e4ce; }
.hero::before { content: ''; position: absolute; inset: 0; z-index: -1; background: radial-gradient(circle at 70% 21%, #fff9df 0, transparent 36%), linear-gradient(125deg, #eef4e5 2%, #dceedd 63%, #c7e3d7 100%); }
.hero::after { content: ''; position: absolute; width: 390px; height: 390px; border: 1px solid rgba(65, 132, 101, .13); border-radius: 46% 54% 60% 40%; right: -120px; bottom: -180px; pointer-events: none; }
.hero-copy { position: relative; z-index: 2; padding: 20px 0; }
.hero-kicker, .section-kicker, .note-label { font-size: .75rem; font-weight: 800; letter-spacing: .12em; color: #427a62; }
.hero-kicker { display: flex; align-items: center; gap: 9px; margin-bottom: 28px; }
.kicker-mark { width: 9px; height: 9px; background: #f0a781; transform: rotate(45deg); }
.hero h1 { font-size: clamp(2.7rem, 4.4vw, 4.8rem); line-height: 1.2; letter-spacing: -.04em; white-space: nowrap; }
.hero h1 span { color: #347b62; }
.hero-description { max-width: 420px; margin: 26px 0 30px; font-size: 1.05rem; line-height: 1.9; color: #625b4e; }
.hero-actions { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
.hero-actions a { display: inline-flex; align-items: center; justify-content: space-between; gap: 30px; min-height: 52px; padding: 0 21px; font-weight: 800; border-radius: 12px 18px 12px 18px; transition: transform .2s ease, box-shadow .2s ease, background .2s ease; }
.hero-actions a:hover { transform: translateY(-3px); }
.hero-actions a:focus-visible, .destination:focus-visible { outline: 3px solid var(--c-focus); outline-offset: 4px; }
.hero-primary { color: #fff; background: #347b62; box-shadow: 0 5px 0 #225b48; }
.hero-primary:hover { color: #fff; background: #286b55; box-shadow: 0 8px 0 #225b48; }
.hero-secondary { color: #4b5b4e; background: #fffaf0; border: 2px solid #d3dec9; }
.hero-secondary:hover { color: #347b62; background: #fff; }
.hero-stats { display: flex; flex-wrap: wrap; gap: 13px 23px; margin-top: 48px; padding-top: 20px; border-top: 1px solid #bdd7bf; color: #657366; font-size: .82rem; }
.hero-stats strong { color: #347b62; font-size: 1.14rem; font-weight: 900; }
.hero-art { position: relative; min-width: 0; height: 490px; align-self: end; }
.island-scene { position: relative; z-index: 1; width: 112%; max-width: none; height: 100%; transform: translateX(-3%); filter: drop-shadow(0 24px 17px rgba(68, 109, 77, .12)); animation: island-float 6s ease-in-out infinite; }
.art-sun { position: absolute; width: 125px; height: 125px; top: 36px; right: 85px; background: #f9d88d; clip-path: polygon(25% 7%, 74% 7%, 100% 49%, 76% 93%, 25% 93%, 0 50%); opacity: .82; }
.art-cloud { position: absolute; width: 74px; height: 28px; background: #fffdf2; clip-path: polygon(0 55%, 18% 31%, 39% 40%, 54% 0, 77% 11%, 100% 64%, 82% 100%, 18% 100%); opacity: .86; }
.cloud-one { top: 72px; left: 32px; }
.cloud-two { top: 115px; right: 7px; transform: scale(.72); }
.scene-label { position: absolute; z-index: 2; right: 17px; bottom: 19px; padding: 8px 14px; color: #4f7c67; background: #fffdf1e8; border: 1px solid #d5e4cc; border-radius: 9px 14px 10px 13px; font-size: .73rem; font-weight: 800; }
.explore { padding-top: 87px; }
.section-intro { display: flex; justify-content: space-between; align-items: end; gap: 22px; margin-bottom: 26px; padding: 0 5px; }
.section-kicker { margin-bottom: 9px; }
.section-intro h2 { font-size: clamp(1.8rem, 2.7vw, 2.4rem); letter-spacing: -.03em; }
.section-intro > p { color: var(--c-text-muted); font-size: .92rem; padding-bottom: 5px; }
.destination-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 17px; }
.destination { --tile: #f4edda; --edge: #e5d8bb; position: relative; display: flex; flex-direction: column; min-height: 246px; grid-column: span 2; padding: 23px 25px 21px; overflow: hidden; color: var(--c-text-heading); background: var(--tile); border: 2px solid var(--edge); border-radius: 20px 30px 20px 26px; box-shadow: 0 7px 0 color-mix(in srgb, var(--edge), transparent 22%); transition: transform .22s ease, box-shadow .22s ease; }
.destination::after { content: ''; position: absolute; width: 155px; height: 155px; right: -38px; top: -45px; background: rgba(255,255,255,.32); clip-path: polygon(18% 15%, 71% 0, 100% 45%, 73% 91%, 20% 100%, 0 55%); transform: rotate(-17deg); }
.destination:hover { color: var(--c-text-heading); transform: translateY(-5px); box-shadow: 0 12px 0 color-mix(in srgb, var(--edge), transparent 16%); }
.destination-number { position: relative; z-index: 1; color: #665d50; font-size: .69rem; font-weight: 900; letter-spacing: .14em; }
.destination-icon { position: absolute; z-index: 1; top: 39px; right: 27px; display: grid; place-items: center; width: 76px; height: 76px; background: rgba(255,255,255,.56); border: 1px solid rgba(255,255,255,.75); border-radius: 16px 24px 18px 20px; transform: rotate(-7deg); }
.destination-icon img { width: 52px; height: 52px; object-fit: contain; transform: rotate(7deg); }
.destination-content { position: relative; z-index: 1; display: flex; flex-direction: column; gap: 8px; max-width: 230px; margin-top: auto; }
.destination-content strong { font-size: 1.4rem; line-height: 1.2; font-weight: 900; }
.destination-content > span { font-size: .87rem; line-height: 1.6; color: #625b51; }
.destination-action { position: relative; z-index: 1; align-self: flex-start; display: flex; align-items: center; gap: 13px; margin-top: 17px; font-size: .8rem; font-weight: 900; color: #365c51; }
.destination-action span { font-size: 1.1rem; transition: transform .2s ease; }
.destination:hover .destination-action span { transform: translate(3px, -3px); }
.destination-museum { --tile: #dbece2; --edge: #bdd8c6; grid-column: span 3; min-height: 282px; }
.destination-museum .destination-icon { width: 105px; height: 105px; top: 53px; right: 42px; }
.destination-museum .destination-icon img { width: 69px; height: 69px; }
.destination-museum .destination-content { max-width: 310px; }
.destination-museum .destination-content strong { font-size: 1.85rem; }
.destination-house { --tile: #f9e8d5; --edge: #ecd1ae; grid-column: span 3; min-height: 282px; }
.destination-workshop { --tile: #f7e3cc; --edge: #e9c9a4; }
.destination-camp { --tile: #ece6d5; --edge: #dacfaf; }
.destination-beach { --tile: #d9ebec; --edge: #bcd7d9; }
.island-notes { display: grid; grid-template-columns: .86fr 1.14fr; gap: 18px; margin-top: 84px; }
.welcome-note, .recent-note { position: relative; min-width: 0; padding: 29px 31px; border: 2px solid var(--c-border-card); border-radius: 24px 32px 25px 29px; }
.welcome-note { overflow: hidden; background: #f5e7d3; border-color: #e7cdb1; }
.welcome-note p { position: relative; z-index: 1; max-width: 420px; margin-top: 19px; font-size: 1.15rem; font-weight: 700; line-height: 1.85; }
.note-decoration { position: absolute; right: 22px; bottom: -48px; color: #ecc9a8; font-size: 9rem; line-height: 1; }
.recent-note { background: #fffcf3; }
.note-heading { display: flex; justify-content: space-between; align-items: baseline; gap: 15px; }
.note-heading h2 { font-size: 1.2rem; }
.recent-note ul { list-style: none; margin-top: 19px; }
.recent-note li { display: flex; align-items: center; gap: 11px; padding: 11px 0; border-top: 1px solid #ece3d0; font-size: .88rem; }
.recent-note li span:nth-child(2) { flex: 1; }
.recent-note li small { color: var(--c-text-muted); font-size: .75rem; }
.update-dot { width: 9px; height: 9px; flex-shrink: 0; border-radius: 2px; transform: rotate(45deg); background: #8bc6a7; }
.dot-yellow { background: #e2b76c; }
.dot-pink { background: #e3a99d; }
.dot-purple { background: #b89fd8; }
.dot-teal { background: #68b8a0; }
.home-footer { margin-top: 56px; text-align: center; color: #8b806e; font-size: .81rem; }
@keyframes island-float { 0%, 100% { transform: translate(-3%, 0); } 50% { transform: translate(-3%, -8px); } }
@media (max-width: 900px) {
  .hero { grid-template-columns: 1fr; padding: 40px 35px 25px; }
  .hero-copy { padding: 0; }
  .hero h1 { white-space: normal; }
  .hero-art { height: 360px; }
  .island-scene { width: 100%; transform: none; }
  .hero-stats { margin-top: 30px; }
  .destination-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .destination, .destination-museum, .destination-house { grid-column: auto; min-height: 250px; }
  .destination-beach { grid-column: 1 / -1; }
  .island-notes { grid-template-columns: 1fr; }
}
@media (max-width: 600px) {
  .hero { padding: 30px 23px 17px; min-height: 0; border-radius: 25px 34px 28px 33px; }
  .hero-kicker { font-size: .65rem; letter-spacing: .08em; margin-bottom: 20px; }
  .hero h1 { font-size: clamp(2.45rem, 11vw, 3.5rem); }
  .hero-description { margin: 19px 0 23px; font-size: .93rem; }
  .hero-actions a { min-height: 46px; padding: 0 16px; gap: 13px; font-size: .86rem; }
  .hero-stats { margin-top: 27px; gap: 8px 13px; font-size: .72rem; }
  .hero-art { height: 275px; margin: -4px -23px 0; overflow: hidden; }
  .island-scene { width: 112%; height: 100%; margin-left: -6%; }
  .art-sun { width: 75px; height: 75px; right: 45px; top: 10px; }
  .cloud-one { left: 20px; top: 32px; }
  .cloud-two { display: none; }
  .scene-label { right: 18px; bottom: 4px; font-size: .62rem; }
  .explore { padding-top: 59px; }
  .section-intro { display: block; margin-bottom: 20px; }
  .section-intro > p { margin-top: 6px; }
  .destination-grid { grid-template-columns: 1fr; gap: 13px; }
  .destination, .destination-museum, .destination-house { min-height: 202px; padding: 19px 21px; }
  .destination-beach { grid-column: auto; }
  .destination-icon, .destination-museum .destination-icon { width: 68px; height: 68px; top: 33px; right: 21px; }
  .destination-icon img, .destination-museum .destination-icon img { width: 46px; height: 46px; }
  .destination-museum .destination-content strong { font-size: 1.4rem; }
  .island-notes { margin-top: 55px; }
  .welcome-note, .recent-note { padding: 24px 23px; }
  .note-heading { display: block; }
  .note-heading h2 { margin-top: 7px; }
}
@media (prefers-reduced-motion: reduce) {
  .island-scene { animation: none; }
}
</style>
