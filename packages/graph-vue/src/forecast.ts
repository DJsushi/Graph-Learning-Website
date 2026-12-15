// How fast the reader studies compared with the estimates (reading.ts), and when they will finish.
// One speed factor per kind of content (prose, proof, …), fitted by ridge regression toward one overall factor, so a kind
// with little data stays near the overall speed. Few samples: a neural net would only overfit them.

import { dayKey } from './progress'

// the kinds of STUDY_KINDS in packages/content/reading.ts (the type check of ProgressStats.vue keeps them equal)
export const KINDS = ['prose', 'walkthrough', 'definition', 'statement', 'proof', 'figure', 'exercise'] as const
export type Kind = typeof KINDS[number]
export type Parts = Record<Kind, number>

/** a page studied: its estimate by kind (seconds) and the active seconds it took */
export interface Sample { parts: Parts; seconds: number }
export interface SpeedModel { n: number; overall: number; factors: Parts; sigma: number }

/** below this many studied pages the estimates are used as they are */
export const MIN_SAMPLES = 3
/** a page with less active time was marked done without being studied here */
export const MIN_SAMPLE_S = 60
const LAMBDA = 0.1               // pull of each kind's factor toward the overall one; a page made of one kind weighs 1
const RATIO = [0.1, 10] as const // one page cannot pull the fit further than this
const FACTOR = [0.2, 5] as const
/** error of the plain estimates before any data: log(actual / estimate) has this spread, about ×1.65 either way */
export const PRIOR_SIGMA = 0.5
const PRIOR_WEIGHT = 3           // PRIOR_SIGMA counts like this many pages
const Z = 1.28                   // an 80% range

const total = (p: Parts) => KINDS.reduce((s, k) => s + p[k], 0)
const clamp = (x: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, x))
const same = (x: number): Parts => Object.fromEntries(KINDS.map(k => [k, x])) as Parts

function weightedMedian(xs: { v: number; w: number }[]): number {
  const s = [...xs].sort((a, b) => a.v - b.v), half = s.reduce((t, x) => t + x.w, 0) / 2
  let acc = 0
  for (const x of s) if ((acc += x.w) >= half) return x.v
  return 1
}

/** Solves A x = b by Gaussian elimination with partial pivoting (A is small and positive definite here). */
function solve(A: number[][], b: number[]): number[] {
  const n = b.length, M = A.map((r, i) => [...r, b[i]])
  for (let c = 0; c < n; c++) {
    const p = M.reduce((best, r, i) => (i >= c && Math.abs(r[c]) > Math.abs(M[best][c]) ? i : best), c);
    [M[c], M[p]] = [M[p], M[c]]
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c]
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]
    }
  }
  const x = new Array<number>(n).fill(0)
  for (let r = n - 1; r >= 0; r--) x[r] = (M[r][n] - M[r].slice(r + 1, n).reduce((s, v, i) => s + v * x[r + 1 + i], 0)) / M[r][r]
  return x
}

/** Fits the speed factors: actual time ≈ Σ factor[kind] · estimate[kind]. `sigma`: how far off the model is on a page it
 *  was not fitted to (root mean square of log(actual / predicted), leaving each page out of its own fit), pulled toward
 *  PRIOR_SIGMA while there are few pages. It shrinks as the model gets better. */
export function fitSpeed(samples: Sample[]): SpeedModel {
  const ok = samples.filter(s => s.seconds >= MIN_SAMPLE_S && total(s.parts) > 0)
  const errs = ok.map((s, i) => Math.log(s.seconds / predictSeconds(s.parts, fitFactors(ok.filter((_, j) => j !== i)))))
  const sigma = Math.sqrt((PRIOR_WEIGHT * PRIOR_SIGMA ** 2 + errs.reduce((z, x) => z + x * x, 0)) / (PRIOR_WEIGHT + errs.length))
  return { ...fitFactors(ok), sigma }
}

function fitFactors(ok: Sample[]): Omit<SpeedModel, 'sigma'> {
  if (ok.length < MIN_SAMPLES) return { n: ok.length, overall: 1, factors: same(1) }
  const rows = ok.map(s => {
    const e = total(s.parts)
    return { x: KINDS.map(k => s.parts[k] / e), r: clamp(s.seconds / e, RATIO), e }
  })
  const meanE = rows.reduce((t, r) => t + r.e, 0) / rows.length
  const overall = weightedMedian(rows.map(r => ({ v: r.r, w: r.e })))
  // minimise Σ w (r − f·x)² + λ Σ (f_k − overall)², with x the page's shares by kind; longer pages weigh more
  const A = KINDS.map((_, i) => KINDS.map((_, j) => (i === j ? LAMBDA : 0)))
  const b = KINDS.map(() => LAMBDA * overall)
  for (const { x, r, e } of rows) {
    const w = e / meanE
    for (let i = 0; i < KINDS.length; i++) {
      b[i] += w * r * x[i]
      for (let j = 0; j < KINDS.length; j++) A[i][j] += w * x[i] * x[j]
    }
  }
  const f = solve(A, b)
  return { n: ok.length, overall, factors: Object.fromEntries(KINDS.map((k, i) => [k, clamp(f[i], FACTOR)])) as Parts }
}

/** Predicted active seconds for a page. */
export const predictSeconds = (parts: Parts, m: Pick<SpeedModel, 'factors'>) => KINDS.reduce((s, k) => s + parts[k] * m.factors[k], 0)

/** 80% range of the time a page will take. */
export function pageRange(parts: Parts, m: SpeedModel): [number, number] {
  const p = predictSeconds(parts, m), k = Math.exp(Z * m.sigma)
  return [p / k, p * k]
}

/** 80% range for `seconds` predicted over `pages` pages: the speed itself is uncertain, which shrinks with the pages
 *  studied, while the page-to-page noise mostly averages out. */
export function totalRange(seconds: number, pages: number, m: SpeedModel): [number, number] {
  const k = Math.exp(Z * m.sigma * Math.sqrt(1 / Math.max(1, m.n) + 1 / Math.max(1, pages)))
  return [seconds / k, seconds * k]
}

/** Average active study seconds per day over the last `window` days up to today, counting days without study,
 *  but not the days before the first tracked one. 0 without any tracked day. */
export function dailyPace(days: Record<string, number>, now: number, window = 14): number {
  const first = Object.keys(days).filter(d => days[d] > 0).sort()[0]
  if (!first) return 0
  let sum = 0, n = 0
  for (let i = 0; i < window; i++) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const k = dayKey(d.getTime())
    if (k < first) break
    sum += days[k] ?? 0
    n++
  }
  return n ? sum / n : 0
}

/** Whole days from today to `date` ("2027-01-20"), local time; today itself counts, so an exam tomorrow leaves 1. */
export function daysUntil(date: string, now: number): number {
  const [y, m, d] = date.split('-').map(Number)
  const today = new Date(now)
  return Math.round((new Date(y, m - 1, d).getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 86_400_000)
}

/** The day studying `seconds` more at `pace` seconds a day ends, or undefined without a pace. Today counts as a day. */
export function finishDate(seconds: number, pace: number, now: number): Date | undefined {
  if (!(pace > 0)) return undefined
  const d = new Date(now)
  d.setDate(d.getDate() + Math.max(0, Math.ceil(seconds / pace) - 1))
  return d
}
