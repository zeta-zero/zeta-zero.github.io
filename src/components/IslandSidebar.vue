<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'

const router = useRouter()
const route = useRoute()

const navItems = [
  { id: 'plaza',    label: '广场',   route: '/',         iconColor: 'var(--card-green)' },
  { id: 'house',    label: '小屋',   route: '/about',    iconColor: 'var(--card-yellow)' },
  { id: 'museum',   label: '博物馆', route: '/blog',     iconColor: 'var(--card-blue)' },
  { id: 'workshop', label: '工坊',   route: '/skills',   iconColor: 'var(--card-orange)' },
  { id: 'campsite', label: '露营地', route: '/projects', iconColor: 'var(--card-teal)' },
  { id: 'beach',    label: '沙滩',   route: '/relax',    iconColor: 'var(--card-sky)' },
]

const activeId = computed(() => {
  if (route.path === '/') return 'plaza'
  const item = navItems.find((n) => n.route !== '/' && route.path.startsWith(n.route))
  return item ? item.id : null
})

function navigate(item) {
  if (route.path !== item.route) {
    router.push(item.route)
  }
}

/* --- Clock --- */
const now = ref(new Date())
let clockTimer = null
onMounted(() => { clockTimer = setInterval(() => { now.value = new Date() }, 1000) })
onUnmounted(() => clearInterval(clockTimer))

const timeStr = computed(() => {
  const h = now.value.getHours().toString().padStart(2, '0')
  const m = now.value.getMinutes().toString().padStart(2, '0')
  return `${h}:${m}`
})
</script>

<template>
  <nav class="top-nav">
    <div class="nav-inner">
      <!-- Logo -->
      <router-link to="/" class="nav-logo" aria-label="回到广场">
        <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
          <path d="M14 18 18 18 19 29 13 29Z" fill="#9d6b50" />
          <path d="M3 13 8 4 18 2 27 8 30 18 22 24 12 23 4 19Z" fill="#4e9b74" />
          <path d="M8 4 18 2 16 13 3 13Z" fill="#9cd5a3" />
          <path d="M18 2 27 8 30 18 16 13Z" fill="#72bc8a" />
          <path d="M3 13 16 13 12 23 4 19Z" fill="#65af7e" />
          <path d="M16 13 30 18 22 24 12 23Z" fill="#3c896b" />
          <path d="M9 9 12 7 15 10 12 13Z" fill="#f5c4ae" />
        </svg>
        <span class="logo-text">一座岛</span>
      </router-link>

      <!-- Nav items -->
      <div class="nav-links">
        <button
          v-for="item in navItems"
          :key="item.id"
          class="nav-item"
          :class="{ active: activeId === item.id }"
          :style="{ '--icon-color': item.iconColor }"
          @click="navigate(item)"
          :aria-current="activeId === item.id ? 'page' : undefined"
        >
          <!-- Plaza: tree -->
          <svg v-if="item.id === 'plaza'" viewBox="0 0 20 20" width="18" height="18" class="nav-icon" aria-hidden="true"><rect x="8" y="12" width="4" height="7" rx="2" fill="currentColor" opacity="0.5"/><ellipse cx="10" cy="6" rx="7" ry="6" fill="currentColor"/><circle cx="7" cy="5" r="1.2" fill="var(--card-pink)"/><circle cx="12" cy="4" r="1.4" fill="var(--card-yellow)"/></svg>
          <!-- House -->
          <svg v-else-if="item.id === 'house'" viewBox="0 0 20 20" width="18" height="18" class="nav-icon" aria-hidden="true"><path d="M2 9 L10 2 L18 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><rect x="5" y="9" width="10" height="9" rx="1.5" fill="currentColor" opacity="0.3"/><rect x="8" y="12" width="4" height="6" rx="1.5" fill="currentColor"/></svg>
          <!-- Museum -->
          <svg v-else-if="item.id === 'museum'" viewBox="0 0 20 20" width="18" height="18" class="nav-icon" aria-hidden="true"><rect x="3" y="4" width="14" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><line x1="7" y1="4" x2="7" y2="17" stroke="currentColor" stroke-width="1.2"/><line x1="13" y1="4" x2="13" y2="17" stroke="currentColor" stroke-width="1.2"/></svg>
          <!-- Workshop -->
          <svg v-else-if="item.id === 'workshop'" viewBox="0 0 20 20" width="18" height="18" class="nav-icon" aria-hidden="true"><circle cx="10" cy="10" r="4.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="10" cy="10" r="1.8" fill="currentColor"/><line x1="10" y1="5.5" x2="10" y2="3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><line x1="14" y1="7" x2="16.5" y2="5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><line x1="6" y1="7" x2="3.5" y2="5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>
          <!-- Campsite -->
          <svg v-else-if="item.id === 'campsite'" viewBox="0 0 20 20" width="18" height="18" class="nav-icon" aria-hidden="true"><polygon points="10,2 2,17 18,17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><line x1="10" y1="2" x2="10" y2="17" stroke="currentColor" stroke-width="0.8" stroke-dasharray="2 2" opacity="0.5"/><polygon points="10,2 2,17 10,17" fill="currentColor" opacity="0.15"/></svg>
          <!-- Beach -->
          <svg v-else-if="item.id === 'beach'" viewBox="0 0 20 20" width="18" height="18" class="nav-icon" aria-hidden="true"><path d="M2 12 C6 7 10 7 14 12 C17 7 18 7 18 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M2 16 C6 12 10 12 14 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" opacity="0.5"/></svg>
          <span class="nav-label">{{ item.label }}</span>
        </button>
      </div>

      <!-- Clock -->
      <div class="nav-clock">
        <span class="clock-time">{{ timeStr }}</span>
      </div>
    </div>
  </nav>
</template>

<style scoped>
.top-nav {
  position: sticky;
  top: 0;
  z-index: var(--z-sidebar);
  background: rgba(255, 250, 238, .96);
  border-bottom: 1px solid #e9ddc9;
  box-shadow: 0 5px 20px rgba(104, 81, 55, .05);
  backdrop-filter: blur(12px);
}

.nav-inner {
  max-width: 1210px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  height: 72px;
  padding: 0 var(--space-lg);
  gap: var(--space-md);
}

/* Logo */
.nav-logo {
  display: flex;
  align-items: center;
  gap: 9px;
  text-decoration: none;
  flex-shrink: 0;
}
.nav-logo:hover { opacity: .75; }
.logo-text {
  font-family: var(--font-display);
  font-size: 1.14rem;
  font-weight: 900;
  color: var(--c-text-heading);
}

/* Nav links */
.nav-links {
  display: flex;
  align-items: center;
  gap: 3px;
  flex: 1;
  justify-content: center;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 14px;
  border: none;
  background: transparent;
  border-radius: 10px 15px 10px 14px;
  font-family: var(--font-body);
  font-size: 0.86rem;
  font-weight: 700;
  color: var(--c-text-body);
  cursor: pointer;
  transition: all var(--transition-press);
  white-space: nowrap;
}
.nav-item:hover {
  background: var(--c-sidebar-hover);
  color: var(--c-text-heading);
}
.nav-item:active { transform: translateY(1px); }
.nav-item:focus-visible {
  outline: 3px solid var(--c-focus);
  outline-offset: 2px;
}

.nav-item.active {
  color: #286b55;
  background: var(--c-sidebar-active);
  box-shadow: 0 3px 0 #b9d9bf;
}

.nav-icon {
  flex-shrink: 0;
  color: var(--icon-color);
}

.nav-label { line-height: 1; }

/* Clock */
.nav-clock {
  flex-shrink: 0;
}
.clock-time {
  font-family: var(--font-display);
  font-size: 0.8rem;
  font-weight: 800;
  color: var(--c-text-muted);
  background: #f4ebd8;
  padding: 7px 12px;
  border-radius: 10px 14px 10px 13px;
  border: 1px solid #eadbc2;
}

/* Responsive */
@media (max-width: 900px) {
  .nav-inner {
    height: auto;
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 2px 8px;
    padding: 9px var(--space-md) 8px;
  }
  .nav-logo { grid-column: 1; }
  .nav-clock { grid-column: 2; grid-row: 1; }
  .nav-links { grid-column: 1 / -1; grid-row: 2; justify-content: flex-start; min-width: 0; overflow-x: auto; padding: 5px 1px 7px; scrollbar-width: none; }
  .nav-links::-webkit-scrollbar { display: none; }
  .nav-item {
    padding: 8px 10px;
    font-size: 0.8rem;
    min-width: max-content;
    gap: 5px;
  }
  .nav-item .nav-icon { width: 16px; height: 16px; }
  .clock-time { font-size: 0.78rem; padding: 4px 10px; }
}
</style>
