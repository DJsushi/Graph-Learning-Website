<script setup lang="ts">
// Concept-page toolbar: open/close all proofs, recall mode. Also owns the copy-link buttons and print handling.
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vitepress'
import { loadSettings, saveSettings, settings } from '@gv/settings'

const route = useRoute()
// the box colours (custom.css --ga-<kind>)
const LEGEND = [['def', 'Definition'], ['stmt', 'Theorem, lemma'], ['alg', 'Algorithm'], ['idea', 'Intuition'], ['warn', 'Pitfall'], ['ex', 'Example']]
const allOpen = ref(false)
const proofs = () => [...document.querySelectorAll<HTMLDetailsElement>('details.ga-proof')]
const hasProofs = ref(false)
const hasRecall = ref(false)
const sync = () => {
  const p = proofs(); hasProofs.value = p.length > 0; allOpen.value = p.length > 0 && p.every(d => d.open)
  hasRecall.value = !!document.querySelector(HIDDEN)
}
function toggleProofs() { const o = !allOpen.value; proofs().forEach(d => { d.open = o }); sync() }

const HIDDEN = '.ga-statement > .ga-box-body, .ga-definition > .ga-box-body, .ga-algorithm > .ga-box-body, .ga-intuition > .ga-box-body, .ga-proof-body'
function applyRecall() {
  document.documentElement.classList.toggle('ga-recall', settings.recall)
  document.querySelectorAll<HTMLElement>(HIDDEN).forEach(el => {
    el.classList.remove('ga-revealed')
    if (settings.recall) { el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', 'Click to reveal') }
    else { el.removeAttribute('tabindex'); el.removeAttribute('role'); el.removeAttribute('aria-label') }
  })
}
const openShortcuts = () => dispatchEvent(new Event('ga:shortcuts'))
function toggleRecall() { settings.recall = !settings.recall; saveSettings(); applyRecall() }

function reveal(el: HTMLElement) {
  el.classList.add('ga-revealed'); el.removeAttribute('role'); el.removeAttribute('aria-label')
}
function onClick(e: MouseEvent) {
  const t = e.target as HTMLElement
  const body = settings.recall && t.closest<HTMLElement>(HIDDEN)
  if (body && !body.classList.contains('ga-revealed')) { e.preventDefault(); e.stopPropagation(); reveal(body) }
}
function onKey(e: KeyboardEvent) {
  const el = e.target as HTMLElement
  if (settings.recall && (e.key === 'Enter' || e.key === ' ') && el.matches?.(HIDDEN) && !el.classList.contains('ga-revealed')) { e.preventDefault(); reveal(el) }
}
let opened: HTMLDetailsElement[] = []
const beforePrint = () => { opened = proofs().filter(d => !d.open); opened.forEach(d => { d.open = true }) }
const afterPrint = () => { opened.forEach(d => { d.open = false }); opened = [] }

onMounted(() => {
  loadSettings(); applyRecall(); sync()
  document.addEventListener('click', onClick, true)
  document.addEventListener('keydown', onKey)
  document.addEventListener('toggle', sync, true)
  window.addEventListener('beforeprint', beforePrint)
  window.addEventListener('afterprint', afterPrint)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onClick, true)
  document.removeEventListener('keydown', onKey)
  document.removeEventListener('toggle', sync, true)
  window.removeEventListener('beforeprint', beforePrint)
  window.removeEventListener('afterprint', afterPrint)
  document.documentElement.classList.remove('ga-recall')
})
watch(() => route.path, async () => { await nextTick(); applyRecall(); sync() })
</script>

<template>
  <div class="ga-tools" role="group" aria-label="Page tools">
    <button v-if="hasProofs" type="button" class="ga-tool" @click="toggleProofs">{{ allOpen ? 'Close all proofs' : 'Open all proofs' }}</button>
    <button v-if="hasRecall" type="button" class="ga-tool" :aria-pressed="settings.recall" @click="toggleRecall">Recall mode: {{ settings.recall ? 'on' : 'off' }}</button>
    <button type="button" class="ga-tool" aria-keyshortcuts="Shift+?" title="Keyboard shortcuts (?)" @click="openShortcuts">Shortcuts <kbd class="ga-tool-key">?</kbd></button>
    <details class="ga-legend">
      <summary class="ga-tool">Colour key</summary>
      <span class="ga-legend-items"><span v-for="[k, t] in LEGEND" :key="k" class="ga-legend-item"><i :style="{ background: `var(--ga-${k}-rule)` }" aria-hidden="true"></i>{{ t }}</span></span>
    </details>
    <span v-if="hasRecall && settings.recall" class="ga-tools-note">Say each statement, definition or proof from its name first, then click it to reveal.</span>
  </div>
</template>

<style>
.ga-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem 0.6rem; margin: 0.7rem 0 0; font-size: 0.85rem; }
.ga-tool { font: inherit; cursor: pointer; color: var(--vp-c-text-2); background: none; border: 1px solid var(--vp-c-divider); border-radius: 6px; padding: 0.15em 0.6em; }
.ga-tool:hover { color: var(--vp-c-brand-1); border-color: var(--vp-c-brand-1); }
.ga-tool[aria-pressed="true"] { color: var(--vp-c-brand-1); border-color: var(--vp-c-brand-1); }
.ga-tool:focus-visible, html.ga-recall :is(.ga-box-body, .ga-proof-body):focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
.ga-tool-key { font: inherit; font-size: 0.85em; opacity: 0.7; }
@media (hover: none) { .ga-tool-key { display: none; } }
.ga-tools-note { color: var(--vp-c-text-2); }
.ga-legend { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.4rem 0.75rem; }
.ga-legend-items { display: inline-flex; flex-wrap: wrap; gap: 0.3rem 0.9rem; }
.ga-legend > summary { list-style: none; }
.ga-legend > summary::-webkit-details-marker { display: none; }
.ga-legend[open] > summary { color: var(--vp-c-brand-1); border-color: var(--vp-c-brand-1); }
.ga-legend-item { display: inline-flex; align-items: center; gap: 0.35em; color: var(--vp-c-text-2); }
.ga-legend-item i { width: 0.7em; height: 0.7em; border-radius: 2px; }
html.ga-recall :is(.ga-statement > .ga-box-body, .ga-definition > .ga-box-body, .ga-algorithm > .ga-box-body, .ga-intuition > .ga-box-body, .ga-proof-body):not(.ga-revealed) { position: relative; cursor: pointer; user-select: none; }
html.ga-recall :is(.ga-statement > .ga-box-body, .ga-definition > .ga-box-body, .ga-algorithm > .ga-box-body, .ga-intuition > .ga-box-body, .ga-proof-body):not(.ga-revealed) > * { filter: blur(7px); transition: filter 0.2s; }
html.ga-recall :is(.ga-statement > .ga-box-body, .ga-definition > .ga-box-body, .ga-algorithm > .ga-box-body, .ga-intuition > .ga-box-body, .ga-proof-body):not(.ga-revealed)::after { content: 'Click to reveal'; position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-weight: 600; color: var(--vp-c-text-1); }
@media (prefers-reduced-motion: reduce) { html.ga-recall :is(.ga-box-body, .ga-proof-body) > * { transition: none !important; } }
</style>
