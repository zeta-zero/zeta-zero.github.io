<script setup>
import IslandHeader from './components/island/IslandHeader.vue'
import Icon from './components/island/Icon.vue'
</script>

<template>
  <div class="site" :class="{ landing: $route.path === '/' }">
    <a class="skip" href="#content-start">跳到正文</a>
    <IslandHeader />
    <main id="content-start" tabindex="-1">
      <router-view />
    </main>
    <footer class="site-foot wrap">
      <router-link to="/" class="foot-home"><img src="/island/gull.svg" alt="" width="38" height="38" /> Zeta Island</router-link>
      <span>© {{ new Date().getFullYear() }} Zeta-Zero</span>
      <a href="https://github.com/zeta-zero" target="_blank" rel="noopener noreferrer" aria-label="GitHub"><Icon name="github" /></a>
    </footer>
  </div>
</template>
