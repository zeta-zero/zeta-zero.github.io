<script setup>
import ProfileCard from './ProfileCard.vue'
import RecentPosts from './RecentPosts.vue'
import Widgets from './Widgets.vue'
import ParticleBackground from '../common/ParticleBackground.vue'
</script>

<template>
  <div class="home-container">
    <ParticleBackground />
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


@media (max-width: 800px) {
  .home-container {
    grid-template-columns: 1fr;
    grid-template-rows: auto auto auto;
  }
}
</style>
