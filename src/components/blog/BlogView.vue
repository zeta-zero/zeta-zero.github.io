<script setup>
import { ref } from 'vue'
import BlogSidebar from './BlogSidebar.vue'
import BlogContent from './BlogContent.vue'

const selectedBlog = ref(null)
const sidebarOpen = ref(false)

function handleBlogSelect(blog) {
  selectedBlog.value = blog
  // On mobile, close sidebar after selection
  if (window.innerWidth <= 768) {
    sidebarOpen.value = false
  }
}

function toggleSidebar() {
  sidebarOpen.value = !sidebarOpen.value
}
</script>

<template>
  <div class="blog-container">
    <button class="sidebar-toggle d-none d-md-block" @click="toggleSidebar">
      <i class="bi bi-list"></i>
    </button>
    <div
      class="sidebar-overlay d-md-none"
      :class="{ show: sidebarOpen }"
      @click="sidebarOpen = false"
    ></div>
    <BlogSidebar
      class="blog-sidebar"
      :class="{ open: sidebarOpen }"
      @select-blog="handleBlogSelect"
    />
    <BlogContent class="blog-content" :blog="selectedBlog" />
  </div>
</template>

<style scoped>
.blog-container {
  display: flex;
  height: 100%;
  gap: 10px;
  position: relative;
}

.blog-sidebar {
  flex: 1;
  min-width: 200px;
  max-width: 300px;
}

.blog-content {
  flex: 3;
}

.sidebar-toggle {
  position: fixed;
  top: 50%;
  left: 0;
  transform: translateY(-50%);
  z-index: 1001;
  background: var(--z-leftbar-btn-secondry, #6a994e);
  color: white;
  border: none;
  border-radius: 0 4px 4px 0;
  padding: 12px 8px;
  cursor: pointer;
  box-shadow: 2px 0 4px rgba(0, 0, 0, 0.1);
}

.sidebar-toggle:hover {
  background: var(--z-leftbar-btn-secondry-dark, #5a8341);
}

.sidebar-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  z-index: 999;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.3s ease;
}

.sidebar-overlay.show {
  opacity: 1;
  pointer-events: auto;
}

@media screen and (min-width: 769px) {
  .sidebar-toggle {
    display: none;
  }

  .sidebar-overlay {
    display: none;
  }
}

@media screen and (max-width: 768px) {
  .blog-container {
    flex-direction: column;
  }

  .blog-sidebar {
    position: fixed;
    left: 0;
    top: 0;
    width: 280px;
    height: 100vh;
    z-index: 1000;
    transform: translateX(-100%);
    transition: transform 0.3s ease;
    max-width: none;
    flex: none;
  }

  .blog-sidebar.open {
    transform: translateX(0);
  }

  .blog-content {
    flex: 1;
    width: 100%;
  }
}
</style>