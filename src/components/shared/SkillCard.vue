<script setup>
import WorkshopArt from '../profile/WorkshopArt.vue'

defineProps({ category: { type: Object, required: true } })

const artwork = {
  embedded: 'eeprom',
  ble_rtos: 'ota',
  desktop: 'btn',
  web: 'web',
  scripting: 'protocol',
  hardware: 'rtos',
}
</script>

<template>
  <section class="skills" aria-labelledby="skill-title">
    <header>
      <div aria-live="polite" aria-atomic="true">
        <h2 id="skill-title">{{ category.title }}</h2>
        <p>{{ category.summary }}</p>
      </div>
      <WorkshopArt :kind="artwork[category.id]" class="sketch" />
    </header>
    <ul>
      <li v-for="skill in category.skills" :key="skill.name">
        <h3>{{ skill.name }}</h3>
        <div class="rating" role="img" :aria-label="'熟练度 ' + skill.level + ' / 5'"
          :title="'熟练度 ' + skill.level + ' / 5'">
          <svg v-for="n in 5" :key="n" width="19" height="19" viewBox="0 0 24 24"
            :class="{ filled: n <= skill.level }" aria-hidden="true">
            <path d="M12 2l3.2 6.4 7.1 1-5.2 5.1 1.3 7-6.4-3.3-6.4 3.3 1.3-7-5.2-5.1 7.1-1Z" />
          </svg>
        </div>
        <p>{{ skill.tags.join(' · ') }}</p>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.skills {
  background: #fff;
  border: 1px solid #e3eae6;
  border-radius: 26px;
  box-shadow: 0 5px 0 #28465c08, 0 12px 32px #274d6208;
  padding: 0 clamp(22px, 2.8vw, 34px) 12px;
}
header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  padding-block: 26px;
  border-bottom: 2px dashed #dbe9e6;
}
h2, h3 {
  font-family: var(--display);
  color: var(--ink);
  font-weight: 850;
}
h2 { font-size: clamp(1.42rem, 2.2vw, 1.8rem); }
h3 { font-size: 1.06rem; }
p {
  color: #526d7c;
  line-height: 1.7;
  font-size: .93rem;
  overflow-wrap: anywhere;
}
header p { margin-top: 6px; }
header .sketch {
  width: 35%;
  max-width: 244px;
  flex-shrink: 0;
  border-radius: 16px;
  transform: rotate(3deg);
  border: 4px solid #fff;
  box-shadow: 0 3px 16px #143f501f;
}
ul {
  list-style: none;
  padding: 0;
}
li {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 3px 14px;
  padding: 16px 0;
}
li + li { border-top: 1px solid #e6eeef; }
li p { grid-column: 1 / -1; font-size: .89rem; }
.rating { display: flex; gap: 4px; }
.rating svg {
  fill: #edf2f3;
  stroke: #c6d9db;
  stroke-width: 1.5;
  stroke-linejoin: round;
}
.rating .filled { fill: #ffd042; stroke: #e89819; }
@media (max-width: 520px) {
  .skills { padding-inline: 17px; }
  header { padding-block: 20px 16px; gap: 12px; }
  header .sketch { width: 32%; height: 70px; border-radius: 12px; border-width: 3px; }
  header p { font-size: .84rem; }
  li { padding-block: 13px; gap: 4px; }
  .rating { gap: 3px; }
  .rating svg { width: 16px; height: 16px; }
  h3 { font-size: 1rem; }
}
</style>
