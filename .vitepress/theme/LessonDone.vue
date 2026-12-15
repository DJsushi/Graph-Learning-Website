<script setup lang="ts">
// "Mark as done" toggle for the current lesson; also records the visit for "Continue where you left off" and the active study time (activity.ts).
import { computed, onMounted, onUnmounted, watch } from 'vue'
import { useData } from 'vitepress'
import { addStudyTime, loadProgress, markVisited, progress, toggleDone, toggleReview } from '@gv/progress'
import { trackActivity } from '@gv/activity'

const props = defineProps<{ record?: boolean; footer?: boolean }>()
const { page, frontmatter } = useData()
const path = computed(() => page.value.relativePath.replace(/\.md$/, ''))
const review = computed(() => !!progress.review[path.value])
const done = computed(() => !!progress.done[path.value])
let stop: (() => void) | undefined
onUnmounted(() => stop?.())
onMounted(() => {
  loadProgress()
  if (props.record) watch(path, p => frontmatter.value.course && markVisited(p), { immediate: true })
  if (props.record) stop = trackActivity(s => frontmatter.value.course && addStudyTime(path.value, s))
})
</script>

<template>
  <div v-if="frontmatter.course && (frontmatter.lecture || frontmatter.chapter)" class="ga-done-row" :class="{ 'ga-done-footer': footer }">
  <button type="button" class="ga-btn ga-done-btn" :class="{ active: done }" :aria-pressed="done" @click="toggleDone(path)">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="done ? 'M5 12.5l4.5 4.5L19 7.5' : 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z'" /></svg>
    {{ done ? 'Done' : 'Mark as done' }}
  </button>
  <button type="button" class="ga-btn ga-done-btn" :class="{ active: review }" :aria-pressed="review" @click="toggleReview(path)">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v16l-5-4-5 4z" :style="{ fill: review ? 'currentColor' : 'none' }" /></svg>
    {{ review ? 'Marked for review' : 'Mark for review' }}
  </button>
  </div>
</template>

<style>
.ga-done-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; }
.ga-done-row > .ga-done-btn { display: inline-flex; align-items: center; gap: 0.35em; }
.ga-done-footer { justify-content: center; }
</style>
