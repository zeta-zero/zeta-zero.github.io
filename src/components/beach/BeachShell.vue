<script setup>
defineProps({ kind: { type: Number, required: true } })
</script>

<template>
  <svg viewBox="0 0 90 90" fill="none" stroke-linecap="round" stroke-linejoin="round"
       stroke-width="2.2" aria-hidden="true">
    <!-- 扇贝 -->
    <g v-if="kind === 0" stroke="#b14f57" transform="rotate(-14 45 45)">
      <path fill="#f58779" d="M29 57Q21 79 33 74L45 71 57 74Q69 79 61 57Z"/>
      <path fill="#ffaea1" d="M41 72C31 67 6 50 8 38Q8 32 15 30Q13 19 25 20Q27 10 37 15Q45 5 53 15Q64 10 66 20Q78 19 75 30Q88 35 79 47Q69 61 49 72Z"/>
      <path fill="#f57868" stroke="none" d="M10 39Q22 59 45 57Q67 58 81 39Q75 55 49 71H41Q17 54 10 39"/>
      <path d="M15 30Q21 48 36 60M25 20Q26 40 40 62M37 15L43 62M53 15L47 62M66 20Q64 42 50 62M75 30Q68 49 54 60" stroke="#da625f"/>
      <path d="M11 39Q11 35 14 35M19 28Q18 25 22 25M30 21Q31 17 34 19M41 18Q44 14 48 16M56 20Q58 17 61 21M68 25Q71 25 71 29" stroke="#fff1d6" stroke-width="3.6"/>
    </g>
    <!-- 海螺 -->
    <g v-else-if="kind === 1" stroke="#1c7d82" transform="rotate(12 45 45)">
      <path fill="#77ded0" d="M49 65C39 77 13 71 10 46C8 25 25 10 46 11C66 11 82 28 79 49Q81 59 84 66Q85 70 74 71L70 78Q68 81 60 76Z"/>
      <path fill="#47bcad" stroke="none" d="M12 50Q21 70 46 61L64 22Q76 26 78 50L83 66L67 77L49 64Q26 80 12 50Z"/>
      <path d="M48 65C72 44 58 22 39 25C19 27 21 55 38 55C54 55 49 34 39 39Q35 41 38 45"/>
      <path fill="#ffe2a7" d="M49 65Q63 49 61 40Q72 46 74 71Q66 73 49 65Z"/>
      <path d="M16 39Q18 26 32 20M40 18L43 18M31 40Q33 31 42 31" stroke="#e4fff4" stroke-width="4"/>
    </g>
    <!-- 塔螺 -->
    <g v-else-if="kind === 2" stroke="#765494" transform="rotate(36 45 45)">
      <path fill="#d9bcf4" d="M42 6Q46 0 49 7L56 23Q62 26 60 34Q66 37 65 44Q78 58 66 72Q57 82 49 84Q42 86 38 78Q14 72 24 49Q20 42 29 37Q26 31 34 26Q32 21 37 17Z"/>
      <path fill="#b086d7" stroke="none" d="M48 8L55 24Q60 27 59 35Q65 40 64 45Q73 56 68 65L55 57Q53 37 54 33L48 23Z"/>
      <path d="M34 26Q47 26 56 23M29 37Q47 36 60 34M24 49Q47 49 65 44"/>
      <path d="M40 18L52 16M35 31L55 29M32 43Q44 43 60 40M31 54Q38 55 56 52" stroke="#fff4df" stroke-width="4"/>
      <path fill="#ffe1b3" d="M39 78Q31 66 41 62Q54 56 67 57Q67 73 50 81Q42 85 39 78Z"/>
      <path d="M44 76Q38 67 60 64" stroke="#c98782" stroke-width="3"/>
    </g>
    <!-- 宝螺 -->
    <g v-else-if="kind === 3" stroke="#a44e36" transform="rotate(39 45 45)">
      <path fill="#f99c58" d="M37 11Q44 5 53 12C79 15 76 65 54 74Q48 88 35 77C14 71 9 25 37 11Z"/>
      <path fill="#e77641" stroke="none" d="M56 16Q75 34 44 78Q48 81 54 73Q82 54 56 16Z"/>
      <path fill="#ffefc4" d="M38 11Q46 3 52 12Q44 39 52 75Q47 86 37 77Q45 43 38 11Z"/>
      <path d="M45 19Q42 37 45 66M40 28L48 27M41 37H48M41 46L48 47M40 57L48 58" stroke-width="1.8"/>
      <path d="M31 25L31 26M27 45L27 46M32 57V58M34 36V37M59 26V28M63 39V41M57 52V53M29 66V67" stroke="#fff4cb" stroke-width="5"/>
    </g>
    <!-- 鹦鹉螺 -->
    <g v-else-if="kind === 4" stroke="#365487" transform="rotate(-16 45 45)">
      <path fill="#fff9d9" d="M56 59Q68 53 72 40Q78 29 82 45C87 78 42 88 20 67C-1 47 9 14 39 12C60 9 76 23 72 40Q71 58 56 59Z"/>
      <path d="M23 23Q26 32 33 35L21 32L16 29ZM41 13Q39 22 43 27L35 21L34 14ZM58 16L55 27L64 21ZM71 32L60 35L72 39ZM11 41L29 46L10 49ZM15 59L34 55L20 66ZM33 75L44 59L43 77ZM60 75L54 60L68 70Z" fill="#65a3db" stroke="#65a3db"/>
      <path d="M55 59C33 68 23 44 36 33Q50 22 58 35Q66 52 47 48Q41 45 47 41"/>
      <path d="M19 37Q22 26 31 22M38 19L41 19" stroke="white" stroke-width="4"/>
    </g>
    <!-- 珍珠贝 -->
    <g v-else stroke="#af6818">
      <path fill="#ffbf39" d="M17 53Q2 41 14 32Q13 22 23 22Q25 12 35 16Q46 5 55 16Q65 12 67 22Q78 22 76 32Q88 44 72 55Z"/>
      <path d="M19 31L34 50M29 24L38 46M44 19V39M60 24L53 46M71 31L56 50" stroke="#fff0ac" stroke-width="5"/>
      <ellipse fill="#fff0ac" cx="45" cy="57" rx="37" ry="16"/>
      <circle fill="#fffaf5" stroke="#b28cb7" cx="45" cy="46" r="17"/>
      <path d="M31 49Q46 62 60 43Q61 59 45 61Q33 60 31 49Z" fill="#f1cfed" stroke="none"/>
      <path d="M37 40L39 38" stroke-width="5" stroke="#f4d5dc"/>
      <path fill="#ffc539" d="M8 56Q42 77 82 56Q82 68 70 69Q65 77 56 74Q46 82 35 74Q25 77 20 69Q8 67 8 56Z"/>
      <path d="M70 4Q70 14 61 15Q70 15 70 26Q70 15 79 15Q70 14 70 4Z" fill="#ffe955" stroke="#ea9916"/>
    </g>
  </svg>
</template>
