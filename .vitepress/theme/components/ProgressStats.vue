<script setup lang="ts">
// How far the reader is: pages marked as done, weighted by each page's estimated study time (reading.ts), per course and chapter.
import { computed, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { data, type PageSummary } from '../../data/site.data'
import { formatMinutes } from '../../../packages/content/reading'
import { loadProgress, progress } from '@gv/progress'

onMounted(loadProgress)
type Tally = { pages: number; done: number; minutes: number; doneMinutes: number }
const tally = (ps: PageSummary[]): Tally => ps.reduce((t, p) => {
  const d = !!progress.done[p.path]
  return { pages: t.pages + 1, done: t.done + (d ? 1 : 0), minutes: t.minutes + p.minutes, doneMinutes: t.doneMinutes + (d ? p.minutes : 0) }
}, { pages: 0, done: 0, minutes: 0, doneMinutes: 0 })
const pct = (t: Tally) => (t.minutes ? Math.round((100 * t.doneMinutes) / t.minutes) : 0)

// chapters in topics.yaml order and pages in reading order, as on the course index (same chapter colours)
// shortcut: names repeated from COURSE_NAMES (packages/content/index.ts reads files, so it cannot go to the browser)
const NAMES = { theory: 'Graph Theory', algorithms: 'Graph Algorithms' }
const courses = computed(() => (['theory', 'algorithms'] as const).map(course => {
  const pages = data.pages.filter(p => p.course === course)
  const chapters = data.topics
    .map(t => ({ ...t, pages: pages.filter(p => p.chapter === t.slug).sort((a, b) => a.order - b.order) }))
    .filter(c => c.pages.length)
    .map((c, i) => ({ ...c, colour: `var(--ga-ch-${i % 8})`, t: tally(c.pages) }))
  const next = chapters.flatMap(c => c.pages).find(p => !progress.done[p.path])
  return { course, name: NAMES[course], chapters, t: tally(pages), next }
}))
const all = computed(() => tally(data.pages))
</script>

<template>
  <div class="ps">
    <section class="ps-total" aria-label="Both courses">
      <p class="ps-big"><span class="ps-num">{{ pct(all) }}%</span> done</p>
      <span class="ps-bar" role="progressbar" aria-label="Both courses: study time done" :aria-valuenow="pct(all)" aria-valuemin="0" aria-valuemax="100"><span :style="{ transform: `scaleX(${pct(all) / 100})` }" /></span>
      <p class="ps-line">
        {{ formatMinutes(all.doneMinutes) }} of {{ formatMinutes(all.minutes) }} studied · {{ formatMinutes(all.minutes - all.doneMinutes) }} left ·
        {{ all.done }} of {{ all.pages }} pages done
      </p>
    </section>

    <section v-for="c in courses" :key="c.course" class="ps-course" :aria-labelledby="`ps-${c.course}`">
      <h2 :id="`ps-${c.course}`" class="ps-h">
        <a :href="withBase(`/${c.course}/`)">{{ c.name }}</a>
        <span class="ps-pct">{{ pct(c.t) }}%</span>
      </h2>
      <p class="ps-line">
        {{ formatMinutes(c.t.doneMinutes) }} of {{ formatMinutes(c.t.minutes) }} · {{ formatMinutes(c.t.minutes - c.t.doneMinutes) }} left ·
        {{ c.t.done }} of {{ c.t.pages }} pages
        <template v-if="c.next"> · next: <a :href="withBase(`/${c.next.path}`)">{{ c.next.title }}</a> (~{{ formatMinutes(c.next.minutes) }})</template>
      </p>
      <table class="ps-table">
        <thead><tr><th scope="col">Chapter</th><th scope="col">Progress</th><th scope="col" class="num">Pages</th><th scope="col" class="num">Time done</th><th scope="col" class="num">Left</th></tr></thead>
        <tbody>
          <tr v-for="ch in c.chapters" :key="ch.slug" :style="{ '--ch': ch.colour }" :class="{ complete: ch.t.done === ch.t.pages }">
            <th scope="row"><a :href="withBase(`/${ch.pages[0].path}`)">{{ ch.title }}</a></th>
            <td><span class="ps-bar small" role="progressbar" :aria-label="`${ch.title}: study time done`" :aria-valuenow="pct(ch.t)" aria-valuemin="0" aria-valuemax="100"><span :style="{ transform: `scaleX(${pct(ch.t) / 100})` }" /></span></td>
            <td class="num">{{ ch.t.done }}/{{ ch.t.pages }}</td>
            <td class="num">{{ formatMinutes(ch.t.doneMinutes) }} / {{ formatMinutes(ch.t.minutes) }}</td>
            <td class="num">{{ ch.t.minutes - ch.t.doneMinutes ? formatMinutes(ch.t.minutes - ch.t.doneMinutes) : '–' }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <p class="ps-note">
      A page counts when you press <em>Mark as done</em> on it. Times are estimates of careful study, not skimming: proofs and
      definitions are read slower than prose, each figure and stepper step takes a few seconds, and each exercise and quiz the time to
      try it. Progress is stored in this browser only.
    </p>
  </div>
</template>

<style scoped>
.ps { --ch: var(--vp-c-brand-1); font-variant-numeric: tabular-nums; }
.ps-total { margin: 1.25rem 0 2rem; }
.vp-doc .ps-big { margin: 0 0 0.4rem; font-size: 1.6em; line-height: 1.2; }
.vp-doc .ps-line { margin: 0.4rem 0 0.6rem; font-size: 0.85em; color: var(--vp-c-text-2); }
.ps-bar { display: block; height: 8px; border-radius: 4px; background: color-mix(in srgb, var(--ch) 18%, transparent); overflow: hidden; }
.ps-bar.small { height: 5px; min-width: 6rem; }
.ps-bar > span { display: block; height: 100%; background: var(--ch); transform-origin: left; transition: transform 0.3s; }
.vp-doc .ps-h { display: flex; gap: 0.6em; align-items: baseline; margin-top: 2rem; }
.ps-num { font-weight: 700; }
.vp-doc .ps-h a { color: inherit; text-decoration: none; }
.ps-pct { font-size: 0.8em; color: var(--vp-c-text-2); }
.vp-doc .ps-table { display: table; width: 100%; margin: 0.5rem 0 0; font-size: 0.85em; }
.vp-doc .ps-table :is(th, td) { padding: 0.45rem 0.6rem; border: 0; border-bottom: 1px solid var(--vp-c-divider); background: none; }
.vp-doc .ps-table tr { background: none; border: 0; }
.vp-doc .ps-table thead th { font-size: 0.85em; font-weight: 600; color: var(--vp-c-text-3); text-align: left; }
.vp-doc .ps-table tbody th { font-weight: 500; text-align: left; border-left: 3px solid var(--ch); }
.vp-doc .ps-table tbody th a { color: var(--vp-c-text-1); text-decoration: none; }
.vp-doc .ps-table tbody th a:hover { color: var(--ch); }
.vp-doc .ps-table td:nth-child(2) { width: 30%; }
.vp-doc .ps-table .num { text-align: right; white-space: nowrap; }
.vp-doc .ps-table tr.complete td.num:nth-child(3) { color: var(--ga-ok, var(--vp-c-green-1)); }
.vp-doc .ps-note { margin-top: 2rem; font-size: 0.8em; color: var(--vp-c-text-3); }
@media (prefers-reduced-motion: reduce) { .ps-bar > span { transition: none; } }
@media (max-width: 640px) { .vp-doc .ps-table td:nth-child(2) { display: none; } .vp-doc .ps-table thead th:nth-child(2) { display: none; } }
</style>
