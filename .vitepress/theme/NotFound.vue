<script setup lang="ts">
// 404: pages that look like the missing address, the reader's recent pages, and a search primed with the address's words.
import { computed, onMounted, ref } from 'vue'
import { useData, withBase } from 'vitepress'
import { loadProgress, progress } from '@gv/progress'
import { queryFromPath, suggest } from '../../packages/content/nav'
import { data } from '../data/site.data'

const { site } = useData()
const pages = [
  ...data.pages.map(p => ({ path: p.path, title: p.title })),
  ...data.lessons.map(l => ({ path: l.path, title: `${l.course === 'theory' ? 'Graph Theory' : 'Graph Algorithms'}, lecture ${l.lecture}: ${l.title}` })),
  ...data.topics.map(t => ({ path: `reference/${t.slug}`, title: `Reference: ${t.title}` })),
]
// the address is only known in the browser (the 404 page is prerendered once)
const missing = ref('')
onMounted(() => {
  loadProgress()
  missing.value = location.pathname.slice(site.value.base.length - 1)
})
const query = computed(() => queryFromPath(missing.value))
const guesses = computed(() => suggest(query.value, pages))
const recent = computed(() => Object.entries(progress.visited).sort((a, b) => b[1] - a[1])
  .map(([path]) => pages.find(p => p.path === path)).filter(p => !!p).slice(0, 5))

function search() {
  // VitePress's search box restores its last query from this key when it opens
  try { sessionStorage.setItem('vitepress:local-search-filter', query.value) } catch { /* opens empty */ }
  document.querySelector<HTMLButtonElement>('.VPNavBarSearch .DocSearch-Button')?.click()
}
</script>

<template>
  <div class="ga-404">
    <p class="code">404</p>
    <h1>This page does not exist</h1>
    <p v-if="missing" class="lead">Nothing lives at <code>{{ missing }}</code>. The lectures were split into one page per concept, so an old link may point to a page that has moved.</p>
    <p class="actions">
      <button type="button" class="ga-btn" @click="search">{{ query ? `Search for “${query}”` : 'Search the site' }}</button>
      <a class="ga-btn" :href="withBase('/')">Home</a>
    </p>
    <section v-if="guesses.length" aria-labelledby="ga-404-guess">
      <h2 id="ga-404-guess">Perhaps you meant</h2>
      <ul><li v-for="p in guesses" :key="p.path"><a :href="withBase(`/${p.path}`)">{{ p.title }}</a></li></ul>
    </section>
    <section v-if="recent.length" aria-labelledby="ga-404-recent">
      <h2 id="ga-404-recent">Recently visited</h2>
      <ul><li v-for="p in recent" :key="p.path"><a :href="withBase(`/${p.path}`)">{{ p.title }}</a></li></ul>
    </section>
    <section aria-labelledby="ga-404-start">
      <h2 id="ga-404-start">Start from</h2>
      <ul class="start">
        <li><a :href="withBase('/theory/')">Graph Theory</a></li>
        <li><a :href="withBase('/algorithms/')">Graph Algorithms</a></li>
        <li><a :href="withBase('/reference/')">Reference</a></li>
        <li><a :href="withBase('/exam/')">Exam prep</a></li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.ga-404 { max-width: 40rem; margin: 0 auto; padding: 3rem 1.5rem 4rem; }
.code { font-size: 3rem; font-weight: 600; line-height: 1; color: var(--vp-c-text-3); margin: 0; }
h1 { font-size: 1.6rem; line-height: 1.3; margin: 0.75rem 0; }
.lead { color: var(--vp-c-text-2); overflow-wrap: anywhere; }
.actions { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 1.25rem 0 2rem; }
.actions .ga-btn { text-decoration: none; }
h2 { font-size: 1rem; margin: 1.5rem 0 0.4rem; border: 0; padding: 0; }
ul { margin: 0; padding-left: 1.2rem; }
li { margin: 0.25rem 0; }
a { color: var(--vp-c-brand-1); }
.start { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: 0.4rem 1.25rem; }
</style>
