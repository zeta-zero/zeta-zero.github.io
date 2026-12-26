import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'

const now = shallowRef(new Date())
const time = computed(() => now.value.toTimeString().slice(0, 5))
const startOfPeriod = computed(() => {
  const date = new Date(now.value)
  const hour = date.getHours()
  // Before 06:00 the current night started at 18:00 on the previous day.
  return date.setHours(hour < 6 ? -6 : hour < 18 ? 6 : 18, 0, 0, 0)
})
const localNight = computed(() => new Date(startOfPeriod.value).getHours() === 18)

let timer
let subscribers = 0
function sync() {
  clearTimeout(timer)
  now.value = new Date()
  if (!document.hidden) {
    timer = setTimeout(sync, 60000 - now.value.getTime() % 60000)
  }
}

export function useIslandClock() {
  onMounted(() => {
    if (++subscribers !== 1) return
    sync()
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('pageshow', sync)
  })
  onBeforeUnmount(() => {
    if (--subscribers) return
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', sync)
    window.removeEventListener('pageshow', sync)
  })
  return { time, localNight, startOfPeriod }
}
