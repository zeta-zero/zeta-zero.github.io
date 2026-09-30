<script setup>
import { ref, watch, nextTick } from 'vue'

// 预注册所有博客 — Vite 在构建时解析全部匹配的 blog.md
const blogModules = import.meta.glob('../../blogs/**/blog.md')

const props = defineProps({
  slug: { type: String, required: true },
})

const blogContent = ref(null)
const loading = ref(true)
const error = ref('')
const copiedIndex = ref(null)

async function loadBlog() {
  loading.value = true
  error.value = ''
  blogContent.value = null
  try {
    const key = `../../blogs/${props.slug}/blog.md`
    const loader = blogModules[key]
    if (!loader) throw new Error(`Blog not found: ${props.slug}`)
    const module = await loader()
    blogContent.value = module.default
    await nextTick()
    enhanceCodeBlocks()
  } catch (e) {
    error.value = '展品正在修复中，请稍后再来...'
    console.error('Blog load error:', props.slug, e)
  } finally {
    loading.value = false
  }
}

function enhanceCodeBlocks() {
  const codeBlocks = document.querySelectorAll('.blog-render pre')
  codeBlocks.forEach((pre, idx) => {
    if (pre.querySelector('.code-copy-btn')) return
    pre.style.position = 'relative'

    const btn = document.createElement('button')
    btn.className = 'code-copy-btn'
    btn.innerHTML = '复制'
    btn.title = '复制代码'
    btn.addEventListener('click', async (e) => {
      e.stopPropagation()
      const code = pre.querySelector('code')
      const text = code ? code.innerText : pre.innerText
      try {
        await navigator.clipboard.writeText(text)
        btn.innerHTML = '已复制 ✓'
        btn.classList.add('copied')
        setTimeout(() => {
          btn.innerHTML = '复制'
          btn.classList.remove('copied')
        }, 2000)
      } catch (err) {
        btn.innerHTML = '复制失败'
      }
    })
    pre.appendChild(btn)
  })
}

watch(() => props.slug, loadBlog, { immediate: true })
</script>

<template>
  <div class="blog-exhibit">
    <!-- Skeleton loading -->
    <div v-if="loading" class="skeleton-state">
      <div class="skeleton skeleton-title"></div>
      <div
        v-for="i in 5"
        :key="i"
        class="skeleton skeleton-text"
        :style="{ width: (100 - i * 8) + '%' }"
      ></div>
      <p class="loading-text">正在从展厅库房搬运展品...</p>
    </div>

    <!-- Error state -->
    <div v-else-if="error" class="error-state">
      <img src="/assets/icons/icon-exhibit-error.svg" class="error-icon" width="36" height="36" alt="" />
      <p class="error-msg">{{ error }}</p>
    </div>

    <!-- Content render -->
    <transition name="content-fade">
      <div v-if="!loading && !error" class="blog-render">
        <component :is="blogContent" />
      </div>
    </transition>
  </div>
</template>

<style scoped>
.blog-exhibit {
  min-height: 200px;
}

/* --- Skeleton --- */
.skeleton-state {
  padding: var(--space-lg);
}

.skeleton {
  background: linear-gradient(
    90deg,
    var(--c-bg-content) 25%,
    #e8e0cc 50%,
    var(--c-bg-content) 75%
  );
  background-size: 200% 100%;
  animation: skeleton-shimmer 1.6s ease-in-out infinite;
  border-radius: var(--radius-sm);
}

.skeleton-title {
  height: 28px;
  width: 60%;
  margin-bottom: var(--space-lg);
}

.skeleton-text {
  height: 14px;
  margin-bottom: var(--space-md);
}

.loading-text {
  text-align: center;
  color: var(--c-text-muted);
  font-size: 0.85rem;
  margin-top: var(--space-md);
  letter-spacing: 0.02em;
}

/* --- Error --- */
.error-state {
  text-align: center;
  padding: 40px var(--space-xl);
}

.error-icon {
  display: block;
  margin: 0 auto 10px;
}

.error-msg {
  color: var(--c-text-muted);
  font-size: 0.9rem;
}

/* --- Rendered content --- */
.blog-render {
  font-size: 0.98rem;
  line-height: 1.85;
  color: var(--c-text-body);
}

.blog-render :deep(h1),
.blog-render :deep(h2) {
  color: var(--c-text-heading);
  font-family: var(--font-display);
  font-weight: 800;
  margin-top: var(--space-xl);
  margin-bottom: var(--space-sm);
  letter-spacing: -0.01em;
  padding-bottom: 6px;
  border-bottom: 2px solid #f0e6d6;
}

.blog-render :deep(h3) {
  color: var(--c-accent-mint);
  font-family: var(--font-display);
  font-weight: 700;
  margin-top: var(--space-lg);
  margin-bottom: var(--space-xs);
}

.blog-render :deep(h4) {
  color: var(--c-text-heading);
  font-family: var(--font-display);
  font-weight: 700;
  margin-top: var(--space-md);
}

.blog-render :deep(p) {
  margin: 12px 0;
  word-break: break-word;
}

/* Inline code */
.blog-render :deep(code:not(pre code)) {
  background: #f4ecdc;
  color: #7b4a2d;
  padding: 2px 7px;
  border-radius: 6px;
  font-size: 0.88em;
  font-family: 'Fira Code', 'Consolas', 'Courier New', monospace;
  border: 1px solid #e3d3be;
}

/* Pre code blocks */
.blog-render :deep(pre) {
  position: relative;
  background: #2d2926;
  color: #f5eedf;
  padding: 20px 22px;
  border-radius: 14px 20px 14px 18px;
  overflow-x: auto;
  margin: 18px 0;
  font-size: 0.88rem;
  line-height: 1.65;
  box-shadow: 0 4px 0 0 #201d1b;
  border: 2px solid #3d3732;
}

.blog-render :deep(pre code) {
  background: transparent;
  color: inherit;
  padding: 0;
  border-radius: 0;
  font-size: inherit;
  font-family: 'Fira Code', 'Consolas', 'Courier New', monospace;
}

/* Copy button inside code block */
.blog-render :deep(.code-copy-btn) {
  position: absolute;
  top: 10px;
  right: 12px;
  padding: 4px 10px;
  font-size: 0.72rem;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.12);
  color: #e5ded2;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  user-select: none;
}

.blog-render :deep(.code-copy-btn:hover) {
  background: rgba(255, 255, 255, 0.25);
  color: #fff;
}

.blog-render :deep(.code-copy-btn.copied) {
  background: var(--c-accent-mint);
  color: #fff;
  border-color: #2b7a66;
}

/* Images */
.blog-render :deep(img) {
  max-width: 100%;
  border-radius: var(--radius-sm);
  border: 2px solid var(--c-border-card);
  margin: var(--space-md) 0;
  box-shadow: 0 4px 0 0 var(--c-shadow-btn);
}

/* Blockquote */
.blog-render :deep(blockquote) {
  border-left: 5px solid var(--c-accent-mint);
  background: #f6fbf8;
  padding: 12px 18px;
  margin: var(--space-md) 0;
  color: var(--c-text-body);
  border-radius: 0 12px 12px 0;
}

/* Tables */
.blog-render :deep(table) {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  margin: 18px 0;
  background: #fffdf8;
  border: 2px solid var(--c-border-card);
  border-radius: 12px 18px 12px 16px;
  overflow: hidden;
  box-shadow: 0 3px 0 0 var(--c-shadow-btn);
}

.blog-render :deep(th) {
  background: #f0f7f2;
  color: var(--c-text-heading);
  font-weight: 700;
  padding: 10px 14px;
  text-align: left;
  border-bottom: 2px solid var(--c-border-card);
}

.blog-render :deep(td) {
  padding: 8px 14px;
  border-bottom: 1px solid #ebdccb;
  color: var(--c-text-body);
}

.blog-render :deep(tr:last-child td) {
  border-bottom: none;
}

/* Lists */
.blog-render :deep(ul),
.blog-render :deep(ol) {
  padding-left: 24px;
  margin: 10px 0 16px;
}

.blog-render :deep(li) {
  margin-bottom: 6px;
}

/* Links */
.blog-render :deep(a) {
  color: var(--c-accent-mint);
  text-decoration: underline;
  text-underline-offset: 3px;
  font-weight: 600;
}

.blog-render :deep(a:hover) {
  color: #1e594b;
}

/* Horizontal Rule */
.blog-render :deep(hr) {
  border: none;
  height: 2px;
  background: linear-gradient(90deg, transparent, #ebdccb 20%, #ebdccb 80%, transparent);
  margin: var(--space-xl) 0;
}

/* ============================================================
   Math Formula Elegance (KaTeX)
   ============================================================ */
.blog-render :deep(.katex) {
  font-size: 1.06em;
  font-family: KaTeX_Main, 'Times New Roman', serif;
  line-height: 1.25;
}

.blog-render :deep(.katex-html) {
  color: var(--c-text-heading);
}

/* Inline formula badge */
.blog-render :deep(p > .katex),
.blog-render :deep(li > .katex),
.blog-render :deep(span.katex:not(.katex-display .katex)) {
  display: inline-block;
  vertical-align: -0.15em;
  padding: 1px 5px;
  margin: 0 2px;
  background: rgba(234, 246, 240, 0.7);
  border-radius: 6px;
  border-bottom: 1.5px solid rgba(162, 218, 196, 0.6);
  transition: background 0.15s ease;
}

.blog-render :deep(p > .katex:hover),
.blog-render :deep(li > .katex:hover) {
  background: rgba(220, 244, 234, 0.95);
}

/* Block display formula wrapper */
.blog-render :deep(.katex-display-wrapper) {
  margin: 22px 0;
  position: relative;
  overflow-x: auto;
  padding-top: 12px;
  -webkit-overflow-scrolling: touch;
}

.blog-render :deep(.katex-display-card) {
  position: relative;
  background: #fffdf9;
  border: 2px solid var(--c-border-card);
  border-radius: 14px 22px 14px 20px;
  box-shadow: 0 4px 0 0 var(--c-shadow-btn);
  padding: 20px 24px;
  display: flex;
  justify-content: center;
  align-items: center;
  overflow-x: auto;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.blog-render :deep(.katex-display-card:hover) {
  box-shadow: 0 6px 0 0 var(--c-shadow-btn);
  transform: translateY(-2px);
}

.blog-render :deep(.katex-display-card::before) {
  content: '∑ FORMULA';
  position: absolute;
  top: -11px;
  left: 20px;
  font-size: 0.68rem;
  font-weight: 800;
  color: var(--c-accent-mint);
  background: #e7f5ef;
  padding: 2px 9px;
  border-radius: 6px;
  letter-spacing: 0.08em;
  border: 1px solid #c2e4d5;
  box-shadow: 0 2px 0 0 #b3dac9;
}

.blog-render :deep(.katex-display) {
  margin: 0 !important;
  text-align: center;
}

.blog-render :deep(.katex-error),
.blog-render :deep(.katex-error-box) {
  color: #c94436;
  background: #fdf2f0;
  border: 1px dashed #e8aba3;
  padding: 6px 12px;
  border-radius: 8px;
  font-family: monospace;
  font-size: 0.85em;
}

/* --- Transition --- */
.content-fade-enter-active {
  transition: opacity 0.3s ease;
}

.content-fade-leave-active {
  transition: opacity 0.15s ease;
}

.content-fade-enter-from,
.content-fade-leave-to {
  opacity: 0;
}

/* --- Keyframes --- */
@keyframes skeleton-shimmer {
  0%   { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
</style>
