import { describe, expect, it } from 'vitest'
import { normalizeProgress, exportProgress, importProgress, doneCount, lastVisited, markVisited, toggleReview, progress, resetProgress, toggleDone } from '@gv/progress'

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
      .toEqual({ solved: {}, attempted: {}, cards: { c: { box: 1, seen: 2 } }, visited: {}, done: { a: 5 }, review: {} })
    expect(normalizeProgress('junk')).toEqual({ solved: {}, attempted: {}, cards: {}, visited: {}, done: {}, review: {} })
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
