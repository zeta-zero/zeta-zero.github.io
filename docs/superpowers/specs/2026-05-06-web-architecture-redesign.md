# 网页架构重构设计文档

**日期：** 2026-05-06
**目标：** 重构zeta-zero.github.io，保留四大分类（主页/休闲/博客/关于），应用动物森友会风格

---

## 设计风格

### 动森风格规范

| 元素 | 规格 |
|------|------|
| 主色调 | `#FFBE0B`（黄）、`#6A994E`（绿）、`#219EBC`（蓝）、`#E07A5F`（橙红） |
| 圆角 | `border-radius: 20px` |
| 卡片阴影 | `box-shadow: 4px 4px 0px rgba(0,0,0,0.1)` |
| 字体 | Google Fonts - "Nunito"（圆润可爱） |
| 悬停动画 | `transform: translateY(-4px)` + 弹跳效果 |
| 背景 | 淡黄色渐变 `#FFF8E7` |

---

## 页面结构

### Home `/`

**布局：** 三栏卡片网格

| 区域 | 内容 |
|------|------|
| 左栏 | 头像卡片 + 基本信息（名字/昵称/兴趣标签） |
| 中栏 | 近期博客3篇预览卡片 |
| 右栏 | 小部件：当前时间/天气/趣味语录 |

**装饰：** 背景漂浮云朵图标

---

### Blog `/blog`

**布局：** 左侧边栏 + 右侧内容区（3:1）

**分类重组：**

| 分类 | 包含内容 |
|------|----------|
| 嵌入式 | RTOS、蓝牙、STM32、Lua、NRF52、AC5/AC6 |
| 工具 | Git命令、VSCode、Net |
| 其他 | 综合、神经网络、Office、ProjectEXP、SkillTree |

**左侧边栏：**
- 可折叠分类
- 悬停高亮效果
- 当前选中项动森黄背景

**右侧内容区：**
- 博客文章列表
- 标签显示
- 点击加载博客详情

---

### Relax `/relax`

**布局：** 卡片网格（自适应2-4列）

**卡片类型：**

| 类型 | 内容 |
|------|------|
| 游戏 | 2048 |
| 作品 | 个人项目展示（带截图/描述） |

**卡片样式：**
- 图片顶部
- 标题 + 简介
- 标签（游戏/作品）
- 悬停弹跳效果

---

### About `/about`

**风格：** 动森岛民档案卡

**布局：**
- 大头像框（带装饰边框）
- 个人信息表格
  - 名字
  - 昵称
  - 生日
  - 兴趣
  - 签名语
- 可爱装饰元素（星星/叶子图标）

---

## 技术实现

### 技术栈
- Vue 3 + Composition API
- Vue Router
- CSS3（无额外框架）

### 组件结构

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
├── style.css                     # 全局样式
└── assets/css/default_pc.css     # 保留响应式
```

---

## 实施步骤

1. 创建全局动森风格CSS变量
2. 重构Home页面组件
3. 重构Blog页面（分类重组）
4. 重构Relax页面
5. 重构About页面（岛民卡风格）
6. 更新侧边栏样式
7. 测试响应式