// Matching algorithms against brute force on seeded random graphs.
import { describe, expect, it } from 'vitest'
import { ALGORITHMS, collect } from '../src/algorithms'
import { maxMatchingSize } from '../src/analysis'
import { GraphIndex, emptyGraph, ends, type GraphData, type Id } from '../src/model'
import { rng } from '../src/random'

function randomGraph(seed: number, n: number, p: number, bip = false): GraphData {
  const r = rng(seed)
  const g = emptyGraph('undirected')
  g.vertices = Array.from({ length: n }, (_, i) => ({ id: `v${i}`, classes: [], data: {} }))
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    if (bip && i % 2 === j % 2) continue
    if (r() < p) g.edges.push({ id: `e${g.edges.length}`, tail: [`v${i}`], head: [`v${j}`], directed: false, hyper: false, classes: [], data: { w: Math.floor(r() * 10) } })
  }
  return g
}

function isPerfect(g: GraphData, M: Set<Id>): boolean {
  const cov = g.edges.filter(e => M.has(e.id)).flatMap(ends)
  return cov.length === g.vertices.length && new Set(cov).size === cov.length
}

function checkRun(id: string, g: GraphData) {
  const def = ALGORITHMS[id]
  const { steps, result } = collect(def, g, {})
  for (const s of steps) expect(def.labels).toContain(s.line)
  const M = (result as { matching?: Set<Id> }).matching
  const hasPerfect = 2 * maxMatchingSize(new GraphIndex(g)) === g.vertices.length
  expect(!!M).toBe(hasPerfect)
  if (M) expect(isPerfect(g, M)).toBe(true)
  return steps
}

describe('matchings', () => {
  it('PERFECTBIPARTITE finds a perfect matching iff one exists', () => {
    for (let i = 0; i < 40; i++) checkRun('perfect-bipartite', randomGraph(200 + i, 4 + 2 * (i % 3), 0.4 + (i % 4) * 0.15, true))
  })

  it('PERFECTBLOSSOM finds a perfect matching iff one exists, contracting blossoms', () => {
    let contractions = 0
    for (let i = 0; i < 80; i++) {
      const g = randomGraph(300 + i, 4 + 2 * (i % 4), 0.3 + (i % 4) * 0.15)
      // half the runs start from a greedy matching given by the class `matched`
      if (i % 2) { const used = new Set<Id>(); for (const e of g.edges) { const [a, b] = ends(e); if (!used.has(a) && !used.has(b)) { used.add(a); used.add(b); e.classes.push('matched') } } }
      contractions += checkRun('perfect-blossom', g).filter(s => s.merges && !s.split).length
    }
    expect(contractions).toBeGreaterThan(5)
  })

  it('PERFECTBLOSSOM: a triangle with a pendant edge needs a contraction', () => {
    const g = emptyGraph('undirected')
    g.vertices = ['a', 'b', 'c', 'd'].map(id => ({ id, classes: [], data: {} }))
    g.edges = [['a', 'b'], ['b', 'c'], ['c', 'a'], ['c', 'd']].map(([x, y], i) => ({ id: `e${i}`, tail: [x], head: [y], directed: false, hyper: false, classes: [], data: {} }))
    const steps = checkRun('perfect-blossom', g)
    expect(steps.some(s => s.line === 'contract' && s.merges)).toBe(true)
    expect(steps.some(s => s.line === 'expand')).toBe(true)
  })

  it('HUNGARIAN finds a maximum-weight perfect matching of a complete bipartite graph', () => {
    for (let i = 0; i < 30; i++) {
      const n = 1 + (i % 5), r = rng(500 + i)
      const g = emptyGraph('undirected')
      g.vertices = Array.from({ length: 2 * n }, (_, k) => ({ id: k < n ? `a${k}` : `b${k - n}`, classes: [], data: {} }))
      const w: number[][] = []
      for (let a = 0; a < n; a++) { w.push([]); for (let b = 0; b < n; b++) { w[a].push(Math.floor(r() * 20) - 5); g.edges.push({ id: `e${a}_${b}`, tail: [`a${a}`], head: [`b${b}`], directed: false, hyper: false, classes: [], data: { w: w[a][b] } }) } }
      const perms = (k: number[]): number[][] => (k.length ? k.flatMap(x => perms(k.filter(y => y !== x)).map(p => [x, ...p])) : [[]])
      const best = Math.max(...perms([...Array(n).keys()]).map(p => p.reduce((z, b, a) => z + w[a][b], 0)))
      const { steps, result } = collect(ALGORITHMS.hungarian, g, {})
      for (const s of steps) expect(ALGORITHMS.hungarian.labels).toContain(s.line)
      const res = result as { matching: Set<Id>; weight: number }
      expect(isPerfect(g, res.matching)).toBe(true)
      expect(res.weight).toBe(best)
    }
  })
})
