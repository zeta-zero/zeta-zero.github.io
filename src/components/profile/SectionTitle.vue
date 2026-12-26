<script setup>
defineProps({
  title: { type: String, required: true },
  note: { type: String, required: true },
  post: { type: String, required: true },
  link: { type: String, required: true },
})
</script>

<template>
  <header class="profile-title">
    <div>
      <h1 class="page-title">
        {{ title }}
        <svg width="41" height="51" viewBox="0 0 41 51" aria-hidden="true">
          <path d="M4 22q2-9 7-17m3 23 16-12M19 36q8-2 17-2"
            fill="none" stroke="#ffb634" stroke-linecap="round" stroke-width="6"/>
        </svg>
      </h1>
      <p>{{ note }}</p>
    </div>
    <RouterLink :to="{path:'/blog', query:{post}}">
      <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2Zm0 0v15" />
      </svg>
      {{ link }}
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 12h17m-7-7 7 7-7 7" />
      </svg>
    </RouterLink>
  </header>
</template>

<style scoped>
.profile-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: clamp(24px, 3vw, 36px);
}
h1.page-title {
  position: relative;
  width: fit-content;
  display: block;
  margin: 0;
}
h1 svg {
  position: absolute;
  width: .86em;
  height: 1em;
  top: -.16em;
  left: calc(100% + .08em);
}
p {
  margin: 10px 0 0;
  color: var(--muted);
  line-height: 1.7;
}
a {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-height: 44px;
  padding: 0 16px;
  color: #066b73;
  background: #e1f6f1;
  border-radius: 24px;
  font-weight: 750;
  font-size: .9rem;
  text-decoration: none;
  transition: background-color .18s;
}
a svg {
  stroke: currentColor;
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2;
}
@media (hover: hover) and (pointer: fine) {
  a:hover { background: #c7efe9; }
}
@media (max-width: 650px) {
  .profile-title { gap: 8px; }
  p { font-size: .94rem; }
  a { min-height: 36px; padding: 0 12px; font-size: .84rem; }
}
</style>
