import { describe, expect, it } from 'vitest'
import { parseGraph } from '../src/dsl/parser'
import { ALGORITHMS, collect, type Step } from '../src/algorithms'
import { PREDICATES } from '../src/predicates'
import { PROPERTIES } from '../src/properties'
import { GraphIndex, type GraphData } from '../src/model'

const G = (src: string) => parseGraph(src).panels[0].graph
const P7 = G('a -- b -- c -- d -- e -- f -- g') // "P6" of gitables.pdf: vertices a..g
const colours = (s: Step) => Object.keys(s.overlay.vertexClasses).sort().map(v => s.overlay.vertexClasses[v].find(c => /^color\d$/.test(c))!.slice(5)).join(' ')
const rows = (variant: string) => collect(ALGORITHMS['colour-refinement'], P7, { variant }).steps
  .filter(s => s.line === 'init' || s.line === 'refine')
  .map(s => `${colours(s)} | ${s.state!.cmax} | ${s.state!.Q}`)

describe('colour-refinement reproduces gitables.pdf', () => {
  it('table 1: ColourRefinement1', () => expect(rows('cr1')).toEqual([
    '1 1 1 1 1 1 1 | 1 | (1)',
    '2 3 3 3 3 3 2 | 3 | (2, 3)',
    '2 4 5 5 5 4 2 | 5 | (3, 4, 5)',
    '2 4 5 5 5 4 2 | 5 | (4, 5)',
    '2 4 6 7 6 4 2 | 7 | (5, 6, 7)',
    '2 4 6 7 6 4 2 | 7 | (6, 7)',
    '2 4 6 7 6 4 2 | 7 | (7)',
    '2 4 6 7 6 4 2 | 7 | ()',
  ]))
  const table2 = [
    '1 1 1 1 1 1 1 | 1 | (1)',
    '2 1 1 1 1 1 2 | 2 | (2)',
    '2 3 1 1 1 3 2 | 3 | (3)',
    '2 3 1 4 1 3 2 | 4 | (4)',
    '2 3 1 4 1 3 2 | 4 | ()',
  ]
  it('table 2: ColourRefinement2', () => expect(rows('cr2')).toEqual(table2))
  it('table 3: ColourRefinement, with q, D(q) and W', () => {
    expect(rows('cr')).toEqual(table2)
    const deq = collect(ALGORITHMS['colour-refinement'], P7, { variant: 'cr' }).steps.filter(s => s.line === 'dequeue')
      .map(s => `${s.state!.q} ${s.state!['D(q)']} ${s.state!.W}`.replace(/\\[{}]/g, '').replace(/, /g, ''))
    expect(deq).toEqual(['1 abcdefg abcdefg', '2 ag bf', '3 bf aceg', '4 d ce'])
  })
  it('naive: positions in the sorted list, same final partition', () => {
    const s = collect(ALGORITHMS['colour-refinement'], P7, { variant: 'naive' }).steps
    expect(colours(s.at(-1)!)).toBe('1 2 3 4 3 2 1')
    expect(s.filter(x => x.line === 'refine').length).toBe(4)
  })
  it('badges C(v) beyond eight colours', () => {
    const s = collect(ALGORITHMS['colour-refinement'], G('a -- b -- c -- d -- e -- f -- g -- h -- i -- j -- k -- l -- m -- n -- o -- p -- q -- r'), { variant: 'cr' }).steps.at(-1)!
    expect(s.overlay.vertexBadges.e).toBeDefined()
  })
})

describe('find-centre', () => {
  it('removes leaves per round', () => {
    const { steps, result } = collect(ALGORITHMS['find-centre'], G('a -- b -- c -- d; c -- e; e -- f'), {})
    expect(result).toEqual({ centre: ['c'] })
    expect(steps.at(-1)!.overlay.vertexClasses.a).toContain('muted')
  })
  it('agrees with the centre on paths', () => {
    const r = collect(ALGORITHMS['find-centre'], P7, {}).result as any
    expect(r.centre).toEqual(['d'])
    const r2 = collect(ALGORITHMS['find-centre'], G('a -- b -- c -- d'), {}).result as any
    expect(new Set(r2.centre)).toEqual(new Set(['b', 'c']))
  })
})

describe('ahu', () => {
  const run = (src: string, r1: string, r2: string) => collect(ALGORITHMS.ahu, G(src), { r1, r2 })
  it('isomorphic rooted trees', () => {
    const { result, steps } = run('r -- a -- b; r -- c; s -- x; s -- y -- z', 'r', 's')
    expect(result).toEqual({ isomorphic: true })
    expect(steps.at(-1)!.overlay.vertexBadges.r).toBe(steps.at(-1)!.overlay.vertexBadges.s)
  })
  it('stops early when a level differs', () => {
    // same levels sizes 1,2,2 but different shapes on level 1
    const { result, steps } = run('r -- a -- b; a -- c; r -- d; s -- x -- y; s -- u -- v', 'r', 's')
    expect(result).toEqual({ isomorphic: false })
    expect(steps.at(-1)!.state!.level).toBe('1')
  })
  it('same tree with another root is not rooted-isomorphic', () => {
    expect(run('a -- b -- c; x -- y -- z', 'a', 'y').result).toEqual({ isomorphic: false })
  })
})

const ctx = (graph: GraphData, args: Record<string, string> = {}, vertices: string[] = []) =>
  ({ graph, original: graph, selection: { vertices: new Set(vertices), edges: new Set<string>() }, args })

describe('isomorphic-to', () => {
  const iso = PREDICATES['isomorphic-to']
  it('accepts a relabelled graph and a generator', () => {
    expect(iso(ctx(G('x -- y -- z -- w -- x'), { graph: 'a -- b; b -- c; c -- d; d -- a' })).ok).toBe(true)
    expect(iso(ctx(G('x -- y -- z -- w -- v -- u -- x'), { graph: 'C(6)' })).ok).toBe(true)
  })
  it('rejects C6 against two triangles (same degrees)', () => {
    expect(iso(ctx(G('a -- b -- c -- a; d -- e -- f -- d'), { graph: 'C(6)' })).feedback).toMatch(/not isomorphic/)
  })
  it('rejects different counts and degrees', () => {
    expect(iso(ctx(G('a -- b'), { graph: 'a -- b -- c' })).feedback).toMatch(/3 vertices/)
    expect(iso(ctx(G('a -- b -- c -- d'), { graph: 'a -- b; a -- c; a -- d' })).feedback).toMatch(/degree sequence/)
  })
  it('respects arc directions', () => {
    expect(iso(ctx(G('a -> b -> c'), { graph: 'x -> y; z -> y' })).ok).toBe(false)
    expect(iso(ctx(G('a -> b -> c'), { graph: 'y -> z; x -> y' })).ok).toBe(true)
  })
})

describe('is-centre and the centre property', () => {
  const T = G('a -- b -- c -- d -- e; c -- f')
  it('checks the selection', () => {
    expect(PREDICATES['is-centre'](ctx(T, {}, ['c'])).ok).toBe(true)
    expect(PREDICATES['is-centre'](ctx(T, {}, ['c', 'b'])).ok).toBe(false)
    expect(PREDICATES['is-centre'](ctx(T, {}, [])).ok).toBe(false)
  })
  it('live property', () => expect(PROPERTIES.centre.compute(new GraphIndex(G('a -- b -- c -- d')))).toBe('$\\{b, c\\}$'))
})
