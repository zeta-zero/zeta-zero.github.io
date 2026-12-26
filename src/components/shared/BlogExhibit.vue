<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { seriesPosts } from '../reading/library.js'
import { renderPost } from '../reading/markdown.js'
import Notebook from '../reading/Notebook.vue'

const props = defineProps({ article: { type: Object, required: true } })
const router = useRouter()
const body = ref(null)
const outline = ref([])
const active = ref('')
const catalogue = ref(null)
const dialog = ref(null)
const picture = ref({})
const compactLayout = window.matchMedia('(max-width: 900px)')
const html = renderPost(props.article.source)
const series = seriesPosts(props.article.series)
const index = series.findIndex(item => item.slug === props.article.slug)
const adjacent = [series[index - 1], series[index + 1]]
let observer

onMounted(() => {
  const headings = [...body.value.querySelectorAll('h1,h2,h3,h4,h5')]
  const level = Math.min(...headings.map(el => Number(el.tagName[1])))
  outline.value = headings.filter(el => Number(el.tagName[1]) <= level + 1).map((el, i) => {
    el.id = 'section-' + i
    el.tabIndex = -1
    return { id: el.id, text: el.textContent, child: Number(el.tagName[1]) !== level }
  })
  if (outline.value.length < 2) return
  observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) active.value = entry.target.id
    }
  }, { rootMargin: '-14% 0px -65%' })
  headings.filter(el => el.id).forEach(el => observer.observe(el))
})
onBeforeUnmount(() => observer?.disconnect())

function jump(id) {
  if (compactLayout.matches) catalogue.value.open = false
  const target = document.getElementById(id)
  target.focus({ preventScroll: true })
  target.scrollIntoView()
  active.value = id
}

async function interact(event) {
  const target = event.target
  if (target.matches('button.copy')) {
    const code = target.closest('.code-block').querySelector('code')
    try {
      await navigator.clipboard.writeText(code.textContent)
      target.textContent = '已复制'
    } catch {
      window.getSelection()?.selectAllChildren(code)
      target.textContent = '请手动复制'
    }
    setTimeout(() => { target.textContent = '复制代码' }, 1800)
  } else if (target.matches('a[href="/skills"]') && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
    event.preventDefault()
    router.push('/skills')
  } else if (target.closest('button.zoom')) {
    const image = target.closest('button.zoom').querySelector('img')
    picture.value = { src: image.src, alt: image.alt }
    dialog.value.showModal()
  }
}
</script>

<template>
  <div class="reader" :class="{ solo: outline.length < 2 }">
    <details v-if="outline.length > 1" ref="catalogue" class="outline" :open="!compactLayout.matches">
      <summary>本篇目录</summary>
      <nav aria-label="本篇目录">
        <button v-for="item in outline" :key="item.id" :class="{ child: item.child }"
          :aria-current="active === item.id ? 'location' : undefined"
          @click="jump(item.id)">{{ item.text }}</button>
      </nav>
    </details>
    <article>
      <header>
        <Notebook :series="article.series" />
        <div>
          <div class="meta">
            <router-link :to="{ path: '/blog', query: { series: article.series } }">{{ article.label }}</router-link>
            <time v-if="article.date" :datetime="article.date">{{ article.summary ? '原笔记' : '更新于' }} {{ article.date.replaceAll('-', '.') }}</time>
          </div>
          <h1>{{ article.title }}</h1>
        </div>
      </header>
      <div ref="body" class="prose" @click="interact" v-html="html"></div>
      <nav v-if="series.length > 1" class="nearby" aria-label="同系列手记">
        <template v-for="(item, i) in adjacent" :key="i">
          <router-link v-if="item" :class="{ next: i }" :to="{ path: '/blog', query: { ...$route.query, post: item.slug } }">
            <span>{{ i ? '同系列下一篇 →' : '← 同系列上一篇' }}</span>
            {{ item.title }}
          </router-link>
        </template>
      </nav>
    </article>
    <dialog ref="dialog" aria-label="查看大图" @click="dialog.close()">
      <img v-if="picture.src" :src="picture.src" :alt="picture.alt" />
      <button aria-label="关闭大图" type="button">×</button>
    </dialog>
  </div>
</template>

<style scoped>
.reader {
  display: grid; grid-template-columns: minmax(0,1fr) minmax(210px, 22%); align-items: start;
  gap: clamp(24px, 3vw, 48px); color: var(--ink);
}
.reader.solo { display: block; max-width: 850px; margin: auto }
.outline { grid-area: 1/2; position: sticky; top: 104px; padding-top: 14px }
.outline summary { font-size: 1.03rem; font-weight: 800; cursor: pointer }
.outline summary::marker { color: var(--teal) }
.outline nav {
  display: grid; margin-top: 13px; padding-right: 6px; gap: 3px; max-height: calc(100dvh - 205px);
  overflow: auto; scrollbar-width: thin; scrollbar-color: #abd8da transparent;
}
.outline button {
  display: block; width: 100%; cursor: pointer; text-align: left; padding: 8px 12px; border: none; color: var(--ink);
  background: transparent; font: inherit; font-size: .94rem; font-weight: 700;
  line-height: 1.5; border-radius: 10px; overflow-wrap: anywhere;
}
.outline button.child { padding-left: 25px; font-size: .86rem; color: var(--muted); font-weight: 500 }
.outline button[aria-current] { background: #d5f5ef; color: #006c72 }
article {
  min-width: 0; background: white; border: 1px solid #e0ebed; border-radius: 28px;
  padding: clamp(24px, 4vw, 54px); box-shadow: 0 8px 24px #244d6308;
}
header {
  display: flex; gap: 20px; align-items: center; margin-bottom: 2em; padding-bottom: 2em;
  border-bottom: 2px dashed #dbe9ed;
}
header svg { flex: none; width: 62px }
.meta { display: flex; gap: 14px; align-items: center; font-size: .88rem; font-weight: 600; color: var(--muted) }
.meta a { color: #087d83; text-decoration: none; font-weight: 800 }
h1 { margin-top: 6px; font: 800 clamp(1.5rem, 2.3vw, 2.06rem)/1.38 var(--display); overflow-wrap: anywhere }
.prose { font-size: 1.04rem; line-height: 1.96; color: #26445b; overflow-wrap: anywhere }
.prose :deep(:is(h1,h2,h3,h4,h5,h6)) {
  margin: 1.8em 0 .72em; color: var(--ink); line-height: 1.5; font-family: var(--display); font-weight: 800;
  scroll-margin-top: 120px;
}
.prose :deep(:is(h1,h2)) { font-size: 1.45em }
.prose :deep(h3) { font-size: 1.26em }
.prose :deep(h4) { font-size: 1.13em }
.prose :deep(:is(h5,h6)) { font-size: 1em; color: #087d83 }
.prose :deep(:is(p,ul,ol,blockquote,table,pre,.code-block)) { margin: 1em 0 }
.prose :deep(:is(ul,ol)) { padding-left: 1.5em }
.prose :deep(li :is(ul,ol,p)) { margin: .2em 0 }
.prose :deep(li::marker) { color: #087d83; font-weight: 700 }
.prose :deep(ul) { list-style: disc }
.prose :deep(ol) { list-style: decimal }
.prose :deep(hr) { margin: 2em 0; border: none; border-top: 2px dashed #deedf0 }
.prose :deep(a) { color: #087d83; text-decoration: underline; text-underline-offset: .2em }
.prose :deep(blockquote) {
  margin-inline: 0; padding: .25em 1.25em; background: #fff9e7; border-left: 4px solid var(--sun); border-radius: 0 14px 14px 0
}
.prose :deep(.zoom) { display: block; max-width: 100%; margin: 18px auto; border: none; background: none; cursor: zoom-in }
.prose :deep(img) { display: block; max-width: 100%; height: auto; max-height: 450px }
.prose :deep(table) {
  display: block; max-width: 100%; overflow-x: auto; border-collapse: collapse; font-size: .92em; line-height: 1.6;
}
.prose :deep(:is(th,td)) { min-width: 88px; padding: .72em .86em; border: 1px solid #dfecee; text-align: left }
.prose :deep(th) { background: #e6f8f4; color: #076c72 }
.prose :deep(.signal) {
  color: #174755; background: color-mix(in srgb, var(--signal, #a9df9f) 52%, white);
  border-radius: .3em; padding: .15em .2em;
}
.prose :deep(code) {
  font: .89em/1.7 Consolas, Menlo, monospace; background: #e7f7f5; color: #086772; border-radius: 5px; padding: .14em .35em;
}
.prose :deep(.code-block), .prose :deep(pre) { background: #163348; color: #e0f1f5; border-radius: 16px }
.prose :deep(pre) { padding: 16px 20px; overflow-x: auto; line-height: 1.55; tab-size: 4 }
.prose :deep(.code-block pre) { margin: 0; padding-top: 0 }
.prose :deep(pre code) { color: inherit; background: none; padding: 0 }
.prose :deep(.bar) {
  display: flex; justify-content: space-between; align-items: center; padding: 11px 18px;
  font: bold .82rem/1.6 var(--display); letter-spacing: .05em; color: #8cd9db;
}
.prose :deep(.copy) {
  color: #e7f7fa; background: #ffffff13; border: 1px solid #ffffff22; padding: 5px 10px;
  cursor: pointer; border-radius: 10px; letter-spacing: normal;
}
.prose :deep(:is(.hljs-keyword,.hljs-selector-tag,.hljs-tag)) { color: #ffac9b }
.prose :deep(:is(.hljs-number,.hljs-literal,.hljs-attr)) { color: #ffd586 }
.prose :deep(:is(.hljs-string,.hljs-regexp)) { color: #a7e7b6 }
.prose :deep(:is(.hljs-type,.hljs-title,.hljs-built_in)) { color: #88e8f1 }
.prose :deep(.hljs-comment) { color: #a1bdcd }
.prose :deep(> :first-child) { margin-top: 0 }
.nearby { display: flex; justify-content: space-between; gap: 18px; border-top: 2px dashed #dbe9ed; margin-top: 34px; padding-top: 26px }
.nearby a { max-width: 48%; font-size: .94rem; color: var(--ink); font-weight: 700; text-decoration: none; overflow-wrap: anywhere }
.nearby span { display: block; margin-bottom: 6px; font-size: .8rem; color: #087d83 }
.nearby .next { margin-left: auto; text-align: right }
dialog { border: none; border-radius: 18px; padding: 15px; margin: auto; cursor: zoom-out }
dialog::backdrop { background: #09273bba }
dialog img { max-width: 84vw; max-height: 78vh; object-fit: contain }
dialog button { position: fixed; right: 20px; top: 20px; width: 40px; height: 40px; background: white; border: none; color: var(--ink); font-size: 25px; border-radius: 50%; cursor: pointer }
@media (hover:hover) and (pointer:fine) {
  .outline button:hover { background: #e8f8f5; color: #006c72 }
  .nearby a:hover, .meta a:hover { text-decoration: underline; text-underline-offset: .24em }
  .prose :deep(.copy:hover) { background: #ffffff24 }
}
@media (max-width: 900px) {
  .reader { display: flex; flex-direction: column; gap: 16px }
  .outline { width: 100%; position: static; padding: 15px 20px; background: #ebf7f5; border-radius: 16px }
  .outline nav { max-height: 165px }
  article { width: 100%; border-radius: 20px; padding: 24px 18px }
  header { gap: 12px; margin-bottom: 20px; padding-bottom: 20px }
  header svg { width: 46px }
  .meta { font-size: .8rem; gap: 10px; flex-wrap: wrap }
  .prose { font-size: 1rem }
}
@media (max-width: 540px) {
  header svg { display: none }
  .nearby { display: grid }
  .nearby a { max-width: none }
}
</style>
