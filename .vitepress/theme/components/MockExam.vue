<script setup lang="ts">
// Timer for a mock exam on paper: the time is split over the questions by points. Survives a reload (localStorage).
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps<{ minutes: number; questions: [string, number][] }>()
const KEY = 'graph-atlas-mock-exam-v1'
const start = ref<number | null>(null)   // when the timer started, shifted forward by the paused time
const paused = ref<number | null>(null)  // when it was paused
const now = ref(0)
let tick: ReturnType<typeof setInterval> | undefined

const total = computed(() => props.minutes * 60_000)
const elapsed = computed(() => (start.value === null ? 0 : Math.min(total.value, (paused.value ?? now.value) - start.value)))
const over = computed(() => start.value !== null && elapsed.value >= total.value)
const points = computed(() => props.questions.reduce((s, q) => s + q[1], 0))
// end of each question's share of the time, in ms from the start
const plan = computed(() => {
  let t = 0
  return props.questions.map(([topic, p], i) => { t += (total.value * p) / points.value; return { n: i + 1, topic, p, end: t } })
})
const current = computed(() => (start.value === null || over.value ? 0 : plan.value.find(q => elapsed.value < q.end)?.n ?? 0))

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}

function save() {
  try {
    if (start.value === null) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, JSON.stringify({ start: start.value, paused: paused.value }))
  } catch { /* storage unavailable: the timer still runs on this page */ }
}
function run() {
  clearInterval(tick)
  tick = undefined
  now.value = Date.now()
  if (start.value !== null && paused.value === null && !over.value) tick = setInterval(() => { now.value = Date.now(); if (over.value) run() }, 1000)
}
function begin() { start.value = Date.now(); paused.value = null; save(); run() }
function pause() { paused.value = Date.now(); save(); run() }
function resume() { start.value! += Date.now() - paused.value!; paused.value = null; save(); run() }
function stop() { start.value = null; paused.value = null; save(); run() }

onMounted(() => {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (o && Number.isFinite(o.start)) { start.value = o.start; paused.value = Number.isFinite(o.paused) ? o.paused : null }
  } catch { /* ignore a broken value */ }
  run()
})
onBeforeUnmount(() => clearInterval(tick))
</script>

<template>
  <section class="ga-mock" aria-label="Mock exam timer">
    <div class="ga-mock-bar">
      <template v-if="start === null">
        <button type="button" class="ga-btn ga-btn-primary" @click="begin">Start the {{ minutes }}-minute timer</button>
        <span class="ga-mock-note">Paper and pen, no notes. The timer keeps running if you leave the page.</span>
      </template>
      <template v-else>
        <span class="ga-mock-clock" role="timer" :aria-label="`Time left ${clock(total - elapsed)}`">{{ clock(total - elapsed) }}</span>
        <span class="ga-mock-note">{{ over ? 'Time is up. Mark your answers against the checklists below.' : paused !== null ? 'Paused' : 'left' }}</span>
        <button v-if="!over && paused === null" type="button" class="ga-btn" @click="pause">Pause</button>
        <button v-else-if="!over" type="button" class="ga-btn ga-btn-primary" @click="resume">Resume</button>
        <button type="button" class="ga-btn ga-btn-quiet" @click="stop">{{ over ? 'Reset' : 'Stop' }}</button>
      </template>
    </div>
    <div class="ga-mock-meter" aria-hidden="true"><span :style="{ transform: `scaleX(${elapsed / total})` }" /></div>
    <ol class="ga-mock-plan">
      <li v-for="q in plan" :key="q.n" :class="{ 'is-now': q.n === current, 'is-past': start !== null && elapsed >= q.end }" :aria-current="q.n === current ? 'step' : undefined">
        <span class="ga-mock-q">Q{{ q.n }}</span>
        <span class="ga-mock-topic">{{ q.topic }}</span>
        <span class="ga-mock-pts">{{ q.p }} pts</span>
        <span class="ga-mock-by">by {{ clock(q.end) }}</span>
      </li>
    </ol>
    <p class="ga-sr-only" aria-live="polite">{{ over ? 'Time is up.' : current ? `Now question ${current}: ${plan[current - 1].topic}.` : '' }}</p>
  </section>
</template>

<style scoped>
.ga-mock { margin: 1rem 0 1.5rem; padding: 0.8rem 1rem; border: 1px solid var(--vp-c-divider); border-radius: 10px; max-width: var(--ga-measure); }
.ga-mock-bar { display: flex; flex-wrap: wrap; gap: 0.5rem 0.8rem; align-items: center; min-height: 2.5rem; }
.ga-mock-clock { font-size: 1.5rem; font-weight: 600; font-variant-numeric: tabular-nums; }
.ga-mock-note { color: var(--vp-c-text-2); font-size: 0.9rem; flex: 1 1 12rem; }
.ga-mock-meter { height: 4px; margin: 0.6rem 0; border-radius: 2px; background: var(--vp-c-divider); overflow: hidden; }
.ga-mock-meter > span { display: block; height: 100%; background: var(--vp-c-brand-1); transform-origin: left; transition: transform 1s linear; }
.vp-doc .ga-mock-plan { list-style: none; padding: 0; margin: 0; }
.vp-doc .ga-mock-plan li { display: grid; grid-template-columns: 2.5rem 1fr auto 5.5rem; gap: 0.5rem; margin: 0; padding: 0.2rem 0.4rem; border-radius: 6px; font-size: 0.92rem; }
.ga-mock-plan .is-now { background: var(--vp-c-brand-soft); font-weight: 600; }
.ga-mock-plan .is-past { color: var(--vp-c-text-3); }
.ga-mock-q, .ga-mock-pts, .ga-mock-by { font-variant-numeric: tabular-nums; }
.ga-mock-pts, .ga-mock-by { color: var(--vp-c-text-2); text-align: right; }
@media (max-width: 480px) { .vp-doc .ga-mock-plan li { grid-template-columns: 2.2rem 1fr auto; } .ga-mock-by { grid-column: 3; grid-row: 2; } }
@media (prefers-reduced-motion: reduce) { .ga-mock-meter > span { transition: none; } }
</style>
