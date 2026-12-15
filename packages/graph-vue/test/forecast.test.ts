import { describe, expect, it } from 'vitest'
import { dailyPace, daysUntil, finishDate, fitSpeed, KINDS, predictSeconds, type Parts, type Sample } from '@gv/forecast'
import { IDLE_MS, isActive, tickCredit, TICK_MS } from '@gv/activity'
import { addStudyTime, dayKey, importProgress, normalizeProgress, progress, resetProgress, toggleDone } from '@gv/progress'

const parts = (p: Partial<Parts>): Parts => ({ prose: 0, walkthrough: 0, statement: 0, proof: 0, figure: 0, exercise: 0, ...p })
let seed = 7
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

describe('speed model', () => {
  it('uses the estimates until a few pages are studied', () => {
    const m = fitSpeed([{ parts: parts({ prose: 600 }), seconds: 1200 }, { parts: parts({ proof: 600 }), seconds: 30 }])
    expect(m.n).toBe(1)
    expect(predictSeconds(parts({ prose: 100, proof: 50 }), m)).toBe(150)
  })
  it('recovers a reader who is slow on proofs and fast on prose', () => {
    const truth = parts({ prose: 0.7, walkthrough: 1, statement: 1, proof: 2, figure: 1, exercise: 1 })
    const samples: Sample[] = Array.from({ length: 40 }, () => {
      // real pages lean on one or two kinds
      const p = parts(Object.fromEntries(KINDS.map(k => [k, Math.round(rand() ** 3 * 600)])))
      return { parts: p, seconds: predictSeconds(p, { n: 0, overall: 1, factors: truth }) * (0.9 + rand() * 0.2) }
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
