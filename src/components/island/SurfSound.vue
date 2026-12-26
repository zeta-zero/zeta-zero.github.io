<script setup>
import { onBeforeUnmount, ref } from 'vue'
import Icon from './Icon.vue'

const active = ref(false)
const unavailable = ref(false)
let context
let volume
let stopTimer

// Slowly varying low-passed noise makes the surf continuous, even on long reads.
function makeSurf() {
  context = new AudioContext()
  volume = context.createGain()
  volume.gain.value = 0
  volume.connect(context.destination)

  const buffer = context.createBuffer(2, context.sampleRate * 7, context.sampleRate)
  for (let i = 0; i < 2; i++) {
    const channel = buffer.getChannelData(i)
    for (let j = 0; j < channel.length; j++) channel[j] = Math.random() * 2 - 1
  }

  const source = context.createBufferSource()
  source.buffer = buffer
  source.loop = true
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 740
  filter.Q.value = -.8
  source.connect(filter).connect(volume)
  for (const [rate, depth] of [[.13, 390], [.091, 180]]) {
    const swell = context.createOscillator()
    swell.frequency.value = rate
    const amount = context.createGain()
    amount.gain.value = depth
    swell.connect(amount).connect(filter.frequency)
    swell.start()
  }
  source.start()
}

async function toggle() {
  clearTimeout(stopTimer)
  try {
    if (!context) makeSurf()
    active.value = !active.value
    if (active.value) await context.resume()
    volume.gain.setTargetAtTime(active.value ? .27 : 0, context.currentTime, .12)
    if (!active.value) stopTimer = setTimeout(() => context.suspend(), 650)
  } catch {
    unavailable.value = true
    active.value = false
  }
}
onBeforeUnmount(() => {
  clearTimeout(stopTimer)
  context?.close()
})
</script>

<template>
  <button class="nav-action" :class="{ playing: active }" :disabled="unavailable"
          :aria-pressed="active" aria-label="海浪声"
          :title="unavailable ? '浏览器无法播放海浪声' : active ? '关闭海浪声' : '听听海浪声'" @click="toggle">
    <Icon :name="active ? 'sound' : 'mute'" :size="21" />
  </button>
</template>
