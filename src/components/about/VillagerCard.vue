<script setup>
import { ref } from 'vue'

const props = defineProps({
  name: {
    type: String,
    required: true
  },
  nickname: {
    type: String,
    default: ''
  },
  birthday: {
    type: String,
    default: ''
  },
  interests: {
    type: String,
    default: ''
  },
  quote: {
    type: String,
    default: ''
  },
  signature: {
    type: String,
    default: ''
  },
  accentColor: {
    type: String,
    default: 'yellow' // yellow, green, blue
  }
})

const mouseX = ref(0)
const mouseY = ref(0)

const handleMouseMove = (e) => {
  const rect = e.currentTarget.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  mouseX.value = (x / rect.width - 0.5) * 20
  mouseY.value = (y / rect.height - 0.5) * 20
}

const handleMouseLeave = () => {
  mouseX.value = 0
  mouseY.value = 0
}

const colorMap = {
  yellow: 'var(--ac-yellow)',
  green: 'var(--ac-green)',
  blue: 'var(--ac-blue)'
}

const accentVar = () => colorMap[props.accentColor] || colorMap.yellow
</script>

<template>
  <div
    class="villager-card"
    @mousemove="handleMouseMove"
    @mouseleave="handleMouseLeave"
  >
    <div
      class="card-frame"
      :style="{
        transform: `rotateY(${mouseX}deg) rotateX(${-mouseY}deg)`,
        '--accent': accentVar()
      }"
    >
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

<style scoped lang="scss">
.villager-card {
  perspective: 1000px;
  perspective-origin: center;
}

.card-frame {
  position: relative;
  background: linear-gradient(135deg, var(--ac-cream), var(--ac-cream));
  border: 4px solid var(--accent);
  border-radius: 30px;
  padding: 40px 30px;
  box-shadow: 8px 8px 0px var(--accent);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  transform-style: preserve-3d;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.villager-card:hover .card-frame {
  box-shadow: 12px 12px 0px var(--accent);
}

/* Frame Corners */
.frame-corner {
  position: absolute;
  width: 24px;
  height: 24px;
  border: 3px solid var(--accent);
}

.top-left {
  top: 8px;
  left: 8px;
  border-right: none;
  border-bottom: none;
  border-top-left-radius: 8px;
}

.top-right {
  top: 8px;
  right: 8px;
  border-left: none;
  border-bottom: none;
  border-top-right-radius: 8px;
}

.bottom-left {
  bottom: 8px;
  left: 8px;
  border-right: none;
  border-top: none;
  border-bottom-left-radius: 8px;
}

.bottom-right {
  bottom: 8px;
  right: 8px;
  border-left: none;
  border-top: none;
  border-bottom-right-radius: 8px;
}

/* Avatar */
.villager-avatar {
  width: 100px;
  height: 100px;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  justify-content: center;

  i {
    font-size: 80px;
    color: var(--ac-orange-red);
  }
}

/* Name */
.villager-name {
  font-family: var(--ac-font-family);
  font-size: 1.8rem;
  font-weight: bold;
  color: var(--ac-orange-red);
  margin: 0 0 20px 0;
  text-align: center;
}

/* Info Section */
.villager-info {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 20px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: rgba(255, 190, 11, 0.1);
  border-radius: 10px;
  border-left: 3px solid var(--accent);
}

.info-label {
  font-weight: bold;
  color: #5a4a00;
  font-size: 0.9rem;
}

.info-value {
  color: #333;
  font-size: 0.9rem;
}

/* Quote */
.villager-quote {
  font-style: italic;
  color: #666;
  text-align: center;
  margin-bottom: 16px;
  padding: 12px;
  border-top: 2px dashed var(--accent);
  border-bottom: 2px dashed var(--accent);
  width: 100%;
}

/* Signature */
.villager-signature {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--ac-green);
  font-size: 0.85rem;

  i {
    font-size: 14px;
  }
}
</style>
