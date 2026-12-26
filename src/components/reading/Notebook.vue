<script setup>
defineProps({ series: String })
</script>

<template>
  <svg aria-hidden="true" viewBox="0 0 80 80" fill="none" :class="series">
    <ellipse cx="41" cy="70" rx="30" ry="4" fill="#2f6995" opacity=".12" />
    <g stroke="#244d63" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-8 40 40)">
      <rect x="15" y="11" width="51" height="58" rx="7" fill="#fffdf0" />
      <path d="M26 64h36" stroke="#efe4cd" stroke-width="2" />
      <path d="M15 62a7 7 0 0 1 7-7h44V13a5 5 0 0 0-5-5H22a7 7 0 0 0-7 7Z" fill="currentColor" />
      <path d="M24 9v45" opacity=".4" />
      <path d="M21 13q-3 1-3 5v34" stroke="white" opacity=".5" />
      <path d="M49 60v13l5-4 5 4V60" fill="#ff8462" />
      <path d="M15 62a7 7 0 0 1 7-7h44v5H22q-3 0-3 3.5" fill="#fffdf0" />
      <g v-if="series === 'rtos'">
        <path d="M40 19v-3m9 3v-3m-9 30v-3m9 3v-3m-16-8h-3m3-8h-3m29 8h-3m3-8h-3" />
        <rect x="33" y="20" width="23" height="22" rx="4" fill="#fffdf0" />
        <path d="M41 27h7v8h-7z" fill="currentColor" />
      </g>
      <path v-else-if="series === 'ble'" d="m36 22 17 15-9 7V18l9 7-17 15" stroke="white" stroke-width="4" />
      <g v-else-if="series === 'zrtp'" stroke="white" stroke-width="3.4">
        <path d="m36 24-6 7 6 7m16-14 6 7-6 7m-5-17-6 20" />
      </g>
      <path v-else-if="series === 'others'" d="m44 17 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z" fill="#ffe68b" />
      <g v-else>
        <path d="M39 34a9.5 9.5 0 1 1 11 0l-1 4h-9Z" fill="#fffdf0" />
        <path d="M41 42h7m-6 4h5m-2.5-9v-7m-3-2 3 2 3-2" />
      </g>
    </g>
  </svg>
</template>

<style scoped>
svg { color: #ffc64e }
.ble { color: #4aa8eb }
.rtos { color: #45c4b4 }
.zrtp { color: #968adb }
.others { color: #ff9871 }
</style>
