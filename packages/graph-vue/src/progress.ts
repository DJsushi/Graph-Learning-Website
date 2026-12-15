// Learner progress in localStorage (solved exercises and quizzes, flashcard boxes, visited and finished lessons). SSR-safe and failure-tolerant.
import { reactive } from 'vue'

const KEY = 'graph-atlas-progress-v1'

export interface Progress {
  solved: Record<string, number>          // exercise / quiz id -> timestamp
  attempted: Record<string, number>
  cards: Record<string, Card>
  visited: Record<string, number>         // lesson path ("theory/01-basic-notions") -> last visit
  done: Record<string, number>            // lesson path -> marked as done
  review: Record<string, number>          // lesson path -> marked "to review"
  time: Record<string, number>            // lesson path -> active study seconds before it was marked done (activity.ts)
  days: Record<string, number>            // local date "2026-12-15" -> active study seconds that day
  exam: string                            // exam date "2027-01-20" set on the progress page, or ""
  untracked: Record<string, number>       // lesson path -> when tracking began, for pages opened before it: their `time` is incomplete, so the speed model skips them
}

/** A flashcard's schedule. `due`, `ivl` (days) and `ease` came later: cards saved before have only `box` and `seen` (see `cardState`). */
export interface Card { box: number; seen: number; due?: number; ivl?: number; ease?: number }
/** Self-rating after revealing a card: 1 again, 2 hard, 3 good, 4 easy. */
export type Grade = 1 | 2 | 3 | 4

const empty = (): Progress => ({ solved: {}, attempted: {}, cards: {}, visited: {}, done: {}, review: {}, time: {}, days: {}, exam: '', untracked: {} })
export const progress = reactive<Progress>(empty())

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const times = (v: unknown): Record<string, number> =>
  isRecord(v) ? Object.fromEntries(Object.entries(v).filter(([, t]) => typeof t === 'number' && Number.isFinite(t))) as Record<string, number> : {}
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v)
const cards = (v: unknown): Progress['cards'] => {
  if (!isRecord(v)) return {}
  const out: Progress['cards'] = {}
  for (const [id, c] of Object.entries(v)) {
    if (!isRecord(c) || !num(c.box) || !num(c.seen)) continue
    const card: Card = { box: c.box as number, seen: c.seen as number }
    for (const k of ['due', 'ivl', 'ease'] as const) if (num(c[k])) card[k] = c[k] as number
    out[id] = card
  }
  return out
}

/** Keep only well-formed entries, so a hand-edited or old storage value cannot break the pages (S9). The storage key carries the version. */
export function normalizeProgress(o: unknown): Progress {
  const r = isRecord(o) ? o : {}
  return {
    solved: times(r.solved), attempted: times(r.attempted), cards: cards(r.cards), visited: times(r.visited), done: times(r.done), review: times(r.review),
    time: times(r.time), days: times(r.days), exam: typeof r.exam === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.exam) ? r.exam : '',
    untracked: times(r.untracked),
  }
}
/** A save from before `untracked` existed: every lesson it had opened or marked done may have been studied without time
 *  tracking, so all of them are untracked from `now` on. A newer save (it has the key) and no save give nothing. */
export function untrackedBefore(o: unknown, now: number): Record<string, number> {
  if (!isRecord(o) || 'untracked' in o) return {}
  return Object.fromEntries(Object.keys({ ...times(o.visited), ...times(o.done) }).map(p => [p, now]))
}

let loaded = false

export function loadProgress() {
  if (loaded || typeof window === 'undefined') return
  loaded = true
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return
    const o = JSON.parse(raw), old = untrackedBefore(o, Date.now())
    Object.assign(progress, normalizeProgress(o))
    if (Object.keys(old).length) { Object.assign(progress.untracked, old); save() }
  } catch { /* storage unavailable: progress stays in memory */ }
}

function save() {
  try { window.localStorage.setItem(KEY, JSON.stringify(progress)) } catch { /* ignore */ }
}

export function markSolved(id: string) {
  loadProgress()
  if (!id) return
  progress.solved[id] = Date.now()
  save()
}

export function markAttempted(id: string) {
  loadProgress()
  if (!id) return
  progress.attempted[id] = Date.now()
  save()
}

const DAY = 86_400_000
const BOX_DAYS = [0, 1, 3, 7, 14]   // the old Leitner boxes as intervals, for cards saved before scheduling
const MAX_IVL = 60                  // days; a course is revised within weeks, longer gaps never come up

/** The full schedule of a saved card; an old Leitner card gets the interval of its box, counted from when it was last seen. */
export function cardState(c: Card): Required<Card> {
  const ivl = c.ivl ?? BOX_DAYS[Math.max(0, Math.min(4, Math.round(c.box)))]
  return { box: c.box, seen: c.seen, ivl, ease: c.ease ?? 2.5, due: c.due ?? c.seen + ivl * DAY }
}

const boxOf = (ivl: number) => (ivl <= 0 ? 0 : ivl < 3 ? 1 : ivl < 7 ? 2 : ivl < 21 ? 3 : 4)

/** SM-2-like step: "again" restarts the card today, "hard" grows the interval slowly, "good" by the ease, "easy" faster; ease stays in [1.3, 3]. */
export function schedule(c: Card | undefined, grade: Grade, now: number): Card {
  const { ivl, ease } = c ? cardState(c) : { ivl: 0, ease: 2.5 }
  let next: number, e = ease
  if (grade === 1) { next = 0; e -= 0.2 }
  else if (grade === 2) { next = Math.max(1, Math.round(ivl * 1.2)); e -= 0.15 }
  else if (grade === 3) next = ivl < 1 ? 1 : ivl < 3 ? 3 : Math.round(ivl * ease)
  else { next = ivl < 1 ? 3 : Math.round(ivl * ease * 1.3); e += 0.15 }
  next = Math.min(next, MAX_IVL)
  e = Math.round(Math.min(3, Math.max(1.3, e)) * 100) / 100
  return { box: boxOf(next), seen: now, due: now + next * DAY, ivl: next, ease: e }
}

export function rateCard(id: string, grade: Grade, now = Date.now()) {
  loadProgress()
  progress.cards[id] = schedule(progress.cards[id], grade, now)
  save()
}

/** End of the local day of `now`: a card due tonight counts as due today. */
export const endOfDay = (now: number) => new Date(now).setHours(23, 59, 59, 999)

/** Seen cards whose review is due by the end of today. */
export function dueCount(now = Date.now()): number {
  const end = endOfDay(now)
  return Object.values(progress.cards).filter(c => cardState(c).due <= end).length
}

/** Exercises and quick checks whose last attempt failed and that have not been solved since, newest failure first. */
export function weakSpots(): string[] {
  return Object.entries(progress.attempted)
    .filter(([id, t]) => !(progress.solved[id] >= t))
    .sort((a, b) => b[1] - a[1]).map(([id]) => id)
}

export function markVisited(path: string) {
  loadProgress()
  progress.visited[path] = Date.now()
  save()
}

export function toggleDone(path: string) {
  loadProgress()
  if (progress.done[path]) delete progress.done[path]
  else progress.done[path] = Date.now()
  save()
}

export function toggleReview(path: string) {
  loadProgress()
  if (progress.review[path]) delete progress.review[path]
  else progress.review[path] = Date.now()
  save()
}

/** Local calendar day of `now`, "2026-12-15". */
export const dayKey = (now: number) => {
  const d = new Date(now)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Adds active study time on a lesson. Time on a page already marked done is review, not first study, and is not counted. */
export function addStudyTime(path: string, seconds: number, now = Date.now()) {
  loadProgress()
  if (!path || !(seconds > 0) || progress.done[path]) return
  const day = dayKey(now)
  progress.time[path] = (progress.time[path] ?? 0) + seconds
  progress.days[day] = (progress.days[day] ?? 0) + seconds
  save()
}

/** "" clears the exam date. */
export function setExam(date: string) {
  loadProgress()
  progress.exam = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : ''
  save()
}

/** The most recently visited lesson path, if any; `accept` limits it to some paths (one course). */
export function lastVisited(accept: (path: string) => boolean = () => true): string | undefined {
  return Object.entries(progress.visited).filter(([p]) => accept(p)).sort((a, b) => b[1] - a[1])[0]?.[0]
}

/** How many of `paths` are marked done. */
export function doneCount(paths: string[]): number {
  return paths.filter(p => progress.done[p]).length
}

export function exportProgress(): string {
  return JSON.stringify(progress, null, 2)
}

/** Union of two saves: the later timestamp wins, and for a card the later review; the exam date of `a` wins. Nothing in either is lost. */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const later = (x: Record<string, number>, y: Record<string, number>) => {
    const out = { ...x }
    for (const [k, t] of Object.entries(y)) if (!(out[k] >= t)) out[k] = t
    return out
  }
  const cs = { ...a.cards }
  for (const [k, c] of Object.entries(b.cards)) if (!cs[k] || cs[k].seen < c.seen) cs[k] = c
  return {
    solved: later(a.solved, b.solved), attempted: later(a.attempted, b.attempted), cards: cs,
    visited: later(a.visited, b.visited), done: later(a.done, b.done), review: later(a.review, b.review),
    // the larger count wins, so importing the same file twice does not count the time twice
    time: later(a.time, b.time), days: later(a.days, b.days), exam: a.exam || b.exam,
    untracked: later(a.untracked, b.untracked),
  }
}

/** Merges a file from `exportProgress` into the saved progress (import on a second browser keeps what is there). */
export function importProgress(text: string) {
  loadProgress()
  const o = JSON.parse(text)
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('not a progress file')
  Object.assign(progress, mergeProgress(normalizeProgress(progress), normalizeProgress(o)))
  Object.assign(progress.untracked, { ...untrackedBefore(o, Date.now()), ...progress.untracked })
  save()
}

export function resetProgress() {
  Object.assign(progress, empty())
  save()
}
