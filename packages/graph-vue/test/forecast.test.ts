import { describe, expect, it } from 'vitest'
import { dailyPace, daysUntil, finishDate, fitSpeed, KINDS, pageRange, predictSeconds, PRIOR_SIGMA, totalRange, type Parts, type Sample } from '@gv/forecast'
import { formatMinutesRange } from '../../content/reading'
import { IDLE_MS, isActive, tickCredit, TICK_MS } from '@gv/activity'
import { addStudyTime, dayKey, importProgress, normalizeProgress, progress, resetProgress, toggleDone, untrackedBefore } from '@gv/progress'

const parts = (p: Partial<Parts>): Parts => ({ prose: 0, walkthrough: 0, definition: 0, statement: 0, proof: 0, figure: 0, exercise: 0, ...p })
let seed = 7
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

describe('speed model', () => {
  it('uses the estimates until a few pages are studied', () => {
    const m = fitSpeed([{ parts: parts({ prose: 600 }), seconds: 1200 }, { parts: parts({ proof: 600 }), seconds: 30 }])
    expect(m.n).toBe(1)
    expect(predictSeconds(parts({ prose: 100, proof: 50 }), m)).toBe(150)
  })
  it('recovers a reader who is slow on proofs and fast on prose', () => {
    const truth = parts({ prose: 0.7, walkthrough: 1, definition: 1, statement: 1, proof: 2, figure: 1, exercise: 1 })
    const samples: Sample[] = Array.from({ length: 40 }, () => {
      // real pages lean on one or two kinds
      const p = parts(Object.fromEntries(KINDS.map(k => [k, Math.round(rand() ** 3 * 600)])))
      return { parts: p, seconds: predictSeconds(p, { factors: truth }) * (0.9 + rand() * 0.2) }
    })
    const m = fitSpeed(samples)
    expect(m.factors.proof).toBeGreaterThan(1.75)
    expect(m.factors.proof).toBeLessThan(2.25)
    expect(m.factors.prose).toBeGreaterThan(0.5)
    expect(m.factors.prose).toBeLessThan(0.9)
  })
  it('keeps a kind without data at the overall speed', () => {
    const m = fitSpeed(Array.from({ length: 5 }, () => ({ parts: parts({ prose: 600 }), seconds: 900 })))
    expect(m.overall).toBe(1.5)
    expect(m.factors.exercise).toBeCloseTo(1.5)
  })
})

describe('pace and dates', () => {
  const now = new Date(2026, 11, 15, 12).getTime()
  it('averages over the last two weeks, counting idle days but not days before the first', () => {
    expect(dailyPace({}, now)).toBe(0)
    expect(dailyPace({ '2026-12-14': 3600, '2026-12-15': 0 }, now)).toBe(1800)
    const days: Record<string, number> = { '2026-11-01': 99999 }
    for (let i = 1; i <= 15; i++) days[`2026-12-${String(i).padStart(2, '0')}`] = i === 1 ? 99999 : 1400
    expect(dailyPace(days, now)).toBe(1400)
  })
  it('counts days to the exam and to the finish', () => {
    expect(daysUntil('2026-12-16', now)).toBe(1)
    expect(daysUntil('2027-01-15', now)).toBe(31)
    expect(finishDate(3600, 0, now)).toBeUndefined()
    expect(dayKey(finishDate(3600, 3600, now)!.getTime())).toBe('2026-12-15')
    expect(dayKey(finishDate(3601, 3600, now)!.getTime())).toBe('2026-12-16')
  })
})

describe('activity', () => {
  it('counts a tick only when the tab is visible, focused and recently used', () => {
    expect(isActive({ visible: true, focused: true, sinceInput: IDLE_MS - 1 })).toBe(true)
    expect(isActive({ visible: true, focused: true, sinceInput: IDLE_MS })).toBe(false)
    expect(isActive({ visible: false, focused: true, sinceInput: 0 })).toBe(false)
    expect(isActive({ visible: true, focused: false, sinceInput: 0 })).toBe(false)
  })
  it('never credits more than one tick, so a suspended laptop adds nothing', () => {
    expect(tickCredit(3 * 3600_000)).toBe(TICK_MS)
    expect(tickCredit(-5)).toBe(0)
  })
  it('stores time per page until it is done, per day, and merges by the larger count', () => {
    resetProgress()
    const t = new Date(2026, 11, 15, 12).getTime()
    addStudyTime('theory/a', 5, t)
    addStudyTime('theory/a', 5, t)
    toggleDone('theory/a')
    addStudyTime('theory/a', 5, t)
    expect(progress.time).toEqual({ 'theory/a': 10 })
    expect(progress.days).toEqual({ '2026-12-15': 10 })
    const file = JSON.stringify({ time: { 'theory/a': 4, 'theory/b': 7 }, days: { '2026-12-15': 3 }, exam: '2027-01-20' })
    importProgress(file)
    importProgress(file)
    expect(progress.time).toEqual({ 'theory/a': 10, 'theory/b': 7 })
    expect(progress.days).toEqual({ '2026-12-15': 10 })
    expect(progress.exam).toBe('2027-01-20')
    expect(normalizeProgress({ exam: 'soon', time: { a: 'x' } })).toMatchObject({ exam: '', time: {} })
  })
})

describe('pages opened before time tracking', () => {
  it('an old save marks every page it opened or finished as untracked; a newer save or no save marks nothing', () => {
    expect(untrackedBefore({ visited: { 'theory/a': 1 }, done: { 'theory/b': 2, x: 'junk' } }, 99)).toEqual({ 'theory/a': 99, 'theory/b': 99 })
    expect(untrackedBefore({ visited: { 'theory/a': 1 }, untracked: {} }, 99)).toEqual({})
    expect(untrackedBefore(null, 99)).toEqual({})
  })
  it('importing an old export keeps its pages out of the speed model, an untracked mark is never lost', () => {
    resetProgress()
    importProgress(JSON.stringify({ visited: { 'theory/a': 1 }, done: { 'theory/b': 2 } }))
    expect(Object.keys(progress.untracked).sort()).toEqual(['theory/a', 'theory/b'])
    const t = progress.untracked['theory/a']
    importProgress(JSON.stringify({ visited: { 'theory/c': 3 }, untracked: {} }))
    expect(progress.untracked['theory/a']).toBe(t)
    expect(progress.untracked['theory/c']).toBeUndefined()
  })
})

describe('uncertainty', () => {
  const page = () => parts(Object.fromEntries(KINDS.map(k => [k, Math.round(rand() ** 3 * 600)])))
  const truth = parts({ prose: 0.7, walkthrough: 1, definition: 1.3, statement: 1, proof: 2, figure: 1, exercise: 1 })
  const reader = (n: number, noise: number): Sample[] => Array.from({ length: n }, () => {
    const p = page()
    return { parts: p, seconds: predictSeconds(p, { factors: truth }) * Math.exp(noise * (rand() * 2 - 1)) }
  })
  it('starts from the prior spread and narrows as a consistent reader studies more pages', () => {
    expect(fitSpeed([]).sigma).toBe(PRIOR_SIGMA)
    const s5 = fitSpeed(reader(5, 0.1)).sigma, s40 = fitSpeed(reader(40, 0.1)).sigma
    expect(s5).toBeLessThan(PRIOR_SIGMA)
    expect(s40).toBeLessThan(s5)
    expect(s40).toBeLessThan(0.2)
  })
  it('stays wide for an erratic reader', () => {
    expect(fitSpeed(reader(40, 1.2)).sigma).toBeGreaterThan(0.5)
  })
  it('a page range contains the prediction; a total over many pages is tighter than one page', () => {
    const m = fitSpeed(reader(20, 0.2)), p = page(), [lo, hi] = pageRange(p, m), x = predictSeconds(p, m)
    expect(lo).toBeLessThan(x)
    expect(hi).toBeGreaterThan(x)
    expect(lo * hi).toBeCloseTo(x * x)
    const [a, b] = totalRange(1000, 50, m)
    expect(b / a).toBeLessThan(hi / lo)
    const [c, d] = totalRange(1000, 50, fitSpeed([]))
    expect(d / c).toBeGreaterThan(b / a)
  })
  it('formats ranges in minutes and hours', () => {
    expect(formatMinutesRange(11.6, 18.2)).toBe('12–18 min')
    expect(formatMinutesRange(12.2, 11.8)).toBe('12 min')
    expect(formatMinutesRange(50, 95)).toBe('50 min – 1 h 35 min')
    expect(formatMinutesRange(1250, 1700)).toBe('21–28 h')
  })
})
