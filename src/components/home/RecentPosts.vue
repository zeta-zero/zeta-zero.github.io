<script setup>
import { ref, shallowRef, onMounted, computed } from 'vue'

const Property = { BlogSeries: 'series' };
const BlogSets = shallowRef(new Map());
const allBlogs = ref([]);

function SetBlogSerial(_name, _title) {
    BlogSets.value.set(_name, { Title: _title, List: [] });
}

function AddToBlog(_head, _data) {
    try {
        let name = _head['series'];
        if (BlogSets.value.has(name) == false) {
            name = 'others';
        }
        const info = new Map();
        info.set('title', _head['title']);
        info.set('date', _head['modtime']);
        info.set('summary', _head['summary'] || '点击查看更多...');
        const blogset = BlogSets.value.get(name);
        if (blogset) {
            blogset.List.push({ Info: info, Blog: _data });
        }
    } catch (err) {
        console.log(err);
    }
}

function SortOfBlog() {
    const all = [];
    BlogSets.value.forEach((value) => {
        value.List.forEach(blog => {
            all.push(blog);
        });
    });
    all.sort((item1, item2) => {
        const a = item1.Info.get('date');
        const b = item2.Info.get('date');
        if (a < b) return 1;
        else if (a > b) return -1;
        else return 0;
    });
    return all;
}

async function onLoadByToml() {
    try {
        const serialListModule = import.meta.glob("/src/blogs/**/serialinfo.toml");
        Object.values(serialListModule).map((serial) => {
            serial().then((info) => {
                SetBlogSerial(info.default.Type, info.default.Title);
            });
        });

        const srcbloginfolist = import.meta.glob("/src/blogs/**/bloginfo.toml");
        const srcblogdatalist = import.meta.glob("/src/blogs/**/blog.md");
        const promises = Object.values(srcbloginfolist).map((bloginfo) => {
            const blogfile = bloginfo.name.replace('bloginfo.toml', 'blog.md');
            let blogdata = shallowRef();
            for (const element of Object.values(srcblogdatalist)) {
                if (element.name === blogfile) {
                    blogdata.value = element;
                    break;
                }
            }
            return bloginfo().then((info) => {
                const content = info.default;
                AddToBlog(content, blogdata.value);
            });
        });

        await Promise.all(promises);
        allBlogs.value = SortOfBlog();
    } catch (error) {
        console.error(error);
    }
}

onMounted(async () => {
    await onLoadByToml();
});

const recentPosts = computed(() => {
    return allBlogs.value.slice(0, 3);
});
</script>

<template>
  <div class="recent-posts">
    <h2 class="section-title">近期博客</h2>
    <div class="posts-grid">
      <div
        v-for="(post, index) in recentPosts"
        :key="index"
        class="flip-card"
      >
        <div class="flip-card-inner">
          <div class="flip-card-front">
            <h3 class="post-title">{{ post.Info.get('title') }}</h3>
            <p class="post-date">{{ post.Info.get('date') }}</p>
            <span class="flip-hint">Hover to preview</span>
          </div>
          <div class="flip-card-back">
            <p class="post-summary">{{ post.Info.get('summary') }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.recent-posts {
  padding: 10px;
}

.section-title {
  font-family: 'Nunito', sans-serif;
  font-size: 1.3rem;
  color: var(--ac-orange-red);
  margin-bottom: 16px;
  text-align: center;
}

.posts-grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.flip-card {
  background-color: transparent;
  width: 100%;
  height: 160px;
  perspective: 1000px;
  cursor: pointer;
}

.flip-card-inner {
  position: relative;
  width: 100%;
  height: 100%;
  text-align: center;
  transition: transform 0.6s;
  transform-style: preserve-3d;
  border-radius: var(--ac-radius-lg);
}

.flip-card:hover .flip-card-inner {
  transform: rotateY(180deg);
}

.flip-card-front,
.flip-card-back {
  position: absolute;
  width: 100%;
  height: 100%;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  border-radius: var(--ac-radius-lg);
  box-shadow: 4px 4px 0px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 16px;
  box-sizing: border-box;
}

.flip-card-front {
  background-color: var(--ac-cream);
  color: var(--ac-orange-red);
}

.flip-card-back {
  background: linear-gradient(135deg, var(--ac-yellow), var(--ac-orange-red));
  color: #fff;
  transform: rotateY(180deg);
}

.post-title {
  font-family: 'Nunito', sans-serif;
  font-weight: bold;
  font-size: 1.1rem;
  margin: 0 0 8px 0;
  color: var(--ac-orange-red);
}

.post-date {
  font-size: 0.85rem;
  color: #888;
  margin: 0;
}

.flip-hint {
  position: absolute;
  bottom: 10px;
  font-size: 0.75rem;
  color: #aaa;
}

.post-summary {
  font-size: 0.95rem;
  line-height: 1.4;
  margin: 0;
}
</style>
