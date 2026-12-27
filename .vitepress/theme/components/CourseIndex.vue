<script setup lang="ts">
// A course's index: its chapters with their concept pages (the site's reading order), then the original lectures as a secondary list.
import { computed, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { data } from '../../data/site.data'
import { PRIORITY_NAMES as PRIORITY } from '../priority'
import ReviewList from './ReviewList.vue'
import { doneCount, lastVisited, loadProgress, progress } from '@gv/progress'

const props = defineProps<{ course: 'theory' | 'algorithms' }>()
const lessons = computed(() => data.lessons.filter(l => l.course === props.course))
const pages = computed(() => data.pages.filter(p => p.course === props.course))
onMounted(loadProgress)
// chapters in topics.yaml order, each with its pages in reading order; topics without pages are left out
const chapters = computed(() => data.topics
  .map(t => ({ ...t, pages: pages.value.filter(p => p.chapter === t.slug).sort((a, b) => a.order - b.order) }))
  .filter(c => c.pages.length))
const pct = (paths: string[]) => paths.length ? Math.round(100 * doneCount(paths) / paths.length) : 0
const pagesOf = (slug: string) => pages.value.filter(p => p.lectures.includes(slug)).map(p => p.path)
const total = computed(() => pages.value.map(p => p.path))
const resume = computed(() => {
  const all = [...lessons.value, ...pages.value]
  const paths = new Set(all.map(l => l.path))
  const p = lastVisited(x => paths.has(x))
  const l = p && all.find(x => x.path === p)
  return l ? { path: l.path, title: l.title } : undefined
})
// the first page of the course not marked done: where a new reader starts
const next = computed(() => chapters.value.flatMap(c => c.pages).find(p => !progress.done[p.path]))
// exam priority of a page (frontmatter `priority`), shown as a badge on its chip
const prioritised = computed(() => pages.value.some(p => p.priority))
const ofPriority = (k: string) => pages.value.filter(p => p.priority === k).map(p => p.path)
</script>

<template>
  <div class="ci">
    <div class="ci-top">
      <a v-if="resume" class="ga-btn ga-btn-primary" :href="withBase(`/${resume.path}`)">Continue: {{ resume.title }}</a>
      <a v-else-if="next" class="ga-btn ga-btn-primary" :href="withBase(`/${next.path}`)">Start: {{ next.title }}</a>
      <span class="ci-total ga-progress-count">{{ doneCount(total) }} of {{ total.length }} pages done</span>
    </div>
    <ReviewList :course="course" />

    <h2 id="chapters" class="ci-h">Chapters</h2>
    <p v-if="prioritised" class="ci-legend">
      <span v-for="(name, k) in PRIORITY" :key="k"><span class="ga-prio" :class="`is-${k}`" aria-hidden="true">{{ k }}</span> {{ name }}: {{ doneCount(ofPriority(k)) }}/{{ ofPriority(k).length }} done</span>
      <span v-if="course === 'algorithms'" class="ci-legend-note">for the exam, from the sample exam and the lecture slides (<a :href="withBase('/exam/ma015')">exam prep</a>)</span>
      <span v-else class="ci-legend-note">for the exam, from past midterm and final tasks and the lecture notes</span>
    </p>
    <ol class="ci-chapters">
      <li v-for="(c, i) in chapters" :id="`ch-${c.slug}`" :key="c.slug" class="ci-chapter" :style="{ '--ch': `var(--ga-ch-${i % 8})` }" :class="{ 'is-complete': doneCount(c.pages.map(p => p.path)) === c.pages.length }">
        <div class="ci-meta">
          <h3 class="ci-title"><span class="ci-num" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span><a :href="withBase(`/${c.pages[0].path}`)">{{ c.title }}</a></h3>
          <p class="ci-intro">{{ c.intro }}</p>
          <div class="ci-progress">
            <span class="ci-bar" role="progressbar" :aria-label="`${c.title}: pages done`" :aria-valuenow="pct(c.pages.map(p => p.path))" aria-valuemin="0" aria-valuemax="100"><span :style="{ transform: `scaleX(${pct(c.pages.map(p => p.path)) / 100})` }" /></span>
            <span class="ci-count ga-progress-count">{{ doneCount(c.pages.map(p => p.path)) }}/{{ c.pages.length }}</span>
          </div>
        </div>
        <ol class="ci-pages">
          <li v-for="p in c.pages" :key="p.path">
            <a :href="withBase(`/${p.path}`)" class="ci-page" :class="{ 'is-done': progress.done[p.path], 'is-review': progress.review[p.path] }" :title="p.goal || undefined">{{ p.title }}<span v-if="p.priority" class="ga-prio" :class="`is-${p.priority}`"><span aria-hidden="true">{{ p.priority }}</span><span class="ga-sr-only"> ({{ PRIORITY[p.priority].toLowerCase() }})</span></span><span v-if="progress.done[p.path]" class="ga-sr-only"> (done)</span><span v-else-if="progress.review[p.path]" class="ga-sr-only"> (to review)</span></a>
          </li>
        </ol>
      </li>
    </ol>

    <details class="ci-lectures">
      <summary><h2 id="lectures" class="ci-h">By lecture</h2><span class="ci-sub">the pages follow the original lecture slides; open a lecture for its overview</span></summary>
      <ol>
        <li v-for="l in lessons" :key="l.path">
          <a :href="withBase(`/${l.path}`)" class="ci-lecture">
            <span class="ci-lnum">{{ l.lecture }}</span>
            <span class="ci-lname">{{ l.title }}</span>
            <span v-if="pagesOf(l.slug).length" class="ci-count ga-progress-count">{{ doneCount(pagesOf(l.slug)) }}/{{ pagesOf(l.slug).length }}</span>
          </a>
        </li>
      </ol>
    </details>
  </div>
</template>

<style scoped>
.ci-top { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem 1rem; margin: 1rem 0 0.75rem; }
.ci-total { font-size: 0.8em; color: var(--vp-c-text-2); }
.vp-doc .ci-h { margin: 1.75rem 0 0.6rem; padding-top: 0; border-top: 0; font-size: 0.75em; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--vp-c-text-3); }
.ci-chapters, .ci-pages, .ci-lectures ol { list-style: none; margin: 0; padding: 0; }
/* the index uses the page's full width (the page has no outline aside), not the reading measure */
.vp-doc .ci :is(ol, .ci-top, details) { max-width: none; }
.vp-doc .ci-chapters > li, .vp-doc .ci-pages > li, .vp-doc .ci-lectures li { margin: 0; }
/* one row per chapter: what it is and how far you are on the left, its pages as chips on the right */
.ci { container-type: inline-size; }
.ci-chapters { display: grid; border: 1px solid var(--vp-c-divider); border-radius: 10px; overflow: hidden; }
.ci-chapter { position: relative; display: grid; grid-template-columns: minmax(0, 17rem) minmax(0, 1fr); gap: 0.4rem 1.75rem; padding: 0.9rem 1.1rem; }
.ci-chapter::before { content: ''; position: absolute; inset: 0 auto 0 0; width: 3px; background: var(--ch); }
.ci-chapter + .ci-chapter { border-top: 1px solid var(--vp-c-divider); }
.ci-chapter { background: color-mix(in srgb, var(--ch) 4%, var(--vp-c-bg)); }
.ci-chapter:nth-child(odd) { background: color-mix(in srgb, var(--ch) 7%, var(--vp-c-bg-soft)); }
/* room for two chapters side by side: rows pair up, a hairline between the columns */
@container (min-width: 1250px) {
  .ci-chapters { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ci-chapter:nth-child(2) { border-top: 0; }
  .ci-chapter:nth-child(even) { border-left: 1px solid var(--vp-c-divider); }
  .ci-chapter:nth-child(n) { background: color-mix(in srgb, var(--ch) 5%, var(--vp-c-bg)); }
}
@media (max-width: 760px) { .ci-chapter { grid-template-columns: minmax(0, 1fr); } }
.vp-doc .ci-title { display: flex; gap: 0.55em; align-items: baseline; margin: 0; padding: 0; border: 0; font-size: 1em; line-height: 1.3; }
.ci-num { font: 600 0.7em var(--vp-font-family-mono); color: var(--ch); font-variant-numeric: tabular-nums; }
.vp-doc .ci-title a { color: var(--vp-c-text-1); text-decoration: none; }
.vp-doc .ci-title a:hover { color: var(--ch); }
.vp-doc .ci-intro { margin: 0.25em 0 0; font-size: 0.72em; line-height: 1.45; color: var(--vp-c-text-2); }
.ci-progress { display: flex; align-items: center; gap: 0.5rem; margin-top: 0.5em; }
.ci-bar { flex: 1; display: block; height: 3px; border-radius: 2px; background: var(--vp-c-divider); overflow: hidden; }
.ci-bar { background: color-mix(in srgb, var(--ch) 18%, transparent); }
.ci-bar > span { display: block; height: 100%; background: var(--ch); transform-origin: left; }
.ci-count { font-size: 0.68em; color: var(--vp-c-text-3); font-variant-numeric: tabular-nums; white-space: nowrap; }
.is-complete .ci-count { color: var(--ga-ok, var(--vp-c-green-1)); }
.ci-pages { display: flex; flex-wrap: wrap; align-content: start; gap: 0.35rem; }
.vp-doc a.ci-page { display: inline-flex; align-items: center; gap: 0.4em; padding: 0.2em 0.6em; border: 1px solid var(--vp-c-divider); border-radius: 999px; background: var(--vp-c-bg); font-size: 0.74em; line-height: 1.5; color: var(--vp-c-text-1); text-decoration: none; transition: border-color 0.15s, background-color 0.15s; }
.vp-doc a.ci-page::before { content: ''; flex: none; width: 0.5em; height: 0.5em; border-radius: 50%; border: 1.5px solid var(--ch); }
.vp-doc a.ci-page:hover { border-color: var(--ch); background: color-mix(in srgb, var(--ch) 14%, var(--vp-c-bg)); }
.vp-doc a.ci-page:focus-visible { outline: 2px solid var(--ch); outline-offset: 1px; }
.vp-doc a.ci-page.is-done { color: var(--vp-c-text-2); }
.vp-doc a.ci-page.is-done::before { border-color: var(--ga-ok, var(--vp-c-green-1)); background: var(--ga-ok, var(--vp-c-green-1)); }
.vp-doc a.ci-page.is-review::before { border-color: var(--vp-c-warning-1); background: var(--vp-c-warning-1); }
.vp-doc .ci-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem 1.1rem; margin: -0.2rem 0 0.7rem; font-size: 0.78em; color: var(--vp-c-text-2); }
.ci-legend .ga-prio { font-size: 0.72em; margin-right: 0.2em; }
.ci-legend-note { color: var(--vp-c-text-3); }
.ci-lectures { margin-top: 1.5rem; }
.ci-lectures > summary { cursor: pointer; list-style: none; }
.ci-lectures > summary::-webkit-details-marker { display: none; }
.vp-doc .ci-lectures > summary .ci-h { display: inline; margin: 0 0.6rem 0 0; }
.ci-lectures > summary .ci-h::before { content: '▸ '; }
.ci-lectures[open] > summary .ci-h::before { content: '▾ '; }
.ci-sub { font-size: 0.72em; color: var(--vp-c-text-3); }
.ci-lectures ol { margin-top: 0.5rem; display: grid; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); gap: 0 1.5rem; }
.vp-doc a.ci-lecture { display: grid; grid-template-columns: 1.6rem 1fr auto; gap: 0.4rem; padding: 0.4rem 0.2rem; border-bottom: 1px solid var(--vp-c-divider); font-size: 0.8em; color: var(--vp-c-text-1); text-decoration: none; }
.vp-doc a.ci-lecture:hover .ci-lname { color: var(--vp-c-brand-1); }
.ci-lnum { color: var(--vp-c-text-3); font-variant-numeric: tabular-nums; }
@media (prefers-reduced-motion: reduce) { .vp-doc a.ci-page { transition: none; } }
</style>

<style>
/* the course index page fills the area beside the sidebar instead of the centred reading column */
.VPDoc:has(.ci) .content-container { max-width: none !important; }
.VPDoc:has(.ci) .vp-doc > div > :is(h1, p) { max-width: var(--ga-measure); }
</style>
