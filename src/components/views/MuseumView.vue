<script setup>
import { ref, computed } from 'vue'
import BlogExhibit from '../shared/BlogExhibit.vue'
import { blogSeries, blogArticles } from '../../data/islandData.js'

const series = blogSeries
const articles = blogArticles

const activeSeries = ref('all')
const selectedArticle = ref(null)
const searchQuery = ref('')

const seriesCounts = computed(() => {
  const counts = { all: articles.length }
  series.forEach(s => {
    counts[s.id] = articles.filter(a => a.series === s.id).length
  })
  return counts
})

const filteredArticles = computed(() => {
  let list = articles
  if (activeSeries.value !== 'all') {
    list = list.filter(a => a.series === activeSeries.value)
  }
  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase().trim()
    list = list.filter(a =>
      a.title.toLowerCase().includes(q) ||
      a.slug.toLowerCase().includes(q)
    )
  }
  return list
})

const activeSeriesInfo = computed(() =>
  series.find(s => s.id === activeSeries.value)
)

const currentSeriesArticles = computed(() => {
  if (!selectedArticle.value) return []
  return articles.filter(a => a.series === selectedArticle.value.series)
})

const prevArticle = computed(() => {
  if (!selectedArticle.value) return null
  const list = currentSeriesArticles.value
  const idx = list.findIndex(a => a.slug === selectedArticle.value.slug)
  return idx > 0 ? list[idx - 1] : null
})

const nextArticle = computed(() => {
  if (!selectedArticle.value) return null
  const list = currentSeriesArticles.value
  const idx = list.findIndex(a => a.slug === selectedArticle.value.slug)
  return idx < list.length - 1 ? list[idx + 1] : null
})

function selectArticle(article) {
  selectedArticle.value = article
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function goBack() {
  selectedArticle.value = null
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function getSeriesHall(seriesId) {
  const s = series.find(item => item.id === seriesId)
  return s ? s.hall : '展品'
}
</script>

<template>
  <div class="museum-view">
    <div class="museum-header">
      <h1 class="view-title">
        <img src="/assets/icons/museum-building.svg" width="36" height="36" alt="" />
        博物馆
      </h1>
      <p class="view-sub">知识的珍藏殿堂，7 大主题展馆收录 {{ articles.length }} 件展品</p>
    </div>

    <!-- Decorative fireflies -->
    <div class="fireflies" aria-hidden="true">
      <div
        v-for="i in 8"
        :key="i"
        class="firefly"
        :style="{
          left: (4 + i * 11) + '%',
          top: (3 + (i % 3) * 14) + '%',
          animationDelay: (i * 1.6) + 's',
          animationDuration: (4 + (i % 3)) + 's',
        }"
      ></div>
    </div>

    <!-- Detail View Mode -->
    <div v-if="selectedArticle" class="article-display">
      <div class="article-nav-bar">
        <button class="btn-3d back-btn" @click="goBack">
          ← 回到展厅
        </button>
        <div class="breadcrumb-trail">
          <span class="trail-hall">{{ getSeriesHall(selectedArticle.series) }}</span>
          <span class="trail-sep">/</span>
          <span class="trail-title">{{ selectedArticle.title }}</span>
        </div>
      </div>

      <div class="article-content card">
        <header class="article-header">
          <div class="article-badge-row">
            <span class="article-tag">
              <img
                :src="`/assets/icons/series-${selectedArticle.series}.svg`"
                @error="$event.target.src='/assets/icons/series-default.svg'"
                width="16"
                height="16"
                alt=""
              />
              {{ getSeriesHall(selectedArticle.series) }}
            </span>
            <span v-if="selectedArticle.modtime" class="article-time">
              📅 更新于 {{ selectedArticle.modtime }}
            </span>
          </div>
          <h2 class="article-main-title">{{ selectedArticle.title }}</h2>
        </header>

        <BlogExhibit :slug="selectedArticle.slug" />

        <!-- Bottom Pager -->
        <footer class="article-footer-pager">
          <button
            v-if="prevArticle"
            class="btn-3d pager-btn prev"
            @click="selectArticle(prevArticle)"
          >
            ← 上一篇：{{ prevArticle.title }}
          </button>
          <button
            v-if="nextArticle"
            class="btn-3d pager-btn next"
            @click="selectArticle(nextArticle)"
          >
            下一篇：{{ nextArticle.title }} →
          </button>
          <button class="btn-3d pager-btn back" @click="goBack">
            ↑ 回到展品列表
          </button>
        </footer>
      </div>
    </div>

    <!-- Grid / Catalog Mode -->
    <div v-else class="catalog-view">
      <!-- Search Bar -->
      <div class="search-box card">
        <span class="search-icon">🔍</span>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="在展馆中搜寻展品（标题 / 关键词）..."
          class="search-input"
        />
        <button
          v-if="searchQuery"
          class="search-clear"
          @click="searchQuery = ''"
          title="清空搜索"
        >
          ✕
        </button>
      </div>

      <!-- Filter buttons -->
      <div class="museum-halls">
        <button
          class="btn-3d hall-btn"
          :class="{ 'btn-3d-mint active-hall': activeSeries === 'all' }"
          @click="activeSeries = 'all'"
        >
          全部展品 ({{ seriesCounts.all }})
        </button>
        <button
          v-for="s in series"
          :key="s.id"
          class="btn-3d hall-btn"
          :class="{ 'btn-3d-mint active-hall': activeSeries === s.id }"
          @click="activeSeries = s.id"
        >
          <img
            :src="`/assets/icons/series-${s.id}.svg`"
            @error="$event.target.src='/assets/icons/series-default.svg'"
            class="hall-tab-icon"
            width="18"
            height="18"
            alt=""
          />
          {{ s.hall }} ({{ seriesCounts[s.id] || 0 }})
        </button>
      </div>

      <!-- Hall info card -->
      <div v-if="activeSeriesInfo" class="hall-info card">
        <div class="hall-info-badge">
          <img
            :src="`/assets/icons/series-${activeSeriesInfo.id}.svg`"
            @error="$event.target.src='/assets/icons/series-default.svg'"
            width="28"
            height="28"
            alt=""
          />
        </div>
        <div class="hall-info-text">
          <h3>{{ activeSeriesInfo.hall }} · {{ activeSeriesInfo.name }}</h3>
          <p>{{ activeSeriesInfo.desc }}</p>
        </div>
      </div>

      <!-- Exhibit grid -->
      <div v-if="filteredArticles.length > 0" class="exhibit-grid">
        <div
          v-for="article in filteredArticles"
          :key="article.slug"
          class="exhibit-item card"
          @click="selectArticle(article)"
        >
          <div class="exhibit-icon-wrap">
            <img
              :src="`/assets/icons/series-${article.series}.svg`"
              @error="$event.target.src='/assets/icons/series-default.svg'"
              class="exhibit-icon"
              width="32"
              height="32"
              alt=""
            />
          </div>
          <div class="exhibit-body">
            <div class="exhibit-hall-tag">{{ getSeriesHall(article.series) }}</div>
            <div class="exhibit-name">{{ article.title }}</div>
            <div v-if="article.modtime" class="exhibit-date">{{ article.modtime }}</div>
          </div>
          <div class="exhibit-arrow" aria-hidden="true">→</div>
        </div>
      </div>

      <!-- Empty state -->
      <div v-else class="empty-state card">
        <div class="empty-icon">🏝️</div>
        <h3>展厅空空如也</h3>
        <p>没有找到匹配 “{{ searchQuery }}” 的展品，换个词试试看？</p>
        <button class="btn-3d" @click="searchQuery = ''; activeSeries = 'all'">
          重置全部筛选
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.museum-view {
  max-width: 900px;
  margin: 0 auto;
  padding: var(--space-lg);
  position: relative;
  animation: fade-in-up 0.5s ease;
}

.view-title {
  font-size: 2.2rem;
  font-family: var(--font-display);
  font-weight: 800;
  color: var(--c-text-heading);
  margin-bottom: var(--space-xs);
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.view-title img {
  display: block;
  flex-shrink: 0;
}

.view-sub {
  color: var(--c-text-muted);
  font-size: 1rem;
  margin-bottom: var(--space-md);
}

/* Fireflies */
.fireflies {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 0;
}

.firefly {
  position: absolute;
  width: 6px;
  height: 6px;
  background: var(--card-yellow);
  border-radius: 50%;
  box-shadow: 0 0 8px 3px rgba(247, 205, 103, 0.65);
  animation: firefly-blink 5s ease-in-out infinite;
}

/* Search Box */
.search-box {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  margin-bottom: var(--space-md);
  background: var(--c-bg-content);
  border: 2px solid var(--c-border-card);
  border-radius: 14px 20px 14px 18px;
}

.search-icon {
  font-size: 1.1rem;
  opacity: 0.7;
}

.search-input {
  flex: 1;
  border: none;
  background: transparent;
  font-family: var(--font-body);
  font-size: 0.95rem;
  color: var(--c-text-heading);
  outline: none;
}

.search-input::placeholder {
  color: var(--c-text-light);
}

.search-clear {
  border: none;
  background: rgba(0, 0, 0, 0.06);
  color: var(--c-text-muted);
  width: 22px;
  height: 22px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  transition: background var(--transition-press);
}

.search-clear:hover {
  background: rgba(0, 0, 0, 0.14);
}

/* Filter buttons */
.museum-halls {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: var(--space-md);
  position: relative;
  z-index: 1;
}

.hall-btn {
  padding: 8px 16px;
  font-size: 0.85rem;
}

.hall-tab-icon {
  margin-right: 4px;
  vertical-align: middle;
}

/* Hall info */
.hall-info {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 14px 20px;
  margin-bottom: var(--space-md);
  background: #f7fbf8;
  border: 2px solid #d4e8de;
  border-radius: 16px 24px 16px 22px;
}

.hall-info-badge {
  width: 48px;
  height: 48px;
  border-radius: 12px 18px 14px 16px;
  background: #e1f2eb;
  border: 1px solid #c2e2d4;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 3px 0 0 #b3d9c8;
}

.hall-info-text h3 {
  color: var(--c-text-heading);
  font-size: 1.05rem;
  margin-bottom: 2px;
  font-family: var(--font-display);
  font-weight: 700;
}

.hall-info-text p {
  font-size: 0.88rem;
  color: var(--c-text-body);
  margin: 0;
}

/* Exhibit grid */
.exhibit-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 14px;
}

.exhibit-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  cursor: pointer;
  background: var(--c-bg-content);
  border: 2px solid var(--c-border-card);
  border-radius: 14px 22px 16px 20px;
  box-shadow: 0 4px 0 0 var(--c-shadow-btn);
  transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease, border-color 0.2s ease;
  position: relative;
}

.exhibit-item:hover {
  transform: translateY(-4px);
  box-shadow: 0 7px 0 0 var(--c-shadow-btn);
  border-color: #c7ded5;
}

.exhibit-item:active {
  transform: translateY(1px);
  box-shadow: 0 1px 0 0 var(--c-shadow-btn);
}

.exhibit-icon-wrap {
  width: 44px;
  height: 44px;
  border-radius: 12px 16px 12px 16px;
  background: #f2f8f5;
  border: 1.5px solid #d4e8de;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.exhibit-body {
  flex: 1;
  min-width: 0;
}

.exhibit-hall-tag {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--c-accent-mint);
  text-transform: uppercase;
  letter-spacing: 0.03em;
  margin-bottom: 2px;
}

.exhibit-name {
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--c-text-heading);
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.exhibit-date {
  font-size: 0.75rem;
  color: var(--c-text-light);
  margin-top: 3px;
}

.exhibit-arrow {
  color: var(--c-text-light);
  font-weight: bold;
  font-size: 1.1rem;
  opacity: 0.4;
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.exhibit-item:hover .exhibit-arrow {
  opacity: 1;
  transform: translateX(3px);
  color: var(--c-accent-mint);
}

/* Article detail view */
.article-display {
  animation: fade-in-up 0.4s ease;
}

.article-nav-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
  flex-wrap: wrap;
  gap: 10px;
}

.breadcrumb-trail {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.85rem;
  color: var(--c-text-muted);
}

.trail-hall {
  font-weight: 700;
  color: var(--c-accent-mint);
}

.trail-title {
  color: var(--c-text-heading);
  font-weight: 600;
}

.article-content {
  padding: clamp(16px, 3.5vw, 36px);
  background: var(--c-bg-content);
  border: 2px solid var(--c-border-card);
  border-radius: 18px 28px 20px 26px;
  box-shadow: 0 6px 0 0 var(--c-shadow-btn);
}

.article-header {
  border-bottom: 2px dashed #e8dccb;
  padding-bottom: var(--space-md);
  margin-bottom: var(--space-lg);
}

.article-badge-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.article-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: #e7f5ef;
  color: var(--c-accent-mint);
  font-size: 0.78rem;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: var(--radius-pill);
  border: 1px solid #c8e7da;
}

.article-time {
  font-size: 0.8rem;
  color: var(--c-text-light);
}

.article-main-title {
  font-size: clamp(1.4rem, 2.5vw, 1.9rem);
  color: var(--c-text-heading);
  font-family: var(--font-display);
  font-weight: 800;
  line-height: 1.35;
}

.article-footer-pager {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: var(--space-2xl);
  padding-top: var(--space-lg);
  border-top: 2px dashed #e8dccb;
}

.pager-btn {
  font-size: 0.82rem;
  padding: 8px 16px;
}

/* Empty State */
.empty-state {
  text-align: center;
  padding: 48px 20px;
  background: var(--c-bg-content);
  border: 2px dashed var(--c-border-card);
  border-radius: 16px 24px 16px 24px;
}

.empty-icon {
  font-size: 2.5rem;
  margin-bottom: 10px;
}

.empty-state h3 {
  font-size: 1.2rem;
  color: var(--c-text-heading);
  margin-bottom: 6px;
}

.empty-state p {
  color: var(--c-text-muted);
  font-size: 0.9rem;
  margin-bottom: 16px;
}

@media (max-width: 600px) {
  .exhibit-grid {
    grid-template-columns: 1fr;
  }
  .article-nav-bar {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
