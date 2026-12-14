<script setup lang="ts">
// Scrolls the active item into view and ticks finished lessons in the VitePress sidebar (data-done on the matching links; CSS draws the mark).
import { nextTick, onMounted, watch } from 'vue'
import { useRoute, withBase } from 'vitepress'
import { loadProgress, progress } from '@gv/progress'

const route = useRoute()
function mark() {
  const done = new Set(Object.keys(progress.done).map(p => withBase(`/${p}`)))
  const review = new Set(Object.keys(progress.review).map(p => withBase(`/${p}`)))
  for (const a of document.querySelectorAll<HTMLAnchorElement>('.VPSidebar a[href]')) {
    const href = a.getAttribute('href')!.replace(/\.html$/, '').replace(/#.*$/, '')
    a.toggleAttribute('data-done', done.has(href))
    a.toggleAttribute('data-review', review.has(href))
  }
}
// VitePress leaves a long sidebar at the top. Layout still shifts after the first paint (fonts, figures), so centre again once fonts are in.
function reveal() {
  document.querySelector('.VPSidebar .VPSidebarItem.is-active > .item')?.scrollIntoView({ block: 'center' })
}
onMounted(() => {
  loadProgress()
  watch([() => route.path, () => Object.keys(progress.done).join(), () => Object.keys(progress.review).join()], () => nextTick(mark), { immediate: true })
  watch(() => route.path, () => nextTick(() => { reveal(); document.fonts?.ready.then(reveal) }), { immediate: true })
})
</script>

<template><span hidden /></template>

<style>
.VPSidebar a[data-review]::after { content: ' ⚑'; color: var(--vp-c-warning-1, currentColor); font-size: 0.85em; }
</style>
