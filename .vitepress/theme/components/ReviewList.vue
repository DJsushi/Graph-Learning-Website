<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { data } from '../../data/site.data'
import { loadProgress, progress, toggleReview } from '@gv/progress'

const props = defineProps<{ course?: 'theory' | 'algorithms' }>()
const names = { theory: 'Graph Theory', algorithms: 'Graph Algorithms' }
onMounted(loadProgress)
// pages and lectures marked "to review", with the chapter or lecture they belong to
const items = computed(() => [
  ...data.pages.map(p => ({ path: p.path, course: p.course, title: p.title, where: data.topics.find(t => t.slug === p.chapter)?.title ?? '' })),
  ...data.lessons.map(l => ({ path: l.path, course: l.course, title: l.title, where: `Lecture ${l.lecture}` })),
].filter(i => progress.review[i.path] && (!props.course || i.course === props.course)))
</script>

<template>
  <section v-if="items.length" class="ga-course-review">
    <h2 id="to-review">To review ({{ items.length }})</h2>
    <ul>
      <li v-for="i in items" :key="i.path">
        <a :href="withBase(`/${i.path}`)">{{ i.title }}</a>
        <span class="ga-review-where"> · {{ [i.where, course ? '' : names[i.course]].filter(Boolean).join(' · ') }}</span>
        <button type="button" class="ga-review-x" :aria-label="`Remove ${i.title} from the review list`" @click="toggleReview(i.path)">×</button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.ga-course-review h2 { margin-top: 0; }
.ga-review-where { color: var(--vp-c-text-2); font-size: 0.9em; }
.ga-review-x { margin-left: 0.4rem; padding: 0 0.4rem; border-radius: 4px; color: var(--vp-c-text-2); cursor: pointer; }
.ga-review-x:hover, .ga-review-x:focus-visible { color: var(--vp-c-text-1); background: var(--vp-c-default-soft); }
</style>
