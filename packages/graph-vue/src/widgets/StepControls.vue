<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { loadSettings, PLAY_SPEEDS, saveSettings, settings, tweenMs } from '../settings'
import { stepAction } from '../stepKeys'

// the controls the pointer is over or that were used last take the page-level keys
let active: symbol | undefined

const props = defineProps<{ count: number; modelValue: number }>()
const emit = defineEmits<{ 'update:modelValue': [n: number] }>()

const playing = ref(false)
const HINT = 'Keyboard shortcuts: Left and Right arrows step, Space plays or pauses, Home and End jump to the first and last step.'
const me = Symbol()
const root = ref<HTMLElement>()
const speed = {
  get value() { return settings.playSpeed },
  set value(v: number) { settings.playSpeed = v; saveSettings() },
}
let timer: ReturnType<typeof setTimeout> | undefined

// the end buttons use aria-disabled, not disabled, so a focused button keeps focus when it becomes inert
const set = (n: number) => emit('update:modelValue', Math.max(0, Math.min(props.count - 1, n)))
function tick() {
  if (!playing.value) return
  if (props.modelValue >= props.count - 1) { playing.value = false; return }
  set(props.modelValue + 1)
  timer = setTimeout(tick, (tweenMs() + 1200) / speed.value)
}
function toggle() {
  if (playing.value) { playing.value = false; clearTimeout(timer); return }
  if (props.modelValue >= props.count - 1) set(0)
  playing.value = true
  timer = setTimeout(tick, 400 / speed.value)
}
watch(() => props.count, () => { playing.value = false; clearTimeout(timer); lowest = 0; hold() })

// The controls never move up while stepping: when the drawing above gets shorter, the gap it leaves goes above the controls.
// They still move down once when a step needs more room; a new width or a new run starts over. Not in a walkthrough, whose
// sticky figure fits its drawing to the space left over (Walkthrough.vue) and would shrink it to make room for the gap.
const pad = ref(0)
let lowest = 0, width = 0
function hold() {
  const el = root.value, box = el?.parentElement
  if (!el || !box || el.closest('.ga-wt-body')) return
  const w = box.getBoundingClientRect().width
  if (w !== width) { width = w; lowest = 0 }
  const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top - pad.value
  lowest = Math.max(lowest, top)
  pad.value = lowest - top
}
let held: ResizeObserver | undefined

function onKey(ev: KeyboardEvent) {
  if (ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return
  if (ev.key === 'ArrowRight') { set(props.modelValue + 1); ev.preventDefault() }
  else if (ev.key === 'ArrowLeft') { set(props.modelValue - 1); ev.preventDefault() }
  else if (ev.key === 'Home') { set(0); ev.preventDefault() }
  else if (ev.key === 'End') { set(props.count - 1); ev.preventDefault() }
}
// page-level keys; a walkthrough step or a focused control that handled the key has already prevented it
function onDoc(ev: KeyboardEvent) {
  if (active !== me || !visible) return
  const a = stepAction(ev)
  if (!a) return
  ev.preventDefault()
  if (a === 'toggle') toggle()
  else set(a === 'next' ? props.modelValue + 1 : a === 'prev' ? props.modelValue - 1 : a === 'first' ? 0 : props.count - 1)
}
const claim = () => { active = me }
const release = () => { if (active === me) active = undefined }
// off-screen players must not swallow the page's keys
let visible = true
let io: IntersectionObserver | undefined
onMounted(() => {
  loadSettings()
  document.addEventListener('keydown', onDoc)
  root.value?.parentElement?.addEventListener('pointerenter', claim)
  root.value?.parentElement?.addEventListener('focusin', claim)
  root.value?.parentElement?.addEventListener('pointerleave', release)
  root.value?.parentElement?.addEventListener('focusout', release)
  if (root.value && typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting })
    io.observe(root.value)
  }
  if (root.value?.parentElement && typeof ResizeObserver !== 'undefined') { held = new ResizeObserver(hold); held.observe(root.value.parentElement) }
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  io?.disconnect()
  held?.disconnect()
  document.removeEventListener('keydown', onDoc)
  if (active === me) active = undefined
})
</script>

<template>
  <div ref="root" class="ga-controls" :style="pad ? { marginTop: `calc(0.25rem + ${pad}px)` } : undefined" role="group" aria-label="Step controls" @keydown="onKey">
    <button type="button" class="ga-btn ga-icon-btn" :aria-disabled="modelValue === 0" aria-label="First step" title="First step (Home)" @click="set(0)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M18 6l-9 6 9 6z" /></svg>
    </button>
    <button type="button" class="ga-btn ga-icon-btn" :aria-disabled="modelValue === 0" aria-label="Previous step" title="Previous step (←)" @click="set(modelValue - 1)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-7 6 7 6z" /></svg>
    </button>
    <button type="button" class="ga-btn ga-icon-btn ga-play" :aria-label="playing ? 'Pause' : 'Play'" :title="playing ? 'Pause' : 'Play'" @click="toggle">
      <svg v-if="!playing" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" /></svg>
      <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
    </button>
    <button type="button" class="ga-btn ga-icon-btn" :aria-disabled="modelValue >= count - 1" aria-label="Next step" title="Next step (→)" @click="set(modelValue + 1)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l7 6-7 6z" /></svg>
    </button>
    <button type="button" class="ga-btn ga-icon-btn" :aria-disabled="modelValue >= count - 1" aria-label="Last step" title="Last step (End)" @click="set(count - 1)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14M6 6l9 6-9 6z" /></svg>
    </button>
    <input class="ga-slider" type="range" min="0" :max="count - 1" :value="modelValue" aria-label="Step" @input="set(Number(($event.target as HTMLInputElement).value))" />
    <span class="ga-step-count" aria-live="polite">{{ modelValue + 1 }} / {{ count }}</span>
    <label class="ga-speed">
      <span class="ga-sr-only">Speed</span>
      <select :value="speed.value" @change="speed.value = Number(($event.target as HTMLSelectElement).value)" aria-label="Playback speed">
        <option v-for="v in PLAY_SPEEDS" :key="v" :value="v">{{ v }}×</option>
      </select>
    </label>
    <button type="button" class="ga-btn ga-icon-btn" :aria-label="HINT" :title="HINT">?</button>
  </div>
</template>
