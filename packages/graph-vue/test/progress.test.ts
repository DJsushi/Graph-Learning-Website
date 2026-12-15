import { describe, expect, it } from 'vitest'
import { normalizeProgress, exportProgress, importProgress, doneCount, lastVisited, markVisited, toggleReview, progress, resetProgress, toggleDone, schedule, cardState, rateCard, dueCount, weakSpots, markAttempted, markSolved } from '@gv/progress'

describe('progress', () => {
  it('tracks visits and done lessons and round-trips them', async () => {
    resetProgress()
    markVisited('theory/01-basic-notions')
    await new Promise(r => setTimeout(r, 2))
    markVisited('algorithms/02-maximum-flow')
    toggleDone('theory/01-basic-notions')
    expect(lastVisited()).toBe('algorithms/02-maximum-flow')
    const saved = exportProgress()
    resetProgress()
    expect(progress.done).toEqual({})
    importProgress(saved)
    expect(Object.keys(progress.done)).toEqual(['theory/01-basic-notions'])
    toggleDone('theory/01-basic-notions')
    expect(progress.done).toEqual({})
  })
  it('rejects files that are not progress objects', () => {
    expect(() => importProgress('3')).toThrow()
  })
  it('drops malformed entries', () => {
    expect(normalizeProgress({ done: { a: 5, b: 'x' }, cards: { c: { box: 1, seen: 2 }, d: 3 }, visited: [1], solved: null }))
      .toEqual({ solved: {}, attempted: {}, cards: { c: { box: 1, seen: 2 } }, visited: {}, done: { a: 5 }, review: {}, time: {}, days: {}, exam: '', untracked: {} })
    expect(normalizeProgress('junk')).toEqual({ solved: {}, attempted: {}, cards: {}, visited: {}, done: {}, review: {}, time: {}, days: {}, exam: '', untracked: {} })
  })
  it('marks pages for review, counts done pages, filters the last visit, loads old data', async () => {
    resetProgress()
    toggleReview('theory/a')
    expect(Object.keys(progress.review)).toEqual(['theory/a'])
    expect(JSON.parse(exportProgress()).review).toBeTruthy()
    toggleReview('theory/a')
    expect(progress.review).toEqual({})
    toggleDone('theory/a')
    expect(doneCount(['theory/a', 'theory/b'])).toBe(1)
    markVisited('theory/a')
    await new Promise(r => setTimeout(r, 2))
    markVisited('algorithms/x')
    expect(lastVisited(p => p.startsWith('theory/'))).toBe('theory/a')
    importProgress('{"done":{"t":1}}') // saved before review existed
    expect(progress.review).toEqual({})
  })
})

describe('flashcard scheduling', () => {
  const DAY = 86_400_000
  const t0 = new Date(2026, 0, 10, 12).getTime()
  it('grows the interval with good answers and restarts it on again', () => {
    let c = schedule(undefined, 3, t0)
    expect(c).toMatchObject({ ivl: 1, ease: 2.5, due: t0 + DAY, box: 1 })
    c = schedule(c, 3, t0 + DAY)
    expect(c.ivl).toBe(3)
    c = schedule(c, 3, t0 + 4 * DAY)
    expect(c.ivl).toBe(8)
    expect(c.box).toBe(3)
    c = schedule(c, 1, t0 + 12 * DAY)
    expect(c).toMatchObject({ ivl: 0, box: 0, ease: 2.3, due: t0 + 12 * DAY })
  })
  it('hard is slower than good, easy faster; ease and interval stay bounded', () => {
    const base = { box: 3, seen: t0, ivl: 10, ease: 2.5, due: t0 }
    expect(schedule(base, 2, t0).ivl).toBe(12)
    expect(schedule(base, 3, t0).ivl).toBe(25)
    expect(schedule(base, 4, t0).ivl).toBe(33)
    let c = schedule(undefined, 4, t0)
    for (let i = 0; i < 20; i++) c = schedule(c, 4, t0)
    expect(c.ease).toBe(3)
    expect(c.ivl).toBe(60)
    for (let i = 0; i < 20; i++) c = schedule(c, 1, t0)
    expect(c.ease).toBe(1.3)
  })
  it('reads old Leitner cards: the box becomes an interval from the last view', () => {
    expect(cardState({ box: 2, seen: t0 })).toEqual({ box: 2, seen: t0, ivl: 3, ease: 2.5, due: t0 + 3 * DAY })
    expect(schedule({ box: 4, seen: t0 }, 3, t0 + 14 * DAY).ivl).toBe(35)
    expect(normalizeProgress({ cards: { a: { box: 1, seen: 2, due: 'x', ivl: 1 } } }).cards).toEqual({ a: { box: 1, seen: 2, ivl: 1 } })
  })
  it('counts cards due by the end of today', () => {
    resetProgress()
    rateCard('a', 1, t0)                 // due now
    rateCard('b', 3, t0 - DAY / 4)       // seen this morning, due tomorrow morning
    rateCard('c', 3, t0)                 // due tomorrow
    expect(dueCount(t0)).toBe(1)
    expect(dueCount(t0 + DAY / 4)).toBe(1) // same evening
    expect(dueCount(t0 + DAY)).toBe(3)
  })
})

describe('weak spots and merging', () => {
  it('lists failed attempts not solved since', async () => {
    resetProgress()
    markAttempted('q:a')
    markAttempted('q:b')
    markSolved('q:b')
    await new Promise(r => setTimeout(r, 2))
    markAttempted('q:c')
    expect(weakSpots()).toEqual(['q:c', 'q:a'])
    markSolved('q:a')
    expect(weakSpots()).toEqual(['q:c'])
  })
  it('import merges and never drops what is saved', () => {
    resetProgress()
    progress.solved.mine = 5
    progress.cards.x = { box: 2, seen: 100 }
    importProgress(JSON.stringify({ solved: { theirs: 7, mine: 3 }, cards: { x: { box: 0, seen: 50 }, y: { box: 1, seen: 10 } } }))
    expect(progress.solved).toEqual({ mine: 5, theirs: 7 })
    expect(progress.cards).toEqual({ x: { box: 2, seen: 100 }, y: { box: 1, seen: 10 } })
    expect(() => importProgress('[1]')).toThrow()
  })
})
