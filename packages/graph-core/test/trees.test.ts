import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadContent } from '../../content/index'
import { parseGraph } from '../src/dsl/parser'
import { computeLayout, parseLayout } from '../src/layout'
import { ALGORITHMS, collect } from '../src/algorithms'
import { PREDICATES } from '../src/predicates'
import type { GraphData } from '../src/model'
import { bagsOf, isNice, isTreeDecomposition, width } from './decomposition'

const parse = (src: string, panel = 0): GraphData => {
  const doc = parseGraph(src)
  expect(doc.errors).toEqual([])
  return doc.panels[panel].graph
}
const check = (name: string, g: GraphData, vertices: string[], args: Record<string, string> = {}) =>
  PREDICATES[name]({ graph: g, original: g, selection: { vertices: new Set(vertices), edges: new Set() }, args })

// slide 9: weights 10; 5, 8; 4, 4, 9, 3, 11; 2, 7, 8
const SLIDE9 = `layout: tree root=r
r [w=10]; a [w=5]; b [w=8]; c [w=4]; d [w=4]; e [w=9]; f [w=3]; g [w=11]; h [w=2]; i [w=7]; j [w=8]
r -- a; r -- b; a -- c; a -- d; a -- e; b -- f; b -- g; d -- h; d -- i; g -- j`

describe('F13: structured layout with pins', () => {
  it('keeps the tree layout for unpinned vertices', () => {
    const free = computeLayout(parse(SLIDE9))
    const pinned = computeLayout(parse(SLIDE9 + '\nj @(5, -3)'))
    expect(pinned.get('j')).toEqual({ x: 5, y: -3 })
    for (const v of 'rabcdefghi') expect(pinned.get(v)).toEqual(free.get(v))
  })
})

describe('tree-mwis on slide 9', () => {
  const g = parse(SLIDE9)
  const { steps, result } = collect(ALGORITHMS['tree-mwis'], g, {})
  it('finds weight 46 with r, c, h, i, e, f, g', () => {
    expect((result as any).value).toBe(46)
    expect(new Set((result as any).set)).toEqual(new Set(['r', 'c', 'h', 'i', 'e', 'f', 'g']))
  })
  it('visits in post-order with in/out badges', () => {
    const order = steps.filter(s => s.action).map(s => s.action!.id)
    expect(order).toEqual(['c', 'h', 'i', 'd', 'e', 'a', 'f', 'j', 'g', 'b', 'r'])
    const last = steps[steps.length - 1].overlay.vertexBadges
    expect(last.a).toContain('14')
    expect(last.a).toContain('22')
    expect(last.r).toContain('46')
    expect(last.r).toContain('38')
  })
  it('predicate accepts the optimum and rejects a lighter set', () => {
    expect(check('is-max-weight-independent-set', g, ['r', 'c', 'h', 'i', 'e', 'f', 'g']).ok).toBe(true)
    expect(check('is-max-weight-independent-set', g, ['r', 'c', 'd', 'e', 'f', 'g']).ok).toBe(false)
    expect(check('is-max-weight-independent-set', g, ['a', 'c']).ok).toBe(false)
  })
})

describe('forest-independent-set on slide 9', () => {
  const g = parse(SLIDE9)
  const { steps, result } = collect(ALGORITHMS['forest-independent-set'], g, {})
  it('takes one leaf per step and finds a maximum independent set', () => {
    const S = (result as any).set as string[]
    expect(steps.filter(s => s.action).map(s => s.action!.id)).toEqual(S)
    // unweighted optimum of this tree is 7
    expect(S.length).toBe(7)
    expect(check('is-independent-set', g, S).ok).toBe(true)
    const unweighted = parse(SLIDE9.replace(/ \[w=\d+\]/g, ''))
    expect(check('is-max-weight-independent-set', unweighted, S).ok).toBe(true)
  })
})

describe('is-max-weight-independent-set off forests (brute force)', () => {
  const g = parse('a [w=3]; b [w=2]; c [w=2]; d [w=3]\na -- b; b -- c; c -- d; d -- a')
  it('C4: {a, c} has weight 5, {a, d} is not independent', () => {
    expect(check('is-max-weight-independent-set', g, ['a', 'c']).ok).toBe(true)
    expect(check('is-max-weight-independent-set', g, ['b', 'd']).ok).toBe(true)
    expect(check('is-max-weight-independent-set', g, ['a', 'd']).ok).toBe(false)
  })
})

describe('is-vertex-cover', () => {
  const g = parse('a -- b; b -- c; c -- d; d -- a; a -- c')
  it('checks coverage and size', () => {
    expect(check('is-vertex-cover', g, ['a', 'c']).ok).toBe(true)
    expect(check('is-vertex-cover', g, ['a', 'c'], { k: '2' }).ok).toBe(true)
    expect(check('is-vertex-cover', g, ['a', 'b', 'c'], { k: '2' }).ok).toBe(false)
    expect(check('is-vertex-cover', g, ['b', 'd']).feedback).toBe('The edge ac has no selected end.')
  })
})

describe('Intervals generator', () => {
  it('draws bars on rows, intersecting intervals on different rows', () => {
    const g = parse("use: Intervals(a=0:2, b=1:4, c'=2:5, d=4.5:6)")
    const p = (id: string) => g.vertices.find(v => v.id === id)!
    expect([p('a_l').x, p('a_r').x, p('a_l').y]).toEqual([0, 2.4, 0])
    expect(p("c'_l").label).toBe("c'")
    expect(new Set(['a', 'b', "c'"].map(n => p(`${n}_l`).y)).size).toBe(3)
    expect(p('d_l').y).toBe(p('a_l').y)
    expect(g.edges.every(e => e.classes.includes('bold'))).toBe(true)
  })
})

// slide 33 (edges read from the drawing)
const SLIDE33 = `panel: G
a -- b; a -- c; b -- c; b -- e; e -- f; c -- f; c -- d; d -- f; f -- g; d -- g; g -- h
panel: T
layout: tree root=t1
t1 [bag="c d f"]; t2 [bag="b c f"]; t3 [bag="d f g"]; t4 [bag="a b c"]; t5 [bag="b e f"]; t6 [bag="g h"]
t1 -- t2; t1 -- t3; t2 -- t4; t2 -- t5; t3 -- t6`

describe('tree decomposition helpers', () => {
  const G = parse(SLIDE33, 0), T = parse(SLIDE33, 1)
  it('slide 33 is a tree decomposition of width 2, not nice', () => {
    const bags = bagsOf(T)!
    expect(isTreeDecomposition(G, T, bags)).toBeUndefined()
    expect(width(bags)).toBe(2)
    expect(isNice(T, bags, 't1')).toMatch(/node t1/)
  })
  it('reports each violated condition', () => {
    const bags = bagsOf(T)!
    expect(isTreeDecomposition(G, T, new Map([...bags, ['t6', new Set(['g'])]]))).toMatch(/node coverage: h/)
    expect(isTreeDecomposition(G, T, new Map([...bags, ['t5', new Set(['b', 'e'])]]))).toMatch(/edge coverage: no bag contains ef/)
    expect(isTreeDecomposition(G, T, new Map([...bags, ['t6', new Set(['g', 'h', 'a'])]]))).toMatch(/tree property: .* a /)
  })
  it('slide 43 node types are nice', () => {
    const nice = parse('r [bag="u v w"]; j1 [bag="u v w"]; j2 [bag="u v w"]; f [bag="u w"]; i [bag="u v w"]; l1 [bag="v"]; x [bag="u v"]; l2 [bag="u"]\nr -- j1; r -- j2; j1 -- f; f -- i; i -- x; x -- l2; j2 -- y; y [bag="v w"]; y -- l1')
    expect(isNice(nice, bagsOf(nice)!, 'r')).toBeUndefined()
  })
})

// Every authored decomposition figure: a panel whose nodes all have `bag` is checked against the
// first panel without bags. A caption with "width k" (or "width $k$") states the width; "nice" asks for a nice one.
describe('authored tree decompositions', () => {
  it('satisfy the three conditions and their stated width', () => {
    const index = loadContent(path.resolve(__dirname, '../../..'))
    for (const [id, f] of index.figureById) {
      const doc = parseGraph(f.source, f.info)
      const T = doc.panels.find(p => bagsOf(p.graph))
      if (!T) continue
      const G = doc.panels.find(p => !bagsOf(p.graph))
      expect(G, `${id}: a panel with the graph G`).toBeDefined()
      const bags = bagsOf(T.graph)!
      expect(isTreeDecomposition(G!.graph, T.graph, bags), id).toBeUndefined()
      const caption = String(doc.directives.caption ?? '')
      const w = /width\s*\$?(\d+)\$?/.exec(caption)
      if (w) expect(width(bags), id).toBe(Number(w[1]))
      if (/\bnice\b/i.test(caption)) expect(isNice(T.graph, bags, parseLayout(T.graph.meta.layout).opts.root ?? T.graph.vertices[0].id), id).toBeUndefined()
    }
  })
})
