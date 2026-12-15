// Build-time summary of the content for landing, course and practice pages.
import path from 'node:path'
import { defineLoader } from 'vitepress'
import { anchorId, loadContent, loadTopics, lectureLessons } from '../../packages/content/index'
import { readingMinutes, studyParts, STUDY_KINDS, type StudyParts } from '../../packages/content/reading'

export interface LessonSummary {
  path: string; course: 'theory' | 'algorithms'; lecture: number; slug: string; title: string; summary: string
  counts: { definitions: number; statements: number; algorithms: number; figures: number }
  exercises: string[]   // ids of interactive exercises and quizzes (for progress)
}
export type Priority = 'must' | 'should' | 'nice'
/** `minutes`: estimated study time (reading.ts), the same number as in the page header; `parts`: the estimate in seconds by kind of content; `priority`: how important for the exam (algorithms pages) */
export interface PageSummary { path: string; course: 'theory' | 'algorithms'; chapter: string; order: number; title: string; goal: string; lectures: string[]; minutes: number; parts: StudyParts; priority?: Priority }
/** `lessons` are the lecture pages only; concept pages are in `pages`. `moved`: anchor id -> concept page that now holds the entry or figure. */
export interface SiteData { lessons: LessonSummary[]; pages: PageSummary[]; moved: Record<string, string>; topics: { slug: string; title: string; intro: string }[]; totals: { definitions: number; statements: number; algorithms: number; figures: number; exercises: number } }

declare const data: SiteData
export { data }

export default defineLoader({
  watch: ['../../content/**/*.md', '../../content/topics.yaml'],
  load(): SiteData {
    const ix = loadContent(path.resolve(__dirname, '../..'))
    const lessons = lectureLessons(ix).map(l => {
      // entries now live on the concept pages that come from this lecture
      const mine = (x: { lesson: typeof l }) => x.lesson === l || (x.lesson.kind === 'concept' && x.lesson.course === l.course && x.lesson.lectures.includes(l.slug))
      const cs = ix.containers.filter(mine)
      const figs = ix.figures.filter(mine)
      return {
        path: l.path, course: l.course, lecture: l.lecture, slug: l.slug, title: l.title, summary: l.summary,
        counts: {
          definitions: cs.filter(c => c.type === 'definition').length,
          statements: cs.filter(c => ['theorem', 'lemma', 'proposition', 'corollary', 'observation'].includes(c.type)).length,
          algorithms: cs.filter(c => c.type === 'algorithm').length,
          figures: figs.length,
        },
        exercises: [...figs.filter(f => f.info.widget === 'exercise').map(f => f.id), ...cs.filter(c => c.type === 'quiz' && c.id).map(c => c.id!)],
      }
    })
    // over the index, not the lectures: a concept page from two lectures counts once
    const cnt = (types: string[]) => ix.containers.filter(c => types.includes(c.type)).length
    const exerciseIds = new Set(lessons.flatMap(l => l.exercises))
    const topics = loadTopics(path.resolve(__dirname, '../..')).map(({ slug, title, intro }) => ({ slug, title, intro }))
    const concept = ix.lessons.filter(l => l.kind === 'concept')
    const pages = concept.map(l => ({ path: l.path, course: l.course, chapter: l.chapter!, order: l.order ?? 0, title: l.title, goal: String(l.frontmatter.goal ?? ''), lectures: l.lectures, minutes: readingMinutes(l.source), parts: roundParts(studyParts(l.source)), priority: l.frontmatter.priority as Priority | undefined }))
    const moved: Record<string, string> = {}
    for (const c of ix.containers) if (c.id && c.lesson.kind === 'concept') moved[anchorId(c.id)] = c.lesson.path
    for (const f of ix.figures) if (f.id && f.lesson.kind === 'concept') moved[`fig-${anchorId(f.id)}`] = f.lesson.path
    return { lessons, pages, moved, topics, totals: { definitions: cnt(['definition']), statements: cnt(['theorem', 'lemma', 'proposition', 'corollary', 'observation']), algorithms: cnt(['algorithm']), figures: ix.figures.length, exercises: exerciseIds.size } }
  },
})

const roundParts = (p: StudyParts): StudyParts => { const r = { ...p }; for (const k of STUDY_KINDS) r[k] = Math.round(p[k]); return r }
