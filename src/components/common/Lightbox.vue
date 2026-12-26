<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'

const props = defineProps({
  images: {
    type: Array,
    default: () => []
  },
  initialIndex: {
    type: Number,
    default: 0
  },
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close'])

const currentIndex = ref(props.initialIndex)

const currentImage = computed(() => {
  if (props.images.length > 0 && currentIndex.value >= 0 && currentIndex.value < props.images.length) {
    return props.images[currentIndex.value]
  }
  return null
})

const hasPrev = computed(() => currentIndex.value > 0)
const hasNext = computed(() => currentIndex.value < props.images.length - 1)

function prev() {
  if (hasPrev.value) {
    currentIndex.value--
  }
}

function next() {
  if (hasNext.value) {
    currentIndex.value++
  }
}

function close() {
  emit('close')
}

function handleKeydown(e) {
  if (!props.visible) return
  if (e.key === 'Escape') {
    close()
  } else if (e.key === 'ArrowLeft') {
    prev()
  } else if (e.key === 'ArrowRight') {
    next()
  }
}

function handleBackdropClick(e) {
  if (e.target === e.currentTarget) {
    close()
  }
}

watch(() => props.initialIndex, (newVal) => {
  currentIndex.value = newVal
})

watch(() => props.visible, (newVal) => {
  if (newVal) {
    currentIndex.value = props.initialIndex
    document.body.style.overflow = 'hidden'
  } else {
    document.body.style.overflow = ''
  }
})

let keydownListenerAdded = false

onMounted(() => {
  if (!keydownListenerAdded) {
    window.addEventListener('keydown', handleKeydown)
    keydownListenerAdded = true
  }
})

onUnmounted(() => {
  if (keydownListenerAdded) {
    window.removeEventListener('keydown', handleKeydown)
    keydownListenerAdded = false
  }
  // Always restore body overflow on unmount
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="lightbox">
      <div
        v-if="visible && currentImage"
        class="lightbox-overlay ac-glass"
        @click="handleBackdropClick"
      >
        <button class="lightbox-close" @click="close" title="关闭 (ESC)">
          <i class="bi bi-x-lg"></i>
        </button>

        <button
          v-if="hasPrev"
          class="lightbox-nav lightbox-prev"
          @click.stop="prev"
          title="上一张"
        >
          <i class="bi bi-chevron-left"></i>
        </button>

        <div class="lightbox-content" @click.stop>
          <img :src="currentImage.src" :alt="currentImage.alt || ''" class="lightbox-image" />
          <p v-if="currentImage.alt" class="lightbox-alt">{{ currentImage.alt }}</p>
        </div>

        <button
          v-if="hasNext"
          class="lightbox-nav lightbox-next"
          @click.stop="next"
          title="下一张"
        >
          <i class="bi bi-chevron-right"></i>
        </button>

        <div v-if="images.length > 1" class="lightbox-counter">
          {{ currentIndex + 1 }} / {{ images.length }}
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.lightbox-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: rgba(0, 0, 0, 0.85);
}

.lightbox-close {
  position: absolute;
  top: 20px;
  right: 20px;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: none;
  background: var(--ac-yellow);
  color: #333;
  font-size: 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.3s var(--ac-bounce-easing), box-shadow 0.3s var(--ac-bounce-easing);
  box-shadow: 2px 2px 0px rgba(0, 0, 0, 0.2);
  z-index: 10;
}

.lightbox-close:hover {
  transform: translateY(-4px) scale(1.1);
  box-shadow: 4px 4px 0px rgba(0, 0, 0, 0.25);
}

.lightbox-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 50px;
  height: 50px;
  border-radius: 50%;
  border: none;
  background: var(--ac-yellow);
  color: #333;
  font-size: 24px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.3s var(--ac-bounce-easing), box-shadow 0.3s var(--ac-bounce-easing);
  box-shadow: 2px 2px 0px rgba(0, 0, 0, 0.2);
  z-index: 10;
}

.lightbox-nav:hover {
  transform: translateY(-50%) translateY(-4px) scale(1.1);
  box-shadow: 4px 4px 0px rgba(0, 0, 0, 0.25);
}

.lightbox-prev {
  left: 20px;
}

.lightbox-next {
  right: 20px;
}

.lightbox-content {
  max-width: 90vw;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.lightbox-image {
  max-width: 100%;
  max-height: 80vh;
  object-fit: contain;
  border-radius: var(--ac-radius-md);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.lightbox-alt {
  margin-top: 12px;
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
  text-align: center;
  max-width: 600px;
}

.lightbox-counter {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--ac-yellow);
  color: #333;
  padding: 8px 16px;
  border-radius: var(--ac-radius-md);
  font-size: 14px;
  font-weight: 600;
  box-shadow: 2px 2px 0px rgba(0, 0, 0, 0.2);
}

/* Transition animations */
.lightbox-enter-active,
.lightbox-leave-active {
  transition: opacity 0.3s ease;
}

.lightbox-enter-from,
.lightbox-leave-to {
  opacity: 0;
}

.lightbox-enter-active .lightbox-content,
.lightbox-leave-active .lightbox-content {
  transition: transform 0.3s var(--ac-bounce-easing), opacity 0.3s ease;
}

.lightbox-enter-from .lightbox-content,
.lightbox-leave-to .lightbox-content {
  transform: scale(0.9);
  opacity: 0;
}
</style>
