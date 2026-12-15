<script setup lang="ts">
// How far the reader is: pages marked as done, weighted by each page's estimated study time (reading.ts), per course and chapter;
// and when they will finish, from their measured speed and pace (forecast.ts).
import { computed, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { data, type PageSummary, type Priority } from '../../data/site.data'
import { PRIORITY_NAMES } from '../priority'
import { formatMinutes, formatMinutesRange } from '../../../packages/content/reading'
import { loadProgress, progress, setExam } from '@gv/progress'
import { dailyPace, daysUntil, finishDate, KINDS, predictSeconds, totalRange, type Kind } from '@gv/forecast'
import { needText, pagesNeeded, personalTime, speed as model, studied } from '../speed'

onMounted(loadProgress)

// forecast (speed.ts): time already spent on an open page is taken off its prediction; an 80% range around it
const now = Date.now()
const open = computed(() => data.pages.filter(p => !progress.done[p.path]))
const leftS = computed(() => open.value.reduce((s, p) => s + Math.max(0, predictSeconds(p.parts, model.value) - (progress.time[p.path] ?? 0)), 0))
const leftRange = computed(() => totalRange(leftS.value, open.value.length, model.value))
const pace = computed(() => dailyPace(progress.days, now))
const finish = computed(() => leftRange.value.map(x => finishDate(x, pace.value, now)))
const examDays = computed(() => (progress.exam ? daysUntil(progress.exam, now) : undefined))
const needed = computed(() => (examDays.value && examDays.value > 0 ? leftS.value / examDays.value : undefined))
const KIND_NAMES: Record<Kind, string> = { prose: 'prose', walkthrough: 'walkthroughs', definition: 'definitions', statement: 'theorems and other statements', proof: 'proofs', figure: 'figures', exercise: 'exercises and quizzes' }
// only the kinds the studied pages contain: the others say nothing about the reader
const speeds = computed(() => KINDS.filter(k => studied.value.some(s => s.parts[k] > 0)).map(k => ({ k, name: KIND_NAMES[k], f: model.value.factors[k] })))
const min = (s: number) => formatMinutes(s / 60)
const day = (d: Date) => d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
const days = (a?: Date, b?: Date) => (!a || !b ? '–' : day(a) === day(b) ? day(a) : `between ${day(a)} and ${day(b)}`)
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
  // by exam priority (algorithms pages), each with its first page not done in reading order
  const priorities = (Object.keys(PRIORITY_NAMES) as Priority[])
    .map(k => ({ k, name: PRIORITY_NAMES[k], t: tally(pages.filter(p => p.priority === k)), next: chapters.flatMap(c => c.pages).find(p => p.priority === k && !progress.done[p.path]) }))
    .filter(x => x.t.pages)
  return { course, name: NAMES[course], chapters, t: tally(pages), next, priorities }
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

    <section class="ps-forecast" aria-labelledby="ps-forecast">
      <h2 id="ps-forecast" class="ps-h">Forecast</h2>
      <p class="ps-line ps-strong">
        {{ formatMinutesRange(leftRange[0] / 60, leftRange[1] / 60) }} of study left
        <template v-if="pagesNeeded"> (general estimate, 80% range)</template>
        <template v-else> for you (80% range; the general estimate says {{ formatMinutes(all.minutes - all.doneMinutes) }})</template>
        <template v-if="pace > 0"> · at your pace of {{ min(pace) }} a day, done <strong>{{ days(finish[0], finish[1]) }}</strong></template>
      </p>
      <p v-if="pagesNeeded" class="ps-line">
        Not enough data for your own speed yet: the forecast uses the general estimates, so its range is wide. Study
        {{ needText(pagesNeeded) }} and mark {{ pagesNeeded === 1 ? 'it' : 'them' }} as done; the range narrows as the model learns your speed.
      </p>
      <p v-else class="ps-line">
        Your time against the estimates, from {{ model.n }} pages (a page typically within ×{{ Math.exp(1.28 * model.sigma).toFixed(1) }} of its prediction):
        <span v-for="(s, i) in speeds" :key="s.k">{{ i ? ' · ' : '' }}{{ s.name }} ×{{ s.f.toFixed(1) }}</span>
      </p>
      <p v-if="pace === 0" class="ps-line">No study time tracked in the last two weeks, so no finish date yet.</p>
      <p class="ps-line">
        <label>Exam date <input type="date" class="ps-date" :value="progress.exam" @change="setExam(($event.target as HTMLInputElement).value)"></label>
        <template v-if="examDays !== undefined && examDays <= 0"> · the exam date has passed</template>
        <template v-else-if="needed !== undefined">
          · {{ examDays }} {{ examDays === 1 ? 'day' : 'days' }} left, you need {{ min(needed) }} a day
          <span :class="pace >= needed ? 'ps-ok' : 'ps-behind'">({{ pace >= needed ? 'on track' : `${min(needed - pace)} a day more than your pace` }})</span>
        </template>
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
        <template v-if="c.next"> · next: <a :href="withBase(`/${c.next.path}`)">{{ c.next.title }}</a> (~{{ personalTime(c.next.path) ?? formatMinutes(c.next.minutes) }})</template>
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
      <table v-if="c.priorities.length" class="ps-table ps-prio">
        <thead><tr><th scope="col">Importance</th><th scope="col">Progress</th><th scope="col" class="num">Pages</th><th scope="col" class="num">Time done</th><th scope="col" class="num">Left</th><th scope="col">Next</th></tr></thead>
        <tbody>
          <tr v-for="x in c.priorities" :key="x.k" :class="{ complete: x.t.done === x.t.pages }">
            <th scope="row"><span class="ga-prio" :class="`is-${x.k}`" aria-hidden="true">{{ x.k }}</span> {{ x.name }}</th>
            <td><span class="ps-bar small" role="progressbar" :aria-label="`${x.name}: study time done`" :aria-valuenow="pct(x.t)" aria-valuemin="0" aria-valuemax="100"><span :style="{ transform: `scaleX(${pct(x.t) / 100})` }" /></span></td>
            <td class="num">{{ x.t.done }}/{{ x.t.pages }}</td>
            <td class="num">{{ formatMinutes(x.t.doneMinutes) }} / {{ formatMinutes(x.t.minutes) }}</td>
            <td class="num">{{ x.t.minutes - x.t.doneMinutes ? formatMinutes(x.t.minutes - x.t.doneMinutes) : '–' }}</td>
            <td><a v-if="x.next" :href="withBase(`/${x.next.path}`)">{{ x.next.title }}</a><template v-else>all done</template></td>
          </tr>
        </tbody>
      </table>
    </section>

    <p class="ps-note">
      A page counts when you press <em>Mark as done</em> on it. Times are estimates of careful study, not skimming: proofs and
      definitions are read slower than prose, each figure and stepper step takes a few seconds, and each exercise and quiz the time to
      try it. The forecast measures your own time: a lesson counts while its tab is visible and focused and you scrolled, moved the
      mouse, clicked or typed in the last 90 seconds, until you mark it as done. Your pace is your average study time a day over the
      last two weeks. Progress is stored in this browser only.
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
.vp-doc .ps-prio { margin-top: 1rem; }
.vp-doc .ps-prio tbody th { border-left: 0; white-space: nowrap; }
.vp-doc .ps-prio td:nth-child(2) { width: 20%; }
.vp-doc .ps-prio .ga-prio { font-size: 0.75em; margin-right: 0.3em; }
.vp-doc .ps-strong { color: var(--vp-c-text-1); font-size: 0.95em; }
.ps-date { margin-left: 0.4em; padding: 0.1em 0.3em; border: 1px solid var(--vp-c-divider); border-radius: 4px; font: inherit; color: var(--vp-c-text-1); background: var(--vp-c-bg); }
.ps-ok { color: var(--ga-ok, var(--vp-c-green-1)); }
.ps-behind { color: var(--vp-c-warning-1); }
.vp-doc .ps-note { margin-top: 2rem; font-size: 0.8em; color: var(--vp-c-text-3); }
@media (prefers-reduced-motion: reduce) { .ps-bar > span { transition: none; } }
@media (max-width: 640px) { .vp-doc .ps-table td:nth-child(2) { display: none; } .vp-doc .ps-table thead th:nth-child(2) { display: none; } }
</style>
