<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { doneCount, lastVisited, loadProgress, progress } from '@gv/progress'
import HomeGraphField from './HomeGraphField.vue'
import { data } from '../../data/site.data'

const courses = [
  { key: 'theory', title: 'Graph Theory', href: '/theory/', blurb: 'From the basic notions through trees, connectivity and Menger’s theorem to planarity and colouring.' },
  { key: 'algorithms', title: 'Graph Algorithms', href: '/algorithms/', blurb: 'Spanning trees, flows and cuts, matchings, then hard problems: dynamic programming, parameterized algorithms, isomorphism. With step-by-step players.' },
].map(c => ({ ...c, lessons: data.lessons.filter(l => l.course === c.key) }))
onMounted(loadProgress)
// concept pages of a lecture, for "pages done"
const pagesOf = (slug: string) => data.pages.filter(p => p.lectures.includes(slug)).map(p => p.path)
// reads progress.visited so it updates once loadProgress has run
const resume = computed(() => {
  if (!Object.keys(progress.visited).length) return undefined
  const p = lastVisited()
  const lecture = data.lessons.find(l => l.path === p)
  if (lecture) return { path: lecture.path, text: `${lecture.course === 'theory' ? 'T' : 'A'}${lecture.lecture} · ${lecture.title}` }
  const page = data.pages.find(l => l.path === p)
  return page ? { path: page.path, text: page.title } : undefined
})
const more = [
  { href: '/reference/', title: 'Reference', text: 'Every definition and result in one place, each linked back to the page it comes from.' },
  { href: '/practice/', title: 'Practice', text: `${data.totals.exercises} interactive exercises and quick checks, and random drills.` },
  { href: '/exam/', title: 'Exam prep', text: 'Flashcards for every definition and theorem, a mixed self-test and a cheat sheet.' },
  { href: '/playground', title: 'Playground', text: 'Draw any graph, run the algorithms from the courses on it, export it as TikZ.' },
]
</script>

<template>
  <div class="home">
    <section class="hero">
      <HomeGraphField />
      <div class="hero-inner">
        <h1 class="hero-title">Graph <em>Atlas</em></h1>
        <p class="hero-lead">
          Two university courses on graphs, written out in full: every definition, every theorem with a complete proof,
          and a picture you can play with wherever a picture helps.
        </p>
        <div class="hero-actions">
          <a class="ga-btn ga-btn-primary ga-btn-lg" :href="withBase('/theory/')">Graph Theory</a>
          <a class="ga-btn ga-btn-lg" :href="withBase('/algorithms/')">Graph Algorithms</a>
        </div>
        <p class="hero-quiet">
          <a v-if="resume" :href="withBase(`/${resume.path}`)">Continue: {{ resume.text }}</a>
          <a :href="withBase('/exam/')">Preparing for the exam?</a>
        </p>
      </div>
      <p class="hero-note" aria-hidden="true">Behind this text: a planar graph. Move the pointer to run breadth-first search from the nearest vertex.</p>
    </section>

    <section class="contents" aria-label="Courses">
      <div v-for="c in courses" :key="c.key" class="course">
        <h2 class="course-title"><a :href="withBase(c.href)">{{ c.title }}</a></h2>
        <p class="course-blurb">{{ c.blurb }}</p>
        <ol class="lectures">
          <li v-for="l in c.lessons" :key="l.path">
            <a :href="withBase(`/${l.path}`)" :class="{ done: progress.done[l.path] }">
              <span class="num">{{ l.lecture }}</span>
              <span class="name">{{ l.title }}<span v-if="progress.done[l.path]" class="ga-sr-only"> (done)</span></span>
              <span v-if="pagesOf(l.slug).length" class="count" title="Pages done">{{ doneCount(pagesOf(l.slug)) }}/{{ pagesOf(l.slug).length }}<span class="ga-sr-only"> pages done</span></span>
            </a>
          </li>
        </ol>
      </div>
    </section>

    <section class="more" aria-label="Also here">
      <dl>
        <div v-for="m in more" :key="m.href" class="more-item">
          <dt><a :href="withBase(m.href)">{{ m.title }}</a></dt>
          <dd>{{ m.text }}</dd>
        </div>
      </dl>
    </section>
  </div>
</template>

<style scoped>
.home { --col: 68rem; padding-bottom: 6rem; }
.hero, .contents, .more { padding-inline: max(24px, calc((100% - var(--col)) / 2)); }

/* hero: the graph fades out downward and stays lighter behind the text column */
.hero { position: relative; overflow: hidden; min-height: min(80vh, 760px); display: flex; flex-direction: column; justify-content: center; padding-block: 5rem 4.5rem; }
.hero :deep(.home-field) {
  -webkit-mask-image: linear-gradient(to bottom, #000 55%, transparent), radial-gradient(ellipse 60% 70% at 22% 50%, rgba(0,0,0,.18), #000 80%);
  mask-image: linear-gradient(to bottom, #000 55%, transparent), radial-gradient(ellipse 60% 70% at 22% 50%, rgba(0,0,0,.18), #000 80%);
  -webkit-mask-composite: source-in;
  mask-composite: intersect;
}
.hero-inner { position: relative; max-width: 40rem; }
.hero-title {
  margin: 0; font-family: var(--ga-font-text); font-weight: 600; font-size: clamp(3.25rem, 2rem + 5vw, 6rem);
  line-height: 0.98; letter-spacing: -0.03em; color: var(--vp-c-text-1); font-optical-sizing: auto;
}
.hero-title em { font-style: italic; font-weight: 400; letter-spacing: -0.02em; }
.hero-lead { margin: 1.75rem 0 0; max-width: 33rem; font: 400 1.3125rem/1.55 var(--ga-font-text); color: var(--vp-c-text-2); text-wrap: pretty; }
.hero-actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 2.25rem; }
.hero-actions .ga-btn { text-decoration: none; }
.hero-actions .ga-btn:not(.ga-btn-primary) { background: var(--vp-c-bg); }
.hero-quiet { display: flex; flex-wrap: wrap; gap: 0.4rem 1.5rem; margin: 1.25rem 0 0; font-size: 0.9375rem; }
.hero-quiet a, .more dt a, .course-title a, .lectures a { text-decoration: none; }
.hero-quiet a { color: var(--vp-c-text-2); border-bottom: 1px solid var(--vp-c-divider); transition: color 150ms ease-out, border-color 150ms ease-out; }
.hero-quiet a:hover { color: var(--vp-c-brand-1); border-color: currentColor; }
.hero-note { position: absolute; right: max(24px, calc((100% - var(--col)) / 2)); bottom: 1.5rem; margin: 0; max-width: 22rem; text-align: right; font-size: 0.8125rem; line-height: 1.45; color: var(--vp-c-text-3); }
@media (hover: none), (max-width: 760px), (prefers-reduced-motion: reduce) { .hero-note { display: none; } }

/* contents: two columns of numbered lectures, hairlines, no cards */
.contents { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3rem 4.5rem; padding-top: 1rem; }
.course { border-top: 1px solid var(--vp-c-text-1); padding-top: 1.5rem; }
.course-title { margin: 0; font: 600 2rem/1.15 var(--ga-font-text); letter-spacing: -0.015em; }
.course-title a { color: var(--vp-c-text-1); transition: color 150ms ease-out; }
.course-title a:hover { color: var(--vp-c-brand-1); }
.course-blurb { margin: 0.6rem 0 1.5rem; font: 400 1.0625rem/1.55 var(--ga-font-text); color: var(--vp-c-text-2); max-width: 30rem; }
.lectures { list-style: none; margin: 0; padding: 0; }
.lectures li { border-top: 1px solid var(--vp-c-divider); }
.lectures li:last-child { border-bottom: 1px solid var(--vp-c-divider); }
.lectures a { display: grid; grid-template-columns: 2.25rem 1fr auto; align-items: baseline; gap: 0.75rem; padding: 0.8rem 0; color: var(--vp-c-text-1); }
.num { font: 400 1.125rem/1 var(--ga-font-text); font-variant-numeric: oldstyle-nums; color: var(--vp-c-text-3); }
.name { font: 400 1.125rem/1.4 var(--ga-font-text); transition: color 150ms ease-out; }
.lectures a:hover .name { color: var(--vp-c-brand-1); }
.lectures a.done .num { color: var(--ga-ok, var(--vp-c-brand-1)); }
.count { font-size: 0.8125rem; color: var(--vp-c-text-2); font-variant-numeric: tabular-nums; }

/* secondary entries */
.more { margin-top: 5rem; }
.more dl { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 2rem 2.5rem; margin: 0; }
.more-item { border-top: 1px solid var(--vp-c-divider); padding-top: 1rem; }
.more dt { font: 600 1.1875rem/1.3 var(--ga-font-text); }
.more dt a { color: var(--vp-c-text-1); transition: color 150ms ease-out; }
.more dt a:hover { color: var(--vp-c-brand-1); }
.more dd { margin: 0.4rem 0 0; font-size: 0.9375rem; line-height: 1.55; color: var(--vp-c-text-2); font-variant-numeric: tabular-nums; }

.home a:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; border-radius: 2px; }

@media (max-width: 960px) { .more dl { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 760px) {
  .hero { min-height: 0; padding-block: 3.5rem 3rem; }
  .hero :deep(.home-field) { opacity: 0.7; }
  .hero-lead { font-size: 1.1875rem; }
  .contents { grid-template-columns: 1fr; }
  .more { margin-top: 3.5rem; }
  .more dl { grid-template-columns: 1fr; gap: 0; }
  .more-item { padding: 1rem 0; }
}
</style>
