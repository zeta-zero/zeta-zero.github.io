<script setup>
function getParticleStyle(n, type) {
  const seed = n * 137.5 // golden angle approximation for distribution
  const left = (seed % 100)
  const top = ((seed * 1.618) % 100)
  const size = 20 + (seed % 30)
  const delay = -(seed % 20)
  const duration = 15 + (seed % 10)

  return {
    left: `${left}%`,
    top: `${top}%`,
    width: `${size}px`,
    height: `${size}px`,
    animationDelay: `${delay}s`,
    animationDuration: `${duration}s`
  }
}
</script>

<template>
  <div class="ac-particles">
    <!-- Clouds -->
    <svg v-for="n in 4" :key="'cloud-'+n" class="particle cloud ac-float"
         :style="getParticleStyle(n, 'cloud')" viewBox="0 0 64 64">
      <ellipse cx="20" cy="40" rx="16" ry="12" fill="var(--ac-cream)" opacity="0.8"/>
      <ellipse cx="36" cy="36" rx="20" ry="16" fill="var(--ac-cream)" opacity="0.8"/>
      <ellipse cx="50" cy="42" rx="14" ry="10" fill="var(--ac-cream)" opacity="0.8"/>
      <ellipse cx="30" cy="30" rx="12" ry="10" fill="white" opacity="0.6"/>
    </svg>

    <!-- Stars -->
    <svg v-for="n in 5" :key="'star-'+n" class="particle star ac-pulse"
         :style="getParticleStyle(n, 'star')" viewBox="0 0 24 24">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
            fill="var(--ac-yellow)" opacity="0.9"/>
    </svg>

    <!-- Leaves -->
    <svg v-for="n in 5" :key="'leaf-'+n" class="particle leaf ac-shine"
         :style="getParticleStyle(n, 'leaf')" viewBox="0 0 24 24">
      <path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8z"
            fill="var(--ac-green)" opacity="0.7"/>
    </svg>
  </div>
</template>

<style scoped>
.ac-particles {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  pointer-events: none;
  overflow: hidden;
}

.particle {
  position: absolute;
}

.cloud {
  filter: drop-shadow(0 2px 4px rgba(0,0,0,0.1));
}

.star {
  filter: drop-shadow(0 0 6px var(--ac-yellow));
}

.leaf {
  filter: drop-shadow(0 2px 3px rgba(0,0,0,0.15));
}

@keyframes ac-float {
  0%, 100% {
    transform: translateY(0) rotate(0deg);
  }
  50% {
    transform: translateY(-20px) rotate(5deg);
  }
}

@keyframes ac-pulse {
  0%, 100% {
    transform: scale(1);
    opacity: 0.7;
  }
  50% {
    transform: scale(1.2);
    opacity: 1;
  }
}

@keyframes ac-shine {
  0%, 100% {
    transform: translateX(0) rotate(0deg);
  }
  25% {
    transform: translateX(10px) rotate(8deg);
  }
  75% {
    transform: translateX(-10px) rotate(-8deg);
  }
}

.ac-float {
  animation: ac-float 20s ease-in-out infinite;
}

.ac-pulse {
  animation: ac-pulse 3s ease-in-out infinite;
}

.ac-shine {
  animation: ac-shine 8s ease-in-out infinite;
}
</style>