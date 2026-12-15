<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { data } from '../../data/site.data'
import { doneCount, lastVisited, loadProgress, progress } from '@gv/progress'
import ReviewList from './ReviewList.vue'

onMounted(loadProgress)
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
</script>

<template>
  <section class="ga-revision">
    <h2 id="your-revision">Your revision</h2>
    <ul>
      <li v-for="s in stats" :key="s.key"><strong>{{ s.title }}</strong>: {{ s.done }} of {{ s.total }} pages done</li>
      <li v-if="last">Last visited: <a :href="withBase(`/${last.path}`)">{{ last.title }}</a></li>
    </ul>
    <ReviewList />
  </section>
</template>
