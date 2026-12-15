<script setup lang="ts">
// `[` and `]` follow the page footer's Previous / Next links, so the keys always agree with what the footer shows.
import { onBeforeUnmount, onMounted } from 'vue'
import { pagerKey } from '../../packages/content/nav'

function onKey(ev: KeyboardEvent) {
  const a = pagerKey(ev)
  if (a && document.querySelector('dialog[open], .VPLocalSearchBox')) return   // an open dialog has the keyboard
  const link = a && document.querySelector<HTMLAnchorElement>(`.VPDocFooter .pager-link.${a}`)
  if (!link) return
  ev.preventDefault()
  link.click()
}
onMounted(() => document.addEventListener('keydown', onKey))
onBeforeUnmount(() => document.removeEventListener('keydown', onKey))
</script>

<template><span hidden /></template>

<style>
/* key hint in the footer labels (config docFooter); no keyboard on touch screens */
.VPDocFooter .ga-key { margin-left: 0.4em; padding: 0 0.35em; border: 1px solid var(--vp-c-divider); border-radius: 4px; font-family: var(--vp-font-family-mono); font-size: 0.85em; }
@media (hover: none) { .VPDocFooter .ga-key { display: none; } }
</style>
