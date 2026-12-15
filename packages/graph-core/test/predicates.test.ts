import { describe, expect, it } from 'vitest'
import { parseGraph } from '../src/dsl/parser'
import { PREDICATES } from '../src/predicates'
import type { GraphData } from '../src/model'

const colored = (src: string, colors: Record<string, number>): GraphData => {
  const g = parseGraph(src).panels[0].graph
  for (const v of g.vertices) if (colors[v.id]) v.classes.push(`color${colors[v.id]}`)
  return g
}
const check = (g: GraphData, args: Record<string, string> = {}) =>
  PREDICATES['is-proper-coloring']({ graph: g, original: g, selection: { vertices: new Set(), edges: new Set() }, args })

describe('is-proper-coloring', () => {
  const tri = 'a -- b -- c -- a'
  it('accepts a proper colouring', () => expect(check(colored(tri, { a: 1, b: 2, c: 3 })).ok).toBe(true))
  it('rejects an uncoloured vertex', () => expect(check(colored(tri, { a: 1, b: 2 })).feedback).toMatch(/c has no colour/))
  it('rejects adjacent vertices with the same colour', () => expect(check(colored(tri, { a: 1, b: 1, c: 2 })).feedback).toMatch(/a and b/))
  it('rejects a loop', () => expect(check(colored('a -- a', { a: 1 })).ok).toBe(false))
  it('k limits the number of colours', () => {
    const g = colored('a -- b -- c', { a: 1, b: 2, c: 3 })
    expect(check(g).ok).toBe(true)
    expect(check(g, { k: '2' }).feedback).toMatch(/3 colours/)
    expect(check(colored('a -- b -- c', { a: 1, b: 2, c: 1 }), { k: '2' }).ok).toBe(true)
  })
})

const sel = (g: GraphData, pairs: string) => new Set(pairs.split(' ').filter(Boolean).map(p => g.edges.find(e => [e.tail[0] + e.head[0], e.head[0] + e.tail[0]].includes(p))!.id))
const run = (name: string, g: GraphData, pairs: string) => PREDICATES[name]({ graph: g, original: g, selection: { vertices: new Set(), edges: sel(g, pairs) }, args: {} })

describe('is-perfect-matching', () => {
  const g = parseGraph('a -- b -- c -- d -- a').panels[0].graph
  it('accepts a perfect matching', () => expect(run('is-perfect-matching', g, 'ab cd').ok).toBe(true))
  it('rejects an uncovered vertex', () => expect(run('is-perfect-matching', g, 'ab').feedback).toMatch(/c is not covered/))
  it('rejects edges sharing a vertex', () => expect(run('is-perfect-matching', g, 'ab bc').ok).toBe(false))
})

describe('is-augmenting-path', () => {
  // path a-b-c-d-e-f with M = {bc, de}
  const g = parseGraph('a -- b; b -- c [class=matched]; c -- d; d -- e [class=matched]; e -- f; a -- f').panels[0].graph
  it('accepts an M-augmenting path', () => expect(run('is-augmenting-path', g, 'ab bc cd de ef').ok).toBe(true))
  it('accepts a single edge between exposed vertices', () => expect(run('is-augmenting-path', g, 'af').ok).toBe(true))
  it('rejects a covered end', () => expect(run('is-augmenting-path', g, 'ab bc cd').feedback).toMatch(/d of the path is covered/))
  it('rejects a path that does not alternate', () => {
    const h = parseGraph('a -- b; b -- c; c -- d').panels[0].graph
    expect(run('is-augmenting-path', h, 'ab bc cd').feedback).toMatch(/alternate/)
  })
  it('rejects a non-path and an empty selection', () => {
    expect(run('is-augmenting-path', g, 'ab bc cd de ef af').ok).toBe(false)
    expect(run('is-augmenting-path', g, '').ok).toBe(false)
  })
})
