<script setup lang="ts">
// Reading aids on long pages: a thin progress bar, a back-to-top button, and on lessons an offer to
// continue where the reader stopped last time. All fixed-position: nothing here moves the page layout.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useData, useRoute } from 'vitepress'
import { anchorAt, getPlace, scrollFraction, setPlace, type Place } from '@gv/reading'

const { frontmatter, page } = useData()
const route = useRoute()
const isDoc = computed(() => !frontmatter.value.layout || frontmatter.value.layout === 'doc')
const isLesson = computed(() => !!frontmatter.value.course && !!(frontmatter.value.chapter || frontmatter.value.lecture))
const path = () => page.value.relativePath

const bar = ref<HTMLElement>()
const long = ref(false)        // page is at least two screens tall
const showTop = ref(false)
const resume = ref<Place>()

const ANCHORS = '.vp-doc :is(h2, h3, h4)[id], .vp-doc .ga-box[id]'
// the reading line sits just under the fixed nav, where an anchor jump lands (custom.css scroll-margin-top)
const line = () => (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--vp-nav-height')) || 64) + 16
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function labelOf(el: Element): string {
  const head = el.matches('.ga-box') ? el.querySelector('.ga-box-head') : el
  const c = head?.cloneNode(true) as HTMLElement | undefined
  c?.querySelectorAll('button, .header-anchor, .katex-mathml').forEach(n => n.remove())
  const t = (c?.textContent ?? '').replace(/[\s​]+/g, ' ').trim()
  return t.length > 60 ? `${t.slice(0, 57)}…` : t
}

let frame = 0
function update() {
  frame = 0
  const h = document.documentElement.scrollHeight, vh = innerHeight
  long.value = isDoc.value && h > 2 * vh
  if (bar.value) bar.value.style.transform = `scaleX(${scrollFraction(scrollY, h, vh)})`
  showTop.value = long.value && scrollY > 1.5 * vh
  if (resume.value && scrollY > vh / 2) resume.value = undefined
}
const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }

let saveTimer: ReturnType<typeof setTimeout> | undefined
function save() {
  saveTimer = undefined
  if (!isLesson.value) return
  const vh = innerHeight
  if (scrollY < vh / 2) return   // near the top: nothing worth resuming, keep the older place
  if (scrollFraction(scrollY, document.documentElement.scrollHeight, vh) > 0.97) return setPlace(path(), null)
  const els = [...document.querySelectorAll(ANCHORS)]
  const tops = els.map(e => e.getBoundingClientRect().top)
  const i = anchorAt(tops, line())
  if (i < 0) return
  setPlace(path(), { id: els[i].id, offset: Math.round(line() - tops[i]), label: labelOf(els[i]) })
}
function onScroll() {
  schedule()
  if (!saveTimer) saveTimer = setTimeout(save, 400)
}

function target(p: Place) { return document.getElementById(p.id) }
async function offerResume() {
  resume.value = undefined
  if (!isLesson.value || location.hash) return
  await nextTick()
  // after VitePress has restored a back/forward position: the reader is already back
  requestAnimationFrame(() => {
    const p = getPlace(path()), el = p && target(p)
    if (!p || !el || scrollY > 200 || el.getBoundingClientRect().top < innerHeight) return
    resume.value = p
  })
}
function goResume() {
  const p = resume.value, el = p && target(p)
  resume.value = undefined
  if (!p || !el) return
  scrollTo({ top: scrollY + el.getBoundingClientRect().top - line() + p.offset, behavior: reduced() ? 'auto' : 'smooth' })
  // keyboard users continue from there; the anchor heading is focusable (markdown.ts gives box headings tabindex -1)
  const focusable = el.matches('[tabindex], h1, h2, h3, h4') ? el : el.querySelector<HTMLElement>('[tabindex="-1"]')
  if (focusable instanceof HTMLElement) { if (!focusable.hasAttribute('tabindex')) focusable.tabIndex = -1; focusable.focus({ preventScroll: true }) }
}

function toTop(ev: MouseEvent) {
  scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' })
  // keyboard activation (detail 0): move focus to the title so Tab continues from the top
  if (ev.detail === 0) {
    const h1 = document.querySelector<HTMLElement>('.vp-doc h1, .ga-lesson-title')
    if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }) }
  }
}

let ro: ResizeObserver | undefined
onMounted(() => {
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('resize', schedule)
  // figures and KaTeX change the page height after mount
  ro = new ResizeObserver(schedule)
  ro.observe(document.body)
  update()
  offerResume()
})
onBeforeUnmount(() => {
  removeEventListener('scroll', onScroll)
  removeEventListener('resize', schedule)
  ro?.disconnect()
  cancelAnimationFrame(frame)
  clearTimeout(saveTimer)
})
watch(() => route.path, () => { schedule(); offerResume() })
</script>

<template>
  <div v-show="long" ref="bar" class="ga-read-bar" aria-hidden="true"></div>
  <div v-if="resume" class="ga-resume" role="region" aria-label="Continue reading">
    <button type="button" class="ga-resume-go" @click="goResume">
      <span class="ga-resume-k">Continue where you stopped</span>
      <span class="ga-resume-at">{{ resume.label }}</span>
    </button>
    <button type="button" class="ga-resume-x" aria-label="Dismiss" @click="resume = undefined">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
    </button>
  </div>
  <button type="button" class="ga-to-top" :class="{ on: showTop }"
    aria-label="Back to top" title="Back to top" @click="toTop">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
  </button>
</template>

<style>
.ga-read-bar {
  position: fixed; top: 0; left: 0; right: 0; height: 2px; z-index: calc(var(--vp-z-index-nav, 30) + 1);
  background: var(--vp-c-brand-1); transform-origin: 0 50%; transform: scaleX(0); will-change: transform; pointer-events: none;
}
.ga-to-top, .ga-resume { position: fixed; z-index: var(--vp-z-index-nav, 30); font-family: var(--vp-font-family-base); }
.ga-to-top {
  right: max(16px, env(safe-area-inset-right)); bottom: max(16px, env(safe-area-inset-bottom));
  width: 40px; height: 40px; display: grid; place-items: center; cursor: pointer;
  color: var(--vp-c-text-2); background: var(--vp-c-bg-elv, var(--vp-c-bg)); border: 1px solid var(--vp-c-divider); border-radius: 50%;
  box-shadow: var(--ga-shadow-float, 0 4px 14px rgba(0, 0, 0, 0.12));
  opacity: 0; visibility: hidden; transform: translateY(8px);
  transition: opacity 0.2s, transform 0.2s, visibility 0s linear 0.2s;
}
.ga-to-top.on { opacity: 1; visibility: visible; transform: none; transition: opacity 0.2s, transform 0.2s, visibility 0s; }
.ga-to-top:hover { color: var(--vp-c-brand-1); border-color: var(--vp-c-brand-1); }
.ga-to-top svg, .ga-resume-x svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.ga-resume {
  left: 50%; bottom: max(16px, env(safe-area-inset-bottom)); transform: translateX(-50%);
  width: max-content; max-width: calc(100vw - 32px); display: flex; align-items: stretch;
  background: var(--vp-c-bg-elv, var(--vp-c-bg)); border: 1px solid var(--vp-c-divider); border-radius: 10px;
  box-shadow: var(--ga-shadow-float, 0 4px 14px rgba(0, 0, 0, 0.12)); animation: ga-resume-in 0.25s ease-out;
}
.ga-resume button { font: inherit; background: none; border: 0; cursor: pointer; color: var(--vp-c-text-1); }
.ga-resume-go { flex: 1 1 auto; display: flex; flex-direction: column; align-items: flex-start; gap: 1px; min-width: 0; padding: 8px 6px 8px 14px; text-align: left; border-radius: 10px 0 0 10px; }
.ga-resume-k { font-size: 0.85rem; font-weight: 600; color: var(--vp-c-brand-1); }
.ga-resume-at { font-size: 0.8rem; color: var(--vp-c-text-2); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ga-resume-go:hover .ga-resume-k { text-decoration: underline; }
.ga-resume-x { display: grid; place-items: center; padding: 0 12px; color: var(--vp-c-text-2) !important; border-radius: 0 10px 10px 0; }
.ga-resume-x:hover { color: var(--vp-c-text-1) !important; }
.ga-to-top:focus-visible, .ga-resume button:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
@keyframes ga-resume-in { from { opacity: 0; transform: translate(-50%, 8px); } }
@media (prefers-reduced-motion: reduce) {
  .ga-to-top, .ga-to-top.on { transition: none; transform: none; }
  .ga-resume { animation: none; }
}
@media print { .ga-read-bar, .ga-to-top, .ga-resume { display: none !important; } }
</style>
