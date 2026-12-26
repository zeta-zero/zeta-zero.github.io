<script setup>
defineProps({ kind: String, hue: { type: String, default: '#61d6d5' } })
</script>
<template>
  <svg viewBox="0 0 100 100" fill="none" stroke="#164865" stroke-linejoin="round" stroke-linecap="round" stroke-width="3.4" aria-hidden="true">
    <ellipse cx="50" cy="87" rx="33" ry="5.7" fill="#24596e" opacity=".12" stroke="none"/>
    <g v-if="kind === 'talents'">
      <g transform="rotate(-18 46 58)">
        <rect x="16" y="19" width="51" height="65" rx="8" fill="#66d4c6" />
        <path d="M23 35V29a3 3 0 0 1 3-3h14" stroke="white"/>
      </g>
      <g transform="rotate(11 54 58)">
        <rect x="30" y="16" width="53" height="68" rx="8" fill="#fff"/>
        <rect x="36" y="22" width="41" height="56" rx="5" fill="#ffdb74" stroke="none"/>
        <path d="m56 31 6 12 13 2-10 10 2 13-11-7-11 7 2-13-10-10 13-2Z" fill="#ffac24"/>
        <path d="M53 45l3-6m-6 9h-5" stroke="white" stroke-width="3"/>
      </g>
      <path d="M75 5v10m-5-5h10M16 13v10m-5-5h10" stroke="#f59327" stroke-width="4"/>
    </g>
    <g v-else-if="kind === 'endings'" transform="rotate(7 50 50)">
      <path d="M19 33h10l6-10q1-3 5-3h19q4 0 6 4l5 9h11q7 0 7 7v32q0 8-8 8H20q-8 0-8-8V40q0-7 7-7Z" fill="#fff7df"/>
      <rect x="17" y="26" width="12" height="7" rx="2.5" fill="#ffb438"/>
      <path d="M12 44h76v24H12Z" fill="#ff896c"/>
      <circle cx="50" cy="54" r="22" fill="#fff"/>
      <circle cx="50" cy="54" r="15" fill="#2b7597"/>
      <path d="M40 55q1-9 10-11" stroke="white" stroke-width="4"/>
      <path d="M67 5v10m-5-5h10M84 15v10m-5-5h10" stroke="#ffa72b" stroke-width="4"/>
      <circle cx="78" cy="39" r="2" fill="#174e6a" stroke="none"/>
    </g>
    <g v-else-if="kind === 'history'" transform="rotate(-10 50 50)">
      <path d="M28 19h51v65H28q-9 0-9-9V29q0-10 9-10Z" fill="#ffd055"/>
      <path d="M21 73q1-7 9-7h47v13H29q-8 0-8-6Z" fill="#fff"/>
      <path d="M27 13h53v54H28q-9 0-9 9V22q0-9 8-9Z" fill="#47c4c7"/>
      <path d="M31 13v54" />
      <rect x="41" y="24" width="29" height="20" rx="4" fill="#fff9df" />
      <path d="M48 31h15M48 37h8" stroke-width="2.5"/>
      <path d="M52 73v16l6-5 6 5V73" fill="#ff7d5e"/>
      <path d="m71 58 17-32q2-4 7-1l1 1q4 2 1 7L80 63l-11 7Z" fill="#ffd05a"/>
      <path d="m72 58 8 5M86 32l8 5"/>
    </g>
    <g v-else transform="rotate(13 50 54)">
      <path d="M40 7h20l-2 16H42Z" fill="#d89358"/>
      <path d="M39 22v11q0 4-5 6a25 25 0 0 0-9 21v14q0 10 11 10h28q11 0 11-10V60a25 25 0 0 0-9-21q-5-2-5-6V22Z" fill="#f6ffff"/>
      <path d="M29 61q9-7 21 0t21-2v14q0 7-8 7H37q-8 0-8-7Z" :fill="hue" stroke="none"/>
      <rect x="35" y="17" width="30" height="9" rx="4" :fill="hue"/>
      <path d="m44 70-5-22q9-4 18-4l6 24q-7-2-19 2Z" fill="#ffde85"/>
      <path d="m49 52 4 10" stroke="#be622f"/>
      <path d="M34 55v6m-1 6v4" stroke="#fff" stroke-width="4"/>
      <path d="M17 28v13m-6-6h12M80 15v10m-5-5h10" stroke="#ffb322" stroke-width="4"/>
    </g>
  </svg>
</template>
