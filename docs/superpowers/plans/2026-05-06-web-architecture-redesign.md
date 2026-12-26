# 网页架构重构实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 重构zeta-zero.github.io，保留四大分类（主页/休闲/博客/关于），应用动森风格 + 酷炫技术特效

**Architecture:**
- Vue 3 Composition API + Vue Router
- 组件化重构，按页面拆分到独立文件夹
- 全局CSS变量管理动森风格主题
- 引入粒子/动画特效库

**Tech Stack:** Vue 3, Vue Router, CSS3, Particles.js, Spring.js, Marked.js

---

## 文件结构

```
src/
├── components/
│   ├── home/
│   │   ├── HomeView.vue          # 主容器
│   │   ├── ProfileCard.vue       # 个人信息卡片
│   │   ├── RecentPosts.vue       # 近期博客
│   │   └── Widgets.vue           # 小部件
│   ├── blog/
│   │   ├── BlogView.vue          # 主容器
│   │   ├── BlogSidebar.vue       # 侧边栏分类
│   │   └── BlogContent.vue       # 内容区
│   ├── relax/
│   │   ├── RelaxView.vue         # 主容器
│   │   └── GameCard.vue          # 游戏卡片
│   ├── about/
│   │   ├── AboutView.vue         # 主容器
│   │   └── VillagerCard.vue      # 岛民档案卡
│   └── common/
│       └── BncRect.vue           # 通用卡片
├── style.css                     # 全局样式（动森主题）
└── assets/css/default_pc.css     # 保留响应式
```

---

## 博客分类重组映射

| 新分类 | 原有系列 |
|--------|----------|
| 嵌入式 | RTOS、蓝牙(BLE)、STM32、Lua、NRF52、AC5/AC6、BtnManager |
| 工具 | Git命令、Net、Electronic、EDEcrypt |
| 其他 | 综合、神经网络、Office、ProjectEXP、SkillTree、ESF |

---

## 任务列表

### Task 1: 创建全局动森风格CSS变量文件

**Files:**
- Create: `src/assets/css/ac-theme.css`

```css
/* Animal Crossing Theme - Global CSS Variables */
:root {
  /* Primary Colors */
  --ac-yellow: #FFBE0B;
  --ac-yellow-light: #FFD970;
  --ac-green: #6A994E;
  --ac-green-light: #A7C957;
  --ac-blue: #219EBC;
  --ac-orange: #E07A5F;
  --ac-cream: #FFF8E7;
  --ac-white: #FFFFFF;

  /* Card Styling */
  --ac-radius: 20px;
  --ac-radius-sm: 12px;
  --ac-shadow: 4px 4px 0px rgba(0,0,0,0.1);
  --ac-shadow-hover: 6px 6px 0px rgba(0,0,0,0.15);

  /* Typography */
  --ac-font: 'Nunito', sans-serif;

  /* Transitions */
  --ac-transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  --ac-transition-fast: all 0.2s ease-out;

  /* Glass Effect */
  --ac-glass: backdrop-filter: blur(10px);
  --ac-glass-bg: rgba(255, 255, 255, 0.7);
}

/* Bounce Animation Keyframes */
@keyframes ac-bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}

@keyframes ac-float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-15px) rotate(5deg); }
}

@keyframes ac-pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

@keyframes ac-shine {
  0% { left: -100%; }
  100% { left: 100%; }
}

/* 3D Flip Card Keyframes */
@keyframes ac-flip-front {
  0% { transform: rotateY(0deg); }
  100% { transform: rotateY(-180deg); }
}

@keyframes ac-flip-back {
  0% { transform: rotateY(180deg); }
  100% { transform: rotateY(0deg); }
}

/* Gradient Animation */
@keyframes ac-gradient {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}
```

- [ ] **Step 1: 创建文件**

- [ ] **Step 2: 更新 index.html 引入 Google Fonts Nunito**

- [ ] **Step 3: 更新 style.css 导入主题文件**

- [ ] **Step 4: 提交**

```bash
git add src/assets/css/ac-theme.css src/style.css index.html
git commit -m "feat: add Animal Crossing theme CSS variables"
```

---

### Task 2: 创建博客分类重组配置

**Files:**
- Create: `src/blogcfg/categories.json`

```json
{
  "embedded": {
    "title": "嵌入式",
    "icon": "bi-cpu",
    "series": ["rtos", "ble", "stm32", "lua", "nrf52", "ac5toac6", "btnmanager"]
  },
  "tools": {
    "title": "工具",
    "icon": "bi-wrench",
    "series": ["gitcommand", "net", "electronic", "edencrypt"]
  },
  "other": {
    "title": "其他",
    "icon": "bi-folder",
    "series": ["others", "nn", "office", "projectexp", "skilltree", "esf"]
  }
}
```

- [ ] **Step 1: 创建分类配置文件**

- [ ] **Step 2: 提交**

```bash
git add src/blogcfg/categories.json
git commit -m "feat: add blog category configuration"
```

---

### Task 3: 重构 Home 页面组件

**Files:**
- Create: `src/components/home/HomeView.vue`
- Create: `src/components/home/ProfileCard.vue`
- Create: `src/components/home/RecentPosts.vue`
- Create: `src/components/home/Widgets.vue`

**HomeView.vue** - 主容器，三栏布局：
```vue
<template>
  <div class="home-container">
    <div class="home-bg-particles"></div>
    <ProfileCard class="home-profile" />
    <RecentPosts class="home-recent" />
    <Widgets class="home-widgets" />
  </div>
</template>

<style scoped>
.home-container {
  display: grid;
  grid-template-columns: 1fr 2fr 1fr;
  gap: 20px;
  padding: 20px;
  min-height: 100%;
  position: relative;
}

.home-bg-particles {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  background: linear-gradient(135deg, var(--ac-cream), var(--ac-yellow-light), var(--ac-cream));
  background-size: 200% 200%;
  animation: ac-gradient 15s ease infinite;
}

@media (max-width: 800px) {
  .home-container {
    grid-template-columns: 1fr;
    grid-template-rows: auto auto auto;
  }
}
</style>
```

**ProfileCard.vue** - 个人信息卡片：
```vue
<template>
  <div class="profile-card ac-card">
    <div class="profile-avatar">
      <div class="avatar-frame">
        <i class="bi bi-person-fill"></i>
      </div>
    </div>
    <h2 class="profile-name">Zeta-Zero</h2>
    <div class="profile-tags">
      <span class="ac-tag" v-for="tag in ['嵌入式', 'RTOS', '嵌入式']" :key="tag">{{ tag }}</span>
    </div>
  </div>
</template>

<style scoped>
.profile-card {
  background: var(--ac-white);
  border-radius: var(--ac-radius);
  padding: 30px;
  box-shadow: var(--ac-shadow);
  transition: var(--ac-transition);
}

.profile-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--ac-shadow-hover);
}

.avatar-frame {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  background: var(--ac-yellow);
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 20px;
  font-size: 48px;
  color: white;
  border: 4px solid var(--ac-orange);
}
</style>
```

- [ ] **Step 1: 创建 HomeView.vue**

- [ ] **Step 2: 创建 ProfileCard.vue**

- [ ] **Step 3: 创建 RecentPosts.vue（带3D翻转卡片效果）**

- [ ] **Step 4: 创建 Widgets.vue（时间/天气/语录小部件）**

- [ ] **Step 5: 更新 main.js 导入新组件**

- [ ] **Step 6: 提交**

---

### Task 4: 重构 Blog 页面组件

**Files:**
- Create: `src/components/blog/BlogView.vue`
- Create: `src/components/blog/BlogSidebar.vue`
- Create: `src/components/blog/BlogContent.vue`
- Modify: `src/main.js` - 更新路由

**BlogView.vue** - 主容器，左侧边栏 + 右侧内容：
```vue
<template>
  <div class="blog-container">
    <BlogSidebar class="blog-sidebar" />
    <BlogContent class="blog-content" />
  </div>
</template>

<style scoped>
.blog-container {
  display: flex;
  height: 100%;
  gap: 20px;
}

.blog-sidebar {
  flex: 0 0 250px;
  background: var(--ac-glass-bg);
  backdrop-filter: blur(10px);
  border-radius: var(--ac-radius);
  padding: 20px;
}

.blog-content {
  flex: 1;
  background: var(--ac-white);
  border-radius: var(--ac-radius);
  padding: 30px;
  box-shadow: var(--ac-shadow);
  overflow: auto;
}

@media (max-width: 800px) {
  .blog-container {
    flex-direction: column;
  }
  .blog-sidebar {
    flex: none;
  }
}
</style>
```

**BlogSidebar.vue** - 可折叠分类列表：
```vue
<template>
  <div class="blog-sidebar">
    <div
      v-for="category in categories"
      :key="category.key"
      class="sidebar-category"
    >
      <button
        class="category-header ac-btn"
        :class="{ active: selectedCategory === category.key }"
        @click="toggleCategory(category.key)"
      >
        <i :class="category.icon"></i>
        <span>{{ category.title }}</span>
        <i class="bi bi-chevron-down" :class="{ rotated: expandedCategories.has(category.key) }"></i>
      </button>
      <div v-show="expandedCategories.has(category.key)" class="category-items">
        <a
          v-for="blog in category.blogs"
          :key="blog.path"
          class="blog-item"
          :class="{ active: selectedBlog?.path === blog.path }"
          @click="selectBlog(blog)"
        >
          {{ blog.title }}
        </a>
      </div>
    </div>
  </div>
</template>
```

- [ ] **Step 1: 创建 BlogView.vue**

- [ ] **Step 2: 创建 BlogSidebar.vue（毛玻璃 + 折叠动画）**

- [ ] **Step 3: 创建 BlogContent.vue（Notion风格页内加载）**

- [ ] **Step 4: 更新 main.js 导入新Blog组件**

- [ ] **Step 5: 更新 bloglist.vue 逻辑适配新分类**

- [ ] **Step 6: 提交**

---

### Task 5: 重构 Relax 页面组件

**Files:**
- Create: `src/components/relax/RelaxView.vue`
- Create: `src/components/relax/GameCard.vue`

**RelaxView.vue** - 卡片网格布局：
```vue
<template>
  <div class="relax-container">
    <h1 class="relax-title">游戏与作品</h1>
    <div class="relax-grid">
      <GameCard
        v-for="item in gameList"
        :key="item.id"
        :title="item.title"
        :description="item.description"
        :image="item.image"
        :tags="item.tags"
        :link="item.link"
      />
    </div>
  </div>
</template>
```

**GameCard.vue** - 游戏卡片带弹跳效果：
```vue
<template>
  <div class="game-card" @mouseenter="onHover" @mouseleave="onLeave">
    <div class="card-inner" :class="{ flipped: isFlipped }">
      <div class="card-front">
        <img :src="image" :alt="title" class="card-image" />
        <div class="card-body">
          <h3 class="card-title">{{ title }}</h3>
          <p class="card-desc">{{ description }}</p>
          <div class="card-tags">
            <span v-for="tag in tags" :key="tag" class="ac-tag">{{ tag }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
```

- [ ] **Step 1: 创建 RelaxView.vue**

- [ ] **Step 2: 创建 GameCard.vue（悬停弹跳 + 3D效果）**

- [ ] **Step 3: 更新 main.js 导入新组件**

- [ ] **Step 4: 提交**

---

### Task 6: 重构 About 页面组件

**Files:**
- Create: `src/components/about/AboutView.vue`
- Create: `src/components/about/VillagerCard.vue`

**AboutView.vue** - 岛民档案卡风格：
```vue
<template>
  <div class="about-container">
    <VillagerCard class="about-main-card" />
    <div class="about-decoration">
      <i class="bi bi-star-fill"></i>
      <i class="bi bi-flower1"></i>
      <i class="bi bi-snow"></i>
    </div>
  </div>
</template>
```

**VillagerCard.vue** - 动森岛民卡片：
```vue
<template>
  <div class="villager-card">
    <div class="card-frame">
      <div class="frame-corner top-left"></div>
      <div class="frame-corner top-right"></div>
      <div class="frame-corner bottom-left"></div>
      <div class="frame-corner bottom-right"></div>

      <div class="villager-avatar">
        <i class="bi bi-person-circle"></i>
      </div>

      <h2 class="villager-name">{{ name }}</h2>

      <div class="villager-info">
        <div class="info-row">
          <span class="info-label">昵称</span>
          <span class="info-value">{{ nickname }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">生日</span>
          <span class="info-value">{{ birthday }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">兴趣</span>
          <span class="info-value">{{ interests }}</span>
        </div>
      </div>

      <div class="villager-quote">"{{ quote }}"</div>

      <div class="villager-signature">
        <i class="bi bi-pen"></i>
        <span>{{ signature }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.villager-card {
  perspective: 1000px;
}

.card-frame {
  background: linear-gradient(135deg, var(--ac-cream), var(--ac-white));
  border: 4px solid var(--ac-yellow);
  border-radius: 30px;
  padding: 40px;
  box-shadow: 8px 8px 0px var(--ac-orange);
  transition: var(--ac-transition);
}

.villager-card:hover .card-frame {
  transform: rotateY(5deg) rotateX(5deg);
  box-shadow: 12px 12px 0px var(--ac-orange);
}
</style>
```

- [ ] **Step 1: 创建 AboutView.vue**

- [ ] **Step 2: 创建 VillagerCard.vue（视差悬停效果）**

- [ ] **Step 3: 更新 main.js 导入新组件**

- [ ] **Step 4: 提交**

---

### Task 7: 更新全局样式和侧边栏

**Files:**
- Modify: `src/style.css`
- Modify: `src/assets/css/default_pc.css`
- Modify: `src/components/switchover.vue`

- [ ] **Step 1: 更新 style.css 全局样式（动森主题）**

- [ ] **Step 2: 更新 default_pc.css 侧边栏动森风格**

- [ ] **Step 3: 更新 switchover.vue 动森圆角风格**

- [ ] **Step 4: 提交**

---

### Task 8: 添加粒子背景特效

**Files:**
- Create: `src/components/common/ParticleBackground.vue`
- Modify: `src/components/home/HomeView.vue`

- [ ] **Step 1: 创建 ParticleBackground.vue（云朵/星星/叶子漂浮）**

- [ ] **Step 2: 集成到 HomeView**

- [ ] **Step 3: 提交**

---

### Task 9: 博客内容页增强功能

**Files:**
- Create: `src/components/blog/BlogDetail.vue`
- Modify: `src/components/blog/BlogContent.vue`

**BlogDetail.vue** - 博客详情页，含：
- 代码块语法高亮 + 一键复制按钮
- 图片灯箱点击放大
- 侧边目录导航（自动提取标题）

- [ ] **Step 1: 创建代码块复制功能组件**

- [ ] **Step 2: 创建图片灯箱组件**

- [ ] **Step 3: 创建侧边目录导航组件**

- [ ] **Step 4: 创建 BlogDetail.vue 整合所有功能**

- [ ] **Step 5: 更新 BlogContent.vue 使用 BlogDetail**

- [ ] **Step 6: 提交**

---

### Task 10: 测试和响应式验证

- [ ] **Step 1: 测试四大页面加载**

- [ ] **Step 2: 测试博客分类切换**

- [ ] **Step 3: 测试3D翻转卡片效果**

- [ ] **Step 4: 测试粒子背景**

- [ ] **Step 5: 测试响应式（手机端）**

- [ ] **Step 6: 提交最终版本**

```bash
git add -A
git commit -m "feat: complete Animal Crossing style website redesign"
```

---

## 验证命令

测试页面加载：
```bash
npm run dev
# 访问 http://localhost:5173
# 测试 /, /blog, /relax, /about 四个路由
```

测试响应式：
```bash
# Chrome DevTools -> Toggle device toolbar
# 测试 375px, 768px, 1280px 宽度
```