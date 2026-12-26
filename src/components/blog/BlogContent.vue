<script setup>
import { shallowRef, watch, markRaw, computed, ref, nextTick, onUnmounted } from 'vue'
import Lightbox from '../common/Lightbox.vue'

const props = defineProps({
  blog: {
    type: Object,
    default: null
  }
})

const blogComponent = shallowRef(null)
const isLoading = ref(false)

// Table of contents
const toc = ref([])
const activeHeadingId = ref('')

// Lightbox state
const lightboxVisible = ref(false)
const lightboxImages = ref([])
const lightboxInitialIndex = ref(0)

// Content ref for DOM manipulation
const contentRef = ref(null)

watch(() => props.blog, async (newBlog) => {
  if (newBlog && newBlog.component) {
    blogComponent.value = markRaw(newBlog.component)
  } else if (newBlog && newBlog.Blog) {
    isLoading.value = true
    try {
      const mod = await newBlog.Blog()
      blogComponent.value = markRaw(mod.default)
    } catch (err) {
      console.error(err)
    } finally {
      isLoading.value = false
    }
  } else {
    blogComponent.value = null
  }
  // Reset TOC and state when blog changes
  toc.value = []
  activeHeadingId.value = ''
}, { immediate: true })

// Watch for blog component changes to extract TOC and add enhancements
watch(blogComponent, async () => {
  await nextTick()
  if (blogComponent.value) {
    setTimeout(() => {
      extractToc()
      addCopyButtons()
      addImageLightbox()
    }, 100)
  }
})

// Intersection observer for active heading tracking
let observer = null

function extractToc() {
  if (!contentRef.value) return

  const headings = contentRef.value.querySelectorAll('h1, h2, h3')
  toc.value = []

  headings.forEach((heading, index) => {
    // Generate id if not present
    if (!heading.id) {
      heading.id = `heading-${index}`
    }

    toc.value.push({
      id: heading.id,
      text: heading.textContent,
      level: parseInt(heading.tagName.substring(1))
    })
  })

  // Setup intersection observer for active heading
  setupHeadingObserver()
}

function setupHeadingObserver() {
  if (observer) {
    observer.disconnect()
  }

  if (!contentRef.value || toc.value.length === 0) return

  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          activeHeadingId.value = entry.target.id
        }
      })
    },
    {
      rootMargin: '-80px 0px -70% 0px',
      threshold: 0
    }
  )

  toc.value.forEach((item) => {
    const el = contentRef.value.querySelector(`#${item.id}`)
    if (el) {
      observer.observe(el)
    }
  })
}

function scrollToHeading(id) {
  const el = contentRef.value.querySelector(`#${id}`)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

// Track added elements for cleanup
let addedCopyButtons = []
let addedImageListeners = []

function addCopyButtons() {
  if (!contentRef.value) return

  // Clean up existing copy buttons
  addedCopyButtons.forEach((btn) => {
    btn.remove()
  })
  addedCopyButtons = []

  const codeBlocks = contentRef.value.querySelectorAll('pre')

  codeBlocks.forEach((pre) => {
    // Check if button already exists
    if (pre.querySelector('.copy-btn')) return

    // Create copy button
    const btn = document.createElement('button')
    btn.className = 'copy-btn'
    btn.title = '复制代码'
    btn.innerHTML = '<i class="bi bi-clipboard"></i>'

    btn.addEventListener('click', async () => {
      const code = pre.querySelector('code')
      if (code) {
        try {
          await navigator.clipboard.writeText(code.textContent || '')
          btn.innerHTML = '<i class="bi bi-check"></i>'
          btn.classList.add('copied')

          setTimeout(() => {
            btn.innerHTML = '<i class="bi bi-clipboard"></i>'
            btn.classList.remove('copied')
          }, 2000)
        } catch (err) {
          console.error('Failed to copy:', err)
        }
      }
    })

    pre.style.position = 'relative'
    pre.appendChild(btn)
    addedCopyButtons.push(btn)
  })
}

function addImageLightbox() {
  if (!contentRef.value) return

  // Clean up existing image listeners
  addedImageListeners.forEach(({ img, handler }) => {
    img.removeEventListener('click', handler)
  })
  addedImageListeners = []

  const images = contentRef.value.querySelectorAll('img')
  const imageArray = []

  images.forEach((img) => {
    // Make image clickable
    img.style.cursor = 'pointer'
    const handler = () => {
      lightboxImages.value = imageArray
      lightboxInitialIndex.value = imageArray.findIndex((item) => item.src === img.src)
      if (lightboxInitialIndex.value === -1) lightboxInitialIndex.value = 0
      lightboxVisible.value = true
    }
    img.addEventListener('click', handler)
    addedImageListeners.push({ img, handler })

    imageArray.push({
      src: img.src,
      alt: img.alt || ''
    })
  })
}

function closeLightbox() {
  lightboxVisible.value = false
}

onUnmounted(() => {
  if (observer) {
    observer.disconnect()
  }
  // Clean up added elements
  addedCopyButtons.forEach((btn) => {
    btn.remove()
  })
  addedImageListeners.forEach(({ img, handler }) => {
    img.removeEventListener('click', handler)
  })
})
</script>

<template>
  <div class="blog-content-wrapper">
    <!-- Table of Contents Sidebar -->
    <nav
      v-if="toc.length > 0"
      class="blog-toc"
      :class="{ 'has-toc': toc.length > 0 }"
    >
      <div class="toc-header">
        <i class="bi bi-list-ul"></i>
        <span>目录</span>
      </div>
      <ul class="toc-list">
        <li
          v-for="item in toc"
          :key="item.id"
          :class="['toc-item', `toc-level-${item.level}`, { active: activeHeadingId === item.id }]"
        >
          <a :href="`#${item.id}`" @click.prevent="scrollToHeading(item.id)">
            {{ item.text }}
          </a>
        </li>
      </ul>
    </nav>

    <!-- Main Content -->
    <div class="blog-content" ref="contentRef">
      <div v-if="!blog" class="blog-content-empty">
        <div class="empty-message">
          <i class="bi bi-book"></i>
          <p>选择一篇博客开始阅读</p>
        </div>
      </div>
      <div v-else-if="isLoading" class="blog-content-loading">
        <div class="loading-spinner">
          <i class="bi bi-arrow-repeat spin"></i>
          <p>加载中...</p>
        </div>
      </div>
      <div v-else class="blog-content-inner">
        <component :is="blogComponent" />
      </div>
    </div>

    <!-- Lightbox -->
    <Lightbox
      :images="lightboxImages"
      :initial-index="lightboxInitialIndex"
      :visible="lightboxVisible"
      @close="closeLightbox"
    />
  </div>
</template>

<style scoped>
.blog-content-wrapper {
  display: flex;
  height: 100%;
  gap: 10px;
  position: relative;
}

/* Table of Contents */
.blog-toc {
  width: 200px;
  min-width: 200px;
  flex-shrink: 0;
  background: var(--ac-cream);
  border-radius: var(--ac-radius-md);
  padding: 16px;
  box-shadow: var(--ac-card-shadow);
  max-height: 100%;
  overflow-y: auto;
  position: sticky;
  top: 0;
  align-self: flex-start;
}

.toc-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  color: var(--ac-green);
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 2px solid var(--ac-green);
  font-size: 16px;
}

.toc-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.toc-item {
  margin-bottom: 6px;
}

.toc-item a {
  display: block;
  padding: 6px 10px;
  border-radius: var(--ac-radius-md);
  color: #555;
  text-decoration: none;
  font-size: 13px;
  transition: all 0.3s var(--ac-bounce-easing);
  border-left: 3px solid transparent;
}

.toc-item a:hover {
  background: rgba(106, 153, 78, 0.1);
  color: var(--ac-green);
}

.toc-item.active a {
  background: var(--ac-yellow);
  color: #333;
  font-weight: 600;
  border-left-color: var(--ac-orange-red);
}

.toc-level-1 {
  padding-left: 0;
}

.toc-level-2 {
  padding-left: 8px;
}

.toc-level-3 {
  padding-left: 16px;
}

.toc-level-2 a,
.toc-level-3 a {
  font-size: 12px;
}

/* Main Content Area */
.blog-content {
  flex: 1;
  height: 100%;
  overflow: auto;
  background-color: #fff;
  border-radius: 10px;
  box-shadow: 0px 0px 4px 0px #bbb;
  min-width: 0;
}

.blog-content-empty {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.blog-content-loading {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.loading-spinner {
  text-align: center;
  color: #999;
}

.loading-spinner i {
  font-size: 48px;
  margin-bottom: 16px;
}

.loading-spinner p {
  font-size: 16px;
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.empty-message {
  text-align: center;
  color: #999;
}

.empty-message i {
  font-size: 48px;
  margin-bottom: 16px;
}

.empty-message p {
  font-size: 16px;
}

.blog-content-inner {
  height: 100%;
  text-align: left;
  padding: 30px;
}

.blog-content-inner :deep(.markdown-body h1),
.blog-content-inner :deep(.markdown-body h2),
.blog-content-inner :deep(.markdown-body h3) {
  padding: 10px 0px;
}

.blog-content-inner :deep(.markdown-body h6) {
  font-weight: bold;
  padding-top: 10px;
  padding-bottom: 10px;
  color: #555;
}

.blog-content-inner :deep(.markdown-body p) {
  margin-left: 20px;
}

.blog-content-inner :deep(.markdown-body .md-blog-details) {
  padding: 0px;
}

.blog-content-inner :deep(.markdown-body .md-blog-details .md-blog-summary) {
  padding: 0px 10px 10px 10px;
  color: gray;
}

.blog-content-inner :deep(.markdown-body table) {
  margin: 20px;
  min-width: 40vw;
}

.blog-content-inner :deep(.markdown-body table tbody tr td),
.blog-content-inner :deep(.markdown-body table thead tr th) {
  padding: 6px;
  border: 1px solid black;
}

.blog-content-inner :deep(.markdown-body table thead tr th) {
  background-color: #219ebc;
  color: white;
}

.blog-content-inner :deep(.markdown-body ul) {
  margin-left: 16px;
}

.blog-content-inner :deep(.markdown-body ul > li) {
  list-style-type: disc;
}

.blog-content-inner :deep(.markdown-body ul li > ul li) {
  list-style-type: circle;
  margin-left: -10px;
}

.blog-content-inner :deep(.markdown-body ul li > ul li > ul li) {
  list-style-type: '- ';
  margin-left: -20px;
}

.blog-content-inner :deep(.markdown-body ol > li) {
  list-style-type: decimal;
}

/* Code Block Copy Button */
.blog-content-inner :deep(pre) {
  position: relative;
  padding-top: 40px !important;
}

.blog-content-inner :deep(.copy-btn) {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 32px;
  height: 32px;
  border-radius: var(--ac-radius-md);
  border: none;
  background: var(--ac-yellow);
  color: #333;
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s var(--ac-bounce-easing);
  box-shadow: 2px 2px 0px rgba(0, 0, 0, 0.15);
  opacity: 0;
  z-index: 5;
}

.blog-content-inner :deep(pre:hover .copy-btn) {
  opacity: 1;
}

.blog-content-inner :deep(.copy-btn:hover) {
  transform: translateY(-2px);
  box-shadow: 3px 3px 0px rgba(0, 0, 0, 0.2);
}

.blog-content-inner :deep(.copy-btn.copied) {
  background: var(--ac-green);
  color: white;
}

/* Responsive */
@media screen and (max-width: 1024px) {
  .blog-toc {
    display: none;
  }
}

@media screen and (max-width: 768px) {
  .blog-content-wrapper {
    flex-direction: column;
  }

  .blog-content-inner {
    padding: 20px;
  }
}
</style>
