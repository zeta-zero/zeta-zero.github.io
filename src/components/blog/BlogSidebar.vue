<script setup>
import { ref, shallowRef, onMounted, markRaw } from 'vue'
import categories from '/src/blogcfg/categories.json'

const emit = defineEmits(['select-blog'])

const BlogSets = shallowRef(new Map())
const expandedCategories = ref(new Set())
const selectedBlog = ref(null)

const iconMap = {
  'bi-cpu': 'bi-cpu',
  'bi-wrench': 'bi-wrench',
  'bi-folder': 'bi-folder'
}

function SetBlogSerial(_name, _title) {
  BlogSets.value.set(_name, { Title: _title, List: [] })
}

function AddToBlog(_head, _data, category) {
  try {
    let name = _head['series']
    if (BlogSets.value.has(name) == false) {
      name = 'others'
    }
    const info = new Map()
    info.set('title', _head['title'])
    info.set('date', _head['modtime'])
    const blogset = BlogSets.value.get(name)
    if (blogset) {
      blogset.List.push({ Info: info, Blog: _data, Category: category })
    }
  } catch (err) {
    console.log(err)
  }
}

function SortOfBlog() {
  BlogSets.value.forEach((value) => {
    value.List.sort((item1, item2) => {
      const a = item1.Info.get('date')
      const b = item2.Info.get('date')
      if (a < b) return 1
      else if (a > b) return -1
      else return 0
    })
  })
}

async function onLoadByToml() {
  try {
    // Load serial info first to get series mapping
    const serialListModule = import.meta.glob("/src/blogs/**/serialinfo.toml")
    const serialPromises = Object.values(serialListModule).map((serial) => {
      return serial().then((info) => {
        SetBlogSerial(info.default.Type, info.default.Title)
      })
    })

    // Load blog info and content
    const srcbloginfolist = import.meta.glob("/src/blogs/**/bloginfo.toml")
    const srcblogdatalist = import.meta.glob("/src/blogs/**/blog.md")

    const promises = Object.values(srcbloginfolist).map((bloginfo) => {
      const blogfile = bloginfo.name.replace('bloginfo.toml', 'blog.md')
      let blogdata = null
      for (const element of Object.values(srcblogdatalist)) {
        if (element.name === blogfile) {
          blogdata = element
          break
        }
      }
      return bloginfo().then((info) => {
        const content = info.default
        // Determine category based on path
        const path = bloginfo.name
        let category = 'other'
        for (const [catKey, catValue] of Object.entries(categories)) {
          for (const catPath of catValue.paths) {
            if (path.startsWith(catPath)) {
              category = catKey
              break
            }
          }
        }
        AddToBlog(content, blogdata, category)
      })
    })

    await Promise.all([...serialPromises, ...promises])
    SortOfBlog()
  } catch (error) {
    console.error(error)
  }
}

function toggleCategory(categoryKey) {
  if (expandedCategories.value.has(categoryKey)) {
    expandedCategories.value.delete(categoryKey)
  } else {
    expandedCategories.value.add(categoryKey)
  }
}

function selectBlog(blog, category) {
  selectedBlog.value = blog
  // Load the actual component
  if (blog.Blog) {
    blog.Blog().then((mod) => {
      blog.component = mod.default
      emit('select-blog', blog)
    })
  }
}

onMounted(async () => {
  await onLoadByToml()
  // Expand first category by default
  const firstCat = Object.keys(categories)[0]
  expandedCategories.value.add(firstCat)
})
</script>

<template>
  <div class="blog-sidebar">
    <div class="sidebar-header">
      <h3>博客分类</h3>
    </div>
    <div class="sidebar-content">
      <div class="accordion accordion-flush" id="sidebar-accordion">
        <div v-for="(cat, catKey) in categories" :key="catKey" class="accordion-item">
          <h2 class="accordion-header" :id="'heading-' + catKey">
            <button
              class="accordion-button collapsed"
              :class="{ collapsed: !expandedCategories.has(catKey) }"
              type="button"
              data-bs-toggle="collapse"
              :data-bs-target="'#collapse-' + catKey"
              aria-expanded="false"
              :aria-controls="'collapse-' + catKey"
              @click="toggleCategory(catKey)"
            >
              <i :class="cat.icon"></i>
              <span class="category-title">{{ cat.title }}</span>
            </button>
          </h2>
          <div
            :id="'collapse-' + catKey"
            class="accordion-collapse collapse"
            :class="{ show: expandedCategories.has(catKey) }"
            :aria-labelledby="'heading-' + catKey"
            data-bs-parent="#sidebar-accordion"
          >
            <div class="accordion-body">
              <template v-for="(blogset, index) in BlogSets" :key="'blogset-' + index">
                <a
                  v-for="(blogitem, subindex) in blogset.List.filter(b => b.Category === catKey)"
                  :key="'blog-' + subindex"
                  href="#"
                  class="blog-item-link"
                  :class="{ active: selectedBlog === blogitem }"
                  @click.prevent="selectBlog(blogitem, catKey)"
                >
                  <div class="blog-item-title">{{ blogitem.Info.get('title') }}</div>
                  <div class="blog-item-date">{{ blogitem.Info.get('date') }}</div>
                </a>
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.blog-sidebar {
  height: 100%;
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: 10px;
  box-shadow: 0px 0px 4px 0px #bbb;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  padding: 16px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.1);
}

.sidebar-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: bold;
  color: #333;
}

.sidebar-content {
  flex: 1;
  overflow-y: auto;
  padding-bottom: 20px;
}

.accordion-button {
  background: transparent;
  border: none;
  box-shadow: none;
  padding: 12px 16px;
  font-weight: bold;
  color: #333;
  display: flex;
  align-items: center;
  gap: 10px;
}

.accordion-button::after {
  display: none;
}

.accordion-button:not(.collapsed) {
  background: transparent;
  color: var(--z-leftbar-btn-secondry, #6a994e);
}

.accordion-button i {
  font-size: 18px;
}

.category-title {
  flex: 1;
  text-align: left;
}

.accordion-body {
  padding: 0;
}

.blog-item-link {
  display: block;
  padding: 10px 16px 10px 32px;
  color: #333;
  text-decoration: none;
  border-left: 3px solid transparent;
  transition: all 0.2s ease;
}

.blog-item-link:hover {
  background: rgba(106, 153, 78, 0.1);
  color: var(--z-leftbar-btn-secondry, #6a994e);
  font-weight: bold;
}

.blog-item-link.active {
  background: rgba(255, 200, 87, 0.3);
  border-left-color: #f4d35e;
  color: #333;
  font-weight: bold;
}

.blog-item-title {
  font-weight: bold;
  margin-bottom: 4px;
}

.blog-item-date {
  font-size: small;
  color: gray;
}

.accordion-item {
  background: transparent;
  border: none;
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
}

.accordion-collapse.collapse {
  display: none;
}

.accordion-collapse.collapse.show {
  display: block;
}

@media screen and (max-width: 768px) {
  .blog-sidebar {
    position: fixed;
    left: 0;
    top: 0;
    width: 280px;
    height: 100vh;
    z-index: 1000;
    transform: translateX(-100%);
    transition: transform 0.3s ease;
    border-radius: 0;
  }

  .blog-sidebar.open {
    transform: translateX(0);
  }
}
</style>