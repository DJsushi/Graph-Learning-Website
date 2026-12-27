<script setup lang="ts">
import { computed, nextTick, onMounted } from 'vue'
import { useData, useRouter, withBase } from 'vitepress'
import LessonDone from './LessonDone.vue'
import ConceptTools from './ConceptTools.vue'
import { data, type Priority } from '../data/site.data'
import { auditTag, statusTag } from '../../packages/content/status'
import { formatMinutes } from '../../packages/content/reading'
import { PRIORITY_NAMES } from './priority'
import { needText, pagesNeeded, personalTime, speed } from './speed'

const { frontmatter, page } = useData()
const router = useRouter()
const course = computed(() => frontmatter.value.course as string | undefined)
const label = computed(() => (course.value === 'theory' ? 'Graph Theory' : course.value === 'algorithms' ? 'Graph Algorithms' : ''))
const isConcept = computed(() => !!course.value && !!frontmatter.value.chapter)
const isLecture = computed(() => !!course.value && !!frontmatter.value.lecture)
const chapter = computed(() => data.topics.find(t => t.slug === frontmatter.value.chapter)?.title ?? frontmatter.value.chapter)
const lectureTags = computed(() => (frontmatter.value.lectures ?? [])
  .map((s: string) => data.lessons.find(l => l.slug === s)).filter(Boolean)
  .map((l: any) => ({ href: withBase(`/${l.path}`), text: `Lecture ${l.lecture}`, title: l.title })))
// concept pages that come from this lecture, in chapter order
const conceptPages = computed(() => {
  if (!isLecture.value) return []
  const chapterRank = (c: string) => data.topics.findIndex(t => t.slug === c)
  return data.pages.filter(p => p.lectures.includes(frontmatter.value.slug))
    .sort((a, b) => chapterRank(a.chapter) - chapterRank(b.chapter) || a.order - b.order)
})
// study time: the reader's own 80% range once the speed model has data, else the general estimate (it says so on concept pages)
const mine = computed(() => personalTime(page.value.relativePath.replace(/\.md$/, '')))
const generalTitle = 'Estimated study time: reading carefully (proofs slower than prose), stepping through the figures and trying the exercises and quizzes'
const timeTitle = computed(() => mine.value
  ? `Your study time for this page, an 80% range from the ${speed.value.n} pages you finished. The general estimate is ~${formatMinutes(frontmatter.value.readingTime)}.`
  : isConcept.value ? `${generalTitle}. Not enough data for your own speed yet: study ${needText(pagesNeeded.value)} and mark them as done.` : generalTitle)
const priority = computed(() => (isConcept.value ? frontmatter.value.priority as Priority | undefined : undefined))
const status = computed(() => statusTag(frontmatter.value.status))
const audit = computed(() => auditTag(frontmatter.value.audited))
const sources = computed(() => (isLecture.value && Array.isArray(frontmatter.value.sources) ? frontmatter.value.sources : []).map((s: string) => s.split('/').pop()))

// An entry that moved to a concept page: a lecture-page link with its #hash goes to the new page.
onMounted(async () => {
  await nextTick()
  const id = decodeURIComponent(location.hash.slice(1))
  if (isLecture.value && id && !document.getElementById(id) && data.moved[id]) router.go(`${withBase(`/${data.moved[id]}`)}#${id}`)
})
</script>

<template>
  <header v-if="isConcept || isLecture" class="ga-lesson-header">
    <div class="ga-lesson-top">
      <nav class="ga-crumbs" aria-label="Breadcrumb">
        <a :href="withBase(`/${course}/`)">{{ label }}</a><span aria-hidden="true"> / </span><span>{{ isConcept ? chapter : `Lecture ${frontmatter.lecture}` }}</span>
      </nav>
      <LessonDone record />
    </div>
    <h1 class="ga-lesson-title">{{ frontmatter.title }}</h1>
    <p v-if="isConcept && frontmatter.goal" class="ga-lesson-summary ga-goal"><span class="ga-goal-label">You will learn</span>{{ frontmatter.goal }}</p>
    <p v-else-if="frontmatter.summary" class="ga-lesson-summary">{{ frontmatter.summary }}</p>
    <!-- one quiet meta line: exam priority · lectures · reading time · review state · sources -->
    <p v-if="status || (isConcept && lectureTags.length) || sources.length || frontmatter.readingTime" :class="['ga-status', status?.status]">
      <span v-if="priority" class="ga-prio" :class="`is-${priority}`" :title="`${PRIORITY_NAMES[priority]} for the exam`">{{ priority }}</span>
      <template v-if="isConcept"><a v-for="t in lectureTags" :key="t.href" class="ga-lesson-tag" :href="t.href" :title="t.title">{{ t.text }}</a></template>
      <span v-if="frontmatter.readingTime" class="ga-read-time" :title="timeTitle">
        <template v-if="mine">~{{ mine }} for you</template>
        <template v-else>~{{ formatMinutes(frontmatter.readingTime) }} to study<template v-if="isConcept"> (general estimate; yours after {{ needText(pagesNeeded) }})</template></template>
      </span>
      <span v-if="status" class="ga-status-tag" :title="status.note">{{ status.text }}<span v-if="status.status !== 'draft'" class="ga-sr-only">: {{ status.note }}</span></span>
      <span v-if="status?.status === 'draft'" class="ga-status-note">{{ status.note }}</span>
      <span v-if="audit" class="ga-status-tag audited" :title="audit.title">{{ audit.text }}</span>
      <span v-if="sources.length">Sources: {{ sources.join(', ') }}</span>
    </p>
    <ConceptTools v-if="isConcept" />
    <nav v-if="conceptPages.length" class="ga-lesson-pages" aria-label="Concept pages from this lecture">
      <p class="ga-lesson-pages-head">Concept pages from this lecture</p>
      <ul>
        <li v-for="p in conceptPages" :key="p.path"><a :href="withBase(`/${p.path}`)">{{ p.title }}</a></li>
      </ul>
    </nav>
  </header>
</template>

<style>
/* a draft is not an error: neutral colour, explanation visible without hover (beats custom.css .ga-status.draft) */
.ga-status.draft .ga-status-tag:not(.audited) { color: var(--vp-c-text-2); }
</style>
