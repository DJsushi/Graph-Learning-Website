<script setup lang="ts">
// "?" anywhere (outside text fields and the graph editor, which has its own list) opens the site's keyboard shortcuts.
// Other components open it with window.dispatchEvent(new Event('ga:shortcuts')).
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { isHelpKey } from '@gv/reading'

const dlg = ref<HTMLDialogElement>()
const mac = ref(false)
const GROUPS = (mod: string): [string, [string, string][]][] => [
  ['Anywhere', [
    [`${mod} K or /`, 'Search the site'],
    ['[ ]', 'Previous · next page (the links at the page foot)'],
    ['?', 'Show this list'],
    ['Esc', 'Close a preview, tooltip or dialog'],
  ]],
  ['Figures and step players (pointer over or focus inside)', [
    ['← →', 'Previous · next step'],
    ['Home End', 'First · last step'],
    ['Space', 'Play · pause'],
  ]],
  ['Walkthroughs (a step in the text focused)', [
    ['← →', 'Previous · next step'],
    ['Home End', 'First · last step'],
  ]],
  ['Concept pages', [
    ['Enter or Space', 'Reveal a hidden statement in recall mode'],
  ]],
  ['Quizzes (focus inside the question)', [
    ['1 … 9', 'Pick that choice'],
    ['↑ ↓', 'Move between choices'],
  ]],
  ['Reference', [
    ['/', 'Jump to the reference search box'],
  ]],
  ['Flashcards', [
    ['Space', 'Show the statement'],
    ['K or →', 'I knew it'],
    ['A or ←', 'Again'],
  ]],
  ['Graph editor (playground, sandboxes)', [
    [`${mod} Z · ${mod} Shift Z`, 'Undo · redo'],
    ['Delete', 'Delete the selection'],
    ['?', 'The editor\'s own full list, while it has focus'],
  ]],
]

const open = () => { if (!dlg.value?.open) dlg.value?.showModal() }
function onKey(ev: KeyboardEvent) {
  if (!isHelpKey(ev) || document.querySelector('dialog[open]')) return
  ev.preventDefault()
  open()
}
onMounted(() => {
  mac.value = /Mac|iPhone|iPad/.test(navigator.platform)
  document.addEventListener('keydown', onKey)
  addEventListener('ga:shortcuts', open)
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKey)
  removeEventListener('ga:shortcuts', open)
})
</script>

<template>
  <dialog ref="dlg" class="ga-dialog ga-keys-dialog" aria-labelledby="ga-keys-title" @click.self="dlg?.close()">
    <div class="ga-dialog-body">
      <div class="ga-dialog-head">
        <h2 id="ga-keys-title">Keyboard shortcuts</h2>
        <button type="button" class="ga-btn ga-icon-btn" aria-label="Close" @click="dlg?.close()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
      <section v-for="[title, keys] in GROUPS(mac ? '⌘' : 'Ctrl')" :key="title" class="ga-keys-group">
        <h3>{{ title }}</h3>
        <dl class="ga-shortcuts">
          <template v-for="[k, v] in keys" :key="k + v">
            <dt><template v-for="(part, i) in k.split(' ')" :key="i"><kbd v-if="!/^(·|or|…)$/.test(part)">{{ part }}</kbd><span v-else class="ga-keys-sep"> {{ part }} </span></template></dt>
            <dd>{{ v }}</dd>
          </template>
        </dl>
      </section>
    </div>
  </dialog>
</template>

<style>
.ga-keys-dialog { width: min(560px, calc(100vw - 32px)); max-height: min(80vh, 760px); overflow-y: auto; overscroll-behavior: contain; }
.ga-keys-group + .ga-keys-group { margin-top: 14px; }
.ga-keys-group h3 { margin: 0 0 6px; font-size: 0.78rem; font-weight: 600; letter-spacing: 0.02em; text-transform: uppercase; color: var(--vp-c-text-3); }
.ga-keys-dialog .ga-shortcuts { grid-template-columns: minmax(7.5rem, auto) 1fr; align-items: baseline; }
.ga-keys-dialog kbd {
  display: inline-block; min-width: 1.6em; margin: 0 2px 2px 0; padding: 1px 6px; text-align: center;
  font: 500 0.78rem/1.5 var(--vp-font-family-mono); color: var(--vp-c-text-1);
  background: var(--vp-c-bg-soft); border: 1px solid var(--vp-c-divider); border-bottom-width: 2px; border-radius: 5px;
}
.ga-keys-sep { color: var(--vp-c-text-3); font-size: 0.78rem; }
</style>
