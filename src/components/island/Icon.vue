<script setup>
defineProps({ name: String, size: { type: Number, default: 21 } })
const paths = {
  home: 'M3 10 12 2.5 21 10v9a2 2 0 0 1-2 2h-4.5v-7h-5v7H5a2 2 0 0 1-2-2Z',
  book: 'M12 6Q8 3 2 4.8V20q5.6-1.9 10 .6 4.4-2.5 10-.6V4.8Q16 3 12 6Zm0 0v14',
  project: 'M3 8V5a1 1 0 0 1 1-1h5l2 2h8a2 2 0 0 1 2 2v1M3 9h18.4a.8.8 0 0 1 .8.94L20.7 19a2 2 0 0 1-2 1.6H5a2 2 0 0 1-2-1.7L1.7 10A1 1 0 0 1 3 9Z',
  skills: 'M9 3h6M3 9v6m18-6v6M9 21h6M5 5h14v14H5zM9 9h6v6H9zM8 2v3m8-3v3M2 8h3m-3 8h3M8 19v3m8-3v3m3-14h3m-3 8h3',
  game: 'M5 6q2-1 4-.3 3 .8 6 0 3-1 5 1.5 2 3.4 2.4 9.2.2 3-2 3-1.6.1-4.6-3.5H8Q5.2 19.5 3.5 19.4q-2.3-.1-2-3.3Q2 8.5 5 6Zm2.2 3.1v4m-2-2h4m6.8.8h.1m2-2h.1',
  user: 'M16.4 7.25a4.4 4.4 0 1 1-8.8 0 4.4 4.4 0 0 1 8.8 0ZM4 21v-1a8 6.5 0 1 1 16 0v1Z',
  close: 'M5 5 19 19M5 19 19 5',
  menu: 'M3 6h18M3 12h18M3 18h18',
  arrow: 'M3 12h18m-7-7 7 7-7 7',
  sound: 'M3 9h4l5-5v16l-5-5H3Zm13 0q3 3 0 6m3-10q6 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3Zm13 1 5 5m-5 0 5-5',
  shuffle: 'M3 6h2c6 0 7 12 13 12h3l-3-3m3 3-3 3M3 18h2q2 0 4-3m6-7q1-2 3-2h3l-3-3m3 3-3 3',
  moon: 'M21.2 14A9.75 9.75 0 0 1 10 2.8a9.5 9.5 0 1 0 11.2 11.2Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4.4 4.4 6 6m12 12 1.6 1.6M4.4 19.6 6 18M18 6l1.6-1.6',
  download: 'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 10h18M8 3v4m8-4v4',
}
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true">
    <path v-if="paths[name]" :d="paths[name]" />
    <g v-else-if="name === 'dice'" transform="rotate(13 12 12)">
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <path stroke-width="3.2" d="M8 8h.01M12 12h.01M16 16h.01"/>
    </g>
    <path v-else-if="name === 'github'" stroke="none" fill="currentColor" d="M12 .6a11.7 11.7 0 0 0-3.69 22.8c.59.11.8-.25.8-.56v-2.18c-3.27.72-3.96-1.39-3.96-1.39-.53-1.36-1.3-1.72-1.3-1.72-1.07-.73.08-.72.08-.72 1.18.08 1.8 1.21 1.8 1.21 1.05 1.79 2.75 1.27 3.42.97.11-.76.41-1.27.75-1.57-2.62-.3-5.37-1.3-5.37-5.83 0-1.29.46-2.34 1.21-3.16-.12-.3-.52-1.5.12-3.11 0 0 .99-.32 3.23 1.2a11.15 11.15 0 0 1 5.89 0c2.24-1.52 3.22-1.2 3.22-1.2.65 1.61.24 2.81.12 3.11.76.82 1.21 1.87 1.21 3.16 0 4.54-2.76 5.52-5.38 5.82.42.36.8 1.08.8 2.19v3.22c0 .31.21.68.81.56A11.7 11.7 0 0 0 12 .6Z"/>
  </svg>
</template>
