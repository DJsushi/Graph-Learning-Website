<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { data } from '../../data/site.data'
import { doneCount, dueCount, lastVisited, loadProgress, progress, weakSpots } from '@gv/progress'
import ReviewList from './ReviewList.vue'

const mounted = ref(false)
onMounted(() => { loadProgress(); mounted.value = true })
const courses = [{ key: 'theory', title: 'Graph Theory' }, { key: 'algorithms', title: 'Graph Algorithms' }] as const
const stats = computed(() => courses.map(c => {
  const paths = [...data.pages, ...data.lessons].filter(l => l.course === c.key).map(l => l.path)
  return { ...c, done: doneCount(paths), total: paths.length }
}))
const last = computed(() => {
  if (!Object.keys(progress.visited).length) return undefined
  const p = lastVisited()
  const l = [...data.pages, ...data.lessons].find(x => x.path === p)
  return l && { path: l.path, title: l.title }
})
// counts depend on the clock and on localStorage: only after mount, so the server HTML matches the first render
const due = computed(() => (mounted.value ? dueCount() : 0))
const anchor = (id: string) => id.replace(/[^A-Za-z0-9_-]/g, '-')
// failed exercises and quick checks, linked to where they live now (a concept page, else the lecture page)
const weakAll = computed(() => (mounted.value ? weakSpots() : []).flatMap(id => {
  const lesson = data.lessons.find(l => l.exercises.includes(id))
  if (!lesson) return []
  const quiz = id.startsWith('q:')
  const hash = quiz ? `q-${anchor(id)}` : `fig-${anchor(id)}`
  const page = data.moved[quiz ? anchor(id) : hash] ?? lesson.path
  const name = id.replace(/^q:/, '').replace(/^[ta]\d+-(ex-)?/, '').replace(/-/g, ' ')
  return [{ id, href: `/${page}#${hash}`, name, kind: quiz ? 'Quick check' : 'Exercise', where: lesson.title }]
}))
const weak = computed(() => weakAll.value.slice(0, 12))
</script>

<template>
  <section class="ga-revision">
    <h2 id="your-revision">Your revision</h2>
    <ul>
      <li v-for="s in stats" :key="s.key"><strong>{{ s.title }}</strong>: {{ s.done }} of {{ s.total }} pages done</li>
      <li v-if="due"><a :href="withBase('/exam/flashcards')">{{ due }} flashcard {{ due === 1 ? 'review' : 'reviews' }} due today</a></li>
      <li v-if="last">Last visited: <a :href="withBase(`/${last.path}`)">{{ last.title }}</a></li>
    </ul>
    <ReviewList />
    <section v-if="weak.length" class="ga-weak">
      <h2 id="weak-spots">Weak spots ({{ weakAll.length }})</h2>
      <p>Questions you got wrong and have not solved since. Solve one and it leaves the list.</p>
      <ul>
        <li v-for="w in weak" :key="w.id"><a :href="withBase(w.href)">{{ w.kind }}: {{ w.name }}</a> <span class="ga-weak-where">· {{ w.where }}</span></li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
.ga-weak-where { color: var(--vp-c-text-2); font-size: 0.9em; }
</style>
