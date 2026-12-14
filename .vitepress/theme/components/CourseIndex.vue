<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { data } from '../../data/site.data'
import { doneCount, lastVisited, loadProgress, progress } from '@gv/progress'

const props = defineProps<{ course: 'theory' | 'algorithms' }>()
const lessons = computed(() => data.lessons.filter(l => l.course === props.course))
const pages = computed(() => data.pages.filter(p => p.course === props.course))
onMounted(loadProgress)
const done = (ids: string[]) => ids.filter(id => progress.solved[id]).length
// concept pages of a lecture: done / total
const pagesOf = (slug: string) => pages.value.filter(p => p.lectures.includes(slug)).map(p => p.path)
const pct = (slug: string) => { const t = pagesOf(slug); return t.length ? Math.round(100 * doneCount(t) / t.length) : 0 }
const resume = computed(() => {
  const paths = new Set([...lessons.value, ...pages.value].map(l => l.path))
  const p = lastVisited(x => paths.has(x))
  const l = p && [...lessons.value, ...pages.value].find(x => x.path === p)
  return l ? { path: l.path, title: l.title } : undefined
})
const review = computed(() => pages.value.concat(lessons.value as any).filter(l => progress.review[l.path]))
</script>

<template>
  <p v-if="resume" class="ga-course-resume"><a class="ga-btn ga-btn-primary" :href="withBase(`/${resume.path}`)">Continue where you left off: {{ resume.title }}</a></p>
  <section v-if="review.length" class="ga-course-review">
    <h2 id="to-review">To review</h2>
    <ul><li v-for="l in review" :key="l.path"><a :href="withBase(`/${l.path}`)">{{ l.title }}</a></li></ul>
  </section>
  <ol class="ga-lesson-list">
    <li v-for="l in lessons" :key="l.path" class="ga-lesson-card">
      <a :href="withBase(`/${l.path}`)" class="ga-lesson-link" :class="{ 'is-done': progress.done[l.path] }">
        <span class="ga-lesson-num">{{ l.lecture }}</span>
        <span class="ga-lesson-text">
          <span class="ga-lesson-name">{{ l.title }}<span v-if="progress.done[l.path]" class="ga-done-mark"><span class="ga-sr-only">(done)</span></span></span>
          <span class="ga-lesson-sum">{{ l.summary }}</span>
          <span class="ga-lesson-meta">
            {{ l.counts.definitions }} definitions · {{ l.counts.statements }} results<template v-if="l.counts.algorithms"> · {{ l.counts.algorithms }} algorithms</template>
            · {{ l.counts.figures }} figures
            <template v-if="l.exercises.length"> · <span class="ga-progress-count">{{ done(l.exercises) }}/{{ l.exercises.length }} exercises solved</span></template>
            <template v-if="pagesOf(l.slug).length"> · <span class="ga-progress-count">{{ doneCount(pagesOf(l.slug)) }}/{{ pagesOf(l.slug).length }} pages done</span></template>
          </span>
          <span v-if="pagesOf(l.slug).length" class="ga-lecture-bar" role="progressbar" aria-label="Pages done" :aria-valuenow="pct(l.slug)" aria-valuemin="0" aria-valuemax="100"><span :style="{ width: pct(l.slug) + '%' }" /></span>
        </span>
      </a>
    </li>
  </ol>
</template>

<style scoped>
.ga-lecture-bar { display: block; height: 3px; margin-top: 0.4rem; border-radius: 2px; background: var(--vp-c-divider); overflow: hidden; }
.ga-lecture-bar > span { display: block; height: 100%; background: var(--ga-ok); }
.ga-course-resume { margin: 0 0 1rem; }
.ga-course-review h2 { margin-top: 0; }
</style>
