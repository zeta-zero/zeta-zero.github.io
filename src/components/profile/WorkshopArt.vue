<script setup>
import { computed } from 'vue'

const props = defineProps({ kind: { type: String, required: true } })

// The sketches reappear in the workshop as section markers.
const swatches = {
  rtos: ['#ffdf89', '#f7b36f', '#fff0bd'],
  ota: ['#99e2fa', '#3abad0', '#cdedf8'],
  btn: ['#ffc9b2', '#f58973', '#ffe1b8'],
  eeprom: ['#b9edc8', '#4fc9ac', '#e7fbce'],
  protocol: ['#a9d6ff', '#618ed9', '#dceafe'],
  web: ['#ffecac', '#ecaa5b', '#fdf7d1'],
}
const colors = computed(() => swatches[props.kind] || swatches.web)
</script>

<template>
  <svg class="art" aria-hidden="true" viewBox="0 0 400 170" preserveAspectRatio="xMidYMid slice"
    stroke-linecap="round" stroke-linejoin="round" :style="{ background: colors[0] }">
    <!-- Clear skies over the workshop -->
    <g fill="#fff" opacity=".78">
      <path d="M-5 36q8-17 28-13c11-32 56-26 60 1 12-3 23 4 24 12Z" />
      <path d="M287 73q5-15 23-12c-1-34 48-47 60-13q20-6 30 8v17Z" />
      <path d="M41 70q3-11 15-9c4-18 30-15 31 1q9-1 15 8Z" />
    </g>
    <path :fill="colors[2]" d="M0 127q33-51 72-13c27-11 50 5 58 25l126 3q19-21 42-13c24-31 51-36 72-25l30-19v85H0Z" />
    <path :fill="colors[1]" d="M0 119c38 25 51-5 99 10s60 5 102 0c48-6 65 23 112 6s54-6 87 0v35H0Z" />
    <path stroke="#fff" stroke-width="3" opacity=".6" fill="none"
      d="M20 149h23m10-1h6m23-10h15m-21 22h38m212-13h28m-61 10h11m75-22h18" />
    <g fill="#fff" stroke="#fff" stroke-width="2">
      <path d="M106 82q0 11-10 12 10 0 10 11 1-11 10-11-9-1-10-12Z" />
      <path d="M292 16q0 8-7 9 7 0 7 8 1-8 7-8-6-1-7-9Z" />
      <circle cx="91" cy="112" r="2" />
      <circle cx="279" cy="40" r="1.5" />
    </g>
    <path stroke="#2d6080" stroke-width="2.5" fill="none"
      d="M102 33q8-2 11 5 4-7 11-7m-5 17q5-1 8 4 1-5 7-6m167 40q9-2 14 6 4-9 13-9" />
    <ellipse cx="203" cy="147" rx="71" ry="8" fill="#1f4f68" opacity=".16" />
    <g class="sketch" stroke="#204965" stroke-width="4" fill="#fffefa">
      <!-- Tick by tick -->
      <g v-if="kind === 'rtos'" transform="rotate(-10 200 83)">
        <path fill="none" d="M157 143l15-19m61 1 10 17m-45-99V25m-11-1h22" />
        <path fill="#ff8064" d="M135 54c-5-25 20-42 40-26Zm129-1c6-24-20-41-39-25Z" />
        <circle cx="200" cy="86" r="54" fill="#149599" />
        <circle cx="200" cy="83" r="43" fill="#fffbeb" />
        <path d="M200 49v5m0 58v5m34-34h-5m-58 0h-5m34-52v-5" />
        <path d="M200 61v22l17 9" fill="none" stroke-width="6" />
        <circle cx="200" cy="83" r="5" fill="#fc715c" />
        <path d="m123 47-7-3m13-5-7-8m151 6 5-7m-2 16 9-4" stroke="#fff" />
      </g>
      <!-- A lighthouse broadcasting over the bay -->
      <g v-else-if="kind === 'ota'">
        <path d="M176 56l-10 75h68l-10-75Z" />
        <path fill="#f87154" stroke="none" d="m176 69-2 18h52l-2-18Zm-5 36-3 22h64l-3-22Z" />
        <path fill="#9ed4e4" d="M180 57V35h40v22" />
        <path fill="#f76a57" d="m173 35 27-20 27 20Z" />
        <path d="M200 15V8m0 30v18m-31 2h62m-55 0-10 73m58-73 10 73" fill="none" />
        <path d="M191 132v-13a9 9 0 0 1 18 0v13Z" fill="#1f5869" />
        <path d="M147 47q-12 13 0 26m-12-39q-23 25-2 51m120-38q12 13 0 26m12-39q23 25 2 51"
          stroke="#28789b" fill="none" stroke-width="5" />
        <path d="M121 145q6-15 24-12c-1-26 31-28 33-5q10-5 17 5l22-1q4-15 18-10c2-22 33-18 32 3 14-2 16 8 18 19Z" fill="#60cb89" />
        <path d="M174 139h46m11 0h4" stroke="#bff48a" />
      </g>
      <!-- The button library -->
      <g v-else-if="kind === 'btn'" transform="rotate(-10 200 87)">
        <path fill="none" d="M202 67c-2-40 48-21 46-38q-1-10-28-8" />
        <path fill="#f77b56" d="M129 81c0-23 16-30 38-30h70c25 0 34 14 36 36l3 26q-3 31-31 21l-20-16h-51l-20 15q-34 9-30-25Z" />
        <path d="M130 77q4-26 35-26h72q29 0 34 26l4 28q0 27-28 21l-19-16h-55l-21 15q-29 8-27-21Z" />
        <path fill="#27aaa0" d="M157 64h14v11h11v14h-11v11h-14V89h-11V75h11Z" />
        <circle cx="229" cy="89" r="9" fill="#ffcb31" />
        <circle cx="251" cy="75" r="9" fill="#ff725d" />
        <path d="M194 96h3m8 0h3" />
        <path stroke="#fff" d="M155 40l-6-12m17 10V24m14 16 4-10" />
      </g>
      <!-- Memory -->
      <g v-else-if="kind === 'eeprom'" transform="rotate(9 200 82)">
        <path d="M150 32q0-8 8-8h74l19 18v85q0 8-8 8h-85q-8 0-8-8Z" fill="#20758b" />
        <path d="M150 32q0-8 8-8h74l19 18v77q0 8-8 8h-85q-8 0-8-8Z" fill="#47b3bf" />
        <path d="M170 24v30q0 8 8 8h45q7 0 7-8V24Z" />
        <rect fill="#204965" x="209" y="33" width="10" height="18" rx="1" />
        <path d="M166 127V84q0-9 8-9h53q8 0 8 9v43Z" />
        <path d="M166 111h69v16h-69Z" fill="#ffce50" />
        <path d="M180 88h39m-39 11h20" stroke="#80bac2" stroke-width="3" />
      </g>
      <!-- A packet in flight -->
      <g v-else-if="kind === 'protocol'">
        <path d="M46 127c54 21 98-29 75-43s-44 35 10 38q27 2 44-23"
          stroke="#245074" stroke-dasharray="5 8" stroke-width="3" fill="none" />
        <path d="m126 68 151-38-49 100-34-29-21 24 2-42Z" fill="#fffcf2" />
        <path d="m175 83 102-53-91 65-13 30Z" fill="#ffbd48" />
        <path d="m173 125 13-30 8 6Z" fill="#dc7c4b" />
        <path d="m218 80 16 12" stroke="#ffc34c" />
      </g>
      <!-- Website -->
      <g v-else transform="rotate(-6 200 82)">
        <rect x="137" y="38" rx="10" width="126" height="92" fill="#62b9ba" />
        <rect x="145" y="46" rx="5" width="110" height="72" fill="#bde8fc" />
        <path fill="#5fcb94" d="M145 109q6-14 21-13 9-21 37-9 27-10 52 20v6q0 5-5 5H150q-5 0-5-5Z" stroke-width="3"/>
        <circle cx="227" cy="67" r="10" fill="#ffce3e" stroke="none" />
        <path d="M174 98V79h32v19Z" stroke-width="3"/>
        <path d="m167 80 23-19 23 19Z" fill="#fa7057" stroke-width="3" />
        <path d="M188 97v-8h6v8" stroke-width="3" />
        <path d="M119 127h162q0 14-14 14H133q-14 0-14-14Z" />
        <path stroke="#33828f" d="M191 133h18" stroke-width="3" />
      </g>
    </g>
  </svg>
</template>

<style scoped>
.art {
  display: block;
  width: 100%;
  height: auto;
}
.sketch {
  transform-box: fill-box;
  transform-origin: center;
  transition: transform .32s cubic-bezier(.22, 1, .36, 1);
}
@media (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) {
  .art:hover .sketch { transform: rotate(5deg) translateY(-3px) scale(1.04); }
}
</style>
