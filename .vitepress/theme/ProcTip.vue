<script setup lang="ts">
// Tooltip on a procedure name in pseudocode (a.ga-proc[data-tip], markdown.ts): what the procedure does, its cost, a link to its
// definition. Hover or focus shows it, Esc closes it; on touch a tap toggles it (the link in the tooltip then navigates).
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

type Tip = { name: string; description: string; cost?: string; href: string; link: HTMLAnchorElement }
const ID = 'ga-proc-tip'
const tip = ref<Tip>()
const pos = ref({ x: 0, y: 0 })
const el = ref<HTMLElement>()
let openTimer: ReturnType<typeof setTimeout> | undefined
let closeTimer: ReturnType<typeof setTimeout> | undefined
let touch = false

const procLink = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLAnchorElement>('a.ga-proc[data-tip]') : null)
const inTip = (t: EventTarget | null) => t instanceof Node && !!el.value?.contains(t)

function hide() {
  clearTimeout(openTimer)
  tip.value?.link.removeAttribute('aria-describedby')
  tip.value = undefined
}
async function show(a: HTMLAnchorElement) {
  clearTimeout(closeTimer)
  if (tip.value?.link === a) return
  hide()
  tip.value = { name: a.dataset.proc!, description: a.dataset.tip!, cost: a.dataset.cost, href: a.href, link: a }
  a.setAttribute('aria-describedby', ID)
  // place below the name, or above when it does not fit; keep it inside the viewport
  pos.value = { x: -9999, y: 0 }
  await nextTick()
  if (!el.value || tip.value?.link !== a) return
  const r = a.getBoundingClientRect(), w = el.value.offsetWidth, h = el.value.offsetHeight
  const below = r.bottom + 6 + h <= window.innerHeight - 8 || r.top - 6 - h < 8
  pos.value = { x: Math.min(Math.max(8, r.left), window.innerWidth - w - 8), y: below ? r.bottom + 6 : r.top - 6 - h }
}
const cancelClose = () => clearTimeout(closeTimer)
const scheduleClose = () => { clearTimeout(closeTimer); closeTimer = setTimeout(hide, 180) }

function onOver(ev: PointerEvent) {
  if (ev.pointerType !== 'mouse') return
  const a = procLink(ev.target)
  if (a) { clearTimeout(openTimer); openTimer = setTimeout(() => show(a), 150) }
  else if (inTip(ev.target)) clearTimeout(closeTimer)
}
function onOut(ev: PointerEvent) {
  if (ev.pointerType !== 'mouse' || !(procLink(ev.target) || inTip(ev.target))) return
  clearTimeout(openTimer)
  if (tip.value) scheduleClose()
}
function onFocusIn(ev: FocusEvent) { const a = procLink(ev.target); if (a) show(a) }
function onFocusOut(ev: FocusEvent) { if (procLink(ev.target)) scheduleClose() }
function onDown(ev: PointerEvent) {
  touch = ev.pointerType !== 'mouse'
  if (tip.value && !procLink(ev.target) && !inTip(ev.target)) hide()
}
function onClick(ev: MouseEvent) {
  // touch: the first tap shows the tooltip instead of following the link, a second tap on the name hides it
  const a = procLink(ev.target)
  if (!a || !touch) return
  ev.preventDefault()
  ev.stopPropagation()
  if (tip.value?.link === a) hide()
  else show(a)
}
function onKey(ev: KeyboardEvent) { if (ev.key === 'Escape' && tip.value) hide() }
function onScroll(ev: Event) { if (tip.value && !inTip(ev.target)) hide() }

const listeners: [string, EventListener, boolean][] = [
  ['pointerover', onOver as EventListener, false], ['pointerout', onOut as EventListener, false], ['focusin', onFocusIn as EventListener, false],
  ['focusout', onFocusOut as EventListener, false], ['pointerdown', onDown as EventListener, false], ['click', onClick as EventListener, true],
  ['keydown', onKey as EventListener, false], ['scroll', onScroll, true],
]
onMounted(() => { for (const [t, f, capture] of listeners) document.addEventListener(t, f, capture) })
onBeforeUnmount(() => { for (const [t, f, capture] of listeners) document.removeEventListener(t, f, capture) })
</script>

<template>
  <Teleport to="body">
    <div v-if="tip" :id="ID" ref="el" class="ga-proc-tip" role="tooltip" :style="{ left: `${pos.x}px`, top: `${pos.y}px` }"
      @pointerenter="cancelClose" @pointerleave="scheduleClose">
      <a class="ga-proc-tip-name" :href="tip.href" @click="hide">{{ tip.name }}</a>
      <p class="ga-proc-tip-desc">{{ tip.description }}</p>
      <p v-if="tip.cost" class="ga-proc-tip-cost">Cost: {{ tip.cost }}</p>
      <a class="ga-proc-tip-go" :href="tip.href" @click="hide">Go to definition →</a>
    </div>
  </Teleport>
</template>
