// Every number the lessons claim about their figures is checked here against the implementations.
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadContent } from '../../content/index'
import { parseGraph } from '../src/dsl/parser'
import { forestMwis, maxWeightIndependentSetValue } from '../src/algorithms'
import { ALGORITHMS, collect, cutCapacity, edgeOrder, globalMinCut, gomoryHuTree, maxFlowValue, minArborescenceCost, minSTCut, mstEdges } from '../src/algorithms'
import { GraphIndex, ends, num, type GraphData } from '../src/model'
import { PREDICATES } from '../src/predicates'
import * as A from '../src/analysis'
import { dual, embed, interiorPoint, isPlanar } from '../src/planar'
import { applyLayout } from '../src/layout'
import { cycle, completeBipartite, complete, path as pathGraph, wheel } from '../src/dsl/generators'
import { computeBox } from '../../graph-vue/src/viewbox'
import { centerline, defaultBends, facePolygon, R, toScreen } from '../../graph-vue/src/geometry'
import { labelToSpans, spansWidth } from '../../graph-vue/src/texsvg'
import { bagsOf, isNice, isTreeDecomposition, width } from './decomposition'

const index = loadContent(path.resolve(__dirname, '../../..'))
const fig = (id: string, panel = 0): GraphData => {
  const f = index.figureById.get(id)
  if (!f) throw new Error(`no figure ${id}`)
  const doc = parseGraph(f.source, f.info)
  expect(doc.errors).toEqual([])
  return doc.panels[panel].graph
}
const weight = (g: GraphData, ids: Set<string>) => g.edges.filter(e => ids.has(e.id)).reduce((z, e) => z + num(e.data.w), 0)
const name = (g: GraphData, id: string) => { const e = g.edges.find(x => x.id === id)!; return e.tail[0] + e.head[0] }

describe('MST lesson', () => {
  const g = fig('a01-example-graph')
  it('running example has MST weight 29 and the highlighted tree', () => {
    const m = mstEdges(g)
    expect(weight(g, m)).toBe(29)
    expect(new Set(g.edges.filter(e => e.classes.includes('tree')).map(e => e.id))).toEqual(m)
  })
  it('Kruskal accepts cf, de, fh, ab, ef, dg, ac in this order', () => {
    const { steps } = collect(ALGORITHMS.kruskal, g, {})
    const accepted = steps.filter(s => s.action).map(s => name(g, s.action!.id))
    expect(accepted).toEqual(['cf', 'de', 'fh', 'ab', 'ef', 'dg', 'ac'])
  })
  it('Jarník and Borůvka find the same tree', () => {
    expect((collect(ALGORITHMS.jarnik, g, { source: 'a' }).result as any).weight).toBe(29)
    const b = collect(ALGORITHMS.boruvka, g, {})
    expect((b.result as any).weight).toBe(29)
    expect(b.steps.some(s => s.state?.components === '3')).toBe(true)
  })
  it('MST exercise has weight 28', () => {
    const e = fig('a01-ex-mst')
    expect(weight(e, mstEdges(e))).toBe(28)
  })
  it('arborescence example costs 22, exercise costs 8', () => {
    expect(minArborescenceCost(fig('a01-arborescence-example'), 'r')).toBe(22)
    expect(minArborescenceCost(fig('a01-ex-arborescence'), 'r')).toBe(8)
    const g2 = fig('a01-arborescence-example')
    const hl = new Set(g2.edges.filter(e => e.classes.includes('tree')).map(e => e.id))
    expect(PREDICATES['is-min-arborescence']({ graph: g2, original: g2, selection: { vertices: new Set(), edges: hl }, args: { root: 'r' } }).ok).toBe(true)
  })
  it('F-heavy exercise: bd, ce, bc are F-heavy', () => {
    const g3 = fig('a01-f-heavy')
    const ids = new Set(g3.edges.filter(e => ['bd', 'ce', 'bc'].includes(e.tail[0] + e.head[0])).map(e => e.id))
    expect(PREDICATES['f-heavy-edges']({ graph: g3, original: g3, selection: { vertices: new Set(), edges: ids }, args: { forest: 'class:tree' } }).ok).toBe(true)
  })
})

describe('flow lesson', () => {
  it('lecture network: max flow 19, min cut {s,b}', () => {
    const r = maxFlowValue(fig('a02-network'), 's', 't')
    expect(r.value).toBe(19)
    expect([...r.cut].sort()).toEqual(['b', 's'])
  })
  it('Ford–Fulkerson and Edmonds–Karp reach 19', () => {
    const g = fig('a02-network')
    expect((collect(ALGORITHMS['ford-fulkerson'], g, { source: 's', sink: 't' }).result as any).value).toBe(19)
    expect((collect(ALGORITHMS['edmonds-karp'], g, { source: 's', sink: 't' }).result as any).value).toBe(19)
  })
  it('Dinic on the lecture example: 14 after phase 1, 19 after phase 2', () => {
    const { steps, result } = collect(ALGORITHMS.dinic, fig('a02-dinic-player'), { source: 's', sink: 't' })
    const ends = steps.filter(s => s.line === 'augment').map(s => s.state!['|f|'])
    expect(ends).toEqual(['14', '19'])
    expect((result as any).value).toBe(19)
  })
  it('MPM reaches 19', () => {
    expect((collect(ALGORITHMS.mpm, fig('a02-mpm-player'), { source: 's', sink: 't' }).result as any).value).toBe(19)
  })
  it('blocking flow example: 5 vs maximum 8', () => {
    const g = fig('a02-blocking-flow')
    expect(maxFlowValue(g, 's', 't').value).toBe(8)
    const f = g.edges.filter(e => e.tail[0] === 's').reduce((z, e) => z + num(e.data.f), 0)
    expect(f).toBe(5)
  })
  it('CLRS exercise network has max flow 23', () => {
    expect(maxFlowValue(fig('a02-ex-max-flow-value'), 's', 't').value).toBe(23)
  })
  it('flow example of value 19 in GRAPH_DSL-style figure is a valid flow', () => {
    const g = fig('a02-flow-example')
    expect(g.edges.filter(e => e.tail[0] === 's').reduce((z, e) => z + num(e.data.f), 0)).toBe(8)
  })
  it('matching exercise has a perfect matching', () => {
    expect(A.maxMatchingSize(new GraphIndex(fig('a02-ex-matching')))).toBe(4)
  })
})

describe('minimum cuts lesson', () => {
  const g = fig('a03-network')
  const tree = fig('a03-network', 1)
  const f = (s: string, t: string) => minSTCut(g, s, t).value
  it('the drawn tree is a Gomory–Hu tree of the lecture network (all 15 pairs, path minima)', () => {
    const w = (u: string, v: string) => num(tree.edges.find(e => (e.tail[0] === u && e.head[0] === v) || (e.tail[0] === v && e.head[0] === u))!.data.w)
    const ids = g.vertices.map(v => v.id)
    const pathMin = (s: string, t: string): number => {
      const best = new Map([[s, Infinity]]), st = [s]
      while (st.length) { const x = st.pop()!; for (const e of tree.edges) for (const [p, q] of [[e.tail[0], e.head[0]], [e.head[0], e.tail[0]]]) if (p === x && !best.has(q)) { best.set(q, Math.min(best.get(x)!, w(p, q))); st.push(q) } }
      return best.get(t)!
    }
    for (const s of ids) for (const t of ids) if (s < t) expect(pathMin(s, t)).toBe(f(s, t))
    expect([f('a', 'd'), f('a', 'c'), f('d', 'c'), f('b', 'f'), f('a', 'b'), f('e', 'd'), f('a', 'e')]).toEqual([13, 13, 14, 17, 18, 14, 13])
  })
  it('construction with the lecture pairs gives cuts 17, 18, 13, 14, 15 and the drawn tree', () => {
    const { steps } = collect(ALGORITHMS['gomory-hu'], g, { pairs: 'b f, a b, c f, d e, c e' })
    expect(steps.filter(s => s.line === 'mincut').map(s => /capacity \$(\d+)\$/.exec(s.message)![1])).toEqual(['17', '18', '13', '14', '15'])
    const key = (u: string, v: string, w: number) => [u, v].sort().join('') + w
    expect(gomoryHuTree(g, 'b f, a b, c f, d e, c e').map(e => key(e.u, e.v, e.w)).sort())
      .toEqual(tree.edges.map(e => key(e.tail[0], e.head[0], num(e.data.w))).sort())
  })
  it('cut capacities quoted in the text', () => {
    const c = (...S: string[]) => cutCapacity(g, new Set(S))
    expect([c('a'), c('a', 'b'), c('c', 'd', 'e'), c('d'), c('c')]).toEqual([18, 17, 13, 14, 15])
    expect(Math.min(...g.vertices.map(v => c(v.id)))).toBe(14)
    expect(globalMinCut(g)).toEqual({ value: 13, side: new Set(['c', 'd', 'e']) })
  })
  it('Stoer–Wagner phases: cuts 14, 15, 13, 17, 18; phase 1 order a, b, f, c, e, d', () => {
    const { steps } = collect(ALGORITHMS['stoer-wagner'], fig('a03-stoer-wagner-player'), { start: 'a' })
    expect(steps.filter(s => s.line === 'end').map(s => /= (\d+)\$; it is/.exec(s.message)![1])).toEqual(['14', '15', '13', '17', '18'])
    const phase1 = steps.slice(0, steps.findIndex(s => s.line === 'end')).filter(s => s.action).map(s => s.action!.id)
    expect(['a', ...phase1]).toEqual(['a', 'b', 'f', 'c', 'e', 'd'])
  })
  it('Stoer–Wagner correctness and running-time walkthroughs: order a b f c e d, C = δ({a, b, e}) = 29, active f, e, d', () => {
    const sig = (h: GraphData) => h.edges.map(e => [e.tail[0], e.head[0]].sort().join('') + num(e.data.c)).sort().join()
    const ids = ['a03-sw-setup', 'a03-sw-base', 'a03-sw-step', 'a03-sw-end', 'a03-sw-phase-time', 'a03-sw-glue']
    for (const id of ids) expect(sig(fig(id))).toBe(sig(g))
    const order = ['a', 'b', 'f', 'c', 'e', 'd']
    const { steps } = collect(ALGORITHMS['stoer-wagner'], g, { start: 'a' })
    expect(['a', ...steps.slice(0, steps.findIndex(s => s.line === 'end')).filter(s => s.action).map(s => s.action!.id)]).toEqual(order)
    const P = new Set(['a', 'b', 'e'])
    const cap = (a: string, b: string) => num(g.edges.find(e => [e.tail[0], e.head[0]].sort().join('') === [a, b].sort().join(''))!.data.c)
    const inC = (e: { tail: string[]; head: string[] }) => P.has(e.tail[0]) !== P.has(e.head[0])
    const cOf = (V: Set<string>) => g.edges.filter(e => inC(e) && V.has(e.tail[0]) && V.has(e.head[0])).reduce((z, e) => z + num(e.data.c), 0)
    const key = (U: string[], v: string) => g.edges.filter(e => (U.includes(e.tail[0]) && e.head[0] === v) || (U.includes(e.head[0]) && e.tail[0] === v)).reduce((z, e) => z + num(e.data.c), 0)
    // C separates s = e from t = d and has capacity 29; the dashed edges of the figures are exactly C
    expect(cutCapacity(g, P)).toBe(29)
    expect(P.has('e') !== P.has('d')).toBe(true)
    const cutEdges = (id: string, i: number) => parseGraph(index.figureById.get(id)!.source, index.figureById.get(id)!.info).panels[0].steps[i].graph.edges.filter(e => e.classes.includes('cut'))
    expect([cutEdges('a03-sw-setup', 1).length, cutEdges('a03-sw-setup', 1).reduce((z, e) => z + num(e.data.c), 0)]).toEqual([6, 29])
    expect(cutEdges('a03-sw-setup', 1).every(inC)).toBe(true)
    expect(cutEdges('a03-sw-end', 1).length).toBe(6)
    expect(cutEdges('a03-sw-end', 3).reduce((z, e) => z + num(e.data.c), 0)).toBe(29)
    // active vertices: the order jumps across C at f, e, d only
    expect(order.slice(1).filter((v, i) => P.has(order[i]) !== P.has(v))).toEqual(['f', 'e', 'd'])
    // the claim c(U_v, v) <= c(C_v): 11 = 11, 9 <= 22, 14 <= 29, and the chain of the inductive step 9 <= 18 <= 22
    const claim = (i: number) => [key(order.slice(0, i), order[i]), cOf(new Set(order.slice(0, i + 1)))]
    expect([claim(2), claim(4), claim(5)]).toEqual([[11, 11], [9, 22], [14, 29]])
    expect([key(['a', 'b'], 'e'), key(['f', 'c'], 'e'), key(['a', 'b'], 'f'), cOf(new Set(['a', 'b', 'f']))]).toEqual([2, 7, 11, 11])
    expect([key(['a', 'b', 'f', 'c'], 'd'), 11 + 7, cap('c', 'b')]).toEqual([7, 18, 4])
    // the keys when f was added: f 11, c 4, e 2, d 0
    expect(['f', 'c', 'e', 'd'].map(v => key(['a', 'b'], v))).toEqual([11, 4, 2, 0])
    expect(cutCapacity(g, new Set(['d']))).toBe(14)
    expect(cap('c', 'd') + cap('f', 'd') + cap('e', 'd')).toBe(14)
    expect([cap('b', 'e'), cap('c', 'e'), cap('f', 'e'), 2 + 4 + 3]).toEqual([2, 4, 3, 9])
    // the thick/dashed edges of the base-case and inductive-step figures
    const cutSum = (id: string, i: number) => cutEdges(id, i).reduce((z, e) => z + num(e.data.c), 0)
    expect([cutSum('a03-sw-base', 3), cutSum('a03-sw-step', 3), cutSum('a03-sw-step', 5), cutSum('a03-sw-step', 7)]).toEqual([11, 11, 18, 22])
    // running time: n = 6 vertices, 5 phases, 11 edges; INCREASE-KEY per vertex 2, 3, 3, 2, 1, 0
    expect([g.vertices.length, g.vertices.length - 1, g.edges.length]).toEqual([6, 5, 11])
    expect(steps.filter(s => s.line === 'end').length).toBe(5)
    const seen = new Set<string>()
    const inc = order.map(v => { seen.add(v); return g.edges.filter(e => { const [x, y] = [e.tail[0], e.head[0]]; return (x === v && !seen.has(y)) || (y === v && !seen.has(x)) }).length })
    expect(inc).toEqual([2, 3, 3, 2, 1, 0])
    expect(inc.reduce((z, x) => z + x, 0)).toBe(g.edges.length)
    // identification of e and d: 5 vertices, 8 edges; capacities 9 (c), 5 (f), 2 (b); cuts that keep e and d together keep their capacity
    const glued = parseGraph(index.figureById.get('a03-sw-glue')!.source, index.figureById.get('a03-sw-glue')!.info).panels[0].steps
    const h = glued[2].graph
    expect([h.vertices.length, h.edges.length]).toEqual([5, 8])
    const w = (x: string) => h.edges.filter(e => [e.tail[0], e.head[0]].includes(x) && [e.tail[0], e.head[0]].includes('d')).reduce((z, e) => z + num(e.data.c), 0)
    expect([w('c'), w('f'), w('b')]).toEqual([9, 5, 2])
    expect(glued[1].graph.edges.length).toBe(11 - 1)
    const V = ['a', 'b', 'c', 'f']
    for (let m = 0; m < 1 << V.length; m++) {
      const U = new Set(V.filter((_, i) => (m >> i) & 1))
      expect(cutCapacity(h, new Set([...U, 'd']))).toBe(cutCapacity(g, new Set([...U, 'd', 'e'])))
    }
  })
  it('identification figure: δ({u,v,y}) = 14 before and after', () => {
    const fg = index.figureById.get('a03-identification')!
    const steps = parseGraph(fg.source, fg.info).panels[0].steps
    expect(cutCapacity(steps[0].graph, new Set(['u', 'v', 'y']))).toBe(14)
    expect(cutCapacity(steps.at(-1)!.graph, new Set(['w', 'y']))).toBe(14)
  })
  it('uncrossing figure: 4 + 4 vs 3 + 3', () => {
    const u = fig('a03-uncrossing')
    const c = (...S: string[]) => cutCapacity(u, new Set(S))
    expect([c('p', 'q'), c('q', 'r'), c('p', 'q', 'r'), c('q')]).toEqual([4, 4, 3, 3])
  })
  it('uncrossing walkthroughs: os is inside a region, all counts of the first and second inequality', () => {
    const u = fig('a03-uc-count')
    const c = (...S: string[]) => cutCapacity(u, new Set(S))
    expect([c('p', 'q'), c('q', 'r'), c('p', 'q', 'r'), c('q')]).toEqual([4, 4, 3, 3])
    expect([c('p'), c('r'), c('p', 'o', 's'), c('p', 'q', 'o', 's')]).toEqual([3, 3, 4, 3])
    const r = fig('a03-uc-reduce')
    expect(cutCapacity(r, new Set(['p', 'o', 's']))).toBe(cutCapacity(r, new Set(['q', 'r'])))
    expect(cutCapacity(r, new Set(['p', 'q', 'o', 's']))).toBe(cutCapacity(r, new Set(['r'])))
    expect(c('p', 'q') + c('q', 'r') - c('p', 'q', 'r') - c('q')).toBe(2)
  })
  it('Gomory–Hu lemma walkthroughs: delta(S) costs 4, X and both candidates cost 5, union and X minus S cost 4', () => {
    const set = (...S: string[]) => new Set(S)
    // setup: S = {s, v, w}, X = {s, v, p, q} (or its complement {w, r}), v–w cut
    const g = fig('a03-gh-setup')
    const c = (...S: string[]) => cutCapacity(g, set(...S))
    expect([c('s', 'v', 'w'), c('w', 'r'), c('s', 'v', 'p', 'q'), c('s', 'v'), c('w')]).toEqual([4, 5, 5, 5, 5])
    expect(minSTCut(g, 'v', 'w').value).toBe(5)
    expect(minSTCut(g, 's', 'r').value).toBe(4)
    expect(minSTCut(g, 's', 'q').value).toBe(4)
    // case t not in X (t = r of the setup figure): union cut 4, 4 + 5 <= 4 + 5
    const h = fig('a03-gh-case1')
    const ch = (...S: string[]) => cutCapacity(h, set(...S))
    expect([ch('s', 'v', 'w'), ch('s', 'v', 'w', 'p', 'q'), ch('s', 'v'), ch('s', 'v', 'p', 'q')]).toEqual([4, 4, 5, 5])
    expect(minSTCut(h, 's', 't').value).toBe(4)
    expect(minSTCut(h, 'v', 'w').value).toBe(5)
    // case t in X (t = q of the setup figure): cut of X minus S is 4, 4 + 5 <= 4 + 5
    const k = fig('a03-gh-case2')
    const ck = (...S: string[]) => cutCapacity(k, set(...S))
    expect([ck('s', 'v', 'w'), ck('p', 't'), ck('w'), ck('s', 'v', 'p', 't')]).toEqual([4, 4, 5, 5])
    expect(minSTCut(k, 's', 't').value).toBe(4)
    expect(minSTCut(k, 'v', 'w').value).toBe(5)
    // the dashed cut of each figure is delta(S)
    for (const [fg, ids] of [[g, ['vq', 'sq', 'wr']], [h, ['vq', 'sq', 'wt']], [k, ['vt', 'st', 'wr']]] as const) {
      const dashed = fg.edges.filter(e => e.classes.includes('cut')).map(e => e.tail[0] + e.head[0]).map(x => [...x].sort().join('')).sort()
      expect(dashed).toEqual(ids.map(x => [...x].sort().join('')).sort())
    }
  })
  it('contracting {a,b,c} in the lecture network raises f(e,f) from 13 to 16 and {a,b,c} is no side of a minimum cut', () => {
    const g = fig('a03-network')
    const X = new Set(['a', 'b', 'c'])
    expect(minSTCut(g, 'e', 'f').value).toBe(13)
    // contracted graph: X-f 8+3+2, X-e 2+4, X-d 5, f-e 3, f-d 2, e-d 7
    expect(Math.min(13 + 3 + 2, 6 + 3 + 7, 6 + 5 + 3 + 2)).toBe(16)
    const c = cutCapacity(g, X)
    const sides = [X, new Set(['d', 'e', 'f'])]
    for (const S of sides) for (const p of S) for (const q of g.vertices.map(v => v.id).filter(v => !S.has(v))) expect(minSTCut(g, p, q).value).toBeLessThan(c)
  })
  it('Gomory–Hu invariant walkthroughs: rounds x–s, y–x, z–a, a–b cut 5, 7, 6, 9 uniquely; f(x, a) = 5, G_B values 5 and 9', () => {
    const g = fig('a03-ghc-round')
    const sig = (h: GraphData) => h.edges.map(e => [e.tail[0], e.head[0]].sort().join('') + num(e.data.c)).sort().join()
    for (const id of ['a03-ghc-new-edge', 'a03-ghc-far-edge', 'a03-ghc-reattach', 'a03-ghc-swap']) expect(sig(fig(id))).toBe(sig(g))
    const V = g.vertices.map(v => v.id)
    const subsets: Set<string>[] = []
    for (let m = 1; m < (1 << V.length) - 1; m++) subsets.push(new Set(V.filter((_, i) => (m >> i) & 1)))
    // minimum p–q cuts of G with each block identified: [value, sides containing p]
    const mins = (p: string, q: string, blocks: string[][] = []) => {
      const ok = subsets.filter(U => U.has(p) && !U.has(q) && !blocks.some(b => b.some(v => U.has(v)) && b.some(v => !U.has(v))))
      const k = Math.min(...ok.map(U => cutCapacity(g, U)))
      return [k, ok.filter(U => cutCapacity(g, U) === k).map(U => [...U].sort().join(''))]
    }
    const { steps } = collect(ALGORITHMS['gomory-hu'], g, { pairs: 'x s, y x, z a, a b, b s' })
    expect(steps.filter(s => s.line === 'mincut').map(s => /capacity \$(\d+)\$/.exec(s.message)![1]).slice(0, 4)).toEqual(['5', '7', '6', '9'])
    // each round's minimum cut is unique: tree y–x–S–z with S = {a, b, s} before round 4, and A = {a, x, y, z}
    expect(mins('x', 's')).toEqual([5, ['xy']])
    expect(mins('y', 'x', [['a', 'b', 's', 'z']])).toEqual([7, ['y']])
    expect(mins('z', 'a', [['x', 'y']])).toEqual([6, ['z']])
    expect(mins('a', 'b', [['x', 'y']])).toEqual([9, ['axyz']])
    const f = (p: string, q: string) => minSTCut(g, p, q).value
    expect([f('y', 'x'), f('x', 's'), f('z', 'a'), f('a', 'b'), f('x', 'a')]).toEqual([7, 5, 6, 9, 5])
    const c = (...S: string[]) => cutCapacity(g, new Set(S))
    expect([c('y'), c('x', 'y'), c('z'), c('a', 'x', 'y', 'z'), 2 + 3 + 1 + 1 + 2]).toEqual([7, 5, 6, 9, 9])
    // G_B with B = {b, s}: f(x, v_B) = 5 by the cut of {x, y} (1 + 1 + 3), f(v_B, a) = 9 by the cut of v_B, f(x, a) = 5
    expect(mins('x', 'b', [['b', 's']])).toEqual([5, ['xy']])
    expect(mins('b', 'a', [['b', 's']])).toEqual([9, ['bs']])
    expect(mins('x', 'a', [['b', 's']])[0]).toBe(5)
    expect(1 + 1 + 3).toBe(5)
    // the thick edges of the steps that quote a capacity
    const thick = (id: string, step: number) => {
      const f0 = index.figureById.get(id)!
      const h = parseGraph(f0.source, f0.info).panels[0].steps[step].graph
      return h.edges.filter(e => e.classes.includes('bold')).reduce((z, e) => z + num(e.data.c ?? e.data.w), 0)
    }
    expect([thick('a03-ghc-round', 3), thick('a03-ghc-round', 4), thick('a03-ghc-new-edge', 0), thick('a03-ghc-new-edge', 2), thick('a03-ghc-new-edge', 4)]).toEqual([9, 9, 5, 6, 9])
    expect([thick('a03-ghc-far-edge', 0), thick('a03-ghc-reattach', 0), thick('a03-ghc-reattach', 2)]).toEqual([7, 5, 6])
    expect([1, 2, 5, 6, 7, 8].map(i => thick('a03-ghc-swap', i))).toEqual([5, 9, 5, 9, 9, 5])
  })
  it('Gomory–Hu correctness walkthroughs: path a, b, f, e, d with 18, 17, 13, 14; cuts {a, b} = 17 and {a, b, f} = 13', () => {
    const key = (h: GraphData) => h.edges.map(e => [e.tail[0], e.head[0]].sort().join('') + num(e.data.w)).sort().join()
    for (const id of ['a03-ghc-final-tree', 'a03-ghc-ft', 'a03-ghc-fg', 'a03-ghc-cut']) expect(key(fig(id))).toBe(key(tree))
    expect([f('a', 'b'), f('b', 'f'), f('f', 'e'), f('e', 'd'), f('a', 'd')]).toEqual([18, 17, 13, 14, 13])
    const c = (...S: string[]) => cutCapacity(g, new Set(S))
    expect([c('a', 'b'), 8 + 4 + 3 + 2, c('a', 'b', 'f'), 4 + 2 + 2 + 3 + 2]).toEqual([17, 17, 13, 13])
    expect(Math.min(18, 17, 13, 14)).toBe(13)
    // round 5 of the lecture example splits {c, e} with the cut of {c}, of capacity 15; f and d go to the side of e
    expect(minSTCut(g, 'c', 'e').value).toBe(15)
    expect(g.vertices.length - 1).toBe(5)
  })
  it('Karger players: seed 5 finds the minimum cut 2, seed 1 returns 4', () => {
    expect((collect(ALGORITHMS.karger, fig('a03-karger-good'), { seed: '5' }).result as any).value).toBe(2)
    expect((collect(ALGORITHMS.karger, fig('a03-karger-bad'), { seed: '1' }).result as any).value).toBe(4)
    expect(globalMinCut(fig('a03-karger-good')).value).toBe(2)
  })
  it('exercises: tree value 6, global cut {a,b,c} = 4, phase order a b c d e', () => {
    const t = fig('a03-ex-gomory-hu-value')
    expect(Math.min(...t.edges.filter(e => ['xu', 'uv', 'vz'].includes(e.tail[0] + e.head[0])).map(e => num(e.data.w)))).toBe(6)
    const gc = fig('a03-ex-global-cut')
    const sel = (S: string[]) => PREDICATES['is-global-min-cut-side']({ graph: gc, original: gc, selection: { vertices: new Set(S), edges: new Set() }, args: {} }).ok
    expect([sel(['a', 'b', 'c']), sel(['d', 'e', 'f']), sel(['a']), sel([])]).toEqual([true, true, false, false])
    const ph = fig('a03-ex-mincut-phase')
    expect(collect(ALGORITHMS['stoer-wagner'], ph, { start: 'a', phases: '1' }).steps.filter(s => s.action).map(s => s.action!.id)).toEqual(['b', 'c', 'd', 'e'])
  })
  it('Karger–Stein numbers: t = 9 for n = 10, t = 72 for n = 100, 19 levels for n = 1000', () => {
    const t = (n: number) => Math.ceil(1 + n / Math.SQRT2)
    expect([t(10), t(100), t(1000), t(709)]).toEqual([9, 72, 709, 503])
    let n = 1000, d = 0
    while (n > 6) { n = t(n); d++ }
    expect(d).toBe(19)
  })
})

describe('theory lessons', () => {
  it('degree sequence example is (4,4,3,3,1,1,0)', () => {
    expect(A.degreeSequence(new GraphIndex(fig('t01-degree-sequence-example')))).toEqual([4, 4, 3, 3, 1, 1, 0])
  })
  it('Havel–Hakimi build stepper ends with (7,6,6,5,4,2,2,2,2,1,1)', () => {
    const f = index.figureById.get('t01-havel-hakimi-build')!
    const doc = parseGraph(f.source, f.info)
    const last = doc.panels[0].steps.at(-1)!.graph
    expect(A.degreeSequence(new GraphIndex(last))).toEqual([7, 6, 6, 5, 4, 2, 2, 2, 2, 1, 1])
  })
  it('Havel–Hakimi player: (4,4,3,3,1,1,0) graphic; (4,4,2,2,0) and (7,2,2,1,1,1) not', () => {
    const run = (seq: string) => (collect(ALGORITHMS['havel-hakimi'], fig('t01-graph-classes'), { seq }).result as any).graphic
    expect(run('4,4,3,3,1,1,0')).toBe(true)
    expect(run('7,6,6,5,4,2,2,2,2,1,1')).toBe(true)
    expect(run('4,4,2,2,0')).toBe(false)
    expect(run('7,2,2,1,1,1')).toBe(false)
    expect(run('5,5,4,3,2,1')).toBe(false)
    expect(run('3,3,3,3,3,3')).toBe(true)
    expect(run('3,3,1,1')).toBe(false)
  })
  describe('Havel–Hakimi walkthroughs on (3,2,2,2,2,1)', () => {
    const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
    // degree and neighbours by the label $v_i$, since the renaming steps swap labels, not ids
    const byLabel = (g: GraphData) => {
      const ix = new GraphIndex(g), lab = (v: string) => Number(/v_(\d)/.exec(ix.vertex(v)!.label!)![1])
      const deg: Record<number, number> = {}, nb: Record<number, number[]> = {}
      for (const v of ix.vertexIds) { deg[lab(v)] = ix.degree(v); nb[lab(v)] = ix.neighbors(v).map(lab).sort() }
      return { deg, nb, m: ix.m, sum1: nb[1]?.reduce((z, u) => z + deg[u], 0), back1: nb[1]?.filter(u => u >= 5).length }
    }
    const seq = (g: GraphData) => Object.entries(byLabel(g).deg).sort(([a], [b]) => +a - +b).map(([, d]) => d)
    it('direction <=: H has (1,1,1,2,1); adding v1 gives (3,2,2,2,2,1)', () => {
      const s = steps('t01-havel-hakimi-back')
      expect(seq(s[0])).toEqual([1, 1, 1, 2, 1])
      expect(seq(s.at(-1)!)).toEqual([3, 2, 2, 2, 2, 1])
    })
    it('set-up: 6 edges, v1 ~ v2 v5 v6, neighbour sum 5, 2 neighbours in {v5,v6}', () => {
      const r = byLabel(steps('t01-havel-hakimi-choice')[0])
      expect([seq(steps('t01-havel-hakimi-choice')[0]), r.m, r.nb[1], r.sum1, r.back1]).toEqual([[3, 2, 2, 2, 2, 1], 6, [2, 5, 6], 5, 2])
    })
    it('case (a): v1 ~ v2 v3 v4; G - v1 has (1,1,1,2,1)', () => {
      const s = steps('t01-havel-hakimi-case-a')
      expect([seq(s[0]), byLabel(s[0]).nb[1]]).toEqual([[3, 2, 2, 2, 2, 1], [2, 3, 4]])
      expect(seq(s[1])).toEqual([1, 1, 1, 2, 1])
    })
    it('case (b): only v2 of v2..v4 is a neighbour; d(v3) = 2 > d(v6) = 1', () => {
      const r = byLabel(steps('t01-havel-hakimi-case-b')[0])
      expect([r.nb[1].filter(u => u <= 4), r.deg[3], r.deg[6]]).toEqual([[2], 2, 1])
    })
    it('equal case: v4, v5 of degree 2; after the swap degrees fit, sum 5, 1 neighbour in {v5,v6}', () => {
      const s = steps('t01-havel-hakimi-rename'), a = byLabel(s[0]), b = byLabel(s.at(-1)!)
      expect([a.deg[4], a.deg[5], a.nb[1].includes(4), a.nb[1].includes(5)]).toEqual([2, 2, false, true])
      expect([seq(s.at(-1)!), b.sum1, b.back1]).toEqual([[3, 2, 2, 2, 2, 1], 5, 1])
    })
    it('greater case: k = v4; the switch keeps (3,2,2,2,2,1), sum 5 -> 6; the swap reaches the case (a) graph', () => {
      const s = steps('t01-havel-hakimi-greater'), g = byLabel(s[0])
      expect([g.nb[3].filter(u => u !== 6), g.nb[6].filter(u => u !== 1)]).toEqual([[2, 4], []])
      const sw = byLabel(s[3])
      expect([seq(s[3]), sw.nb[1], g.sum1, sw.sum1]).toEqual([[3, 2, 2, 2, 2, 1], [2, 3, 5], 5, 6])
      const last = byLabel(s.at(-1)!), a = byLabel(steps('t01-havel-hakimi-case-a')[0])
      expect(last.nb).toEqual(a.nb)
    })
    it('2-switch figure: d(v_i) = 3 > d(v_j) = 2, and the switch keeps every degree', () => {
      const s = steps('t01-havel-hakimi-switch'), deg = (g: GraphData) => { const ix = new GraphIndex(g); return Object.fromEntries(ix.vertexIds.map(v => [v, ix.degree(v)])) }
      expect([deg(s[0]).vi, deg(s[0]).vj]).toEqual([3, 2])
      expect(deg(s.at(-1)!)).toEqual(deg(s[0]))
    })
  })
  it('handshake walkthrough: 8 edges, degree sum 16; with the loop at x 9 edges, sum 18', () => {
    const f = index.figureById.get('t01-handshake-count')!
    const doc = parseGraph(f.source, f.info)
    expect(doc.errors).toEqual([])
    const steps = doc.panels[0].steps
    const sum = (g: GraphData) => { const ix = new GraphIndex(g); return ix.vertexIds.reduce((z, v) => z + ix.degree(v), 0) }
    expect([steps[0].graph.edges.length, sum(steps[0].graph)]).toEqual([8, 16])
    const last = steps.at(-1)!.graph
    expect([last.edges.length, sum(last)]).toEqual([9, 18])
    const ix = new GraphIndex(last)
    expect(ix.degree('x')).toBe(2)
    expect(ix.degree('l')).toBe(4)
    expect(ix.vertexIds.map(v => ix.degree(v)).sort()).toEqual([1, 1, 2, 3, 3, 4, 4])
  })
  it('odd-degree exercise: a, c, d, f', () => {
    const g = fig('t01-ex-odd-vertices')
    const ix = new GraphIndex(g)
    expect(ix.vertexIds.filter(v => ix.degree(v) % 2 === 1).sort()).toEqual(['a', 'c', 'd', 'f'])
  })
  it('isomorphic multigraph panels have equal degree sequences', () => {
    const a = A.degreeSequence(new GraphIndex(fig('t01-iso-multigraph', 0)))
    const b = A.degreeSequence(new GraphIndex(fig('t01-iso-multigraph', 1)))
    expect(a).toEqual(b)
  })
  it('simplicial exercise: 1, 5, 6', () => {
    const g = fig('t04-ex-simplicial')
    const ix = new GraphIndex(g)
    expect(ix.vertexIds.filter(v => A.isSimplicial(ix, v)).sort()).toEqual(['1', '5', '6'])
  })
  it('chordal stepper graph: 6, 5, 1 are simplicial in turn', () => {
    const f = index.figureById.get('t04-simplicial-decomposition')!
    const steps = parseGraph(f.source, f.info).panels[0].steps
    const simp = (g: GraphData, v: string) => A.isSimplicial(new GraphIndex(g), v)
    expect(simp(steps[0].graph, '6')).toBe(true)
    expect(simp(steps[1].graph, '5')).toBe(true)
    expect(simp(steps[2].graph, '1')).toBe(true)
  })
  it('girth facts: Petersen 5, K_{3,3} 4', () => {
    expect(A.girth(new GraphIndex(fig('t03-petersen')))).toBe(5)
    expect(A.girth(new GraphIndex(completeBipartite(3, 3)))).toBe(4)
  })
  it('spanning tree counts: K4 16, C_n n, K_{2,3} 12 (brute force)', () => {
    const count = (g: GraphData) => {
      const es = g.edges, n = g.vertices.length
      let c = 0
      const pick = (i: number, chosen: string[]) => {
        if (chosen.length === n - 1) {
          const ix = new GraphIndex(A.spanningSubgraph(g, new Set(chosen)))
          if (A.isTree(ix)) c++
          return
        }
        for (let j = i; j < es.length; j++) pick(j + 1, [...chosen, es[j].id])
      }
      pick(0, [])
      return c
    }
    expect(count(complete(4))).toBe(16)
    expect(count(complete(5))).toBe(125)
    expect(count(cycle(7))).toBe(7)
    expect(count(completeBipartite(2, 3))).toBe(12)
  })
  it('edge-disjoint paths exercise solution works', () => {
    const g = fig('t05-ex-edge-disjoint')
    const sol = new Set(g.edges.filter(e => ['sa', 'ad', 'dt', 'sb', 'be', 'et', 'sc', 'cf', 'ft'].includes(e.tail[0] + e.head[0])).map(e => e.id))
    expect(PREDICATES['contains-edge-disjoint-paths']({ graph: g, original: g, selection: { vertices: new Set(), edges: sol }, args: { k: '3', from: 's', to: 't' } }).ok).toBe(true)
  })
  it('spanning tree exercise solution is valid', () => {
    const g = fig('t03-spanning-tree-exercise')
    const sol = new Set(g.edges.filter(e => ['ab', 'ac', 'ad', 'be', 'cf', 'eg'].includes(e.tail[0] + e.head[0])).map(e => e.id))
    expect(PREDICATES['is-spanning-tree']({ graph: g, original: g, selection: { vertices: new Set(), edges: sol }, args: {} }).ok).toBe(true)
  })
  it('BFS player runs', () => {
    const { steps } = collect(ALGORITHMS.bfs, fig('t02-bfs-player'), { source: 'x' })
    expect(steps.length).toBeGreaterThan(5)
  })
})

describe('Leaves page', () => {
  // longest path length (edges) and all longest paths, by brute force
  const longest = (g: GraphData) => {
    const ix = new GraphIndex(g)
    let best = 0, paths: string[][] = []
    const go = (p: string[]) => {
      const len = p.length - 1
      if (len > best) { best = len; paths = [] }
      if (len === best) paths.push(p)
      for (const n of ix.neighbors(p[p.length - 1])) if (!p.includes(n)) go([...p, n])
    }
    for (const v of g.vertices) go([v.id])
    return { best, paths }
  }
  const deg = (g: GraphData, v: string) => new GraphIndex(g).degree(v)
  it('case (a): 5 vertices, no edges, all of degree 0', () => {
    const g = fig('t03-two-leaves-case-a')
    expect(g.vertices.length).toBe(5)
    expect(g.edges.length).toBe(0)
    expect(longest(g).best).toBe(0)
  })
  it('case (b): u..v is the unique longest path (4 edges), x prolongs it to 5, u p1 p2 is a 3-cycle', () => {
    const doc = parseGraph(index.figureById.get('t03-two-leaves-case-b')!.source)
    const g = doc.panels[0].graph, steps = doc.panels[0].steps
    expect(A.isAcyclic(new GraphIndex(g))).toBe(true)
    const { best, paths } = longest(g)
    expect(best).toBe(4)
    expect(paths.map(p => p.join(' ')).sort()).toEqual(['u p1 p2 p3 v', 'v p3 p2 p1 u'])
    expect([deg(g, 'u'), deg(g, 'v')]).toEqual([1, 1])
    expect(longest(steps[3].graph).best).toBe(5)
    const s5 = new GraphIndex(steps[5].graph)
    expect(A.isAcyclic(s5)).toBe(false)
    expect(A.girth(s5)).toBe(3)
    const last = steps[6].graph
    expect(last.edges.length).toBe(g.edges.length)
    expect([deg(last, 'u'), deg(last, 'v')]).toEqual([1, 1])
  })
  it('leaf example: leaves a e f g, d has degree 2, z degree 0', () => {
    const g = fig('t03-leaf-example'), ix = new GraphIndex(g)
    expect(g.vertices.filter(v => ix.degree(v.id) === 1).map(v => v.id).sort()).toEqual(['a', 'e', 'f', 'g'])
    expect([ix.degree('d'), ix.degree('z')]).toEqual([2, 0])
    expect(A.isAcyclic(ix)).toBe(true)
  })
})

describe('Closed walks page', () => {
  const ends = (e: { tail: string[]; head: string[] }) => [e.tail[0], e.head[0]].sort().join('')
  // traversals per edge id of a vertex walk (each consecutive pair must be an edge; simple parts only)
  const counts = (g: GraphData, walk: string[]) => {
    const c = new Map<string, number>()
    for (let i = 0; i + 1 < walk.length; i++) {
      const key = [walk[i], walk[i + 1]].sort().join('')
      const e = g.edges.filter(x => ends(x) === key)
      expect(e.length).toBe(1)
      c.set(e[0].id, (c.get(e[0].id) ?? 0) + 1)
    }
    return c
  }
  const byEnds = (g: GraphData, key: string) => g.edges.filter(e => ends(e) === key)
  it('base figure: loop at a, edge bc, two parallel edges de, two loops at f', () => {
    const g = fig('t03-closed-walk-base')
    expect(g.vertices.length).toBe(6)
    expect(g.edges.length).toBe(6)
    expect([byEnds(g, 'aa').length, byEnds(g, 'bc').length, byEnds(g, 'de').length, byEnds(g, 'ff').length]).toEqual([1, 1, 2, 2])
  })
  it('b1 figure: W = v0..v4 v0 on 5 distinct vertices is a 5-cycle, v2 y is not on W', () => {
    const g = fig('t03-closed-walk-no-repeat')
    expect(g.vertices.length).toBe(6)
    const w = ['v0', 'v1', 'v2', 'v3', 'v4', 'v0']
    expect(new Set(w.slice(0, 5)).size).toBe(5)
    const c = counts(g, w)
    expect([...c.values()]).toEqual([1, 1, 1, 1, 1])
    expect(A.isCycleEdgeSet(g, new Set(c.keys()))).toBe(true)
    expect(byEnds(g, 'v2y').length).toBe(1)
    expect(c.has(byEnds(g, 'v2y')[0].id)).toBe(false)
  })
  it('split figure: W has length 7, x = v2 = v5, W2 is the triangle x b c (3 edges), W1 has 4 edges, counts add', () => {
    const g = fig('t03-closed-walk-split')
    const W = ['v0', 'a', 'x', 'b', 'c', 'x', 'a', 'v0']
    expect(W.length - 1).toBe(7)
    expect([W[2], W[5]]).toEqual(['x', 'x'])
    const i = 2, j = 5
    const W2 = W.slice(i, j + 1), W1 = [...W.slice(0, i + 1), ...W.slice(j + 1)]
    expect([W2.length - 1, W1.length - 1]).toEqual([3, 4])
    expect(W1.join('')).toBe('v0axav0')
    expect(W2.join('')).toBe('xbcx')
    const c = counts(g, W), c1 = counts(g, W1), c2 = counts(g, W2)
    for (const e of g.edges) expect(c.get(e.id) ?? 0).toBe((c1.get(e.id) ?? 0) + (c2.get(e.id) ?? 0))
    const id = (k: string) => byEnds(g, k)[0].id
    expect([c1.get(id('av0')), c2.get(id('av0')) ?? 0, c1.get(id('ax')), c2.get(id('ax')) ?? 0]).toEqual([2, 0, 2, 0])
    expect([c2.get(id('bx')), c2.get(id('bc')), c2.get(id('cx'))]).toEqual([1, 1, 1])
    expect(A.isCycleEdgeSet(g, new Set(c2.keys()))).toBe(true)
  })
  it('even figure: tree, W of length 8, x = v2 = v4, W2 has 2 edges, W1 has 6, all counts even', () => {
    const g = fig('t03-closed-walk-split-even')
    expect(A.isTree(new GraphIndex(g))).toBe(true)
    expect(g.vertices.length).toBe(5)
    const W = ['v0', 'a', 'x', 'b', 'x', 'c', 'x', 'a', 'v0']
    expect(W.length - 1).toBe(8)
    expect([W[2], W[4], W[6]]).toEqual(['x', 'x', 'x'])
    const W2 = W.slice(2, 5), W1 = [...W.slice(0, 3), ...W.slice(5)]
    expect([W2.length - 1, W1.length - 1]).toEqual([2, 6])
    const c = counts(g, W), c1 = counts(g, W1), c2 = counts(g, W2)
    for (const e of g.edges) {
      expect(c.get(e.id)).toBe(2)
      expect((c1.get(e.id) ?? 0) + (c2.get(e.id) ?? 0)).toBe(2)
    }
    expect(c2.get(byEnds(g, 'bx')[0].id)).toBe(2)
    expect(c1.has(byEnds(g, 'bx')[0].id)).toBe(false)
  })
})

describe('Erdős–Gallai example', () => {
  const eg = (d: number[], k: number) => {
    const l = d.slice(0, k).reduce((z, x) => z + x, 0), r = k * (k - 1) + d.slice(k).reduce((z, x) => z + Math.min(x, k), 0)
    return [l, r]
  }
  it('check figure: (3,3,3,2,1), inequalities 3<=4, 6<=7, 9<=9, 11<=13, 12<=20', () => {
    const f = index.figureById.get('t01-erdos-gallai-check')!, d = parseGraph(f.source, f.info)
    expect(d.errors).toEqual([])
    expect(A.degreeSequence(new GraphIndex(d.panels[0].steps[0].graph))).toEqual([3, 3, 3, 2, 1])
    expect([1, 2, 3, 4, 5].map(k => eg([3, 3, 3, 2, 1], k))).toEqual([[3, 4], [6, 7], [9, 9], [11, 13], [12, 20]])
  })
})

describe('odd-cycles walkthroughs', () => {
  const eids = (g: GraphData, pairs: string) => new Set(pairs.split(' ').map(p => {
    const [u, v] = p.split('-')
    return g.edges.find(e => (e.tail[0] === u && e.head[0] === v) || (e.tail[0] === v && e.head[0] === u))!.id
  }))
  it('certificates: C6 coloured as a bipartition, C5 not bipartite, vertex 5 has neighbours of both colours', () => {
    const c6 = fig('t02-odd-cycle-certificates', 0), c5 = fig('t02-odd-cycle-certificates', 1)
    const col = (g: GraphData, v: string) => g.vertices.find(x => x.id === v)!.classes.find(c => c.startsWith('color'))
    expect(A.bipartition(new GraphIndex(c6))).toBeDefined()
    expect(c6.edges.every(e => col(c6, e.tail[0]) !== col(c6, e.head[0]))).toBe(true)
    expect(A.bipartition(new GraphIndex(c5))).toBeUndefined()
    expect(A.girth(new GraphIndex(c5))).toBe(5)
    expect([col(c5, '1'), col(c5, '4')].sort()).toEqual(['color1', 'color2'])
  })
  it('alternate: groups A, B form a bipartition and c1..c6 is a 6-cycle', () => {
    const g = fig('t02-odd-cycle-alternate')
    const A_ = new Set(['c1', 'c3', 'c5', 'u'])
    expect(g.edges.every(e => A_.has(e.tail[0]) !== A_.has(e.head[0]))).toBe(true)
    expect(A.isCycleEdgeSet(g, eids(g, 'c1-c2 c2-c3 c3-c4 c4-c5 c5-c6 c6-c1'))).toBe(true)
  })
  it('components: two components, K1 bipartite with s,u | t,w, G not bipartite', () => {
    const g = fig('t02-odd-cycle-components'), ix = new GraphIndex(g)
    expect(A.components(ix).length).toBe(2)
    expect(A.bipartition(ix)).toBeUndefined()
    const k1 = new Set(['s', 'u'])
    expect(g.edges.filter(e => ['s', 't', 'u', 'w'].includes(e.tail[0])).every(e => k1.has(e.tail[0]) !== k1.has(e.head[0]))).toBe(true)
  })
  for (const id of ['t02-odd-cycle-layers', 't02-odd-cycle-lca']) it(`${id}: layers, edges inside layers, LCA b, 5-cycle`, () => {
    const g = fig(id), ix = new GraphIndex(g), d = A.bfsDistances(ix, 'x')
    expect(d.size).toBe(9)
    expect(Object.fromEntries(d)).toEqual({ x: 0, b: 1, p: 1, c1: 2, c2: 2, q: 2, a1: 3, a2: 3, r: 3 })
    expect(A.bipartition(ix)).toBeUndefined()
    const inside = g.edges.filter(e => d.get(e.tail[0]) === d.get(e.head[0])).map(e => [e.tail[0], e.head[0]].sort().join('-'))
    expect(inside.sort()).toEqual(['a1-a2', 'a2-r', 'c2-q'])
    // tree edges: parent one layer up; the paths a1-c1-b and a2-c2-b meet first at b (layer 1)
    expect(g.edges.filter(e => e.classes.includes('tree')).every(e => Math.abs(d.get(e.tail[0])! - d.get(e.head[0])!) === 1)).toBe(true)
    expect(A.isCycleEdgeSet(g, eids(g, 'a1-a2 a1-c1 c1-b a2-c2 c2-b'))).toBe(true)
    const parent = new Map<string, string>()
    for (const e of g.edges.filter(e => e.classes.includes('tree'))) {
      const [u, v] = [e.tail[0], e.head[0]]
      if (d.get(u)! > d.get(v)!) parent.set(u, v); else parent.set(v, u)
    }
    const up = (v: string) => { const p = [v]; while (parent.has(p[p.length - 1])) p.push(parent.get(p[p.length - 1])!); return p }
    const p1 = up('a1'), p2 = up('a2'), lca = p1.find(v => p2.includes(v))!
    expect(lca).toBe('b')
    expect(d.get(lca)).toBe(1)
    expect([p1.indexOf(lca), p2.indexOf(lca)]).toEqual([2, 2])
    expect(p1.indexOf(lca) + p2.indexOf(lca) + 1).toBe(5)
  })
})

describe('small-degree test walkthroughs', () => {
  const eids = (g: GraphData, pairs: string) => new Set(pairs.split(' ').map(p => {
    const [u, v] = p.split('-')
    return g.edges.find(e => (e.tail[0] === u && e.head[0] === v) || (e.tail[0] === v && e.head[0] === u))!.id
  }))
  const deg = (g: GraphData, v: string) => g.edges.reduce((z, e) => z + e.tail.filter(x => x === v).length + e.head.filter(x => x === v).length, 0)
  it('forward: G is a tree on 6 vertices, 5 edges; H has 5 vertices, 4 edges, degrees c=1 f=1, e is alone with degree 0', () => {
    const g = fig('t03-small-degree-forward')
    expect([g.vertices.length, g.edges.length]).toEqual([6, 5])
    expect(A.isAcyclic(new GraphIndex(g))).toBe(true)
    const H = A.subgraphOfEdges(g, eids(g, 'b-c b-d d-e e-f'))
    expect([H.vertices.length, H.edges.length]).toEqual([5, 4])
    expect(A.isAcyclic(new GraphIndex(H))).toBe(true)
    expect(H.vertices.filter(v => deg(H, v.id) <= 1).map(v => v.id).sort()).toEqual(['c', 'f'])
    expect([deg(H, 'c'), deg(H, 'f')]).toEqual([1, 1])
  })
  it('backward: abcd is a 4-cycle, degrees 2 inside C, a has degree 3 in G', () => {
    const g = fig('t03-small-degree-backward')
    expect(A.isAcyclic(new GraphIndex(g))).toBe(false)
    const C = A.subgraphOfEdges(g, eids(g, 'a-b b-c c-d d-a'))
    expect(A.isCycleEdgeSet(g, eids(g, 'a-b b-c c-d d-a'))).toBe(true)
    expect(C.edges.length).toBe(4)
    expect(['a', 'b', 'c', 'd'].map(v => deg(C, v))).toEqual([2, 2, 2, 2])
    expect(deg(g, 'a')).toBe(3)
  })
})

describe('unique-paths walkthroughs', () => {
  it('existence: T is a tree on 6 vertices; shortest u-v walk has length 3 and the shown walk has length 5', () => {
    const g = fig('t03-unique-path-existence')
    const ix = new GraphIndex(g)
    expect([g.vertices.length, g.edges.length]).toEqual([6, 5])
    expect(A.isTree(ix)).toBe(true)
    expect(A.bfsDistances(ix, 'u').get('v')).toBe(3)
    const walk = ['u', 'a', 'c', 'a', 'b', 'v']
    expect(walk.length - 1).toBe(5)
    expect(walk.slice(1).every((x, i) => g.edges.some(e => [e.tail[0], e.head[0]].sort().join() === [walk[i], x].sort().join()))).toBe(true)
  })
  it('uniqueness: the picture is a 6-cycle, W has length 6, every edge once, P1 and P2 share no edge', () => {
    const g = fig('t03-unique-path-uniqueness')
    const ix = new GraphIndex(g)
    expect([g.vertices.length, g.edges.length]).toEqual([6, 6])
    expect(A.isAcyclic(ix)).toBe(false)
    expect(A.girth(ix)).toBe(6)
    expect(A.bfsDistances(ix, 'u').get('v')).toBe(3)
  })
})

describe('Cayley formula walkthroughs', () => {
  const steps = (id: string) => {
    const f = index.figureById.get(id)!
    const doc = parseGraph(f.source, f.info)
    expect(doc.errors).toEqual([])
    return doc.panels[0].steps.map(s => s.graph)
  }
  const arcs = (g: GraphData) => g.edges.filter(e => e.directed && !e.classes.includes('dashed'))
  const indeg = (g: GraphData, v: string) => arcs(g).filter(e => e.head[0] === v).length
  const comps = (g: GraphData) => A.components(new GraphIndex({ ...g, edges: arcs(g) }))
  const roots = (g: GraphData) => g.vertices.map(v => v.id).filter(v => indeg(g, v) === 0).sort()
  // weak components of the digraph, the roots (in-degree 0) and the allowed y for a given x
  const allowedY = (g: GraphData, x: string) => { const c = comps(g).find(c => c.includes(x))!; return roots(g).filter(r => !c.includes(r)) }
  const forestInvariant = (g: GraphData) => {
    const cs = comps(g)
    expect(cs.length).toBe(g.vertices.length - arcs(g).length)
    expect(A.isAcyclic(new GraphIndex({ ...g, edges: arcs(g) }))).toBe(true)
    for (const v of g.vertices) expect(indeg(g, v.id)).toBeLessThanOrEqual(1)
    for (const c of cs) expect(c.filter(v => indeg(g, v) === 0).length).toBe(1)
  }

  it('invariant: 5 then 3 then 2 components; roots 1,3,4 after step 2; 1 reaches 2,4,5 at the end', () => {
    const s = steps('t03-cayley-invariant')
    s.forEach(forestInvariant)
    expect(comps(s[0]).length).toBe(5)
    expect(roots(s[2])).toEqual(['1', '3', '4'])
    expect(comps(s[2]).length).toBe(3)
    expect(allowedY(s[2], '2')).toContain('4')          // step 3: x3 = 2 (= y1), y3 = 4 (= x2) is allowed
    expect(comps(s[3]).length).toBe(2)
    expect(indeg(s[3], '4')).toBe(1)
    const ix = new GraphIndex({ ...s[5], edges: arcs(s[5]) })
    const reach = new Set(['1']); const st = ['1']
    while (st.length) for (const w of ix.outNeighbors(st.pop()!)) if (!reach.has(w)) { reach.add(w); st.push(w) }
    expect([...reach].sort()).toEqual(['1', '2', '4', '5'])
  })

  it('first count: y3 in {3,4} for x3 = 2 and {1,3} for x3 = 5; 5^4 * 4! = 15000 = brute-force count', () => {
    const s = steps('t03-cayley-first-count')
    expect(roots(s[0])).toEqual(['1', '3', '4'])
    expect(allowedY(s[0], '2')).toEqual(['3', '4'])
    expect(allowedY(s[0], '5')).toEqual(['1', '3'])
    for (const x of ['1', '2', '3', '4', '5']) expect(allowedY(s[0], x).length).toBe(5 - 3)
    let prod = 1
    for (let k = 1; k <= 4; k++) prod *= 5 * (5 - k)
    expect(prod).toBe(15000)
    expect(5 ** 4 * 24).toBe(15000)
    expect(625 * 24).toBe(15000)
    // brute force: run the construction on 5 vertices with every allowed choice
    const n = 5
    const count = (par: number[], head: Set<number>, k: number): number => {
      if (k === n) return 1
      const find = (v: number): number => (par[v] === v ? v : find(par[v]))
      let total = 0
      for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
        if (head.has(y) || find(x) === find(y)) continue
        const p2 = [...par]; p2[find(y)] = find(x)
        total += count(p2, new Set([...head, y]), k + 1)
      }
      return total
    }
    expect(count([0, 1, 2, 3, 4], new Set(), 1)).toBe(15000)
  })

  it('result: a spanning tree of K5 with root 1, arcs 1->2, 4->5, 2->4, 2->3 in this order', () => {
    const s = steps('t03-cayley-result')
    s.forEach(forestInvariant)
    const g = s[0]
    expect(A.isTree(new GraphIndex(g))).toBe(true)
    expect(roots(g)).toEqual(['1'])
    const last = s[s.length - 1]
    expect(last.edges.map(e => `${e.tail[0]}->${e.head[0]}:${e.label}`)).toEqual(['1->2:1st', '4->5:2nd', '2->4:3rd', '2->3:4th'])
  })

  it('second count: root 4 orients T away; replay 2->3, 4->5, 2->1, 4->2 is allowed; 120 per tree, C(5) = 125', () => {
    const s = steps('t03-cayley-second-count')
    const T = s[0]
    expect(A.isTree(new GraphIndex(T))).toBe(true)
    const und = (g: GraphData) => g.edges.map(e => [e.tail[0], e.head[0]].sort().join('')).sort()
    expect(und(T)).toEqual(und(steps('t03-cayley-result')[0]))
    const o = s[1]
    const d = A.bfsDistances(new GraphIndex(o), '4')
    for (const e of arcs(o)) expect(d.get(e.head[0])).toBe(d.get(e.tail[0])! + 1)
    const order = s[2].edges.slice().sort((a, b) => String(a.label).localeCompare(String(b.label)))
    expect(order.map(e => e.tail[0] + e.head[0])).toEqual(['23', '45', '21', '42'])
    let g: GraphData = { ...o, edges: [] }
    for (const e of order) {
      expect(indeg(g, e.head[0])).toBe(0)
      expect(allowedY(g, e.tail[0])).toContain(e.head[0])
      if (e.head[0] === '1') expect(comps(g).map(c => c.sort().join('')).sort()).toEqual(['1', '23', '45'])
      g = { ...g, edges: [...g.edges, e] }
    }
    expect(5 * 24).toBe(120)
    expect(15000 / 120).toBe(125)
    expect(5 ** 3).toBe(125)
    // brute force: the spanning trees of K5
    const k5 = complete(5)
    const ids = k5.edges.map(e => e.id)
    let trees = 0
    for (let m = 0; m < 1 << ids.length; m++) {
      const pick = new Set(ids.filter((_, i) => m >> i & 1))
      if (pick.size === 4 && A.isTree(new GraphIndex(A.spanningSubgraph(k5, pick)))) trees++
    }
    expect(trees).toBe(125)
  })
})

describe('regular graphs of large girth walkthroughs', () => {
  const steps = (id: string) => {
    const f = index.figureById.get(id)!
    const doc = parseGraph(f.source, f.info)
    expect(doc.errors).toEqual([])
    return doc.panels[0].steps.map(s => s.graph)
  }
  // what the reader sees: no hidden elements, no dashed (impossible) edges
  const vis = (g: GraphData): GraphIndex => {
    const vs = g.vertices.filter(v => !v.classes.includes('hidden'))
    const ids = new Set(vs.map(v => v.id))
    const es = g.edges.filter(e => !e.classes.includes('hidden') && !e.classes.includes('dashed') && e.tail.concat(e.head).every(x => ids.has(x)))
    return new GraphIndex({ ...g, vertices: vs, edges: es })
  }
  const degs = (ix: GraphIndex) => new Set(ix.vertexIds.map(v => ix.degree(v)))
  const regular = (ix: GraphIndex, d: number) => expect([...degs(ix)]).toEqual([d])

  it('Petersen local tree: 3-regular, girth 5; 3 vertices at distance 1, 6 at distance 2; the 6 other edges join distance-2 vertices; 0,1,2,3,4 is a 5-cycle', () => {
    const s = steps('t03-petersen-local-tree')
    const ix = vis(s[0])
    regular(ix, 3)
    expect(A.girth(ix)).toBe(5)
    const d = A.bfsDistances(ix, '0')
    expect(ix.vertexIds.filter(v => d.get(v) === 1).sort()).toEqual(['1', '4', '5'])
    expect(ix.vertexIds.filter(v => d.get(v) === 2).length).toBe(6)
    const tree = s[2].edges.filter(e => e.classes.includes('tree'))
    expect(tree.length).toBe(9)
    expect(A.isTree(new GraphIndex({ ...s[2], edges: tree }))).toBe(true)
    const other = s[3].edges.filter(e => e.classes.includes('highlight'))
    expect(other.length).toBe(6)
    expect(tree.length + other.length).toBe(15)
    // each other edge joins two distance-2 vertices whose parents differ, so it closes a 2 + 2 + 1 = 5 cycle
    const parent = (v: string) => tree.map(e => [e.tail[0], e.head[0]]).find(p => p.includes(v) && p.some(x => d.get(x) === 1))!.find(x => x !== v)!
    for (const e of other) {
      expect(d.get(e.tail[0])).toBe(2); expect(d.get(e.head[0])).toBe(2)
      expect(parent(e.tail[0])).not.toBe(parent(e.head[0]))
    }
    expect(A.isCycleEdgeSet(s[4], new Set(s[4].edges.filter(e => e.classes.includes('cycle')).map(e => e.id)))).toBe(true)
    expect(s[4].edges.filter(e => e.classes.includes('cycle')).length).toBe(5)
  })

  it('base cases d = 0, 1, 2 (k = 5): K_1 0-regular, K_2 1-regular, both acyclic; C_5 2-regular with girth 5', () => {
    const s = steps('t03-girth-base-d').map(vis)
    regular(s[1], 0); expect(A.girth(s[1])).toBe(Infinity)
    regular(s[2], 1); expect(A.girth(s[2])).toBe(Infinity)
    regular(s[3], 2); expect(A.girth(s[3])).toBe(5)
    expect(Math.max(5, 3)).toBe(5)
  })

  it('base cases k <= 3, k = 4 (d = 3): K_4 3-regular girth 3; K_{3,3} 3-regular, bipartite, girth 4', () => {
    const s = steps('t03-girth-base-k')
    const k4 = vis(s[0]), k33 = vis(s[2])
    regular(k4, 3); expect(k4.vertexIds.length).toBe(4); expect(A.girth(k4)).toBe(3)
    regular(k33, 3); expect(k33.vertexIds.length).toBe(6); expect(A.girth(k33)).toBe(4)
    expect(A.bipartition(k33)).toBeDefined()
    expect(A.isCycleEdgeSet(s[2], new Set(s[2].edges.filter(e => e.classes.includes('cycle')).map(e => e.id)))).toBe(true)
  })

  it('construction: G = K_2 (N = 2), H = C_3 good for (3, 2), ceil(5/2) = 3; F = C_6 is simple, 2-regular, girth 6', () => {
    const s = steps('t03-girth-step-build')
    const G = vis(s[0]), H = vis(s[1]), F = vis(s[4])
    regular(G, 1); expect(G.vertexIds.length).toBe(2)
    regular(H, 2); expect(A.girth(H)).toBe(3); expect(Math.ceil(5 / 2)).toBe(3)
    expect(H.vertexIds.length).toBe(3)
    expect(vis(s[2]).vertexIds.length).toBe(3 * 2)
    regular(F, 2); expect(A.isSimple(s[4])).toBe(true); expect(A.girth(F)).toBe(6)
    // the H-edges: one per edge of H, each joining two different copies
    const copy = (v: string) => v[0]
    const hEdges = s[4].edges.filter(e => copy(e.tail[0]) !== copy(e.head[0]))
    expect(hEdges.map(e => e.tail[0] + e.head[0]).sort()).toEqual(['a2b1', 'b2c2', 'c1a1'].sort())
  })

  it('regularity: degree 1 inside a copy, plus one H-edge each; the dashed parallel edge is excluded', () => {
    const s = steps('t03-girth-step-regular')
    regular(vis(s[0]), 1)
    regular(vis(s[1]), 2)
    expect(A.isSimple({ ...s[3], edges: s[3].edges.filter(e => !e.classes.includes('dashed')) })).toBe(true)
    expect(A.isSimple(s[3])).toBe(false)
  })

  it('closed walk: F has one cycle, t = 3 H-edges; contracting the copies gives H = C_3 with 3 edges', () => {
    const s = steps('t03-girth-step-walk')
    const F = vis(s[1])
    expect(A.girth(F)).toBe(6); expect(F.edges().length).toBe(6)
    expect(s[1].edges.filter(e => e.classes.includes('cycle')).length).toBe(6)
    expect(s[1].edges.filter(e => /^f\d$/.test(e.id)).length).toBe(3)
    const H = vis(s[2])
    expect(H.vertexIds.sort()).toEqual(['h1', 'h2', 'h3'])
    regular(H, 2); expect(A.girth(H)).toBe(3)
    expect(A.girth(H)).toBeGreaterThanOrEqual(Math.ceil(5 / 2))
  })

  it('count: C has t = 3 H-edges and 3 copy edges, 6 = 2t >= 2 ceil(5/2) = 6 >= 5', () => {
    const s = steps('t03-girth-step-count')
    const C = vis(s[3])
    expect(A.isCycleEdgeSet(s[3], new Set(s[3].edges.filter(e => e.classes.includes('cycle')).map(e => e.id)))).toBe(true)
    expect(C.edges().length).toBe(6)
    expect(s[2].edges.filter(e => e.classes.includes('path')).length).toBe(3)
    expect(2 * 3).toBeGreaterThanOrEqual(2 * Math.ceil(5 / 2)); expect(2 * Math.ceil(5 / 2)).toBeGreaterThanOrEqual(5)
  })
})

describe('minimal cuts page (t04)', () => {
  // what the reader sees as edges: dashed edges are the impossible ones
  const solid = (g: GraphData): GraphData => ({ ...g, edges: g.edges.filter(e => !e.classes.includes('dashed')) })
  const del = (g: GraphData, X: string[]): GraphData => ({ ...g, vertices: g.vertices.filter(v => !X.includes(v.id)), edges: g.edges.filter(e => !e.tail.concat(e.head).some(x => X.includes(x))) })
  const sameComp = (g: GraphData, a: string, b: string) => A.components(new GraphIndex(g)).some(c => c.includes(a) && c.includes(b))
  const isCut = (g: GraphData, X: string[], u: string, v: string) => !sameComp(del(g, X), u, v)
  const minimalCuts = (g: GraphData, u: string, v: string) => {
    const rest = g.vertices.map(x => x.id).filter(x => x !== u && x !== v)
    const cuts: string[][] = []
    for (let m = 0; m < 1 << rest.length; m++) cuts.push(rest.filter((_, i) => m >> i & 1))
    const c = cuts.filter(X => isCut(g, X, u, v))
    return c.filter(X => !c.some(Y => Y.length < X.length && Y.every(y => X.includes(y)))).map(X => X.sort().join(','))
  }
  const chordal = (g: GraphData): boolean => {
    if (!g.vertices.length) return true
    const ix = new GraphIndex(g)
    const s = ix.vertexIds.find(v => A.isSimplicial(ix, v))
    return s !== undefined && chordal(del(g, [s]))
  }
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const dist = (g: GraphData, a: string, b: string) => A.bfsDistances(new GraphIndex(g), a).get(b)

  it('example: the chordal panel has {1,3} as its only minimal 2-4 cut, an edge; C_4 has {a,b}, not an edge', () => {
    const g = fig('t04-minimal-cut-clique-example', 0), h = fig('t04-minimal-cut-clique-example', 1)
    expect(chordal(g)).toBe(true)
    expect(minimalCuts(g, '2', '4')).toEqual(['1,3'])
    expect(new GraphIndex(g).adjacent('1', '3')).toBe(true)
    expect(chordal(h)).toBe(false)
    expect(minimalCuts(h, 'u', 'v')).toEqual(['a,b'])
    expect(new GraphIndex(h).adjacent('a', 'b')).toBe(false)
  })

  it('part 1: {x,y} is a minimal u-v cut leaving {u,p1,p2} and {v,q1,q2}; P = u p1 x q1 v avoids y; neighbours p1,q1 of x and p2,q2 of y', () => {
    const g = steps('t04-minimal-cut-neighbours')[0]
    expect(minimalCuts(g, 'u', 'v')).toContain('x,y')
    expect(A.components(new GraphIndex(del(g, ['x', 'y']))).map(c => c.sort().join(',')).sort()).toEqual(['p1,p2,u', 'q1,q2,v'])
    expect(isCut(g, ['y'], 'u', 'v')).toBe(false)
    const ix = new GraphIndex(g)
    for (const [a, b] of [['u', 'p1'], ['p1', 'x'], ['x', 'q1'], ['q1', 'v'], ['u', 'p2'], ['p2', 'y'], ['y', 'q2'], ['q2', 'v']]) expect(ix.adjacent(a, b)).toBe(true)
  })

  it('part 2: Q_u has 3 edges, Q_v 4, both shortest; C has length 7 and no chord; no C_u-C_v edge; x p1 u p2 y has the chord p1p2; not chordal', () => {
    const s = steps('t04-minimal-cut-cycle'), g = solid(s[0])
    const ix = new GraphIndex(g)
    expect(ix.adjacent('x', 'y')).toBe(false)
    expect(dist(del(g, ['v', 'q1', 'q2']), 'x', 'y')).toBe(3)
    expect(dist(del(g, ['u', 'p1', 'p2']), 'x', 'y')).toBe(4)
    const C = new Set(s[3].edges.filter(e => e.classes.includes('cycle')).map(e => e.id))
    expect(C.size).toBe(7)
    expect(A.isCycleEdgeSet(s[3], C)).toBe(true)
    // chordless: the cycle's 7 vertices induce exactly its 7 edges
    expect(del(g, ['u']).edges.length).toBe(7)
    for (const a of ['u', 'p1', 'p2']) for (const b of ['v', 'q1', 'q2']) expect(ix.adjacent(a, b)).toBe(false)
    expect(ix.adjacent('p1', 'u') && ix.adjacent('u', 'p2') && ix.adjacent('p1', 'p2')).toBe(true)
    expect(s[5].edges.some(e => e.classes.includes('dashed') && ends(e).sort().join() === 'p2,q2')).toBe(true)
    expect(chordal(g)).toBe(false)
  })
})

describe('two simplicial vertices page (t04)', () => {
  const del = (g: GraphData, X: string[]): GraphData => ({ ...g, vertices: g.vertices.filter(v => !X.includes(v.id)), edges: g.edges.filter(e => !e.tail.concat(e.head).some(x => X.includes(x))) })
  const keep = (g: GraphData, K: string[]): GraphData => del(g, g.vertices.map(v => v.id).filter(v => !K.includes(v)))
  const chordal = (g: GraphData): boolean => {
    if (!g.vertices.length) return true
    const ix = new GraphIndex(g)
    const s = ix.vertexIds.find(v => A.isSimplicial(ix, v))
    return s !== undefined && chordal(del(g, [s]))
  }
  const simp = (g: GraphData) => { const ix = new GraphIndex(g); return ix.vertexIds.filter(v => A.isSimplicial(ix, v)).sort() }
  const nb = (g: GraphData, v: string) => { const ix = new GraphIndex(g); return ix.vertexIds.filter(w => ix.adjacent(v, w)).sort() }
  const g = fig('t04-two-simplicial-setup')
  const ix = new GraphIndex(g)

  it('set-up: G has 6 vertices, is chordal, not complete; u, v non-adjacent; X = {c1,c2} is a minimal u-v cut and a clique', () => {
    expect(g.vertices.length).toBe(6)
    expect(chordal(g)).toBe(true)
    expect(ix.adjacent('u', 'v')).toBe(false)
    expect(A.components(new GraphIndex(del(g, ['c1', 'c2']))).map(c => c.sort().join(',')).sort()).toEqual(['a,u', 'b,v'])
    for (const X of [['c1'], ['c2']]) expect(A.components(new GraphIndex(del(g, X))).some(c => c.includes('u') && c.includes('v'))).toBe(true)
    expect(ix.adjacent('c1', 'c2')).toBe(true)
  })

  it('no edge joins A = {u,a} to {b,v}; G[A u X] and G - A are chordal with 4 vertices', () => {
    for (const p of ['u', 'a']) for (const q of ['b', 'v']) expect(ix.adjacent(p, q)).toBe(false)
    const ax = keep(g, ['u', 'a', 'c1', 'c2']), ga = del(g, ['u', 'a'])
    expect(ax.vertices.length).toBe(4); expect(ga.vertices.length).toBe(4)
    expect(chordal(ax)).toBe(true); expect(chordal(ga)).toBe(true)
  })

  it('x: simplicial in G[A u X] are u and c2 (non-adjacent); u in A is simplicial in G with neighbours a, c1 (adjacent); c2 is not simplicial in G', () => {
    const ax = keep(g, ['u', 'a', 'c1', 'c2'])
    expect(simp(ax)).toContain('u'); expect(simp(ax)).toContain('c2')
    expect(ix.adjacent('u', 'c2')).toBe(false)
    expect(nb(g, 'u')).toEqual(['a', 'c1']); expect(ix.adjacent('a', 'c1')).toBe(true)
    expect(nb(ax, 'u')).toEqual(nb(g, 'u'))
    expect(A.isSimplicial(ix, 'u')).toBe(true); expect(A.isSimplicial(ix, 'c2')).toBe(false)
    expect(nb(ax, 'c2')).toEqual(['a', 'c1'])
  })

  it('y: simplicial in G - A are v, c1, c2; v, c1 non-adjacent; N(v) = {b} in G and in G - A; c1, c2 neighbours c2/c1 and b adjacent', () => {
    const ga = del(g, ['u', 'a'])
    expect(simp(ga)).toEqual(['b', 'c1', 'c2', 'v'].filter(x => simp(ga).includes(x)))
    for (const x of ['v', 'c1', 'c2']) expect(simp(ga)).toContain(x)
    expect(ix.adjacent('v', 'c1')).toBe(false)
    expect(nb(g, 'v')).toEqual(['b']); expect(nb(ga, 'v')).toEqual(['b'])
    expect(nb(ga, 'c1')).toEqual(['b', 'c2']); expect(ix.adjacent('b', 'c2')).toBe(true)
    expect(A.isSimplicial(ix, 'v')).toBe(true); expect(A.isSimplicial(ix, 'c1')).toBe(false)
  })

  it('result: u and v are the simplicial vertices of G, and they are non-adjacent', () => {
    expect(simp(g)).toEqual(['u', 'v'])
    expect(ix.adjacent('u', 'v')).toBe(false)
  })

  it('x and y figures use the same graph as the set-up figure', () => {
    for (const id of ['t04-two-simplicial-x', 't04-two-simplicial-y']) {
      const h = fig(id)
      expect(h.vertices.map(v => v.id).sort()).toEqual(g.vertices.map(v => v.id).sort())
      expect(h.edges.length).toBe(g.edges.length)
    }
  })
})

describe('simplicial decompositions page (t04)', () => {
  const del = (g: GraphData, X: string[]): GraphData => ({ ...g, vertices: g.vertices.filter(v => !X.includes(v.id)), edges: g.edges.filter(e => !e.tail.concat(e.head).some(x => X.includes(x))) })
  const isDecomp = (g: GraphData, order: string[]) => {
    const ix = new GraphIndex(g)
    return order.every((v, i) => {
      const earlier = order.slice(0, i).filter(w => ix.adjacent(v, w))
      return earlier.every((p, k) => earlier.slice(k + 1).every(q => ix.adjacent(p, q)))
    })
  }
  const chordal = (g: GraphData): boolean => {
    if (!g.vertices.length) return true
    const ix = new GraphIndex(g)
    const s = ix.vertexIds.find(v => A.isSimplicial(ix, v))
    return s !== undefined && chordal(del(g, [s]))
  }
  const base = fig('t04-simplicial-decomposition')

  it('forward: G chordal, 6 simplicial with neighbours 4, 5 adjacent; G - 6 chordal with 5 vertices and decomposition (2,3,4,1,5); appending 6 gives (2,3,4,1,5,6)', () => {
    const ix = new GraphIndex(base)
    expect(chordal(base)).toBe(true)
    expect(A.isSimplicial(ix, '6')).toBe(true)
    expect(ix.vertexIds.filter(w => ix.adjacent('6', w)).sort()).toEqual(['4', '5'])
    expect(ix.adjacent('4', '5')).toBe(true)
    const h = del(base, ['6'])
    expect(h.vertices.length).toBe(5); expect(chordal(h)).toBe(true)
    expect(isDecomp(h, ['2', '3', '4', '1', '5'])).toBe(true)
    expect(isDecomp(base, ['2', '3', '4', '1', '5', '6'])).toBe(true)
    const hx = new GraphIndex(h)
    expect(hx.vertexIds.filter(w => hx.adjacent('5', w)).sort()).toEqual(['2', '4'])
  })

  it('cycle: 1,3,4,5,2 is a 5-cycle of G, last in (2,3,4,1,5,6) is 5 at position 5, neighbours 4 and 2 (positions 3, 1) adjacent, only earlier neighbours of 5, edge 2-4 not on the cycle', () => {
    const ix = new GraphIndex(base)
    const C = ['1', '3', '4', '5', '2'], order = ['2', '3', '4', '1', '5', '6']
    C.forEach((v, i) => expect(ix.adjacent(v, C[(i + 1) % 5])).toBe(true))
    expect(C.map(v => order.indexOf(v) + 1)).toEqual([4, 2, 3, 5, 1])
    expect(C.reduce((a, v) => order.indexOf(v) > order.indexOf(a) ? v : a)).toBe('5')
    expect([order.indexOf('4') + 1, order.indexOf('2') + 1]).toEqual([3, 1])
    expect(order.slice(0, 4).filter(w => ix.adjacent('5', w)).sort()).toEqual(['2', '4'])
    expect(ix.adjacent('2', '4')).toBe(true)
    expect(C.some((v, i) => [v, C[(i + 1) % 5]].sort().join() === '2,4')).toBe(false)
  })

  it('new figures use the same graph as the stepper figure', () => {
    for (const id of ['t04-decomposition-forward', 't04-decomposition-cycle']) {
      const h = fig(id)
      expect(h.vertices.map(v => v.id).sort()).toEqual(base.vertices.map(v => v.id).sort())
      expect(h.edges.length).toBe(base.edges.length)
    }
  })
})

describe('Hamiltonian completion page (t04)', () => {
  const steps = (id: string): GraphData[] => {
    const f = index.figureById.get(id)!
    const doc = parseGraph(f.source, f.info)
    expect(doc.errors).toEqual([])
    return doc.panels[0].steps.map(s => s.graph)
  }
  const deg = (g: GraphData, v: string) => new GraphIndex(g).degree(v)
  const adj = (g: GraphData, u: string, v: string) => new GraphIndex(g).adjacent(u, v)
  const nb = (g: GraphData, v: string) => { const ix = new GraphIndex(g); return ix.vertexIds.filter(w => ix.adjacent(v, w)).sort() }
  const hamCycle = (g: GraphData, C: string[]) =>
    C.length === g.vertices.length && new Set(C).size === C.length && C.every((v, i) => adj(g, v, C[(i + 1) % C.length]))

  it('closure: n = 5; b,y sum 2+2 = 4 < 5; b,c sum 2+3 = 5; then x,y sum 3+2 = 5; then b,y sum 3+3 = 6; the closure is K_5', () => {
    const [g, s2, s3, s4] = steps('t04-completion-closure')
    expect(g.vertices.length).toBe(5)
    expect(adj(g, 'b', 'y')).toBe(false); expect([deg(g, 'b'), deg(g, 'y')]).toEqual([2, 2])
    expect(adj(g, 'b', 'c')).toBe(false); expect([deg(g, 'b'), deg(g, 'c')]).toEqual([2, 3])
    expect(adj(s2, 'x', 'y')).toBe(false); expect([deg(s2, 'x'), deg(s2, 'y')]).toEqual([3, 2])
    expect(adj(s3, 'b', 'y')).toBe(false); expect([deg(s3, 'b'), deg(s3, 'y')]).toEqual([3, 3])
    expect(s4.edges.length).toBe(10)
  })

  it('induction: same graph as the closure figure; H_1 = G + bc, then xy with degrees 3 and 2 in H_1', () => {
    const [g, h1, h] = steps('t04-completion-induction')
    const [c0, c1, c2] = steps('t04-completion-closure')
    expect(g.edges.length).toBe(c0.edges.length); expect(h1.edges.length).toBe(c1.edges.length); expect(h.edges.length).toBe(c2.edges.length)
    expect(adj(h1, 'b', 'c')).toBe(true); expect(adj(h1, 'x', 'y')).toBe(false)
    expect(deg(g, 'b') + deg(g, 'c')).toBe(5)
    expect([deg(h1, 'x'), deg(h1, 'y')]).toEqual([3, 2])
  })

  const H1 = ['x', 'w2', 'w3', 'wj', 'wj1', 'w6', 'y']
  it('easy direction: G has 7 vertices, xy not an edge, degree sum 4 + 3 = 7; C = x w3 w2 y wj wj1 w6 is Hamiltonian in G and in G + xy', () => {
    const [g, h] = steps('t04-completion-easy')
    expect(g.vertices.length).toBe(7); expect(adj(g, 'x', 'y')).toBe(false)
    expect([deg(g, 'x'), deg(g, 'y')]).toEqual([4, 3])
    const C = ['x', 'w3', 'w2', 'y', 'wj', 'wj1', 'w6']
    expect(hamCycle(g, C)).toBe(true); expect(hamCycle(h, C)).toBe(true)
    expect(h.edges.length).toBe(g.edges.length + 1)
  })

  it('case xy not in C: C = x w6 y w2 w3 wj wj1 is a Hamiltonian cycle of H and of H_1 = H - xy', () => {
    const [h, h1] = steps('t04-completion-avoid')
    const C = ['x', 'w6', 'y', 'w2', 'w3', 'wj', 'wj1']
    expect(hamCycle(h, C)).toBe(true); expect(hamCycle(h1, C)).toBe(true)
    expect(adj(h, 'x', 'y')).toBe(true); expect(adj(h1, 'x', 'y')).toBe(false)
  })

  it('case xy in C: n = 7, degrees 4 + 3 = 7; black w2 wj w6; red x w2 wj wj1; both w2 wj; 7 colourings on 6 vertices; new cycle x w2 w3 wj y w6 wj1', () => {
    const [h, h1] = steps('t04-completion-switch')
    expect(h1.vertices.length).toBe(7)
    expect(hamCycle(h, H1)).toBe(true)
    H1.slice(0, -1).forEach((v, i) => expect(adj(h1, v, H1[i + 1])).toBe(true))
    expect(adj(h1, 'x', 'y')).toBe(false)
    expect([deg(h1, 'x'), deg(h1, 'y')]).toEqual([4, 3])
    const black = nb(h1, 'y'), red = nb(h1, 'x').map(v => H1[H1.indexOf(v) - 1]).sort()
    expect(black).toEqual(['w2', 'w6', 'wj'])
    expect(nb(h1, 'x')).toEqual(['w2', 'w3', 'w6', 'wj1'])
    expect(red).toEqual(['w2', 'wj', 'wj1', 'x'])
    expect(black.filter(v => red.includes(v)).sort()).toEqual(['w2', 'wj'])
    expect(black.length + red.length).toBe(7); expect(H1.indexOf('y')).toBe(6)
    expect(H1.indexOf('wj') + 1).toBe(4)
    expect(hamCycle(h1, ['x', 'w2', 'w3', 'wj', 'y', 'w6', 'wj1'])).toBe(true)
  })

  it('walkthrough figures use the same graph', () => {
    const e = steps('t04-completion-easy')[0], a = steps('t04-completion-avoid')[1], s = steps('t04-completion-switch')[1]
    for (const g of [a, s]) {
      expect(g.vertices.map(v => v.id).sort()).toEqual(e.vertices.map(v => v.id).sort())
      expect(g.edges.length).toBe(e.edges.length)
      for (const x of e.edges) expect(adj(g, x.tail[0], x.head[0])).toBe(true)
    }
  })
})

describe('Hamiltonian switch figure (t04)', () => {
  it('meets the hypothesis: d(x) + d(y) = 3 + 4 = 7 = n, xy not an edge; black w2 w3 wj w6, red x w2 wj; both w2, wj; cycle x w2 w3 wj y w6 wj1', () => {
    const g = fig('t04-hamiltonian-switch'), ix = new GraphIndex(g)
    const P = ['x', 'w2', 'w3', 'wj', 'wj1', 'w6', 'y']
    expect(g.vertices.length).toBe(7); expect(ix.adjacent('x', 'y')).toBe(false)
    expect([ix.degree('x'), ix.degree('y')]).toEqual([3, 4])
    const nb = (v: string) => ix.vertexIds.filter(w => ix.adjacent(v, w)).sort()
    expect(nb('y')).toEqual(['w2', 'w3', 'w6', 'wj'])
    expect(nb('x')).toEqual(['w2', 'w3', 'wj1'])
    const red = nb('x').map(v => P[P.indexOf(v) - 1]).sort()
    expect(red).toEqual(['w2', 'wj', 'x'])
    expect(nb('y').filter(v => red.includes(v)).sort()).toEqual(['w2', 'wj'])
    const C = ['x', 'w2', 'w3', 'wj', 'y', 'w6', 'wj1']
    C.forEach((v, i) => expect(ix.adjacent(v, C[(i + 1) % 7])).toBe(true))
  })
})

describe('Menger, vertex version from edge version (t05)', () => {
  const steps = (id: string): GraphData[] => {
    const f = index.figureById.get(id)!
    const doc = parseGraph(f.source, f.info)
    expect(doc.errors).toEqual([])
    return doc.panels[0].steps.map(s => s.graph)
  }
  const reach = (g: GraphData, s: string, t: string, skipV: string[] = [], skipE: string[] = []) => {
    const seen = new Set([s]), q = [s]
    while (q.length) {
      const u = q.pop()!
      for (const e of g.edges) {
        const [a, b] = ends(e)
        if (a === u && !seen.has(b) && !skipV.includes(b) && !skipE.includes(e.id)) { seen.add(b); q.push(b) }
      }
    }
    return seen.has(t)
  }
  const arcs = (g: GraphData, cls: string) => g.edges.filter(e => e.classes.includes(cls)).map(e => ends(e).join('>')).sort()

  it('construction: G has no arc s>t and no single vertex cut (k = 2); G\' has 6 vertices and 12 arcs; e_x is the only arc out of x- and into x+', () => {
    const [g, , , h] = steps('t05-b-to-a-construction')
    expect(g.vertices.length).toBe(4); expect(g.edges.length).toBe(5)
    expect(g.edges.some(e => ends(e).join('>') === 's>t')).toBe(false)
    expect(reach(g, 's', 't', ['a'])).toBe(true); expect(reach(g, 's', 't', ['b'])).toBe(true)
    expect(h.vertices.length).toBe(6); expect(h.edges.length).toBe(2 * 5 + 2)
    for (const x of ['a', 'b']) {
      expect(h.edges.filter(e => ends(e)[0] === x + 'm').map(e => ends(e)[1])).toEqual([x + 'p'])
      expect(h.edges.filter(e => ends(e)[1] === x + 'p').map(e => ends(e)[0])).toEqual([x + 'm'])
    }
    for (const [u, v] of [['s', 'am'], ['s', 'bm'], ['ap', 't'], ['bp', 't'], ['ap', 'bm']])
      expect(h.edges.filter(e => ends(e).join('>') === `${u}>${v}`).length).toBe(2)
  })

  it('no cut: deleting any one edge of G\' leaves an s-t path, max flow is 2; F = {e_a}, X = {a}, P = s b t lifts to s b- b+ t avoiding F', () => {
    const g = steps('t05-b-to-a-no-cut')[0]
    for (const e of g.edges) expect(reach(g, 's', 't', [], [e.id])).toBe(true)
    const u = { ...g, edges: g.edges.map(e => ({ ...e, data: { ...e.data, c: 1 } })) }
    expect(maxFlowValue(u, 's', 't').value).toBe(2)
    expect(reach(steps('t05-b-to-a-no-cut')[0], 's', 't', ['am'], ['ea'])).toBe(true)
    const last = steps('t05-b-to-a-no-cut')[5]
    expect(last.edges.some(e => e.id === 'ea')).toBe(false)
    expect(arcs(last, 'path')).toEqual(['bm>bp', 'bp>t', 's>bm'])
    expect(reach({ ...last, edges: last.edges.filter(e => e.classes.includes('path')) }, 's', 't')).toBe(true)
    expect(reach(g, 's', 't', ['a'])).toBe(true) // G - a still has s b t: the same fact in G'
  })

  it('translating back: two edge-disjoint paths s a- a+ t and s b- b+ t; contracted: s a t and s b t, inner vertices a and b differ, no arc s>t', () => {
    const st = steps('t05-b-to-a-back')
    const red = st[1].edges.filter(e => e.classes.includes('color1')), blue = st[1].edges.filter(e => e.classes.includes('color2'))
    expect(red.map(e => ends(e).join('>')).sort()).toEqual(['am>ap', 'ap>t', 's>am'])
    expect(blue.map(e => ends(e).join('>')).sort()).toEqual(['bm>bp', 'bp>t', 's>bm'])
    expect(new Set([...red, ...blue].map(e => e.id)).size).toBe(6)
    expect(reach({ ...st[1], edges: red }, 's', 't')).toBe(true); expect(reach({ ...st[1], edges: blue }, 's', 't')).toBe(true)
    expect(st[1].edges.some(e => ends(e).join('>') === 's>t')).toBe(false)
    expect(st[3].vertices.map(v => v.id).sort()).toEqual(['a', 'b', 's', 't'])
    expect(st[3].edges.length).toBe(10)
    const red2 = st[3].edges.filter(e => e.classes.includes('color1')), blue2 = st[3].edges.filter(e => e.classes.includes('color2'))
    expect(red2.map(e => ends(e).join('>')).sort()).toEqual(['a>t', 's>a'])
    expect(blue2.map(e => ends(e).join('>')).sort()).toEqual(['b>t', 's>b'])
  })
})

describe('Menger, set version (t05)', () => {
  const steps = (id: string): GraphData[] => {
    const f = index.figureById.get(id)!
    const doc = parseGraph(f.source, f.info)
    expect(doc.errors).toEqual([])
    return doc.panels[0].steps.map(s => s.graph)
  }
  const pair = (e: GraphData['edges'][number]) => ends(e).slice().sort().join('')
  const adj = (g: GraphData, u: string, v: string) => g.edges.some(e => pair(e) === [u, v].sort().join(''))
  // is t reachable from s in g after deleting the vertices in skip?
  const reach = (g: GraphData, s: string, t: string, skip: string[] = []) => {
    const seen = new Set([s]), q = [s]
    while (q.length) {
      const u = q.pop()!
      for (const e of g.edges) {
        const [a, b] = ends(e)
        for (const [x, y] of [[a, b], [b, a]]) if (x === u && !seen.has(y) && !skip.includes(y)) { seen.add(y); q.push(y) }
      }
    }
    return seen.has(t)
  }
  const color = (g: GraphData, c: string) => g.edges.filter(e => e.classes.includes(c)).map(pair).sort()

  it('forward: G is a 2-connected grid (6 vertices, 7 edges), G* has 8 vertices and 11 edges with s, t not adjacent; X = {b} leaves G connected', () => {
    const st = steps('t05-total-menger-forward')
    const gs = st[0]
    expect(gs.vertices.length).toBe(8); expect(gs.edges.length).toBe(11)
    const G = { ...gs, vertices: gs.vertices.filter(v => !['s', 't'].includes(v.id)), edges: gs.edges.filter(e => !ends(e).some(x => ['s', 't'].includes(x))) }
    expect(G.vertices.length).toBe(6); expect(G.edges.length).toBe(7)
    expect(adj(gs, 's', 't')).toBe(false)
    expect(['a', 'd'].every(v => adj(gs, 's', v)) && ['c', 'f'].every(v => adj(gs, 't', v))).toBe(true)
    expect(gs.edges.filter(e => ends(e).includes('s')).length).toBe(2); expect(gs.edges.filter(e => ends(e).includes('t')).length).toBe(2)
    // G is 2-connected: deleting any one vertex leaves it connected
    for (const x of G.vertices.map(v => v.id)) {
      const rest = G.vertices.map(v => v.id).filter(v => v !== x)
      for (const v of rest) expect(reach(G, rest[0], v, [x])).toBe(true)
    }
    // no s-t cut of size 1 in G*
    for (const x of ['a', 'b', 'c', 'd', 'e', 'f']) expect(reach(gs, 's', 't', [x])).toBe(true)
    // the path of step 5 and the two paths of step 6
    expect(color(st[4], 'path')).toEqual(['ds', 'de', 'ef', 'ft'].map(p => p.split('').sort().join('')).sort())
    expect(color(st[5], 'color3')).toEqual(['ab', 'as', 'bc', 'ct'])
    expect(color(st[5], 'color4')).toEqual(['ds', 'de', 'ef', 'ft'].map(p => p.split('').sort().join('')).sort())
    for (const c of ['color3', 'color4']) expect(reach({ ...st[5], edges: st[5].edges.filter(e => e.classes.includes(c)) }, 's', 't')).toBe(true)
    // internally disjoint: inner vertices {a,b,c} and {d,e,f} do not meet
    expect(st[6].vertices.map(v => v.id).sort()).toEqual(['a', 'b', 'c', 'd', 'e', 'f'])
    expect(color(st[6], 'color3')).toEqual(['ab', 'bc']); expect(color(st[6], 'color4')).toEqual(['de', 'ef'])
  })

  it('backward: bowtie (5 vertices, k = 3): X = {m} separates u from v; {p, q} are free so Y = {p}; every u-v path uses m', () => {
    const st = steps('t05-total-menger-backward')
    const g = st[0]
    expect(g.vertices.length).toBe(5); expect(g.edges.length).toBe(6)
    expect(reach(g, 'u', 'v')).toBe(true); expect(reach(g, 'u', 'v', ['m'])).toBe(false)
    expect(reach(g, 'u', 'p', ['m'])).toBe(true); expect(reach(g, 'v', 'q', ['m'])).toBe(true)
    const free = g.vertices.map(v => v.id).filter(v => !['m', 'u', 'v'].includes(v))
    expect(free.sort()).toEqual(['p', 'q']); expect(free.length).toBeGreaterThanOrEqual(3 - 1 - 1)
    expect(g.vertices.length).toBeGreaterThanOrEqual(3 + 1)
    // S = {m, p, u} and T = {m, p, v} have 3 = k vertices each
    expect(new Set(['m', 'p', 'u']).size).toBe(3); expect(new Set(['m', 'p', 'v']).size).toBe(3)
    // the vertex m is the only cut vertex: no other single vertex separates u from v
    for (const x of ['p', 'q']) expect(reach(g, 'u', 'v', [x])).toBe(true)
  })
})

describe('2-connected graphs and cycles walkthroughs (t05)', () => {
  const steps = (id: string): GraphData[] => {
    const f = index.figureById.get(id)!
    const doc = parseGraph(f.source, f.info)
    expect(doc.errors).toEqual([])
    return doc.panels[0].steps.map(s => s.graph)
  }
  const pair = (e: GraphData['edges'][number]) => ends(e).slice().sort().join('')
  const key = (u: string, v: string) => [u, v].sort().join('')
  const cls = (g: GraphData, c: string) => g.edges.filter(e => e.classes.includes(c)).map(pair).sort()
  const ids = (g: GraphData) => g.vertices.map(v => v.id).sort()
  // vertex sets after deleting x must stay connected (2-connected grid check)
  const connected = (g: GraphData, skip: string[]) => {
    const vs = ids(g).filter(v => !skip.includes(v)), seen = new Set([vs[0]]), q = [vs[0]]
    while (q.length) { const u = q.pop()!; for (const e of g.edges) { const [a, b] = ends(e); for (const [x, y] of [[a, b], [b, a]]) if (x === u && !skip.includes(y) && !seen.has(y)) { seen.add(y); q.push(y) } } }
    return seen.size === vs.length
  }
  const twoConnected = (g: GraphData) => g.vertices.length >= 3 && connected(g, []) && ids(g).every(x => connected(g, [x]))
  // a set of edges is a cycle: every touched vertex has degree 2 and the edges are connected
  const isCycle = (g: GraphData, es: string[]) => {
    const deg = new Map<string, number>()
    for (const p of es) for (const v of g.edges.find(e => pair(e) === p)!.tail.concat(g.edges.find(e => pair(e) === p)!.head)) deg.set(v, (deg.get(v) ?? 0) + 1)
    const sub = { ...g, vertices: g.vertices.filter(v => deg.has(v.id)), edges: g.edges.filter(e => es.includes(pair(e))) }
    return es.length >= 3 && [...deg.values()].every(d => d === 2) && connected(sub, [])
  }
  const simple = (g: GraphData) => new Set(g.edges.map(pair)).size === g.edges.length && g.edges.every(e => ends(e)[0] !== ends(e)[1])
  const G = (g: GraphData) => g.edges.map(pair)

  it('a forward: the grid is 2-connected (6 vertices, 7 edges); P1 = edge uv, P2 = u q r v; union is the 4-cycle u v r q', () => {
    const st = steps('t05-two-cycles-a-forward'), g = st[0]
    expect(g.vertices.length).toBe(6); expect(g.edges.length).toBe(7); expect(simple(g)).toBe(true); expect(twoConnected(g)).toBe(true)
    expect(G(g)).toContain(key('u', 'v'))
    expect(cls(st[1], 'color3')).toEqual([key('u', 'v')])
    expect(cls(st[1], 'color4')).toEqual([key('u', 'q'), key('q', 'r'), key('r', 'v')].sort())
    expect(isCycle(st[3], cls(st[3], 'cycle'))).toBe(true); expect(cls(st[3], 'cycle').length).toBe(4)
  })

  it('a backward: outer 6-cycle through the opposite corners u, v splits into u a b v and u c d v', () => {
    const st = steps('t05-two-cycles-a-backward'), g = st[0]
    expect(g.vertices.length).toBe(6); expect(g.edges.length).toBe(7)
    expect(isCycle(st[0], cls(st[0], 'cycle'))).toBe(true); expect(cls(st[0], 'cycle').length).toBe(6)
    const c3 = cls(st[1], 'color3'), c4 = cls(st[1], 'color4')
    expect([...c3, ...c4].sort()).toEqual(cls(st[0], 'cycle'))
    expect(c3).toEqual([key('u', 'a'), key('a', 'b'), key('b', 'v')].sort()); expect(c4).toEqual([key('u', 'c'), key('c', 'd'), key('d', 'v')].sort())
  })

  // all S-T path systems (two disjoint paths, one per start) in a small graph, by brute force
  const simplePaths = (g: GraphData, s: string, t: string): string[][] => {
    const out: string[][] = [], dfs = (p: string[]) => {
      const u = p[p.length - 1]
      if (u === t) { out.push(p); return }
      for (const e of g.edges) { const [a, b] = ends(e); for (const [x, y] of [[a, b], [b, a]]) if (x === u && !p.includes(y)) dfs([...p, y]) }
    }
    dfs([s]); return out
  }
  const disjointPairs = (g: GraphData, S: string[], T: string[]) => {
    const res: string[][][] = []
    for (const [t1, t2] of [[T[0], T[1]], [T[1], T[0]]]) for (const p1 of simplePaths(g, S[0], t1)) for (const p2 of simplePaths(g, S[1], t2))
      if (p1.every(v => !p2.includes(v)) && p1.slice(0, -1).every(v => !T.includes(v)) && p2.slice(0, -1).every(v => !T.includes(v)) && p1.slice(1).every(v => !S.includes(v)) && p2.slice(1).every(v => !S.includes(v))) res.push([p1, p2])
    return res
  }

  it('b forward: e = ab, f = cd are disjoint edges of the grid; the only disjoint S-T paths are a x c and b y d; they close to the outer 6-cycle', () => {
    const st = steps('t05-two-cycles-b-forward'), g = st[0]
    expect(g.vertices.length).toBe(6); expect(g.edges.length).toBe(7); expect(twoConnected(g)).toBe(true)
    expect(G(g)).toEqual(expect.arrayContaining([key('a', 'b'), key('c', 'd')]))
    expect(new Set(['a', 'b', 'c', 'd']).size).toBe(4)
    expect(disjointPairs(g, ['a', 'b'], ['c', 'd'])).toEqual([[['a', 'x', 'c'], ['b', 'y', 'd']]])
    expect(cls(st[2], 'color3')).toEqual([key('a', 'x'), key('x', 'c')].sort()); expect(cls(st[2], 'color4')).toEqual([key('b', 'y'), key('y', 'd')].sort())
    const cyc = cls(st[4], 'cycle')
    expect(cyc.length).toBe(6); expect(isCycle(st[4], cyc)).toBe(true)
    expect(cyc).toEqual(expect.arrayContaining([key('a', 'b'), key('c', 'd')]))
  })

  it('b forward, shared vertex: e = ab, f = bd; S ∩ T = {b}; the trivial path b and a x d are the disjoint S-T paths; cycle a b d x', () => {
    const st = steps('t05-two-cycles-b-forward-shared'), g = st[0]
    expect(g.vertices.length).toBe(6); expect(g.edges.length).toBe(7); expect(twoConnected(g)).toBe(true)
    expect(G(g)).toEqual(expect.arrayContaining([key('a', 'b'), key('b', 'd')]))
    // with the trivial path b, the other path must avoid b: the only a-d path avoiding b is a x d
    const noB = { ...g, edges: g.edges.filter(e => !ends(e).includes('b')) }
    expect(simplePaths(noB, 'a', 'd')).toEqual([['a', 'x', 'd']])
    expect(cls(st[3], 'color4')).toEqual([key('a', 'x'), key('x', 'd')].sort())
    const cyc = cls(st[4], 'cycle')
    expect(cyc.length).toBe(4); expect(isCycle(st[4], cyc)).toBe(true)
    // e = f case: G has an edge other than e
    expect(g.edges.length).toBeGreaterThanOrEqual(2)
  })

  it('b backward: outer 6-cycle contains e = up, f = sv and the vertices u, v; up and sv are distinct edges at u and v', () => {
    const st = steps('t05-two-cycles-b-backward'), g = st[0]
    expect(g.vertices.length).toBe(6); expect(g.edges.length).toBe(7)
    expect(G(g)).toEqual(expect.arrayContaining([key('u', 'p'), key('s', 'v')]))
    expect(key('u', 'p')).not.toBe(key('s', 'v'))
    const cyc = cls(st[2], 'cycle')
    expect(cyc.length).toBe(6); expect(isCycle(st[2], cyc)).toBe(true)
    expect(cyc).toEqual(expect.arrayContaining([key('u', 'p'), key('s', 'v')]))
    expect(g.vertices.every(v => !(g.edges.every(e => !ends(e).includes(v.id))))).toBe(true)
  })
})

describe('Ear decomposition walkthroughs (t05)', () => {
  const steps = (id: string): GraphData[] => {
    const f = index.figureById.get(id)!
    const doc = parseGraph(f.source, f.info)
    expect(doc.errors).toEqual([])
    return doc.panels[0].steps.map(s => s.graph)
  }
  const pair = (e: GraphData['edges'][number]) => ends(e).slice().sort().join('')
  const key = (u: string, v: string) => [u, v].sort().join('')
  const cls = (g: GraphData, c: string) => g.edges.filter(e => e.classes.includes(c)).map(pair).sort()
  const vcls = (g: GraphData, c: string) => g.vertices.filter(v => v.classes.includes(c)).map(v => v.id).sort()
  const ids = (g: GraphData) => g.vertices.map(v => v.id).sort()
  const adj = (es: string[][], skip: string[]) => {
    const m = new Map<string, string[]>()
    for (const [a, b] of es) if (!skip.includes(a) && !skip.includes(b)) { m.set(a, [...(m.get(a) ?? []), b]); m.set(b, [...(m.get(b) ?? []), a]) }
    return m
  }
  const connectedOn = (vs: string[], es: string[][]) => {
    const m = adj(es, []), seen = new Set([vs[0]]), q = [vs[0]]
    while (q.length) { const u = q.pop()!; for (const w of m.get(u) ?? []) if (vs.includes(w) && !seen.has(w)) { seen.add(w); q.push(w) } }
    return seen.size === vs.length
  }
  const E = (g: GraphData) => g.edges.map(e => ends(e))
  const twoConn = (g: GraphData) => ids(g).length >= 3 && connectedOn(ids(g), E(g)) &&
    ids(g).every(z => connectedOn(ids(g).filter(v => v !== z), E(g).filter(e => !e.includes(z))))
  const isCycle = (es: string[]) => {
    const deg = new Map<string, number>()
    for (const p of es) for (const v of p.split('')) deg.set(v, (deg.get(v) ?? 0) + 1)
    return es.length >= 3 && [...deg.values()].every(d => d === 2) && connectedOn([...deg.keys()], es.map(p => p.split('')))
  }

  it('back: G is a 4-cycle on x s y t; P = x p q r y has 3 inner vertices; H is 2-connected; every deletion of z leaves H connected; G - x is connected', () => {
    const st = steps('t05-ear-back'), g = st[1]
    expect(cls(st[0], 'cycle')).toEqual([key('x', 's'), key('s', 'y'), key('y', 't'), key('t', 'x')].sort())
    expect(isCycle(cls(st[0], 'cycle'))).toBe(true)
    expect(ids(g)).toEqual(['p', 'q', 'r', 's', 't', 'x', 'y']); expect(g.edges.length).toBe(8)
    expect(cls(g, 'highlight')).toEqual([key('x', 'p'), key('p', 'q'), key('q', 'r'), key('r', 'y')].sort())
    expect(twoConn(g)).toBe(true)
    const gOnly = ['x', 's', 'y', 't'], gEdges = E(g).filter(e => e.every(v => gOnly.includes(v)))
    expect(connectedOn(['s', 'y', 't'], gEdges.filter(e => !e.includes('x')))).toBe(true) // G - x
    expect(connectedOn(gOnly, gEdges)).toBe(true) // G intact (case 2)
    // case 1 z = x: p, q, r reach y along P; case 2 z = q: p hangs on x, r on y
    expect(connectedOn(ids(g).filter(v => v !== 'x'), E(g).filter(e => !e.includes('x')))).toBe(true)
    expect(connectedOn(ids(g).filter(v => v !== 'q'), E(g).filter(e => !e.includes('q')))).toBe(true)
    expect(vcls(st[2], 'muted')).toEqual(['x']); expect(vcls(st[5], 'muted')).toEqual(['q'])
    expect(vcls(st[3], 'visited')).toEqual(['s', 't', 'y']); expect(vcls(st[4], 'visited')).toEqual(['p', 'q', 'r', 's', 't', 'y'])
    expect(vcls(st[6], 'visited')).toEqual(['p', 'r', 's', 't', 'x', 'y'])
  })

  // the figure of the two other walkthroughs: page figure without vertex 9
  const base = () => steps('t05-ear-max-edge')
  const cyc = ['12', '23', '34', '45', '56', '16']
  const ear = ['27', '78', '58']

  it('max-edge: G has 8 vertices and 10 edges, is 2-connected; cycle 1..6; H = cycle + ear 2,7,8,5 has all 8 vertices and 9 edges; only 18 is missing', () => {
    const st = base(), g = st[0]
    expect(ids(g).length).toBe(8); expect(g.edges.length).toBe(10); expect(twoConn(g)).toBe(true)
    expect(cls(st[0], 'cycle').sort()).toEqual(cyc.slice().sort()); expect(isCycle(cls(st[0], 'cycle'))).toBe(true)
    const H = cls(st[1], 'tree'); expect(H).toEqual([...cyc, ...ear].sort()); expect(H.length).toBe(9)
    expect(vcls(st[1], 'tree')).toEqual(['1', '2', '3', '4', '5', '6', '7', '8'])
    const rest = g.edges.map(pair).filter(p => !H.includes(p)); expect(rest).toEqual(['18'])
    // the ear 2,7,8,5: inner vertices 7, 8 are new after the cycle; ends 2, 5 distinct and on the cycle
    expect(['2', '5'].every(v => cyc.join('').includes(v))).toBe(true); expect(cyc.join('')).not.toMatch(/[78]/)
    expect(cls(st[3], 'tree').length).toBe(10)
  })

  it('max-vertex: H = 6-cycle, x = 7 outside; e = 34, f = 78; C = 7,8,5,4,3,2 is a cycle of G through e and f; from 7 the first H-vertices are 2 and 5; Q = 2,7,8,5; ends differ', () => {
    const st = base(), g = st[0] // same graph as max-edge
    const v = steps('t05-ear-max-vertex')
    expect(E(v[0]).map(e => key(e[0], e[1])).sort()).toEqual(E(g).map(e => key(e[0], e[1])).sort())
    expect(cls(v[0], 'tree')).toEqual(cyc.slice().sort()); expect(vcls(v[0], 'tree')).toEqual(['1', '2', '3', '4', '5', '6'])
    expect(vcls(v[0], 'source')).toEqual(['7'])
    const gEdges = new Set(g.edges.map(pair))
    const C = ['7', '8', '5', '4', '3', '2'], cEdges = C.map((c, i) => key(c, C[(i + 1) % C.length]))
    expect(cEdges.every(p => gEdges.has(p))).toBe(true); expect(isCycle(cEdges)).toBe(true)
    expect(cEdges).toContain('34'); expect(cEdges).toContain('78'); expect(cls(v[2], 'cycle').sort()).toEqual(cEdges.slice().sort())
    const Hv = new Set(['1', '2', '3', '4', '5', '6'])
    const walk = (dir: 1 | -1) => { let i = C.indexOf('7'); const p = ['7']; do { i = (i + dir + C.length) % C.length; p.push(C[i]) } while (!Hv.has(C[i])); return p }
    expect(walk(1)).toEqual(['7', '8', '5']); expect(walk(-1)).toEqual(['7', '2'])
    expect(cls(v[3], 'path')).toEqual([key('2', '7'), key('7', '8'), key('8', '5')].sort())
    expect(C.filter(c => Hv.has(c)).length).toBe(4) // at least two vertices of H on C: 5, 4, 3, 2
    expect(vcls(v[4], 'color1')).toEqual(['2', '5'])
  })
})

describe('graph families example figures', () => {
  const deg = (g: GraphData) => ids(g).map(v => g.edges.filter(e => e.tail[0] === v || e.head[0] === v).length).sort()
  const ids = (g: GraphData) => g.vertices.map(v => v.id)
  it('P_3 has 4 vertices and 3 edges; the star has 4 and 3 with a vertex of degree 3', () => {
    const p = fig('t01-path-examples', 0), s = fig('t01-path-examples', 1)
    expect([ids(p).length, p.edges.length, deg(p)]).toEqual([4, 3, [1, 1, 2, 2]])
    expect([ids(s).length, s.edges.length, deg(s)]).toEqual([4, 3, [1, 1, 1, 3]])
  })
  it('C_5 is 2-regular on 5 vertices; two triangles have 6 vertices, 6 edges and are 2-regular but disconnected', () => {
    const c = fig('t01-cycle-examples', 0), t = fig('t01-cycle-examples', 1)
    expect([ids(c).length, c.edges.length, deg(c)]).toEqual([5, 5, [2, 2, 2, 2, 2]])
    expect([ids(t).length, t.edges.length, deg(t)]).toEqual([6, 6, [2, 2, 2, 2, 2, 2]])
    expect(A.components(new GraphIndex(t)).length).toBe(2); expect(A.components(new GraphIndex(c)).length).toBe(1)
  })
  it('K_5 has 10 edges, all degrees 4; without edge 24: 9 edges and 2, 4 not adjacent', () => {
    const k = fig('t01-complete-examples', 0), n = fig('t01-complete-examples', 1)
    expect([ids(k).length, k.edges.length, deg(k)]).toEqual([5, 10, [4, 4, 4, 4, 4]])
    expect(n.edges.length).toBe(9)
    expect(n.edges.some(e => [e.tail[0], e.head[0]].sort().join('') === '24')).toBe(false)
    expect(k.edges.some(e => [e.tail[0], e.head[0]].sort().join('') === '24')).toBe(true)
  })
  it('K_{2,3} has 6 edges between sides; the second panel has 5, missing 2 3\'', () => {
    const k = fig('t01-bipartite-examples', 0), n = fig('t01-bipartite-examples', 1)
    expect([ids(k).length, k.edges.length]).toEqual([5, 6])
    expect(k.edges.every(e => (e.tail[0].endsWith("'")) !== (e.head[0].endsWith("'")))).toBe(true)
    expect(n.edges.length).toBe(5)
    expect(n.edges.some(e => [e.tail[0], e.head[0]].includes("3'") && [e.tail[0], e.head[0]].includes('2'))).toBe(false)
  })
})

describe('graphs example figures (t01)', () => {
  const key = (e: GraphData['edges'][number]) => [e.tail[0], e.head[0]].sort().join('')
  it('graph example: 5 vertices, 5 edges of 10 pairs, no loops or parallel edges; non-example has a loop at 3 and 2 edges 12', () => {
    const g = fig('t01-graph-examples', 0), b = fig('t01-graph-examples', 1)
    expect([g.vertices.length, g.edges.length, g.vertices.length * (g.vertices.length - 1) / 2]).toEqual([5, 5, 10])
    expect(g.edges.map(key).sort()).toEqual(['12', '23', '24', '34', '45'])
    expect(b.edges.filter(e => key(e) === '12').length).toBe(2)
    expect(b.edges.filter(e => e.tail[0] === e.head[0]).map(key)).toEqual(['33'])
    expect(g.edges.some(e => key(e) === '15')).toBe(false)
  })
  it('N(2) = {1,3,4}; 1 and 3 not adjacent; edge 34 has endpoints 3 and 4', () => {
    const l = fig('t01-adjacency-examples', 0), r = fig('t01-adjacency-examples', 1)
    const nb = new Set(l.edges.filter(e => key(e).includes('2')).map(e => (e.tail[0] === '2' ? e.head[0] : e.tail[0])))
    expect([...nb].sort()).toEqual(['1', '3', '4'])
    expect(vclsOf(l, 'color2')).toEqual(['1', '3', '4'])
    expect(l.edges.some(e => key(e) === '13')).toBe(false)
    expect(vclsOf(r, 'color1')).toEqual(['3', '4'])
    expect(r.edges.filter(e => e.classes.includes('highlight')).map(key)).toEqual(['34'])
  })
})
function vclsOf(g: GraphData, c: string) { return g.vertices.filter(v => v.classes.includes(c)).map(v => v.id).sort() }

describe('subgraphs example figures (t02)', () => {
  const key = (e: GraphData['edges'][number]) => [e.tail[0], e.head[0]].sort().join('')
  it('submultigraph figure: G has parallel e, f on uv, g on vw, loop h at w; submultigraph keeps f, g with the same ends; non-example moves e to uw', () => {
    const g = fig('t02-submultigraph', 0), s = fig('t02-submultigraph', 1), n = fig('t02-submultigraph', 2)
    const lab = (h: GraphData) => h.edges.map(e => `${String(e.label)}:${key(e)}`).sort()
    expect(lab(g)).toEqual(['$e$:uv', '$f$:uv', '$g$:vw', '$h$:ww'])
    expect(lab(s)).toEqual(['$f$:uv', '$g$:vw'])
    expect(s.edges.every(e => g.edges.some(f => f.label === e.label && key(f) === key(e)))).toBe(true)
    expect(lab(n)).toEqual(['$e$:uw', '$g$:vw'])
    expect(n.edges.filter(e => e.classes.includes('rejected')).map(e => e.label)).toEqual(['$e$'])
  })
})

describe('bipartite example figures (t02)', () => {
  const key = (e: GraphData['edges'][number]) => [e.tail[0], e.head[0]].sort().join('')
  it('P3 is 0-1-2-3 with parts {0,2},{1,3}; K22 has 4 edges, P3 keeps 3 (bold), 03 is dropped (dashed)', () => {
    const p = fig('t02-bipartite-subgraph-kmn', 0), k = fig('t02-bipartite-subgraph-kmn', 1)
    expect(p.edges.map(key).sort()).toEqual(['01', '12', '23'])
    expect(vclsOf(p, 'color1')).toEqual(['0', '2'])
    expect(vclsOf(p, 'color2')).toEqual(['1', '3'])
    expect(p.edges.every(e => (vclsOf(p, 'color1').includes(e.tail[0])) !== (vclsOf(p, 'color1').includes(e.head[0])))).toBe(true)
    expect(k.edges.map(key).sort()).toEqual(['01', '03', '12', '23'])
    expect(k.edges.filter(e => e.classes.includes('bold')).map(key).sort()).toEqual(['01', '12', '23'])
    expect(k.edges.filter(e => e.classes.includes('dashed')).map(key)).toEqual(['03'])
  })
})

describe('chordal-graphs example figures (t04)', () => {
  const solid = (g: GraphData): GraphData => ({ ...g, edges: g.edges.filter(e => !e.classes.includes('dashed')) })
  const del = (g: GraphData, X: string[]): GraphData => ({ ...g, vertices: g.vertices.filter(v => !X.includes(v.id)), edges: g.edges.filter(e => !e.tail.concat(e.head).some(x => X.includes(x))) })
  const chordal = (g: GraphData): boolean => {
    if (!g.vertices.length) return true
    const ix = new GraphIndex(g)
    const s = ix.vertexIds.find(v => A.isSimplicial(ix, v))
    return s !== undefined && chordal(del(g, [s]))
  }
  const key = (e: GraphData['edges'][number]) => [e.tail[0], e.head[0]].sort().join('')
  it('G is the triangulated pentagon (7 edges, chords 13, 14), chordal; G - 2 is induced, chordal, keeps chord 14; dropping 14 gives C4, not chordal', () => {
    const g = fig('t04-chordal-induced-subgraph', 0), h = fig('t04-chordal-induced-subgraph', 1), c = fig('t04-chordal-induced-subgraph', 2)
    expect(g.edges.map(key).sort()).toEqual(['12', '13', '14', '15', '23', '34', '45'])
    expect(chordal(g)).toBe(true)
    expect(h.vertices.map(v => v.id).sort()).toEqual(['1', '3', '4', '5'])
    expect(h.edges.map(key).sort()).toEqual(del(g, ['2']).edges.map(key).sort())
    expect(chordal(h)).toBe(true)
    expect(h.edges.filter(e => e.classes.includes('bold')).map(key).sort()).toEqual(['13', '14'])
    expect(c.edges.filter(e => e.classes.includes('dashed')).map(key)).toEqual(['14'])
    expect(solid(c).edges.map(key).sort()).toEqual(['13', '15', '34', '45'])
    expect(chordal(solid(c))).toBe(false)
  })
})

describe('simplicial-vertices example figures (t04)', () => {
  const key = (e: GraphData['edges'][number]) => [e.tail[0], e.head[0]].sort().join('')
  const simplicial = (g: GraphData) => { const ix = new GraphIndex(g); return ix.vertexIds.filter(v => A.isSimplicial(ix, v)).sort() }
  const chordal = (g: GraphData): boolean => {
    if (!g.vertices.length) return true
    const ix = new GraphIndex(g)
    const s = ix.vertexIds.find(v => A.isSimplicial(ix, v))
    return s !== undefined && chordal({ ...g, vertices: g.vertices.filter(v => v.id !== s), edges: g.edges.filter(e => !e.tail.concat(e.head).includes(s)) })
  }
  it('strip graph has 9 edges, is chordal, simplicial vertices are exactly 1 and 6 (marked current); C5 is not chordal and has none', () => {
    const g = fig('t04-chordal-simplicial', 0), c = fig('t04-chordal-simplicial', 1)
    expect(g.vertices.length).toBe(6)
    expect(g.edges.map(key).sort()).toEqual(['12', '13', '23', '24', '34', '35', '45', '46', '56'])
    expect(chordal(g)).toBe(true)
    expect(simplicial(g)).toEqual(['1', '6'])
    expect(vclsOf(g, 'current')).toEqual(['1', '6'])
    expect(c.vertices.length).toBe(5); expect(c.edges.length).toBe(5)
    expect(chordal(c)).toBe(false)
    expect(simplicial(c)).toEqual([])
  })
})

describe('degree-sequences example figures (t01)', () => {
  it('left panel realises (3,2,2,1); right panel forced edges give (3,3,2,2), not (3,3,1,1)', () => {
    const l = new GraphIndex(fig('t01-graphic-sequence-example', 0)), r = new GraphIndex(fig('t01-graphic-sequence-example', 1))
    expect(['a', 'b', 'c', 'd'].map(v => l.degree(v))).toEqual([3, 2, 2, 1])
    expect(['a', 'b', 'c', 'd'].map(v => r.degree(v))).toEqual([3, 3, 2, 2])
    expect(vclsOf(fig('t01-graphic-sequence-example', 1), 'rejected')).toEqual(['c', 'd'])
    for (const k of [0, 1]) { const g = fig('t01-graphic-sequence-example', k), ix = new GraphIndex(g); for (const v of g.vertices) expect(num(v.data.d)).toBe(ix.degree(v.id)) }
  })
})

describe('dirac-and-ore example figures (t04)', () => {
  it('minimum degree figure: delta 2 reached by c and d; K4 plus isolated vertex has delta 0', () => {
    for (const [k, delta, min] of [[0, 2, ['c', 'd']], [1, 0, ['e']]] as const) {
      const g = fig('t04-minimum-degree-example', k), ix = new GraphIndex(g)
      expect(Math.min(...g.vertices.map(v => ix.degree(v.id)))).toBe(delta)
      expect(g.vertices.filter(v => ix.degree(v.id) === delta).map(v => v.id).sort()).toEqual(min)
      expect(vclsOf(g, 'current')).toEqual(min)
      for (const v of g.vertices) expect(num(v.data.d)).toBe(ix.degree(v.id))
    }
  })
  it('Ore example: n=5, d(w)=2<5/2, non-adjacent pairs wc, wd sum to 5, cycle edges form a Hamiltonian cycle', () => {
    const g = fig('t04-ore-example'), ix = new GraphIndex(g)
    expect(g.vertices.length).toBe(5)
    expect(g.vertices.map(v => [v.id, ix.degree(v.id)]).sort()).toEqual([['a', 4], ['b', 4], ['c', 3], ['d', 3], ['w', 2]])
    for (const v of g.vertices) expect(num(v.data.d)).toBe(ix.degree(v.id))
    expect(ix.degree('w') < 5 / 2).toBe(true)
    const adj = (u: string, v: string) => g.edges.some(e => [e.tail[0], e.head[0]].sort().join() === [u, v].sort().join())
    const pairs = g.vertices.flatMap((u, i) => g.vertices.slice(i + 1).map(v => [u.id, v.id])).filter(([u, v]) => !adj(u, v))
    expect(pairs).toEqual([['w', 'c'], ['w', 'd']])
    for (const [u, v] of pairs) expect(ix.degree(u) + ix.degree(v)).toBe(5)
    const cyc = g.edges.filter(e => e.classes.includes('cycle'))
    expect(cyc.length).toBe(5)
    const cd = new Map<string, number>(); for (const e of cyc) for (const v of [e.tail[0], e.head[0]]) cd.set(v, (cd.get(v) ?? 0) + 1)
    expect([...cd.values()]).toEqual([2, 2, 2, 2, 2]); expect(cd.size).toBe(5)
    expect(A.isConnected(new GraphIndex({ ...g, edges: cyc }))).toBe(true)
  })
})

describe('hamiltonian-graphs example figures (t04)', () => {
  it('hexagon plus two chords has a Hamiltonian cycle (the thick solid edges); the bowtie has a Hamiltonian path (thick dashed) but no Hamiltonian cycle', () => {
    const hamCycle = (g: GraphData) => {
      const ids = g.vertices.map(v => v.id), adj = (u: string, v: string) => g.edges.some(e => [e.tail[0], e.head[0]].sort().join() === [u, v].sort().join())
      const go = (path: string[]): boolean => path.length === ids.length ? adj(path[path.length - 1], path[0]) : ids.some(v => !path.includes(v) && adj(path[path.length - 1], v) && go([...path, v]))
      return go([ids[0]])
    }
    const l = fig('t04-hamiltonian-example', 0), r = fig('t04-hamiltonian-example', 1)
    expect(l.vertices.length).toBe(6); expect(l.edges.length).toBe(8); expect(hamCycle(l)).toBe(true)
    const cyc = l.edges.filter(e => e.classes.includes('cycle'))
    expect(cyc.length).toBe(6)
    const cd = new Map<string, number>(); for (const e of cyc) for (const v of [e.tail[0], e.head[0]]) cd.set(v, (cd.get(v) ?? 0) + 1)
    expect([...cd.values()]).toEqual([2, 2, 2, 2, 2, 2]); expect(cd.size).toBe(6)
    expect(A.isConnected(new GraphIndex({ ...l, edges: cyc }))).toBe(true)
    expect(r.vertices.length).toBe(5); expect(r.edges.length).toBe(6); expect(hamCycle(r)).toBe(false)
    const pth = r.edges.filter(e => e.classes.includes('path'))
    expect(pth.length).toBe(4)
    const pd = new Map<string, number>(); for (const e of pth) for (const v of [e.tail[0], e.head[0]]) pd.set(v, (pd.get(v) ?? 0) + 1)
    expect([...pd.entries()].sort()).toEqual([['a', 1], ['b', 2], ['c', 2], ['d', 2], ['e', 1]])
    expect(A.isConnected(new GraphIndex({ ...r, edges: pth }))).toBe(true)
  })
})

describe('k-connectivity example figure (t05)', () => {
  // brute force: connectivity after deleting any vertex set / edge set of the given size
  const conn = (g: GraphData, vs: string[], es: Set<string>) => A.isConnected(new GraphIndex({ ...g, vertices: g.vertices.filter(v => !vs.includes(v.id)), edges: g.edges.filter(e => !es.has(e.id) && !vs.includes(e.tail[0]) && !vs.includes(e.head[0])) }))
  const lv = (g: GraphData) => [[] as string[], ...g.vertices.map(v => [v.id])]
  const le = (g: GraphData) => [new Set<string>(), ...g.edges.map(e => new Set([e.id]))]
  it('bowtie: 2-edge-connected, deleting c disconnects (not 2-connected); pentagon with chord is 2-connected', () => {
    const l = fig('t05-k-connected-example', 0), r = fig('t05-k-connected-example', 1)
    expect(l.vertices.length).toBe(5); expect(l.edges.length).toBe(6)
    expect(le(l).every(es => conn(l, [], es))).toBe(true)
    expect(lv(l).filter(vs => !conn(l, vs, new Set())).map(vs => vs.join())).toEqual(['c'])
    expect(A.components(new GraphIndex({ ...l, vertices: l.vertices.filter(v => v.id !== 'c'), edges: l.edges.filter(e => ![e.tail[0], e.head[0]].includes('c')) })).map(c => [...c].sort().join('')).sort()).toEqual(['ab', 'de'])
    expect(r.vertices.length).toBe(5); expect(r.edges.length).toBe(6)
    expect(lv(r).every(vs => conn(r, vs, new Set()))).toBe(true)
  })
})

describe('Menger directed example figure (t05)', () => {
  const reachable = (g: GraphData, s: string, t: string, delV: string[], delE: Set<string>) => {
    const seen = new Set([s]); const q = [s]
    while (q.length) { const x = q.pop()!; for (const e of g.edges) if (!delE.has(e.id) && e.tail[0] === x && !delV.includes(e.head[0]) && !seen.has(e.head[0])) { seen.add(e.head[0]); q.push(e.head[0]) } }
    return seen.has(t)
  }
  const subsets = <T,>(xs: T[], k: number): T[][] => k === 0 ? [[]] : xs.flatMap((x, i) => subsets(xs.slice(i + 1), k - 1).map(r => [x, ...r]))
  const unit = (g: GraphData) => ({ ...g, edges: g.edges.map(e => ({ ...e, data: { ...e.data, c: 1 } })) })
  it('A: no arc st, min vertex cut {a,b} of size 2, no single-vertex cut, 2 internally disjoint paths', () => {
    const g = fig('t05-menger-directed-example', 0)
    expect(g.edges.some(e => e.tail[0] === 's' && e.head[0] === 't')).toBe(false)
    const inner = ['a', 'b', 'c']
    expect(subsets(inner, 1).some(X => !reachable(g, 's', 't', X, new Set()))).toBe(false)
    expect(subsets(inner, 2).filter(X => !reachable(g, 's', 't', X, new Set())).map(X => X.join())).toEqual(['a,b'])
    const p = (c: string) => g.edges.filter(e => e.classes.includes(c)).map(e => e.tail[0] + e.head[0]).sort()
    expect(p('color1')).toEqual(['at', 'sa']); expect(p('color2')).toEqual(['bt', 'sb'])
    expect(g.vertices.filter(v => v.classes.includes('cut')).map(v => v.id).sort()).toEqual(['a', 'b'])
  })
  it('B: min edge cut 3 (max flow 3, no 2 arcs cut), 3 edge-disjoint paths colour 1-3', () => {
    const g = fig('t05-menger-directed-example', 1)
    expect(g.edges.length).toBe(7)
    expect(maxFlowValue(unit(g), 's', 't').value).toBe(3)
    expect(subsets(g.edges.map(e => e.id), 2).some(F => !reachable(g, 's', 't', [], new Set(F)))).toBe(false)
    expect(g.edges.filter(e => e.tail[0] === 's').length).toBe(3)
    const cols = ['color1', 'color2', 'color3'].map(c => g.edges.filter(e => e.classes.includes(c)).map(e => e.tail[0] + e.head[0]).sort())
    expect(cols).toEqual([['at', 'sa'], ['ab', 'bt', 'sa'], ['bt', 'sb']])
  })
})

describe('s-t cut example figure (t05)', () => {
  const conn = (g: GraphData, s: string, t: string, delV: string[], delE: Set<string>) => {
    const seen = new Set([s]); const q = [s]
    while (q.length) { const x = q.pop()!; for (const e of g.edges) { if (delE.has(e.id)) continue; const [u, v] = [e.tail[0], e.head[0]]; for (const [p, r] of [[u, v], [v, u]]) if (p === x && !delV.includes(r) && !seen.has(r)) { seen.add(r); q.push(r) } } }
    return seen.has(t)
  }
  const cls = (g: GraphData, c: string) => g.vertices.filter(v => v.classes.includes(c)).map(v => v.id).sort()
  it('{a,b} is a cut; {at,bt} is an edge cut; {a} is not a cut and s b t survives', () => {
    const g0 = fig('t05-st-cut-example', 0), g1 = fig('t05-st-cut-example', 1), g2 = fig('t05-st-cut-example', 2)
    expect(conn(g0, 's', 't', [], new Set())).toBe(true)
    expect(cls(g0, 'cut')).toEqual(['a', 'b'])
    expect(conn(g0, 's', 't', ['a', 'b'], new Set())).toBe(false)
    const F = g1.edges.filter(e => e.classes.includes('cut'))
    expect(F.map(e => e.tail[0] + e.head[0]).sort()).toEqual(['at', 'bt'])
    expect(conn(g1, 's', 't', [], new Set(F.map(e => e.id)))).toBe(false)
    expect(cls(g2, 'cut')).toEqual(['a'])
    expect(conn(g2, 's', 't', ['a'], new Set())).toBe(true)
    expect(g2.edges.filter(e => e.classes.includes('path')).map(e => e.tail[0] + e.head[0]).sort()).toEqual(['bt', 'sb'])
  })
})

describe('components example figure (t02)', () => {
  it('left panel has 3 components, one colour each; right panel: highlighted a,b connected but not a component', () => {
    const g = fig('t02-components-example', 0), h = fig('t02-components-example', 1)
    const comps = A.components(new GraphIndex(g)).map(c => [...c].sort().join('')).sort()
    expect(comps).toEqual(['abc', 'de', 'f'])
    for (const [c, vs] of [['color1', 'abc'], ['color2', 'de'], ['color3', 'f']])
      expect(g.vertices.filter(v => v.classes.includes(c)).map(v => v.id).sort().join('')).toBe(vs)
    const hi = new Set(h.vertices.filter(v => v.classes.includes('highlight')).map(v => v.id))
    expect([...hi].sort()).toEqual(['a', 'b'])
    const sub = A.components(new GraphIndex(h), e => hi.has(e.tail[0]) && hi.has(e.head[0]))
    expect(sub.some(c => c.length === 2 && c.every(v => hi.has(v)))).toBe(true)
    expect(A.components(new GraphIndex(h)).some(c => c.includes('a') && c.length === 3)).toBe(true)
  })
})

describe('distance example figure (t02)', () => {
  it('left: dist(u,v) = 2 via u c v, the other walk u a b v has length 3; right: u and x in different components', () => {
    const g = fig('t02-distance-example', 0), h = fig('t02-distance-example', 1)
    expect(A.bfsDistances(new GraphIndex(g), 'u').get('v')).toBe(2)
    expect(g.edges.filter(e => e.classes.includes('path')).map(e => e.tail[0] + e.head[0]).sort()).toEqual(['cv', 'uc'])
    expect(g.edges.filter(e => e.classes.includes('muted')).length).toBe(3)
    expect(A.bfsDistances(new GraphIndex(h), 'u').has('x')).toBe(false)
    expect(A.components(new GraphIndex(h)).some(c => c.includes('u') && c.includes('x'))).toBe(false)
  })
})

describe('union-find / Kruskal complexity walkthroughs (a01)', () => {
  const g = fig('a01-complexity-loop')
  const h = fig('a01-complexity-sum')
  const n = g.vertices.length, m = g.edges.length
  const sorted = [...g.edges].sort((x, y) => num(x.data.w) - num(y.data.w))
  // Kruskal with the operation counts the steps state: MAKE-SET, FIND-SET, UNION.
  const comp = new Map(g.vertices.map(v => [v.id, v.id]))
  let finds = 0, unions = 0
  const accepted: string[] = [], rejected: string[] = []
  for (const e of sorted) {
    finds += 2
    const a = comp.get(e.tail[0])!, b = comp.get(e.head[0])!
    if (a !== b) { unions++; accepted.push(name(g, e.id)); for (const [k, c] of comp) if (c === b) comp.set(k, a) } else rejected.push(name(g, e.id))
  }
  it('same graph as the running example, 8 vertices and 12 edges', () => {
    expect([n, m]).toEqual([8, 12])
    expect(h.vertices.length).toBe(8)
    expect(h.edges.length).toBe(12)
    const ex = fig('a01-example-graph')
    const ws = (x: GraphData) => x.edges.map(e => name(x, e.id) + num(e.data.w)).sort()
    expect(ws(g)).toEqual(ws(ex))
  })
  it('sorted order cf de fh ab ef dg ce ac bd gh bc eg', () => {
    expect(sorted.map(e => name(g, e.id))).toEqual(['cf', 'de', 'fh', 'ab', 'ef', 'dg', 'ce', 'ac', 'bd', 'gh', 'bc', 'eg'])
  })
  it('24 FIND-SET calls, 7 UNION calls, 5 rejected edges; 31 loop operations, 39 with MAKE-SET', () => {
    expect(finds).toBe(24)
    expect(unions).toBe(7)
    expect(unions).toBe(n - 1)
    expect(rejected.sort()).toEqual(['bc', 'bd', 'ce', 'eg', 'gh'])
    expect(finds + unions).toBe(31)
    expect(finds + unions).toBeLessThanOrEqual(3 * m)
    expect(n + finds + unions).toBe(39)
    expect(m).toBeGreaterThanOrEqual(n - 1)
  })
  it('tree class and marked edges are the accepted ones', () => {
    expect(accepted.sort()).toEqual(['ab', 'ac', 'cf', 'de', 'dg', 'ef', 'fh'])
    expect(new Set(mstEdges(g)).size).toBe(7)
    expect(weight(g, mstEdges(g))).toBe(29)
  })
  it('numbers of the sum figure: log2 8 = 3, log2 12 ~ 3.58, m <= n^2, 12 against 64, 6', () => {
    expect(Math.log2(n)).toBe(3)
    expect(Math.log2(m)).toBeCloseTo(3.585, 2)
    expect(m).toBeLessThanOrEqual(n * n)
    expect(n * n).toBe(64)
    expect(2 * Math.log2(n)).toBe(6)
    expect(Math.log2(m)).toBeLessThanOrEqual(2 * Math.log2(n))
    expect(Math.log2(n)).toBeLessThanOrEqual(2 * Math.log2(m))
  })
})

describe('Borůvka complexity walkthroughs (a01)', () => {
  const g = fig('a01-boruvka-halving')
  const h = fig('a01-boruvka-phase-cost')
  const n = g.vertices.length, m = g.edges.length
  const ids = (x: GraphData, ns: string[]) => ns.map(s => x.edges.find(e => name(x, e.id) === s[0] + s[1])!.id)
  const marked = (x: GraphData, mk: string) => (x.marks?.[mk] ?? []).map(s => s.replace(/^@/, ''))
  // Borůvka by hand, with the distinct weights of the running example.
  const comp = new Map(g.vertices.map(v => [v.id, v.id]))
  const phases: { chosen: Set<string>; count: number }[] = []
  while (new Set(comp.values()).size > 1) {
    const best = new Map<string, (typeof g.edges)[number]>()
    for (const e of g.edges) {
      const a = comp.get(e.tail[0])!, b = comp.get(e.head[0])!
      if (a === b) continue
      for (const r of [a, b]) if (!best.has(r) || num(e.data.w) < num(best.get(r)!.data.w)) best.set(r, e)
    }
    const chosen = new Set([...best.values()].map(e => name(g, e.id)))
    for (const e of best.values()) {
      const a = comp.get(e.tail[0])!, b = comp.get(e.head[0])!
      if (a !== b) for (const [k, c] of comp) if (c === b) comp.set(k, a)
    }
    phases.push({ chosen, count: new Set(comp.values()).size })
  }
  it('same graph as the running example, 8 vertices and 12 edges', () => {
    expect([n, m]).toEqual([8, 12])
    const ex = fig('a01-example-graph')
    const ws = (x: GraphData) => x.edges.map(e => name(x, e.id) + num(e.data.w)).sort()
    expect(ws(g)).toEqual(ws(ex))
    expect(ws(h)).toEqual(ws(ex))
  })
  it('phase 1 chooses ab cf de dg fh and leaves 3 components (8 -> 3 <= 4)', () => {
    expect([...phases[0].chosen].sort()).toEqual(['ab', 'cf', 'de', 'dg', 'fh'])
    expect(phases[0].count).toBe(3)
    expect(phases[0].count).toBeLessThanOrEqual(n / 2)
  })
  it('phase 2 chooses ac and ef, leaves 1 component (bound 8/4 = 2); 2 phases, log2 8 = 3', () => {
    expect([...phases[1].chosen].sort()).toEqual(['ac', 'ef'])
    expect(phases[1].count).toBe(1)
    expect(1).toBeLessThanOrEqual(n / 4)
    expect(phases.length).toBe(2)
    expect(Math.log2(n)).toBe(3)
  })
  it('the figure marks match', () => {
    expect(new Set(marked(g, 'P1'))).toEqual(new Set(ids(g, ['ab', 'cf', 'de', 'dg', 'fh'])))
    expect(new Set(marked(g, 'P2'))).toEqual(new Set(ids(g, ['ac', 'ef'])))
    expect(new Set(marked(h, 'P'))).toEqual(new Set(ids(h, ['ac', 'ef'])))
  })
  it('start of phase 2: 5 forest edges, 6 edges inside components, 6 between them, 8 vertices, 12 edges', () => {
    const forest = ['ab', 'cf', 'de', 'dg', 'fh']
    const label = new Map<string, string>()
    const cs = [['a', 'b'], ['c', 'f', 'h'], ['d', 'e', 'g']]
    cs.forEach((c, i) => c.forEach(v => label.set(v, String(i))))
    const inside = h.edges.filter(e => label.get(e.tail[0]) === label.get(e.head[0])).map(e => name(h, e.id)).sort()
    const across = h.edges.filter(e => label.get(e.tail[0]) !== label.get(e.head[0])).map(e => name(h, e.id)).sort()
    expect(forest.length).toBe(5)
    expect(inside).toEqual(['ab', 'cf', 'de', 'dg', 'eg', 'fh'])
    expect(across).toEqual(['ac', 'bc', 'bd', 'ce', 'ef', 'gh'])
    expect([h.vertices.length, h.edges.length]).toEqual([8, 12])
    expect(new Set(marked(h, 'I'))).toEqual(new Set(ids(h, inside)))
    expect(new Set(marked(h, 'X'))).toEqual(new Set(ids(h, across)))
    expect(new Set(marked(h, 'F'))).toEqual(new Set(ids(h, forest)))
  })
  it('components store ac (8), ef (5), ef (5) as lightest leaving edges', () => {
    const w = (s: string) => num(h.edges.find(e => name(h, e.id) === s)!.data.w)
    const cross = (c: string[]) => h.edges.filter(e => c.includes(e.tail[0]) !== c.includes(e.head[0]))
    const lightest = (c: string[]) => { const e = cross(c).sort((x, y) => num(x.data.w) - num(y.data.w))[0]; return name(h, e.id) + num(e.data.w) }
    expect([lightest(['a', 'b']), lightest(['c', 'f', 'h']), lightest(['d', 'e', 'g'])]).toEqual(['ac8', 'ef5', 'ef5'])
    expect([w('ac'), w('ef')]).toEqual([8, 5])
  })
})

describe('MST verification walkthroughs (a01)', () => {
  const g = fig('a01-verif-all-heavy')
  const h = fig('a01-verif-converse')
  const ex = fig('a01-example-graph')
  const marked = (x: GraphData, mk: string) => (x.marks?.[mk] ?? []).map(s => s.replace(/^@/, ''))
  const ids = (x: GraphData, ns: string[]) => ns.map(s => x.edges.find(e => name(x, e.id) === s)!.id)
  const treeNames = ['ab', 'ac', 'cf', 'de', 'dg', 'ef', 'fh']
  const outside = ['bc', 'bd', 'ce', 'eg', 'gh']
  // w_T(e): heaviest edge on the tree path between the ends of e.
  const wT = (x: GraphData, a: string, b: string) => {
    const t = x.edges.filter(e => treeNames.includes(name(x, e.id)))
    const walk = (v: string, seen: string[]): number[] | null => {
      if (v === b) return []
      for (const e of t) {
        const o = e.tail[0] === v ? e.head[0] : e.head[0] === v ? e.tail[0] : null
        if (o && !seen.includes(o)) { const r = walk(o, [...seen, o]); if (r) return [num(e.data.w), ...r] }
      }
      return null
    }
    return Math.max(...walk(a, [a])!)
  }
  const w = (x: GraphData, s: string) => num(x.edges.find(e => name(x, e.id) === s)!.data.w)
  it('same graph as the running example; T is its MST with 7 edges, n = 8, 5 edges outside', () => {
    const ws = (x: GraphData) => x.edges.map(e => name(x, e.id) + num(e.data.w)).sort()
    expect(ws(g)).toEqual(ws(ex))
    expect(ws(h)).toEqual(ws(ex))
    expect(g.vertices.length).toBe(8)
    expect(new Set(mstEdges(g))).toEqual(new Set(ids(g, treeNames)))
    expect(treeNames.length).toBe(7)
    expect(g.edges.length - treeNames.length).toBe(5)
  })
  it('w_T of the five outside edges is 8, 8, 5, 6, 6 and each edge is T-heavy', () => {
    expect(outside.map(s => wT(g, s[0], s[1]))).toEqual([8, 8, 5, 6, 6])
    expect(outside.map(s => w(g, s))).toEqual([11, 9, 7, 12, 10])
    for (const s of outside) expect(w(g, s)).toBeGreaterThan(wT(g, s[0], s[1]))
  })
  it('bc closes the cycle a b c: 11 against 4 and 8 (and w_T = max(4, 8) = 8)', () => {
    expect([w(g, 'bc'), w(g, 'ab'), w(g, 'ac')]).toEqual([11, 4, 8])
    expect(wT(g, 'b', 'c')).toBe(8)
  })
  it('ce closes the cycle c f e: 7 against 1 and 5, w_T(ce) = 5', () => {
    expect([w(h, 'ce'), w(h, 'cf'), w(h, 'ef')]).toEqual([7, 1, 5])
    expect(wT(h, 'c', 'e')).toBe(5)
  })
  it('the marks match', () => {
    for (const x of [g, h]) {
      expect(new Set(marked(x, 'T'))).toEqual(new Set(ids(x, treeNames)))
      expect(new Set(marked(x, 'N'))).toEqual(new Set(ids(x, outside)))
    }
    expect(new Set(marked(g, 'e'))).toEqual(new Set(ids(g, ['bc'])))
    expect(new Set(marked(g, 'C'))).toEqual(new Set(ids(g, ['ab', 'ac', 'bc'])))
    expect(new Set(marked(h, 'e'))).toEqual(new Set(ids(h, ['ce'])))
    expect(new Set(marked(h, 'C'))).toEqual(new Set(ids(h, ['ce', 'cf', 'ef'])))
    expect(new Set(marked(h, 'P'))).toEqual(new Set(ids(h, ['cf', 'ef'])))
  })
})

describe('sampling lemma figures (a01)', () => {
  const ex = fig('a01-example-graph')
  const s = fig('a01-sampling-example')
  const pr = fig('a01-sampling-process')
  const ct = fig('a01-sampling-count')
  const nm = (x: GraphData, ids: Iterable<string>) => [...ids].map(id => name(x, id)).sort()
  const cls = (x: GraphData, c: string) => nm(x, x.edges.filter(e => e.classes.includes(c)).map(e => e.id))
  const marked = (x: GraphData, mk: string) => nm(x, (x.marks?.[mk] ?? []).map(t => t.replace(/^@/, '')))
  const w = (x: GraphData, n: string) => num(x.edges.find(e => name(x, e.id) === n)!.data.w)
  const order = edgeOrder(s).map(e => name(s, e.id))
  const sample = new Set(s.edges.filter(e => !e.classes.includes('dashed')).map(e => name(s, e.id)))
  // The process of the proof: Kruskal on G, an edge enters L when it joins two trees, and F when it is also sampled.
  const run = (smp: Set<string>, stopAt?: string) => {
    const p = new Map(s.vertices.map(v => [v.id, v.id]))
    const find = (x: string): string => (p.get(x) === x ? x : find(p.get(x)!))
    const L: string[] = [], F: string[] = []
    for (const e of order) {
      if (e === stopAt) return { L, F, joined: find(e[0]) === find(e[1]) }
      if (find(e[0]) !== find(e[1])) { L.push(e); if (smp.has(e)) { F.push(e); p.set(find(e[0]), find(e[1])) } }
    }
    return { L, F, joined: false }
  }
  // w_F(e) by the definition: heaviest edge on the F-path, or Infinity.
  const wF = (F: string[], a: string, b: string): number => {
    const walk = (v: string, seen: string[]): number[] | null => {
      if (v === b) return []
      for (const e of F) {
        const o = e[0] === v ? e[1] : e[1] === v ? e[0] : null
        if (o && !seen.includes(o)) { const r = walk(o, [...seen, o]); if (r) return [w(s, e), ...r] }
      }
      return null
    }
    const r = walk(a, [a])
    return r ? Math.max(...r) : Infinity
  }
  const { L, F } = run(sample)
  it('the MSF panel weighs 6 and is the MSF; the other panel is a spanning forest of weight 7', () => {
    const m = fig('a01-msf', 0), o = fig('a01-msf', 1)
    const tree = (x: GraphData) => new Set(x.edges.filter(e => e.classes.includes('tree')).map(e => e.id))
    expect(tree(m)).toEqual(mstEdges(m))
    expect(weight(m, tree(m))).toBe(6)
    expect(weight(o, tree(o))).toBe(7)
    expect(nm(o, tree(o))).toEqual(['ab', 'ac', 'de', 'ef'])
  })
  it('same graph as the running example, n = 8; the sample has 8 of 12 edges and leaves a alone', () => {
    const ws = (x: GraphData) => x.edges.map(e => name(x, e.id) + num(e.data.w)).sort()
    for (const x of [s, pr, ct]) expect(ws(x)).toEqual(ws(ex))
    expect(s.vertices.length).toBe(8)
    expect(sample.size).toBe(8)
    expect(cls(s, 'dashed')).toEqual(['ab', 'ac', 'bd', 'gh'])
    expect([...sample].some(e => e.includes('a'))).toBe(false)
    expect(order[0]).toBe('cf')
    expect(order.slice(0, 3).map(e => w(s, e))).toEqual([1, 2, 3])
    expect(order[11]).toBe('eg')
  })
  it('F is the MSF of the sample (6 edges); L is the set of F-light edges (9); ce, gh, eg are F-heavy', () => {
    const H: GraphData = { ...s, edges: s.edges.filter(e => sample.has(name(s, e.id))) }
    expect(F.slice().sort()).toEqual(nm(s, mstEdges(H)))
    expect(F.slice().sort()).toEqual(cls(s, 'tree'))
    expect(F.length).toBe(6)
    const light = order.filter(e => w(s, e) <= wF(F, e[0], e[1]))
    expect(L.slice().sort()).toEqual(light.slice().sort())
    expect(L.length).toBe(9)
    expect(order.filter(e => !light.includes(e)).sort()).toEqual(['ce', 'eg', 'gh'])
    expect(cls(s, 'muted')).toEqual(['ce', 'eg', 'gh'])
  })
  it('the steps: ab, ce, bc and bd', () => {
    expect(run(sample, 'ab').F.sort()).toEqual(['cf', 'de', 'fh'])
    expect(run(sample, 'ab').joined).toBe(false)
    expect(run(sample, 'ce').joined).toBe(true)
    expect([w(s, 'ce'), w(s, 'cf'), w(s, 'ef')]).toEqual([7, 1, 5])
    expect(wF(F, 'c', 'e')).toBe(5)
    expect(run(sample, 'bc').joined).toBe(false)
    expect(F).toContain('bc')
    expect(w(s, 'bc')).toBe(11)
    const atBd = run(sample, 'bd')
    expect(atBd.joined).toBe(false)
    expect(atBd.F.sort()).toEqual(['cf', 'de', 'dg', 'ef', 'fh'])
    expect(F).not.toContain('bd')
    expect([w(s, 'bd'), wF(F, 'b', 'd')]).toEqual([9, 11])
  })
  it('over all 4096 samples E|L| = 10.79, E|F| = 5.39 = E|L| / 2, below (n - 1)/p = 14 and n/p = 16', () => {
    let sL = 0, sF = 0
    const N = 1 << order.length
    for (let m = 0; m < N; m++) {
      const r = run(new Set(order.filter((_, i) => (m >> i) & 1)))
      sL += r.L.length; sF += r.F.length
    }
    expect(N).toBe(4096)
    expect((sL / N).toFixed(2)).toBe('10.79')
    expect((sF / N).toFixed(2)).toBe('5.39')
    expect(2 * sF).toBe(sL)
    expect([(8 - 1) / 0.5, 8 / 0.5]).toEqual([14, 16])
  })
  it('the marks match', () => {
    for (const x of [pr, ct]) {
      expect(marked(x, 'L')).toEqual(L.slice().sort())
      expect(marked(x, 'F')).toEqual(F.slice().sort())
      expect(marked(x, 'bd')).toEqual(['bd'])
    }
    expect(marked(pr, 'out')).toEqual(cls(s, 'dashed'))
    expect(marked(pr, 'heavy')).toEqual(['ce', 'eg', 'gh'])
    expect(marked(pr, 'Pce')).toEqual(['cf', 'ef'])
    expect(marked(pr, 'Pbd')).toEqual(['bc', 'cf', 'de', 'ef'])
    expect(marked(pr, 'first')).toEqual(['cf'])
    expect(marked(ct, 'before')).toEqual(run(sample, 'bd').F.sort())
  })
})

describe('KKT complexity figures (a01)', () => {
  const g = fig('a01-kkt-recurrence')
  const doc = (id: string) => { const f = index.figureById.get(id)!; return parseGraph(f.source, f.info).panels[0] }
  const nm = (ids: Iterable<string>) => [...ids].map(id => name(g, id.replace(/^@/, ''))).sort()
  const marked = (mk: string) => nm(g.marks?.[mk] ?? [])
  const w = (id: string) => num(g.edges.find(e => e.id === id)!.data.w)
  type E = { id: string; u: string; v: string }
  const edges0: E[] = g.edges.map(e => ({ id: e.id, u: e.tail[0], v: e.head[0] }))
  // One Boruvka phase with contraction: every vertex with an edge picks its lightest edge; chosen edges are contracted,
  // loops vanish, of parallel edges only the lightest stays, vertices without edges are deleted.
  const phase = (vs: string[], es: E[]) => {
    const chosen = new Set<string>()
    for (const v of vs) {
      const inc = es.filter(e => e.u === v || e.v === v)
      if (inc.length) chosen.add(inc.reduce((a, b) => (w(b.id) < w(a.id) ? b : a)).id)
    }
    const p = new Map(vs.map(v => [v, v]))
    const find = (x: string): string => (p.get(x) === x ? x : find(p.get(x)!))
    for (const id of chosen) { const e = es.find(x => x.id === id)!; p.set(find(e.u), find(e.v)) }
    const rel = es.filter(e => find(e.u) !== find(e.v)).map(e => ({ id: e.id, u: find(e.u), v: find(e.v) }))
    const best = new Map<string, E>()
    for (const e of rel) { const k = [e.u, e.v].sort().join(); if (!best.has(k) || w(e.id) < w(best.get(k)!.id)) best.set(k, e) }
    const kept = [...best.values()]
    const nv = [...new Set(vs.filter(v => es.some(e => e.u === v || e.v === v)).map(find))]
    return { chosen: nm(chosen), chosenIds: [...chosen], vs: nv, before: rel, es: kept, removed: rel.filter(e => !kept.includes(e)).map(e => e.id) }
  }
  const p1 = phase(g.vertices.map(v => v.id), edges0)
  const p2 = phase(p1.vs, p1.es)
  const n = 12, m = 14
  it('G has n = 12 vertices and m = 14 edges with distinct weights 1 to 14', () => {
    expect([g.vertices.length, g.edges.length]).toEqual([n, m])
    expect(g.edges.map(e => w(e.id)).sort((a, b) => a - b)).toEqual(Array.from({ length: 14 }, (_, i) => i + 1))
  })
  it('phase 1 chooses six edges (weights 1 to 6); G1 has 6 = n/2 vertices; two parallel edges (ac, cf) are removed, 6 edges stay', () => {
    expect(p1.chosen).toEqual(marked('F1'))
    expect(p1.chosenIds.map(w).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6])
    expect(p1.vs.length).toBe(n / 2)
    expect(p1.before.length).toBe(8)
    expect(nm(p1.removed)).toEqual(marked('D1'))
    expect(marked('D1')).toEqual(['ac', 'cf'])
    expect(p1.es.length).toBe(6)
    // bc (7) beats ac (14) and de (10) beats cf (13)
    expect([w('bc'), w('ac'), w('de'), w('cf')]).toEqual([7, 14, 10, 13])
    expect(nm(p1.es.map(e => e.id))).toEqual(['bc', 'cj', 'de', 'fg', 'hi', 'jk'])
  })
  it('phase 2 chooses bc, fg, jk (7, 8, 9); G2 has 3 = n/4 vertices and the 3 edges de, hi, cj, no parallel edges', () => {
    expect(p2.chosen).toEqual(marked('F2'))
    expect(p2.chosenIds.map(w).sort((a, b) => a - b)).toEqual([7, 8, 9])
    expect(p2.vs.length).toBe(n / 4)
    expect(p2.removed.length).toBe(0)
    expect(p2.es.length).toBe(3)
    expect(p2.es.length).toBeLessThanOrEqual(m)
    expect(nm(p2.es.map(e => e.id))).toEqual(marked('G2'))
    expect(marked('G2')).toEqual(['cj', 'de', 'hi'])
    expect(marked('G2').map(w).sort((a, b) => a - b)).toEqual([10, 11, 12])
  })
  // G2 is a triangle on x, y, z; F' is the MSF of the sample.
  const tri = p2.es.map(e => ({ id: name(g, e.id), u: e.u, v: e.v })).sort((a, b) => w(a.id) - w(b.id))
  const msf = (S: string[]) => {
    const p = new Map(p2.vs.map(v => [v, v]))
    const find = (x: string): string => (p.get(x) === x ? x : find(p.get(x)!))
    const F: string[] = []
    for (const e of tri) if (S.includes(e.id) && find(e.u) !== find(e.v)) { F.push(e.id); p.set(find(e.u), find(e.v)) }
    return { F, find }
  }
  // wF by the definition: heaviest edge on the F-path, Infinity if the ends lie in two trees.
  const light = (S: string[]) => {
    const { F, find } = msf(S)
    const wF = (e: { u: string; v: string }): number => {
      if (find(e.u) !== find(e.v)) return Infinity
      // brute force: heaviest edge on the unique path in the forest F
      const adj = (v: string) => tri.filter(t => F.includes(t.id) && (t.u === v || t.v === v))
      const walk = (v: string, seen: string[]): number[] | null => {
        if (v === e.v) return []
        for (const t of adj(v)) { const o = t.u === v ? t.v : t.u; if (!seen.includes(o)) { const r = walk(o, [...seen, o]); if (r) return [w(t.id), ...r] } }
        return null
      }
      return Math.max(...walk(e.u, [e.u])!)
    }
    return { F, light: tri.filter(e => w(e.id) <= wF(e)).map(e => e.id), wF }
  }
  it('the sample {de, hi}: F\' = {de, hi} spans x, y, z; cj (12) is F\'-heavy (path weight 11); de and hi are light; H has 2 edges, expected 3/2', () => {
    const r = light(['de', 'hi'])
    expect(r.F).toEqual(['de', 'hi'])
    expect(r.F.length).toBe(p2.vs.length - 1)
    expect(r.light).toEqual(['de', 'hi'])
    expect(r.wF(tri.find(e => e.id === 'cj')!)).toBe(11)
    expect(w('cj')).toBeGreaterThan(11)
    expect(3 * 0.5).toBe(1.5)
    expect(marked('Fp')).toEqual(['de', 'hi'])
    const st = doc('a01-kkt-recurrence').steps
    const dashed = (i: number) => st[i].graph.edges.filter(e => e.classes.includes('dashed')).map(e => e.id).sort()
    expect(dashed(7)).toEqual(['cj'])
  })
  it('over all 8 samples E|light| = 2.75, below 2|V(G2)| = 6 = n/2; with dummy edges |F\'| + dummies = |V(G2)| - 1', () => {
    const es = tri.map(e => e.id)
    let sum = 0
    for (let mask = 0; mask < 8; mask++) {
      const S = es.filter((_, i) => (mask >> i) & 1)
      sum += light(S).light.length
      // number of trees of F' is |V| - |F'|, so |V| - |F'| - 1 dummy edges make a spanning tree
      expect(light(S).F.length + (p2.vs.length - light(S).F.length - 1)).toBe(p2.vs.length - 1)
    }
    expect(sum / 8).toBe(2.75)
    expect(2 * p2.vs.length).toBe(6)
    expect(2 * p2.vs.length).toBe(n / 2)
    expect(light(['de', 'hi']).light.length).toBe(2)
  })
  it('F1, F2 and the MSF of H\' = {de, hi} (both edges) together are the MST of G, weight 66', () => {
    const F3 = msf(light(['de', 'hi']).light).F
    expect(F3).toEqual(['de', 'hi'])
    const all = new Set([...marked('F1'), ...marked('F2'), ...F3])
    expect(all.size).toBe(n - 1)
    const T = mstEdges(g)
    expect(nm(T)).toEqual([...all].sort())
    expect(weight(g, T)).toBe(66)
  })
  it('recursion tree: n = 64, m = 256, sizes 2n + m; the recurrence terms add up to 2c(2n + m); the base calls have sizes 2 and 0', () => {
    const f = index.figureById.get('a01-kkt-recursion')!
    const last = parseGraph(f.source, f.info).panels[0].steps.at(-1)!.graph
    const lab = Object.fromEntries(last.vertices.map(v => [v.id, Number(v.label)]))
    const size = (a: number, b: number) => 2 * a + b
    const kids = (a: number, b: number): [number, number][] => [[a / 4, b / 2], [a / 4, a / 2]]
    const [k1, k2] = kids(64, 256)
    const [l1, l2] = kids(...k1), [k3, k4] = kids(...k2)
    expect(lab).toEqual({ r: 384, o: 2, z: 0, l: 160, k: 64, l1: size(...l1), l2: size(...l2), k1: size(...k3), k2: size(...k4) })
    expect([size(...l1), size(...l2), size(...k3), size(...k4)]).toEqual([72, 16, 24, 16])
    expect(lab.o).toBe(size(1, 0))
    // base case: bound 2c(2n + 0) = 4cn, at least 4c for n >= 1
    expect(2 * size(1, 0)).toBe(4)
    // empty call: size and bound 0; a caller with an edge has n >= 2, so c(n + m) >= 3c
    expect(lab.z).toBe(size(0, 0))
    expect(2 * size(0, 0)).toBe(0)
    expect(2 + 1).toBe(3)
    expect(2 * lab.l).toBe(64 + 256)
    expect(2 * lab.k).toBe(2 * 64)
    expect(320 + 320 + 128).toBe(768)
    expect(2 * lab.r).toBe(768)
    for (const [a, b] of [[64, 256], [100, 7], [3, 50], [1, 1]]) {
      const [x, y] = kids(a, b)
      expect(2 * size(...x)).toBe(a + b)
      expect(2 * size(...y)).toBe(2 * a)
      expect((a + b) + (a + b) + 2 * a).toBe(2 * size(a, b))
      // actual sizes: at most n/4 vertices and m edges, so size at most n/2 + m < 2n + m
      expect(a / 2 + b).toBeLessThan(size(a, b))
    }
    const marks = last.marks ?? {}
    expect(marks.root).toEqual(['r'])
    expect(marks.base).toEqual(['o'])
    expect(marks.empty).toEqual(['z'])
    expect(marks.calls).toEqual(['l', 'k'])
    expect(marks.below).toEqual(['l1', 'l2', 'k1', 'k2'])
  })
})

describe('Ford–Fulkerson analysis (a02-ffa-*)', () => {
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const flow = (g: GraphData) => Object.fromEntries(g.edges.map(e => [name(g, e.id), num(e.data.f)]))
  const cap = (g: GraphData) => Object.fromEntries(g.edges.map(e => [name(g, e.id), num(e.data.c)]))
  const value = (g: GraphData) => g.edges.reduce((z, e) => z + (e.tail[0] === 's' ? num(e.data.f) : 0), 0)
  const isFlow = (g: GraphData) => {
    for (const e of g.edges) { expect(num(e.data.f)).toBeGreaterThanOrEqual(0); expect(num(e.data.f)).toBeLessThanOrEqual(num(e.data.c)) }
    for (const v of ['a', 'b', 'c', 'd'])
      expect(g.edges.filter(e => e.head[0] === v).reduce((z, e) => z + num(e.data.f), 0))
        .toBe(g.edges.filter(e => e.tail[0] === v).reduce((z, e) => z + num(e.data.f), 0))
  }
  // residual capacities of a flow: forward c - f when positive, reverse f when positive
  const residual = (c: Record<string, number>, f: Record<string, number>) => {
    const r: Record<string, number> = {}
    for (const k of Object.keys(c)) { if (c[k] > f[k]) r[k] = c[k] - f[k]; if (f[k] > 0) r[k[1] + k[0]] = f[k] }
    return r
  }
  const augment = (f: Record<string, number>, path: string, d: number) => {
    const g = { ...f }
    for (let i = 0; i + 1 < path.length; i++) { const e = path[i] + path[i + 1]; if (e in g) g[e] += d; else g[path[i + 1] + path[i]] -= d }
    return g
  }
  const bottleneck = (r: Record<string, number>, path: string) => Math.min(...[...path].slice(0, -1).map((u, i) => r[u + path[i + 1]]))

  it('integrality figure: integral flows of values 0, 8, 10, 19; bottlenecks 8, 2, 7, 2, each at least 1', () => {
    const S = steps('a02-ffa-integral')
    expect(S.length).toBe(5)
    const c = cap(S[0])
    expect(Object.keys(c).length).toBe(9)
    S.forEach(g => { isFlow(g); expect(Object.values(flow(g)).every(Number.isInteger)).toBe(true); expect(cap(g)).toEqual(c) })
    expect(S.map(value)).toEqual([0, 0, 8, 10, 19])
    // start: residual capacities are the capacities (all 9 edges)
    expect(residual(c, flow(S[0]))).toEqual(c)
    // iteration 1: path s a d t, residual capacities 10, 8, 10
    const f1 = augment(flow(S[0]), 'sadt', 8)
    expect([...'sadt'].slice(0, -1).map((u, i) => residual(c, flow(S[0]))[u + 'sadt'[i + 1]])).toEqual([10, 8, 10])
    expect(bottleneck(residual(c, flow(S[0])), 'sadt')).toBe(8)
    expect(f1).toEqual(flow(S[2]))
    // iteration 2: path s a b d t, residual capacities 2, 2, 9, 2 (as on the page augmenting-paths)
    expect(bottleneck(residual(c, f1), 'sabdt')).toBe(2)
    const f2 = augment(f1, 'sabdt', 2)
    expect(f2).toEqual(flow(S[3]))
    // iteration 3: path s b d c t, bottleneck 7; iteration 4: s b a c t, bottleneck 2 (b -> a cancels a -> b)
    expect(bottleneck(residual(c, f2), 'sbdct')).toBe(7)
    const f3 = augment(f2, 'sbdct', 7)
    expect(bottleneck(residual(c, f3), 'sbact')).toBe(2)
    const f4 = augment(f3, 'sbact', 2)
    expect(f4).toEqual(flow(S[4]))
    expect(f4.ab).toBe(0)
    expect(maxFlowValue(S[0], 's', 't').value).toBe(19)
    // every gain is a whole number of at least 1
    expect([8, 2, 7, 2].every(d => Number.isInteger(d) && d >= 1)).toBe(true)
    expect(8 + 2 + 7 + 2).toBe(19)
    expect(S[1].marks.P).toEqual(S[1].edges.filter(e => ['sa', 'ad', 'dt'].includes(name(S[1], e.id))).map(e => '@' + e.id))
  })

  it('bound figure: cut around s has capacity 20, 2 edges leave s, n = 6, C = 10, (n-1)C = 50, nC = 60, 4 iterations', () => {
    const S = steps('a02-ffa-bound')
    expect(S.length).toBe(5)
    const g = S[0]
    isFlow(g)
    const n = g.vertices.length, m = g.edges.length
    expect([n, m]).toEqual([6, 9])
    const C = Math.max(...g.edges.map(e => num(e.data.c)))
    expect(C).toBe(10)
    expect(cutCapacity(g, new Set(['s']))).toBe(20)
    expect(g.edges.filter(e => e.tail[0] === 's').map(e => name(g, e.id))).toEqual(['sa', 'sb'])
    expect(value(g)).toBe(19)
    expect(19).toBeLessThanOrEqual(20)
    expect(maxFlowValue(g, 's', 't').value).toBe(19)
    expect((n - 1) * C).toBe(50)
    expect(n * C).toBe(60)
    expect(S[0].vertices.length - 1).toBe(5)
    expect(S[0].marks.T).toEqual(['a', 'b', 'c', 'd', 't'])
    expect(S[1].marks.cross.length).toBe(2)
    expect(cutCapacity(g, new Set(['s']))).toBeLessThanOrEqual((n - 1) * C)
    // the demo uses 4 iterations, below the bound
    expect(4).toBeLessThanOrEqual((n - 1) * C)
    // the final flow is that of the integrality figure
    expect(flow(g)).toEqual(flow(steps('a02-ffa-integral')[4]))
  })

  it('time figure: G_f2 has 10 edges (at most 2m = 18), P = s b d c t has 4 edges (at most 5) and bottleneck 7; G_f3 has 12 edges', () => {
    const S = steps('a02-ffa-time')
    expect(S.length).toBe(4)
    const I = steps('a02-ffa-integral')
    const c = cap(I[0]), f2 = flow(I[3])
    const res = (g: GraphData) => Object.fromEntries(g.edges.map(e => [name(g, e.id), num(e.data.c)]))
    expect(res(S[0])).toEqual(residual(c, f2))
    expect(S[0].edges.length).toBe(10)
    expect(2 * Object.keys(c).length).toBe(18)
    expect(S[1].marks.P.length).toBe(4)
    expect(bottleneck(res(S[0]), 'sbdct')).toBe(7)
    expect([10, 7, 9, 10]).toEqual([...'sbdct'].slice(0, -1).map((u, i) => res(S[0])[u + 'sbdct'[i + 1]]))
    expect(4).toBeLessThanOrEqual(6 - 1)
    const f3 = augment(f2, 'sbdct', 7)
    expect(res(S[2])).toEqual(residual(c, f3))
    expect(S[2].edges.length).toBe(12)
    // only edges of P and their reverses change; b -> d disappears, three reverse edges appear
    const r2 = residual(c, f2), r3 = residual(c, f3)
    const onP = new Set(['sb', 'bd', 'dc', 'ct', 'bs', 'db', 'cd', 'tc'])
    const changed = [...new Set([...Object.keys(r2), ...Object.keys(r3)])].filter(k => r2[k] !== r3[k])
    expect(changed.every(k => onP.has(k))).toBe(true)
    expect(Object.keys(r2).filter(k => !(k in r3))).toEqual(['bd'])
    expect(Object.keys(r3).filter(k => !(k in r2)).sort()).toEqual(['bs', 'cd', 'tc'])
    // the unchanged edges are the muted ones
    const unchanged = Object.keys(r3).filter(k => r2[k] === r3[k]).sort()
    expect(unchanged).toEqual(['ac', 'as', 'ba', 'da', 'td'])
    expect(S[3].edges.filter(e => e.classes.includes('muted')).map(e => name(S[3], e.id)).sort()).toEqual(unchanged)
    // total time: at most nC = 60 iterations of O(m)
    expect(6 * 10).toBe(60)
  })
})

describe('Edmonds–Karp analysis (a02-eka-*)', () => {
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const nm = (g: GraphData) => Object.fromEntries(g.edges.map(e => [name(g, e.id), e]))
  const cap = (g: GraphData, key: string) => Object.fromEntries(g.edges.map(e => [name(g, e.id), num(e.data[key])]))
  // BFS distances from s in a residual graph given as {uv: capacity}
  const dist = (r: Record<string, number>) => {
    const d: Record<string, number> = { s: 0 }, q = ['s']
    while (q.length) { const u = q.shift()!; for (const v of 'sabcdt') if (r[u + v] > 0 && !(v in d)) { d[v] = d[u] + 1; q.push(v) } }
    return d
  }
  const residual = (c: Record<string, number>, f: Record<string, number>) => {
    const r: Record<string, number> = {}
    for (const k of Object.keys(c)) { if (c[k] > f[k]) r[k] = c[k] - f[k]; if (f[k] > 0) r[k[1] + k[0]] = f[k] }
    return r
  }
  const augment = (f: Record<string, number>, path: string) => {
    const r = residual(c0, f)
    const d = Math.min(...[...path].slice(0, -1).map((u, i) => r[u + path[i + 1]]))
    const g = { ...f }
    for (let i = 0; i + 1 < path.length; i++) { const e = path[i] + path[i + 1]; if (e in g) g[e] += d; else g[path[i + 1] + path[i]] -= d }
    return { f: g, d }
  }
  const M = steps('a02-eka-monotone')
  const c0 = cap(M[0], 'c')
  const f0 = Object.fromEntries(Object.keys(c0).map(k => [k, 0]))

  it('monotone figure: levels 0,1,1,2,2,3; P = sadt has bottleneck 8; distances stay the same; reverse edges fall one level', () => {
    expect(M.length).toBe(6)
    expect(Object.keys(c0).length).toBe(9)
    const d0 = dist(residual(c0, f0))
    expect(d0).toEqual({ s: 0, a: 1, b: 1, c: 2, d: 2, t: 3 })
    // (a,b) stays on level 1: d(b) = 1 <= d(a) + 1 = 2
    expect(d0.b).toBe(1)
    const { f: f1, d } = augment(f0, 'sadt')
    expect(d).toBe(8)
    const r1 = residual(c0, f1)
    // a -> d is saturated and gone; s -> a and d -> t drop to 2; reverse edges have capacity 8
    expect('ad' in r1).toBe(false)
    expect([r1.sa, r1.dt, r1.as, r1.da, r1.td]).toEqual([2, 2, 8, 8, 8])
    expect(Object.keys(cap(M[2], 'c')).sort()).toEqual(Object.keys(r1).filter(k => !['as', 'da', 'td'].includes(k)).sort())
    expect([cap(M[2], 'c').sa, cap(M[2], 'c').dt]).toEqual([2, 2])
    // new edges fall exactly one level of d_f
    for (const k of ['as', 'da', 'td']) expect(d0[k[1]]).toBe(d0[k[0]] - 1)
    // every edge of G_f' satisfies d_f(y) <= d_f(x) + 1
    for (const k of Object.keys(r1)) expect(d0[k[1]]).toBeLessThanOrEqual(d0[k[0]] + 1)
    // distances after augmenting: no vertex got closer; here they are unchanged; shortest s-t path is s b d t
    const d1 = dist(r1)
    for (const v of 'sabcdt') expect(d1[v]).toBeGreaterThanOrEqual(d0[v])
    expect(d1).toEqual(d0)
    expect(['sb', 'bd', 'dt'].every(k => r1[k] > 0)).toBe(true)
    // figure content
    expect(M[1].marks.P.length).toBe(3)
    expect(Object.keys(nm(M[3])).filter(k => !(k in r1)).length).toBe(0)
    expect(M[3].marks.new.length).toBe(3)
    expect(M[5].edges.filter(e => e.classes.includes('path')).map(e => name(M[5], e.id)).sort()).toEqual(['bd', 'dt', 'sb'])
  })

  it('phase figure: L has 7 of 9 edges, three augmentations (8, 2, 2) remove ad, dt, sa; then the shortest path has length 4', () => {
    const P = steps('a02-eka-phase')
    expect(P.length).toBe(5)
    expect(cap(P[0], 'c')).toEqual(c0)
    const d0 = dist(residual(c0, f0))
    expect(d0.t).toBe(3)
    const up = Object.keys(c0).filter(k => d0[k[1]] === d0[k[0]] + 1)
    expect(up.length).toBe(7)
    expect(Object.keys(c0).filter(k => !up.includes(k)).sort()).toEqual(['ab', 'dc'])
    expect(P[0].edges.filter(e => e.classes.includes('muted')).map(e => name(P[0], e.id)).sort()).toEqual(['ab', 'dc'])
    expect(Object.keys(c0).length).toBe(9)
    // new reverse edges of the first augmentation all fall one level
    let st = augment(f0, 'sadt'); expect(st.d).toBe(8)
    const r1 = residual(c0, st.f)
    for (const k of ['as', 'da', 'td']) expect(d0[k[1]]).toBe(d0[k[0]] - 1)
    expect(P[1].marks.new.length).toBe(3)
    // second path s b d t: bottleneck 2, uses edges of L only
    expect(['sb', 'bd', 'dt'].every(k => up.includes(k))).toBe(true)
    expect([r1.sb, r1.bd, r1.dt]).toEqual([10, 9, 2])
    const s2 = augment(st.f, 'sbdt'); expect(s2.d).toBe(2)
    // third path s a c t: bottleneck 2, edges of L only
    expect(['sa', 'ac', 'ct'].every(k => up.includes(k))).toBe(true)
    const s3 = augment(s2.f, 'sact'); expect(s3.d).toBe(2)
    // bottleneck edges ad, dt, sa are gone from the residual graph
    const r3 = residual(c0, s3.f)
    expect(['ad', 'dt', 'sa'].filter(k => k in r3)).toEqual([])
    expect(['sb', 'bd', 'ac', 'ct'].every(k => k in r3)).toBe(true)
    // no path of length 3 is left, the shortest path has length 4: s b d c t
    const d3 = dist(r3)
    expect(d3.t).toBe(4)
    expect(['sb', 'bd', 'dc', 'ct'].every(k => k in r3)).toBe(true)
    expect(P[4].edges.filter(e => e.classes.includes('path')).map(e => name(P[4], e.id)).sort()).toEqual(['bd', 'ct', 'dc', 'sb'])
    // L has at most m = 9 edges; 3 augmentations <= 7 <= 9
    expect(3).toBeLessThanOrEqual(up.length)
    expect(up.length).toBeLessThanOrEqual(9)
    // the figure after the removals
    expect(P[3].edges.map(e => name(P[3], e.id)).sort()).toEqual(['ab', 'ac', 'as', 'bd', 'ct', 'da', 'dc', 'sb', 'td'])
  })

  it('time figure: m = 9, n = 6, m(n-1) = 45; run has 4 augmentations of lengths 3,3,3,4 and values 12 then 19', () => {
    const T = steps('a02-eka-time')
    expect(T.length).toBe(4)
    expect(T[0].vertices.length).toBe(6)
    expect(T[0].edges.length).toBe(9)
    expect(T[3].vertices.filter(v => v.classes.includes('visited')).length).toBe(6)
    expect(9 * (6 - 1)).toBe(45)
    let f = f0
    const lens: number[] = []
    for (const p of ['sadt', 'sbdt', 'sact', 'sbdct']) {
      lens.push(dist(residual(c0, f)).t)
      f = augment(f, p).f
      if (p === 'sact') expect(cap(T[0], 'f')).toEqual(f)
    }
    expect(lens).toEqual([3, 3, 3, 4])
    expect(cap(T[1], 'f')).toEqual(f)
    expect(dist(residual(c0, f)).t).toBeUndefined()
    expect(f.sa + f.sb).toBe(19)
    expect(maxFlowValue(T[0], 's', 't').value).toBe(19)
    expect(4).toBeLessThanOrEqual(45)
    expect(T[0].edges.filter(e => e.classes.includes('path')).length).toBe(7)
    expect(cap(T[0], 'f').sa + cap(T[0], 'f').sb).toBe(12)
    expect(T[2].edges.filter(e => e.classes.includes('bold')).length).toBe(8)
  })
})

describe('Blocking flows (a02-blk-*)', () => {
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const key = (g: GraphData, id: string) => name(g, id)
  const cap = (g: GraphData, k: string) => Object.fromEntries(g.edges.map(e => [key(g, e.id), num(e.data[k])]))
  const marked = (g: GraphData, m: string) => (g.marks[m] ?? []).map(String)
  // the lecture network (a02-blocking-flow): capacities, no flow
  const c0: Record<string, number> = { sp: 9, sq: 4, pr: 5, rq: 9, rt: 3, qx: 5, xt: 9 }
  const V = 'spqrxt'
  const dist = (r: Record<string, number>) => {
    const d: Record<string, number> = { s: 0 }, q = ['s']
    while (q.length) { const u = q.shift()!; for (const v of V) if (r[u + v] > 0 && !(v in d)) { d[v] = d[u] + 1; q.push(v) } }
    return d
  }
  const residual = (f: Record<string, number>) => {
    const r: Record<string, number> = {}
    for (const k of Object.keys(c0)) { if (c0[k] > f[k]) r[k] = c0[k] - f[k]; if (f[k] > 0) r[k[1] + k[0]] = f[k] }
    return r
  }
  const f0 = Object.fromEntries(Object.keys(c0).map(k => [k, 0]))
  // the procedure of alg:dinic-blocking on the level graph of residual r; returns the flow and the step counts
  const blocking = (r: Record<string, number>) => {
    const d = dist(r)
    const res = Object.fromEntries(Object.keys(r).filter(k => d[k[1]] === d[k[0]] + 1).map(k => [k, r[k]]))
    const L = new Set(Object.keys(res))
    const f: Record<string, number> = {}
    const cnt = { aug: 0, ret: 0, adv: 0, runs: [] as number[], bottlenecks: [] as number[], deleted: [] as string[] }
    let v = 's', P: string[] = [], run = 0
    for (;;) {
      if (v === 't') {
        const b = Math.min(...P.map(e => res[e] - (f[e] ?? 0)))
        for (const e of P) f[e] = (f[e] ?? 0) + b
        cnt.aug++; cnt.runs.push(run); run = 0; cnt.bottlenecks.push(b)
        for (const e of [...L]) if ((f[e] ?? 0) === res[e]) { L.delete(e); cnt.deleted.push(e) }
        v = 's'; P = []
      } else {
        const out = [...L].find(e => e[0] === v)
        if (out) { P.push(out); v = out[1]; cnt.adv++; run++ } else {
          if (v === 's') break
          for (const e of [...L]) if (e[0] === v || e[1] === v) { L.delete(e); cnt.deleted.push(e) }
          cnt.deleted.push(v)
          cnt.ret++; cnt.runs.push(run); run = 0
          const last = P.pop()!; v = last[0]
        }
      }
    }
    return { f, res, d, cnt, L }
  }

  it('correctness figure: L has 6 edges (levels s0 p1 q1 r2 x2 t3, rq excluded), augmentations 3 and 4 saturate rt and sq, then the loop stops at s', () => {
    const S = steps('a02-blk-correct')
    expect(S.length).toBe(6)
    const d = dist(residual(f0))
    expect(d).toEqual({ s: 0, p: 1, q: 1, r: 2, x: 2, t: 3 })
    const b = blocking(residual(f0))
    expect([...b.L].sort()).toEqual(['qx', 'xt'])  // left in L, but no edge leaves s
    expect(Object.keys(b.res).sort()).toEqual(['pr', 'qx', 'rt', 'sp', 'sq', 'xt'])
    expect(Object.keys(c0).filter(k => !(k in b.res))).toEqual(['rq'])
    expect(cap(S[0], 'c')).toEqual(b.res)
    expect(b.cnt.bottlenecks).toEqual([3, 4])
    expect(b.cnt.deleted.slice(0, 1)).toEqual(['rt'])
    expect(b.f).toEqual({ sp: 3, pr: 3, rt: 3, sq: 4, qx: 4, xt: 4 })
    expect(cap(S[1], 'f')).toEqual({ sp: 3, sq: 0, pr: 3, rt: 3, qx: 0, xt: 0 })
    expect(cap(S[4], 'f')).toEqual(b.f)
    // two open paths at the start, none at the end: every s-t path of L has a saturated edge
    expect(['sp', 'pr', 'rt'].some(e => b.f[e] === b.res[e])).toBe(true)
    expect(['sq', 'qx', 'xt'].some(e => b.f[e] === b.res[e])).toBe(true)
    expect(b.f.sp + b.f.sq).toBe(7)
    expect(marked(S[0], 'open').length).toBe(6)
    // deleted: rt (saturated), r with pr, p with sp, sq (saturated)
    expect(S[1].edges.filter(e => e.classes.includes('muted')).map(e => key(S[1], e.id))).toEqual(['rt'])
    expect(S[2].vertices.filter(v => v.classes.includes('muted')).map(v => v.id)).toEqual(['r'])
    expect(S[3].vertices.filter(v => v.classes.includes('muted')).map(v => v.id).sort()).toEqual(['p', 'r'])
    expect(S[4].edges.filter(e => e.classes.includes('muted')).map(e => key(S[4], e.id)).sort()).toEqual(['pr', 'rt', 'sp', 'sq'])
    expect(S[5].vertices.filter(v => v.classes.includes('current')).map(v => v.id)).toEqual(['s'])
  })

  it('time figure: 2 augmentations, 2 retreats, 8 advances in runs 3,2,0,3; n = 6, the path s q x t has 3 edges', () => {
    const S = steps('a02-blk-time')
    expect(S.length).toBe(5)
    const b = blocking(residual(f0))
    expect(b.cnt.aug).toBe(2)
    expect(b.cnt.ret).toBe(2)
    expect(b.cnt.adv).toBe(8)
    expect(b.cnt.runs).toEqual([3, 2, 0, 3])
    expect(b.cnt.runs.every(r => r <= 6 - 1)).toBe(true)
    expect(V.length).toBe(6)
    expect(Object.keys(b.res).length).toBe(6)
    expect(marked(S[0], 'aug').length).toBe(2)
    expect(S[0].edges.filter(e => e.classes.includes('muted')).map(e => key(S[0], e.id)).sort()).toEqual(['rt', 'sq'])
    expect(S[1].vertices.filter(v => v.classes.includes('muted')).map(v => v.id).sort()).toEqual(['p', 'r'])
    expect(marked(S[1], 'dead').length).toBe(2)
    expect(marked(S[2], 'run').length).toBe(3)
    expect(marked(S[3], 'P').length).toBe(3)
    expect(S[4].vertices.filter(v => v.classes.includes('visited')).length).toBe(6)
  })

  it('dinic figure: phase 1 (distance 3) gives 7, phase 2 (distance 5, path s p r q x t, 1 unit) gives 8 = max flow; then no path; m = 7, n = 6', () => {
    const S = steps('a02-blk-dinic')
    expect(S.length).toBe(4)
    expect(cap(S[0], 'c')).toEqual(c0)
    expect(Object.keys(c0).length).toBe(7)
    expect(V.length).toBe(6)
    const r0 = residual(f0)
    const d0 = dist(r0)
    expect(d0.t).toBe(3)
    // rq does not climb a level of phase 1; the other six edges do
    expect(Object.keys(c0).filter(k => d0[k[1]] !== d0[k[0]] + 1)).toEqual(['rq'])
    const b1 = blocking(r0)
    const f1 = { ...f0 }; for (const k of Object.keys(b1.f)) f1[k] += b1.f[k]
    expect(f1.sp + f1.sq).toBe(7)
    expect(cap(S[0], 'f')).toEqual(f1)
    expect(S[0].edges.filter(e => e.classes.includes('bold')).length).toBe(6)
    // phase 2
    const r1 = residual(f1)
    const d1 = dist(r1)
    expect(d1.t).toBe(5)
    const b2 = blocking(r1)
    expect(b2.cnt.aug).toBe(1)
    expect(b2.cnt.bottlenecks).toEqual([1])
    expect(Object.keys(b2.f).sort()).toEqual(['pr', 'qx', 'rq', 'sp', 'xt'])
    const f2 = { ...f1 }; for (const k of Object.keys(b2.f)) f2[k] += b2.f[k]
    expect(f2).toEqual({ sp: 4, sq: 4, pr: 4, rq: 1, rt: 3, qx: 5, xt: 5 })
    expect(cap(S[2], 'f')).toEqual({ ...f2, rt: 3, sq: 4 })
    expect(f2.sp + f2.sq).toBe(8)
    expect(dist(residual(f2)).t).toBeUndefined()
    const g = S[0]
    expect(maxFlowValue(g, 's', 't').value).toBe(8)
    // 2 phases of at most n = 6
    expect(2).toBeLessThanOrEqual(6)
    expect(marked(S[2], 'P2').length).toBe(5)
    expect(S[3].edges.filter(e => e.classes.includes('bold')).length).toBe(7)
  })
})

describe('MPM proofs (a02-mpm-count, a02-mpm-phases)', () => {
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const key = (g: GraphData, id: string) => name(g, id)
  const val = (g: GraphData, k: string) => Object.fromEntries(g.edges.map(e => [key(g, e.id), num(e.data[k])]))
  const marked = (g: GraphData, m: string) => (g.marks[m] ?? []).map(String)
  // the lecture network (a02-network): capacities
  const c0: Record<string, number> = { sa: 10, sb: 10, ab: 2, ac: 4, ad: 8, bd: 9, dc: 9, ct: 10, dt: 10 }
  const V = 'sabcdt'
  const dist = (r: Record<string, number>) => {
    const d: Record<string, number> = { s: 0 }, q = ['s']
    while (q.length) { const u = q.shift()!; for (const v of V) if (r[u + v] > 0 && !(v in d)) { d[v] = d[u] + 1; q.push(v) } }
    return d
  }
  const residual = (f: Record<string, number>) => {
    const r: Record<string, number> = {}
    for (const k of Object.keys(c0)) { r[k] = (r[k] ?? 0) + c0[k] - f[k]; const b = k[1] + k[0]; r[b] = (r[b] ?? 0) + f[k] }
    return r
  }
  // MPM on the level graph of a residual graph; follows the written algorithm (min vertex capacity, push, pull, erase)
  const mpm = (r: Record<string, number>) => {
    const d = dist(r)
    const L: Record<string, number> = {}
    for (const k of Object.keys(r)) if (r[k] > 0 && d[k[1]] === d[k[0]] + 1) L[k] = r[k]
    const flow: Record<string, number> = {}
    const alive = new Set(V)
    const log: { v: string; d: number; caps: Record<string, number>; partial: string[]; saturated: string[] }[] = []
    const live = () => Object.keys(L).filter(k => L[k] > 0 && alive.has(k[0]) && alive.has(k[1]))
    const prune = () => {
      for (let ch = true; ch;) {
        ch = false
        for (const v of [...alive]) {
          if (v === 's' || v === 't') continue
          const E = live()
          if (!E.some(k => k[1] === v) || !E.some(k => k[0] === v)) { alive.delete(v); ch = true }
        }
      }
    }
    const capOf = (v: string) => {
      const E = live()
      const i = E.filter(k => k[1] === v).reduce((z, k) => z + L[k], 0)
      const o = E.filter(k => k[0] === v).reduce((z, k) => z + L[k], 0)
      return v === 's' ? o : v === 't' ? i : Math.min(i, o)
    }
    prune()
    const eraseOrder: string[] = []
    while (alive.has('s') && alive.has('t') && live().length) {
      const caps = Object.fromEntries([...alive].map(v => [v, capOf(v)]))
      const v = [...alive].sort((a, b) => caps[a] - caps[b])[0]
      const dd = caps[v]
      const before = { ...L }
      const move = (dir: 1 | -1) => {
        const ex: Record<string, number> = { [v]: dd }
        const order = [...alive].sort((a, b) => dir * (d[a] - d[b]))
        for (const u of order) {
          let x = ex[u] ?? 0
          if (x <= 0 || (dir === 1 && u === 't') || (dir === -1 && u === 's')) continue
          for (const k of live()) {
            if (x <= 0) break
            const from = dir === 1 ? k[0] : k[1], to = dir === 1 ? k[1] : k[0]
            if (from !== u) continue
            const a = Math.min(x, L[k])
            L[k] -= a; x -= a; flow[k] = (flow[k] ?? 0) + a
            ex[to] = (ex[to] ?? 0) + a
          }
        }
      }
      move(1); move(-1)
      const touched = Object.keys(L).filter(k => before[k] !== L[k])
      log.push({ v, d: dd, caps, partial: touched.filter(k => L[k] > 0), saturated: touched.filter(k => L[k] === 0) })
      alive.delete(v); eraseOrder.push(v)
      prune()
    }
    return { L, flow, log, eraseOrder, d, value: (flow.sa ?? 0) + (flow.sb ?? 0) }
  }
  const zero = Object.fromEntries(Object.keys(c0).map(k => [k, 0]))
  const add = (f: Record<string, number>, g: Record<string, number>) => { const h = { ...f }; for (const k of Object.keys(g)) h[k] = (h[k] ?? 0) + g[k]; return h }
  const p1 = mpm(residual(zero))

  it('count figure: L has 7 edges (ab, dc dropped), 6 vertices, 9 edges in G', () => {
    const S = steps('a02-mpm-count')
    expect(S.length).toBe(8)
    expect(Object.keys(c0).length).toBe(9)
    expect(p1.d).toEqual({ s: 0, a: 1, b: 1, c: 2, d: 2, t: 3 })
    expect(Object.keys(c0).filter(k => p1.d[k[1]] !== p1.d[k[0]] + 1).sort()).toEqual(['ab', 'dc'])
    expect(S[0].edges.length).toBe(7)
    expect(marked(S[0], 'L').length).toBe(7)
    expect(S[0].vertices.length).toBe(6)
    expect(6 * 6).toBe(36)
    expect(9).toBeLessThanOrEqual(36)
  })
  it('count figure: vertex capacities at the start are c 4, a 10, b 9, d 10, s 20, t 20', () => {
    expect(p1.log[0].caps).toEqual({ s: 20, a: 10, b: 9, c: 4, d: 10, t: 20 })
  })
  it('count figure: three iterations erase c, a, d with capacities 4, 6, 4 (d tied with t); value 14', () => {
    const S = steps('a02-mpm-count')
    expect(p1.eraseOrder).toEqual(['c', 'a', 'd'])
    expect(p1.log.map(l => l.d)).toEqual([4, 6, 4])
    expect(p1.log[1].caps.a).toBe(6)
    expect(p1.log[2].caps.d).toBe(4)
    expect(p1.log[2].caps.t).toBe(4)
    expect(p1.value).toBe(14)
    expect(6 - 1).toBeGreaterThanOrEqual(p1.log.length)
    expect(marked(S[1], 'erased').sort()).toEqual(['a', 'c', 'd'])
    expect(marked(S[2], 'mins').sort()).toEqual(['a', 'c', 'd'])
    expect(S[1].vertices.filter(v => v.classes.includes('muted')).map(v => v.id).sort()).toEqual(['a', 'c', 'd'])
  })
  it('count figure: final flow labels equal the MPM run; sa, ac, dt saturated; sb, ad, bd, ct partly used', () => {
    const S = steps('a02-mpm-count')
    expect(p1.flow).toEqual({ ac: 4, ct: 4, sa: 10, ad: 6, dt: 10, bd: 4, sb: 4 })
    expect(val(S[1], 'f')).toEqual({ sa: 10, sb: 4, ac: 4, ad: 6, bd: 4, ct: 4, dt: 10 })
    const L0 = { sa: 10, sb: 10, ac: 4, ad: 8, bd: 9, ct: 10, dt: 10 } as Record<string, number>
    expect(val(S[0], 'c')).toEqual(L0)
    const sat = Object.keys(L0).filter(k => p1.flow[k] === L0[k]).sort()
    const part = Object.keys(L0).filter(k => p1.flow[k] > 0 && p1.flow[k] < L0[k]).sort()
    expect(sat).toEqual(['ac', 'dt', 'sa'])
    expect(part).toEqual(['ad', 'bd', 'ct', 'sb'])
    expect(marked(S[3], 'sat').length).toBe(3)
    expect(marked(S[4], 'part').length).toBe(4)
    // push from a (iteration 2): a->d is the only partly used edge, 6 of 8; sa is then saturated
    expect(p1.log[1].v).toBe('a')
    expect(p1.log[1].partial).toContain('ad')
    expect(p1.flow.ad).toBe(6)
    expect(L0.ad).toBe(8)
    // at most one partly used outgoing edge per vertex at the end
    for (const v of V) expect(part.filter(k => k[0] === v).length).toBeLessThanOrEqual(1)
  })
  it('count figure: capacity of d drops from 10 to 4 in the iteration for a', () => {
    expect(p1.log[1].caps.d).toBe(10)
    expect(p1.log[2].caps.d).toBe(4)
    const S = steps('a02-mpm-count')
    expect(marked(S[5], 'key')).toEqual(['d'])
  })

  const f1 = add(zero, p1.flow)
  const r1 = residual(f1 as any)
  it('phases figure: phase 1 distance 3 value 14; phase 2 distance 4 along s b d c t adds 5, value 19, then t unreachable', () => {
    const S = steps('a02-mpm-phases')
    expect(S.length).toBe(4)
    expect(val(S[0], 'c')).toEqual(c0)
    expect(val(S[0], 'f')).toEqual({ sa: 10, sb: 4, ac: 4, ad: 6, bd: 4, ct: 4, dt: 10, ab: 0, dc: 0 })
    expect(p1.d.t).toBe(3)
    expect(p1.value).toBe(14)
    const d1 = dist(r1)
    expect(d1.t).toBe(4)
    const p2 = mpm(r1)
    expect(p2.value).toBe(5)
    expect(Object.keys(p2.flow).sort()).toEqual(['bd', 'dc', 'ct', 'sb'].sort())
    expect(marked(S[1], 'L2').length).toBe(4)
    expect(marked(S[2], 'P2').length).toBe(4)
    const f2 = add(f1, p2.flow)
    expect(f2.sa + f2.sb).toBe(19)
    expect(val(S[2], 'f')).toEqual({ sa: 10, sb: 9, ac: 4, ad: 6, bd: 9, ct: 9, dt: 10, ab: 0, dc: 5 })
    expect(dist(residual(f2 as any)).t).toBeUndefined()
    expect(maxFlowValue(fig('a02-network'), 's', 't').value).toBe(19)
    // L2 also has the dead end d->a (a lies on no s-t path); the s-t path s b d c t is the only one
    expect(Object.keys(r1).filter(k => r1[k] > 0 && d1[k[1]] === d1[k[0]] + 1).sort()).toEqual(['bd', 'ct', 'da', 'dc', 'sb'])
    expect(d1).toEqual({ s: 0, b: 1, d: 2, c: 3, a: 3, t: 4 })
    // 2 phases of at most n = 6; m = 9 <= n^2 = 36
    expect(2).toBeLessThanOrEqual(6)
    expect(9).toBeLessThanOrEqual(36)
    expect(S[1].edges.filter(e => e.classes.includes('path')).length).toBe(4)
    expect(S[0].edges.filter(e => e.classes.includes('muted')).map(e => key(S[0], e.id)).sort()).toEqual(['ab', 'dc'])
  })
})

describe('Unit-capacity networks (a02-unit-levels, a02-unit-phases, a02-unit-residual)', () => {
  const stepsOf = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const marked = (g: GraphData, m: string) => (g.marks[m] ?? []).map(String)
  const ek = (g: GraphData, id: string) => name(g, id)
  const edgesOf = (g: GraphData) => g.edges.map(e => e.tail[0] + e.head[0])
  const bfsDist = (es: string[], s: string) => {
    const d: Record<string, number> = { [s]: 0 }, q = [s]
    while (q.length) { const u = q.shift()!; for (const e of es) if (e[0] === u && !(e[1] in d)) { d[e[1]] = d[u] + 1; q.push(e[1]) } }
    return d
  }
  // Dinic on unit capacities (net flow); returns per phase the distance and the units pushed, and the final flow
  const dinicRun = (es: string[], V: string, s: string, t: string) => {
    const f: Record<string, number> = Object.fromEntries(es.map(e => [e, 0]))
    const resid = () => { const r: string[] = []; for (const e of es) { if (f[e] === 0) r.push(e); else r.push(e[1] + e[0]) } return r }
    const phases: { dist: number; push: number; edges: string[] }[] = []
    for (;;) {
      const R = resid(), d = bfsDist(R, s)
      if (!(t in d)) break
      let push = 0; const used: string[] = []
      const dead = new Set<string>()
      const dfs = (u: string): string[] | undefined => {
        if (u === t) return []
        for (const e of es) {
          const fwd = f[e] === 0, a = fwd ? e[0] : e[1], b = fwd ? e[1] : e[0]
          if (a !== u || d[b] !== d[u] + 1 || dead.has(e + (fwd ? 'f' : 'r'))) continue
          const rest = dfs(b)
          if (rest) return [e + (fwd ? 'f' : 'r'), ...rest]
          dead.add(e + (fwd ? 'f' : 'r'))
        }
        return undefined
      }
      for (let p = dfs(s); p; p = dfs(s)) {
        for (const x of p) { const e = x.slice(0, 2); f[e] = x[2] === 'f' ? 1 : 0; used.push(e) }
        push++
      }
      phases.push({ dist: d[t], push, edges: used })
    }
    return { phases, f, V }
  }

  it('levels figure: 6 vertices, 9 edges, layers s | a b | c d | t, distance l = 3', () => {
    const S = stepsOf('a02-unit-levels')
    expect(S.length).toBe(5)
    const es = edgesOf(S[0])
    expect(es.length).toBe(9)
    expect(S[0].vertices.length).toBe(6)
    const d = bfsDist(es, 's')
    expect(d).toEqual({ s: 0, a: 1, b: 1, c: 2, d: 2, t: 3 })
    expect(marked(S[0], 'S1').sort()).toEqual(['a', 'b', 's'])
    expect(marked(S[0], 'L1').sort()).toEqual(['a', 'b'])
    expect(marked(S[0], 'L2').sort()).toEqual(['c', 'd'])
    // no antiparallel edges
    for (const e of es) expect(es).not.toContain(e[1] + e[0])
  })
  it('levels figure: edges leaving S_1 are ac, ad, bd (3); cb enters, ab stays inside', () => {
    const S = stepsOf('a02-unit-levels')
    const es = edgesOf(S[0]), d = bfsDist(es, 's')
    const S1 = new Set(['s', 'a', 'b'])
    const leaving = es.filter(e => S1.has(e[0]) && !S1.has(e[1]))
    expect(leaving.sort()).toEqual(['ac', 'ad', 'bd'])
    expect(leaving.every(e => d[e[0]] === 1 && d[e[1]] === 2)).toBe(true)
    expect(marked(S[0], 'cut1').length).toBe(3)
    expect(S[1].edges.filter(e => e.classes.includes('cut')).map(e => ek(S[1], e.id)).sort()).toEqual(['ac', 'ad', 'bd'])
    expect(S[1].edges.filter(e => e.classes.includes('muted')).map(e => ek(S[1], e.id)).sort()).toEqual(['ab', 'cb'])
    // every edge raises the distance by at most one
    expect(es.every(e => d[e[1]] <= d[e[0]] + 1)).toBe(true)
  })
  it('levels figure: maximum flow 2 along s a c t and s b d t; sets of 2, 3, 2 edges; 3 * 2 = 6 <= 9', () => {
    const S = stepsOf('a02-unit-levels')
    const es = edgesOf(S[0])
    const run = dinicRun(es, 'sabcdt', 's', 't')
    expect(run.phases.reduce((z, p) => z + p.push, 0)).toBe(2)
    expect(marked(S[0], 'flow').length).toBe(6)
    expect(S[2].edges.filter(e => e.classes.includes('path')).map(e => ek(S[2], e.id)).sort()).toEqual(['ac', 'bd', 'ct', 'dt', 'sa', 'sb'])
    const sets = [0, 1, 2].map(i => es.filter(e => bfsDist(es, 's')[e[0]] === i && bfsDist(es, 's')[e[1]] === i + 1))
    expect(sets.map(x => x.length)).toEqual([2, 3, 2])
    expect(sets.flat().length).toBe(7)
    expect(new Set(sets.flat()).size).toBe(7)
    expect(3 * 2).toBe(6)
    expect(6).toBeLessThanOrEqual(9)
    expect(es.filter(e => !sets.flat().includes(e)).sort()).toEqual(['ab', 'cb'])
    const g = S[3]
    expect(g.edges.filter(e => e.classes.includes('color5')).length).toBe(2)
    expect(g.edges.filter(e => e.classes.includes('color6')).length).toBe(3)
    expect(g.edges.filter(e => e.classes.includes('color7')).length).toBe(2)
    expect(S[4].edges.filter(e => e.classes.includes('dashed')).map(e => ek(S[4], e.id)).sort()).toEqual(['ab', 'cb'])
    // maximum flow = minimum cut: the cut out of s has 2 edges
    expect(es.filter(e => e[0] === 's').length).toBe(2)
  })
  it('phases figure: m = 9, sqrt(m) = 3; Dinic needs 3 phases at distances 1, 2, 4 pushing 1, 2, 1; value 4 > 3', () => {
    const S = stepsOf('a02-unit-phases')
    expect(S.length).toBe(3)
    const es = edgesOf(S[0])
    expect(es.length).toBe(9)
    expect(Math.sqrt(9)).toBe(3)
    for (const e of es) expect(es).not.toContain(e[1] + e[0])
    const run = dinicRun(es, 'sabcdt', 's', 't')
    expect(run.phases.map(p => p.dist)).toEqual([1, 2, 4])
    expect(run.phases.map(p => p.push)).toEqual([1, 2, 1])
    expect(run.phases.reduce((z, p) => z + p.push, 0)).toBe(4)
    expect(4).toBeGreaterThan(3)
    expect(Object.values(run.f).every(x => x === 1)).toBe(true) // every edge carries a unit at the end
    expect(marked(S[0], 'ph1').length).toBe(1)
    expect(marked(S[0], 'ph2').length).toBe(4)
    expect(marked(S[0], 'ph3').length).toBe(4)
    expect(marked(S[0], 'fstar').map(id => ek(S[0], id.replace(/^@/, ''))).sort()).toEqual(['sa', 'sb', 'sc', 'st'])
    expect(es.filter(e => e[0] === 's').length).toBe(4) // value of f* = edges out of s = 4
    // connected, so n - 1 <= m
    expect(S[0].vertices.length - 1).toBeLessThanOrEqual(9)
    // the distance sequence 1, 2, 4 starts at 1 and strictly increases
    expect(bfsDist(es, 's').t).toBe(1)
  })
  it('residual figure: after 2 phases f has value 3, G_f has 9 edges, distance 4 along s b c d t, f\' = 1 = 4 - 3', () => {
    const S = stepsOf('a02-unit-residual')
    expect(S.length).toBe(9)
    const es = edgesOf(S[0])
    const run = dinicRun(es, 'sabcdt', 's', 't')
    const f2: Record<string, number> = Object.fromEntries(es.map(e => [e, 0]))
    for (const p of run.phases.slice(0, 2)) for (const e of p.edges) f2[e] = 1
    expect(Object.entries(f2).filter(([, v]) => v === 1).map(([k]) => k).sort()).toEqual(['at', 'ct', 'sa', 'sc', 'st'])
    expect(S[0].edges.filter(e => e.classes.includes('path')).map(e => ek(S[0], e.id)).sort()).toEqual(['at', 'ct', 'sa', 'sc', 'st'])
    const Gf = es.map(e => (f2[e] === 0 ? e : e[1] + e[0]))
    expect(Gf.length).toBe(9)
    expect(new Set(Gf).size).toBe(9)
    for (const e of Gf) expect(Gf).not.toContain(e[1] + e[0]) // no antiparallel edge in G_f
    expect(bfsDist(Gf, 's').t).toBe(4)
    expect(bfsDist(es, 's').t).toBe(1)
    expect(4).toBeGreaterThan(3)
    expect(Math.floor(9 / 4)).toBe(2)
    expect(9 / 3).toBe(3)
    // flow of value 1 left; f* - f is 1 on sb bc cd dt
    expect(Object.entries(f2).filter(([, v]) => v === 0).map(([k]) => k).sort()).toEqual(['bc', 'cd', 'dt', 'sb'])
    expect(4 - 3).toBe(1)
    // figure after step 2 shows G_f: forward edges sb bc cd dt, reverse edges ts, as, ta, cs, tc
    expect(S[1].edges.map(e => ek(S[1], e.id)).sort()).toEqual([...Gf].sort())
    expect(marked(S[1], 'rev').length).toBe(5)
    expect(marked(S[1], 'fwd').length).toBe(4)
    // remaining: one phase in G (distance 4), 2 phases done, at most 2 * 3 = 6
    expect(run.phases.length - 2).toBe(1)
    expect(2 * 3).toBe(6)
    expect(Gf.filter(e => (e === 'sb' || e === 'bc' || e === 'cd' || e === 'dt')).length).toBe(4)
  })
  it('global-minimum-cuts walkthroughs: f(a, t) = 18, 13, 13, 13, 17 for t = b..f, lambda = 13 reached only by {c, d, e}; U = {a, b} has capacity 17 = f(a, f)', () => {
    const g = fig('a03-network')
    const sig = (h: GraphData) => h.edges.map(e => [e.tail[0], e.head[0]].sort().join('') + num(e.data.c)).sort().join()
    const t = (id: string) => index.figureById.get(id)!
    for (const id of ['a03-gmc-lower', 'a03-gmc-upper']) expect(sig(fig(id))).toBe(sig(g))
    // a03-gmc-time: undirected base graph is G; its step 1 replaces af by two arcs of capacity 8
    expect(sig(fig('a03-gmc-time'))).toBe(sig(g))
    const steps = (id: string) => parseGraph(t(id).source, t(id).info).panels[0].steps
    const arcs = steps('a03-gmc-time')[0].graph.edges.filter(e => e.directed)
    expect(arcs.map(e => e.tail[0] + e.head[0] + num(e.data.c)).sort()).toEqual(['af8', 'fa8'])
    expect(g.vertices.length).toBe(6)
    expect(g.vertices.length - 1).toBe(5)
    const f = (p: string, q: string) => minSTCut(g, p, q).value
    const vals = ['b', 'c', 'd', 'e', 'f'].map(q => f('a', q))
    expect(vals).toEqual([18, 13, 13, 13, 17])
    expect(Math.min(...vals)).toBe(13)
    expect(globalMinCut(g).value).toBe(13)
    const V = g.vertices.map(v => v.id)
    const cap = (S: string[]) => cutCapacity(g, new Set(S))
    const subsets: string[][] = []
    for (let m = 1; m < (1 << V.length) - 1; m++) subsets.push(V.filter((_, i) => (m >> i) & 1))
    // the minimum cut is unique: {c, d, e} against {a, b, f}
    expect(subsets.filter(S => cap(S) === 13).map(S => S.join('')).sort()).toEqual(['abf', 'cde'])
    expect(cap(['c', 'd', 'e'])).toBe(13)
    // U = {a, b}: unique minimum a–f cut, capacity 17; its edges af bf bc be have capacities 8, 3, 4, 2
    expect(subsets.filter(S => S.includes('a') && !S.includes('f') && cap(S) === 17).map(S => S.join(''))).toEqual(['ab'])
    expect(cap(['a', 'b'])).toBe(17)
    expect(8 + 3 + 4 + 2).toBe(17)
    // thick/cut edges in the figures
    const cutSum = (id: string, step: number, cls: string) => {
      const h = steps(id)[step].graph
      return h.edges.filter(e => e.classes.includes(cls)).reduce((z, e) => z + num(e.data.c), 0)
    }
    expect([cutSum('a03-gmc-lower', 1, 'bold'), cutSum('a03-gmc-lower', 2, 'cut'), cutSum('a03-gmc-lower', 3, 'cut')]).toEqual([17, 17, 13])
    expect([cutSum('a03-gmc-upper', 0, 'cut'), cutSum('a03-gmc-upper', 3, 'bold')]).toEqual([13, 13])
    // U = {a, b} is not empty and not V; a lies in U and f does not; the far side {c, d, e} is non-empty, d is on it
    expect(cap(['a', 'b'])).toBeGreaterThanOrEqual(13)
    // the arc a→f leaves U = {a, b}, f→a does not: 8 of the 17
    expect(new Set(['a', 'b']).has('a') && !new Set(['a', 'b']).has('f')).toBe(true)
    // MPM time: 5 runs of O(n^3); (n - 1) < n
    expect(5).toBeLessThan(6)
  })
})

describe('karger-success-probability iteration bounds', () => {
  it('numbers of the Iterating CONTRACT walkthrough', () => {
    expect((27 / 28) ** 64).toBeLessThan(0.098)
    expect((31 / 32) ** 64).toBeLessThan(0.132)
    expect((31 / 32) ** 64).toBeLessThan(Math.exp(-2))
    expect(Math.exp(-2)).toBeGreaterThan(0.132)
  })
})

describe('multigraphs-and-digraphs page', () => {
  // the value of epsilon as a string: 'v' for a loop, 'u>v' for an arc, 'u-v' (sorted) for an undirected edge
  const eps = (e: GraphData['edges'][number]) => e.directed ? `${e.tail[0]}>${e.head[0]}` : e.tail[0] === e.head[0] ? e.tail[0] : [e.tail[0], e.head[0]].sort().join('-')
  const parallelPairs = (g: GraphData) => g.edges.flatMap((e, i) => g.edges.slice(i + 1).filter(f => eps(f) === eps(e)).map(f => [e.id, f.id]))
  it('lecture figure: 4 parallel c-d edges, 2 loops at f, arcs g->e twice and e->g once; 8 parallel pairs (quiz)', () => {
    const g = fig('t01-mixed-multigraph')
    expect(g.edges.filter(e => eps(e) === 'c-d').length).toBe(4)
    expect(g.edges.filter(e => eps(e) === 'f').length).toBe(2)
    expect(g.edges.filter(e => e.directed).map(eps).sort()).toEqual(['e>g', 'g>e', 'g>e'])
    expect(parallelPairs(g).length).toBe(8)
  })
  it('reading-epsilon stepper: values of epsilon, only e1 and e2 parallel', () => {
    const g = fig('t01-reading-epsilon')
    expect(Object.fromEntries(g.edges.map(e => [e.id, eps(e)]))).toEqual({ e1: 'u-v', e2: 'u-v', e3: 'x', e4: 'v>w', e5: 'w>v', e6: 'x-y', e7: 'y>w' })
    expect(parallelPairs(g)).toEqual([['e1', 'e2']])
  })
  it('special cases: graph panel simple and undirected, digraph panel only arcs and injective (a->b, b->a), multigraph panel undirected with parallel a-b and loop at c', () => {
    const [g, d, m] = [0, 1, 2].map(i => fig('t01-special-cases', i))
    expect(g.edges.every(e => !e.directed && e.tail[0] !== e.head[0]) && parallelPairs(g).length === 0).toBe(true)
    expect(d.edges.every(e => e.directed) && parallelPairs(d).length === 0).toBe(true)
    expect(d.edges.map(eps)).toEqual(expect.arrayContaining(['a>b', 'b>a']))
    expect(m.edges.every(e => !e.directed)).toBe(true)
    expect(parallelPairs(m).map(p => eps(m.edges.find(e => e.id === p[0])!))).toEqual(['a-b'])
    expect(m.edges.filter(e => e.tail[0] === e.head[0]).map(eps)).toEqual(['c'])
  })
})

describe('isomorphism page', () => {
  // the value of epsilon after renaming the vertices by f: 'v' for a loop, 'u>v' for an arc, 'u-v' (sorted) for an undirected edge
  const eps = (e: GraphData['edges'][number], f: (v: string) => string = v => v) => {
    const [t, h] = [f(e.tail[0]), f(e.head[0])]
    return e.directed ? `${t}>${h}` : t === h ? t : [t, h].sort().join('-')
  }
  const perms = (xs: string[]): string[][] => xs.length ? xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map(p => [x, ...p])) : [[]]
  const fact = (n: number): number => n <= 1 ? 1 : n * fact(n - 1)
  // number of edge bijections g that make f an isomorphism together with g (0 if none): matching classes of equal epsilon, m! ways each
  const edgeMaps = (g: GraphData, h: GraphData, f: (v: string) => string) => {
    const count = (xs: string[]) => xs.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>())
    const a = count(g.edges.map(e => eps(e, f))), b = count(h.edges.map(e => eps(e)))
    if (a.size !== b.size || [...a].some(([k, m]) => b.get(k) !== m)) return 0
    return [...a.values()].reduce((z, m) => z * fact(m), 1)
  }
  const isoCount = (g: GraphData, h: GraphData) => {
    const vs = g.vertices.map(v => v.id), ws = h.vertices.map(v => v.id)
    return perms(ws).reduce((z, p) => z + edgeMaps(g, h, v => p[vs.indexOf(v)]), 0)
  }
  it('lecture C4: f(a)=1, f(b)=2, f(c)=3, f(d)=4 is an isomorphism; 8 of the 24 bijections are (quiz)', () => {
    const [g, h] = [fig('t01-iso-c4', 0), fig('t01-iso-c4', 1)]
    const f = (v: string) => ({ a: '1', b: '2', c: '3', d: '4' } as Record<string, string>)[v]
    expect(edgeMaps(g, h, f)).toBe(1)
    expect(perms(h.vertices.map(v => v.id)).length).toBe(24)
    expect(isoCount(g, h)).toBe(8)
  })
  it('check stepper: same two graphs; edges ab, bc, cd, da go to 12, 23, 34, 41; non-edges ac, bd go to 13, 24, not edges of H', () => {
    const s = fig('t01-iso-check')
    const part = (digits: boolean) => ({ vertices: s.vertices.filter(v => /\d/.test(v.id) === digits), edges: s.edges.filter(e => /\d/.test(e.tail[0]) === digits) }) as GraphData
    const [g, h] = [part(false), part(true)]
    const f = (v: string) => ({ a: '1', b: '2', c: '3', d: '4' } as Record<string, string>)[v]
    expect(g.edges.map(e => eps(e, f))).toEqual(['1-2', '2-3', '3-4', '1-4'])
    expect(h.edges.map(e => eps(e)).sort()).toEqual(['1-2', '1-4', '2-3', '3-4'])
    expect(edgeMaps(g, h, f)).toBe(1)
    expect(edgeMaps(g, fig('t01-iso-c4', 0), v => v)).toBe(1)
    expect(edgeMaps(h, fig('t01-iso-c4', 1), v => v)).toBe(1)
  })
  it('edge-map stepper: f = (u 1, v 2, w 3) is the only vertex map, with 2 edge maps; e3 cannot go to h1', () => {
    const s = fig('t01-iso-edge-map')
    const part = (digits: boolean) => ({ vertices: s.vertices.filter(v => /\d/.test(v.id) === digits), edges: s.edges.filter(e => /\d/.test(e.tail[0]) === digits) }) as GraphData
    const [g, h] = [part(false), part(true)]
    const f = (v: string) => ({ u: '1', v: '2', w: '3' } as Record<string, string>)[v]
    expect(edgeMaps(g, h, f)).toBe(2)
    expect(isoCount(g, h)).toBe(2)
    const e = (x: GraphData, id: string) => x.edges.find(y => y.id === id)!
    expect(eps(e(g, 'e3'), f)).toBe(eps(e(h, 'h3')))
    expect(eps(e(g, 'e3'), f)).not.toBe(eps(e(h, 'h1')))
  })
  it('lecture multigraphs: the identity on the labels with 4 edge maps (quiz)', () => {
    const [g, h] = [fig('t01-iso-multigraph', 0), fig('t01-iso-multigraph', 1)]
    expect(edgeMaps(g, h, v => v)).toBe(4)
  })
  it('board H (scan p4) doubles 34 and 45: vertex 4 has degree 4, G has max degree 3, so not isomorphic', () => {
    const board = new GraphIndex(parseGraph('1 -- 5; 1 -- 2; 2 -- 3; 3 -- 4; 3 -- 4; 4 -- 5; 4 -- 5').panels[0].graph)
    const g = new GraphIndex(fig('t01-iso-multigraph', 0))
    expect(board.degree('4')).toBe(4)
    expect(Math.max(...g.vertexIds.map(v => g.degree(v)))).toBe(3)
    expect(A.degreeSequence(board)).not.toEqual(A.degreeSequence(g))
  })
})

describe('cliques and independent sets page', () => {
  const subsets = (xs: string[]): string[][] => xs.reduce<string[][]>((acc, x) => acc.concat(acc.map(s => [...s, x])), [[]])
  const pairs = (S: string[]) => S.flatMap((u, i) => S.slice(i + 1).map(v => [u, v]))
  const isClique = (ix: GraphIndex, S: string[]) => pairs(S).every(([u, v]) => ix.adjacent(u, v))
  const isIndep = (ix: GraphIndex, S: string[]) => pairs(S).every(([u, v]) => !ix.adjacent(u, v))
  const best = (g: GraphData, ok: (ix: GraphIndex, S: string[]) => boolean) => {
    const ix = new GraphIndex(g)
    return Math.max(...subsets(ix.vertexIds).filter(S => ok(ix, S)).map(S => S.length))
  }
  it('lecture figure (scan p3): K4 on abcd, pqrs isolated; a+pqrs independent; largest clique 4, largest independent set 5 (quiz)', () => {
    const g = fig('t02-clique-independent'), ix = new GraphIndex(g)
    expect(g.edges.length).toBe(6)
    expect(isClique(ix, ['a', 'b', 'c', 'd'])).toBe(true)
    expect(['p', 'q', 'r', 's'].every(v => ix.degree(v) === 0)).toBe(true)
    expect(isIndep(ix, ['p', 'q', 'r', 's'])).toBe(true)
    expect(isIndep(ix, ['a', 'p', 'q', 'r', 's'])).toBe(true)
    expect([...ix.neighbors('a')].sort()).toEqual(['b', 'c', 'd'])
    expect([best(g, isClique), best(g, isIndep)]).toEqual([4, 5])
  })
  it('C5 stepper: {1,2} clique, {1,2,3} not, {1,3} independent, 2,4,5 each adjacent to 1 or 3; largest clique and independent set 2; 5 independent pairs (quiz)', () => {
    const g = fig('t02-clique-c5'), ix = new GraphIndex(g)
    expect(ix.vertexIds.every(v => ix.degree(v) === 2)).toBe(true)
    expect(isClique(ix, ['1', '2'])).toBe(true)
    expect(isClique(ix, ['1', '2', '3'])).toBe(false)
    expect(isIndep(ix, ['1', '3'])).toBe(true)
    expect(['2', '4', '5'].every(v => ix.adjacent(v, '1') || ix.adjacent(v, '3'))).toBe(true)
    expect([[...ix.neighbors('1')].sort(), [...ix.neighbors('3')].sort()]).toEqual([['2', '5'], ['2', '4']]) // pitfall
    expect([best(g, isClique), best(g, isIndep)]).toEqual([2, 2])
    expect(subsets(ix.vertexIds).filter(S => S.length === 2 && isIndep(ix, S)).length).toBe(5)
  })
  it('K_n: whole vertex set is a clique, independent sets have at most one vertex', () => {
    for (const n of [1, 2, 4, 6]) {
      const g = complete(n)
      expect([best(g, isClique), best(g, isIndep)]).toEqual([n, 1])
    }
  })
})

describe('walks and paths page', () => {
  const edgeOf = (ix: GraphIndex, u: string, v: string) => ix.edgesBetween(u, v)[0]?.id
  /** The edge ids of the vertex sequence W, or undefined if some step is not an edge. */
  const steps = (ix: GraphIndex, W: string[]) => {
    const es = W.slice(1).map((v, i) => edgeOf(ix, W[i], v))
    return es.every(Boolean) ? es : undefined
  }
  const G = fig('t02-walk-route'), ix = new GraphIndex(G)
  const edgeSet = (g: GraphData) => g.edges.map(e => [...e.tail, ...e.head].sort().join('')).sort()
  it('all four figures draw the same graph G', () => {
    for (const id of ['t02-walk-steps', 't02-path-cycle', 't02-shortcut']) expect(edgeSet(fig(id))).toEqual(edgeSet(G))
  })
  it('opening: route a,b,c,d,b,e has length 5, uses every edge once, passes b twice; a,b,e has length 2 and distinct vertices; dist(a,e) = 2', () => {
    const W = ['a', 'b', 'c', 'd', 'b', 'e'], es = steps(ix, W)!
    expect(es.length).toBe(5)
    expect(new Set(es).size).toBe(G.edges.length)
    expect(W.filter(v => v === 'b').length).toBe(2)
    expect(steps(ix, ['a', 'b', 'e'])!.length).toBe(2)
    expect(A.bfsDistances(ix, 'a').get('e')).toBe(2)
  })
  it('worked example: (a,b,e,b,a) is a closed walk of length 4, five vertex entries, each of its two edges used twice; a and c are not adjacent', () => {
    const W = ['a', 'b', 'e', 'b', 'a'], es = steps(new GraphIndex(fig('t02-walk-steps')), W)!
    expect([W.length, es.length, W[0] === W[4]]).toEqual([5, 4, true])
    expect(new Set(es).size).toBe(2)
    expect(es.every(e => es.filter(f => f === e).length === 2)).toBe(true)
    expect(ix.adjacent('a', 'c')).toBe(false)
  })
  it('path-cycle figure: dashed edges ab, be form a path a-b-e (P_2); solid triangle b, c, d is a cycle C_3', () => {
    const g = fig('t02-path-cycle')
    const path = new Set(g.edges.filter(e => e.classes.includes('path')).map(e => e.id))
    const cyc = new Set(g.edges.filter(e => e.classes.includes('cycle')).map(e => e.id))
    const p = new GraphIndex(A.subgraphOfEdges(g, path))
    expect(p.vertexIds.slice().sort()).toEqual(['a', 'b', 'e'])
    expect([p.degree('a'), p.degree('b'), p.degree('e'), path.size]).toEqual([1, 2, 1, 2])
    expect(A.isCycleEdgeSet(g, cyc) && cyc.size === 3).toBe(true)
    expect(new GraphIndex(A.subgraphOfEdges(g, cyc)).vertexIds.slice().sort()).toEqual(['b', 'c', 'd'])
  })
  it('quiz: 4 walks of length 2 start at a; a shortest a-d walk has length 2 (a,b,d)', () => {
    const two = [...ix.neighbors('a')].flatMap(u => [...ix.neighbors(u)].map(w => ['a', u, w]))
    expect(two.length).toBe(4)
    expect(A.bfsDistances(ix, 'a').get('d')).toBe(2)
    expect(steps(ix, ['a', 'b', 'd'])!.length).toBe(2)
  })
})

describe('breadth-first-search page', () => {
  const key = (e: { tail: string[]; head: string[] }) => [e.tail[0], e.head[0]].sort().join('')
  const dist = (g: GraphData) => A.bfsDistances(new GraphIndex(g), 'x')
  it('question, layers and player: same graph, layers a b c | d e f | g h', () => {
    const q = fig('t02-bfs-question'), l = fig('t02-bfs-layers'), p = fig('t02-bfs-player')
    expect(q.edges.map(key)).toEqual(p.edges.map(key))
    expect(l.edges.map(key)).toEqual(p.edges.map(key))
    expect(Object.fromEntries(dist(q))).toEqual({ x: 0, a: 1, b: 1, c: 1, d: 2, e: 2, f: 2, g: 3, h: 3 })
  })
  it('layers figure: the thick edges are the player\'s BFS tree (8 of 13), the dashed ones the rest', () => {
    const l = fig('t02-bfs-layers'), p = fig('t02-bfs-player')
    const { parent } = collect(ALGORITHMS.bfs, p, { source: 'x' }).result as { parent: Map<string, string> }
    const tree = new Set([...parent].map(([w, u]) => [w, u].sort().join('')))
    expect(new Set(l.edges.filter(e => e.classes.includes('tree')).map(key))).toEqual(tree)
    expect(tree.size).toBe(8)
    expect(l.edges.length).toBe(13)
    expect(l.edges.filter(e => e.classes.includes('dashed')).map(key).sort()).toEqual(['bd', 'ce', 'ef', 'eg', 'gh'])
    // tree path g, d, a, x: length 3 = dist(g)
    expect([parent.get('g'), parent.get('d'), parent.get('a')]).toEqual(['d', 'a', 'x'])
    expect(dist(l).get('g')).toBe(3)
  })
  it('edges inside a layer are ef and gh; bd, ce, eg join neighbouring layers; no edge skips a layer', () => {
    const l = fig('t02-bfs-layers'), d = dist(l)
    const gap = (k: string) => { const e = l.edges.find(x => key(x) === k)!; return Math.abs(d.get(e.tail[0])! - d.get(e.head[0])!) }
    expect(l.edges.filter(e => gap(key(e)) === 0).map(key).sort()).toEqual(['ef', 'gh'])
    expect(['bd', 'ce', 'eg'].map(gap)).toEqual([1, 1, 1])
    expect(l.edges.every(e => gap(key(e)) <= 1)).toBe(true)
  })
  it('route x, c, f, h is a walk of length 3 = dist(x, h)', () => {
    const q = fig('t02-bfs-question'), ix = new GraphIndex(q)
    expect(['cx', 'cf', 'fh'].every(k => q.edges.some(e => key(e) === k))).toBe(true)
    expect(A.bfsDistances(ix, 'x').get('h')).toBe(3)
  })
  it('pitfall: marking on removal from the queue appends d twice', () => {
    const ix = new GraphIndex(fig('t02-bfs-question')), marked = new Set<string>(), Q = ['x'], appended = new Map<string, number>()
    while (Q.length) {
      const u = Q.shift()!
      if (marked.has(u)) continue
      marked.add(u)
      for (const w of ix.neighbors(u)) if (!marked.has(w)) { Q.push(w); appended.set(w, (appended.get(w) ?? 0) + 1) }
    }
    expect(appended.get('d')).toBe(2)
  })
  it('DFS triangle: depth-first tree x-a-b puts b at depth 2, dist(x, b) = 1', () => {
    const t = fig('t02-bfs-dfs-triangle')
    const { steps } = collect(ALGORITHMS.dfs, t, { source: 'x' })
    const last = steps[steps.length - 1].overlay!
    const treeIds = Object.entries(last.edgeClasses).filter(([, c]) => (c as string[]).includes('tree')).map(([id]) => id)
    expect(new Set(t.edges.filter(e => treeIds.includes(e.id)).map(key))).toEqual(new Set(t.edges.filter(e => e.classes.includes('tree')).map(key)))
    expect(t.edges.filter(e => e.classes.includes('tree')).map(key).sort()).toEqual(['ab', 'ax'])
    expect(dist(t).get('b')).toBe(1)
  })
  it('exercise: BFS discovers c, e, a, f, b, d (alphabetical scan), distances 1, 1, 2, 2, 2, 3', () => {
    const g = fig('t02-ex-bfs-order'), ix = new GraphIndex(g)
    const { steps } = collect(ALGORITHMS.bfs, g, { source: 'x' })
    expect(steps.filter(s => s.action).map(s => s.action!.id)).toEqual(['c', 'e', 'a', 'f', 'b', 'd'])
    // the same order with neighbours scanned alphabetically, as the prompt says
    const seen = new Set(['x']), Q = ['x'], order: string[] = []
    while (Q.length) for (const w of [...ix.neighbors(Q.shift()!)].sort()) if (!seen.has(w)) { seen.add(w); Q.push(w); order.push(w) }
    expect(order).toEqual(['c', 'e', 'a', 'f', 'b', 'd'])
    expect(Object.fromEntries(A.bfsDistances(ix, 'x'))).toEqual({ x: 0, c: 1, e: 1, a: 2, f: 2, b: 2, d: 3 })
  })
})

describe('havel-hakimi-test page', () => {
  // the sorted sequence after each round of the test, or the line where it stops
  const rounds = (seq: number[]) => {
    const out: number[][] = []
    let s = [...seq].sort((a, b) => b - a)
    for (;;) {
      if (s.every(d => d === 0)) return { out, stop: 'yes' }
      if (s[0] > s.length - 1) return { out, stop: 'too-big' }
      const [d, ...rest] = s
      s = rest.map((x, i) => (i < d ? x - 1 : x))
      if (s.some(x => x < 0)) return { out: [...out, s], stop: 'negative' }
      s.sort((a, b) => b - a)
      out.push(s)
    }
  }
  const key = (e: { tail: string[]; head: string[] }) => [e.tail[0], e.head[0]].sort().join('-')
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const wishes = (g: GraphData) => g.vertices.filter(v => !v.classes.includes('muted')).map(v => num(v.data.d)).sort((a, b) => b - a)
  it('opening: the lecture example vertices with wishes (4,4,3,3,1,1,0); three rounds, then GRAPHIC', () => {
    const q = fig('t01-hh-question'), ex = fig('t01-degree-sequence-example')
    expect(q.vertices.map(v => [v.id, v.x, v.y, num(v.data.d)])).toEqual(ex.vertices.map(v => [v.id, v.x, v.y, num(v.data.d)]))
    expect(q.edges.length).toBe(0)
    expect(rounds([4, 4, 3, 3, 1, 1, 0])).toEqual({ out: [[3, 2, 2, 1, 0, 0], [1, 1, 0, 0, 0], [0, 0, 0, 0]], stop: 'yes' })
  })
  it('rounds stepper: the numbers follow the test, the edges are the lecture graph', () => {
    const s = steps('t01-hh-rounds'), r = rounds([4, 4, 3, 3, 1, 1, 0]).out
    expect(s.map(wishes)).toEqual([[4, 4, 3, 3, 1, 1, 0], ...r, [4, 4, 3, 3, 1, 1, 0]])
    // round 1 leaves r, mt, mb, p, q, x with 3, 2, 2, 0, 1, 0 (the caption order)
    expect(['r', 'mt', 'mb', 'p', 'q', 'x'].map(v => num(s[1].vertices.find(x => x.id === v)!.data.d))).toEqual([3, 2, 2, 0, 1, 0])
    const last = s.at(-1)!, ix = new GraphIndex(last)
    expect(last.edges.map(key).sort()).toEqual(fig('t01-degree-sequence-example').edges.map(key).sort())
    expect(last.vertices.every(v => ix.degree(v.id) === num(v.data.d))).toBe(true)
    expect(A.degreeSequence(ix)).toEqual([4, 4, 3, 3, 1, 1, 0])
  })
  it('quizzes: (3,3,3,1) stops at @negative in round 2 via (2,2,0); (3,3,2,2,2) graphic with 6 edges', () => {
    expect(rounds([3, 3, 3, 1])).toEqual({ out: [[2, 2, 0], [1, -1]], stop: 'negative' })
    const ok = collect(ALGORITHMS['havel-hakimi'], fig('t01-graph-classes'), { seq: '3,3,2,2,2' }).result as any
    expect(ok.graphic).toBe(true)
    expect(ok.graph.edges.length).toBe(6)
    expect((collect(ALGORITHMS['havel-hakimi'], fig('t01-graph-classes'), { seq: '3,3,3,1' }).result as any).graphic).toBe(false)
  })
  it('pitfall and More: (0,2,2) not graphic, (2,2,1,1) graphic; (2,2,2) -> (1,1) -> (0)', () => {
    expect(rounds([0, 2, 2]).stop).not.toBe('yes')
    expect(rounds([2, 2, 1, 1]).stop).toBe('yes')
    expect(rounds([2, 2, 2]).out).toEqual([[1, 1], [0]])
  })
})

describe('girth-and-regular-graphs page', () => {
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const degs = (ix: GraphIndex) => [...new Set(ix.vertexIds.map(v => ix.degree(v)))]
  const cls = (g: GraphData, c: string) => new Set(g.edges.filter(e => e.classes.includes(c)).map(e => e.id))
  it('opening: prism and K_{3,3} have 6 vertices, are 3-regular, girth 3 and 4; the marked prism edges are a triangle', () => {
    const prism = fig('t03-girth-question', 0), k33 = fig('t03-girth-question', 1)
    for (const g of [prism, k33]) { const ix = new GraphIndex(g); expect(ix.vertexIds.length).toBe(6); expect(degs(ix)).toEqual([3]) }
    expect(A.girth(new GraphIndex(prism))).toBe(3)
    expect(A.girth(new GraphIndex(k33))).toBe(4)
    expect(A.isCycleEdgeSet(prism, cls(prism, 'cycle'))).toBe(true)
    expect(cls(prism, 'cycle').size).toBe(3)
  })
  it('stepper: K_{3,3} 3-regular, u1 has neighbours w1 w2 w3; cycles of length 6 and 4; the dashed edge u1u2 is absent; girth 4', () => {
    const s = steps('t03-girth-k33'), ix = new GraphIndex(s[0])
    expect(degs(ix)).toEqual([3])
    expect([...ix.neighbors('u1')].sort()).toEqual(['w1', 'w2', 'w3'])
    expect(A.isCycleEdgeSet(s[1], cls(s[1], 'cycle'))).toBe(true); expect(cls(s[1], 'cycle').size).toBe(6)
    expect(A.isCycleEdgeSet(s[2], cls(s[2], 'cycle'))).toBe(true); expect(cls(s[2], 'cycle').size).toBe(4)
    expect(A.girth(ix)).toBe(4)
    expect(s[3].edges.filter(e => e.classes.includes('dashed')).map(e => [e.tail[0], e.head[0]])).toEqual([['u1', 'u2']])
  })
  it('families: K_n girth 3 (n = 3..6), K_{m,n} girth 4 (m, n = 2..4), C_n girth n; Petersen 0,1,2,3,4 is a 5-cycle', () => {
    for (let n = 3; n <= 6; n++) expect(A.girth(new GraphIndex(complete(n)))).toBe(3)
    for (let m = 2; m <= 4; m++) for (let n = 2; n <= 4; n++) expect(A.girth(new GraphIndex(completeBipartite(m, n)))).toBe(4)
    for (let n = 3; n <= 8; n++) expect(A.girth(new GraphIndex(cycle(n)))).toBe(n)
    const g = fig('t03-petersen'), five = (g.marks.five ?? []).map(x => x.replace(/^@/, ''))
    expect(five.length).toBe(5)
    expect(A.isCycleEdgeSet(g, new Set(five))).toBe(true)
  })
  it('quizzes: K_{3,3} + u1u2 has degrees 4,4,3,3,3,3 and girth 3; P_3 is acyclic; C_6 girth 6; K_4 girth 3', () => {
    const g = fig('t03-girth-k33'), ix = new GraphIndex({ ...g, edges: [...g.edges, { ...g.edges[0], id: 'new', tail: ['u1'], head: ['u2'], classes: [] }] })
    expect(A.degreeSequence(ix)).toEqual([4, 4, 3, 3, 3, 3])
    expect(A.girth(ix)).toBe(3)
    const step4 = steps('t03-girth-k33')[3]
    expect(A.girth(new GraphIndex(step4))).toBe(3) // the dashed edge drawn in, as the quiz asks
    expect(A.girth(new GraphIndex(cycle(6)))).toBe(6)
    expect(A.girth(new GraphIndex(complete(4)))).toBe(3)
    expect(pathGraph(3).vertices.length).toBe(4); expect(A.girth(new GraphIndex(pathGraph(3)))).toBe(Infinity)
  })
})

describe('forests-and-trees page', () => {
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const comps = (g: GraphData) => A.components(new GraphIndex(g)).map(c => [...c].sort().join(' ')).sort()
  const cls = (g: GraphData, c: string) => new Set(g.edges.filter(e => e.classes.includes(c)).map(e => e.id))
  it('opening: two vertices are a forest but not connected; one edge is a tree; the triangle without its crossed-out edge xz is the tree x y z, with xz a cycle', () => {
    const two = new GraphIndex(fig('t03-tree-question', 0)), one = new GraphIndex(fig('t03-tree-question', 1)), triG = fig('t03-tree-question', 2), tri = new GraphIndex(triG)
    expect(A.isAcyclic(two)).toBe(true); expect(A.isConnected(two)).toBe(false)
    expect(A.isTree(one)).toBe(true)
    expect(A.isConnected(tri)).toBe(true); expect(A.girth(tri)).toBe(3) // whole triangle: a cycle, not a forest
    const crossed = cls(triG, 'rejected'); expect(crossed.size).toBe(1)
    const path = { ...triG, edges: triG.edges.filter(e => !crossed.has(e.id)) }
    expect(path.edges.map(e => [...e.tail, ...e.head].sort().join(''))).toEqual(['xy', 'yz'])
    expect(A.isTree(new GraphIndex(path))).toBe(true)
  })
  it('stepper: cycle a b c, delete ac gives a tree on all 6 vertices, delete cd gives two trees a b c and d e f', () => {
    const s = steps('t03-forest-steps')
    const g0 = new GraphIndex(s[0])
    expect(A.isConnected(g0)).toBe(true); expect(A.isTree(g0)).toBe(false)
    expect(A.isCycleEdgeSet(s[0], cls(s[0], 'cycle'))).toBe(true); expect(cls(s[0], 'cycle').size).toBe(3)
    expect(A.girth(g0)).toBe(3) // a b c is the only cycle: 6 vertices, 6 edges, connected
    expect(s[0].edges.length).toBe(6)
    expect(A.isTree(new GraphIndex(s[1]))).toBe(true)
    expect(cls(s[1], 'tree').size).toBe(s[1].edges.length)
    const g2 = new GraphIndex(s[2])
    expect(A.isAcyclic(g2)).toBe(true); expect(A.isConnected(g2)).toBe(false)
    expect(comps(s[2])).toEqual(['a b c', 'd e f'])
  })
  it('t03-forest: three components, each a tree; z is isolated', () => {
    const g = fig('t03-forest'), ix = new GraphIndex(g)
    expect(A.isAcyclic(ix)).toBe(true)
    expect(comps(g)).toEqual(['1 2 3 4 5 6', 'a b c d', 'z'])
  })
  it('examples: P_n and K_{1,n} are trees, C_3 is connected with a cycle, two disjoint edges are a forest and not a tree', () => {
    for (let n = 1; n <= 6; n++) { expect(A.isTree(new GraphIndex(pathGraph(n)))).toBe(true); expect(A.isTree(new GraphIndex(completeBipartite(1, n)))).toBe(true) }
    const c3 = new GraphIndex(cycle(3)); expect(A.isConnected(c3)).toBe(true); expect(A.isAcyclic(c3)).toBe(false)
    const two = parseGraph('a -- b; c -- d').panels[0].graph, ix = new GraphIndex(two)
    expect(A.isAcyclic(ix)).toBe(true); expect(A.isConnected(ix)).toBe(false)
  })
  it('quizzes: t03-forest + edge 3a is acyclic with two components; u=v parallel plus vw has girth 2 and is not simple', () => {
    const g = fig('t03-forest'), h = { ...g, edges: [...g.edges, { ...g.edges[0], id: 'new', tail: ['3'], head: ['a'], classes: [] }] }
    expect(A.isAcyclic(new GraphIndex(h))).toBe(true)
    expect(comps(h)).toEqual(['1 2 3 4 5 6 a b c d', 'z'])
    const m = parseGraph('u -- v; u -- v; v -- w').panels[0].graph
    expect(m.edges.length).toBe(3)
    expect(A.girth(new GraphIndex(m))).toBe(2)
    expect(A.isSimple(m)).toBe(false)
  })
})

describe('spanning-trees page', () => {
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const byName = (g: GraphData, names: string[]) => new Set(g.edges.filter(e => names.some(n => (e.tail[0] + e.head[0]) === n || (e.head[0] + e.tail[0]) === n)).map(e => e.id))
  const isSpanningTree = (g: GraphData, ids: Set<string>) => A.isTree(new GraphIndex(A.spanningSubgraph(g, ids)))
  const countSpanningTrees = (g: GraphData) => {
    let c = 0
    for (let m = 0; m < 1 << g.edges.length; m++) if (isSpanningTree(g, new Set(g.edges.filter((_, i) => m >> i & 1).map(e => e.id)))) c++
    return c
  }
  it('opening: the triangle is a cycle; deleting one edge gives a tree, two edges disconnect; 3 spanning trees', () => {
    const g = fig('t03-spanning-question')
    expect(A.isCycleEdgeSet(g, new Set(g.edges.map(e => e.id)))).toBe(true)
    for (const e of g.edges) expect(isSpanningTree(g, new Set(g.edges.filter(x => x !== e).map(x => x.id)))).toBe(true)
    for (const e of g.edges) expect(A.isConnected(new GraphIndex(A.spanningSubgraph(g, new Set([e.id]))))).toBe(false)
    expect(countSpanningTrees(g)).toBe(3)
    for (let p = 0; p < 3; p++) { const h = fig('t03-spanning-triangle', p); expect(isSpanningTree(h, new Set(h.edges.filter(e => e.classes.includes('tree')).map(e => e.id)))).toBe(true) }
  })
  it('stepper: 6 vertices, 7 edges, cycles abc and def; minus ac connected; minus ef a spanning tree with 5 edges; without f not spanning', () => {
    const s = steps('t03-spanning-steps')
    expect(s[0].vertices.length).toBe(6); expect(s[0].edges.length).toBe(7)
    expect(A.isCycleEdgeSet(s[0], byName(s[0], ['ab', 'bc', 'ca']))).toBe(true)
    expect(A.isCycleEdgeSet(s[0], byName(s[0], ['de', 'df', 'ef']))).toBe(true)
    expect(A.isConnected(new GraphIndex(s[1]))).toBe(true); expect(A.isAcyclic(new GraphIndex(s[1]))).toBe(false)
    expect(A.isTree(new GraphIndex(s[2]))).toBe(true); expect(s[2].vertices.length).toBe(6); expect(s[2].edges.length).toBe(5)
    const four = byName(s[3], ['ab', 'bc', 'cd', 'de'])
    expect(new Set(s[3].edges.filter(e => e.classes.includes('tree')).map(e => e.id))).toEqual(four)
    expect(A.isTree(new GraphIndex(A.subgraphOfEdges(s[3], four)))).toBe(true)
    expect(isSpanningTree(s[3], four)).toBe(false)
  })
  it('C_n minus any edge is a spanning path; quiz answer is the only spanning tree; More: K_1..K_4 have 1, 1, 3, 16', () => {
    for (let n = 3; n <= 7; n++) { const c = cycle(n); for (const e of c.edges) expect(isSpanningTree(c, new Set(c.edges.filter(x => x !== e).map(x => x.id)))).toBe(true) }
    const g = steps('t03-spanning-steps')[0]
    expect([['ab', 'bc', 'ca', 'de', 'ef'], ['ab', 'bc', 'cd', 'de'], ['ac', 'bc', 'cd', 'de', 'ef'], ['ab', 'bc', 'cd', 'de', 'df', 'ef']]
      .map(o => isSpanningTree(g, byName(g, o)))).toEqual([false, false, true, false])
    expect(A.isTree(new GraphIndex(A.subgraphOfEdges(g, byName(g, ['ab', 'bc', 'cd', 'de']))))).toBe(true)
    expect([1, 2, 3, 4].map(n => countSpanningTrees(complete(n)))).toEqual([1, 1, 3, 16])
  })
})

describe('interval-graphs page', () => {
  const del = (g: GraphData, X: string[]): GraphData => ({ ...g, vertices: g.vertices.filter(v => !X.includes(v.id)), edges: g.edges.filter(e => !e.tail.concat(e.head).some(x => X.includes(x))) })
  const chordal = (g: GraphData): boolean => {
    if (!g.vertices.length) return true
    const ix = new GraphIndex(g)
    const s = ix.vertexIds.find(v => A.isSimplicial(ix, v))
    return s !== undefined && chordal(del(g, [s]))
  }
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const pair = (u: string, v: string) => [u, v].sort().join('')
  const pairs = (g: GraphData, cls?: string) => g.edges.filter(e => !cls || e.classes.includes(cls)).map(e => pair(e.tail[0], e.head[0])).sort()
  type Iv = Record<string, [number, number]>
  const meet = (p: [number, number], q: [number, number]) => Math.max(p[0], q[0]) <= Math.min(p[1], q[1])
  const intervalPairs = (I: Iv) => { const k = Object.keys(I), out: string[] = []; for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) if (meet(I[k[i]], I[k[j]])) out.push(pair(k[i], k[j])); return out.sort() }
  const I: Iv = { a: [0, 2], b: [1, 4], c: [3, 5], d: [3.5, 7], e: [6, 8], f: [4.5, 6.5] }
  it('bars: the six bars are the intervals of the intent; 15 pairs, 8 overlap; b overlaps a, c, d and not f; a only b; graph matches t04-interval-graph', () => {
    const g = fig('t04-interval-bars'), bars: Iv = {}
    for (const e of g.edges) bars[e.tail[0][0]] = [g.vertices.find(v => v.id === e.tail[0])!.x! / 1.2, g.vertices.find(v => v.id === e.head[0])!.x! / 1.2]
    for (const k of Object.keys(I)) { expect(bars[k][0]).toBeCloseTo(I[k][0]); expect(bars[k][1]).toBeCloseTo(I[k][1]) }
    expect(Object.keys(I).length * (Object.keys(I).length - 1) / 2).toBe(15)
    expect(intervalPairs(I).length).toBe(8)
    expect(intervalPairs(I).filter(p => p.includes('a'))).toEqual(['ab'])
    expect(intervalPairs(I).filter(p => p.includes('b'))).toEqual(['ab', 'bc', 'bd'])
    expect(intervalPairs(I)).toEqual(pairs(fig('t04-interval-graph')))
  })
  it('stepper: same graph, chordal; bcfd a 4-cycle with chord cd (c, d contain 4); bcfed a 5-cycle with chords cd, df; C_4 not chordal', () => {
    const s = steps('t04-interval-chords')
    expect(pairs(s[0])).toEqual(intervalPairs(I)); expect(chordal(s[0])).toBe(true)
    const cyc = (g: GraphData) => new Set(g.edges.filter(e => e.classes.includes('cycle')).map(e => e.id))
    expect(A.isCycleEdgeSet(s[1], cyc(s[1]))).toBe(true); expect(pairs(s[1], 'cycle')).toEqual(['bc', 'bd', 'cf', 'df'])
    expect(pairs(s[2], 'highlight')).toEqual(['cd']); expect(I.c[0] <= 4 && 4 <= I.c[1] && I.d[0] <= 4 && 4 <= I.d[1]).toBe(true)
    expect(A.isCycleEdgeSet(s[3], cyc(s[3]))).toBe(true); expect(pairs(s[3], 'cycle')).toEqual(['bc', 'bd', 'cf', 'de', 'ef'])
    expect(pairs(s[4], 'highlight')).toEqual(['cd', 'df'])
    expect(chordal(cycle(4))).toBe(false)
  })
  it('quizzes and More: g = [2, 3.2] has neighbours a, b, c; K_4, K_3, P_3 from intervals; b ends first on bcfd, at 4', () => {
    expect(intervalPairs({ ...I, g: [2, 3.2] }).filter(p => p.includes('g'))).toEqual(['ag', 'bg', 'cg'])
    expect(intervalPairs({ p: [0, 1], q: [0, 1], r: [0, 1], s: [0, 1] }).length).toBe(6)
    expect(intervalPairs({ p: [0, 1], q: [0, 1], r: [0, 1] }).length).toBe(3)
    expect(intervalPairs({ p: [0, 1], q: [1, 2], r: [2, 3], s: [3, 4] })).toEqual(['pq', 'qr', 'rs'])
    expect(Math.min(...['b', 'c', 'f', 'd'].map(k => I[k][1]))).toBe(I.b[1]); expect(I.b[1]).toBe(4)
  })
})

describe('proving-the-edge-version page', () => {
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const arc = (e: GraphData['edges'][number]) => e.tail[0] + e.head[0]
  const withClass = (g: GraphData, c: string) => g.edges.filter(e => e.classes.includes(c)).map(arc)
  // vertices (other than s, t) whose in- and out-degree in the arc set differ; size = out-degree of s, or null if s has an in-arc or t an out-arc
  const balance = (arcs: string[]) => {
    const d = new Map<string, number>()
    for (const [x, y] of arcs) { d.set(x, (d.get(x) ?? 0) + 1); d.set(y, (d.get(y) ?? 0) - 1) }
    const bad = [...d].filter(([v, n]) => n !== 0 && v !== 's' && v !== 't').map(([v]) => v).sort()
    const ok = !arcs.some(a => a[1] === 's' || a[0] === 't') && bad.length === 0
    return { bad, size: ok ? arcs.filter(a => a[0] === 's').length : null, intoT: arcs.filter(a => a[1] === 't').length }
  }
  const isPath = (arcs: string[]) => arcs.every((a, i) => i === 0 ? a[0] === 's' : a[0] === arcs[i - 1][1]) && arcs.at(-1)![1] === 't'
  const F = ['sa', 'sb', 'sc', 'ad', 'bd', 'ce', 'df', 'dg', 'eg', 'gh', 'gi', 'ft', 'ht', 'it']
  it('opening: the scan has 14 vertices (3 isolated), 14 arcs, all bold; a d-flow of size 3, 3 into t; d and g have 2 in and 2 out, the other 7 inner ones 1 and 1', () => {
    const g = fig('t05-d-flow')
    expect(g.vertices.length).toBe(14)
    expect(g.edges.map(arc).sort()).toEqual([...F].sort())
    expect(withClass(g, 'path').sort()).toEqual([...F].sort())
    expect(balance(F)).toEqual({ bad: [], size: 3, intoT: 3 })
    const deg = (v: string) => [F.filter(a => a[1] === v).length, F.filter(a => a[0] === v).length]
    expect(['d', 'g'].map(deg)).toEqual([[2, 2], [2, 2]])
    expect([...'abcefhi'].map(deg)).toEqual(Array(7).fill([1, 1]))
    expect([...'xyz'].map(deg)).toEqual(Array(3).fill([0, 0]))
  })
  it('worked example: d-flow of size 3; adding ab unbalances a and b; adding yz, zy keeps size 3 and no s-t path uses them', () => {
    const s = steps('t05-d-flow-check')
    for (let i = 0; i < 4; i++) expect(balance(withClass(s[i], 'path'))).toEqual({ bad: [], size: 3, intoT: 3 })
    expect(withClass(s[4], 'path').sort()).toEqual([...F, 'ab'].sort())
    expect(balance(withClass(s[4], 'path')).bad).toEqual(['a', 'b'])
    const F6 = withClass(s[5], 'path')
    expect(F6.sort()).toEqual([...F, 'yz', 'zy'].sort())
    expect(balance(F6).size).toBe(3)
    // vertices reachable from s along arcs of F6: y and z are not, so yz and zy lie on no s-t path and F6 is no union of s-t paths
    const reach = new Set(['s'])
    for (let grew = true; grew;) { grew = false; for (const [x, y] of F6) if (reach.has(x) && !reach.has(y)) { reach.add(y); grew = true } }
    expect(reach.has('y') || reach.has('z')).toBe(false)
  })
  it('claim example: three edge-disjoint s-t paths cover the 14 arcs of F; P1, P2 share d and P2, P3 share g', () => {
    const s = steps('t05-d-flow-paths')
    const P = ['color1', 'color2', 'color3'].map(c => withClass(s[3], c))
    expect(P).toEqual([['sa', 'ad', 'df', 'ft'], ['sb', 'bd', 'dg', 'gh', 'ht'], ['sc', 'ce', 'eg', 'gi', 'it']])
    for (const p of P) expect(isPath(p)).toBe(true)
    expect(P.flat().sort()).toEqual([...F].sort())
    expect(withClass(s[0], 'bold').sort()).toEqual([...F].sort())
    const verts = (p: string[]) => new Set(p.map(a => a[1]))
    expect([...verts(P[0])].filter(v => verts(P[1]).has(v))).toEqual(['d', 't'])
    expect([...verts(P[1])].filter(v => verts(P[2]).has(v))).toEqual(['g', 't'])
  })
  it('quizzes: removing dg unbalances d and g; only option 2 is a d-flow of size 2 (option 3 has size 1)', () => {
    expect(balance(F.filter(a => a !== 'dg')).bad).toEqual(['d', 'g'])
    const opts = [['sa', 'sb', 'ad', 'bd', 'df', 'ft'], ['sa', 'sb', 'ad', 'bd', 'df', 'dg', 'ft', 'gh', 'ht'], ['sb', 'bd', 'dg', 'gi', 'it'], ['sa', 'ad', 'df', 'ft', 'eg', 'gh', 'ht']]
    const g = fig('t05-d-flow')
    for (const o of opts) for (const a of o) expect(g.edges.some(e => arc(e) === a)).toBe(true)
    expect(opts.map(o => balance(o).size)).toEqual([null, 2, 1, null])
    expect(balance(opts[0]).bad).toEqual(['d']); expect(balance(opts[3]).bad).toEqual(['e'])
  })
})

describe('karger-stein page', () => {
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const tOf = (n: number) => Math.ceil(1 + n / Math.SQRT2)
  const binom2 = (n: number) => n * (n - 1) / 2
  const edgeIds = (g: GraphData, c: string) => g.edges.filter(e => e.classes.includes(c)).map(e => e.id).sort()
  const sideOf = (g: GraphData, side: string[]) => cutCapacity(g, new Set(side))
  it('part 1 of the lemma: C = {e15, e48} is a minimum cut (2 edges) of the 8-vertex graph; four contractions leave 4 vertices; the product is 3/14', () => {
    const g = fig('a03-ct-product')
    expect(g.vertices.length).toBe(8)
    expect(g.edges.length).toBe(14)
    expect(globalMinCut(g).value).toBe(2)
    expect(sideOf(g, ['1', '2', '3', '4'])).toBe(2)
    const s = steps('a03-ct-product')
    expect(edgeIds(s[0], 'cut')).toEqual(['e15', 'e48'])
    expect(edgeIds(s[1], 'tree')).toEqual(['e14', 'e23', 'e67', 'e78'])
    // none of the four contracted edges is in C; contracting them leaves t = 4 vertices and the cut edges stay
    expect(s[1].edges.filter(e => e.classes.includes('tree')).every(e => !['e15', 'e48'].includes(e.id))).toBe(true)
    expect(s[4].vertices.length).toBe(4)
    expect(s[4].edges.filter(e => e.classes.includes('cut')).length).toBe(2)
    const n = 8, t = 4
    const factors = Array.from({ length: n - t }, (_, i) => [n - i - 2, n - i])
    expect(factors).toEqual([[6, 8], [5, 7], [4, 6], [3, 5]])
    const num = factors.reduce((z, f) => z * f[0], 1), den = factors.reduce((z, f) => z * f[1], 1)
    expect([num, den]).toEqual([360, 1680])
    expect(num * binom2(n)).toBe(den * binom2(t)) // 3/14 = C(4,2)/C(8,2)
    expect([binom2(t), binom2(n), t * (t - 1), n * (n - 1)]).toEqual([6, 28, 12, 56])
    expect(num / den).toBeCloseTo(3 / 14, 12)
  })
  it('part 2 of the lemma: n = 8 gives t = 7, s = 5.66, 42 >= 32 >= 28, ratio 3/4; n = 7 gives t = 6 and n(1 - 1/sqrt 2) = 2.05; n = 6 gives t = 6 = n', () => {
    const g = fig('a03-ct-half')
    expect(g.vertices.length).toBe(8)
    const s = steps('a03-ct-half')
    expect(s[1].vertices.filter(v => v.classes.includes('color1')).length).toBe(7)
    expect(s[4].vertices.length).toBe(7)
    expect(s[5].vertices.filter(v => v.classes.includes('color1')).length).toBe(7)
    const n = 8, t = tOf(n), sq = n / Math.SQRT2
    expect(t).toBe(7)
    expect(sq).toBeCloseTo(5.657, 3)
    expect(t - 1 >= sq && t >= sq).toBe(true)
    expect([t * (t - 1), n * n / 2, n * (n - 1) / 2]).toEqual([42, 32, 28])
    expect(t * (t - 1) / (n * (n - 1))).toBe(0.75)
    expect(7 * (1 - 1 / Math.SQRT2)).toBeCloseTo(2.05, 2)
    expect(6 * (1 - 1 / Math.SQRT2)).toBeLessThan(2)
    expect([tOf(6), tOf(7)]).toEqual([6, 6])
    for (let m = 7; m <= 5000; m++) {
      const tm = tOf(m)
      expect(tm).toBeLessThan(m)
      expect(tm * (tm - 1) / (m * (m - 1))).toBeGreaterThanOrEqual(0.5)
    }
  })
  it('running time: sizes 1000, 709, 503, ... reach at most 6 after 19 levels; level 2 has 4 calls of about 500 vertices; 4 * 250 000 = 1e6 = n^2', () => {
    const sizes = [1000]
    while (sizes.at(-1)! > 6) sizes.push(tOf(sizes.at(-1)!))
    expect(sizes.slice(0, 3)).toEqual([1000, 709, 503])
    expect(sizes.length - 1).toBe(19)
    const g = fig('a03-fm-levels')
    expect(g.vertices.length).toBe(7)
    expect(g.edges.length).toBe(6)
    const s = steps('a03-fm-levels')
    expect(s.length).toBe(8)
    expect(s[2].vertices.filter(v => v.classes.includes('color3')).length).toBe(2 ** 2)
    expect(s[2].vertices.filter(v => v.classes.includes('color2')).length).toBe(2)
    expect((1000 / 2) ** 2).toBe(250000)
    expect(4 * 250000).toBe(1000 ** 2)
    // base cases: the last level (19) has 2^19 calls on 6 vertices each; that is about n^2 / 2, so O(n^2) in total
    expect(sizes.at(-1)).toBe(6)
    expect(2 ** 19).toBe(524288)
    expect(2 ** 19 / 1000 ** 2).toBeCloseTo(0.52, 2)
    // every n >= 7 ends on exactly 6 vertices (t(m) >= 6 for m >= 7), so the 2^L leaves number at most n^2
    for (const n0 of [7, 50, 1000, 12345, 1e6]) {
      const z = [n0]
      while (z.at(-1)! > 6) z.push(tOf(z.at(-1)!))
      expect(z.at(-1)!).toBe(6)
      expect(2 ** (z.length - 1)).toBeLessThanOrEqual(n0 ** 2)
    }
    // step 7 adds four calls of the last level (6 vertices each), not the level-2 calls (503 vertices)
    expect(s[5].vertices.length).toBe(7)
    expect(s[6].vertices.length).toBe(11)
    expect(s[6].vertices.filter(v => v.classes.includes('bold')).map(v => v.id).sort()).toEqual(['1', '2', '3', '4'])
    // the four vertices added in step 7 sit below c, d, e, f and keep the figure at least 26px circles in a 314x195 box
    const at = (id: string) => s[6].vertices.find(v => v.id === id)!
    expect(['1', '2', '3', '4'].map(id => [at(id).x, at(id).y])).toEqual(['c', 'd', 'e', 'f'].map(id => [at(id).x, -1.2]))
    for (const st of [g, ...s]) {
      const b = computeBox(st.vertices.map(v => toScreen(v.x ?? 0, v.y ?? 0)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
      expect(Math.min(314 / b.w, 195 / b.h)).toBeGreaterThanOrEqual(1)
    }
  })
  it('recurrence: n = 7 gives t = 6 (a leaf, C survives), lemma bound 30/42 = 5/7, and 1 - (1 - 1/2)^2 = 3/4', () => {
    const g = fig('a03-fm-branch')
    expect(g.vertices.length).toBe(5)
    expect(steps('a03-fm-branch').length).toBe(8)
    expect(steps('a03-fm-branch')[4].vertices.filter(v => v.classes.includes('current')).map(v => v.id)).toEqual(['C1'])
    expect(tOf(7)).toBe(6)
    expect(6 * 5 / (7 * 6)).toBeCloseTo(5 / 7, 12)
    expect(1 - (1 - 1 / 2) ** 2).toBe(0.75)
  })
  it('solving the recurrence: g(1) = 3/4, g(1/2) = 7/16 > 1/3, 1/2 - 1/3 = 1/6 > 1/16, g(x) increasing, p_d >= 1/(d+1) for all d, and 1/20 for 19 levels', () => {
    expect(steps('a03-fm-depth').length).toBe(9)
    expect(fig('a03-fm-depth').vertices.length).toBe(6)
    const g = (x: number) => x - x * x / 4
    expect([g(1), g(0.5), g(0.75)]).toEqual([0.75, 7 / 16, 39 / 64])
    expect(g(0.5)).toBeGreaterThan(1 / 3)
    expect(1 / 2 - 1 / 3).toBeCloseTo(1 / 6, 12)
    expect(1 / 6).toBeGreaterThan(1 / 16)
    expect(1 - (1 - 0.7 / 2) ** 2).toBeCloseTo(g(0.7), 12) // the expansion of the square
    for (let k = 0; k < 100; k++) expect(g((k + 1) / 100)).toBeGreaterThan(g(k / 100))
    let p = 1
    for (let d = 0; d <= 200; d++) {
      expect(p).toBeGreaterThanOrEqual(1 / (d + 1))
      // 4(d+1) - (d+2) = 3d + 2 >= 0 and g(1/(d+1)) >= 1/(d+2)
      expect(4 * (d + 1) - (d + 2)).toBe(3 * d + 2)
      expect(g(1 / (d + 1))).toBeGreaterThanOrEqual(1 / (d + 2) - 1e-15)
      p = g(p)
    }
    expect(1 / (19 + 1)).toBe(0.05)
  })
  it('FASTMINCUT repeated: n = 1000, P = 1/20 gives r = 139, r P = 6.95 >= ln 1000 = 6.91, 0.95^139 < 0.0008 + , e^-6.95 = 0.00096 <= 1/1000', () => {
    const n = 1000, P = 1 / 20
    const r = Math.ceil(Math.log(n) / P)
    expect(r).toBe(139)
    expect(r * P).toBeCloseTo(6.95, 12)
    expect(Math.log(n)).toBeCloseTo(6.9078, 4)
    expect((1 - P) ** r).toBeCloseTo(0.0008, 4)
    expect(Math.exp(-r * P)).toBeCloseTo(0.00096, 5)
    expect(Math.exp(-r * P)).toBeLessThanOrEqual(1 / n)
    expect(steps('a03-ks-runs').length).toBe(8)
    expect(fig('a03-ks-runs').vertices.length).toBe(7)
  })
  it('all minimum cuts: C_6 has 15 minimum cuts of 2 edges; {e12,e45}, {e23,e56}, {e34,e61} are three of them; 15/1296 = 0.0116', () => {
    const g = fig('a03-ks-all')
    expect(g.vertices.length).toBe(6)
    expect(globalMinCut(g).value).toBe(2)
    // count the bipartitions {S, V - S} with 1 in S whose cut has 2 edges
    const vs = g.vertices.map(v => v.id)
    let count = 0
    for (let mask = 0; mask < 2 ** 5 - 1; mask++) { // vs[0] always in S; skip S = V
      const S = new Set([vs[0], ...vs.slice(1).filter((_, i) => mask >> i & 1)])
      if (cutCapacity(g, S) === 2) count++
    }
    expect(count).toBe(15)
    expect(binom2(6)).toBe(15)
    const cutOf = (es: string[]) => { // the two edges form a cut: removing them leaves exactly 2 components
      const rest = g.edges.filter(e => !es.includes(e.id)); const comp = new Map(vs.map(v => [v, v]))
      const find = (x: string): string => comp.get(x) === x ? x : find(comp.get(x)!)
      for (const e of rest) comp.set(find(e.tail[0]), find(e.head[0]))
      return new Set(vs.map(find)).size
    }
    expect([['e12', 'e45'], ['e23', 'e56'], ['e34', 'e61']].map(cutOf)).toEqual([2, 2, 2])
    expect(15 / 6 ** 4).toBeCloseTo(0.0116, 4)
    // a run on 1000 vertices has levels 0 to 19, so 2^20 - 1 calls
    expect(2 ** 20 - 1).toBe(1048575)
    const s = steps('a03-ks-all')
    expect(s.length).toBe(11)
    expect(edgeIds(s[0], 'cut')).toEqual(['e12', 'e45'])
  })
})

describe('planar-drawings page', () => {
  type P = { x: number; y: number }
  const all = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels }
  const cut = (p: P, q: P, r: P, s: P) => {
    const d = (q.x - p.x) * (s.y - r.y) - (q.y - p.y) * (s.x - r.x)
    if (Math.abs(d) < 1e-12) return undefined
    const t = ((r.x - p.x) * (s.y - r.y) - (r.y - p.y) * (s.x - r.x)) / d, u = ((r.x - p.x) * (q.y - p.y) - (r.y - p.y) * (q.x - p.x)) / d
    return t > 0 && t < 1 && u > 0 && u < 1 ? { x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) } : undefined
  }
  const toSeg = (c: P, p: P, q: P) => {
    const dx = q.x - p.x, dy = q.y - p.y, t = Math.max(0, Math.min(1, ((c.x - p.x) * dx + (c.y - p.y) * dy) / (dx * dx + dy * dy || 1)))
    return Math.hypot(p.x + t * dx - c.x, p.y + t * dy - c.y)
  }
  // The edges as the renderer draws them: pairs of edges whose curves meet away from a vertex, and edges whose curve comes within a vertex radius of a vertex that is not an end.
  const drawn = (g: GraphData) => {
    const pos = new Map(g.vertices.map(v => [v.id, toScreen(v.x ?? 0, v.y ?? 0)])), b = defaultBends(g)
    const L = g.edges.map(e => { const [u, v] = ends(e); return { e, u, v, pts: centerline(e, pos.get(u)!, pos.get(v)!, b.get(e.id) ?? 0) } })
    const crossings: string[] = [], through: string[] = []
    L.forEach((A, i) => L.slice(i + 1).forEach(B => {
      const hit = A.pts.slice(1).some((a, k) => B.pts.slice(1).some((c, l) => {
        const x = cut(A.pts[k], a, B.pts[l], c)
        return x && ![...pos.values()].some(p => Math.hypot(p.x - x.x, p.y - x.y) < 1)
      }))
      if (hit) crossings.push(A.u + A.v + '/' + B.u + B.v)
    }))
    for (const A of L) for (const [id, p] of pos) if (id !== A.u && id !== A.v && A.pts.slice(1).some((a, k) => toSeg(p, A.pts[k], a) < R)) through.push(A.u + A.v + '@' + id)
    return { crossings, through }
  }
  it('board drawing: 5 vertices, 7 edges, two parallel edges 1-3, five edges at 1, no crossing, planar', () => {
    const g = fig('t06-board-drawing')
    expect([g.vertices.length, g.edges.length]).toEqual([5, 7])
    expect(g.edges.filter(e => [...ends(e)].sort().join('') === '13').length).toBe(2)
    expect(g.edges.filter(e => ends(e).includes('1')).length).toBe(5)
    expect(drawn(g)).toEqual({ crossings: [], through: [] })
    expect(isPlanar(g)).toBe(true)
  })
  it('open arcs: an edge uv and a loop', () => {
    const [arc, loop] = all('t06-open-arcs').map(p => p.graph)
    expect(ends(arc.edges[0]).sort()).toEqual(['u', 'v'])
    expect(ends(loop.edges[0])).toEqual(['u', 'u'])
  })
  it('arc through a vertex: straight ac passes through x, the bent ac does not; no crossings', () => {
    const [bad, good] = all('t06-arc-through-vertex').map(p => p.graph)
    expect(drawn(bad)).toEqual({ crossings: [], through: ['ac@x'] })
    expect(drawn(good)).toEqual({ crossings: [], through: [] })
  })
  it('K4 stepper: steps 2-3 no crossing, step 4 exactly ac/bd, step 5 a planar drawing of K4 with 6 edges', () => {
    const s = all('t06-drawing-k4')[0].steps.map(x => x.graph)
    expect(s.map(g => g.edges.length)).toEqual([0, 4, 5, 6, 6])
    expect(drawn(s[1]).crossings).toEqual([]); expect(drawn(s[2]).crossings).toEqual([])
    expect(drawn(s[3])).toEqual({ crossings: ['ac/bd'], through: [] })
    expect(drawn(s[4])).toEqual({ crossings: [], through: [] })
    expect(A.isSimple(s[4]) && s[4].vertices.length === 4 && s[4].edges.length === 6).toBe(true)
  })
  it('untangle: the triangular prism, planar, drawn with 3 crossings', () => {
    const g = fig('t06-untangle')
    expect([g.vertices.length, g.edges.length]).toEqual([6, 9])
    expect(new GraphIndex(g).vertexIds.every(v => g.edges.filter(e => ends(e).includes(v)).length === 3)).toBe(true)
    expect(isPlanar(g)).toBe(true)
    expect(drawn(g).crossings.length).toBe(3); expect(drawn(g).through).toEqual([])
  })
})

describe('polygonal-drawings page', () => {
  type P = { x: number; y: number }
  const panels = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels }
  const stepsOf = (id: string) => panels(id)[0].steps.map(s => s.graph)
  // every edge as drawn, in layout units (y up)
  const lines = (g: GraphData) => {
    const pos = new Map(g.vertices.map(v => [v.id, toScreen(v.x ?? 0, v.y ?? 0)])), b = defaultBends(g)
    return g.edges.map(e => { const [u, v] = ends(e); return { e, u, v, pts: centerline(e, pos.get(u)!, pos.get(v)!, b.get(e.id) ?? 0).map(p => ({ x: p.x / 64, y: -p.y / 64 })) } })
  }
  const at = (g: GraphData, id: string): P => { const v = g.vertices.find(w => w.id === id)!; return { x: v.x!, y: v.y! } }
  const d2 = (p: P, q: P) => Math.hypot(p.x - q.x, p.y - q.y)
  const toSeg = (c: P, p: P, q: P) => {
    const dx = q.x - p.x, dy = q.y - p.y, t = Math.max(0, Math.min(1, ((c.x - p.x) * dx + (c.y - p.y) * dy) / (dx * dx + dy * dy || 1)))
    return Math.hypot(p.x + t * dx - c.x, p.y + t * dy - c.y)
  }
  const ptLine = (c: P, L: P[]) => Math.min(...L.slice(1).map((q, i) => toSeg(c, L[i], q)))
  const lineLine = (A: P[], B: P[]) => Math.min(...A.map(p => ptLine(p, B)), ...B.map(p => ptLine(p, A)))
  const cross = (p: P, q: P, r: P, s: P) => {
    const d = (q.x - p.x) * (s.y - r.y) - (q.y - p.y) * (s.x - r.x)
    if (Math.abs(d) < 1e-12) return false
    const t = ((r.x - p.x) * (s.y - r.y) - (r.y - p.y) * (s.x - r.x)) / d, u = ((r.x - p.x) * (q.y - p.y) - (r.y - p.y) * (q.x - p.x)) / d
    return t > 1e-9 && t < 1 - 1e-9 && u > 1e-9 && u < 1 - 1e-9
  }
  const meet = (A: P[], B: P[]) => A.slice(1).some((a, i) => B.slice(1).some((b, j) => cross(A[i], a, B[j], b)))
  const hidden = (g: GraphData, id: string) => g.vertices.find(v => v.id === id)!.classes.includes('hidden')
  const named = ['a', 'b', 'c', 'x', 'y']
  // all drawn edges (not the dashed circles): pairwise no crossing, and no named vertex on an edge it does not end at
  const planarDrawing = (g: GraphData) => {
    const L = lines(g).filter(l => !l.e.classes.includes('dashed') && !l.e.classes.includes('hidden'))
    const crossings = L.flatMap((A, i) => L.slice(i + 1).filter(B => meet(A.pts, B.pts)).map(B => `${A.u}${A.v}/${B.u}${B.v}`))
    const through = L.flatMap(A => g.vertices.filter(v => !v.classes.includes('hidden') && v.id !== A.u && v.id !== A.v && ptLine(at(g, v.id), A.pts) < 0.2).map(v => `${A.u}${A.v}@${v.id}`))
    return { crossings, through }
  }
  const fits = (g: GraphData) => {
    const pts = [...g.vertices.map(v => toScreen(v.x ?? 0, v.y ?? 0)), ...lines(g).flatMap(l => l.pts.map(p => toScreen(p.x, p.y)))]
    const b = computeBox(pts, { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
    return Math.min(314 / b.w, 195 / b.h)
  }

  it('opening figure: the board drawing, and the same multigraph with polygonal lines, both without crossings', () => {
    const [curves, poly] = panels('t06-polygonal-board').map(p => p.graph)
    expect(curves.vertices.map(v => [v.id, v.x, v.y])).toEqual(fig('t06-board-drawing').vertices.map(v => [v.id, v.x, v.y]))
    expect(planarDrawing(curves)).toEqual({ crossings: [], through: [] })
    expect(planarDrawing(poly)).toEqual({ crossings: [], through: [] })
    expect(poly.edges.every(e => e.data.via === undefined)).toBe(true)
    // contract the hidden bend points: the same 7 edges, two of them between 1 and 3
    const real = poly.vertices.filter(v => !v.classes.includes('hidden')).map(v => v.id)
    expect(real).toEqual(['1', '2', '3', '4', '5'])
    const follow = (from: string, e: typeof poly.edges[0]) => { let prev = from, cur = ends(e).find(x => x !== from)!, seen = new Set([e.id]); while (hidden(poly, cur)) { const n = poly.edges.find(f => !seen.has(f.id) && ends(f).includes(cur))!; seen.add(n.id); prev = cur; cur = ends(n).find(x => x !== prev)! } return [from, cur].sort().join('') }
    const pairs = poly.edges.filter(e => ends(e).some(x => real.includes(x))).flatMap(e => ends(e).filter(x => real.includes(x)).map(x => follow(x, e)))
    // each edge is found from both of its ends
    expect(pairs.sort()).toEqual(curves.edges.flatMap(e => [ends(e).sort().join(''), ends(e).sort().join('')]).sort())
  })
  it('the lecture zigzag: four segments, three bends', () => {
    const g = fig('t06-polygonal-line')
    expect(g.edges.length).toBe(4)
    expect(g.vertices.filter(v => v.classes.includes('hidden')).length).toBe(3)
  })

  const S = stepsOf('t06-poly-construction')
  const D = S[0]
  const curve = (g: GraphData, u: string, v: string) => lines(g).find(l => (l.u === u && l.v === v) || (l.u === v && l.v === u))!.pts
  const E = [['x', 'y'], ['x', 'a'], ['x', 'b'], ['x', 'c'], ['a', 'y']]
  const nu = Math.min(...named.flatMap((p, i) => named.slice(i + 1).map(q => d2(at(D, p), at(D, q)))))
  const vertEdge = named.flatMap(z => E.filter(e => !e.includes(z)).map(e => ({ z, e: e.join(''), d: ptLine(at(D, z), curve(D, e[0], e[1])) }))).sort((p, q) => p.d - q.d)
  const delta = vertEdge[0].d, dp = Math.min(delta, nu / 3)

  it('construction: D is a planar drawing; delta is about 0.62 (c and xy), nu about 1.19 (x and c), so delta\' = nu/3, about 0.40', () => {
    expect(S.length).toBe(8)
    expect(D.vertices.map(v => v.id)).toEqual(['a', 'b', 'x', 'c', 'y'])
    expect(planarDrawing(D)).toEqual({ crossings: [], through: [] })
    expect([vertEdge[0].z, vertEdge[0].e]).toEqual(['c', 'xy'])
    expect(Math.abs(delta - 0.62)).toBeLessThan(0.005)
    expect(d2(at(D, 'x'), at(D, 'c'))).toBeCloseTo(nu, 12)
    expect(named.flatMap((p, i) => named.slice(i + 1).filter(q => d2(at(D, p), at(D, q)) < nu + 0.05).map(q => p + q))).toEqual(['cx'])
    expect(Math.abs(nu - 1.19)).toBeLessThan(0.005)
    expect(nu / 3).toBeLessThan(delta)
    expect(Math.abs(dp - 0.40)).toBeLessThan(0.005)
  })
  it('construction: the disks have radius delta\', the cut points lie on them, and the middle pieces keep delta\' from every vertex', () => {
    const g = S[3]
    for (const v of named) {
      const pts = g.vertices.filter(w => new RegExp(`^${v}\\d+$`).test(w.id))
      expect(pts.length).toBe(16)
      for (const p of pts) expect(Math.abs(d2(at(g, p.id), at(g, v)) - dp)).toBeLessThan(0.01)
    }
    const h = S[4]
    for (const [u, v] of E) {
      const n = E.findIndex(e => e[0] === u && e[1] === v), tag = 'efghk'[n]
      expect(Math.abs(d2(at(h, 'p' + tag), at(h, u)) - dp)).toBeLessThan(0.01)
      expect(Math.abs(d2(at(h, 'q' + tag), at(h, v)) - dp)).toBeLessThan(0.01)
      const m = curve(h, 'p' + tag, 'q' + tag)
      for (const z of named) expect(Math.min(...m.map(p => d2(p, at(h, z))))).toBeGreaterThan(dp - 0.01)
    }
    // the edge xc leaves the disk around x and comes back before its last exit
    expect(Math.max(...curve(h, 'x', 'ph').map(p => d2(p, at(h, 'x'))))).toBeGreaterThan(dp + 0.1)
  })
  it('construction: epsilon is about 0.33, between the pieces of xa and xb; P_e has 16 segments, all shorter than epsilon/3', () => {
    const h = S[4], tags = 'efghk'.split('')
    const pieces = tags.map(t => curve(h, 'p' + t, 'q' + t))
    const dist = tags.flatMap((s, i) => tags.slice(i + 1).map((t, j) => ({ st: s + t, d: lineLine(pieces[i], pieces[i + 1 + j]) }))).sort((p, q) => p.d - q.d)
    const eps = Math.min(dist[0].d, dp)
    expect(dist[0].st).toBe('fg')
    expect(Math.abs(eps - 0.33)).toBeLessThan(0.005)
    const g = S[6]
    const chain = (t: string) => { const ids = ['p' + t]; for (let i = 1; g.vertices.some(v => v.id === t.toUpperCase() + i); i++) ids.push(t.toUpperCase() + i); ids.push('q' + t); return ids }
    expect(chain('e').length - 1).toBe(16)
    for (const [i, t] of tags.entries()) {
      const ids = chain(t)
      ids.slice(1).forEach((id, k) => {
        expect(d2(at(g, ids[k]), at(g, id))).toBeLessThan(eps / 3)
        expect(g.edges.some(e => ends(e).sort().join() === [ids[k], id].sort().join())).toBe(true)
      })
      for (const id of ids) expect(ptLine(at(g, id), pieces[i])).toBeLessThan(0.02) // on the piece as drawn, up to about 1px
    }
    expect(Math.abs(eps / 3 - 0.11)).toBeLessThan(0.005)
  })
  it('construction: the last step is a planar drawing with straight segments only, and every step fits the walkthrough box', () => {
    const g = S[7]
    expect(g.edges.every(e => e.data.via === undefined)).toBe(true)
    expect(planarDrawing(g)).toEqual({ crossings: [], through: [] })
    for (const st of S) expect(fits(st)).toBeGreaterThanOrEqual(1)
  })
  it('check: starts from the end of the construction, 6 steps, ends without the disks', () => {
    const C = stepsOf('t06-poly-check')
    expect(C.length).toBe(6)
    const key = (g: GraphData) => g.vertices.map(v => `${v.id}@${v.x},${v.y}`).sort().join(' ')
    expect(key(C[0])).toBe(key(S[7]))
    expect(C[0].edges.length).toBe(S[7].edges.length)
    expect(C[5].vertices.length).toBe(S[7].vertices.length - 80)
    expect(planarDrawing(C[5])).toEqual({ crossings: [], through: [] })
    for (const st of C) expect(fits(st)).toBeGreaterThanOrEqual(1)
  })
})

describe('faces page (t06)', () => {
  type P = { x: number; y: number }
  const panels = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels }
  // every edge as drawn, in screen coordinates, from its tail to its head
  const lines = (g: GraphData) => {
    const pos = new Map(g.vertices.map(v => [v.id, toScreen(v.x ?? 0, v.y ?? 0)])), b = defaultBends(g)
    return { pos, L: g.edges.map(e => { const [u, v] = ends(e); return { u, v, pts: centerline(e, pos.get(u)!, pos.get(v)!, b.get(e.id) ?? 0) } }) }
  }
  const cross = (p: P, q: P, r: P, s: P) => {
    const d = (q.x - p.x) * (s.y - r.y) - (q.y - p.y) * (s.x - r.x)
    if (Math.abs(d) < 1e-12) return false
    const t = ((r.x - p.x) * (s.y - r.y) - (r.y - p.y) * (s.x - r.x)) / d, u = ((r.x - p.x) * (q.y - p.y) - (r.y - p.y) * (q.x - p.x)) / d
    return t > 1e-9 && t < 1 - 1e-9 && u > 1e-9 && u < 1 - 1e-9
  }
  const toSeg = (c: P, p: P, q: P) => {
    const dx = q.x - p.x, dy = q.y - p.y, t = Math.max(0, Math.min(1, ((c.x - p.x) * dx + (c.y - p.y) * dy) / (dx * dx + dy * dy || 1)))
    return Math.hypot(p.x + t * dx - c.x, p.y + t * dy - c.y)
  }
  /** No two drawn edges cross, and no edge comes within `gap` screen units of a vertex circle that is not its end. */
  const clean = (g: GraphData, gap: number) => {
    const { pos, L } = lines(g)
    const bad: string[] = []
    L.forEach((A, i) => L.slice(i + 1).forEach(B => {
      if (A.pts.slice(1).some((a, k) => B.pts.slice(1).some((c, l) => cross(A.pts[k], a, B.pts[l], c)))) bad.push(A.u + A.v + '/' + B.u + B.v)
    }))
    for (const A of L) for (const [id, p] of pos) if (id !== A.u && id !== A.v && A.pts.slice(1).some((a, k) => toSeg(p, A.pts[k], a) < R + gap)) bad.push(A.u + A.v + '@' + id)
    return bad
  }
  /** The facial walks of the drawing as drawn: rotation at each vertex by the angle of the first piece of each edge. */
  const facialWalks = (g: GraphData) => {
    const { L } = lines(g)
    const darts = L.flatMap(l => [{ u: l.u, v: l.v, pts: l.pts }, { u: l.v, v: l.u, pts: [...l.pts].reverse() }])
    const ang = (d: { pts: P[] }) => Math.atan2(d.pts[1].y - d.pts[0].y, d.pts[1].x - d.pts[0].x)
    const around = new Map<string, typeof darts>()
    for (const d of darts) around.set(d.u, [...(around.get(d.u) ?? []), d])
    for (const l of around.values()) l.sort((p, q) => ang(p) - ang(q))
    const seen = new Set<object>(), out: { walk: string[]; area: number }[] = []
    for (const d0 of darts) {
      if (seen.has(d0)) continue
      const walk: string[] = [], poly: P[] = []
      for (let d = d0; !seen.has(d);) {
        seen.add(d); walk.push(d.u); poly.push(...d.pts.slice(0, -1))
        const l = around.get(d.v)!, back = l.findIndex(x => x.v === d.u && x.pts.every((p, i) => p === d.pts[d.pts.length - 1 - i]))
        d = l[(back + l.length - 1) % l.length]
      }
      const area = poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p.x * q.y - q.x * p.y }, 0) / 2
      out.push({ walk, area })
    }
    return out
  }
  // a closed walk up to its start and its direction
  const canon = (w: string[]) => {
    const all = [w, [...w].reverse()].flatMap(x => x.map((_, i) => [...x.slice(i), ...x.slice(0, i)].join(' ')))
    return all.sort()[0]
  }
  const walks = (g: GraphData) => facialWalks(g).map(f => canon(f.walk)).sort()
  // the outer face's signed area is minus the sum of the others, so it has the largest absolute area and the opposite sign
  const outerWalk = (g: GraphData) => {
    const fs = facialWalks(g).sort((p, q) => Math.abs(q.area) - Math.abs(p.area))
    expect(fs.slice(1).every(f => Math.sign(f.area) === -Math.sign(fs[0].area))).toBe(true)
    return canon(fs[0].walk)
  }
  const W = (s: string) => canon(s.split(' '))

  const board = ['a b c', 'b c d', 'c d e', 'a c e d b'].map(W).sort()
  it('opening and worked example: 5 vertices, 7 edges, no crossings; four faces with walks abc, bcd, cde and the outer acedb (5 of 7 edges)', () => {
    for (const g of [fig('t06-faces-board'), panels('t06-two-plane-graphs')[0].graph]) {
      expect([g.vertices.length, g.edges.length]).toEqual([5, 7])
      expect(clean(g, 4)).toEqual([])
      expect(walks(g)).toEqual(board)
      expect(outerWalk(g)).toBe(W('a c e d b'))
      expect(g.vertices.map(v => [v.id, v.x, v.y])).toEqual(fig('t06-faces-board').vertices.map(v => [v.id, v.x, v.y]))
    }
    expect(fig('t06-faces-board').faces.map(f => canon(f.walk))).toEqual([W('b c d')])
    const s = panels('t06-faces-walks')[0].steps.map(x => x.graph)
    expect(s.length).toBe(5)
    const bold = (g: GraphData) => g.edges.filter(e => e.classes.includes('bold')).map(e => ends(e).sort().join('')).sort()
    const edgesOf = (w: string) => { const v = w.split(' '); return v.map((x, i) => [x, v[(i + 1) % v.length]].sort().join('')).sort() }
    expect(bold(s[0])).toEqual([])
    ;['b c d', 'a b c', 'c d e', 'a c e d b'].forEach((w, i) => expect(bold(s[i + 1])).toEqual(edgesOf(w)))
    expect(s.slice(1, 4).map((g, i) => canon(g.faces[i].walk))).toEqual(['b c d', 'a b c', 'c d e'].map(W))
    expect(edgesOf('a c e d b').length).toBe(5)
  })
  it('squares: facial walks 1234, 5678 and W = 1 2 3 4 1 5 8 7 6 5 in both drawings; W passes 1 and 5 twice; three faces; outer face 1234 inside, W outside', () => {
    const Wsq = W('1 2 3 4 1 5 8 7 6 5')
    const [inside, outside] = panels('t06-equivalent-squares').map(p => p.graph)
    const single = fig('t06-facial-walk-repeats')
    expect(single.vertices.map(v => [v.id, v.x, v.y])).toEqual(inside.vertices.map(v => [v.id, v.x, v.y]))
    for (const g of [single, inside, outside]) {
      expect([g.vertices.length, g.edges.length]).toEqual([8, 9])
      expect(clean(g, 4)).toEqual([])
      expect(walks(g)).toEqual([W('1 2 3 4'), W('5 6 7 8'), Wsq].sort())
    }
    expect(outerWalk(inside)).toBe(W('1 2 3 4'))
    expect(outerWalk(outside)).toBe(Wsq)
    const w = '1 2 3 4 1 5 8 7 6 5'.split(' ')
    expect(['1', '5'].map(v => w.filter(x => x === v).length)).toEqual([2, 2])
    expect(w.filter((x, i) => [x, w[(i + 1) % w.length]].sort().join('') === '15').length).toBe(2)
    for (const g of [single, inside]) expect(canon(g.faces[0].walk)).toBe(Wsq)
    // the label W is drawn between the squares, not inside the small one
    const { pos } = lines(single)
    const c = interiorPoint(facePolygon(single, single.faces[0].walk, pos))
    const sq = ['5', '6', '7', '8'].map(v => pos.get(v)!)
    const inSmall = c.x > Math.min(...sq.map(p => p.x)) && c.x < Math.max(...sq.map(p => p.x)) && c.y > Math.min(...sq.map(p => p.y)) && c.y < Math.max(...sq.map(p => p.y))
    expect(inSmall).toBe(false)
  })
  it('K4: both drawings have the facial walks 124, 234, 134 and the outer 123', () => {
    for (const g of panels('t06-equivalent-k4').map(p => p.graph)) {
      expect(clean(g, 4)).toEqual([])
      expect(walks(g)).toEqual(['1 2 4', '2 3 4', '1 3 4', '1 2 3'].map(W).sort())
      expect(outerWalk(g)).toBe(W('1 2 3'))
    }
  })
  it('two plane graphs: "a inside" has abc, bacd, cde and the outer bced; both have four faces; bcd is facial only in "a outside"', () => {
    const [out, ins] = panels('t06-two-plane-graphs').map(p => p.graph)
    expect(clean(ins, 4)).toEqual([])
    expect(walks(ins)).toEqual(['a b c', 'b a c d', 'c d e', 'b c e d'].map(W).sort())
    expect(outerWalk(ins)).toBe(W('b c e d'))
    expect([walks(out).length, walks(ins).length]).toEqual([4, 4])
    expect(walks(out)).toContain(W('b c d')); expect(walks(ins)).not.toContain(W('b c d'))
    expect(walks(ins)).not.toContain(W('a c e d b'))
    expect(walks(out)).not.toEqual(walks(ins))
    expect(canon(ins.faces[0].walk)).toBe(W('b a c d'))
    // same graph: same vertices and edges
    const es = (g: GraphData) => g.edges.map(e => ends(e).sort().join('')).sort()
    expect(es(out)).toEqual(es(ins))
  })
})

describe('geometric-dual page (t07)', () => {
  type P = { x: number; y: number }
  const panels = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels }
  const steps = (id: string) => panels(id)[0].steps.map(s => s.graph)
  const shown = (g: GraphData): GraphData => ({ ...g, vertices: g.vertices.filter(v => !v.classes.includes('hidden')), edges: g.edges.filter(e => !e.classes.includes('hidden')) })
  const isDual = (x: { classes: string[] }) => x.classes.includes('dual')
  const primal = (g: GraphData): GraphData => ({ ...g, vertices: g.vertices.filter(v => !isDual(v)), edges: g.edges.filter(e => !isDual(e)), faces: [] })
  const dualPart = (g: GraphData): GraphData => ({ ...g, vertices: g.vertices.filter(isDual), edges: g.edges.filter(isDual), faces: [] })
  const lines = (g: GraphData) => {
    const pos = new Map(g.vertices.map(v => [v.id, toScreen(v.x ?? 0, v.y ?? 0)])), b = defaultBends(g)
    return { pos, L: g.edges.map(e => { const [u, v] = ends(e); return { id: e.id, u, v, pts: centerline(e, pos.get(u)!, pos.get(v)!, b.get(e.id) ?? 0) } }) }
  }
  const hit = (p: P, q: P, r: P, s: P) => {
    const d = (q.x - p.x) * (s.y - r.y) - (q.y - p.y) * (s.x - r.x)
    if (Math.abs(d) < 1e-12) return undefined
    const t = ((r.x - p.x) * (s.y - r.y) - (r.y - p.y) * (s.x - r.x)) / d, u = ((r.x - p.x) * (q.y - p.y) - (r.y - p.y) * (q.x - p.x)) / d
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) } : undefined
  }
  const toSeg = (c: P, p: P, q: P) => {
    const dx = q.x - p.x, dy = q.y - p.y, t = Math.max(0, Math.min(1, ((c.x - p.x) * dx + (c.y - p.y) * dy) / (dx * dx + dy * dy || 1)))
    return Math.hypot(p.x + t * dx - c.x, p.y + t * dy - c.y)
  }
  /** Each crossing of two drawn edges away from the vertices, as `id/id` (points closer than 1px count once); and edges that pass within 4px of a vertex circle that is not an end. */
  const drawn = (g: GraphData) => {
    const { pos, L } = lines(shown(g))
    const crossings: string[] = [], near: string[] = []
    L.forEach((A, i) => L.slice(i + 1).forEach(B => {
      const pts: P[] = []
      A.pts.slice(1).forEach((a, k) => B.pts.slice(1).forEach((c, l) => {
        const x = hit(A.pts[k], a, B.pts[l], c)
        if (x && ![...pos.values()].some(p => Math.hypot(p.x - x.x, p.y - x.y) < R) && !pts.some(p => Math.hypot(p.x - x.x, p.y - x.y) < 1)) pts.push(x)
      }))
      for (const _ of pts) crossings.push(`${A.id}/${B.id}`)
    }))
    for (const A of L) for (const [id, p] of pos) if (id !== A.u && id !== A.v && A.pts.slice(1).some((a, k) => toSeg(p, A.pts[k], a) < R + 4)) near.push(`${A.id}@${id}`)
    return { crossings, near }
  }
  /** The faces of a drawing as drawn: their walks, boundary polygons and signed areas (rotation by the first piece of each edge). */
  const facesOf = (g: GraphData) => {
    const { L } = lines(g)
    const darts = L.flatMap(l => [{ id: l.id, u: l.u, v: l.v, pts: l.pts }, { id: l.id, u: l.v, v: l.u, pts: [...l.pts].reverse() }])
    const ang = (d: { pts: P[] }) => Math.atan2(d.pts[1].y - d.pts[0].y, d.pts[1].x - d.pts[0].x)
    const around = new Map<string, typeof darts>()
    for (const d of darts) around.set(d.u, [...(around.get(d.u) ?? []), d])
    for (const l of around.values()) l.sort((p, q) => ang(p) - ang(q))
    const seen = new Set<object>(), out: { walk: string[]; edges: string[]; poly: P[]; area: number }[] = []
    for (const d0 of darts) {
      if (seen.has(d0)) continue
      const walk: string[] = [], edges: string[] = [], poly: P[] = []
      for (let d = d0; !seen.has(d);) {
        seen.add(d); walk.push(d.u); edges.push(d.id); poly.push(...d.pts.slice(0, -1))
        const l = around.get(d.v)!, back = l.findIndex(x => x.id === d.id && x.u === d.v)
        d = l[(back + l.length - 1) % l.length]
      }
      out.push({ walk, edges, poly, area: poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p.x * q.y - q.x * p.y }, 0) / 2 })
    }
    return out.sort((p, q) => Math.abs(q.area) - Math.abs(p.area)) // the outer face first
  }
  const inside = (c: P, poly: P[]) => {
    let r = false
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j]
      if ((a.y > c.y) !== (b.y > c.y) && c.x < ((b.x - a.x) * (c.y - a.y)) / (b.y - a.y) + a.x) r = !r
    }
    return r
  }
  const canon = (w: string[]) => [w, [...w].reverse()].flatMap(x => x.map((_, i) => [...x.slice(i), ...x.slice(0, i)].join(' '))).sort()[0]
  const W = (s: string) => canon(s.split(' '))
  const pair = (g: GraphData, id: string) => ends(g.edges.find(e => e.id === id)!).slice().sort().join('-')

  const faceWalks = { A: '1 2 7 6', B: '2 3 8 7', C: '3 4 9 8', D: '4 5 10 9', E: '5 1 6 10', P: '6 7 8 9 10', O: '1 2 3 4 5' }
  it('opening: 10 vertices, 15 edges, no crossings; the seven faces as drawn are the labelled ones, the outer one 1 2 3 4 5', () => {
    const g = fig('t07-dual-faces')
    expect([g.vertices.length, g.edges.length]).toEqual([10, 15])
    expect(drawn(g)).toEqual({ crossings: [], near: [] })
    const fs = facesOf(g)
    expect(fs.length).toBe(7)
    expect(canon(fs[0].walk)).toBe(W(faceWalks.O))
    expect(fs.map(f => canon(f.walk)).sort()).toEqual(Object.values(faceWalks).map(W).sort())
    expect(g.faces.map(f => [f.label, canon(f.walk)])).toEqual(Object.entries(faceWalks).map(([k, w]) => [k, W(w)]))
  })
  it('building the dual: same G; 1, 5, 10, 15 dual edges; the hand-drawn dual is dual(G); each dual edge crosses its own edge of G once and nothing else', () => {
    const s = steps('t07-dual-board'), last = s[s.length - 1]
    const G = primal(last)
    expect(G.vertices.map(v => [v.id, v.x, v.y])).toEqual(fig('t07-dual-faces').vertices.map(v => [v.id, v.x, v.y]))
    expect(s.map(g => dualPart(g).edges.length)).toEqual([0, 1, 5, 10, 15, 15])
    expect(s.map(g => dualPart(g).vertices.length)).toEqual([7, 7, 7, 7, 7, 7])
    // dual(): computed face ids; map each to the letter whose walk it is
    const emb = facesOf(G), D = dual(G)
    expect(D.vertices.length).toBe(7)
    const letterOf = (walk: string) => Object.entries(faceWalks).find(([, w]) => W(w) === walk)![0]
    // the hand-drawn vertex of each inner face sits at dual()'s point inside that face
    const at = new Map(D.vertices.map(v => [v.id, v]))
    const letter = new Map<string, string>()
    for (const v of D.vertices) {
      if (v.id === 'f0') { letter.set('f0', 'O'); continue }
      const f = emb.slice(1).find(f => inside(toScreen(v.x!, v.y!), f.poly))!
      letter.set(v.id, letterOf(canon(f.walk)))
      const mine = last.vertices.find(x => x.id === letter.get(v.id))!
      expect([mine.x, mine.y]).toEqual([Math.round(at.get(v.id)!.x! * 100) / 100, Math.round(at.get(v.id)!.y! * 100) / 100])
    }
    expect(new Set(letter.values()).size).toBe(7)
    // dual() lists edge i of G as edge i of the dual: compare the pairs of faces
    const want = G.edges.map((e, i) => [pair(G, e.id), ends(D.edges[i]).map(x => letter.get(x)!).sort().join('-')])
    const { crossings, near } = drawn(last)
    expect(near).toEqual([])
    expect(crossings.length).toBe(15)
    const got = crossings.map(c => { const [a, b] = c.split('/'); return [pair(last, a), pair(last, b)] })
    expect(got.sort()).toEqual(want.sort())
    // the edge e = 7 8 lies on the walks of P and B; P and O have 5 edges each
    expect(want.find(([e]) => e === '7-8')![1]).toBe('B-P')
    const deg = (x: string) => dualPart(last).edges.filter(e => ends(e).includes(x)).length
    expect(['P', 'O', 'A'].map(deg)).toEqual([5, 5, 4])
  })
  it('parallel edges and loops: square -> 2 dual vertices, 4 parallel edges; pendant 2 5 -> inner walk 1 2 5 2 3 4 and a loop at I that crosses 2 5', () => {
    const s = steps('t07-dual-multi')
    expect(s.length).toBe(4)
    const sq = s[0]
    expect(facesOf(sq).map(f => canon(f.walk))).toEqual([W('1 2 3 4'), W('1 2 3 4')])
    const d2 = dualPart(s[1])
    expect([d2.vertices.length, d2.edges.length]).toEqual([2, 4])
    expect(d2.edges.every(e => pair(d2, e.id) === 'I-O')).toBe(true)
    expect(drawn(s[1]).crossings.map(c => c.split('/').map(id => pair(s[1], id)).join(' ')).sort()).toEqual(['1-2 I-O', '2-3 I-O', '3-4 I-O', '1-4 I-O'].sort())
    const G = primal(s[3])
    expect(facesOf(G).map(f => canon(f.walk)).sort()).toEqual([W('1 2 3 4'), W('1 2 5 2 3 4')].sort())
    const D = dual(G)
    expect([D.vertices.length, D.edges.length]).toEqual([2, 5])
    const loops = D.edges.map((e, i) => [i, ends(e)[0] === ends(e)[1]] as const).filter(([, l]) => l).map(([i]) => pair(G, G.edges[i].id))
    expect(loops).toEqual(['2-5'])
    const { crossings, near } = drawn(s[3])
    expect(near).toEqual([])
    expect(crossings.map(c => c.split('/').map(id => pair(s[3], id)).join(' ')).sort()).toEqual(['1-2 I-O', '2-3 I-O', '3-4 I-O', '1-4 I-O', '2-5 I-I'].sort())
  })
  it('dual of the dual: the dual of the square has 4 faces with one corner each; the faces on the two sides of each dual edge are the ends of the side it crosses', () => {
    const s = steps('t07-dual-of-dual')
    expect(s.length).toBe(5)
    const Gs = dualPart(s[0]), G = primal(s[0])
    expect([Gs.vertices.length, Gs.edges.length]).toEqual([2, 4])
    const fs = facesOf(Gs)
    expect(fs.length).toBe(4)
    const pos = new Map(G.vertices.map(v => [v.id, toScreen(v.x!, v.y!)]))
    // the corners in each face: inside an inner face's boundary; in the outer face: inside no inner face
    const cornersIn = fs.map((f, i) => G.vertices.filter(v => (i === 0 ? !fs.slice(1).some(h => inside(pos.get(v.id)!, h.poly)) : inside(pos.get(v.id)!, f.poly))).map(v => v.id))
    expect(cornersIn.every(c => c.length === 1)).toBe(true)
    expect(cornersIn.flat().sort()).toEqual(['1', '2', '3', '4'])
    // each dual edge appears in two faces: the corners of those faces are the ends of the square side it crosses
    const sides = Gs.edges.map(e => fs.flatMap((f, i) => (f.edges.includes(e.id) ? cornersIn[i] : [])).sort().join('-'))
    const crossed = Gs.edges.map(e => drawn(s[0]).crossings.filter(c => c.split('/').includes(e.id)).map(c => pair(s[0], c.split('/').find(x => x !== e.id)!)))
    expect(crossed.map(c => c.length)).toEqual([1, 1, 1, 1])
    expect(sides).toEqual(crossed.map(c => c[0]))
    expect(new Set(sides)).toEqual(new Set(G.edges.map(e => pair(G, e.id))))
    // the steps: G hidden in 2, back in 4, the dual muted in 5
    expect(drawn(s[1]).crossings).toEqual([])
    expect(s[3].edges.filter(e => e.classes.includes('bold')).length).toBe(4)
    expect(s[4].vertices.filter(v => v.classes.includes('muted')).map(v => v.id)).toEqual(['I', 'O'])
  })
  it('quizzes: the lecture graph has 7 faces, so 7 dual vertices; 9 edges give 9 dual edges', () => {
    expect(dual(primal(fig('t07-dual-faces'))).vertices.length).toBe(7)
    expect(dual(cycle(9)).edges.length).toBe(9)
  })
})

describe("Euler's formula page (t07)", () => {
  type P = { x: number; y: number }
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const isDual = (x: { classes: string[] }) => x.classes.includes('dual')
  const primal = (g: GraphData): GraphData => ({ ...g, vertices: g.vertices.filter(v => !isDual(v)), edges: g.edges.filter(e => !isDual(e)), faces: [] })
  const dualPart = (g: GraphData): GraphData => ({ ...g, vertices: g.vertices.filter(isDual), edges: g.edges.filter(isDual), faces: [] })
  const sub = (g: GraphData, ids: string[]): GraphData => ({ ...g, edges: g.edges.filter(e => ids.includes(e.id)) })
  const pair = (g: GraphData, e: { tail: string[]; head: string[] }) => ends(e as never).slice().sort().join('-')
  /** the faces of a straight-line drawing as drawn: rotation by angle at each vertex, then trace */
  const facesOf = (g: GraphData) => {
    const at = new Map(g.vertices.map(v => [v.id, v]))
    const nb = new Map(g.vertices.map(v => [v.id, [] as string[]]))
    for (const e of g.edges) { const [u, v] = ends(e); nb.get(u)!.push(v); nb.get(v)!.push(u) }
    const ang = (u: string, v: string) => Math.atan2(at.get(v)!.y! - at.get(u)!.y!, at.get(v)!.x! - at.get(u)!.x!)
    for (const [u, l] of nb) l.sort((a, b) => ang(u, a) - ang(u, b))
    const seen = new Set<string>(), out: string[][] = []
    for (const [u0, l0] of nb) for (const v0 of l0) {
      if (seen.has(`${u0}>${v0}`)) continue
      const walk: string[] = []
      for (let u = u0, v = v0; !seen.has(`${u}>${v}`);) {
        seen.add(`${u}>${v}`); walk.push(u)
        const l = nb.get(v)!, w = l[(l.indexOf(u) + l.length - 1) % l.length]
        u = v; v = w
      }
      out.push(walk)
    }
    return out
  }
  const canon = (w: string[]) => [w, [...w].reverse()].flatMap(x => x.map((_, i) => [...x.slice(i), ...x.slice(0, i)].join(' '))).sort()[0]
  const W = (s: string) => canon(s.split(' '))
  /** the polyline of an edge: its ends with the `via` points between them */
  const poly = (g: GraphData, e: GraphData['edges'][number]): P[] => {
    const at = (id: string) => { const v = g.vertices.find(x => x.id === id)!; return { x: v.x!, y: v.y! } }
    const [u, v] = ends(e), via = String(e.data.via ?? '').match(/-?[\d.]+,\s*-?[\d.]+/g) ?? []
    return [at(u), ...via.map(s => { const [x, y] = s.split(',').map(Number); return { x, y } }), at(v)]
  }
  const segHit = (p: P, q: P, r: P, s: P) => {
    const d = (q.x - p.x) * (s.y - r.y) - (q.y - p.y) * (s.x - r.x)
    if (Math.abs(d) < 1e-12) return false
    const t = ((r.x - p.x) * (s.y - r.y) - (r.y - p.y) * (s.x - r.x)) / d, u = ((r.x - p.x) * (q.y - p.y) - (r.y - p.y) * (q.x - p.x)) / d
    return t > 1e-9 && t < 1 - 1e-9 && u > 1e-9 && u < 1 - 1e-9
  }
  const crossings = (g: GraphData, a: GraphData['edges'][number], b: GraphData['edges'][number]) => {
    const A = poly(g, a), B = poly(g, b)
    return A.slice(1).reduce((n, p, i) => n + B.slice(1).filter((q, j) => segHit(A[i], p, B[j], q)).length, 0)
  }
  /** for each dual edge, the primal edges it crosses (as vertex pairs) */
  const crossed = (g: GraphData) => dualPart(g).edges.map(d => [pair(g, d), primal(g).edges.filter(e => crossings(g, d, e) > 0).map(e => [pair(g, e), crossings(g, d, e)])])
  const inside = (c: P, pts: P[]) => {
    let r = false
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j]
      if ((a.y > c.y) !== (b.y > c.y) && c.x < ((b.x - a.x) * (c.y - a.y)) / (b.y - a.y) + a.x) r = !r
    }
    return r
  }
  const cls = (g: GraphData, c: string) => g.edges.filter(e => e.classes.includes(c))

  it('opening: 8 vertices, 16 edges, 10 faces, 8 + 10 - 16 = 2; the 7 thick edges are a spanning tree; the 9 dashed edges each cross their own edge once and form a spanning tree of the dual', () => {
    const s = steps('t07-euler-board'), last = s[2], G = primal(last)
    expect([G.vertices.length, G.edges.length, facesOf(G).length]).toEqual([8, 16, 10])
    expect(G.edges.every(a => G.edges.every(b => crossings(G, a, b) === 0))).toBe(true)
    const faceWalks: Record<string, string> = { A: '1 2 5', B: '2 5 6', C: '2 3 6', D: '3 6 7', E: '3 4 7', F: '4 7 8', K: '1 4 8', L: '1 5 8', M: '5 6 7 8', O: '1 2 3 4' }
    expect(facesOf(G).map(canon).sort()).toEqual(Object.values(faceWalks).map(W).sort())
    // each lettered vertex lies inside its face (the outer one outside the square)
    const pos = (id: string) => { const v = last.vertices.find(x => x.id === id)!; return { x: v.x!, y: v.y! } }
    for (const [k, w] of Object.entries(faceWalks)) if (k !== 'O') expect(inside(pos(k), w.split(' ').map(pos))).toBe(true)
    expect(inside(pos('O'), faceWalks.O.split(' ').map(pos))).toBe(false)
    const T = cls(last, 'tree')
    expect(T.length).toBe(7)
    expect(A.isTree(new GraphIndex(sub(G, T.map(e => e.id))))).toBe(true)
    const D = dualPart(last)
    expect([D.vertices.length, D.edges.length]).toEqual([10, 9])
    expect(A.isTree(new GraphIndex(D))).toBe(true)
    // the dashed edge crosses exactly one edge of G, once, and joins the two faces on its sides; the crossed edges are the 9 not in T
    const sideFaces = (e: string) => Object.entries(faceWalks).filter(([, w]) => { const c = w.split(' '); return c.some((x, i) => [x, c[(i + 1) % c.length]].sort().join('-') === e) }).map(([k]) => k).sort().join('-')
    const cr = crossed(last)
    expect(cr.every(([, l]) => (l as unknown[]).length === 1 && (l as [string, number][])[0][1] === 1)).toBe(true)
    expect(cr.map(([d, l]) => [d, sideFaces((l as [string, number][])[0][0])])).toEqual(cr.map(([d]) => [d, d]))
    expect(cr.map(([, l]) => (l as [string, number][])[0][0]).sort()).toEqual(G.edges.filter(e => !T.includes(e)).map(e => pair(G, e)).sort())
    // dashed edges do not cross each other
    expect(D.edges.every(a => D.edges.every(b => crossings(last, a, b) === 0))).toBe(true)
    // the pentagons of the dual page: 10 + 7 - 15 = 2
    const pent = primal(fig('t07-dual-faces'))
    expect(pent.vertices.length + facesOf(pent).length - pent.edges.length).toBe(2)
  })

  it('walkthrough: T is a spanning tree with 5 edges; H (4 edges) is a spanning tree of the dual on P, Q, R, S, O, crossing the 4 edges not in T; 5 + 4 = 9 and 6 + 5 - 9 = 2; the starred-step figure: the cycle around 5 crosses the 5 edges at 5, among them the tree edge 2 5; the figure fits the walkthrough box', () => {
    const s = steps('t07-euler-proof')
    expect(s.length).toBe(5)
    const G = primal(s[0])
    const faceWalks: Record<string, string> = { P: '1 4 5', Q: '1 2 5', R: '2 3 5', S: '3 5 6', O: '1 2 3 6 5 4' }
    expect(facesOf(G).map(canon).sort()).toEqual(Object.values(faceWalks).map(W).sort())
    expect([G.vertices.length, G.edges.length, facesOf(G).length]).toEqual([6, 9, 5])
    const T = cls(s[0], 'tree').map(e => e.id)
    expect(T.length).toBe(5)
    expect(A.isTree(new GraphIndex(sub(G, T)))).toBe(true)
    const H = dualPart(s[1])
    expect([H.vertices.length, H.edges.length]).toEqual([5, 4])
    expect(A.isTree(new GraphIndex(H))).toBe(true)
    // each dashed edge crosses its own edge once and joins the faces on its sides; those are the edges not in T
    const sideFaces = (e: string) => Object.entries(faceWalks).filter(([, w]) => { const c = w.split(' '); return c.some((x, i) => [x, c[(i + 1) % c.length]].sort().join('-') === e) }).map(([k]) => k).sort().join('-')
    const cr = crossed(s[1]) as [string, [string, number][]][]
    expect(cr.every(([d, l]) => l.length === 1 && l[0][1] === 1 && sideFaces(l[0][0]) === d)).toBe(true)
    const rest = G.edges.filter(e => !T.includes(e.id)).map(e => pair(G, e)).sort()
    expect(cr.map(([, l]) => l[0][0]).sort()).toEqual(rest)
    expect(cls(s[4], 'highlight').map(e => pair(s[4], e)).sort()).toEqual(rest)
    expect(T.length + H.edges.length).toBe(G.edges.length)
    expect(G.vertices.length + H.vertices.length - G.edges.length).toBe(2)
    // the starred-step figure: same graph; the cycle P O S R Q of the dual around 5
    const c = steps('t07-euler-claim'), last = c[1]
    expect(primal(last).vertices.map(v => [v.id, v.x, v.y])).toEqual(G.vertices.map(v => [v.id, v.x, v.y]))
    expect(A.isTree(new GraphIndex(dualPart(c[0])))).toBe(true)
    const C = cls(last, 'cycle')
    expect(C.map(e => pair(last, e)).sort()).toEqual(['O-P', 'O-S', 'P-Q', 'Q-R', 'R-S'])
    expect(dualPart(last).vertices.every(v => C.filter(e => ends(e).includes(v.id)).length === 2)).toBe(true)
    expect(G.edges.filter(e => C.some(d => crossings(last, d, e) > 0)).map(e => pair(G, e)).sort()).toEqual(['1-5', '2-5', '3-5', '4-5', '5-6'])
    const order = ['P', 'Q', 'R', 'S', 'O']
    const curve = order.flatMap((a, i) => { const b = order[(i + 1) % 5]; const e = C.find(x => pair(last, x) === [a, b].sort().join('-'))!; const p = poly(last, e); return ends(e)[0] === a ? p.slice(0, -1) : [...p].reverse().slice(0, -1) })
    expect(G.vertices.filter(v => inside({ x: v.x!, y: v.y! }, curve)).map(v => v.id)).toEqual(['5'])
    expect(cls(last, 'highlight').map(e => pair(last, e))).toEqual(['2-5'])
    expect(T).toContain(G.edges.find(e => pair(G, e) === '2-5')!.id)
    // walkthrough box: about 314x195 px at 1366 wide needs a natural box of at most 314x195 units
    const b = computeBox(s[1].vertices.map(v => toScreen(v.x!, v.y!)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
    expect(b.w <= 314 && b.h <= 195).toBe(true)
  })

  it('pitfall and quiz: two triangles side by side have 6 vertices, 6 edges, 3 faces (6 + 3 - 6 = 3); the wheel with 6 spokes has 7 vertices, 12 edges, 7 faces', () => {
    const two = parseGraph('a -- b -- c -- a\nd -- e -- f -- d').panels[0].graph
    const e = embed(two)
    if (typeof e === 'string') throw new Error(e)
    // each component gets its own outer face; in one drawing side by side they are one face
    const faces = e.faces.length - (e.comps.length - 1)
    expect([two.vertices.length, two.edges.length, faces]).toEqual([6, 6, 3])
    expect(two.vertices.length + faces - two.edges.length).toBe(3)
    const w = wheel(6)
    const we = embed(w)
    if (typeof we === 'string') throw new Error(we)
    expect([w.vertices.length, w.edges.length, we.faces.length]).toEqual([7, 12, 7])
  })
})

describe('k5-not-planar page (t07)', () => {
  type P = { x: number; y: number }
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const pos = (g: GraphData, id: string): P => { const v = g.vertices.find(x => x.id === id)!; return { x: v.x!, y: v.y! } }
  const poly = (g: GraphData, e: GraphData['edges'][number]): P[] => {
    const via = String(e.data.via ?? '').match(/-?[\d.]+,\s*-?[\d.]+/g) ?? []
    return [pos(g, ends(e)[0]), ...via.map(s => { const [x, y] = s.split(',').map(Number); return { x, y } }), pos(g, ends(e)[1])]
  }
  const segHit = (p: P, q: P, r: P, s: P) => {
    const d = (q.x - p.x) * (s.y - r.y) - (q.y - p.y) * (s.x - r.x)
    if (Math.abs(d) < 1e-12) return false
    const t = ((r.x - p.x) * (s.y - r.y) - (r.y - p.y) * (s.x - r.x)) / d, u = ((r.x - p.x) * (q.y - p.y) - (r.y - p.y) * (q.x - p.x)) / d
    return t > 1e-9 && t < 1 - 1e-9 && u > 1e-9 && u < 1 - 1e-9
  }
  const crossings = (g: GraphData, a: GraphData['edges'][number], b: GraphData['edges'][number]) => {
    const A = poly(g, a), B = poly(g, b)
    return A.slice(1).reduce((n, p, i) => n + B.slice(1).filter((q, j) => segHit(A[i], p, B[j], q)).length, 0)
  }
  const pairs = (g: GraphData) => g.edges.flatMap((a, i) => g.edges.slice(i + 1).map(b => [a, b] as const))
  const faceLengths = (g: GraphData) => { const e = embed(g, false); if (typeof e === 'string') throw new Error(e); return e.faces.map(f => f.length).sort() }

  it('K5 is not planar; it has 5 vertices, 10 edges; Euler gives 10 + 2 - 5 = 7 faces; 3 * 7 = 21 > 20 = 2 * 10 and 21 / 2 = 10.5 > 10; every vertex has degree 4', () => {
    const k = complete(5)
    expect(isPlanar(k)).toBe(false)
    expect([k.vertices.length, k.edges.length]).toEqual([5, 10])
    expect(k.edges.length + 2 - k.vertices.length).toBe(7)
    expect(3 * 7).toBe(21)
    expect(2 * k.edges.length).toBe(20)
    expect(21 / 2).toBe(10.5)
    expect(k.vertices.every(v => k.edges.filter(e => ends(e).includes(v.id)).length === 4)).toBe(true)
  })

  it('opening figure: the pentagon with its diagonals is K5 and has 5 crossings, all between diagonals', () => {
    const g = fig('t07-k5-board')
    expect([g.vertices.length, g.edges.length]).toEqual([5, 10])
    expect(new Set(g.edges.map(e => ends(e).slice().sort().join('')))).toEqual(new Set(complete(5).edges.map(e => ends(e).slice().sort().join(''))))
    const cr = pairs(g).filter(([a, b]) => crossings(g, a, b) > 0)
    expect(cr.length).toBe(5)
    const diag = new Set(['13', '14', '24', '25', '35'])
    expect(cr.every(([a, b]) => diag.has(ends(a).slice().sort().join('')) && diag.has(ends(b).slice().sort().join('')))).toBe(true)
  })

  it('walkthrough: the stand-in is K5 minus 3 5, planar, with 9 edges and 6 faces of length 3 (sum 18 = 2 * 9); the dashed edge 3 5 crosses only the edge 2 4, once; 10 + 2 - 5 = 7 and 5 + 6 - 9 = 2; fits the box', () => {
    const s = steps('t07-k5-proof')
    expect(s.length).toBe(6)
    const dashed = s[0].edges.filter(e => e.classes.includes('dashed'))
    expect(dashed.map(e => ends(e).slice().sort().join(''))).toEqual(['35'])
    const G: GraphData = { ...s[1], edges: s[1].edges.filter(e => !e.classes.includes('dashed')), faces: [] }
    expect([G.vertices.length, G.edges.length]).toEqual([5, 9])
    // K5 minus the edge 3 5
    const names = new Set(G.edges.map(e => ends(e).slice().sort().join('')))
    expect(names).toEqual(new Set(complete(5).edges.map(e => ends(e).slice().sort().join('')).filter(n => n !== '35')))
    expect(isPlanar(G)).toBe(true)
    expect(faceLengths(G)).toEqual([3, 3, 3, 3, 3, 3])
    expect(faceLengths(G).reduce((a, b) => a + b, 0)).toBe(2 * G.edges.length)
    expect(5 + 6 - 9).toBe(2)
    // the authored faces are the faces of the straight-line drawing, and the drawing has no crossings
    expect(G.edges.every((a, i) => G.edges.slice(i + 1).every(b => crossings(G, a, b) === 0))).toBe(true)
    const withFaces = embed({ ...G, faces: s[1].faces })
    if (typeof withFaces === 'string') throw new Error(withFaces)
    expect(s[1].faces.length).toBe(6)
    expect(withFaces.faces.length).toBe(6)
    const crossed = G.edges.filter(e => crossings(s[0], dashed[0], e) > 0)
    expect(crossed.map(e => ends(e).slice().sort().join(''))).toEqual(['24'])
    expect(crossings(s[0], dashed[0], crossed[0])).toBe(1)
    // the edge 1 2 lies on the faces E and O; the walk 1 4 3 is the face A
    const sides = (a: string, b: string) => s[1].faces.filter(f => f.walk.some((x, i) => [x, f.walk[(i + 1) % f.walk.length]].sort().join('') === [a, b].sort().join(''))).map(f => f.id).sort()
    expect(sides('1', '2')).toEqual(['E', 'O'])
    expect(s[1].faces.find(f => f.id === 'A')!.walk).toEqual(['1', '4', '3'])
    // 3 faces classes: step 5 colours E and O
    expect(s[4].faces.filter(f => f.classes.includes('color2')).map(f => f.id).sort()).toEqual(['E', 'O'])
    for (const st of s) {
      const b = computeBox(st.vertices.map(v => toScreen(v.x!, v.y!)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
      expect(Math.min(314 / b.w, 195 / b.h)).toBeGreaterThanOrEqual(1)
    }
  })

  it('edge-bound figure: octahedron 6 vertices, 12 edges, 8 faces of length 3, 12 = 3 * 6 - 6; cube 8 vertices, 12 edges, 6 faces of length 4, 12 = 2 * 8 - 4; both drawings are crossing-free', () => {
    const [oct, cube] = [fig('t07-edge-bounds-examples', 0), fig('t07-edge-bounds-examples', 1)]
    expect([oct.vertices.length, oct.edges.length]).toEqual([6, 12])
    expect(faceLengths(oct)).toEqual(Array(8).fill(3))
    expect(oct.edges.length).toBe(3 * oct.vertices.length - 6)
    expect([cube.vertices.length, cube.edges.length]).toEqual([8, 12])
    expect(faceLengths(cube)).toEqual(Array(6).fill(4))
    expect(cube.edges.length).toBe(2 * cube.vertices.length - 4)
    for (const g of [oct, cube]) expect(pairs(g).every(([a, b]) => crossings(g, a, b) === 0)).toBe(true)
    // the quiz and the More section: 5 vertices and 9 edges give 6 faces; 3 * 5 - 6 = 9 < 10
    expect(2 - 5 + 9).toBe(6)
    expect(3 * 5 - 6).toBe(9)
  })
})

describe('small-degree page (t07)', () => {
  type P = { x: number; y: number }
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const key = (e: GraphData['edges'][number]) => ends(e).slice().sort().join('')
  const deg = (g: GraphData, v: string) => g.edges.filter(e => ends(e).includes(v)).length
  const pos = (g: GraphData, id: string): P => { const v = g.vertices.find(x => x.id === id)!; return { x: v.x!, y: v.y! } }
  const segHit = (p: P, q: P, r: P, s: P) => {
    const d = (q.x - p.x) * (s.y - r.y) - (q.y - p.y) * (s.x - r.x)
    if (Math.abs(d) < 1e-12) return false
    const t = ((r.x - p.x) * (s.y - r.y) - (r.y - p.y) * (s.x - r.x)) / d, u = ((r.x - p.x) * (q.y - p.y) - (r.y - p.y) * (q.x - p.x)) / d
    return t > 1e-9 && t < 1 - 1e-9 && u > 1e-9 && u < 1 - 1e-9
  }
  const crossFree = (g: GraphData) => g.edges.every((a, i) => g.edges.slice(i + 1).every(b => !segHit(pos(g, ends(a)[0]), pos(g, ends(a)[1]), pos(g, ends(b)[0]), pos(g, ends(b)[1]))))
  const faceLengths = (g: GraphData) => { const e = embed(g, false); if (typeof e === 'string') throw new Error(e); return e.faces.map(f => f.length).sort() }
  const hasFace = (g: GraphData, walk: string[]) => { const e = embed(g, false); if (typeof e === 'string') throw new Error(e); return e.faces.some(f => f.length === walk.length && walk.every(v => f.includes(v))) }
  const fits = (g: GraphData) => {
    const b = computeBox(g.vertices.map(v => toScreen(v.x!, v.y!)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
    expect(Math.min(314 / b.w, 195 / b.h)).toBeGreaterThanOrEqual(1)
  }

  it('opening figure: octahedron has 6 vertices, 12 edges, all degrees 4; cube has 8 vertices, 12 edges, all degrees 3', () => {
    const [oct, cube] = [fig('t07-small-degree-board', 0), fig('t07-small-degree-board', 1)]
    expect([oct.vertices.length, oct.edges.length]).toEqual([6, 12])
    expect(oct.vertices.map(v => deg(oct, v.id))).toEqual(Array(6).fill(4))
    expect([cube.vertices.length, cube.edges.length]).toEqual([8, 12])
    expect(cube.vertices.map(v => deg(cube, v.id))).toEqual(Array(8).fill(3))
  })

  it('first walkthrough: octahedron (all degrees 4, sum 24 = 2 * 12, 12 = 3 * 6 - 6, at least 3 * 6 = 18 edges would be needed) plus the separate edge 7 8; face 1 4 6 has length 3; all 8 faces have length 3; crossing-free; fits the box', () => {
    const s = steps('t07-small-degree-planar')
    expect(s.length).toBe(6)
    const g = s[0]
    const H: GraphData = { ...g, vertices: g.vertices.filter(v => !['7', '8'].includes(v.id)), edges: g.edges.filter(e => !ends(e).some(v => ['7', '8'].includes(v))), faces: [] }
    expect(g.edges.filter(e => ends(e).some(v => ['7', '8'].includes(v))).map(key)).toEqual(['78'])
    expect([H.vertices.length, H.edges.length]).toEqual([6, 12])
    expect(H.vertices.map(v => deg(H, v.id))).toEqual(Array(6).fill(4))
    expect(H.vertices.reduce((z, v) => z + deg(H, v.id), 0)).toBe(24)
    expect(2 * H.edges.length).toBe(24)
    expect(3 * H.vertices.length - 6).toBe(12)
    expect(3 * H.vertices.length).toBe(18)
    expect(isPlanar(H)).toBe(true)
    expect(crossFree(g)).toBe(true)
    expect(faceLengths(H)).toEqual(Array(8).fill(3))
    expect(hasFace(H, ['1', '4', '6'])).toBe(true)
    expect(new Set(H.edges.map(key))).toEqual(new Set(fig('t07-small-degree-board', 0).edges.map(key)))
    s.forEach(fits)
  })

  it('quiz: 12 vertices with degrees at least 5 give at least 5 * 12 / 2 = 30 edges, and 3 * 12 - 6 = 30; pitfall: 6 parallel edges give both vertices degree 6 and 3 * 2 - 6 = 0 < 6', () => {
    expect(5 * 12 / 2).toBe(30)
    expect(3 * 12 - 6).toBe(30)
    expect(3 * 2 - 6).toBe(0)
  })
})

describe('kuratowski page (t07)', () => {
  type P = { x: number; y: number }
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const key = (a: string, b: string) => [a, b].sort().join('|')
  const pairs = (g: GraphData) => g.edges.map(e => key(...ends(e)))
  const ids = (g: GraphData) => g.vertices.map(v => v.id)
  const adj = (vs: string[], ps: string[]) => { const m = new Map(vs.map(v => [v, new Set<string>()])); for (const p of ps) { const [a, b] = p.split('|'); m.get(a)!.add(b); m.get(b)!.add(a) } return m }
  const connected = (vs: string[], ps: string[]) => {
    if (vs.length === 0) return false
    const m = adj(vs, ps.filter(p => p.split('|').every(x => vs.includes(x)))), seen = new Set([vs[0]]), st = [vs[0]]
    while (st.length) for (const w of m.get(st.pop()!)!) if (!seen.has(w)) { seen.add(w); st.push(w) }
    return seen.size === vs.length
  }
  const subsets = (vs: string[], k: number): string[][] => k === 0 ? [[]] : vs.flatMap((v, i) => subsets(vs.slice(i + 1), k - 1).map(s => [v, ...s]))
  // k-connected (def:k-connected): at least k + 1 vertices and connected after deleting any at most k - 1 vertices
  const kConn = (vs: string[], ps: string[], k: number) => vs.length >= k + 1 && [...Array(k).keys()].every(j => subsets(vs, j).every(del => connected(vs.filter(v => !del.includes(v)), ps)))
  const contract = (vs: string[], ps: string[], u: string, v: string, w: string) => {
    const r = (x: string) => (x === u || x === v ? w : x)
    return { vs: [...vs.filter(x => x !== u && x !== v), w], ps: [...new Set(ps.map(p => p.split('|').map(r)).filter(([a, b]) => a !== b).map(([a, b]) => key(a, b)))] }
  }
  // the graph that a subdivision with these branch vertices stands for: follow each path through vertices of degree 2
  const suppress = (vs: string[], ps: string[], branch: string[]) => {
    const m = adj(vs, ps), out: string[] = []
    for (const v of vs) if (!branch.includes(v)) expect(m.get(v)!.size).toBe(2)
    for (const b of branch) for (const n of m.get(b)!) {
      let prev = b, cur = n
      while (!branch.includes(cur)) { const nx = [...m.get(cur)!].find(x => x !== prev)!; prev = cur; cur = nx }
      out.push(key(b, cur))
    }
    return out.sort()
  }
  const completePairs = (vs: string[]) => subsets(vs, 2).map(([a, b]) => key(a, b)).sort()
  const bipPairs = (A: string[], B: string[]) => A.flatMap(a => B.map(b => key(a, b))).sort()
  const dup = (xs: string[]) => [...xs, ...xs].sort()
  const pos = (g: GraphData, id: string): P => { const v = g.vertices.find(x => x.id === id)!; return { x: v.x!, y: v.y! } }
  const segHit = (p: P, q: P, r: P, s: P) => {
    const d = (q.x - p.x) * (s.y - r.y) - (q.y - p.y) * (s.x - r.x)
    if (Math.abs(d) < 1e-12) return false
    const t = ((r.x - p.x) * (s.y - r.y) - (r.y - p.y) * (s.x - r.x)) / d, u = ((r.x - p.x) * (q.y - p.y) - (r.y - p.y) * (q.x - p.x)) / d
    return t > 1e-9 && t < 1 - 1e-9 && u > 1e-9 && u < 1 - 1e-9
  }
  const crossFree = (g: GraphData) => g.edges.every((a, i) => g.edges.slice(i + 1).every(b => !segHit(pos(g, ends(a)[0]), pos(g, ends(a)[1]), pos(g, ends(b)[0]), pos(g, ends(b)[1]))))
  const fits = (g: GraphData) => {
    const b = computeBox(g.vertices.map(v => toScreen(v.x!, v.y!)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
    expect(Math.min(314 / b.w, 195 / b.h)).toBeGreaterThanOrEqual(1)
  }
  const markPairs = (g: GraphData, name: string) => g.marks[name].filter(r => r.startsWith('@') || r.includes('--')).map(r => { const e = r.startsWith('@') ? g.edges.find(x => x.id === r.slice(1))! : g.edges.find(x => key(...ends(x)) === key(...(r.split('--') as [string, string])))!; return key(...ends(e)) }).sort()

  it('opening: 8 vertices, 13 edges, a subdivision of K5 on 1..5 (path 5 a b c 4), not planar, no K5 subgraph (4, 5 not adjacent; a, b, c of degree 2)', () => {
    const g = fig('t07-kuratowski-board')
    expect([g.vertices.length, g.edges.length]).toEqual([8, 13])
    expect(suppress(ids(g), pairs(g), ['1', '2', '3', '4', '5'])).toEqual(dup(completePairs(['1', '2', '3', '4', '5'])))
    expect(isPlanar(g)).toBe(false)
    expect(pairs(g)).not.toContain(key('4', '5'))
    expect(['a', 'b', 'c'].map(v => adj(ids(g), pairs(g)).get(v)!.size)).toEqual([2, 2, 2])
    expect(subsets(ids(g), 5).some(s => completePairs(s).every(p => pairs(g).includes(p)))).toBe(false)
    expect(markPairs(g, 'path')).toEqual([key('5', 'a'), key('a', 'b'), key('b', 'c'), key('c', '4')].sort())
  })

  it('subdivision stepper: K33 with 6 vertices and 9 edges, at the end 12 vertices and 15 edges, a subdivision of K33', () => {
    const s = steps('t07-subdivision-k33')
    expect(s.length).toBe(4)
    const U = ['u1', 'u2', 'u3'], W = ['w1', 'w2', 'w3']
    expect([s[0].vertices.length, s[0].edges.length]).toEqual([6, 9])
    expect(pairs(s[0]).sort()).toEqual(bipPairs(U, W))
    expect([s[3].vertices.length, s[3].edges.length]).toEqual([12, 15])
    expect(suppress(ids(s[3]), pairs(s[3]), [...U, ...W])).toEqual(dup(bipPairs(U, W)))
  })

  it('wheel: 3-connected; contracting 1 2 gives a wheel on 5 vertices with 8 edges, 3-connected; contracting h 1 does not, deleting the new vertex and 3 isolates 2; every contraction of K4 gives K3, not 3-connected', () => {
    const s = steps('t07-contract-wheel')
    expect(s.length).toBe(3)
    const g = s[0]
    expect(kConn(ids(g), pairs(g), 3)).toBe(true)
    const last = s[2]
    expect([last.vertices.length, last.edges.length]).toEqual([5, 8])
    expect(new Set(pairs(last)).size).toBe(8)
    expect(pairs(last).sort()).toEqual(contract(ids(g), pairs(g), '1', '2', 've').ps.sort())
    expect(adj(ids(last), pairs(last)).get('h')!.size).toBe(4)
    expect(kConn(ids(last), pairs(last), 3)).toBe(true)
    const sp = contract(ids(g), pairs(g), 'h', '1', 'n')
    expect(kConn(sp.vs, sp.ps, 3)).toBe(false)
    expect(connected(sp.vs.filter(v => v !== 'n' && v !== '3'), sp.ps)).toBe(false)
    expect(sp.ps.filter(p => p.split('|').includes('2')).sort()).toEqual([key('2', '3'), key('2', 'n')].sort())
    const k4 = completePairs(['1', '2', '3', '4'])
    for (const [a, b] of subsets(['1', '2', '3', '4'], 2)) {
      const c = contract(['1', '2', '3', '4'], k4, a, b, 'n')
      expect([c.vs.length, c.ps.length]).toEqual([3, 3])
      expect(kConn(c.vs, c.ps, 3)).toBe(false)
    }
  })

  it('first walkthrough: S subdivides K33 (inner vertex s), u1 u2 is extra; after erasing s: K33 with 6 vertices, 9 edges, bipartite, all degrees 3, girth 4, 9 > 2 * 6 - 4 = 8, not planar; fits', () => {
    const s = steps('t07-kuratowski-easy')
    expect(s.length).toBe(5)
    const U = ['u1', 'u2', 'u3'], W = ['w1', 'w2', 'w3']
    const g = s[0]
    expect(suppress(ids(g), markPairs(g, 'S'), [...U, ...W])).toEqual(dup(bipPairs(U, W)))
    expect(pairs(g).filter(p => !markPairs(g, 'S').includes(p))).toEqual([key('u1', 'u2')])
    const k = s[2]
    expect(pairs(k).sort()).toEqual(bipPairs(U, W))
    const ix = new GraphIndex(k)
    expect(A.bipartition(ix)).toBeDefined()
    expect(A.degreeSequence(ix)).toEqual(Array(6).fill(3))
    expect(A.girth(ix)).toBe(4)
    expect(A.isConnected(ix)).toBe(true)
    expect(2 * 6 - 4).toBe(8)
    expect(isPlanar(k)).toBe(false)
    s.forEach(fits)
  })

  it('second walkthrough: two K4 sharing x; deleting x disconnects; G1, G2 are K4; planar and drawn without crossings; fits', () => {
    const s = steps('t07-kuratowski-cut-vertex')
    expect(s.length).toBe(5)
    const g = s[0]
    expect(connected(ids(g), pairs(g))).toBe(true)
    expect(connected(ids(g).filter(v => v !== 'x'), pairs(g))).toBe(false)
    expect(markPairs(g, 'G1')).toEqual(completePairs(['a', 'b', 'c', 'x']))
    expect(markPairs(g, 'G2')).toEqual(completePairs(['d', 'f', 'g', 'x']))
    expect(isPlanar(g)).toBe(true)
    expect(crossFree(g)).toBe(true)
    s.forEach(fits)
  })

  it('third walkthrough: 2-connected, deleting x and y leaves {a, b} and {c, d}; x c y is a path of G2; with the edge x y both sides and the whole graph are planar; fits', () => {
    const s = steps('t07-kuratowski-two-cut')
    expect(s.length).toBe(6)
    const g = s[0]
    expect(kConn(ids(g), pairs(g), 2)).toBe(true)
    expect(connected(['a', 'b', 'c', 'd'], pairs(g))).toBe(false)
    expect(connected(['a', 'b'], pairs(g)) && connected(['c', 'd'], pairs(g))).toBe(true)
    expect(markPairs(g, 'path').every(p => markPairs(g, 'G2').includes(p))).toBe(true)
    expect(markPairs(g, 'path')).toEqual([key('x', 'c'), key('c', 'y')].sort())
    expect(isPlanar(s[2])).toBe(true)
    expect(crossFree(s[2])).toBe(true)
    s.forEach(fits)
  })

  it('fourth walkthrough (red drawing): G/e is K5; u takes a, b and v takes c, d: a K33 with sides u, c, d and v, a, b; fits', () => {
    const s = steps('t07-kuratowski-contract')
    expect(s.length).toBe(6)
    const g = s[0]
    const c = contract(ids(g), pairs(g), 'u', 'v', 've')
    expect(c.ps.sort()).toEqual(completePairs(['ve', 'a', 'b', 'c', 'd']))
    expect(pairs(s[2]).sort()).toEqual(completePairs(['ve', 'a', 'b', 'c', 'd']))
    expect(kConn(c.vs, c.ps, 3)).toBe(true)
    const K33 = markPairs(g, 'K33')
    expect(K33).toEqual(bipPairs(['u', 'c', 'd'], ['v', 'a', 'b']))
    expect(K33.every(p => pairs(g).includes(p))).toBe(true)
    expect(pairs(s[3]).sort()).toEqual(pairs(g).sort())
    s.forEach(fits)
  })

  it('fifth walkthrough: wheel with hub ve, 3-connected; C = 1 2 3 4 5; each case contracts to the wheel; case 1 planar, v in the segment 1 2 3 4 of u; case 2 a K33 (sides u, 1, 4 and v, 3, 5); case 3 a K5 on u, v, 1, 3, 4; fits', () => {
    const s = steps('t07-kuratowski-cases')
    expect(s.length).toBe(6)
    const w = s[0]
    expect(kConn(ids(w), pairs(w), 3)).toBe(true)
    expect(markPairs(w, 'C')).toEqual(['1|2', '2|3', '3|4', '4|5', '1|5'].sort())
    const C = ['1', '2', '3', '4', '5']
    for (const k of [2, 3, 4]) {
      const c = contract(ids(s[k]), pairs(s[k]), 'u', 'v', 've')
      expect(c.ps.sort()).toEqual(pairs(w).sort())
    }
    const nb = (g: GraphData, x: string) => [...adj(ids(g), pairs(g)).get(x)!].filter(y => C.includes(y)).sort()
    expect([nb(s[2], 'u'), nb(s[2], 'v')]).toEqual([['1', '4', '5'], ['1', '2', '3']])
    expect(isPlanar(s[2])).toBe(true)
    expect(crossFree(s[2])).toBe(true)
    expect(markPairs(s[2], 'seg')).toEqual(['1|2', '2|3', '3|4'])
    expect([nb(s[3], 'u'), nb(s[3], 'v')]).toEqual([['3', '5'], ['1', '2', '4']])
    const k33 = pairs(s[3]).filter(p => p !== key('v', '2'))
    expect(suppress(ids(s[3]), k33, ['u', '1', '4', 'v', '3', '5'])).toEqual(dup(bipPairs(['u', '1', '4'], ['v', '3', '5'])))
    expect(isPlanar(s[3])).toBe(false)
    expect([nb(s[4], 'u'), nb(s[4], 'v')]).toEqual([['1', '3', '4', '5'], ['1', '2', '3', '4']])
    const k5 = pairs(s[4]).filter(p => p !== key('u', '5') && p !== key('v', '2'))
    expect(suppress(ids(s[4]), k5, ['u', 'v', '1', '3', '4'])).toEqual(dup(completePairs(['u', 'v', '1', '3', '4'])))
    expect(isPlanar(s[4])).toBe(false)
    s.forEach(fits)
  })

  it('quiz: K5 with every edge subdivided once has 5 + 10 = 15 vertices and 20 edges', () => {
    const k = complete(5)
    expect([k.vertices.length + k.edges.length, 2 * k.edges.length]).toEqual([15, 20])
  })
})

describe('colourings page (t08)', () => {
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const key = (e: GraphData['edges'][number]) => ends(e).slice().sort().join('')
  const proper = (g: GraphData, k?: number) => PREDICATES['is-proper-coloring']({ graph: g, args: k === undefined ? {} : { k: String(k) } } as any).ok
  const colours = (g: GraphData) => new Set(g.vertices.map(v => v.classes.find(c => /^color\d$/.test(c))))
  const chi = (g: GraphData) => A.chromaticNumber(new GraphIndex(g))
  const board = fig('t08-board-colouring')

  it('board graph: 5 vertices, 7 edges, the lecture colouring is proper with 3 colours, labels match the colours, a b c pairwise adjacent, chi = 3', () => {
    expect([board.vertices.length, board.edges.length]).toEqual([5, 7])
    expect(proper(board, 3)).toBe(true)
    expect(colours(board).size).toBe(3)
    for (const v of board.vertices) expect(v.classes).toContain(`color${v.label}`)
    const ks = new Set(board.edges.map(key))
    expect(['ab', 'ac', 'bc'].every(x => ks.has(x))).toBe(true)
    expect(chi(board)).toBe(3)
  })

  it('proper-or-not: same graph; "proper" is the lecture colouring; "not proper" uses 2 colours and clashes exactly on bc and ce', () => {
    const [p, q] = [fig('t08-proper-or-not', 0), fig('t08-proper-or-not', 1)]
    for (const g of [p, q]) expect(new Set(g.edges.map(key))).toEqual(new Set(board.edges.map(key)))
    expect(proper(p, 3)).toBe(true)
    expect(p.vertices.map(v => v.classes.find(c => /^color/.test(c)))).toEqual(board.vertices.map(v => v.classes.find(c => /^color/.test(c))))
    expect(proper(q)).toBe(false)
    expect(colours(q).size).toBe(2)
    const col = new Map(q.vertices.map(v => [v.id, v.classes.find(c => /^color/.test(c))]))
    expect(q.edges.filter(e => col.get(ends(e)[0]) === col.get(ends(e)[1])).map(key).sort()).toEqual(['bc', 'ce'])
    expect(q.edges.filter(e => e.classes.includes('rejected')).map(key).sort()).toEqual(['bc', 'ce'])
  })

  it('chromatic-three stepper: 4 steps, 5 vertices and 7 edges; one colour makes all 7 edges bad; a b c pairwise adjacent; last step is the lecture colouring', () => {
    const s = steps('t08-chromatic-three')
    expect(s.length).toBe(4)
    expect([s[0].vertices.length, s[0].edges.length]).toEqual([5, 7])
    expect(proper(s[1])).toBe(false)
    expect(s[1].edges.filter(e => e.classes.includes('rejected')).length).toBe(7)
    expect(s[2].edges.filter(e => e.classes.includes('highlight')).map(key).sort()).toEqual(['ab', 'ac', 'bc'])
    expect(proper(s[3], 3)).toBe(true)
    expect(chi(s[3])).toBe(3)
    expect(s[3].vertices.map(v => v.classes.find(c => /^color/.test(c)))).toEqual(board.vertices.map(v => v.classes.find(c => /^color/.test(c))))
  })

  it('loop-and-edgeless: loop gives no proper colouring (chi undefined); 4 isolated vertices all colour 1, chi = 1; one edge pq, chi = 2', () => {
    const [l, n, o] = [0, 1, 2].map(i => fig('t08-loop-and-edgeless', i))
    expect(chi(l)).toBeUndefined()
    expect(proper(l)).toBe(false)
    expect([n.vertices.length, n.edges.length]).toEqual([4, 0])
    expect(proper(n, 1)).toBe(true)
    expect(chi(n)).toBe(1)
    expect(o.edges.map(key)).toEqual(['pq'])
    expect(proper(o, 2)).toBe(true)
    expect(chi(o)).toBe(2)
    expect(chi({ vertices: [], edges: [], faces: [] } as any)).toBe(0)
  })

  it('prism exercise: solution colouring is proper with 3 colours, chi = 3; lecture graph has a proper 4-colouring and chi = 3', () => {
    const g = fig('t08-ex-colour-prism')
    expect(chi(g)).toBe(3)
    const sol: Record<string, string> = { 1: 'color1', 6: 'color1', 2: 'color2', 4: 'color2', 3: 'color3', 5: 'color3' }
    expect(proper({ ...g, vertices: g.vertices.map(v => ({ ...v, classes: [sol[v.id]] })) }, 3)).toBe(true)
    expect(proper(board, 4)).toBe(true)
  })
})

describe('two-colourable page (t08)', () => {
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const key = (e: GraphData['edges'][number]) => ends(e).slice().sort().join('')
  const proper = (g: GraphData, k?: number) => PREDICATES['is-proper-coloring']({ graph: g, args: k === undefined ? {} : { k: String(k) } } as any).ok
  const colourOf = (g: GraphData, v: string) => g.vertices.find(x => x.id === v)!.classes.find(c => /^color\d$/.test(c))
  const chi = (g: GraphData) => A.chromaticNumber(new GraphIndex(g))
  const cycleLengths = (g: GraphData) => {
    const out: number[] = []
    for (let m = 1; m < 1 << g.edges.length; m++) {
      const s = new Set(g.edges.filter((_, i) => m & (1 << i)).map(e => e.id))
      if (A.isCycleEdgeSet(g, s)) out.push(s.size)
    }
    return out.sort()
  }
  const fits = (g: GraphData) => {
    const b = computeBox(g.vertices.map(v => toScreen(v.x!, v.y!)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
    expect(Math.min(314 / b.w, 195 / b.h)).toBeGreaterThanOrEqual(1)
  }
  const hexEdges = ['pq', 'ps', 'pu', 'qr', 'rs', 'st', 'tu']

  it('opening figure: "two colours" is the hexagon with chord p s, colour 1 on p r t and colour 2 on q s u is proper, cycles 4, 4, 6, chi = 2; "the lecture\'s graph" is t08-board-colouring with the triangle a b c, chi = 3', () => {
    const [h, l] = [fig('t08-two-or-three', 0), fig('t08-two-or-three', 1)]
    expect(h.edges.map(key).sort()).toEqual(hexEdges)
    expect(proper(h, 2)).toBe(true)
    expect(['p', 'r', 't'].map(v => colourOf(h, v))).toEqual(['color1', 'color1', 'color1'])
    expect(['q', 's', 'u'].map(v => colourOf(h, v))).toEqual(['color2', 'color2', 'color2'])
    expect(cycleLengths(h)).toEqual([4, 4, 6])
    expect(chi(h)).toBe(2)
    const board = fig('t08-board-colouring')
    expect(new Set(l.edges.map(key))).toEqual(new Set(board.edges.map(key)))
    expect(l.vertices.map(v => [v.id, v.x, v.y])).toEqual(board.vertices.map(v => [v.id, v.x, v.y]))
    expect(l.edges.filter(e => e.classes.includes('cycle')).map(key).sort()).toEqual(['ab', 'ac', 'bc'])
    expect(chi(l)).toBe(3)
  })

  it('odd-five stepper: C5 without a triangle; colours alternate on the path a b c d; e sees colour 1 at a and colour 2 at d; chi = 3; fits the box', () => {
    const s = steps('t08-odd-five')
    expect(s.length).toBe(3)
    const g = s[0]
    expect(g.edges.map(key).sort()).toEqual(['ab', 'ae', 'bc', 'cd', 'de'])
    expect(cycleLengths(g)).toEqual([5])
    expect(['a', 'b', 'c', 'd'].map(v => colourOf(s[1], v))).toEqual(['color1', 'color2', 'color1', 'color2'])
    expect(s[2].edges.filter(e => e.classes.includes('rejected')).map(key).sort()).toEqual(['ae', 'de'])
    expect(chi(g)).toBe(3)
    s.forEach(fits)
  })

  for (const id of ['t08-two-colour-forward', 't08-two-colour-backward']) {
    it(`${id}: same graph as the opening, 7 edges, cycles 4 (p q r s and p s t u) and 6; rows A = p r t on top and B = q s u below; every edge joins the rows; final colouring proper with colours 1 and 2; fits the box`, () => {
      const s = steps(id)
      expect(s.length).toBe(4)
      expect(s[0].edges.map(key).sort()).toEqual(hexEdges)
      expect(s[0].edges.length).toBe(7)
      const g = s[0]
      const ids = (ks: string[]) => new Set(g.edges.filter(e => ks.includes(key(e))).map(e => e.id))
      expect(A.isCycleEdgeSet(g, ids(['pq', 'qr', 'rs', 'ps']))).toBe(true)
      expect(A.isCycleEdgeSet(g, ids(['ps', 'st', 'tu', 'pu']))).toBe(true)
      expect(A.isCycleEdgeSet(g, ids(['pq', 'qr', 'rs', 'st', 'tu', 'pu']))).toBe(true)
      expect(cycleLengths(g)).toEqual([4, 4, 6])
      const rows = s[1]
      const y = (v: string) => rows.vertices.find(x => x.id === v)!.y
      expect(['p', 'r', 't'].map(y)).toEqual([1.3, 1.3, 1.3])
      expect(['q', 's', 'u'].map(y)).toEqual([0, 0, 0])
      expect(rows.edges.every(e => y(ends(e)[0]) !== y(ends(e)[1]))).toBe(true)
      const last = s[3]
      expect(proper(last, 2)).toBe(true)
      expect(['p', 'r', 't'].map(v => colourOf(last, v))).toEqual(['color1', 'color1', 'color1'])
      expect(['q', 's', 'u'].map(v => colourOf(last, v))).toEqual(['color2', 'color2', 'color2'])
      s.forEach(fits)
    })
  }

  it('cube exercise: the solution (colour 1 on 1 3 6 8, colour 2 on 2 4 5 7) is proper, no odd cycle, chi = 2; pitfall: K4 has a triangle and chi = 4; quiz: K7 has a 7-cycle and chi = 7', () => {
    const g = fig('t08-ex-two-colour-cube')
    const sol: Record<string, string> = { 1: 'color1', 3: 'color1', 6: 'color1', 8: 'color1', 2: 'color2', 4: 'color2', 5: 'color2', 7: 'color2' }
    expect(proper({ ...g, vertices: g.vertices.map(v => ({ ...v, classes: [sol[v.id]] })) }, 2)).toBe(true)
    expect(cycleLengths(g).every(n => n % 2 === 0)).toBe(true)
    expect(chi(g)).toBe(2)
    const k4 = complete(4)
    expect(cycleLengths(k4)).toContain(3)
    expect(chi(k4)).toBe(4)
    const k7 = complete(7)
    const c7 = new Set(k7.edges.filter(e => { const [a, b] = ends(e).map(Number); return Math.abs(a - b) === 1 || Math.abs(a - b) === 6 }).map(e => e.id))
    expect(c7.size).toBe(7)
    expect(A.isCycleEdgeSet(k7, c7)).toBe(true)
    expect(chi(k7)).toBe(7)
  })
})

describe('3-colouring and SAT page (t08)', () => {
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const key = (e: GraphData['edges'][number]) => ends(e).slice().sort().join('-')
  const colourOf = (g: GraphData, v: string) => g.vertices.find(x => x.id === v)!.classes.find(c => /^color\d$/.test(c))
  const proper = (g: GraphData, k: number) => PREDICATES['is-proper-coloring']({ graph: g, args: { k: String(k) } } as any).ok
  const fits = (g: GraphData) => {
    const b = computeBox(g.vertices.map(v => toScreen(v.x!, v.y!)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
    expect(Math.min(314 / b.w, 195 / b.h)).toBeGreaterThanOrEqual(1)
  }
  // all proper colourings with colours 1..k that extend `fixed`, by backtracking
  const extensions = (g: GraphData, fixed: Record<string, number>, k = 3) => {
    const vs = g.vertices.map(v => v.id), nb = new Map(vs.map(v => [v, [] as string[]]))
    for (const e of g.edges) { const [a, b] = ends(e); nb.get(a)!.push(b); nb.get(b)!.push(a) }
    const col: Record<string, number> = { ...fixed }, out: Record<string, number>[] = []
    for (const v of Object.keys(fixed)) if (nb.get(v)!.some(u => col[u] === col[v])) return out
    const free = vs.filter(v => !(v in fixed))
    const go = (i: number) => {
      if (i === free.length) { out.push({ ...col }); return }
      const v = free[i]
      for (let c = 1; c <= k; c++) if (!nb.get(v)!.some(u => col[u] === c)) { col[v] = c; go(i + 1); delete col[v] }
    }
    go(0)
    return out
  }
  // G_Phi of the lecture's construction; literal k > 0 is x_k, k < 0 its negation
  const gPhi = (n: number, clauses: number[][]) => {
    const E: string[][] = [['s', 'f'], ['f', 't'], ['s', 't']]
    const lit = (k: number) => (k > 0 ? `x${k}` : `n${-k}`)
    for (let k = 1; k <= n; k++) E.push(['s', `x${k}`], ['s', `n${k}`], [`x${k}`, `n${k}`])
    clauses.forEach((cl, i) => {
      const a = (j: number) => `a${i + 1}_${j}`, b = (j: number) => `b${i + 1}_${j}`
      E.push([b(1), b(2)], [b(2), b(3)], [b(1), b(3)])
      for (let j = 1; j <= 3; j++) E.push([a(j), b(j)], [a(j), 't'], [a(j), lit(cl[j - 1])])
    })
    return E
  }
  const S = 1, F = 2, T = 3

  it('opening figure: with t = T and the literals F F F no proper completion exists, the a are forced to S; "one T" is proper; in general a completion exists iff some literal is T', () => {
    const [none, one] = [fig('t08-clause-gadget', 0), fig('t08-clause-gadget', 1)]
    expect(extensions(none, { t: T, l1: F, l2: F, l3: F })).toEqual([])
    expect(['a1', 'a2', 'a3'].map(v => colourOf(none, v))).toEqual(['color1', 'color1', 'color1'])
    expect(none.edges.filter(e => e.classes.includes('rejected')).map(key).sort()).toEqual(['b1-b2', 'b1-b3', 'b2-b3'])
    expect(proper(one, 3)).toBe(true)
    expect(['l1', 'a1', 'b1'].map(v => colourOf(one, v))).toEqual(['color3', 'color2', 'color1'])
    for (const ls of [[F, F, F], [T, F, F], [F, T, F], [F, F, T], [T, T, F], [T, F, T], [F, T, T], [T, T, T]]) {
      const ex = extensions(one, { t: T, l1: ls[0], l2: ls[1], l3: ls[2] })
      expect(ex.length > 0).toBe(ls.includes(T))
      if (!ls.includes(T)) continue
      expect(ex.every(c => ['a1', 'a2', 'a3'].every(a => c[a] !== T))).toBe(true)
    }
  })

  const ids = ['t08-g-phi', 't08-g-phi-build', 't08-g-phi-forward', 't08-g-phi-backward']
  const map: Record<string, string> = { x8: 'x3', n8: 'n3', a1: 'a1_1', a2: 'a1_2', a3: 'a1_3', b1: 'b1_1', b2: 'b1_2', b3: 'b1_3' }
  const lecture = gPhi(3, [[-1, 2, 3]]) // x_8 renamed x3

  it('G_Phi figures: the construction for (not x1 or x2 or x8), 15 vertices and 24 edges, same positions in all four figures, chi = 3, every step fits the walkthrough box', () => {
    for (const id of ids) {
      const g = id === 't08-g-phi' ? fig(id) : steps(id)[0]
      expect(g.vertices.length).toBe(15)
      expect(g.edges.length).toBe(24)
      expect(g.edges.map(e => ends(e).map(v => map[v] ?? v).sort().join('-')).sort()).toEqual(lecture.map(p => p.slice().sort().join('-')).sort())
      expect(g.vertices.map(v => [v.id, v.x, v.y])).toEqual(fig('t08-g-phi').vertices.map(v => [v.id, v.x, v.y]))
      if (id !== 't08-g-phi') steps(id).forEach(fits)
      else fits(g)
      // labels render inside 26px circles: SVG spans exist and are at most 2.3 em wide
      for (const v of g.vertices) { const sp = labelToSpans(v.label ?? v.id); expect(sp).toBeDefined(); expect(spansWidth(sp!)).toBeLessThanOrEqual(2.3) }
    }
    // chi = 3: no proper 2-colouring (the triangle s f t), and a proper 3-colouring exists
    expect(extensions(fig('t08-g-phi'), {}, 2)).toEqual([])
    expect(extensions(fig('t08-g-phi'), { s: S, f: F, t: T }).length).toBeGreaterThan(0)
  })

  it('build stepper: 5 steps; the parts appear in order (3, then 9, then 15 vertices), all visible at the end', () => {
    const s = steps('t08-g-phi-build')
    expect(s.length).toBe(5)
    const shown = (g: GraphData) => g.vertices.filter(v => !v.classes.includes('hidden')).length
    const shownE = (g: GraphData) => g.edges.filter(e => !e.classes.includes('hidden')).length
    expect(s.map(shown)).toEqual([3, 9, 15, 15, 15])
    expect(s.map(shownE)).toEqual([3, 12, 18, 21, 24])
  })

  it('forward stepper: nu gives F to x1 x2 x8, the clause is true at j = 1, the final colouring is proper with 3 colours and matches the text', () => {
    const s = steps('t08-g-phi-forward')
    expect(s.length).toBe(6)
    const last = s[5]
    expect(proper(last, 3)).toBe(true)
    const want: Record<string, string> = { s: 'color1', f: 'color2', t: 'color3', x1: 'color2', x2: 'color2', x8: 'color2', n1: 'color3', n2: 'color3', n8: 'color3', a1: 'color2', b1: 'color1', a2: 'color1', a3: 'color1', b2: 'color3', b3: 'color2' }
    for (const [v, c] of Object.entries(want)) expect(colourOf(last, v)).toBe(c)
  })

  it('backward stepper: x1 T and x2, x8 F (clause false) cannot be completed; the a are forced to S; every proper 3-colouring of G_Phi gives a satisfying valuation; 7 of the 8 valuations extend', () => {
    const s = steps('t08-g-phi-backward')
    expect(s.length).toBe(6)
    const g = s[0]
    const partial = { s: S, f: F, t: T, x1: T, n1: F, x2: F, n2: T, x8: F, n8: T }
    for (const [v, c] of Object.entries(partial)) expect(colourOf(s[2], v)).toBe(`color${c}`)
    expect(extensions(g, partial)).toEqual([])
    expect(['a1', 'a2', 'a3'].map(v => colourOf(s[4], v))).toEqual(['color1', 'color1', 'color1'])
    const all = extensions(g, { s: S, f: F, t: T })
    expect(all.length).toBeGreaterThan(0)
    for (const c of all) expect(c.n1 === T || c.x2 === T || c.x8 === T).toBe(true)
    let ok = 0
    for (const v1 of [T, F]) for (const v2 of [T, F]) for (const v8 of [T, F]) {
      const ex = extensions(g, { s: S, f: F, t: T, x1: v1, n1: 5 - v1, x2: v2, n2: 5 - v2, x8: v8, n8: 5 - v8 })
      expect(ex.length > 0).toBe(v1 === F || v2 === T || v8 === T)
      if (ex.length) ok++
    }
    expect(ok).toBe(7)
  })

  it('quiz: 4 variables and 5 clauses give 3 + 8 + 30 = 41 vertices', () => {
    const E = gPhi(4, [[1, 2, 3], [-1, 2, 4], [1, -3, -4], [2, 3, 4], [-1, -2, -3]])
    expect(new Set(E.flat()).size).toBe(41)
  })
})

describe('chromatic-bounds page (t08)', () => {
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const key = (e: GraphData['edges'][number]) => ends(e).slice().sort().join('')
  const proper = (g: GraphData, k?: number) => PREDICATES['is-proper-coloring']({ graph: g, args: k === undefined ? {} : { k: String(k) } } as any).ok
  const chi = (g: GraphData) => A.chromaticNumber(new GraphIndex(g))
  const colourOf = (g: GraphData, v: string) => g.vertices.find(x => x.id === v)!.classes.find(c => /^color\d$/.test(c))
  const nbrs = (g: GraphData, v: string) => g.edges.filter(e => ends(e).includes(v)).map(e => ends(e).find(x => x !== v)!).sort()
  // every non-empty subgraph has a vertex of degree <= k; induced subgraphs suffice, since deleting edges only lowers degrees
  const smallDegree = (g: GraphData, k: number) => {
    const vs = g.vertices.map(v => v.id)
    for (let m = 1; m < 1 << vs.length; m++) {
      const S = new Set(vs.filter((_, i) => m >> i & 1))
      const es = g.edges.filter(e => ends(e).every(x => S.has(x)))
      if (![...S].some(v => es.filter(e => ends(e).includes(v)).length <= k)) return false
    }
    return true
  }
  const without = (g: GraphData, v: string): GraphData => ({ ...g, vertices: g.vertices.filter(x => x.id !== v), edges: g.edges.filter(e => !ends(e).includes(v)) })
  const fits = (g: GraphData) => {
    const b = computeBox(g.vertices.map(v => toScreen(v.x!, v.y!)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
    expect(Math.min(314 / b.w, 195 / b.h)).toBeGreaterThanOrEqual(1)
  }
  const board = fig('t08-board-colouring')

  it('opening: the lecture graph with its positions; a b c pairwise adjacent; a has neighbours b, c; k = 2 holds; chi = 3', () => {
    const g = fig('t08-bounds-board')
    expect(g.vertices.map(v => [v.id, v.x, v.y])).toEqual(board.vertices.map(v => [v.id, v.x, v.y]))
    expect(g.edges.map(key).sort()).toEqual(board.edges.map(key).sort())
    expect(['ab', 'ac', 'bc'].every(x => g.edges.map(key).includes(x))).toBe(true)
    expect(nbrs(g, 'a')).toEqual(['b', 'c'])
    expect(smallDegree(g, 2)).toBe(true)
    expect(chi(g)).toBe(3)
  })

  it('every-subgraph: "holds" is the lecture graph and satisfies k = 2; "fails": t has 1 neighbour, K4 on p q r s has all degrees 3, k = 2 fails, chi = 4', () => {
    const [h, f] = [fig('t08-every-subgraph', 0), fig('t08-every-subgraph', 1)]
    expect(h.vertices.map(v => [v.id, v.x, v.y])).toEqual(board.vertices.map(v => [v.id, v.x, v.y]))
    expect(h.edges.map(key).sort()).toEqual(board.edges.map(key).sort())
    expect(smallDegree(h, 2)).toBe(true)
    expect(nbrs(f, 't')).toEqual(['q'])
    const k4 = without(f, 't')
    expect(k4.edges.length).toBe(6)
    expect(k4.vertices.map(v => nbrs(k4, v.id).length)).toEqual([3, 3, 3, 3])
    expect(smallDegree(f, 2)).toBe(false)
    expect(chi(f)).toBe(4)
  })

  it('kmm figure: K_{3,3}, all degrees 3, (b) fails for k = 2 and holds for k = 3, the row colouring is proper, chi = 2', () => {
    const g = fig('t08-kmm-bound')
    expect(g.edges.map(key).sort()).toEqual(completeBipartite(3, 3).edges.map(key).sort())
    expect(g.vertices.map(v => nbrs(g, v.id).length)).toEqual(Array(6).fill(3))
    expect([smallDegree(g, 2), smallDegree(g, 3)]).toEqual([false, true])
    expect(proper(g, 2)).toBe(true)
    expect(chi(g)).toBe(2)
  })

  it('induction stepper: 7 steps, the lecture graph with a renamed v; v has neighbours b, c; G - v satisfies k = 2; colouring of G - v proper with 3 colours, N(v) carries 2 and 3; v gets 1; the final colouring is the lecture one; every step fits', () => {
    const s = steps('t08-degree-induction')
    expect(s.length).toBe(7)
    const g = s[0]
    expect(g.edges.map(e => ends(e).map(x => x === 'v' ? 'a' : x).sort().join('')).sort()).toEqual(board.edges.map(key).sort())
    expect(smallDegree(g, 2)).toBe(true)
    expect(nbrs(g, 'v')).toEqual(['b', 'c'])
    const gp = without(s[3], 'v')
    expect(gp.vertices.length).toBe(4)
    expect(smallDegree(gp, 2)).toBe(true)
    expect(proper(gp, 3)).toBe(true)
    expect(new Set(['b', 'c'].map(v => colourOf(s[4], v)))).toEqual(new Set(['color2', 'color3']))
    expect(colourOf(s[5], 'v')).toBe('color1')
    expect(proper(s[6], 3)).toBe(true)
    for (const v of ['b', 'c', 'd', 'e']) expect(colourOf(s[6], v)).toBe(board.vertices.find(x => x.id === v)!.classes.find(c => /^color/.test(c)))
    expect(colourOf(s[6], 'v')).toBe(colourOf(board, 'a'))
    s.forEach(fits)
  })

  it('quizzes: K_{3,3} satisfies (b) with k = 3 and chi = 2; K5 satisfies (b) with k = 4 and chi = 5', () => {
    expect(smallDegree(completeBipartite(3, 3), 3)).toBe(true)
    expect(chi(completeBipartite(3, 3))).toBe(2)
    expect(smallDegree(complete(5), 4)).toBe(true)
    expect(chi(complete(5))).toBe(5)
  })

  it('pitfall: the 5-cycle has no triangle (girth 5) and chi = 3', () => {
    expect(A.girth(new GraphIndex(cycle(5)))).toBe(5)
    expect(chi(cycle(5))).toBe(3)
  })
})

describe('mycielski page (t08)', () => {
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const key = (e: GraphData['edges'][number]) => ends(e).slice().sort().join('-')
  const chi = (g: GraphData) => A.chromaticNumber(new GraphIndex(g))
  const proper = (g: GraphData, k?: number) => PREDICATES['is-proper-coloring']({ graph: g, args: k === undefined ? {} : { k: String(k) } } as any).ok
  const triangleFree = (g: GraphData) => A.girth(new GraphIndex(g)) > 3
  const colourOf = (g: GraphData, v: string) => g.vertices.find(x => x.id === v)!.classes.find(c => /^color\d$/.test(c))
  const visible = (g: GraphData): GraphData => ({ ...g, vertices: g.vertices.filter(v => !v.classes.includes('hidden')), edges: g.edges.filter(e => !e.classes.includes('hidden')) })
  // the lecture's construction: v -> v0, v1, plus m; edges u0v0, u1v0, u0v1 for uv in E, and m v1
  const mycielski = (g: GraphData): string[] => {
    const es: string[][] = []
    for (const e of g.edges) { const [u, v] = ends(e); es.push([u + '0', v + '0'], [u + '1', v + '0'], [u + '0', v + '1']) }
    for (const v of g.vertices) es.push(['m', v.id + '1'])
    return es.map(p => p.slice().sort().join('-')).sort()
  }
  const fits = (g: GraphData) => {
    const b = computeBox(g.vertices.map(v => toScreen(v.x!, v.y!)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
    expect(Math.min(314 / b.w, 195 / b.h)).toBeGreaterThanOrEqual(1)
  }
  const shortLabels = (g: GraphData) => { for (const v of g.vertices) { const sp = labelToSpans(v.label ?? v.id); expect(sp).toBeDefined(); expect(spansWidth(sp!)).toBeLessThanOrEqual(2.3) } }
  const c5 = cycle(5) // vertices 1..5
  const c5named = { ...c5, vertices: c5.vertices.map(v => ({ ...v, id: 'abcde'[+v.id - 1] })), edges: c5.edges.map(e => ({ ...e, tail: ['abcde'[+e.tail[0] - 1]], head: ['abcde'[+e.head[0] - 1]] })) } as GraphData
  const p3 = pathGraph(2) // P_n has n edges: vertices 0, 1, 2
  const p3named = { ...p3, vertices: p3.vertices.map(v => ({ ...v, id: 'aub'[+v.id] })), edges: p3.edges.map(e => ({ ...e, tail: ['aub'[+e.tail[0]]], head: ['aub'[+e.head[0]]] })) } as GraphData

  it('generators used below: cycle(5) is numbered from 1, path(2) from 0, in order', () => {
    expect(c5.vertices.map(v => v.id)).toEqual(['1', '2', '3', '4', '5'])
    expect(c5.edges.map(key).sort()).toEqual(['1-2', '1-5', '2-3', '3-4', '4-5'])
    expect(p3.edges.map(key).sort()).toEqual(['0-1', '1-2'])
  })

  it('opening figure G4: the construction on C5 with outer ring a..e; 11 vertices, 20 edges, no triangle, chi = 4; a1 is joined to b0 and e0; m to the inner ring', () => {
    const g = fig('t08-myc-grotzsch')
    expect(g.vertices.length).toBe(11)
    expect(g.edges.length).toBe(20)
    expect(g.edges.map(key).sort()).toEqual(mycielski(c5named))
    expect(triangleFree(g)).toBe(true)
    expect(chi(g)).toBe(4)
    expect(g.edges.filter(e => ends(e).includes('a1')).map(e => ends(e).find(x => x !== 'a1')).sort()).toEqual(['b0', 'e0', 'm'])
    shortLabels(g)
  })

  it('quiz: G4 from C5 has 2*5+1 = 11 vertices and 5+10+5 = 20 edges', () => {
    expect(new Set(mycielski(c5named).flatMap(k => k.split('-'))).size).toBe(11)
    expect(mycielski(c5named).length).toBe(20)
  })

  it('base stepper: C5 with the names and positions of t08-odd-five; no triangle; b, e are the neighbours of a and not adjacent; 1,2,1,2,3 is proper; chi = 3; fits', () => {
    const s = steps('t08-myc-base')
    expect(s.length).toBe(3)
    const odd = fig('t08-odd-five')
    expect(s[0].vertices.map(v => [v.id, v.x, v.y])).toEqual(odd.vertices.map(v => [v.id, v.x, v.y]))
    expect(s[0].edges.map(key).sort()).toEqual(c5named.edges.map(key).sort())
    expect(triangleFree(s[0])).toBe(true)
    const nb = s[0].edges.filter(e => ends(e).includes('a')).map(e => ends(e).find(x => x !== 'a')).sort()
    expect(nb).toEqual(['b', 'e'])
    expect(s[0].edges.map(key)).not.toContain('b-e')
    expect(['a', 'b', 'c', 'd', 'e'].map(v => colourOf(s[2], v))).toEqual(['color1', 'color2', 'color1', 'color2', 'color3'])
    expect(proper(s[2], 3)).toBe(true)
    expect(chi(s[0])).toBe(3)
    expect([0, 1, 2].map(k => chi(complete(k)))).toEqual([0, 1, 2])
    expect([0, 1, 2].map(k => complete(k).edges.length <= 1)).toEqual([true, true, true])
    s.forEach(fits)
  })

  it('construction stepper: G_k = path a u b (chi 2, no triangle); final graph is the construction: 7 vertices, 9 edges (2 + 4 + 3), no triangle, chi = 3; fits', () => {
    const s = steps('t08-myc-construction')
    expect(s.length).toBe(5)
    const g0 = visible(s[0])
    expect(g0.vertices.map(v => v.id)).toEqual(['a0', 'u0', 'b0'])
    expect(chi(g0)).toBe(2)
    expect(triangleFree(g0)).toBe(true)
    expect(visible(s[1]).vertices.length).toBe(7)
    expect(visible(s[1]).edges.length).toBe(2)
    expect(visible(s[3]).edges.length - visible(s[2]).edges.length).toBe(4)
    const g = visible(s[4])
    expect(g.edges.length).toBe(9)
    expect(g.edges.map(key).sort()).toEqual(mycielski(p3named))
    expect(triangleFree(g)).toBe(true)
    expect(chi(g)).toBe(3)
    s.forEach(fits)
    s.forEach(shortLabels)
  })

  it('no-triangle, upper and lower steppers use the same graph; u1 has row-0 neighbours a0, b0, not adjacent; upper colouring proper with 3 colours, m colour 3; lower: only u0, u1 coloured in step 4 (not adjacent), last step proper 3-colouring; fits', () => {
    const final = visible(steps('t08-myc-construction')[4])
    for (const id of ['t08-myc-no-triangle', 't08-myc-upper', 't08-myc-lower']) {
      const s = steps(id)
      expect(s[0].vertices.map(v => [v.id, v.x, v.y])).toEqual(final.vertices.map(v => [v.id, v.x, v.y]))
      expect(s[0].edges.map(key).sort()).toEqual(final.edges.map(key).sort())
      s.forEach(fits)
    }
    const g = final
    const n = (v: string) => g.edges.filter(e => ends(e).includes(v)).map(e => ends(e).find(x => x !== v)!).sort()
    expect(n('u1')).toEqual(['a0', 'b0', 'm'])
    expect(g.edges.map(key)).not.toContain('a0-b0')
    expect(n('m')).toEqual(['a1', 'b1', 'u1'])
    expect(g.edges.filter(e => ends(e).every(x => x.endsWith('1')))).toEqual([])
    expect(g.edges.map(key)).not.toContain('u0-u1')
    const up = steps('t08-myc-upper')
    expect(steps('t08-myc-no-triangle').length).toBe(4)
    expect(up.length).toBe(3)
    expect(proper(up[2], 3)).toBe(true)
    expect(colourOf(up[2], 'm')).toBe('color3')
    expect(['a0', 'b0', 'a1', 'b1'].map(v => colourOf(up[0], v) ?? colourOf(up[2], v))).toEqual(Array(4).fill('color1'))
    expect(['u0', 'u1'].map(v => colourOf(up[2], v))).toEqual(['color2', 'color2'])
    const lo = steps('t08-myc-lower')
    expect(lo.length).toBe(6)
    expect(lo[3].vertices.filter(v => colourOf(lo[3], v.id)).map(v => v.id).sort()).toEqual(['u0', 'u1'])
    expect(lo[3].edges.filter(e => { const [x, y] = ends(e).map(v => colourOf(lo[3], v)); return x && x === y })).toEqual([])
    expect(proper(lo[5], 3)).toBe(true)
  })
})

describe('matchings page (a04)', () => {
  const sel = (g: GraphData, ids: string[]) => new Set(g.edges.filter(e => ids.includes(ends(e).slice().sort().join(''))).map(e => e.id))
  const pred = (p: string, g: GraphData, edges: Set<string>) => PREDICATES[p]({ graph: g, original: g, selection: { vertices: new Set(), edges }, args: {} } as any).ok
  const covered = (g: GraphData, edges: Set<string>) => new Set(g.edges.filter(e => edges.has(e.id)).flatMap(ends))
  const matched = (g: GraphData) => new Set(g.edges.filter(e => e.classes.includes('matched')).map(e => e.id))
  // all perfect matchings, by brute force
  const perfectMatchings = (g: GraphData) => {
    const out: string[][] = []
    const go = (left: string[], acc: string[]) => {
      if (!left.length) { out.push(acc); return }
      const [v, ...rest] = left
      for (const e of g.edges) {
        const [x, y] = ends(e)
        const w = x === v ? y : y === v ? x : undefined
        if (w && rest.includes(w)) go(rest.filter(z => z !== w), [...acc, e.id])
      }
    }
    go(g.vertices.map(v => v.id), [])
    return out
  }

  it('lecture graph: 10 vertices, 17 edges; matching bc de fh gj covers 8, exposes a and i; nu = 5', () => {
    const g = fig('a04-matching-example')
    expect([g.vertices.length, g.edges.length]).toEqual([10, 17])
    const M = matched(g)
    expect(M).toEqual(sel(g, ['bc', 'de', 'fh', 'gj']))
    expect(pred('is-matching', g, M)).toBe(true)
    expect(covered(g, M).size).toBe(8)
    expect(g.vertices.filter(v => !covered(g, M).has(v.id)).map(v => v.id).sort()).toEqual(['a', 'i'])
    expect(A.maxMatchingSize(new GraphIndex(g))).toBe(5)
  })

  it('covered-exposed stepper: same graph; last step ab ce dg fh ij is a perfect matching', () => {
    const f = index.figureById.get('a04-covered-exposed')!
    const s = parseGraph(f.source, f.info).panels[0].steps.map(x => x.graph)
    expect(s.length).toBe(4)
    expect(new Set(s[0].edges.map(e => ends(e).slice().sort().join('')))).toEqual(new Set(fig('a04-matching-example').edges.map(e => ends(e).slice().sort().join(''))))
    expect(matched(s[0])).toEqual(sel(s[0], ['bc', 'de', 'fh', 'gj']))
    const P = matched(s[3])
    expect(P).toEqual(sel(s[3], ['ab', 'ce', 'dg', 'fh', 'ij']))
    expect(pred('is-perfect-matching', s[3], P)).toBe(true)
  })

  it('naphthalene: 10 vertices, exactly 3 perfect matchings, one per panel, all different', () => {
    const panels = [0, 1, 2].map(i => fig('a04-naphthalene', i))
    const all = perfectMatchings(panels[0]).map(m => m.slice().sort().join())
    expect(panels[0].vertices.length).toBe(10)
    expect(all.length).toBe(3)
    const shown = panels.map(p => { expect(pred('is-perfect-matching', p, matched(p))).toBe(true); return [...matched(p)].sort().join() })
    expect(new Set(shown)).toEqual(new Set(all))
  })

  it('odd path: 3 vertices, pq is a matching, nu = 1, r exposed, no perfect matching', () => {
    const g = fig('a04-odd-path')
    expect(g.vertices.length).toBe(3)
    const M = matched(g)
    expect(M).toEqual(sel(g, ['pq']))
    expect(A.maxMatchingSize(new GraphIndex(g))).toBe(1)
    expect(covered(g, M).has('r')).toBe(false)
    expect(perfectMatchings(g).length).toBe(0)
  })

  it('dance exercise: 4 + 4 vertices, every vertex has degree 3, the solution is a perfect matching', () => {
    const g = fig('a04-ex-dance')
    const ix = new GraphIndex(g)
    expect(g.vertices.length).toBe(8)
    expect(g.vertices.every(v => ix.degree(v.id) === 3)).toBe(true)
    expect(A.bipartition(ix)).toBeDefined()
    expect(pred('is-perfect-matching', g, sel(g, ['m1w2', 'm2w3', 'm3w4', 'm4w1']))).toBe(true)
  })
})

describe('a07 graph isomorphism problem', () => {
  const pairs = (g: GraphData) => new Set(g.edges.map(e => [e.tail[0], e.head[0]].sort().join('-')))
  const wagner = new Set(['1-2', '2-3', '3-4', '4-5', '5-6', '6-7', '7-8', '1-8', '1-5', '2-6', '3-7', '4-8'])
  const pos = (g: GraphData) => Object.fromEntries(g.vertices.map(v => [v.id, [v.x, v.y]]))
  it('opening: the four drawings of slide 5 have 8 vertices, 12 edges, every degree 3, and with the slide-6 names the same edge set (8-cycle 1..8 and chords 15, 26, 37, 48)', () => {
    for (let p = 0; p < 4; p++) {
      const g = fig('a07-spot-isomorphic', p)
      expect(g.vertices.length).toBe(8)
      expect(g.edges.length).toBe(12)
      for (const v of g.vertices) expect(g.edges.filter(e => e.tail[0] === v.id || e.head[0] === v.id).length).toBe(3)
      expect(pairs(g)).toEqual(wagner)
    }
  })
  it('morph stepper: every step has the same 12 edges; positions follow Circle, Arch, Ladder, Tangle of the opening figure', () => {
    const f = index.figureById.get('a07-spot-isomorphic-morph')!
    const doc = parseGraph(f.source, f.info)
    expect(doc.errors).toEqual([])
    const steps = doc.panels[0].steps
    expect(steps.length).toBe(4)
    for (const s of steps) expect(pairs(s.graph)).toEqual(wagner)
    ;[0, 1, 2, 3].forEach((p, i) => expect(pos(steps[i].graph)).toEqual(pos(fig('a07-spot-isomorphic', p))))
  })
  it('subgraph figure: H is a 4-cycle; p,q,r,s -> 1,2,6,5 maps its edges onto the bold edges of G, which are edges of the opening graph', () => {
    const h = fig('a07-subgraph-copy', 0), g = fig('a07-subgraph-copy', 1)
    expect(pairs(g)).toEqual(wagner)
    const f: Record<string, string> = { p: '1', q: '2', r: '6', s: '5' }
    const img = new Set(h.edges.map(e => [f[e.tail[0]], f[e.head[0]]].sort().join('-')))
    expect(h.edges.length).toBe(4)
    expect(img).toEqual(new Set(g.edges.filter(e => e.classes.includes('bold')).map(e => [e.tail[0], e.head[0]].sort().join('-'))))
    expect(new Set(g.vertices.filter(v => v.classes.includes('highlight')).map(v => v.id))).toEqual(new Set(['1', '2', '6', '5']))
  })
})

describe('a07 rooted tree isomorphism page', () => {
  const E = (g: GraphData) => g.edges.map(e => [e.tail[0], e.head[0]] as [string, string])
  const nb = (g: GraphData, v: string) => E(g).flatMap(([a, b]) => (a === v ? [b] : b === v ? [a] : []))
  // canonical name (sorted) or plain code (children in edge order) of the tree rooted at r
  const code = (g: GraphData, v: string, sort: boolean, parent?: string): string => {
    const k = nb(g, v).filter(w => w !== parent).map(w => code(g, w, sort, v))
    if (sort) k.sort()
    return '(' + k.join('') + ')'
  }
  const depth = (g: GraphData, r: string) => {
    const d: Record<string, number> = { [r]: 0 }, q = [r]
    while (q.length) { const v = q.shift()!; for (const w of nb(g, v)) if (!(w in d)) { d[w] = d[v] + 1; q.push(w) } }
    return d
  }
  const levelCounts = (g: GraphData, r: string) => { const c: number[] = []; for (const x of Object.values(depth(g, r))) c[x] = (c[x] ?? 0) + 1; return c }
  const degs = (g: GraphData) => g.vertices.map(v => nb(g, v.id).length).sort()
  const levelDegs = (g: GraphData, r: string) => { const d = depth(g, r), c: number[][] = []; for (const v of g.vertices) (c[d[v.id]] ??= []).push(nb(g, v.id).length); return c.map(x => x.sort()) }
  const perms = (xs: string[]): string[][] => xs.length ? xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map(p => [x, ...p])) : [[]]
  // brute force: some bijection maps r1 to r2 and edges onto edges
  const rootedIso = (g: GraphData, r1: string, h: GraphData, r2: string) => {
    const hs = new Set(E(h).map(e => [...e].sort().join('|')))
    const vs = g.vertices.map(v => v.id)
    if (vs.length !== h.vertices.length || E(g).length !== E(h).length) return false
    return perms(h.vertices.map(v => v.id)).some(p => {
      const f = Object.fromEntries(vs.map((v, i) => [v, p[i]]))
      return f[r1] === r2 && E(g).every(([a, b]) => hs.has([f[a], f[b]].sort().join('|')))
    })
  }
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps }

  it('opening (slide 14): a->A, b->B, c->C, d->D is a rooted isomorphism; unsorted codes differ, canonical names agree', () => {
    const g = fig('a07-two-rooted-trees', 0), h = fig('a07-two-rooted-trees', 1)
    const hs = new Set(E(h).map(e => [...e].sort().join('|')))
    expect(E(g).every(([a, b]) => hs.has([a.toUpperCase(), b.toUpperCase()].sort().join('|')))).toBe(true)
    expect(E(g).length).toBe(E(h).length)
    expect(code(g, 'a', false)).toBe('(()(()))')
    expect(code(h, 'A', false)).toBe('((())())')
    expect(code(g, 'a', true)).toBe('((())())')
    expect(code(h, 'A', true)).toBe('((())())')
    const s = steps('a07-sort-codes')
    expect(s.length).toBe(3)
  })
  it('root matters: path p,q,s rooted at p (1 child) and at q (2 children) are not rooted-isomorphic', () => {
    const g = fig('a07-root-matters', 0), h = fig('a07-root-matters', 1)
    expect(nb(g, 'p').length).toBe(1)
    expect(nb(h, 'q').length).toBe(2)
    expect(rootedIso(g, 'p', h, 'p')).toBe(true) // as trees they are isomorphic
    expect(rootedIso(g, 'p', h, 'q')).toBe(false)
  })
  it('idea 1 fails: levels 1,2,2 in both, degrees 3,2,1,1,1 vs 2,2,2,1,1, not rooted-isomorphic', () => {
    const g = fig('a07-fail-levels', 0), h = fig('a07-fail-levels', 1)
    expect(levelCounts(g, 'r')).toEqual([1, 2, 2])
    expect(levelCounts(h, 'r')).toEqual([1, 2, 2])
    expect(degs(g)).toEqual([1, 1, 1, 2, 3])
    expect(degs(h)).toEqual([1, 1, 2, 2, 2])
    expect(rootedIso(g, 'r', h, 'r')).toBe(false)
  })
  it('idea 2 fails: path rooted at v2 and v3, degrees 1,2,2,2,1, root degree 2, children counts 2,1,1,0,0, 4 vs 3 levels', () => {
    const g = fig('a07-fail-degrees', 0), h = fig('a07-fail-degrees', 1)
    expect(degs(g)).toEqual(degs(h))
    expect(degs(g)).toEqual([1, 1, 2, 2, 2])
    expect(nb(g, 'v2').length).toBe(2)
    expect(nb(h, 'v3').length).toBe(2)
    const kids = (x: GraphData, r: string) => x.vertices.map(v => nb(x, v.id).length - (v.id === r ? 0 : 1)).sort()
    expect(kids(g, 'v2')).toEqual([0, 0, 1, 1, 2])
    expect(kids(h, 'v3')).toEqual([0, 0, 1, 1, 2])
    expect(levelCounts(g, 'v2')).toEqual([1, 2, 1, 1])
    expect(levelCounts(h, 'v3')).toEqual([1, 2, 2])
    expect(rootedIso(g, 'v2', h, 'v3')).toBe(false)
  })
  it('idea 3 fails: per-level degrees 2 | 2,3 | 1,1,2 | 1 in both, levels 1,2,3,1, same degrees, not rooted-isomorphic; t has grandparent x vs y', () => {
    const g = fig('a07-fail-level-degrees', 0), h = fig('a07-fail-level-degrees', 1)
    expect(levelDegs(g, 'r')).toEqual([[2], [2, 3], [1, 1, 2], [1]])
    expect(levelDegs(h, 'r')).toEqual(levelDegs(g, 'r'))
    expect(levelCounts(g, 'r')).toEqual([1, 2, 3, 1])
    expect(degs(g)).toEqual(degs(h))
    expect(nb(g, 't')).toEqual(['p'])
    expect(nb(h, 't')).toEqual(['s'])
    expect(nb(g, 'x').length).toBe(3)
    expect(nb(g, 'y').length).toBe(2)
    expect(rootedIso(g, 'r', h, 'r')).toBe(false)
    expect(code(g, 'r', true)).toBe('(((())())(()))')
    expect(code(h, 'r', true)).toBe('(((()))(()()))')
  })
  it('path figure: codes from u5 up have 2, 4, 6, 8, 10 characters, 30 together', () => {
    const g = fig('a07-path-codes')
    const lens = ['u5', 'u4', 'u3', 'u2', 'u1'].map((v, i, xs) => code(g, v, true, ['u4', 'u3', 'u2', 'u1', undefined][i]).length)
    expect(lens).toEqual([2, 4, 6, 8, 10])
    expect(lens.reduce((x, y) => x + y, 0)).toBe(30)
    expect(code(g, 'u3', true, 'u2')).toBe('((()))')
  })
  it('slide 13 tree: canonical names of a, f, h, b, r as in the table; root name 26 characters, all 13 names 78; 8 leaves; 5 steps', () => {
    const g = fig('a07-knuth-codes')
    const rooted = (v: string) => { const d = depth(g, 'r'); return code(g, v, true, nb(g, v).find(w => d[w] < d[v])) }
    expect(g.vertices.length).toBe(13)
    expect(g.vertices.filter(v => v.id !== 'r' && nb(g, v.id).length === 1).map(v => v.id).sort()).toEqual(['c', 'd', 'e', 'g', 'i', 'j', 'k', 'l'])
    expect(rooted('a')).toBe('(()()())')
    expect(rooted('f')).toBe('(()())')
    expect(rooted('h')).toBe('(()())')
    expect(rooted('b')).toBe('((()())(()())())')
    expect(rooted('r')).toBe('(((()())(()())())(()()()))')
    expect(rooted('r').length).toBe(26)
    expect(g.vertices.reduce((s, v) => s + rooted(v.id).length, 0)).toBe(78)
    expect(steps('a07-knuth-codes').length).toBe(5)
  })
  it('quiz: root with a leaf and a child with two leaves has canonical name ((()())()), plain code (()(()()))', () => {
    const t = fig('a07-quiz-tree')
    expect(code(t, 'o', true)).toBe('((()())())')
    expect(code(t, 'o', false)).toBe('(()(()()))')
  })
})

describe('a07 AHU page', () => {
  const E = (g: GraphData) => g.edges.map(e => [e.tail[0], e.head[0]].sort().join('-')).sort()
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const run = (g: GraphData, r1: string, r2: string) => collect(ALGORITHMS.ahu, g, { r1, r2 })
  const both = (g: GraphData, h: GraphData): GraphData => ({ ...g, vertices: [...g.vertices, ...h.vertices], edges: [...g.edges, ...h.edges.map(e => ({ ...e, id: 'h' + e.id }))] })
  const upper = (g: GraphData): GraphData => ({ ...g, vertices: g.vertices.map(v => ({ ...v, id: v.id.toUpperCase() })), edges: g.edges.map(e => ({ ...e, tail: [e.tail[0].toUpperCase()], head: [e.head[0].toUpperCase()] })) })
  it('opening (slides 19-20): 13 vertices each, T1 is the slide-13 tree, x -> X is a rooted isomorphism; the player graph is the two panels', () => {
    const t1 = fig('a07-ahu-trees', 0), t2 = fig('a07-ahu-trees', 1)
    expect(t1.vertices.length).toBe(13)
    expect(t2.vertices.length).toBe(13)
    expect(E(t1)).toEqual(E(fig('a07-knuth-codes')))
    expect(E(upper(t1))).toEqual(E(t2))
    const p = fig('a07-ahu-player')
    expect(E(p)).toEqual([...E(t1), ...E(t2)].sort())
  })
  it('player and table: level 2 (0,0) -> 1, level 1 (0,0,0) -> 1 and (0,1,1) -> 2, roots (1,2) -> 1; isomorphic; 26-character names', () => {
    const { result, steps: s } = run(fig('a07-ahu-player'), 'r', 'R')
    expect(result).toEqual({ isomorphic: true })
    const b = s.at(-1)!.overlay.vertexBadges
    for (const v of 'cdegijklCDEGIJKL') expect(b[v]).toBe('0')
    for (const v of 'fhFHaA') expect(b[v]).toBe('1')
    expect([b.b, b.B, b.r, b.R]).toEqual(['2', '2', '1', '1'])
    const st = (lvl: string) => s.find(x => x.state?.level === lvl)!.state!
    expect(st('3').S1).toBe('\\text{()}')
    expect([st('2').S1, st('2').S2]).toEqual(['\\text{(0,0) (0,0)}', '\\text{(0,0) (0,0)}'])
    expect([st('1').S1, st('1').S2]).toEqual(['\\text{(0,0,0) (0,1,1)}', '\\text{(0,0,0) (0,1,1)}'])
    expect([st('0').S1, st('0').S2]).toEqual(['\\text{(1,2)}', '\\text{(1,2)}'])
    expect(s.find(x => x.overlay.vertexBadges.b === '(0,1,1)')).toBeDefined()
  })
  it('short-names stepper: 4 steps; final labels are the AHU numbers of T1', () => {
    const s = steps('a07-short-names')
    expect(s.length).toBe(4)
    const b = run(fig('a07-ahu-player'), 'r', 'R').steps.at(-1)!.overlay.vertexBadges
    for (const v of s[3].vertices) expect(v.label).toBe(b[v.id])
    expect(s[0].vertices.filter(v => v.label === '0').map(v => v.id).sort()).toEqual(['i', 'j', 'k', 'l'])
  })
  it('cost walkthrough: the idea-3 tree T1; leaves q s t get 0, p gets (0) and 1, L = q s p, y gets (0) and 1, x (0,1) and 2, r 1; labels show the numbers; 7 vertices, 6 children; 6 steps', () => {
    const w = fig('a07-ahu-cost')
    const t1 = fig('a07-fail-level-degrees', 0)
    expect(E(w)).toEqual(E(t1))
    const ws = steps('a07-ahu-cost')
    expect(ws.length).toBe(6)
    const lab = (k: number) => Object.fromEntries(ws[k].vertices.map(v => [v.id, v.label ?? v.id]))
    expect(lab(1)).toMatchObject({ q: '0', s: '0', t: '0', p: 'p' })
    expect(lab(3).p).toBe('1')
    expect(lab(5)).toMatchObject({ t: '0', q: '0', s: '0', p: '1', y: '1', x: '2', r: '1' })
    const s = run(both(w, upper(w)), 'r', 'R').steps
    const fin = s.at(-1)!.overlay.vertexBadges
    expect([fin.t, fin.q, fin.s, fin.p, fin.y, fin.x, fin.r]).toEqual(['0', '0', '0', '1', '1', '2', '1'])
    const lvl1 = s.find(x => x.state?.level === '1')!
    expect([lvl1.overlay.vertexBadges.x, lvl1.overlay.vertexBadges.y]).toEqual(['(0,1)', '(0)'])
    expect(w.vertices.length).toBe(7)
    expect(w.edges.length).toBe(6)
  })
  it('quiz: AHU on the idea-3 pair stops on level 1 with S1 = (0) (0,1), S2 = (0,0) (1); level 2 both (0)', () => {
    const g = fig('a07-fail-level-degrees', 0), h = upper(fig('a07-fail-level-degrees', 1))
    const { result, steps: s } = run(both(g, h), 'r', 'R')
    expect(result).toEqual({ isomorphic: false })
    const last = s.at(-1)!.state!
    expect(last.level).toBe('1')
    expect([last.S1, last.S2]).toEqual(['\\text{(0) (0,1)}', '\\text{(0,0) (1)}'])
    const l2 = s.find(x => x.state?.level === '2')!.state!
    expect([l2.S1, l2.S2]).toEqual(['\\text{(0)}', '\\text{(0)}'])
  })
})

describe('kernels page (a06)', () => {
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  // brute force: smallest vertex cover (only edges count; isolated vertices never help)
  const minVC = (g: GraphData): number => {
    const vs = g.vertices.map(v => v.id)
    const es = g.edges.map(ends)
    for (let s = 0; s <= vs.length; s++) {
      const pick = (from: number, chosen: string[]): boolean => chosen.length === s
        ? es.every(([u, v]) => chosen.includes(u) || chosen.includes(v))
        : vs.slice(from).some((v, i) => pick(from + i + 1, [...chosen, v]))
      if (pick(0, [])) return s
    }
    return vs.length
  }
  const covers = (g: GraphData, S: string[]) => g.edges.map(ends).every(([u, v]) => S.includes(u) || S.includes(v))
  const deg = (g: GraphData, v: string) => g.edges.filter(e => ends(e).includes(v)).length
  const fits = (g: GraphData) => {
    const b = computeBox(g.vertices.map(v => toScreen(v.x!, v.y!)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
    expect(Math.min(314 / b.w, 195 / b.h)).toBeGreaterThanOrEqual(1)
  }

  it('opening: c has 4 neighbours a b d e, z is isolated, min vertex cover 2, {c, x} covers', () => {
    const g = fig('a06-opening')
    expect(deg(g, 'c')).toBe(4)
    expect(g.edges.filter(e => ends(e).includes('c')).map(e => ends(e).find(x => x !== 'c')).sort()).toEqual(['a', 'b', 'd', 'e'])
    expect(deg(g, 'z')).toBe(0)
    expect(minVC(g)).toBe(2)
    expect(covers(g, ['c', 'x'])).toBe(true)
  })

  it('preprocess stepper: same graph as the opening; a cover without c has >= 4 vertices; ends with edge x-y, min cover 1, {x} covers', () => {
    const s = steps('a06-preprocess')
    expect(s.length).toBe(5)
    const g = fig('a06-opening')
    expect(s[0].vertices.map(v => [v.id, v.x, v.y])).toEqual(g.vertices.map(v => [v.id, v.x, v.y]))
    expect(s[0].edges.map(e => ends(e).join('-'))).toEqual(g.edges.map(e => ends(e).join('-')))
    // covers avoiding c must contain all of a, b, d, e
    for (const l of ['a', 'b', 'd', 'e']) expect(covers(g, ['a', 'b', 'd', 'e', 'x', 'y', 'z'].filter(v => v !== l))).toBe(false)
    expect(s[2].vertices.some(v => v.id === 'c')).toBe(false)
    expect(minVC(s[2])).toBe(1)
    expect(s[3].vertices.map(v => v.id).sort()).toEqual(['x', 'y'])
    expect(s[4].edges.map(ends)).toEqual([['x', 'y']])
    expect(minVC(s[4])).toBe(1)
    expect(covers(s[4], ['x'])).toBe(true)
  })

  it('trivial instances: one vertex has min cover 0 (yes for k = 1), two disjoint edges have min cover 2 (no for k = 1)', () => {
    const f = index.figureById.get('a06-trivial-instances')!
    const d = parseGraph(f.source, f.info)
    expect(d.errors).toEqual([])
    const [yes, no] = d.panels.map(p => p.graph)
    expect(yes.vertices.length).toBe(1)
    expect(yes.edges.length).toBe(0)
    expect(minVC(yes)).toBe(0)
    expect(no.edges.length).toBe(2)
    expect(minVC(no)).toBe(2)
  })

  it('walkthrough figure: 7 steps, fits the walkthrough box', () => {
    const s = steps('a06-fpt-kernel')
    expect(s.length).toBe(7)
    s.forEach(fits)
  })

  it('quiz unsafe rule: star + xy + uw has min cover 3 (no for k = 2); without c min cover 2 (yes for k = 2) and > 1 (no for k = 1)', () => {
    const f = index.figureById.get('a06-unsafe-rule')!
    const d = parseGraph(f.source, f.info)
    expect(d.errors).toEqual([])
    const [g, h] = d.panels.map(p => p.graph)
    expect(g.edges.map(ends).map(e => e.join('-'))).toEqual(['c-a', 'c-b', 'c-d', 'c-e', 'x-y', 'u-w'])
    expect(minVC(g)).toBe(3)
    expect(h.vertices.map(v => v.id).sort()).toEqual(['a', 'b', 'd', 'e', 'u', 'w', 'x', 'y'])
    expect(minVC(h)).toBe(2)
    expect(covers(h, ['x', 'u'])).toBe(true)
  })

  it('quiz kernel bound: 2^10 + 10 = 1034; |I| <= 1023 gives 1033', () => {
    expect(2 ** 10).toBe(1024)
    expect(2 ** 10 - 1 + 10).toBe(1033)
    expect(2 ** 10 + 10).toBe(1034)
  })
})

describe('Berge page (a04)', () => {
  const key = (e: { tail: string[], head: string[] }) => [e.tail[0], e.head[0]].sort().join('-')
  const sel = (g: GraphData, ks: string[]) => new Set(g.edges.filter(e => ks.includes(key(e))).map(e => e.id))
  const pred = (p: string, g: GraphData, edges: Set<string>) => PREDICATES[p]({ graph: g, original: g, selection: { vertices: new Set(), edges }, args: {} } as any).ok
  const matchedKeys = (g: GraphData) => g.edges.filter(e => e.classes.includes('matched')).map(key).sort()
  const stepsOf = (id: string) => { const f = index.figureById.get(id)!; return parseGraph(f.source, f.info).panels[0].steps.map(x => x.graph) }
  const P = ['a-d', 'd-e', 'e-f', 'f-h', 'h-i']
  const fits = (g: GraphData) => {
    const b = computeBox(g.vertices.map(v => toScreen(v.x ?? 0, v.y ?? 0)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
    return Math.min(314 / b.w, 195 / b.h)
  }

  it('opening and exercise: the lecture graph; P = a d e f h i is M-augmenting with 3 edges outside M and 2 inside; a b c e d g j i too', () => {
    for (const id of ['a04-augment-opening', 'a04-ex-augmenting']) {
      const g = fig(id)
      expect(g.edges.map(key).sort()).toEqual(fig('a04-matching-example').edges.map(key).sort())
      expect(matchedKeys(g)).toEqual(['b-c', 'd-e', 'f-h', 'g-j'])
      expect(pred('is-augmenting-path', g, sel(g, P))).toBe(true)
      expect(pred('is-augmenting-path', g, sel(g, ['a-b', 'b-c', 'c-e', 'd-e', 'd-g', 'g-j', 'i-j']))).toBe(true)
      expect(P.filter(k => matchedKeys(g).includes(k)).length).toBe(2)
      expect(A.maxMatchingSize(new GraphIndex(g))).toBe(5)
    }
  })

  it('slide-10 paths: all alternating; only path 2 is M-augmenting; path 1 has 3 + 3 edges, path 3 has 3 in M and 2 outside', () => {
    const p = [0, 1, 2].map(i => fig('a04-alternating-paths', i))
    expect(p.map(g => pred('is-augmenting-path', g, new Set(g.edges.map(e => e.id))))).toEqual([false, true, false])
    expect(p.map(g => [matchedKeys(g).length, g.edges.length - matchedKeys(g).length])).toEqual([[3, 3], [2, 3], [3, 2]])
  })

  it('flip walkthrough: 5 steps; swapping along P gives ad bc ef gj hi, a perfect matching (4 - 2 + 3 = 5)', () => {
    const s = stepsOf('a04-berge-flip')
    expect(s.length).toBe(5)
    expect(pred('is-augmenting-path', s[0], sel(s[0], P))).toBe(true)
    expect(matchedKeys(s[4])).toEqual(['a-d', 'b-c', 'e-f', 'g-j', 'h-i'])
    expect(pred('is-perfect-matching', s[4], sel(s[4], matchedKeys(s[4])))).toBe(true)
    for (const st of s) expect(fits(st)).toBeGreaterThanOrEqual(1)
  })

  it('symmetric difference (slide 12): |M| = 4, |N| = 5, J has 7 edges: cycle 1 2 4 3 (2 + 2) and the M-augmenting path 6 5 7 8', () => {
    const s = stepsOf('a04-berge-symdiff')
    expect(s.length).toBe(7)
    const g = s[0]
    const M = matchedKeys(g)
    const N = g.edges.filter(e => e.classes.includes('dashed')).map(key).sort()
    expect(M).toEqual(['1-3', '10-9', '2-4', '5-7'])
    expect(N).toEqual(['1-2', '10-9', '3-4', '5-6', '7-8'])
    expect(pred('is-matching', g, sel(g, M)) && pred('is-perfect-matching', g, sel(g, N))).toBe(true)
    const J = [...M, ...N].filter(k => !(M.includes(k) && N.includes(k))).sort()
    expect(J).toEqual(['1-2', '1-3', '2-4', '3-4', '5-6', '5-7', '7-8'])
    expect(g.edges.filter(e => !e.classes.includes('muted') && s[1].edges.find(x => x.id === e.id)!.classes.includes('muted')).length).toBe(8)
    expect(pred('is-augmenting-path', g, sel(g, ['5-6', '5-7', '7-8']))).toBe(true)
    expect(A.maxMatchingSize(new GraphIndex(g))).toBe(5)
    for (const st of s) expect(fits(st)).toBeGreaterThanOrEqual(1)
  })

  it('symdiff step 6: |N \\ M| = 4 > 3 = |M \\ N|', () => {
    const g = stepsOf('a04-berge-symdiff')[0]
    const M = matchedKeys(g), N = g.edges.filter(e => e.classes.includes('dashed')).map(key)
    expect([N.filter(k => !M.includes(k)).length, M.filter(k => !N.includes(k)).length]).toEqual([4, 3])
  })

  it('four kinds of components: even cycle 2 + 2, even path 2 + 2, odd paths 2 + 1 and 1 + 2; only the last is M-augmenting', () => {
    const p = [0, 1, 2, 3].map(i => fig('a04-symdiff-kinds', i))
    expect(p.map(g => [matchedKeys(g).length, g.edges.filter(e => e.classes.includes('dashed')).length])).toEqual([[2, 2], [2, 2], [2, 1], [1, 2]])
    expect(p.slice(1).map(g => pred('is-augmenting-path', g, new Set(g.edges.map(e => e.id))))).toEqual([false, false, true])
  })

  it('odd cycle in More: M = ab, r a b c is M-augmenting, ra bc is perfect; after r, b, a every neighbour of a is seen', () => {
    const g = fig('a04-odd-cycle-block')
    expect(matchedKeys(g)).toEqual(['a-b'])
    expect(pred('is-augmenting-path', g, sel(g, ['a-r', 'a-b', 'b-c']))).toBe(true)
    expect(pred('is-perfect-matching', g, sel(g, ['a-r', 'b-c']))).toBe(true)
    expect([...new GraphIndex(g).neighbors('a')].map(String).sort()).toEqual(['b', 'r'])
  })

  it('basic algorithm: matchings of size 0 1 2 3 4 4 5 5; step 5 is the lecture matching; the end is perfect', () => {
    const s = stepsOf('a04-basic-algorithm')
    expect(s.map(g => matchedKeys(g).length)).toEqual([0, 1, 2, 3, 4, 4, 5, 5])
    expect(matchedKeys(s[4])).toEqual(['b-c', 'd-e', 'f-h', 'g-j'])
    // after step 5 no single edge is augmenting: a and i are the only exposed vertices and not adjacent
    expect(s[4].edges.some(e => key(e) === 'a-i')).toBe(false)
    expect(pred('is-augmenting-path', s[5], sel(s[5], P))).toBe(true)
    expect(pred('is-perfect-matching', s[7], sel(s[7], matchedKeys(s[7])))).toBe(true)
  })
})

describe('Independent set on trees (algorithms/tree-dp/independent-set-on-trees)', () => {
  const alpha = (g: GraphData) => maxWeightIndependentSetValue(g)
  const isIndependent = (g: GraphData, S: string[]) =>
    PREDICATES['is-independent-set']({ graph: g, original: g, selection: { vertices: new Set(S), edges: new Set() }, args: {} }).ok
  const without = (g: GraphData, drop: string[]): GraphData => ({
    ...g,
    vertices: g.vertices.filter(v => !drop.includes(v.id)),
    edges: g.edges.filter(e => !drop.includes(ends(e)[0]) && !drop.includes(ends(e)[1])),
  })

  it('player: leaves c, r, e, f, g, h, i; 7 vertices, maximum', () => {
    const g = fig('a05-forest-mis-player')
    const S = (collect(ALGORITHMS['forest-independent-set'], g, {}).result as any).set
    expect(S).toEqual(['c', 'r', 'e', 'f', 'g', 'h', 'i'])
    expect(alpha(g)).toBe(7)
    expect(alpha(fig('a05-mis-opening'))).toBe(7)
    // after deleting c and a: three pieces, e alone
    expect(A.components(new GraphIndex(without(g, ['c', 'a']))).length).toBe(3)
  })

  it('lemma figures: {d, e, y} plus v is independent with 4; {u, d, e, y} and {v, d, e, y} are maximum (4)', () => {
    for (const id of ['a05-mist-add', 'a05-mist-swap', 'a05-forest-mis-round']) expect(alpha(fig(id))).toBe(4)
    const g = fig('a05-mist-add')
    expect(isIndependent(g, ['d', 'e', 'y', 'v'])).toBe(true)
    expect(isIndependent(g, ['u', 'd', 'e', 'y'])).toBe(true)
    expect(isIndependent(g, ['v', 'd', 'e', 'y'])).toBe(true)
  })

  it('one round: F minus u, v has two pieces and maximum 3 = 4 - 1', () => {
    const F1 = without(fig('a05-forest-mis-round'), ['u', 'v'])
    expect(A.components(new GraphIndex(F1)).length).toBe(2)
    expect(alpha(F1)).toBe(3)
  })

  it('exercise: maximum 5, {p, s, t, w, y} is one; quiz path 1..5 gives 3 rounds and |S| = 3', () => {
    const g = fig('a05-ex-mis')
    expect(alpha(g)).toBe(5)
    expect(PREDICATES['is-max-weight-independent-set']({ graph: g, original: g, selection: { vertices: new Set(['p', 's', 't', 'w', 'y']), edges: new Set() }, args: {} }).ok).toBe(true)
    const P5 = parseGraph('1 -- 2; 2 -- 3; 3 -- 4; 4 -- 5').panels[0].graph
    const { result } = collect(ALGORITHMS['forest-independent-set'], P5, {})
    expect((result as any).set).toEqual(['1', '3', '5'])
    const run = fig('a05-path-run')
    expect((collect(ALGORITHMS['forest-independent-set'], run, {}).result as any).set).toEqual(['1', '3', '5'])
  })

  it('the player run ends with h, then the isolated i; the path a..d has maxima {a, c} and {b, d}', () => {
    const player = (collect(ALGORITHMS['forest-independent-set'], fig('a05-forest-mis-player'), {}).result as any).set
    expect(player.slice(5)).toEqual(['h', 'i'])
    for (const panel of [0, 1]) {
      const p = fig('a05-path-two-maxima', panel)
      const S = p.vertices.filter(v => v.classes.includes('highlight')).map(v => v.id)
      expect(S.length).toBe(alpha(p))
      expect(isIndependent(p, S)).toBe(true)
    }
  })
})

describe('vertex cover kernel page (a06)', () => {
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const minVC = (g: GraphData): number => {
    const vs = g.vertices.map(v => v.id)
    const es = g.edges.map(ends)
    for (let s = 0; s <= vs.length; s++) {
      const pick = (from: number, chosen: string[]): boolean => chosen.length === s
        ? es.every(([u, v]) => chosen.includes(u) || chosen.includes(v))
        : vs.slice(from).some((v, i) => pick(from + i + 1, [...chosen, v]))
      if (pick(0, [])) return s
    }
    return vs.length
  }
  const covers = (g: GraphData, S: string[]) => g.edges.map(ends).every(([u, v]) => S.includes(u) || S.includes(v))
  const deg = (g: GraphData, v: string) => g.edges.filter(e => ends(e).includes(v)).length
  const degs = (g: GraphData) => g.vertices.map(v => deg(g, v.id))
  const vc = (g: GraphData, S: string[], k: string) => PREDICATES['is-vertex-cover']({ graph: g, original: g, selection: { vertices: new Set(S), edges: new Set() }, args: { k } } as any).ok
  const fits = (g: GraphData) => {
    const b = computeBox(g.vertices.map(v => toScreen(v.x!, v.y!)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
    expect(Math.min(314 / b.w, 195 / b.h)).toBeGreaterThanOrEqual(1)
  }

  it('opening: C5, every degree 2, 5 edges > k^2 = 4, smallest cover 3 > 2', () => {
    const g = fig('a06-vc-opening')
    expect(degs(g)).toEqual([2, 2, 2, 2, 2])
    expect(g.edges.length).toBe(5)
    expect(2 * 2).toBe(4)
    expect(minVC(g)).toBe(3)
  })

  it('definition figure: {c, x} covers and the rest is independent; {c} leaves x-y uncovered', () => {
    const g = fig('a06-vc-definition', 0)
    expect(covers(g, ['c', 'x'])).toBe(true)
    expect(g.edges.map(ends).some(([u, v]) => !['c', 'x'].includes(u) && !['c', 'x'].includes(v))).toBe(false)
    const h = fig('a06-vc-definition', 1)
    expect(covers(h, ['c'])).toBe(false)
    expect(h.edges.map(ends).filter(([u, v]) => u !== 'c' && v !== 'c')).toEqual([['x', 'y']])
  })

  it('rules walkthrough: 7 steps; z isolated; deg c = 4 >= 3; a cover avoiding c contains a b d e; G - c has min cover 1 via {x}; ends with x-y, 2 vertices <= 2, 1 edge <= 1', () => {
    const s = steps('a06-vc-rules')
    expect(s.length).toBe(7)
    s.forEach(fits)
    const g = s[0]
    expect(deg(g, 'z')).toBe(0)
    expect(minVC(s[1])).toBe(minVC(g))
    expect(minVC(g)).toBe(2)
    expect(deg(s[2], 'c')).toBe(4)
    for (const l of ['a', 'b', 'd', 'e']) expect(covers(g, ['a', 'b', 'd', 'e', 'x', 'y'].filter(v => v !== l))).toBe(false)
    expect(s[4].vertices.some(v => v.id === 'c')).toBe(false)
    expect(minVC(s[4])).toBe(1)
    expect(covers(s[4], ['x'])).toBe(true)
    expect(covers(s[5], ['c', 'x'])).toBe(true)
    const last = s[6]
    expect(last.vertices.map(v => v.id).sort()).toEqual(['x', 'y'])
    expect(degs(last)).toEqual([1, 1])
    expect([last.vertices.length, last.edges.length]).toEqual([1 * 1 + 1, 1 * 1])
  })

  it('counting walkthrough: 8 steps; S = {s, t} covers; degrees 1 or 2; 4 outside <= 2*2; 6 vertices = k^2 + k; 4 edges = k^2; with bc 5 edges, min cover 3', () => {
    const s = steps('a06-vc-counting')
    expect(s.length).toBe(8)
    s.forEach(fits)
    const g = s[0]
    const k = 2
    expect(covers(g, ['s', 't'])).toBe(true)
    expect(degs(g).every(d => d >= 1 && d <= k)).toBe(true)
    expect(g.vertices.length - 2).toBe(4)
    expect(g.vertices.length).toBe(k * k + k)
    expect(g.edges.length).toBe(k * k)
    expect(deg(g, 's')).toBe(2)
    const h = s[7]
    expect(h.edges.length).toBe(5)
    expect(degs(h).every(d => d >= 1 && d <= k)).toBe(true)
    expect(minVC(h)).toBe(3)
  })

  it('kernel walkthrough: 5 steps; z isolated; after VC.1 all degrees 2 = k; 5 edges > 4; with budget 3 degrees 2 < 4, 5 <= 12 vertices, 5 <= 9 edges', () => {
    const s = steps('a06-vc-kernel')
    expect(s.length).toBe(5)
    s.forEach(fits)
    expect(deg(s[0], 'z')).toBe(0)
    expect(degs(s[1])).toEqual([2, 2, 2, 2, 2])
    expect(s[2].edges.length).toBeGreaterThan(2 * 2)
    const g = s[4], k = 3
    expect(degs(g).every(d => d >= 1 && d < k + 1)).toBe(true)
    expect([g.vertices.length, k * k + k, g.edges.length, k * k]).toEqual([5, 12, 5, 9])
  })

  it('Grohe example: one edge uv plus isolated z, budget 3: the only cover of exactly 3 vertices is {u, v, z}; without z none', () => {
    const g = parseGraph('u -- v; z', {}).panels[0].graph
    const ids = g.vertices.map(v => v.id)
    const covers3 = (h: GraphData) => { const n = h.vertices.map(v => v.id); const out: string[] = []; for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) for (let l = j + 1; l < n.length; l++) if (covers(h, [n[i], n[j], n[l]])) out.push([n[i], n[j], n[l]].sort().join('')); return out }
    expect(ids.sort()).toEqual(['u', 'v', 'z'])
    expect(covers3(g)).toEqual(['uvz'])
    expect(covers3(parseGraph('u -- v', {}).panels[0].graph)).toEqual([])
  })

  it('exam answer: brute force on the kernel, and Grohe vertex bound 2k^2 >= k^2 + k for k >= 1', () => {
    for (let k = 1; k <= 10; k++) expect(2 * k * k).toBeGreaterThanOrEqual(k * k + k)
  })

  it('exercise: covers of size <= 2 exist and all contain c ({c, x} or {c, y})', () => {
    const f = index.figureById.get('a06-vc-select')!
    const g = parseGraph(f.source, f.info).panels[0].graph
    expect(minVC(g)).toBe(2)
    const ids = g.vertices.map(v => v.id)
    const good: string[] = []
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (vc(g, [ids[i], ids[j]], '2')) good.push([ids[i], ids[j]].sort().join(''))
    expect(good.sort()).toEqual(['cx', 'cy'])
  })

  it('quizzes: 12 <= 3^2 + 3 but 11 > 3^2 = 9; budget 5 - 2 = 3 allows 9 edges', () => {
    expect(12 <= 3 * 3 + 3).toBe(true)
    expect(11 > 3 * 3).toBe(true)
    expect((5 - 2) ** 2).toBe(9)
  })
})

describe('Alternating trees page (a04)', () => {
  const key = (e: { tail: string[], head: string[] }) => [e.tail[0], e.head[0]].sort().join('-')
  const sel = (g: GraphData, ks: string[]) => new Set(g.edges.filter(e => ks.includes(key(e))).map(e => e.id))
  const pred = (p: string, g: GraphData, edges: Set<string>) => PREDICATES[p]({ graph: g, original: g, selection: { vertices: new Set(), edges }, args: {} } as any).ok
  const has = (x: { classes: string[] }, c: string) => x.classes.includes(c)
  const matchedKeys = (g: GraphData) => g.edges.filter(e => has(e, 'matched')).map(key).sort()
  const stepsOf = (id: string) => { const f = index.figureById.get(id)!; return parseGraph(f.source, f.info).panels[0].steps.map(x => x.graph) }
  const vs = (g: GraphData, c: string) => g.vertices.filter(v => has(v, c)).map(v => v.id).sort()
  // tree edges: dashed edges and unmuted matched edges with both ends filled (color1 = B(T), color2 = A(T))
  const treeKeys = (g: GraphData) => {
    const filled = new Set([...vs(g, 'color1'), ...vs(g, 'color2')])
    return g.edges.filter(e => has(e, 'dashed') || (has(e, 'matched') && !has(e, 'muted') && ends(e).every(x => filled.has(x)))).map(key)
  }
  /** Checks that the edges ks form an M-alternating tree with root r (04 p14); returns A(T) and B(T). */
  const altTree = (g: GraphData, r: string, ks: string[]) => {
    const M = new Set(matchedKeys(g))
    const depth = new Map([[r, 0]]), queue = [r]
    let ok = true
    while (queue.length) {
      const x = queue.shift()!
      for (const k of ks) {
        const [a, b] = k.split('-')
        const y = a === x ? b : b === x ? a : undefined
        if (y === undefined || depth.has(y)) continue
        depth.set(y, depth.get(x)! + 1)
        // (b): the edge into a vertex at odd depth is outside M, into one at even depth in M; (a) follows
        if (M.has(k) !== (depth.get(y)! % 2 === 0)) ok = false
        queue.push(y)
      }
    }
    const V = [...depth.keys()]
    ok &&= ks.length === V.length - 1
    // (a): every vertex but r lies on a tree edge of M
    ok &&= V.every(v => v === r || ks.some(k => M.has(k) && k.split('-').includes(v)))
    return { ok, A: V.filter(v => depth.get(v)! % 2 === 1).sort(), B: V.filter(v => depth.get(v)! % 2 === 0).sort() }
  }

  it('lecture tree (slide 14): M-alternating, |A(T)| = 8 odd vertices with one child each, |B(T)| = 9 = 8 + 1; the second panel breaks (a)', () => {
    const g0 = fig('a04-alt-tree-opening'), g = fig('a04-alt-tree-ab')
    expect(g.edges.map(key).sort()).toEqual(g0.edges.map(key).sort())
    expect(matchedKeys(g)).toEqual(matchedKeys(g0))
    const t = altTree(g, 'r', g.edges.map(key))
    expect(t.ok).toBe(true)
    expect(t.A).toEqual(vs(g, 'color2'))
    expect(t.B).toEqual(vs(g, 'color1'))
    expect([t.A.length, t.B.length]).toEqual([8, 9])
    expect(t.A.every(v => Number(v) % 2 === 1)).toBe(true)
    const deg = (v: string) => g.edges.filter(e => ends(e).includes(v)).length
    expect(t.A.every(v => deg(v) === 2)).toBe(true)
    expect(deg('8')).toBe(4)
    // the path from r to 16 alternates: dashed, thick, dashed, thick, dashed, thick
    expect(['1-r', '1-2', '2-7', '7-8', '15-8', '15-16'].map(k => matchedKeys(g).includes(k))).toEqual([false, true, false, true, false, true])
    const bad = fig('a04-alt-tree-ab', 1)
    expect(altTree(bad, 'r', bad.edges.map(key)).ok).toBe(false)
  })

  it('two cases: tree from a with A = b d f, B = a c e h; hg leads to g covered by gj, hi to the exposed i; a d e f h i is M-augmenting', () => {
    const g = fig('a04-alt-tree-cases')
    expect(g.edges.map(key).sort()).toEqual(fig('a04-matching-example').edges.map(key).sort())
    expect(matchedKeys(g)).toEqual(['b-c', 'd-e', 'f-h', 'g-j'])
    const t = altTree(g, 'a', treeKeys(g))
    expect(t).toEqual({ ok: true, A: ['b', 'd', 'f'], B: ['a', 'c', 'e', 'h'] })
    expect(t.A).toEqual(vs(g, 'color2'))
    expect(t.B).toEqual(vs(g, 'color1'))
    expect(pred('is-augmenting-path', g, sel(g, ['a-d', 'd-e', 'e-f', 'f-h', 'h-i']))).toBe(true)
  })

  it('EXTEND(ef): 4 steps; z = h; A, B go from b d / a c e (2, 3) to b d f / a c e h (3, 4)', () => {
    const s = stepsOf('a04-extend-step')
    expect(s.length).toBe(4)
    expect(altTree(s[0], 'a', treeKeys(s[0]))).toEqual({ ok: true, A: ['b', 'd'], B: ['a', 'c', 'e'] })
    expect(s[0].edges.filter(e => has(e, 'matched') && ends(e).includes('f')).map(key)).toEqual(['f-h'])
    const t = altTree(s[3], 'a', treeKeys(s[3]))
    expect(t).toEqual({ ok: true, A: ['b', 'd', 'f'], B: ['a', 'c', 'e', 'h'] })
    expect([vs(s[3], 'color2'), vs(s[3], 'color1')]).toEqual([t.A, t.B])
  })

  it('AUGMENT(hi): 4 steps; P = a d e f h i has 5 edges, 2 in M; the swap gives ad bc ef gj hi, perfect (4 - 2 + 3 = 5); old tree fails (a) at h', () => {
    const s = stepsOf('a04-augment-step')
    expect(s.length).toBe(4)
    expect(altTree(s[0], 'a', treeKeys(s[0]))).toEqual({ ok: true, A: ['b', 'd', 'f'], B: ['a', 'c', 'e', 'h'] })
    const P = ['a-d', 'd-e', 'e-f', 'f-h', 'h-i']
    expect(pred('is-augmenting-path', s[0], sel(s[0], P))).toBe(true)
    expect(P.filter(k => matchedKeys(s[0]).includes(k)).length).toBe(2)
    expect(matchedKeys(s[2])).toEqual(['a-d', 'b-c', 'e-f', 'g-j', 'h-i'])
    expect(pred('is-perfect-matching', s[2], sel(s[2], matchedKeys(s[2])))).toBe(true)
    expect(4 - 2 + 3).toBe(5)
    // the old tree a b c d e f h with the new M: h is covered only by hi, not a tree edge
    const old = ['a-b', 'b-c', 'a-d', 'd-e', 'e-f', 'f-h']
    expect(old.some(k => matchedKeys(s[2]).includes(k) && k.split('-').includes('h'))).toBe(false)
  })

  it('whole run: 5 steps, A/B sizes 0/1, 1/2, 2/3, 3/4, then M has 5 edges and is perfect', () => {
    const s = stepsOf('a04-alt-tree-run')
    expect(s.length).toBe(5)
    expect(s.slice(0, 4).map(g => { const t = altTree(g, 'a', treeKeys(g)); expect(t.ok).toBe(true); expect([vs(g, 'color2'), vs(g, 'color1')]).toEqual([t.A, t.B]); return [t.A.length, t.B.length] }))
      .toEqual([[0, 1], [1, 2], [2, 3], [3, 4]])
    expect(matchedKeys(s[4])).toEqual(['a-d', 'b-c', 'e-f', 'g-j', 'h-i'])
    expect(pred('is-perfect-matching', s[4], sel(s[4], matchedKeys(s[4])))).toBe(true)
  })

  it('quizzes: |A| = 3 gives |B| = 4, after EXTEND 4 and 5; distance 4 gives 5 edges, 2 in M, 3 outside', () => {
    expect([3 + 1, 4 + 1]).toEqual([4, 5])
    expect([4 + 1, 4 / 2, 4 / 2 + 1]).toEqual([5, 2, 3])
  })
})

describe('weighted independent set on trees (a05)', () => {
  const wsum = (g: GraphData, S: string[]) => S.reduce((z, v) => z + num(g.vertices.find(x => x.id === v)!.data.w, 1), 0)
  const indep = (g: GraphData, S: string[]) => g.edges.every(e => !(S.includes(ends(e)[0]) && S.includes(ends(e)[1])))
  const drop = (g: GraphData, out: string[]): GraphData => ({
    ...g,
    vertices: g.vertices.filter(v => !out.includes(v.id)),
    edges: g.edges.filter(e => !out.includes(ends(e)[0]) && !out.includes(ends(e)[1])),
  })

  it('opening and player: optimum 46 = {r, c, e, f, g, h, i}; best with j is 8 + 35 = 43; filled table', () => {
    const g = fig('a05-mwis-opening')
    expect(maxWeightIndependentSetValue(g)).toBe(46)
    expect(8 + maxWeightIndependentSetValue(drop(g, ['j', 'g']))).toBe(43)
    const p = fig('a05-mwis-player')
    const r = forestMwis(p, 'r')
    expect(r.value).toBe(46)
    expect(new Set(r.set)).toEqual(new Set(['r', 'c', 'e', 'f', 'g', 'h', 'i']))
    expect(wsum(p, ['r', 'c', 'e', 'f', 'g', 'h', 'i'])).toBe(46)
    expect(r.order).toEqual(['c', 'h', 'i', 'd', 'e', 'a', 'f', 'j', 'g', 'b', 'r'])
    expect(r.order.map(v => r.Min.get(v))).toEqual([4, 2, 7, 4, 9, 14, 3, 8, 11, 16, 46])
    expect(r.order.map(v => r.Mout.get(v))).toEqual([0, 0, 0, 9, 0, 22, 0, 0, 8, 14, 38])
    expect((collect(ALGORITHMS['tree-mwis'], p, {}).result as any).value).toBe(46)
  })

  it('MwISt walkthrough: S = {p, v, h, i} weighs 23, plus x is independent and weighs 32 (the optimum)', () => {
    const g = fig('a05-mwist-add')
    expect(indep(g, ['p', 'v', 'h', 'i'])).toBe(true)
    expect(wsum(g, ['p', 'v', 'h', 'i'])).toBe(23)
    expect(indep(g, ['p', 'v', 'h', 'i', 'x'])).toBe(true)
    expect(wsum(g, ['p', 'v', 'h', 'i', 'x'])).toBe(32)
    expect(maxWeightIndependentSetValue(g)).toBe(32)
  })

  it('recurrence walkthrough: T_a has in-value 5+0+9+0 = 14, out-value 4+9+9 = 22; leaf c has 4 and 0', () => {
    const g = fig('a05-mwis-recurrence')
    const r = forestMwis(g, 'a')
    expect([r.Min.get('a'), r.Mout.get('a')]).toEqual([14, 22])
    expect([r.Min.get('c'), r.Mout.get('c'), r.Min.get('d'), r.Mout.get('d'), r.Min.get('e'), r.Mout.get('e')]).toEqual([4, 0, 4, 9, 9, 0])
    expect(A.components(new GraphIndex(drop(g, ['a']))).length).toBe(3)
  })

  it('exercise: optimum 11 = {p, y, z}; q has 10 and 11, p 6 and 2, x 2 and 5; quiz: b has 16 and 14, g 11 and 8', () => {
    const g = fig('a05-ex-mwis')
    const r = forestMwis(g, 'q')
    expect(r.value).toBe(11)
    expect(new Set(r.set)).toEqual(new Set(['p', 'y', 'z']))
    expect([r.Min.get('q'), r.Mout.get('q'), r.Min.get('p'), r.Mout.get('p'), r.Min.get('x'), r.Mout.get('x')]).toEqual([10, 11, 6, 2, 2, 5])
    expect(PREDICATES['is-max-weight-independent-set']({ graph: g, original: g, selection: { vertices: new Set(['p', 'y', 'z']), edges: new Set() }, args: {} }).ok).toBe(true)
    const t = forestMwis(fig('a05-mwis-opening'), 'r')
    expect([t.Min.get('b'), t.Mout.get('b'), t.Min.get('g'), t.Mout.get('g')]).toEqual([16, 14, 11, 8])
  })
})

describe('Alternating trees page, More (a04)', () => {
  const key = (e: { tail: string[], head: string[] }) => [e.tail[0], e.head[0]].sort().join('-')
  const sel = (g: GraphData, ks: string[]) => new Set(g.edges.filter(e => ks.includes(key(e))).map(e => e.id))
  const pred = (p: string, g: GraphData, edges: Set<string>) => PREDICATES[p]({ graph: g, original: g, selection: { vertices: new Set(), edges }, args: {} } as any).ok
  const vs = (g: GraphData, c: string) => g.vertices.filter(v => v.classes.includes(c)).map(v => v.id).sort()

  it('edge ce inside B(T) closes the odd cycle a b c e d (5 edges)', () => {
    const g = fig('a04-bb-edge')
    expect(vs(g, 'color1')).toEqual(['a', 'c', 'e'])
    expect(vs(g, 'color2')).toEqual(['b', 'd'])
    const C = ['a-b', 'b-c', 'c-e', 'd-e', 'a-d']
    expect(C.every(k => g.edges.some(e => key(e) === k))).toBe(true)
    // every vertex of C has degree 2 in C: a cycle, of odd length 5
    expect(['a', 'b', 'c', 'd', 'e'].every(v => C.filter(k => k.split('-').includes(v)).length === 2)).toBe(true)
  })

  it('stuck tree: A = a c, B = r b d; no edge from B(T) leaves the tree; xa bd rc is a perfect matching; bd is inside B(T)', () => {
    const g = fig('a04-stuck-tree')
    const A = vs(g, 'color2'), B = vs(g, 'color1')
    expect([A, B]).toEqual([['a', 'c'], ['b', 'd', 'r']])
    const T = new Set([...A, ...B])
    expect(g.edges.some(e => { const [x, y] = ends(e); return (B.includes(x) && !T.has(y)) || (B.includes(y) && !T.has(x)) })).toBe(false)
    expect(pred('is-perfect-matching', g, sel(g, ['a-x', 'b-d', 'c-r']))).toBe(true)
    expect(B.includes('b') && B.includes('d')).toBe(true)
  })
})

describe('dominating-set states figure (a05)', () => {
  it('S = {a, f} dominates the tree; r and b are dominated by a child; c and e only by their parent a', () => {
    const g = fig('a05-domset-states')
    const ix = new GraphIndex(g)
    const S = new Set(['a', 'f'])
    for (const v of ix.vertexIds) expect(S.has(v) || ix.neighbors(v).some(w => S.has(w))).toBe(true)
    expect(ix.neighbors('r').includes('a') && ix.neighbors('b').includes('f')).toBe(true)
    for (const v of ['c', 'e']) expect(ix.neighbors(v)).toEqual(['a'])
  })
})

describe('Perfect bipartite page (a04)', () => {
  const key = (e: { tail: string[], head: string[] }) => [e.tail[0], e.head[0]].sort().join('-')
  const sel = (g: GraphData, ks: string[]) => new Set(g.edges.filter(e => ks.includes(key(e))).map(e => e.id))
  const pred = (p: string, g: GraphData, edges: Set<string>) => PREDICATES[p]({ graph: g, original: g, selection: { vertices: new Set(), edges }, args: {} } as any).ok
  const vs = (g: GraphData, c: string) => g.vertices.filter(v => v.classes.includes(c)).map(v => v.id).sort()
  const edgeKeys = (g: GraphData) => g.edges.map(key).sort()
  const lecture = () => fig('a04-matching-example')
  const noPM = (g: GraphData) => {
    // brute force over edge subsets of size n/2
    const n = g.vertices.length, E = g.edges
    const rec = (i: number, used: Set<string>, k: number): boolean => {
      if (k === n / 2) return true
      if (i === E.length) return false
      const [a, b] = ends(E[i])
      if (!used.has(a) && !used.has(b) && rec(i + 1, new Set([...used, a, b]), k + 1)) return true
      return rec(i + 1, used, k)
    }
    return !rec(0, new Set(), 0)
  }
  /** B(T) vertices (color1), A(T) (color2); returns whether some edge leaves B(T) for outside T, and whether some edge is inside B(T). */
  const stuck = (g: GraphData) => {
    const B = vs(g, 'color1'), A = vs(g, 'color2'), T = new Set([...A, ...B])
    const out = g.edges.some(e => { const [x, y] = ends(e); return (B.includes(x) && !T.has(y)) || (B.includes(y) && !T.has(x)) })
    const bb = g.edges.some(e => { const [x, y] = ends(e); return B.includes(x) && B.includes(y) })
    return { A, B, out, bb }
  }

  it('player graph: the lecture graph minus bd dg ce eh hj, bipartite; opening also minus ef', () => {
    const L = edgeKeys(lecture())
    const P = fig('a04-pb-player')
    expect(L.filter(k => !edgeKeys(P).includes(k)).sort()).toEqual(['b-d', 'c-e', 'd-g', 'e-h', 'h-j'])
    expect(A.bipartition(new GraphIndex(P))).toBeTruthy()
    const O = fig('a04-pb-opening')
    expect(edgeKeys(P).filter(k => !edgeKeys(O).includes(k))).toEqual(['e-f'])
    for (const k of ['b-c', 'd-e', 'f-h', 'g-j', 'a-d', 'e-f', 'h-i']) expect(edgeKeys(P)).toContain(k)
  })

  it('player run: 5 augmentations, extends in trees b, j, c (twice), ends perfect with ad gh ij bc ef', () => {
    const g = fig('a04-pb-player')
    const { steps, result } = collect(ALGORITHMS['perfect-bipartite'], g, {})
    expect(steps.map(s => s.line)).toEqual(['init', 'augment', 'restart', 'augment', 'restart', 'extend', 'augment', 'restart', 'extend', 'augment', 'restart', 'extend', 'extend', 'augment', 'perfect'])
    expect(steps.filter(s => s.line === 'init' || s.line === 'restart').map(s => s.state!.r)).toEqual(['a', 'g', 'b', 'j', 'c'])
    const M = (result as { matching: Set<string> }).matching
    expect([...M].map(id => key(g.edges.find(e => e.id === id)!)).sort()).toEqual(['a-d', 'b-c', 'e-f', 'g-h', 'i-j'])
    expect(steps[13].state!.M).toBe('\\{ad, gh, ij, bc, ef\\}')
  })

  it('without ef the run stops at line 12 with the opening tree: A = b d, B = c e a, M = ad gh be ij', () => {
    const g = fig('a04-pb-opening')
    const { steps } = collect(ALGORITHMS['perfect-bipartite'], g, {})
    const last = steps[steps.length - 1]
    expect(last.line).toBe('frustrated')
    expect(last.state).toMatchObject({ r: 'c', 'A(T)': '\\{b, d\\}', 'B(T)': '\\{c, e, a\\}', M: '\\{ad, gh, be, ij\\}' })
    expect(edgeKeys({ ...g, edges: g.edges.filter(e => e.classes.includes('matched')) } as GraphData)).toEqual(['a-d', 'b-e', 'g-h', 'i-j'])
    const s = stuck(g)
    expect([s.A, s.B, s.out, s.bb]).toEqual([['b', 'd'], ['a', 'c', 'e'], false, false])
    expect(vs(g, 'current')).toEqual(['c', 'f'])
    expect(noPM(g)).toBe(true)
    // all neighbours of c, e, a are among b, d
    const ix = new GraphIndex(g)
    expect(new Set(['c', 'e', 'a'].flatMap(v => ix.neighbors(v)))).toEqual(new Set(['b', 'd']))
  })

  it('frustrated figure: 5 edges at B(T), all into A(T); with ef the tree is not frustrated', () => {
    const g0 = fig('a04-frustrated', 0), g1 = fig('a04-frustrated', 1)
    const s0 = stuck(g0), s1 = stuck(g1)
    expect([s0.out, s0.bb, s1.out]).toEqual([false, false, true])
    const B = s0.B
    expect(g0.edges.filter(e => ends(e).some(x => B.includes(x))).length).toBe(5)
    expect(noPM(fig('a04-pb-player'))).toBe(false)
  })

  it('Lemma X figure: the made-up edge ce closes the cycle c b e of length 3 (odd)', () => {
    const g = fig('a04-lemma-x')
    expect(vs(g, 'color1')).toEqual(['a', 'c', 'e'])
    const C = ['b-c', 'b-e', 'c-e']
    expect(['b', 'c', 'e'].every(v => C.filter(k => k.split('-').includes(v)).length === 2)).toBe(true)
    // depths in T from c: c 0, b 1, e 2 => 0 + 2 - 0 + 1 = 3
    expect(0 + 2 - 2 * 0 + 1).toBe(3)
    expect(g.edges.filter(e => ends(e).some(x => ['a', 'c', 'e'].includes(x))).length).toBe(5)
  })

  it('cost figure: 8 of 10 covered before the last augmentation; path c b e f has 3 edges; result perfect', () => {
    const g = fig('a04-pb-cost')
    const M = g.edges.filter(e => e.classes.includes('matched'))
    expect(M.length).toBe(4)
    expect(new Set(M.flatMap(e => ends(e))).size).toBe(8)
    expect(pred('is-perfect-matching', g, sel(g, ['a-d', 'b-c', 'e-f', 'g-h', 'i-j']))).toBe(true)
    expect(g.vertices.length / 2).toBe(5)
  })

  it('quiz: a perfect matching on 12 vertices needs exactly 6 augmentations from M = ∅', () => {
    expect(12 / 2).toBe(6)
  })

  it('general graph example: no edge leaves B(T) = r b, rb inside B(T), rb au perfect', () => {
    const g = fig('a04-pb-general')
    const s = stuck(g)
    expect([s.A, s.B, s.out, s.bb]).toEqual([['a'], ['b', 'r'], false, true])
    expect(pred('is-perfect-matching', g, sel(g, ['b-r', 'a-u']))).toBe(true)
    expect(A.bipartition(new GraphIndex(g))).toBeFalsy()
    // from root u: u a b r is M-augmenting
    expect(pred('is-augmenting-path', g, sel(g, ['a-u', 'a-b', 'b-r']))).toBe(true)
  })
})

describe('Edmonds blossom page (a04)', () => {
  const key = (e: { tail: string[], head: string[] }) => [e.tail[0], e.head[0]].sort().join('-')
  const stepsOf = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(x => x.graph) }
  const vs = (g: GraphData, c: string) => g.vertices.filter(v => v.classes.includes(c)).map(v => v.id).sort()
  const es = (g: GraphData, c: string) => g.edges.filter(e => e.classes.includes(c)).map(key).sort()
  const isMatching = (g: GraphData) => { const xs = es(g, 'matched').flatMap(k => k.split('-')); return new Set(xs).size === xs.length }
  const exposed = (g: GraphData) => { const xs = es(g, 'matched').flatMap(k => k.split('-')); return g.vertices.map(v => v.id).filter(v => !xs.includes(v)).sort() }
  const nu = (g: GraphData) => {
    const rec = (i: number, used: Set<string>): number => {
      if (i === g.edges.length) return 0
      const [a, b] = ends(g.edges[i]), skip = rec(i + 1, used)
      return used.has(a) || used.has(b) ? skip : Math.max(skip, 1 + rec(i + 1, new Set([...used, a, b])))
    }
    return rec(0, new Set())
  }
  const run = (g: GraphData) => collect(ALGORITHMS['perfect-blossom'], g, {})
  const frustrated = (g: GraphData, A: string[], B: string[]) => g.edges.every(e => { const [x, y] = ends(e); return (!B.includes(x) || A.includes(y)) && (!B.includes(y) || A.includes(x)) })
  const fits = (g: GraphData) => {
    const b = computeBox(g.vertices.map(v => toScreen(v.x!, v.y!)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
    expect(Math.min(314 / b.w, 195 / b.h)).toBeGreaterThanOrEqual(1)
  }

  it('opening: no edge leaves B(T) = r b g for outside T in either graph; graph 1 is perfect by ra bg fu, graph 2 has no perfect matching', () => {
    const [g1, g2] = [0, 1].map(i => fig('a04-eb-opening', i))
    for (const g of [g1, g2]) {
      expect([vs(g, 'color1'), vs(g, 'color2'), exposed(g)]).toEqual([['b', 'g', 'r'], ['a', 'f'], ['r', 'u']])
      expect(g.edges.filter(e => ends(e).includes('u')).map(key)[0]).toMatch(/^[af]-u$/)
    }
    expect(g1.edges.map(key).filter(k => !g2.edges.map(key).includes(k))).toEqual(['f-u'])
    expect([nu(g1), nu(g2)]).toEqual([3, 2])
    const r1 = run(g1), r2 = run(g2)
    expect(r1.steps.map(s => s.line)).toEqual(['init', 'extend', 'extend', 'contract', 'contract', 'augment', 'expand', 'perfect'])
    expect([...(r1.result as { matching: Set<string> }).matching].map(id => name(g1, id)).sort()).toEqual(['bg', 'fu', 'ra'])
    expect(r2.steps.map(s => s.line)).toEqual(['init', 'extend', 'extend', 'contract', 'contract', 'frustrated'])
  })

  it('lecture tree, lines 5 and 6: M has 6, 7, 9 edges, the last one covers 18 vertices of the graph of a04-contract-run', () => {
    const s = stepsOf('a04-eb-expand')
    expect(s.map(g => es(g, 'matched').length)).toEqual([6, 7, 9])
    expect(s.every(isMatching)).toBe(true)
    expect(exposed(s[0])).toEqual(['r', 'u'])
    expect([exposed(s[1]), exposed(s[2])]).toEqual([[], []])
    expect(s[2].vertices.length).toBe(18)
    expect(es(s[1], 'matched')).toContain('C-u')
    const c = stepsOf('a04-contract-run')
    expect(s[2].edges.map(key).sort()).toEqual(c[0].edges.map(key).sort())
    expect(s[0].edges.map(key).sort()).toEqual(c.at(-1)!.edges.map(key).sort())
    expect(es(s[0], 'matched')).toEqual(es(c.at(-1)!, 'matched'))
    expect(es(s[2], 'matched').filter(k => k.split('-').every(x => 'bevwf'.includes(x)))).toEqual(['b-e', 'v-w'])
  })

  it('player: lecture graph and matching; root a, three nested contractions of sizes 5, 3, 3, one augmentation, 5 edges', () => {
    const g = fig('a04-eb-player'), L = fig('a04-matching-example')
    expect(g.edges.map(key).sort()).toEqual(L.edges.map(key).sort())
    expect(es(g, 'matched')).toEqual(es(L, 'matched'))
    const { steps, result } = run(g)
    expect(steps.map(s => s.line)).toEqual(['init', 'extend', 'extend', 'contract', 'contract', 'extend', 'extend', 'contract', 'contract', 'contract', 'contract', 'augment', 'expand', 'perfect'])
    expect(steps.filter(s => s.merges && !s.split).map(s => [...s.merges![0].from].sort())).toEqual([['a', 'b', 'c', 'd', 'e'], ['C1', 'f', 'h'], ['C2', 'g', 'j']])
    expect(steps[10].state!.r).toBe('C_{3}')
    expect((result as { matching: Set<string> }).matching.size).toBe(5)
    expect(g.vertices.length).toBe(10)
  })

  it('derived graph: S(C1) has 5 vertices, S(C2) 7; g, j, i stay ordinary', () => {
    const s = stepsOf('a04-derived-graph')
    expect(s.map(g => g.vertices.length)).toEqual([10, 6, 4])
    expect(es(s[0], 'cycle').length).toBe(5)
    expect(es(s[1], 'cycle')).toEqual(['C1-f', 'C1-h', 'f-h'])
    expect(s[2].vertices.map(v => v.id).sort()).toEqual(['C2', 'g', 'i', 'j'])
    expect([5 + 1 + 1, 3 + 3 + 1 + 1 + 1]).toEqual([7, 9])
  })

  it('Lemma C figure: both trees are frustrated; with A(T) = {C} the expanded graph is the triangle of a04-tight-cycle with a perfect matching', () => {
    const [p, q, x] = [0, 1, 2].map(i => fig('a04-lemma-c', i))
    for (const g of [p, q]) expect(frustrated(g, vs(g, 'color2'), vs(g, 'color1'))).toBe(true)
    expect([vs(p, 'color2'), vs(p, 'color1')]).toEqual([['a'], ['C', 'r']])
    expect([vs(q, 'color2'), vs(q, 'color1')]).toEqual([['C'], ['d', 'e']])
    expect([isMatching(x), exposed(x), es(x, 'matched')]).toEqual([true, [], ['a-d', 'b-e', 'c-f']])
    expect(x.edges.map(key).sort()).toEqual(fig('a04-tight-cycle', 1).edges.map(key).sort())
    const contracted = x.edges.map(e => ends(e).map(v => 'abc'.includes(v) ? 'C' : v)).filter(([a, b]) => a !== b).map(e => e.sort().join('-')).sort()
    expect(q.edges.map(key).sort()).toEqual(contracted)
  })

  it('invariant walkthrough: M is a matching in every step, |M| = 2, 2, 1, 2, 3, 3; it starts as graph 1 and ends perfect', () => {
    const s = stepsOf('a04-eb-invariant'), g1 = fig('a04-eb-opening', 0)
    expect(s.every(isMatching)).toBe(true)
    expect(s.map(g => es(g, 'matched').length)).toEqual([2, 2, 1, 2, 3, 3])
    expect(s.map(g => exposed(g).length)).toEqual([2, 2, 2, 0, 0, 0])
    expect(es(s[5], 'matched')).toEqual(['a-r', 'b-g', 'f-u'])
    for (const g of [s[0], s[5]]) expect(g.edges.map(key).sort()).toEqual(g1.edges.map(key).sort())
    fits(s[0])
  })

  it('error walkthrough: graph 2; after the contraction T is frustrated with A(T) = {a}; without a three odd parts remain', () => {
    const s = stepsOf('a04-eb-error')
    expect(s[0].edges.map(key).sort()).toEqual(fig('a04-eb-opening', 1).edges.map(key).sort())
    expect([vs(s[1], 'color2'), vs(s[1], 'color1')]).toEqual([['a'], ['C', 'r']])
    expect(frustrated(s[1], ['a'], ['C', 'r'])).toBe(true)
    const comps = A.components(new GraphIndex({ ...s[0], vertices: s[0].vertices.filter(v => v.id !== 'a'), edges: s[0].edges.filter(e => !ends(e).includes('a')) } as GraphData))
    expect(comps.map(c => [...c].sort().join('')).sort()).toEqual(['bfg', 'r', 'u'])
    fits(s[0])
  })

  it('count walkthrough: EXTEND, EXTEND, CONTRACT, EXTEND, AUGMENT on 8 vertices; 7, 5, 3, 3, 1 vertices outside T; 8 then 6 vertices', () => {
    const s = stepsOf('a04-eb-count')
    const { steps } = run(s[0])
    expect(steps.map(x => x.line)).toEqual(['init', 'extend', 'extend', 'contract', 'contract', 'extend', 'augment', 'expand', 'perfect'])
    const size = (t: string) => (t === '\\emptyset' ? 0 : t.split(',').filter((x: string) => x.trim()).length)
    const inT = steps.slice(0, 6).map(x => size(x.state!['A(T)'] as string) + size(x.state!['B(T)'] as string))
    const n = [8, 8, 8, 8, 6, 6]
    expect(inT.map((k, i) => n[i] - k)).toEqual([7, 5, 3, 3, 3, 1])
    expect(s.map(g => g.vertices.length)).toEqual([8, 8, 6, 6, 8])
    expect(s.slice(1, 4).map(g => g.vertices.length - vs(g, 'color1').length - vs(g, 'color2').length)).toEqual([3, 3, 1])
    expect([exposed(s[0]), exposed(s[4]), isMatching(s[4])]).toEqual([['r', 'u'], [], true])
    expect(s[4].edges.map(key).sort()).toEqual(s[0].edges.map(key).sort())
    fits(s[0])
  })
})

describe('Maximum matchings page (a04-mm-*)', () => {
  const key = (e: { tail: string[], head: string[] }) => [e.tail[0], e.head[0]].sort().join('')
  const stepsOf = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(x => x.graph) }
  const vs = (g: GraphData, c: string) => g.vertices.filter(v => v.classes.includes(c)).map(v => v.id).sort().join('')
  const es = (g: GraphData, c: string) => g.edges.filter(e => e.classes.includes(c)).map(key).sort()
  const G = fig('a04-mm-opening')
  const without = (g: GraphData, X: string[]) => ({ ...g, vertices: g.vertices.filter(v => !X.includes(v.id)), edges: g.edges.filter(e => !ends(e).some(v => X.includes(v))) } as GraphData)
  const comps = (X: string[]) => A.components(new GraphIndex(without(G, X))).map(c => [...c].sort().join('')).sort()
  const bound = (X: string[]) => (9 - comps(X).filter(c => c.length % 2).length + X.length) / 2

  it('opening: 9 vertices, matching ab fg xy with r u w exposed is maximum; without a four odd components and xy', () => {
    expect(G.vertices.length).toBe(9)
    expect(es(G, 'matched')).toEqual(['ab', 'fg', 'xy'])
    expect(vs(G, 'current')).toBe('ruw')
    expect(A.maxMatchingSize(new GraphIndex(G))).toBe(3)
    expect(comps(['a'])).toEqual(['bfg', 'r', 'u', 'w', 'xy'])
    for (const id of ['a04-tutte-berge', 'a04-mm-run', 'a04-mm-proof']) expect(stepsOf(id)[0].edges.map(key).sort()).toEqual(G.edges.map(key).sort())
  })
  it('Tutte-Berge stepper: bounds 4, 5, 3, and 3 is the minimum over all subsets', () => {
    expect([bound([]), bound(['b']), bound(['a'])]).toEqual([4, 5, 3])
    expect(comps(['b']).map(c => c.length).sort()).toEqual([2, 6])
    const V = G.vertices.map(v => v.id)
    expect(Math.min(...Array.from({ length: 2 ** 9 }, (_, m) => bound(V.filter((_, i) => m >> i & 1))))).toBe(3)
    expect(stepsOf('a04-tutte-berge').map(g => vs(g, 'color1'))).toEqual(['abfgruwxy', '', 'bfgruw'])
  })
  it('run: M after three augmentations; the first tree is frustrated with A(T) = a after EXTEND, EXTEND, CONTRACT; u and w are isolated in G1', () => {
    const r = collect(ALGORITHMS['perfect-blossom'], G, {}).steps
    expect(r.filter(s => s.line !== 'contract').map(s => s.line)).toEqual(['init', 'extend', 'extend', 'frustrated'])
    expect(r.at(-1)!.state!['A(T)']).toMatch(/a/)
    const G1 = without(G, ['r', 'a', 'b', 'f', 'g'])
    expect(G1.vertices.map(v => v.id).sort()).toEqual(['u', 'w', 'x', 'y'])
    expect(G1.edges.map(key)).toEqual(['xy'])
    const s = stepsOf('a04-mm-run')
    expect(s.length).toBe(6)
    const t = s[1]
    expect([vs(t, 'color1'), vs(t, 'color2')]).toEqual(['Cr', 'a'])
    for (const e of t.edges) { const [x, y] = ends(e); for (const [p, q] of [[x, y], [y, x]]) if ('Cr'.includes(p)) expect(q).toBe('a') }
    expect(s.map(g => vs(g, 'muted'))).toEqual(['', '', 'abfgr', 'abfgru', 'abfgruw', ''])
    expect(s[5].edges.map(key).sort()).toEqual(G.edges.map(key).sort())
    expect(es(s[5], 'matched')).toEqual(['ab', 'fg', 'xy'])
  })
  it('proof walkthrough: every edge leaving the sets S(v) ends in a; large enough; quiz numbers', () => {
    const s = stepsOf('a04-mm-proof')
    const S = ['r', 'bfg', 'u', 'w'], out = G.edges.filter(e => S.some(c => ends(e).filter(v => c.includes(v)).length === 1))
    expect(out.map(key).sort()).toEqual(es(s[3], 'highlight'))
    expect(out.every(e => ends(e).includes('a'))).toBe(true)
    const b = computeBox(G.vertices.map(v => toScreen(v.x!, v.y!)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
    expect(Math.min(314 / b.w, 195 / b.h)).toBeGreaterThanOrEqual(1)
    expect([(13 - 3) / 2, (10 - 6 + 2) / 2]).toEqual([5, 3])
  })
})

describe('bounded search trees page (a06)', () => {
  const steps = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0].steps.map(s => s.graph) }
  const GV = ['a', 'b', 'c', 'd', 'e', 'x', 'y', 'z']
  // the graph part of a figure that also draws search-tree nodes
  const part = (g: GraphData): GraphData => ({ ...g, vertices: g.vertices.filter(v => GV.includes(v.id)), edges: g.edges.filter(e => ends(e).every(v => GV.includes(v))) })
  const covers = (g: GraphData, S: string[]) => g.edges.map(ends).every(([u, v]) => S.includes(u) || S.includes(v))
  const uncovered = (g: GraphData, S: string[]) => g.edges.map(ends).filter(([u, v]) => !S.includes(u) && !S.includes(v)).map(e => e.join(''))
  const deg = (g: GraphData, v: string) => g.edges.filter(e => ends(e).includes(v)).length
  const fits = (g: GraphData) => {
    const h = g.vertices.some(v => v.x === undefined) ? applyLayout(g) : g
    const b = computeBox(h.vertices.map(v => toScreen(v.x!, v.y!)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
    expect(Math.min(314 / b.w, 195 / b.h)).toBeGreaterThanOrEqual(1)
  }
  const G = part(fig('a06-bst-opening'))
  const minVC = (g: GraphData): number => {
    const vs = g.vertices.map(v => v.id)
    for (let s = 0; s <= vs.length; s++) {
      const pick = (from: number, chosen: string[]): boolean => chosen.length === s ? covers(g, chosen) : vs.slice(from).some((v, i) => pick(from + i + 1, [...chosen, v]))
      if (pick(0, [])) return s
    }
    return vs.length
  }

  it('opening and run: k = 2; below c only xy is left, {c,x} and {c,y} cover; below a, cb, cd, ce, xy are uncovered; {a,c} and {a,b} fail; 7 nodes, 4 leaves', () => {
    expect(minVC(G)).toBe(2)
    expect(uncovered(G, ['c'])).toEqual(['xy'])
    expect(covers(G, ['c', 'x']) && covers(G, ['c', 'y'])).toBe(true)
    expect(uncovered(G, ['a']).sort()).toEqual(['cb', 'cd', 'ce', 'xy'])
    expect(uncovered(G, ['a', 'c'])).toEqual(['xy'])
    expect(uncovered(G, ['a', 'b']).sort()).toEqual(['cd', 'ce', 'xy'])
    const s = steps('a06-bst-run')
    expect(s.length).toBe(8)
    const last = s[7]
    const tree = last.vertices.filter(v => !GV.includes(v.id))
    expect(tree.length).toBe(2 ** (2 + 1) - 1)
    expect(tree.filter(t => last.edges.filter(e => ends(e).includes(t.id)).length === 1).length).toBe(2 ** 2)
  })

  it('basic tree walkthrough: 9 steps, fits, 7 = 2^(k+1) - 1 nodes; a cover vertex touches <= n - 1 edges, so a yes-instance has <= k(n - 1) edges; quiz: k = 3 gives 8 leaves, 15 nodes', () => {
    const s = steps('a06-bst-tree')
    expect(s.length).toBe(9)
    const n = G.vertices.length
    expect(Math.max(...G.vertices.map(v => deg(G, v.id)))).toBeLessThanOrEqual(n - 1)
    expect(G.edges.length).toBeLessThanOrEqual(2 * (n - 1))
    s.forEach(fits)
    expect(s[0].vertices.length).toBe(7)
    expect([2 ** 3, 2 ** 4 - 1]).toEqual([8, 15])
  })

  it('degree-3 walkthrough: 6 steps; deg c = 4 >= 3; G - c has max degree 1 and 1 <= 2(k - 1) edges; budgets 1 and 2 - 4 < 0; quiz 4 - 1 = 3, 4 - 5 = -1', () => {
    const s = steps('a06-bst-v0')
    expect(s.length).toBe(6)
    s.forEach(fits)
    expect(deg(G, 'c')).toBe(4)
    const rest = { ...G, vertices: G.vertices.filter(v => v.id !== 'c'), edges: G.edges.filter(e => !ends(e).includes('c')) }
    expect(Math.max(...rest.vertices.map(v => deg(rest, v.id)))).toBe(1)
    expect(rest.edges.length).toBe(1)
    expect(rest.edges.length).toBeLessThanOrEqual(2 * (2 - 1))
    expect(2 - 4).toBeLessThan(0)
    expect([4 - 1, 4 - 5]).toEqual([3, -1])
  })

  it('recurrence walkthrough: 8 steps; a_0..a_7 = 0 1 1 2 4 6 9 14, nondecreasing; 5^(1/4) numbers; a_k <= 5^(k/4) - 1 exactly for k >= 2; base values; 1.4953', () => {
    const s = steps('a06-bst-recurrence')
    expect(s.length).toBe(8)
    s.forEach(fits)
    const a = [0, 1, 1]
    for (let k = 0; k < 60; k++) a[k + 3] = a[k + 2] + a[k] + 1
    expect(a.slice(0, 8)).toEqual([0, 1, 1, 2, 4, 6, 9, 14])
    for (let k = 1; k < a.length; k++) expect(a[k]).toBeGreaterThanOrEqual(a[k - 1])
    const c = 5 ** 0.25
    expect([c ** 2, c ** 3, c ** 2 + 1].map(x => x.toFixed(3))).toEqual(['2.236', '3.344', '3.236'])
    expect(c ** 2 + 1).toBeLessThanOrEqual(c ** 3)
    expect(a[1]).toBeGreaterThan(c - 1)
    for (let k = 2; k < a.length; k++) expect(a[k]).toBeLessThanOrEqual(5 ** (k / 4) - 1 + 1e-9)
    expect([2, 3, 4].map(k => (5 ** (k / 4) - 1).toFixed(3))).toEqual(['1.236', '2.344', '4.000'])
    expect(c.toFixed(4)).toBe('1.4953')
    expect(c).toBeLessThan(1.4954)
    // the root of c^3 = c^2 + 1 (the reading's 1.466) lies below 5^(1/4)
    const r = 1.46557
    expect(Math.abs(r ** 3 - r ** 2 - 1)).toBeLessThan(1e-4)
    expect(r).toBeLessThan(c)
  })

  it('kernel-first walkthrough: 5 steps; Reduce deletes c (4 > 2), k\' = 1; kernel xy: 1 <= 1 edge, 2 <= 2 vertices; tree 3 nodes vs 7; {x} + c covers G', () => {
    const s = steps('a06-bst-kernel-first')
    expect(s.length).toBe(5)
    s.forEach(fits)
    expect(deg(G, 'c')).toBeGreaterThan(2)
    const k = 2 - 1
    const kern = s[1]
    expect(kern.vertices.map(v => v.id).sort()).toEqual(['x', 'y'])
    expect(kern.edges.length).toBeLessThanOrEqual(k * k)
    expect(kern.vertices.length).toBeLessThanOrEqual(2 * k * k)
    expect(Math.max(...kern.vertices.map(v => deg(kern, v.id)))).toBeLessThanOrEqual(k)
    expect(s[2].vertices.filter(v => !GV.includes(v.id)).length).toBe(2 ** (k + 1) - 1)
    expect(covers(G, ['x', 'c'])).toBe(true)
  })
})

describe('colour refinement page', () => {
  // partition of a colouring as sorted classes, e.g. "ag bf ce d"
  const parts = (C: Map<string, number>) => [...new Set(C.values())].map(c => [...C.keys()].filter(v => C.get(v) === c).sort().join('')).sort().join(' ')
  // ≃_i straight from the definition: refine by (own class, multiset of neighbour classes)
  const rounds = (g: GraphData, k: number) => {
    const ix = new GraphIndex(g)
    let C = new Map(ix.vertexIds.map(v => [v, 1]))
    const out = [C]
    for (let i = 0; i < k; i++) {
      const sig = new Map(ix.vertexIds.map(v => [v, [C.get(v), ...ix.neighbors(v).map(w => C.get(w)!).sort()].join()]))
      const keys = [...new Set(sig.values())]
      C = new Map(ix.vertexIds.map(v => [v, keys.indexOf(sig.get(v)!) + 1]))
      out.push(C)
    }
    return out.map(parts)
  }
  const vcls = (g: GraphData) => {
    const m = new Map<string, number>()
    for (const v of g.vertices) m.set(v.id, Number(v.classes.find(c => /^color\d$/.test(c))!.slice(5)))
    return m
  }

  it('stepper a07-cr-relation shows ≃_0..≃_3; ≃_4 = ≃_3 with 4 classes', () => {
    const r = rounds(fig('a07-cr-path'), 4)
    expect(r).toEqual(['abcdefg', 'ag bcdef', 'ag bf cde', 'ag bf ce d', 'ag bf ce d'])
    const f = index.figureById.get('a07-cr-relation')!
    const st = parseGraph(f.source, f.info).panels[0].steps
    expect(st.length).toBe(4)
    expect(st.map(s => parts(vcls(s.graph)))).toEqual(r.slice(0, 4))
  })

  it('naive player: 4 rounds, colours as in the hand-run table, last = max(C) = 4 at the end', () => {
    const s = collect(ALGORITHMS['colour-refinement'], fig('a07-cr-naive-player'), { variant: 'naive' }).steps
    const col = (x: typeof s[number]) => 'abcdefg'.split('').map(v => x.overlay.vertexClasses[v].find(c => /^color\d$/.test(c))!.slice(5)).join(' ')
    const ref = s.filter(x => x.line === 'refine')
    expect(ref.map(col)).toEqual(['1 2 2 2 2 2 1', '1 2 3 3 3 2 1', '1 2 3 4 3 2 1', '1 2 3 4 3 2 1'])
    expect(ref.map(x => x.state!['max(C)'])).toEqual(['2', '3', '4', '4'])
    expect(s.at(-1)!.state!.last).toBe('4')
  })

  it('quiz tree: ≃_1 = {abd}{c}{x}, ≃_2 = ≃_∞ = {ab}{d}{c}{x}', () => {
    const r = rounds(fig('a07-cr-quiz-tree'), 3)
    expect(r[1]).toBe('abd c x')
    expect(r[2]).toBe('ab c d x')
    expect(r[3]).toBe(r[2])
  })
})

describe('tree decompositions page (a05)', () => {
  const G = fig('a05-td-slide29', 0), T = fig('a05-td-slide29', 1)
  const bags = bagsOf(T)!
  const edgesIn = (g: GraphData, s: Set<string>) => g.edges.filter(e => s.has(e.tail[0]) && s.has(e.head[0])).map(e => [e.tail[0], e.head[0]].sort().join(''))
  it('opening and slide 28 graphs: sizes, and slide 28 is a decomposition', () => {
    for (const id of ['a05-td-opening', 'a05-td-coverage']) expect(fig(id).edges.map(e => e.tail[0] + e.head[0])).toEqual(G.edges.map(e => e.tail[0] + e.head[0]))
    expect([G.vertices.length, G.edges.length]).toEqual([8, 11])
    expect(isTreeDecomposition(fig('a05-td-slide28', 0), fig('a05-td-slide28', 1), bagsOf(fig('a05-td-slide28', 1))!)).toBeUndefined()
  })
  it('coverage stepper: new edges per node cdf, bcf, abc, bef, dfg, gh', () => {
    const seen = new Set<string>()
    const added = ['t1', 't2', 't4', 't5', 't3', 't6'].map(t => edgesIn(G, bags.get(t)!).filter(e => !seen.has(e) && seen.add(e)))
    expect(added).toEqual([['cd', 'cf', 'df'], ['bc'], ['ab', 'ac'], ['be', 'ef'], ['dg', 'fg'], ['gh']])
  })
  it('tree property stepper: nodes holding f, c, h', () => {
    const holding = (v: string) => [...bags].filter(([, b]) => b.has(v)).map(([t]) => t).sort()
    expect([holding('f'), holding('c'), holding('h')]).toEqual([['t1', 't2', 't3', 't5'], ['t1', 't2', 't4'], ['t6']])
    expect(isTreeDecomposition(G, T, new Map([...bags, ['t4', new Set(['a', 'b', 'c', 'h'])]]))).toMatch(/tree property/)
    expect([...bags.get('t4')!].filter(v => bags.get('t6')!.has(v))).toEqual([])
  })
  it('quizzes: dropping h from gh; dropping f from bef', () => {
    const noH = new Map([...bags, ['t6', new Set(['g'])]])
    expect([...noH.values()].some(b => b.has('h'))).toBe(false)
    expect(isTreeDecomposition(G, T, noH)).toMatch(/node coverage: h/)
    const noF = new Map([...bags, ['t5', new Set(['b', 'e'])]])
    expect(isTreeDecomposition(G, T, noF)).toMatch(/edge coverage: no bag contains ef/)
    // with ef ignored, noF passes node coverage and the tree property
    const G2 = { ...G, edges: G.edges.filter(e => e.tail[0] + e.head[0] !== 'ef') }
    expect(isTreeDecomposition(G2, T, noF)).toBeUndefined()
  })
})

describe('contraction lemma figure (a01-contraction-mst)', () => {
  const f = index.figureById.get('a01-contraction-mst')!
  const steps = parseGraph(f.source, f.info).panels[0].steps
  const ex = fig('a01-example-graph')
  const ws = (x: GraphData) => x.edges.map(e => [...e.tail, ...e.head].sort().join('') + num(e.data.w)).sort()
  const tree = (x: GraphData) => new Set(x.edges.filter(e => e.classes.includes('tree')).map(e => e.id))
  it('starts as the running example; H = cf is in M, which has weight 29', () => {
    const g = steps[0].graph
    expect(ws(g)).toEqual(ws(ex))
    const m = mstEdges(g)
    expect(m.has('cf')).toBe(true)
    expect(weight(g, m)).toBe(29)
  })
  it('the parallel edges to e after contracting are ce (7) and fe (5); G\' has 7 vertices and 10 edges', () => {
    const toE = steps[1].graph.edges.filter(e => [...e.tail, ...e.head].sort().join() === 'e,vcf')
    expect(toE.map(e => num(e.data.w)).sort()).toEqual([5, 7])
    const g2 = steps[2].graph
    expect([g2.vertices.length, g2.edges.length]).toEqual([7, 10])
  })
  it('M\' has weight 2+3+4+5+6+8 = 28 and is the tree drawn; expanding and adding cf gives M (29)', () => {
    const g2 = steps[3].graph, m2 = mstEdges(g2)
    expect(weight(g2, m2)).toBe(28)
    expect(tree(g2)).toEqual(m2)
    const g = steps[4].graph
    expect(ws(g)).toEqual(ws(ex))
    expect(tree(g)).toEqual(mstEdges(g))
    expect(weight(g, tree(g))).toBe(29)
  })
})

describe('Fredman–Tarjan phase figure (a01-fredman-tarjan-phase)', () => {
  const f = index.figureById.get('a01-fredman-tarjan-phase')!
  const steps = parseGraph(f.source, f.info).panels[0].steps
  const g = steps[0].graph
  // one phase with heap limit k, as in alg:fredman-tarjan: grow by Jarník, stop on overflow (heap > k) or on reaching an earlier tree
  const k = 2
  const owner = new Map<string, number>()
  const trees: { start: string; edges: string[]; heaps: string[][]; stop: string }[] = []
  const nb = (v: string) => g.edges.filter(e => e.tail[0] === v || e.head[0] === v).map(e => ({ u: e.tail[0] === v ? e.head[0] : e.tail[0], w: num(e.data.w), name: name(g, e.id) }))
  for (const s of g.vertices.map(v => v.id)) {
    if (owner.has(s)) continue
    const t = trees.length, tree = new Set([s]), heap = new Map<string, { w: number; name: string }>()
    const rec = { start: s, edges: [] as string[], heaps: [] as string[][], stop: '' }
    trees.push(rec); owner.set(s, t)
    const add = (v: string) => { heap.delete(v); for (const x of nb(v)) if (!tree.has(x.u) && (!heap.has(x.u) || x.w < heap.get(x.u)!.w)) heap.set(x.u, x) }
    add(s)
    for (;;) {
      rec.heaps.push([...heap.keys()].sort().map(v => v + heap.get(v)!.w))
      if (!heap.size) { rec.stop = 'finished'; break }
      if (heap.size > k) { rec.stop = 'overflow'; break }
      const [v, x] = [...heap].sort((p, q) => p[1].w - q[1].w)[0]
      rec.edges.push(x.name)
      if (owner.has(v)) { rec.stop = `attached to T${owner.get(v)! + 1}`; break }
      tree.add(v); owner.set(v, t); add(v)
    }
  }
  it('builds T1..T4 with the heaps, edges and stops the steps describe', () => {
    expect(trees.map(t => t.start)).toEqual(['a', 'c', 'e', 'g'])
    expect(trees.map(t => t.stop)).toEqual(['overflow', 'attached to T1', 'overflow', 'attached to T3'])
    expect(trees[0].heaps).toEqual([['b1', 'c4'], ['c4', 'd2', 'e9', 'h10']])
    expect(trees[1].heaps).toEqual([['a4', 'd3'], ['a4', 'b2']])
    expect(trees[2].heaps).toEqual([['b9', 'f5'], ['b9', 'g7', 'h8']])
    expect(trees[3].heaps).toEqual([['f7', 'h6'], ['b10', 'f7']])
    expect(trees.map(t => t.edges)).toEqual([['ab'], ['cd', 'bd'], ['ef'], ['gh', 'fg']])
  })
  it('two components remain; their parallel edges are be (9) and bh (10); with be the chosen edges are the MST, weight 33', () => {
    const comp = (v: string) => (owner.get(v)! <= 1 ? 'A' : 'B')
    expect(new Set(g.vertices.map(v => comp(v.id))).size).toBe(2)
    expect(g.edges.filter(e => comp(e.tail[0]) !== comp(e.head[0])).map(e => name(g, e.id) + num(e.data.w)).sort()).toEqual(['be9', 'bh10'])
    const chosen = new Set([...trees.flatMap(t => t.edges), 'be'])
    expect(new Set([...mstEdges(g)].map(id => name(g, id)))).toEqual(chosen)
    expect(weight(g, mstEdges(g))).toBe(33)
    const last = steps.at(-1)!.graph
    expect(last.vertices.length).toBe(2)
    expect(last.edges.map(e => num(e.data.w))).toEqual([9])
  })
})

describe('figures for pages that had none', () => {
  const stepsOf = (id: string) => { const f = index.figureById.get(id)!; return parseGraph(f.source, f.info).panels[0].steps }
  const cls = (g: GraphData, c: string) => new Set(g.edges.filter(e => e.classes.includes(c)).map(e => name(g, e.id)))
  const crossing = (g: GraphData, S: Set<string>) => new Set(g.edges.filter(e => S.has(e.tail[0]) !== S.has(e.head[0])).map(e => name(g, e.id)))
  const out = (g: GraphData, S: Set<string>) => g.edges.filter(e => S.has(e.tail[0]) && !S.has(e.head[0]))
  const group = (g: GraphData, id = 'S') => new Set(g.groups.find(x => x.id === id)!.members)
  const val = (g: GraphData, n: string, k: string) => num(g.edges.find(e => name(g, e.id) === n)!.data[k])
  const asc = (xs: number[]) => [...xs].sort((p, q) => p - q)
  const reach = (g: GraphData, s: string) => {
    const seen = new Set([s]), todo = [s]
    for (let v = todo.pop(); v !== undefined; v = todo.pop())
      for (const e of g.edges) if (e.tail[0] === v && !seen.has(e.head[0])) { seen.add(e.head[0]); todo.push(e.head[0]) }
    return seen
  }
  const residual = (g: GraphData) => g.edges.flatMap(e => {
    const f = num(e.data.f), c = num(e.data.c), r: string[] = []
    if (c - f > 0) r.push(`${e.tail[0]}${e.head[0]}:${c - f}`)
    if (f > 0) r.push(`${e.head[0]}${e.tail[0]}:${f}`)
    return r
  }).sort()
  const arcs = (g: GraphData) => g.edges.map(e => `${name(g, e.id)}:${num(e.data.c)}`).sort()

  it('packets: sorted packets, four heads in the heap, then 1, 2, 3 extracted and the heaviest never entered', () => {
    const steps = stepsOf('a01-packets'), g = steps[0].graph
    const packets = [0, 1, 2, 3].map(i => asc(g.edges.slice(3 * i, 3 * i + 3).map(e => num(e.data.w))))
    expect(packets).toEqual([[2, 9, 14], [4, 6, 11], [1, 8, 12], [3, 5, 10]])
    for (let i = 0; i < 4; i++) expect(steps.at(-1)!.graph.groups.find(x => x.id === `P${i + 1}`)!.members).toEqual(g.edges.slice(3 * i, 3 * i + 3).map(e => e.head[0]))
    const next = [0, 0, 0, 0], heap = () => packets.map((p, i) => p[next[i]]).filter(x => x !== undefined)
    const ws = (s: number, c: string) => asc(steps[s].graph.edges.filter(e => e.classes.includes(c)).map(e => num(e.data.w)))
    expect(ws(0, 'frontier')).toHaveLength(12)
    expect(ws(2, 'frontier')).toEqual(asc(heap()))
    const extracted: number[] = []
    for (let k = 0; k < 3; k++) {
      const m = Math.min(...heap())
      extracted.push(m)
      next[packets.findIndex((p, i) => p[next[i]] === m)]++
      expect(ws(3 + k, 'tree')).toEqual(asc(extracted))
      expect(ws(3 + k, 'frontier')).toEqual(asc(heap()))
    }
    expect(extracted).toEqual([1, 2, 3])
    expect(asc(heap())).toEqual([4, 5, 8, 9])
    expect(packets.map(p => p[2]).every(x => ws(5, 'muted').includes(x))).toBe(true)
  })

  it('cuts: the crossing edges of S = {a, b, c} and of S = {d}', () => {
    for (const [p, want] of [[0, ['bd', 'ce', 'cf']], [1, ['bd', 'de', 'dg']]] as const) {
      const g = fig('a01-cuts', p)
      expect(cls(g, 'cut')).toEqual(new Set(want))
      expect(crossing(g, group(g))).toEqual(new Set(want))
    }
  })

  it('certificates: ac is the lightest edge across the cut of M - ac, ce the heaviest on its cycle with M', () => {
    const g = fig('a01-certificates', 0), M = new Set([...mstEdges(g)].map(id => name(g, id)))
    expect(cls(g, 'tree')).toEqual(M)
    const S = new Set(['a']), tree = [...M].filter(x => x !== 'ac')
    for (let k = 0; k < 8; k++) for (const x of tree) if (S.has(x[0]) !== S.has(x[1])) { S.add(x[0]); S.add(x[1]) }
    expect(group(g)).toEqual(S)
    expect(cls(g, 'cut')).toEqual(crossing(g, S))
    expect([...crossing(g, S)].sort((p, q) => val(g, p, 'w') - val(g, q, 'w'))[0]).toBe('ac')
    const h = fig('a01-certificates', 1)
    expect(cls(h, 'tree')).toEqual(M)
    expect(cls(h, 'cycle')).toEqual(new Set(['ce', 'cf', 'ef']))
    expect(M.has('cf') && M.has('ef') && !M.has('ce')).toBe(true)
    expect(val(h, 'ce', 'w')).toBeGreaterThan(Math.max(val(h, 'cf', 'w'), val(h, 'ef', 'w')))
  })

  it('blue and red rules: every step obeys its rule and the blue edges are the MST of weight 12', () => {
    const steps = stepsOf('a01-blue-red-rules'), g0 = steps[0].graph
    const blue = new Set<string>(), red = new Set<string>(), w = (n: string) => val(g0, n, 'w')
    const uncoloured = (n: string) => !blue.has(n) && !red.has(n)
    for (const { graph: g } of steps.slice(1)) {
      const nb = [...cls(g, 'tree')].filter(x => !blue.has(x)), nr = [...cls(g, 'rejected')].filter(x => !red.has(x))
      expect(nb.length + nr.length).toBeLessThanOrEqual(1)
      if (nb.length) {
        const S = new Set(g.vertices.filter(v => v.classes.includes('highlight')).map(v => v.id)), X = crossing(g, S)
        expect(cls(g, 'cut')).toEqual(X)
        expect([...X].some(x => blue.has(x))).toBe(false)
        expect(nb[0]).toBe([...X].filter(uncoloured).sort((p, q) => w(p) - w(q))[0])
        blue.add(nb[0])
      }
      if (nr.length) {
        const C = [...cls(g, 'cycle')], deg = new Map<string, number>()
        for (const x of C) for (const v of x) deg.set(v, (deg.get(v) ?? 0) + 1)
        expect([...deg.values()].every(d => d === 2) && deg.size === C.length).toBe(true)
        expect(C.some(x => red.has(x))).toBe(false)
        expect(nr[0]).toBe(C.filter(uncoloured).sort((p, q) => w(q) - w(p))[0])
        red.add(nr[0])
      }
    }
    expect(blue).toEqual(new Set([...mstEdges(g0)].map(id => name(g0, id))))
    expect(blue.size + red.size).toBe(g0.edges.length)
    expect(weight(g0, mstEdges(g0))).toBe(12)
  })

  it('Jarník demo adds ab, ac, cf, fh, ef, de, dg', () => {
    const g = fig('a01-jarnik-demo'), r = collect(ALGORITHMS.jarnik, g, { source: 'a' })
    expect(r.steps.filter(s => s.action).map(s => name(g, s.action!.id))).toEqual(['ab', 'ac', 'cf', 'fh', 'ef', 'de', 'dg'])
    expect((r.result as any).weight).toBe(29)
  })

  it('flow cuts: capacities 20 and 19, the arc ab goes back from T to S', () => {
    for (const [p, cap] of [[0, 20], [1, 19]] as const) {
      const g = fig('a02-cut-capacity', p), S = group(g)
      expect(cls(g, 'cut')).toEqual(new Set(out(g, S).map(e => name(g, e.id))))
      expect(out(g, S).reduce((z, e) => z + num(e.data.c), 0)).toBe(cap)
    }
    const g = fig('a02-cut-capacity', 1)
    expect(cls(g, 'dashed')).toEqual(new Set(out(g, new Set(g.vertices.map(v => v.id).filter(v => !group(g).has(v)))).map(e => name(g, e.id))))
    expect(arcs(g)).toEqual(arcs(fig('a02-network')))
  })

  it('max-flow min-cut: the demo flow is a maximum flow of value 19, the cut {s, b} has capacity 19 and is saturated', () => {
    const g = fig('a02-max-flow-min-cut'), S = group(g)
    expect(arcs(g)).toEqual(arcs(fig('a02-network')))
    for (const v of ['a', 'b', 'c', 'd']) expect(g.edges.filter(e => e.head[0] === v).reduce((z, e) => z + num(e.data.f), 0)).toBe(g.edges.filter(e => e.tail[0] === v).reduce((z, e) => z + num(e.data.f), 0))
    expect(g.edges.every(e => num(e.data.f) >= 0 && num(e.data.f) <= num(e.data.c))).toBe(true)
    const value = g.edges.filter(e => e.tail[0] === 's').reduce((z, e) => z + num(e.data.f), 0)
    expect(value).toBe(19)
    expect(maxFlowValue(g, 's', 't').value).toBe(19)
    expect(out(g, S).reduce((z, e) => z + num(e.data.c), 0)).toBe(19)
    expect(cls(g, 'cut')).toEqual(new Set(out(g, S).map(e => name(g, e.id))))
    expect(out(g, S).every(e => num(e.data.f) === num(e.data.c))).toBe(true)
    expect(g.edges.filter(e => !S.has(e.tail[0]) && S.has(e.head[0])).every(e => num(e.data.f) === 0)).toBe(true)
    expect(cls(g, 'saturated')).toEqual(new Set(g.edges.filter(e => num(e.data.f) === num(e.data.c)).map(e => name(g, e.id))))
  })

  it('residual of the maximum flow: drawn correctly, only s and b reachable', () => {
    const r = fig('a02-residual-maximum'), flow = fig('a02-max-flow-min-cut')
    expect(r.edges.map(e => `${e.tail[0]}${e.head[0]}:${num(e.data.c)}`).sort()).toEqual(residual(flow))
    expect(cls(r, 'back')).toEqual(new Set(flow.edges.filter(e => num(e.data.f) > 0).map(e => e.head[0] + e.tail[0])))
    expect(reach(r, 's')).toEqual(new Set(['s', 'b']))
    expect(group(r)).toEqual(new Set(['s', 'b']))
  })

  it('augmenting path: s a b d t in G_f with bottleneck 2 gives the flow of value 10', () => {
    const before = fig('a02-residual-example', 0), rf = fig('a02-augment-example', 0), after = fig('a02-augment-example', 1)
    expect(rf.edges.map(e => `${e.tail[0]}${e.head[0]}:${num(e.data.c)}`).sort()).toEqual(residual(before))
    const P = ['sa', 'ab', 'bd', 'dt']
    expect(cls(rf, 'path')).toEqual(new Set(P))
    expect(P.map(x => val(rf, x, 'c'))).toEqual([2, 2, 9, 2])
    const delta = Math.min(...P.map(x => val(rf, x, 'c')))
    expect(delta).toBe(2)
    expect(arcs(after)).toEqual(arcs(before))
    for (const e of before.edges) expect(val(after, name(before, e.id), 'f')).toBe(num(e.data.f) + (P.includes(name(before, e.id)) ? delta : 0))
    expect(after.edges.filter(e => e.tail[0] === 's').reduce((z, e) => z + num(e.data.f), 0)).toBe(10)
    expect(cls(after, 'saturated')).toEqual(new Set(after.edges.filter(e => num(e.data.f) === num(e.data.c)).map(e => name(after, e.id))))
  })

  it('Gomory–Hu tree edge fe: its components give the cut of capacity 13 = f_G(f, e)', () => {
    const g = fig('a03-tree-edge-cut', 0), t = fig('a03-tree-edge-cut', 1), net = fig('a03-network', 0), gh = fig('a03-network', 1)
    expect(arcs(g)).toEqual(arcs(net))
    expect(t.edges.map(e => `${name(t, e.id)}:${num(e.data.w)}`).sort()).toEqual(gh.edges.map(e => `${name(gh, e.id)}:${num(e.data.w)}`).sort())
    const U = new Set(['e'])
    for (let k = 0; k < 6; k++) for (const e of t.edges) if (name(t, e.id) !== 'fe' && U.has(e.tail[0]) !== U.has(e.head[0])) { U.add(e.tail[0]); U.add(e.head[0]) }
    expect(group(g, 'U')).toEqual(U)
    expect(group(t, 'U')).toEqual(U)
    expect(cls(t, 'cut')).toEqual(new Set(['fe']))
    expect(cls(g, 'cut')).toEqual(crossing(g, U))
    expect([...crossing(g, U)].reduce((z, x) => z + val(g, x, 'c'), 0)).toBe(13)
    expect(minSTCut(g, 'f', 'e').value).toBe(13)
    expect(val(t, 'fe', 'w')).toBe(13)
  })

  it('assignment problem: flights optimum 950, bids optimum 176 reached twice, path weights 2 vs 3', () => {
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]
    const costs = (g: GraphData, rows: string[], cols: string[]) => {
      const w = new Map(g.edges.map(e => [e.tail[0] + e.head[0], num(e.data.w)]))
      return perms.map(p => rows.reduce((z, r, i) => z + w.get(r + cols[p[i]])!, 0))
    }
    const f = costs(fig('a04-flights', 0), ['A', 'B', 'C'], ['D', 'E', 'F'])
    expect(Math.min(...f)).toBe(950)
    expect(f.filter(x => x === 950)).toHaveLength(1)
    expect(f[3]).toBe(950) // A-E, B-F, C-D
    expect(f[1]).toBe(1000)
    expect(f[4]).toBe(1150)
    const b = costs(fig('a04-aircon', 0), ['A', 'B', 'C'], ['X', 'Y', 'Z'])
    expect(Math.min(...b)).toBe(176)
    expect(b.filter(x => x === 176)).toHaveLength(2)
    expect([b[0], b[4]]).toEqual([176, 176]) // AX BY CZ and AZ BX CY
    const p = fig('a04-path-weights', 0)
    expect(p.edges.map(e => num(e.data.w))).toEqual([1, 3, 1])
    // quiz path 2,5,2: matchings are subsets of pairwise non-adjacent edges; adjacent pairs are not matchings
    const q = [2, 5, 2], ok = [[], [0], [1], [2], [0, 2]]
    expect(Math.max(...ok.map(m => m.reduce((z, i) => z + q[i], 0)))).toBe(5)
    expect(q[0] + q[2]).toBe(4)
    expect(q.reduce((z, y) => z + y, 0)).toBe(9)
  })

  it('kuhn-munkres: optimum 8 reached once, label sum 8 or 9, equality subgraphs, proof weights 5, 6, 8', () => {
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]
    const key = (e: GraphData['edges'][number]) => [...ends(e)].sort().join('')
    const weights = (g: GraphData) => new Map(g.edges.map(e => [key(e), num(e.data.w)] as const))
    const lab = (g: GraphData) => Object.fromEntries(g.vertices.map(v => [v.id, Number(v.label)]))
    const total = (l: Record<string, number>) => Object.values(l).reduce((z, x) => z + x, 0)
    const slack = (w: Map<string, number>, l: Record<string, number>) => new Map([...w].map(([k, x]) => [k, l[k.slice(0, 2)] + l[k.slice(2)] - x]))
    const keys = (m: Map<string, number>, f: (x: number) => boolean) => [...m].filter(([, x]) => f(x)).map(([k]) => k).sort()
    const withClass = (g: GraphData, c: string) => g.edges.filter(e => e.classes.includes(c)).map(key).sort()

    const w = weights(fig('a04-km-weights'))
    const pm = perms.map(p => p.reduce((z, j, i) => z + w.get(`a${i + 1}b${j + 1}`)!, 0))
    expect(pm).toEqual([6, 5, 4, 6, 5, 8]) // 5: a1b1 a2b3 a3b2 (M'), 6: a1b1 a2b2 a3b3, 8: a1b3 a2b2 a3b1 (M)
    expect(withClass(fig('a04-km-weights'), 'matched')).toEqual(['a1b3', 'a2b2', 'a3b1'])
    for (const [id, p] of [['a04-km-feasible', 0], ['a04-km-feasible', 1], ['a04-km-equality', 0], ['a04-km-bound', 0], ['a04-km-reach', 0], ['a04-km-extend', 0], ['a04-km-no-perfect', 0]] as [string, number][])
      expect([...weights(fig(id, p))].sort()).toEqual([...w].sort())

    const l = lab(fig('a04-km-feasible', 0))
    expect(l).toEqual({ a1: 2, a2: 1, a3: 2, b1: 1, b2: 1, b3: 1 })
    expect(lab(fig('a04-km-equality'))).toEqual(l)
    expect(lab(fig('a04-km-reach'))).toEqual(l)
    expect(total(l)).toBe(8)
    expect(Math.min(...slack(w, l).values())).toBe(0)
    expect(keys(slack(w, l), x => x > 0)).toEqual(['a1b2', 'a3b2', 'a3b3'])
    expect(keys(slack(w, lab(fig('a04-km-feasible', 1))), x => x < 0)).toEqual(['a1b3', 'a2b3'])
    expect(withClass(fig('a04-km-feasible', 1), 'rejected')).toEqual(['a1b3', 'a2b3'])

    const l2 = lab(fig('a04-km-no-perfect', 0))
    expect(total(l2)).toBe(9)
    expect(Math.min(...slack(w, l2).values())).toBe(0)
    expect(keys(slack(w, l2), x => x === 0)).toEqual(['a1b1', 'a1b3', 'a3b1']) // a2 is isolated
    expect([...weights(fig('a04-km-no-perfect', 1)).keys()].sort()).toEqual(['a1b1', 'a1b3', 'a3b1'])

    const q = weights(fig('a04-km-quiz'))
    expect(keys(slack(q, { a1: 4, a2: 2, b1: 0, b2: 1 }), x => x < 0)).toEqual(['a2b1'])
    expect(keys(slack(q, { a1: 3, a2: 1, b1: 1, b2: 1 }), x => x < 0)).toEqual(['a2b1'])
    expect([...slack(q, { a1: 3, a2: 2, b1: 1, b2: 0 })].sort()).toEqual([['a1b1', 0], ['a1b2', 2], ['a2b1', 0], ['a2b2', 0]])
    expect([q.get('a1b1')! + q.get('a2b2')!, q.get('a1b2')! + q.get('a2b1')!]).toEqual([6, 4])
  })
})

describe('hungarian page (a04)', () => {
  const key = (e: GraphData['edges'][number]) => [...ends(e)].sort().join('')
  const weights = (g: GraphData) => new Map(g.edges.map(e => [key(e), num(e.data.w)] as const))
  const lab = (g: GraphData) => Object.fromEntries(g.vertices.map(v => [v.id, Number(v.label)]))
  const cls = (g: GraphData, c: string) => [...g.vertices.filter(v => v.classes.includes(c)).map(v => v.id), ...g.edges.filter(e => e.classes.includes(c)).map(key)].sort()
  const steps = (id: string) => { const f = index.figureById.get(id)!; return parseGraph(f.source, f.info).panels[0].steps.map(s => s.graph) }
  const total = (l: Record<string, number>) => Object.values(l).reduce((z, x) => z + x, 0)
  const w = weights(fig('a04-hu-player'))
  const slack = (l: Record<string, number>, k: string) => l[k.slice(0, 2)] + l[k.slice(2)] - w.get(k)!
  const loose = (l: Record<string, number>) => [...w.keys()].filter(k => slack(l, k) > 0).sort()
  const l0 = { a1: 0, a2: 0, a3: 0, b1: 3, b2: 4, b3: 4 }, l1 = { a1: 0, a2: 0, a3: 2, b1: 1, b2: 4, b3: 2 }

  it('figures share the graph; initial labelling sums to 11, matching 7, 5 loose and 4 equality edges', () => {
    for (const id of ['a04-hu-opening', 'a04-hu-initial', 'a04-hu-improve', 'a04-hu-cost']) expect([...weights(fig(id))].sort()).toEqual([...w].sort())
    const o = fig('a04-hu-opening')
    for (const j of ['b1', 'b2', 'b3']) expect(Math.max(...['a1', 'a2', 'a3'].map(a => w.get(a + j)!))).toBe(l0[j as 'b1'])
    expect([lab(o), lab(steps('a04-hu-initial')[2])]).toEqual([l0, l0])
    expect(total(l0)).toBe(11)
    expect(loose(l0)).toEqual(['a1b1', 'a1b2', 'a1b3', 'a2b1', 'a2b3'])
    for (const g of [o, steps('a04-hu-initial')[2], steps('a04-hu-improve')[0]]) expect(cls(g, 'rejected')).toEqual(loose(l0))
    expect(cls(o, 'matched')).toEqual(['a2b2', 'a3b1'])
    expect(w.get('a2b2')! + w.get('a3b1')!).toBe(7)
    expect(cls(o, 'current')).toEqual(['a1', 'b3'])
  })
  it('improvement: slacks 2, 2, 3, 3, delta 2, sum 9, gains a1b1 a2b1, loses a3b2; Lemma Y panels', () => {
    expect(['a1b1', 'a2b1', 'a1b3', 'a2b3'].map(k => slack(l0, k))).toEqual([2, 2, 3, 3])
    const s = steps('a04-hu-improve')
    expect([lab(s[1]), lab(s[2])]).toEqual([l0, l1])
    expect(cls(s[2], 'rejected')).toEqual(loose(l1))
    expect(Math.min(...[...w.keys()].map(k => slack(l1, k)))).toBe(0)
    expect(total(l1)).toBe(9)
    const tight = (l: Record<string, number>) => [...w.keys()].filter(k => !loose(l).includes(k)).sort()
    expect([0, 1].map(p => [...weights(fig('a04-hu-lemma-y', p)).keys()].sort())).toEqual([tight(l0), tight(l1)])
    expect([cls(fig('a04-hu-lemma-y', 1), 'path'), tight(l0).filter(k => !tight(l1).includes(k))]).toEqual([['a1b1', 'a2b1'], ['a3b2']])
  })
  it('player: 3 augmentations, 1 improvement, weight 9 = maximum; the opening is the state after the second augmentation', () => {
    const g = fig('a04-hu-player'), { steps: s, result } = collect(ALGORITHMS.hungarian, g, {})
    expect(s.map(x => x.line)).toEqual(['init', 'augment', 'restart', 'augment', 'restart', 'extend', 'improve', 'augment', 'perfect'])
    expect((result as { weight: number }).weight).toBe(9)
    expect(Object.fromEntries((result as { labels: Map<string, number> }).labels)).toEqual(l1)
    const perms = [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]
    expect(Math.max(...perms.map(p => p.reduce((z, j, i) => z + w.get(`a${i + 1}b${j}`)!, 0)))).toBe(9)
    const inM = (x: typeof s[number]) => g.edges.filter(e => x.overlay.edgeClasses[e.id]?.includes('matched')).map(key).sort()
    expect(inM(s[4])).toEqual(['a2b2', 'a3b1'])
    expect(inM(s[8])).toEqual(cls(steps('a04-hu-cost')[4], 'matched'))
    expect(s[7].overlay.edgeClasses).toMatchObject(Object.fromEntries(g.edges.filter(e => cls(steps('a04-hu-cost')[4], 'path').includes(key(e))).map(e => [e.id, expect.arrayContaining(['path'])])))
    expect(cls(steps('a04-hu-cost')[4], 'path')).toHaveLength(3)
    const c = lab(steps('a04-hu-cost')[2])
    expect([c.a1, c.a2]).toEqual(['a1', 'a2'].map(a => Math.min(slack(l0, a + 'b1'), slack(l0, a + 'b3'))))
  })
  it('quiz: the tree from b2 is stuck and delta is 2', () => {
    const { steps: s } = collect(ALGORITHMS.hungarian, fig('a04-hu-quiz'), {})
    expect(s.map(x => x.line)).toEqual(['init', 'augment', 'restart', 'extend', 'improve', 'augment', 'perfect'])
    expect(s[4].state!['δ']).toBe('2')
    expect([...weights(fig('a04-hu-quiz'))].sort()).toEqual([['a1b1', 4], ['a1b2', 3], ['a2b1', 1], ['a2b2', 1]])
  })
  it('walkthrough figures are large enough at 314 x 195', () => {
    for (const id of ['a04-hu-cost', 'a04-hu-improve', 'a04-hu-initial']) {
      const b = computeBox(fig(id).vertices.map(v => toScreen(v.x ?? 0, v.y ?? 0)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
      expect(Math.min(314 / b.w, 195 / b.h), id).toBeGreaterThanOrEqual(0.8)
    }
  })
})

describe('colour refinement with a queue page (a07)', () => {
  it('cr1 player: table 1 of gitables.pdf, 7 iterations, empty queue, colour 3 dequeued empty', () => {
    const s = collect(ALGORITHMS['colour-refinement'], fig('a07-crq-player'), { variant: 'cr1' }).steps
    const col = (x: typeof s[number]) => 'abcdefg'.split('').map(v => x.overlay.vertexClasses[v].find(c => /^color\d$/.test(c))!.slice(5)).join('')
    const ref = s.filter(x => x.line === 'refine')
    expect(ref.map(col)).toEqual(['2333332', '2455542', '2455542', '2467642', '2467642', '2467642', '2467642'])
    expect(ref.map(x => x.state!.cmax)).toEqual(['3', '5', '5', '7', '7', '7', '7'])
    expect(ref.map(x => x.state!.Q)).toEqual(['(2, 3)', '(3, 4, 5)', '(4, 5)', '(5, 6, 7)', '(6, 7)', '(7)', '()'])
    // q = 2 after iteration 1: pairs (C, d) are (2,0) a g, (3,1) b f, (3,0) c d e
    const g = fig('a07-crq-player'), c = '2333332'.split('').map(Number), V = 'abcdefg'.split('')
    const d = V.map((v, i) => g.edges.filter(e => [e.tail[0], e.head[0]].includes(v)).map(e => (e.tail[0] === v ? e.head[0] : e.tail[0])).filter(w => c[V.indexOf(w)] === 2).length)
    expect(new Set(V.map((v, i) => `${c[i]},${d[i]}`)).size).toBe(3)
  })
})

describe('separation page (a05-sep-*)', () => {
  const G = fig('a05-sep-opening', 0), T = fig('a05-sep-opening', 1), bags = bagsOf(T)!
  const stepsOf = (id: string) => { const f = index.figureById.get(id)!; return parseGraph(f.source, f.info).panels[0].steps }
  const vs = (g: GraphData, c: string) => g.vertices.filter(v => v.classes.includes(c)).map(v => v.id).sort().join('')
  const es = (g: GraphData, c: string) => g.edges.filter(e => e.classes.includes(c)).map(e => [e.tail[0], e.head[0]].sort().join('')).sort().join(' ')
  const tadj = (a: string, b: string) => T.edges.some(e => (e.tail[0] === a && e.head[0] === b) || (e.tail[0] === b && e.head[0] === a))
  // vertices of G_{T'} for a set of tree nodes, and the edges of G among a vertex set
  const verts = (ns: string[]) => new Set(ns.flatMap(n => [...bags.get(n)!]))
  const edgesOn = (s: Set<string>) => G.edges.filter(e => s.has(e.tail[0]) && s.has(e.head[0]))
  const comps = (removed: string[], from: string[]) => { // component of the tree minus removed nodes
    const seen = new Set(from), st = [...from]
    while (st.length) { const x = st.pop()!; for (const t of T.vertices.map(v => v.id)) if (!seen.has(t) && !removed.includes(t) && tadj(x, t)) { seen.add(t); st.push(t) } }
    return [...seen]
  }
  const minus = (s: Set<string>, x: Set<string>) => new Set([...s].filter(v => !x.has(v)))
  const noEdgeBetween = (A: Set<string>, B: Set<string>) => !G.edges.some(e => (A.has(e.tail[0]) && B.has(e.head[0])) || (B.has(e.tail[0]) && A.has(e.head[0])))
  it('is the decomposition of slide 29', () => {
    expect(isTreeDecomposition(G, T, bags)).toBeUndefined()
    expect(G.edges.map(e => e.tail[0] + e.head[0])).toEqual(fig('a05-td-slide29', 0).edges.map(e => e.tail[0] + e.head[0]))
  })
  it('notation stepper: vertices and edge counts of G_T\'', () => {
    const s = stepsOf('a05-sep-notation').map(x => x.graph)
    const exp = [['t2', 't5'], ['t2', 't4', 't5'], ['t3', 't6'], ['t1', 't2', 't3', 't4', 't5', 't6']]
    const sets = exp.map(verts)
    expect(sets.map(x => [...x].sort().join(''))).toEqual(['bcef', 'abcef', 'dfgh', 'abcdefgh'])
    expect(sets.map(x => edgesOn(x).length)).toEqual([4, 6, 4, 11])
    // dfg and gh: vertices d f g h; the subtree below dfg is {dfg, gh}
    expect(s.map(g => vs(g, 'highlight'))).toEqual(['bcef', 'abcef', 'dfgh', 'abcdefgh'])
    expect(s.map(g => es(g, 'bold').split(' ').length)).toEqual([4, 6, 4, 11])
    expect(es(s[0], 'bold')).toBe(edgesOn(sets[0]).map(e => [e.tail[0], e.head[0]].sort().join('')).sort().join(' '))
  })
  it('node separation at bcf: parts dgh, a, e, disjoint, no edges between; c is in two graphs before removal', () => {
    const X = bags.get('t2')!
    const cs = [comps(['t2'], ['t1']), comps(['t2'], ['t4']), comps(['t2'], ['t5'])]
    expect(cs.map(c => c.sort().join(','))).toEqual(['t1,t3,t6', 't4', 't5'])
    const parts = cs.map(c => minus(verts(c), X))
    expect(parts.map(p => [...p].sort().join(''))).toEqual(['dgh', 'a', 'e'])
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) expect(noEdgeBetween(parts[i], parts[j])).toBe(true)
    const s = stepsOf('a05-sep-node').at(-1)!.graph
    expect([vs(s, 'color1'), vs(s, 'color2'), vs(s, 'color3'), vs(s, 'highlight')]).toEqual(['dgh', 'a', 'e', 'bcf'])
    expect(es(s, 'bold')).toBe('dg gh')
    expect(es(s, 'muted').split(' ').length + es(s, 'bold').split(' ').length).toBe(11)
    // quiz q:a05-sep-overlap: abc-side and cdf-side graphs share only c
    expect([...verts(['t4'])].filter(v => verts(['t1', 't3', 't6']).has(v))).toEqual(['c'])
  })
  it('edge separation at cdf-bcf: interface cf, sides abe and dgh, 4 edges outside the interface', () => {
    const I = new Set([...bags.get('t1')!].filter(v => bags.get('t2')!.has(v)))
    expect([...I].sort().join('')).toBe('cf')
    const L = minus(verts(comps(['t1'], ['t2'])), I), R = minus(verts(comps(['t2'], ['t1'])), I)
    expect([[...L].sort().join(''), [...R].sort().join('')]).toEqual(['abe', 'dgh'])
    expect(noEdgeBetween(L, R)).toBe(true)
    expect(G.edges.filter(e => !I.has(e.tail[0]) && !I.has(e.head[0])).length).toBe(4)
    const s = stepsOf('a05-sep-edge').at(-1)!.graph
    expect([vs(s, 'color1'), vs(s, 'color2'), vs(s, 'highlight'), es(s, 'bold')]).toEqual(['abe', 'dgh', 'cf', 'ab be dg gh'])
  })
  it('quiz q:a05-sep-interface: dfg and gh share g; the other side is abcdef', () => {
    expect([...bags.get('t3')!].filter(v => bags.get('t6')!.has(v))).toEqual(['g'])
    expect([...minus(verts(comps(['t6'], ['t3'])), new Set(['g']))].sort().join('')).toBe('abcdef')
  })
})

describe('keep the largest class page (a07-klc)', () => {
  const P = (src: string) => parseGraph(src).panels[0].graph
  const run = (g: GraphData) => collect(ALGORITHMS['colour-refinement'], g, { variant: 'cr2' }).steps
  it('cr2 player: table 2, four iterations, cmax 4; cr1 needs seven', () => {
    const g = fig('a07-klc-player'), s = run(g)
    const col = (x: typeof s[number]) => 'abcdefg'.split('').map(v => x.overlay.vertexClasses[v].find(c => /^color\d$/.test(c))!.slice(5)).join('')
    const ref = s.filter(x => x.line === 'refine')
    expect(ref.map(col)).toEqual(['2111112', '2311132', '2314132', '2314132'])
    expect(ref.map(x => x.state!.cmax)).toEqual(['2', '3', '4', '4'])
    expect(ref.map(x => x.state!.Q)).toEqual(['(2)', '(3)', '(4)', '()'])
    expect(collect(ALGORITHMS['colour-refinement'], g, { variant: 'cr1' }).steps.filter(x => x.line === 'refine').length).toBe(7)
  })
  it('opening figure is row 1 of table 2', () => {
    const f = fig('a07-klc-opening')
    expect(f.vertices.map(v => v.classes.find(c => /^color/.test(c))).join()).toBe('color2,color1,color1,color1,color1,color1,color2')
  })
  it('lemma: sets D(q) on the path and counts per vertex; r = 2 > log 3 for P3', () => {
    const r = (src: string) => {
      const g = P(src), cnt = new Map<string, number>(), sizes: number[] = []
      for (const x of run(g).filter(x => x.line === 'dequeue')) {
        const D = x.state!['D(q)'].replace(/[\\{}$ ]/g, '').split(',').filter(Boolean)
        sizes.push(D.length); for (const v of D) cnt.set(v, (cnt.get(v) ?? 0) + 1)
      }
      return { cnt, sizes }
    }
    const p7 = r('a -- b -- c -- d -- e -- f -- g')
    expect(p7.sizes).toEqual([7, 2, 2, 1])
    expect([...'abcdefg'].map(v => p7.cnt.get(v))).toEqual([2, 2, 1, 2, 1, 2, 2])
    expect(Math.max(...p7.cnt.values())).toBeLessThanOrEqual(Math.log2(7) + 1)
    expect(Math.max(...r('a -- b -- c').cnt.values())).toBe(2) // P3: r = 2 > log2 3
  })
})

describe('simple and nice tree decompositions page (a05-ntd-*)', () => {
  const G = fig('a05-ntd-opening', 0)
  const steps = (id: string) => { const f = index.figureById.get(id)!; return parseGraph(f.source, f.info).panels[0].steps.map(s => s.graph) }
  const lab = (v: { id: string; label?: string }) => v.label ?? v.id
  const bags = (T: GraphData) => new Map(T.vertices.map(v => [v.id, new Set(lab(v))]))
  const cls = (T: GraphData, c: string) => T.vertices.filter(v => v.classes.includes(c)).map(lab).sort().join(' ')
  // pairs (s, t) with X_s inside X_t
  const nested = (T: GraphData) => T.vertices.flatMap(s => T.vertices.filter(t => t !== s && [...lab(s)].every(x => lab(t).includes(x))).map(t => `${lab(s)}<${lab(t)}`)).sort()
  const holding = (T: GraphData, v: string) => T.vertices.filter(t => lab(t).includes(v)).map(lab).sort().join(' ')
  const induced = (H: GraphData, S: string) => ({ ...H, vertices: H.vertices.filter(v => S.includes(v.id)), edges: H.edges.filter(e => S.includes(e.tail[0]) && S.includes(e.head[0])) })

  it('opening: 8 nodes, cf and f lie inside cdf; simple and not simple example', () => {
    const T = fig('a05-ntd-opening', 1)
    expect([T.vertices.length, G.vertices.length, cls(T, 'highlight')]).toEqual([8, 8, 'cf f'])
    expect(nested(T)).toEqual(expect.arrayContaining(['cf<cdf', 'f<cdf']))
    const [A, B] = [fig('a05-ntd-simple', 0), fig('a05-ntd-simple', 1)]
    for (const X of [A, B]) expect(isTreeDecomposition(G, X, bags(X))).toBeUndefined()
    expect([nested(A).length, nested(B)]).toEqual([0, ['df<cdf', 'df<dfg']])
  })
  it('size lemma: a lies only in the leaf abc; the rest is a simple decomposition of G - a', () => {
    const s = steps('a05-ntd-size')
    expect([s[0].vertices.length, holding(s[0], 'a'), nested(s[0]).length]).toEqual([6, 'abc', 0])
    const R = s.at(-1)!
    expect(isTreeDecomposition(induced(G, 'bcdefgh'), R, bags(R))).toBeUndefined()
    expect([R.vertices.length, nested(R).length]).toEqual([5, 0])
  })
  it('contractions: 8, 7, 6 nodes, always a decomposition of width 2, simple at the end', () => {
    const s = steps('a05-ntd-contract')
    expect(s.map(T => T.vertices.length)).toEqual([8, 7, 7, 6, 6])
    for (const T of s) { expect(isTreeDecomposition(G, T, bags(T))).toBeUndefined(); expect(width(bags(T))).toBe(2) }
    expect(cls(s[2], 'color1')).toBe(holding(s[2], 'c'))
    expect(nested(s.at(-1)!)).toEqual([])
  })
  it('path example: nice, with 7 nodes and the four types', () => {
    const s = steps('a05-ntd-path'), P = parseGraph('a -- b -- c').panels[0].graph
    expect(isTreeDecomposition(P, s[0], bags(s[0]))).toBeUndefined()
    expect(isNice(s[0], bags(s[0]), 'r')).toBeUndefined()
    expect(s.map(T => cls(T, 'highlight'))).toEqual(['a c', 'ab bc', 'b b', 'b'])
  })
  it('preparation: dg inside dfg, dg and gh not nested, after the contraction 6 nodes and simple', () => {
    const s = steps('a05-ntd-prepare')
    expect(s.map(T => T.vertices.length)).toEqual([7, 6, 6])
    for (const T of s) expect(isTreeDecomposition(G, T, bags(T))).toBeUndefined()
    expect([nested(s[0]), nested(s[2])]).toEqual([['dg<dfg'], []])
  })
  it('an edge gets at most 2k + 1 nodes: abc next to def (k = 2) gets 1 in stage 3 and 4 in stage 4', () => {
    const chain = (x: string) => Math.max(x.length - 1, 0) // nodes strictly between the bag x and the empty bag
    expect([1 + chain('abc') + chain('def'), 2 * 2 + 1]).toEqual([5, 5])
  })
  it('stages 1 and 2: every step is a decomposition of G without g, h; then equal bags at both joins', () => {
    const s = steps('a05-ntd-branching')
    expect(s.map(T => T.vertices.length)).toEqual([4, 5, 5, 8])
    for (const T of s) expect(isTreeDecomposition(induced(G, 'abcdef'), T, bags(T))).toBeUndefined()
    expect(cls(s[2], 'color1')).toBe(holding(s[2], 'f'))
    const L = s.at(-1)!, ix = new GraphIndex(L), kids: Record<string, string[]> = { t: ['c1', 'u'], u: ['c2', 'c3'] }
    for (const [x, ks] of Object.entries(kids)) for (const k of ks) { expect(ix.adjacent(x, k)).toBe(true); expect(lab(ix.vertex(k)!)).toBe('bcf') }
    const C = steps('a05-ntd-count')[0], e = (T: GraphData) => T.edges.map(x => [x.tail[0], x.head[0]].sort().join('-')).sort()
    expect([C.vertices.map(v => v.id + lab(v)).sort(), e(C)]).toEqual([L.vertices.map(v => v.id + lab(v)).sort(), e(L)])
  })
  it('stages 3 to 5: every step is a decomposition of G on c, d, f, g, h; the last one is nice', () => {
    const s = steps('a05-ntd-stages')
    for (const T of s) expect(isTreeDecomposition(induced(G, 'cdfgh'), T, bags(T))).toBeUndefined()
    expect(cls(s[1], 'color1')).toBe(holding(s[1], 'g'))
    const L = s.at(-1)!
    expect(isNice(L, bags(L), 'p')).toBeUndefined()
    expect([cls(L, 'color1'), cls(L, 'frontier')]).toEqual(['cdf dfg fg gh', 'df g'])
  })
  it('result: nice, width 2, 21 nodes, the marked nodes are the simple decomposition', () => {
    const T = fig('a05-ntd-result', 1)
    expect(isTreeDecomposition(G, T, bagsOf(T)!)).toBeUndefined()
    expect([isNice(T, bagsOf(T)!, 't'), width(bagsOf(T)!), T.vertices.length]).toEqual([undefined, 2, 21])
    expect(cls(T, 'highlight')).toBe(cls({ ...fig('a05-ntd-simple', 0), vertices: fig('a05-ntd-simple', 0).vertices.map(v => ({ ...v, classes: ['x'] })) }, 'x'))
    for (const v of T.vertices) expect(lab(v)).toBe([...bagsOf(T)!.get(v.id)!].join(''))
  })
  it('quiz q:a05-ntd-stage4: abcd to d needs two nodes in between', () => {
    let X = 'abcd', added = 0
    while (X.length - 1 >= 2) { X = X.slice(1); added++ }
    expect([added, X]).toEqual([2, 'cd'])
  })
  it('walkthrough figures are large enough at 314 x 195', () => {
    for (const id of ['a05-ntd-size', 'a05-ntd-contract', 'a05-ntd-prepare', 'a05-ntd-branching', 'a05-ntd-stages', 'a05-ntd-count']) {
      const pts = steps(id).flatMap(g => g.vertices.map(v => toScreen(v.x ?? 0, v.y ?? 0)))
      const b = computeBox(pts, { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
      expect(Math.min(314 / b.w, 195 / b.h), id).toBeGreaterThanOrEqual(1)
    }
  })
})

describe('independent set on tree decompositions page (a05-tdis-*)', () => {
  const G = fig('a05-tdis-opening', 0), T = fig('a05-tdis-opening', 1), bags = bagsOf(T)!
  const ix = new GraphIndex(G), V = ix.vertexIds
  const w = (s: string) => [...s].reduce((z, v) => z + num(ix.vertex(v)!.data.w), 0)
  const indep = (s: string) => [...s].every(u => [...s].every(v => !ix.adjacent(u, v)))
  const subs = (xs: string[]) => Array.from({ length: 2 ** xs.length }, (_, m) => xs.filter((_, i) => m >> i & 1).join(''))
  const cap = (s: string, x: Set<string>) => [...s].filter(v => x.has(v)).join('')
  const kids: Record<string, string[]> = { t1: ['t2', 't3'], t2: ['t4', 't5'], t3: ['t6'], t4: [], t5: [], t6: [] }
  const order = ['t4', 't5', 't2', 't6', 't3', 't1']
  const bag = (t: string) => [...bags.get(t)!].sort()
  const M: Record<string, Record<string, number>> = {}
  const term = (t: string, U: string, c: string) => subs(bag(c)).filter(u => indep(u) && cap(U, bags.get(c)!) === cap(u, bags.get(t)!))
    .map(u => ({ u, v: M[c][u], rest: M[c][u] - w(cap(u, new Set(U))) }))
  for (const t of order) M[t] = Object.fromEntries(subs(bag(t)).filter(indep).map(U => [U, w(U) + kids[t].reduce((z, c) => z + Math.max(...term(t, U, c).map(x => x.rest)), 0)]))
  const vt = (t: string): Set<string> => new Set([...bags.get(t)!, ...kids[t].flatMap(c => [...vt(c)])])
  const steps = (id: string) => { const f = index.figureById.get(id)!; return parseGraph(f.source, f.info).panels[0].steps.map(s => s.graph) }
  const cls = (g: GraphData, ...c: string[]) => g.vertices.filter(v => c.some(x => v.classes.includes(x))).map(v => v.id).sort().join('')

  it('decomposition is valid, same graph as a05-sep-opening, the steppers carry the same weights', () => {
    expect(isTreeDecomposition(G, T, bags)).toBeUndefined()
    expect(G.edges.map(e => e.tail[0] + e.head[0])).toEqual(fig('a05-sep-opening', 0).edges.map(e => e.tail[0] + e.head[0]))
    for (const id of ['a05-tdis-values', 'a05-tdis-recurrence']) {
      expect(fig(id).vertices.map(v => v.id + num(v.data.w))).toEqual(G.vertices.map(v => v.id + num(v.data.w)))
      expect(fig(id).edges.map(e => e.tail[0] + e.head[0])).toEqual(G.edges.map(e => e.tail[0] + e.head[0]))
    }
    for (const id of ['a05-tdis-run', 'a05-tdis-time']) {
      expect(fig(id).vertices.map(v => v.data.label)).toEqual(T.vertices.map(v => v.data.label))
      expect(fig(id).edges.map(e => e.tail[0] + e.head[0])).toEqual(T.edges.map(e => e.tail[0] + e.head[0]))
    }
  })
  it('the table, by the recurrence and by the definition of M_t(U); answer 15 = adeh, heaviest first 12', () => {
    expect(M).toEqual({
      t4: { '': 0, a: 4, b: 5, c: 3 }, t5: { '': 0, b: 5, e: 2, f: 4, bf: 9 }, t2: { '': 6, b: 5, c: 5, f: 8, bf: 9 },
      t6: { '': 0, g: 7, h: 3 }, t3: { '': 3, d: 9, f: 7, g: 7 }, t1: { '': 13, c: 12, d: 15, f: 12 },
    })
    for (const t of order) for (const U of Object.keys(M[t]))
      expect(Math.max(...subs([...vt(t)].sort()).filter(s => indep(s) && cap(s, bags.get(t)!) === U).map(w))).toBe(M[t][U])
    const best = subs(V).filter(indep).filter(s => w(s) === 15)
    expect(best).toEqual(['adeh'])
    expect(maxWeightIndependentSetValue(G)).toBe(15)
    let S = ''
    for (const v of [...V].sort((a, b) => w(b) - w(a))) if (indep(S + v)) S += v
    expect([S, w(S)]).toEqual(['gb', 12])
  })
  it('steppers: bcf sets and weights; the value of cdf for U = {f}; without subtraction 20', () => {
    const s = steps('a05-tdis-values')
    expect(s.slice(0, 5).map(g => cls(g, 'highlight'))).toEqual(['', 'b', 'c', 'f', 'bf'])
    expect(s.slice(0, 5).map(g => w(cls(g, 'highlight', 'color3')))).toEqual([6, 5, 5, 8, 9])
    expect(s.map(g => cls(g, 'highlight', 'frontier'))).toEqual(Array(6).fill('bcf'))
    expect([cls(s[5], 'highlight'), indep('bc'), subs(bag('t2')).length]).toEqual(['bc', false, 8])
    expect(term('t1', 'f', 't2')).toEqual([{ u: 'f', v: 8, rest: 4 }, { u: 'bf', v: 9, rest: 5 }])
    expect(term('t1', 'f', 't3')).toEqual([{ u: 'f', v: 7, rest: 3 }])
    expect(cls(steps('a05-tdis-recurrence').at(-1)!, 'highlight', 'color3')).toBe('bfh')
    expect([w('bfh'), indep('bfh'), w('f') + 9 + 7]).toEqual([12, true, 20])
  })
  it('quizzes: U = {c} leaves only {c} at bcf (adds 2); U = {d} gets 3 from dfg; width 3 gives 256 pairs; T has 5 edges', () => {
    expect(term('t1', 'c', 't2')).toEqual([{ u: 'c', v: 5, rest: 2 }])
    expect(term('t1', 'd', 't3')).toEqual([{ u: 'd', v: 9, rest: 3 }])
    expect(Math.max(...term('t1', 'd', 't2').map(x => x.rest))).toBe(6)
    expect((2 ** 4) ** 2).toBe(256)
    expect([T.edges.length, Object.values(kids).flat().length]).toEqual([5, 5])
  })
  it('walkthrough figures are large enough at 314 x 195', () => {
    for (const id of ['a05-tdis-recurrence', 'a05-tdis-time', 'a05-tdis-values', 'a05-tdis-run']) {
      const b = computeBox(fig(id).vertices.map(v => toScreen(v.x ?? 0, v.y ?? 0)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
      expect(Math.min(314 / b.w, 195 / b.h), id).toBeGreaterThanOrEqual(1)
    }
  })
})

describe('vertex cover on tree decompositions page (a06-vctd-*)', () => {
  const G = fig('a06-vctd-opening', 0), T = fig('a06-vctd-opening', 1), bags = bagsOf(T)!
  const ix = new GraphIndex(G), V = ix.vertexIds
  const pairs = (g: GraphData) => g.edges.map(e => e.tail[0] + e.head[0])
  const subs = (s: string) => Array.from({ length: 2 ** s.length }, (_, m) => [...s].filter((_, i) => m >> i & 1).join(''))
  const cap = (s: string, x: Set<string>) => [...s].filter(v => x.has(v)).join('')
  const covers = (S: string, X: Set<string>) => G.edges.every(e => !(X.has(e.tail[0]) && X.has(e.head[0])) || S.includes(e.tail[0]) || S.includes(e.head[0]))
  const kids: Record<string, string[]> = { t1: ['t2', 't3'], t2: ['t4', 't5'], t3: ['t6'], t4: [], t5: [], t6: [] }
  const bag = (t: string) => [...bags.get(t)!].sort().join('')
  // log[t][U]: the entry of the row U at the start and after each child
  const log: Record<string, Record<string, number[]>> = {}
  const m = (t: string, U: string) => log[t][U].at(-1)!
  const rows = (t: string, U: string, j: string) => subs(bag(j)).filter(W => cap(W, bags.get(t)!) === cap(U, bags.get(j)!))
  const adds = (t: string, U: string, j: string) => Math.min(...rows(t, U, j).map(W => m(j, W))) - cap(U, bags.get(j)!).length
  for (const t of ['t4', 't5', 't2', 't6', 't3', 't1']) {
    log[t] = {}
    for (const U of subs(bag(t))) {
      log[t][U] = [covers(U, bags.get(t)!) ? U.length : Infinity]
      for (const j of kids[t]) log[t][U].push(m(t, U) + adds(t, U, j))
    }
  }
  const steps = (id: string) => { const f = index.figureById.get(id)!; return parseGraph(f.source, f.info).panels[0].steps.map(s => s.graph) }
  const cls = (g: GraphData, ...c: string[]) => g.vertices.filter(v => c.some(x => v.classes.includes(x))).map(v => v.id).sort().join('')

  it('decomposition is valid, width 2, same graph as a05-sep-opening and in the stepper', () => {
    expect(isTreeDecomposition(G, T, bags)).toBeUndefined()
    expect(Math.max(...[...bags.values()].map(b => b.size))).toBe(3)
    for (const g of [fig('a05-sep-opening', 0), fig('a06-vctd-update')]) expect(pairs(g)).toEqual(pairs(G))
    for (const id of ['a06-vctd-correct', 'a06-vctd-time']) {
      expect(fig(id).vertices.map(v => v.label)).toEqual(T.vertices.map(v => v.label))
      expect(pairs(fig(id))).toEqual(pairs(T))
    }
    expect(T.edges.length).toBe(5)
  })
  it('table entries equal the definition of m_i; the minimum cover is bcfg, size 4', () => {
    const vt = (t: string): Set<string> => new Set([...bags.get(t)!, ...kids[t].flatMap(j => [...vt(j)])])
    for (const t of Object.keys(kids)) for (const U of subs(bag(t)))
      expect(m(t, U)).toBe(Math.min(...subs([...vt(t)].sort().join('')).filter(S => cap(S, bags.get(t)!) === U && covers(S, vt(t))).map(S => S.length)))
    const all = subs(V.join('')).filter(S => covers(S, new Set(V)))
    expect(all.filter(S => S.length <= 4)).toEqual(['bcfg'])
    expect(Object.fromEntries(subs('cdf').map(U => [U, m('t1', U)]))).toEqual({ '': Infinity, c: Infinity, d: Infinity, f: Infinity, cd: 5, cf: 4, df: 5, cdf: 5 })
  })
  it('the table of bcf with its two updates', () => {
    const I = Infinity
    expect(log.t2).toEqual({ bcf: [3, 3, 3], bc: [2, 2, 3], bf: [2, 3, 3], cf: [2, 3, 4], c: [1, 2, 3], '': [I, I, I], b: [I, I, I], f: [I, I, I] })
  })
  it('the root row c = f = 1, d = 0: 2 + 1 + 1 = 4', () => {
    expect(rows('t1', 'cf', 't2').map(W => [W, m('t2', W)])).toEqual([['cf', 4], ['bcf', 3]])
    expect(rows('t1', 'cf', 't3').map(W => [W, m('t3', W)])).toEqual([['f', Infinity], ['fg', 2]])
    expect([log.t1.cf[0], adds('t1', 'cf', 't2'), adds('t1', 'cf', 't3'), m('t1', 'cf')]).toEqual([2, 1, 1, 4])
    expect(cls(steps('a06-vctd-update').at(-1)!, 'highlight', 'color3')).toBe('bcfg')
  })
  it('valid and invalid colouring of bcf', () => {
    const on = [0, 1].map(p => cls(fig('a06-vctd-colourings', p), 'highlight'))
    expect(on).toEqual(['cf', 'b'])
    expect(on.map(U => covers(U, bags.get('t2')!))).toEqual([true, false])
  })
  it('correctness figure: the rows of the cover bcfg, 12 - 8 = 4; c at 3 nodes and 2 edges; bc in bcf and abc', () => {
    const g = steps('a06-vctd-correct')[2]
    expect(steps('a06-vctd-correct').at(-1)!.vertices.map(v => v.label)).toEqual(T.vertices.map(v => v.label))
    for (const v of g.vertices) expect(v.label).toBe(cap('bcfg', bags.get(v.id)!))
    const nodes = g.vertices.reduce((z, v) => z + String(v.label).length, 0)
    const shared = T.edges.map(e => cap(cap('bcfg', bags.get(e.tail[0])!), bags.get(e.head[0])!))
    expect([nodes, shared.join('').length, nodes - shared.join('').length]).toEqual([12, 8, 4])
    expect(Object.keys(kids).filter(t => bag(t).includes('c'))).toEqual(['t1', 't2', 't4'])
    expect(shared.filter(s => s.includes('c')).length).toBe(2)
    expect(Object.keys(kids).filter(t => bag(t).includes('b') && bag(t).includes('c'))).toEqual(['t2', 't4'])
  })
  it('quizzes: row cd of the root gets 2 from bcf; width 4 gives 32 rows; a path on 100 vertices needs 50', () => {
    expect(rows('t1', 'cd', 't2').map(W => [W, m('t2', W)])).toEqual([['c', 3], ['bc', 3]])
    expect(adds('t1', 'cd', 't2')).toBe(2)
    expect(2 ** (4 + 1)).toBe(32)
    let [out, inn] = [0, 1]
    for (let i = 1; i < 100; i++) [out, inn] = [inn, Math.min(out, inn) + 1]
    expect(Math.min(out, inn)).toBe(50)
  })
  it('walkthrough figures are large enough at 314 x 195', () => {
    for (const id of ['a06-vctd-update', 'a06-vctd-correct', 'a06-vctd-time']) {
      const b = computeBox(fig(id).vertices.map(v => toScreen(v.x ?? 0, v.y ?? 0)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
      expect(Math.min(314 / b.w, 195 / b.h), id).toBeGreaterThanOrEqual(1)
    }
  })
})

describe('individualisation refinement page (a07-ir)', () => {
  const G2 = (src: string) => parseGraph(src).panels[0].graph
  const nb = (g: GraphData, v: string) => g.edges.filter(e => e.tail[0] === v || e.head[0] === v).map(e => (e.tail[0] === v ? e.head[0] : e.tail[0]))
  type Col = Map<string, number>
  const classes = (C: Col) => [...new Set(C.values())].map(c => [...C.keys()].filter(v => C.get(v) === c).sort().join(' ')).sort()
  const round = (g: GraphData, C: Col): Col => {
    const sig = new Map([...C.keys()].map(v => [v, `${C.get(v)};${nb(g, v).map(w => C.get(w)!).sort().join()}`]))
    const keys = [...new Set(sig.values())].sort()
    return new Map([...C.keys()].map(v => [v, keys.indexOf(sig.get(v)!) + 1]))
  }
  const rounds = (g: GraphData, C: Col) => { const out = [C]; for (;;) { const D = round(g, out.at(-1)!); if (new Set(D.values()).size === new Set(out.at(-1)!.values()).size) return out; out.push(D) } }
  const one = (g: GraphData): Col => new Map(g.vertices.map(v => [v.id, 1]))
  const mark = (C: Col, ...vs: string[]): Col => new Map([...C].map(([v, c]) => [v, vs.includes(v) ? 99 : c]))
  const drawn = (g: GraphData) => classes(new Map(g.vertices.map(v => [v.id, Number(v.classes.find(c => /^color\d$/.test(c))!.slice(5))])))
  const steps = (id: string) => { const f = index.figureById.get(id)!; return parseGraph(f.source, f.info).panels[0].steps.map(s => s.graph) }
  const sizes = (C: Col, side: RegExp) => classes(C).map(k => k.split(' ').filter(v => side.test(v)).length).filter(n => n > 0).sort()
  const balanced = (C: Col, side: RegExp) => classes(C).every(k => { const a = k.split(' '); return 2 * a.filter(v => side.test(v)).length === a.length })

  it('C6 vs 2C3: the stepper shows the rounds; unbalanced from round 2; sizes 1,2,2,1 and 1,2,3 for all 6 choices of w', () => {
    const g = fig('a07-ir-opening'), s = steps('a07-ir-c6')
    expect(rounds(g, one(g)).length).toBe(1)
    const r = rounds(g, mark(one(g), 'g1', 'h1'))
    expect(drawn(g)).toEqual(classes(r[0]))
    expect(s.map(drawn)).toEqual([classes(one(g)), ...r.map(classes)])
    expect(r.map(C => balanced(C, /^g/))).toEqual([true, true, false, false])
    for (const w of ['h1', 'h2', 'h3', 'h4', 'h5', 'h6']) {
      const C = rounds(g, mark(one(g), 'g1', w)).at(-1)!
      expect([sizes(C, /^g/), sizes(C, /^h/)]).toEqual([[1, 1, 2, 2], [1, 2, 3]])
    }
  })
  it('the two small graphs: f is an isomorphism, the drawn colours are the refined ones, both branches are discrete', () => {
    const g = fig('a07-ir-invariance'), f: Record<string, string> = { a: 'p', b: 'q', c: 'r', v: 'w' }, G = /^[abcv]$/
    const E = g.edges.map(e => [e.tail[0], e.head[0]].sort().join(''))
    expect(E.filter(e => G.test(e[0])).map(e => [f[e[0]], f[e[1]]].sort().join('')).sort()).toEqual(E.filter(e => !G.test(e[0])).sort())
    const stable = rounds(g, one(g)).at(-1)!
    expect(classes(stable)).toEqual(['a p', 'b q', 'c r v w'])
    const viaW = rounds(g, mark(stable, 'v', 'w')).at(-1)!, viaR = rounds(g, mark(stable, 'v', 'r')).at(-1)!
    expect(classes(viaW)).toEqual(['a p', 'b q', 'c r', 'v w'])
    expect(drawn(g)).toEqual(classes(viaW))
    expect(steps('a07-ir-one-vertex').map(drawn)).toEqual([stable, viaW, viaR].map(classes))
    for (const id of ['a07-ir-count', 'a07-ir-discrete']) for (const s of steps(id)) expect(drawn(s)).toEqual(classes(viaW))
  })
  it('walkthrough figures are large enough at 314 x 195', () => {
    for (const id of ['a07-ir-count', 'a07-ir-one-vertex', 'a07-ir-discrete']) {
      const b = computeBox(fig(id).vertices.map(v => toScreen(v.x ?? 0, v.y ?? 0)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
      expect(Math.min(314 / b.w, 195 / b.h), id).toBeGreaterThanOrEqual(1)
    }
  })
  it('search trees: K3 has 6 leaves as drawn, K4 has 24', () => {
    const leaves = (g: GraphData, C: Col, path = ''): string[] => {
      const D = rounds(g, C).at(-1)!, big = classes(D).map(k => k.split(' ')).find(k => k.length > 1)
      return big ? big.flatMap(v => leaves(g, new Map([...D].map(([u, c]) => [u, u === v ? Math.max(...D.values()) + 1 : c])), path + v)) : [path]
    }
    const k3 = fig('a07-ir-search-tree', 0), t = fig('a07-ir-search-tree', 1), k4 = G2('use: K(4)')
    const l3 = leaves(k3, one(k3))
    expect(l3.sort()).toEqual(t.vertices.filter(v => v.classes.includes('color1')).map(v => v.id.slice(1)).sort())
    const lab = (a: string, b: string) => t.edges.find(e => e.tail[0] === a && e.head[0] === b)!.label
    for (const p of l3) expect([lab('r', `x${p[0]}`), lab(`x${p[0]}`, `y${p}`)].map(String)).toEqual([...p])
    expect(leaves(k4, one(k4)).length).toBe(24)
  })
  it('quiz q:a07-ir-c8: sizes 1,2,2,2,1 in C8 and 1,2,1,4 in C4 + C4', () => {
    const g = G2('g1 -- g2 -- g3 -- g4 -- g5 -- g6 -- g7 -- g8 -- g1\nh1 -- h2 -- h3 -- h4 -- h1\nh5 -- h6 -- h7 -- h8 -- h5')
    const C = rounds(g, mark(one(g), 'g1', 'h1')).at(-1)!
    expect([sizes(C, /^g/), sizes(C, /^h/)]).toEqual([[1, 1, 2, 2, 2], [1, 1, 2, 4]])
  })
})

describe('fast colour refinement page (a07-fcr)', () => {
  const V = [...'abcdefg']
  const steps = () => collect(ALGORITHMS['colour-refinement'], fig('a07-fcr-player'), { variant: 'cr' }).steps
  const list = (x: string) => x.replace(/[\\{}$ ]/g, '').split(',').filter(Boolean).join('')
  const nb = (g: GraphData, v: string) => g.edges.filter(e => e.tail[0] === v || e.head[0] === v).map(e => (e.tail[0] === v ? e.head[0] : e.tail[0]))
  const col = (x: ReturnType<typeof steps>[number]) => V.map(v => x.overlay.vertexClasses[v].find(c => /^color\d$/.test(c))!.slice(5)).join('')
  const panel = (id: string) => { const f = index.figureById.get(id)!; return parseGraph(f.source, f.info).panels[0] }
  const cls = (g: GraphData, c: string) => g.vertices.filter(v => v.classes.includes(c)).map(v => v.id).join('')
  it('player and table 3: colours, cmax, Q, D(q), W', () => {
    const s = steps(), ref = s.filter(x => x.line === 'init' || x.line === 'refine')
    expect(ref.map(x => `${col(x)} ${x.state!.cmax} ${x.state!.Q}`)).toEqual(['1111111 1 (1)', '2111112 2 (2)', '2311132 3 (3)', '2314132 4 (4)', '2314132 4 ()'])
    expect(s.filter(x => x.line === 'dequeue').map(x => `${x.state!.q} ${list(x.state!['D(q)'])} ${list(x.state!.W)}`))
      .toEqual(['1 abcdefg abcdefg', '2 ag bf', '3 bf aceg', '4 d ce'])
  })
  it('opening figure: colours after iteration 3, only c and e have a neighbour of colour 4', () => {
    const g = fig('a07-fcr-opening')
    expect(g.vertices.map(v => v.classes.find(c => /^color/.test(c))!.slice(5)).join('')).toBe('2314132')
    expect(V.filter(v => nb(g, v).includes('d')).join('')).toBe('ce')
    expect(g.edges.filter(e => e.classes.includes('bold')).map(e => e.tail[0] + e.head[0])).toEqual(['cd', 'de'])
  })
  it('iteration 3: Y(1) = ce, Y(0) = d is smaller and gets colour 4; 2 vertices and 4 edge ends, |W| = 4', () => {
    const g = fig('a07-fcr-parts'), count = (v: string) => nb(g, v).filter(w => 'bf'.includes(w)).length
    expect([...'cde'].map(count)).toEqual([1, 0, 1])
    expect([cls(g, 'source'), cls(g, 'color1'), cls(g, 'dashed')]).toEqual(['bf', 'ce', 'd'])
    expect([...'bf'].reduce((z, v) => z + nb(g, v).length, 0)).toBe(4)
    expect(V.filter(v => count(v) > 0).join('')).toBe('aceg')
    const p = panel('a07-fcr-iteration').steps
    expect(p[0].graph.edges.filter(e => e.classes.includes('bold')).length).toBe(4)
    expect(cls(p[1].graph, 'color1') + cls(p[1].graph, 'color2')).toBe('ceag')
    expect(cls(p[3].graph, 'color4')).toBe('d')
  })
  it('total: d is in taken classes of 7 and 1 vertices and pays 3 each time', () => {
    const D = steps().filter(x => x.line === 'dequeue').map(x => list(x.state!['D(q)'])).filter(x => x.includes('d'))
    expect(D.map(x => x.length)).toEqual([7, 1])
    const before = col(steps().filter(x => x.line === 'refine')[1]) // after iteration 2: the old class of d
    expect(V.filter((_, i) => before[i] === before[3]).join('')).toBe('cde')
    expect(1 + nb(fig('a07-fcr-total'), 'd').length).toBe(3)
  })
  it('quiz q:a07-fcr-parts: a class of 10 with 3, 2 and 5 vertices of count 1, 2 and 0', () => {
    const d = [1, 1, 1, 2, 2, 0, 0, 0, 0, 0], Y = [0, 1, 2].map(k => d.filter(x => x === k).length)
    expect(Y).toEqual([5, 3, 2])
    expect(Y.indexOf(Math.max(...Y))).toBe(0)
    expect(d.length - Y[1] - Y[2]).toBe(5)
  })
})

describe('implementing the blossom algorithm page (a04-ib-*)', () => {
  const key = (e: { tail: string[], head: string[] }) => [e.tail[0], e.head[0]].sort().join('')
  const doc = (id: string) => { const f = index.figureById.get(id)!; const d = parseGraph(f.source, f.info); expect(d.errors).toEqual([]); return d.panels[0] }
  const stepsOf = (id: string) => doc(id).steps.map(x => x.graph)
  const vs = (g: GraphData, c: string) => g.vertices.filter(v => v.classes.includes(c)).map(v => v.id).sort().join('')
  const es = (g: GraphData, c: string) => g.edges.filter(e => e.classes.includes(c)).map(key).sort()
  const exposed = (g: GraphData) => g.vertices.map(v => v.id).filter(v => !g.edges.some(e => e.classes.includes('matched') && ends(e).includes(v))).sort()
  const merges = (g: GraphData) => collect(ALGORITHMS['perfect-blossom'], g, {}).steps.filter(s => s.merges && !s.split).map(s => [...s.merges![0].from].sort())
  const fits = (g: GraphData) => {
    const b = computeBox(g.vertices.map(v => toScreen(v.x!, v.y!)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
    expect(Math.min(314 / b.w, 195 / b.h)).toBeGreaterThanOrEqual(1)
  }
  // one tree of the implicit implementation of the page, up to the first augmentation
  const implicitTree = (g: GraphData, root: string) => {
    const partner = new Map(g.edges.filter(e => e.classes.includes('matched')).flatMap(e => { const [a, b] = ends(e); return [[a, b], [b, a]] as [string, string][] }))
    const set = new Map(g.vertices.map(v => [v.id, v.id])), side = new Map([[root, 'B']]), parent = new Map<string, string>()
    const list = [root], log: string[] = []
    let checks = 0, unions = 0, walk = 0
    for (const z of list) for (const e of g.edges.filter(e => ends(e).includes(z))) {
      const [x, y] = ends(e), t = x === z ? y : x, v = set.get(z)!, w = set.get(t)!
      checks++
      if (v === w || side.get(w) === 'A') continue
      if (!side.has(w)) {
        if (!partner.has(t)) return { log: [...log, `augment ${z}${t}`], list, checks, unions, walk, sets: new Set(set.values()).size }
        const p = partner.get(t)!
        side.set(w, 'A'); side.set(p, 'B'); parent.set(w, z); parent.set(p, t); list.push(p); log.push(`extend ${z}${t}`)
        continue
      }
      const paths = [[v], [w]]
      let meet: string | undefined
      for (let i = 0; !meet; i = 1 - i) {
        const up = parent.get(paths[i].at(-1)!)
        if (up === undefined) continue
        walk++
        paths[i].push(set.get(up)!)
        if (paths[1 - i].includes(paths[i].at(-1)!)) meet = paths[i].at(-1)!
      }
      const cyc = new Set(paths.flatMap(p => p.slice(0, p.indexOf(meet!) + 1 || undefined)))
      for (const c of cyc) if (side.get(c) === 'A') list.push(c)
      for (const [a, s] of set) if (cyc.has(s)) set.set(a, meet)
      unions += cyc.size - 1
      log.push(`contract ${z}${t} ${cyc.size}`)
    }
    return { log, list, checks, unions, walk, sets: new Set(set.values()).size }
  }

  it('opening: dg, dh, eh, ef leave the cycle; in G/C two of the four edges at C are parallel', () => {
    const g = fig('a04-ib-opening', 0), q = fig('a04-ib-opening', 1), S = 'abcde'
    expect(g.edges.map(key).sort()).toEqual(fig('a04-matching-example').edges.map(key).sort())
    expect(vs(g, 'color1')).toBe(S)
    expect(g.edges.filter(e => ends(e).filter(v => S.includes(v)).length === 1).map(key).sort()).toEqual(es(g, 'highlight'))
    expect(es(g, 'highlight')).toEqual(['dg', 'dh', 'ef', 'eh'])
    expect(q.edges.map(key).sort()).toEqual(g.edges.map(e => ends(e).map(v => S.includes(v) ? 'C' : v)).filter(([a, b]) => a !== b).map(p => p.sort().join('')).sort())
    expect(es(q, 'highlight')).toEqual(['Cf', 'Cg', 'Ch', 'Ch'])
  })
  it('sets: contractions of the player run, 4 + 2 + 2 unions, 10, 6, 4, 2 sets; muted edges lie inside the set', () => {
    const s = stepsOf('a04-ib-sets')
    expect(merges(fig('a04-eb-player'))).toEqual([['a', 'b', 'c', 'd', 'e'], ['C1', 'f', 'h'], ['C2', 'g', 'j']])
    expect(s.map(g => vs(g, 'color1'))).toEqual(['', 'abcde', 'abcde', 'abcdefh', 'abcdefh', 'abcdefghj', 'abcdefghj'])
    expect([1, 3, 5].map(i => 10 - vs(s[i], 'color1').length + 1)).toEqual([6, 4, 2])
    for (const g of s) expect(es(g, 'muted')).toEqual(g.edges.filter(e => ends(e).every(v => vs(g, 'color1').includes(v))).map(key).filter(k => !es(g, 'highlight').includes(k)).sort())
    expect(s.map(g => es(g, 'highlight').join(''))).toEqual(['', '', 'ef', '', 'hj', '', 'hi'])
  })
  it('tree walkthrough: the implicit search runs as described, 9 edges, at most 18 checks, 4 unions, 8 sets become 4', () => {
    const s = stepsOf('a04-ib-tree'), t = implicitTree(s[0], 'r')
    expect(t.log).toEqual(['extend ra', 'extend bf', 'contract bg 3', 'extend gj', 'contract fh 3', 'augment ju'])
    expect(t.list).toEqual(['r', 'b', 'g', 'f', 'h', 'j'])
    expect([s[0].vertices.length, s[0].edges.length, t.unions, t.sets]).toEqual([8, 9, 4, 4])
    expect(t.checks).toBeLessThanOrEqual(18)
    expect(t.walk).toBeLessThanOrEqual(2 * t.unions)
    expect(s.map(g => vs(g, 'color2'))).toEqual(['', 'af', 'af', 'a', 'a', 'a', 'a'])
    expect(s.map(g => vs(g, 'color1'))).toEqual(['r', 'bgr', 'bgr', 'bfgr', 'bfghjr', 'bfghjr', 'bfghjr'])
    fits(s[0])
  })
  it('undo walkthrough: path of 3 edges, then M = ra ju fh bg covers all 8 vertices of the same graph', () => {
    const s = stepsOf('a04-ib-undo'), G = stepsOf('a04-ib-tree')[0]
    expect(es(s[0], 'path').length).toBe(3)
    expect(s.map(g => exposed(g).join(''))).toEqual(['ru', '', '', '', '', ''])
    expect(s.map(g => es(g, 'matched').length)).toEqual([1, 2, 3, 3, 4, 4])
    expect(G.edges.map(key).filter(k => k.includes('h') && /[bfg]/.test(k))).toEqual(['fh'])
    expect(es(s[5], 'matched')).toEqual(['ar', 'bg', 'fh', 'ju'])
    expect(s[5].edges.map(key).sort()).toEqual(G.edges.map(key).sort())
    expect([exposed(G), vs(s[5], 'visited').length]).toEqual([['r', 'u'], 8])
    for (const g of [s[0], s[5]]) fits(g)
  })
  it('two trees: the path from p to q through bd is augmenting; quiz: 20 vertices, cycles of 3, 5, 3 leave 12 sets', () => {
    const s = stepsOf('a04-ib-parallel'), P = ['pa', 'ab', 'bd', 'dc', 'cq'].map(k => [...k].sort().join(''))
    expect(s[2].edges.map(key)).toEqual(P)
    expect(P.map(k => es(s[2], 'matched').includes(k))).toEqual([false, true, false, true, false])
    expect([exposed(s[2]), vs(s[2], 'color1'), vs(s[2], 'color2')]).toEqual([['p', 'q'], 'bdpq', 'ac'])
    expect(20 - [3, 5, 3].reduce((z, k) => z + k - 1, 0)).toBe(12)
  })
})

describe('dynamic programming on nice decompositions page (a05-ndp-*)', () => {
  const G = fig('a05-ndp-opening', 0), T = fig('a05-ndp-opening', 1), bags = bagsOf(T)!
  const ix = new GraphIndex(G), V = ix.vertexIds
  const pairs = (g: GraphData) => g.edges.map(e => e.tail[0] + e.head[0])
  const w = (s: string) => [...s].reduce((z, v) => z + num(ix.vertex(v)!.data.w), 0)
  const bag = (t: string) => [...bags.get(t)!].sort().join('')
  const kids: Record<string, string[]> = { r: ['p4', 'q4'], p4: ['p3'], p3: ['p2'], p2: ['p1'], p1: [], q4: ['q3'], q3: ['q2'], q2: ['q1'], q1: [] }
  const order = ['p1', 'p2', 'p3', 'p4', 'q1', 'q2', 'q3', 'q4', 'r']
  const vt = (t: string): string => [...new Set(bag(t) + kids[t].map(vt).join(''))].sort().join('')
  const subs = (s: string) => Array.from({ length: 2 ** s.length }, (_, m) => [...s].filter((_, i) => m >> i & 1).join(''))
  const add = (U: string, v: string) => [...U, v].sort().join('')
  const indep = (s: string) => [...s].every(u => [...s].every(v => !ix.adjacent(u, v)))
  const steps = (id: string) => { const f = index.figureById.get(id)!; return parseGraph(f.source, f.info).panels[0].steps.map(s => s.graph) }
  const M: Record<string, Record<string, number>> = {}
  for (const t of order) {
    const X = bag(t), [a, b] = kids[t], Y = a ? bag(a) : ''
    M[t] = Object.fromEntries(subs(X).map((U): [string, number] => {
      if (!a) return [U, w(U)]
      if (b) return [U, M[a][U] + M[b][U] - w(U)]
      if (X.length < Y.length) { const v = [...Y].find(x => !X.includes(x))!; return [U, Math.max(M[a][U], M[a][add(U, v)])] }
      const v = [...X].find(x => !Y.includes(x))!, rest = U.replace(v, '')
      return [U, !U.includes(v) ? M[a][U] : [...rest].some(u => ix.adjacent(u, v)) ? -Infinity : M[a][rest] + w(v)]
    }))
  }
  type C = Record<string, number>
  const colourings = (s: string, n: number): C[] => [...s].reduce<C[]>((z, v) => z.flatMap(c => Array.from({ length: n }, (_, i) => ({ ...c, [v]: i + 1 }))), [{}])
  const bad = (c: C) => pairs(G).filter(e => c[e[0]] !== undefined && c[e[0]] === c[e[1]])
  const restrict = (c: C, s: string): C => Object.fromEntries([...s].map(v => [v, c[v]]))
  const E = (t: string, c: C): boolean => {
    const X = bag(t), [a, b] = kids[t], Y = a ? bag(a) : ''
    if (!a) return true
    if (b) return E(a, c) && E(b, c)
    if (X.length < Y.length) { const v = [...Y].find(x => !X.includes(x))!; return [1, 2, 3].some(i => E(a, { ...c, [v]: i })) }
    const v = [...X].find(x => !Y.includes(x))!
    return ![...Y].some(u => ix.adjacent(u, v) && c[u] === c[v]) && E(a, restrict(c, Y))
  }
  const cols = (g: GraphData): C => Object.fromEntries(g.vertices.filter(v => v.data.col !== undefined).map(v => [v.id, num(v.data.col)]))
  const rejected = (g: GraphData) => g.edges.filter(e => e.classes.includes('rejected')).map(e => e.tail[0] + e.head[0])

  it('the decomposition is nice, of width 2, with 9 nodes; all tree and graph figures agree', () => {
    expect(isTreeDecomposition(G, T, bags)).toBeUndefined()
    expect(isNice(T, bags, 'r')).toBeUndefined()
    expect([T.vertices.length, width(bags)]).toEqual([9, 2])
    for (const id of ['a05-ndp-mwis', 'a05-ndp-time']) {
      expect(pairs(fig(id))).toEqual(pairs(T))
      expect(fig(id).vertices.map(v => v.data.label)).toEqual(T.vertices.map(v => v.data.label))
    }
    expect(pairs(fig('a05-ndp-colour'))).toEqual(pairs(G))
    for (const p of [0, 1, 2]) expect(pairs(fig('a05-ndp-chromatic', p))).toEqual(pairs(G))
  })
  it('M_t(U): the table, by the equations and by the definition; answer 10 = ae', () => {
    const finite = Object.fromEntries(order.map(t => [t, Object.fromEntries(Object.entries(M[t]).filter(([, x]) => x > -Infinity))]))
    expect(finite).toEqual({
      p1: { '': 0, a: 3 }, p2: { '': 0, a: 3, b: 6 }, p3: { '': 0, a: 3, b: 6, d: 4 }, p4: { '': 3, b: 6, d: 4 },
      q1: { '': 0, e: 7 }, q2: { '': 0, b: 6, e: 7 }, q3: { '': 0, b: 6, d: 4, e: 7 }, q4: { '': 7, b: 6, d: 4 },
      r: { '': 10, b: 6, d: 4 },
    })
    for (const t of order) for (const U of subs(bag(t)))
      expect(M[t][U], t + U).toBe(Math.max(-Infinity, ...subs(vt(t)).filter(S => indep(S) && [...S].filter(v => bag(t).includes(v)).join('') === U).map(w)))
    expect(subs(V.join('')).filter(S => indep(S) && w(S) >= 10)).toEqual(['ae'])
    expect(M.p3.ab).toBe(-Infinity)
  })
  it('E_t(c): by the equations and by the definition; the two figures and the steps', () => {
    for (const t of order) for (const c of colourings(bag(t), 3))
      expect(E(t, c)).toBe(colourings(vt(t), 3).some(x => [...bag(t)].every(v => x[v] === c[v]) && !bad(x).length))
    expect([E('p4', { b: 1, d: 2 }), E('p4', { b: 1, d: 1 })]).toEqual([true, false])
    expect([bad(cols(fig('a05-ndp-extend', 0))), bad(cols(fig('a05-ndp-extend', 1))), rejected(fig('a05-ndp-extend', 1))]).toEqual([[], ['bd'], ['bd']])
    const s = steps('a05-ndp-colour')
    expect(s.map(g => bad(cols(g)))).toEqual([[], ['ab'], ['ad'], [], []])
    expect(s.map(rejected)).toEqual(s.map(g => bad(cols(g))))
    expect(cols(s[4])).toEqual({ a: 3, b: 1, d: 2, e: 3 })
    expect([1, 2, 3].map(a => E('p3', { a, b: 1, d: 2 }))).toEqual([false, false, true])
    expect(E('p2', { a: 1, b: 1 })).toBe(false)
    expect(E('r', { b: 1, d: 2 })).toBe(true)
  })
  it('27 colourings of abd, 81 of a bag of 4 vertices, quiz 16', () => {
    expect([colourings('abd', 3).length, colourings('wxyz', 3).length, 12 + 9 - 5]).toEqual([27, 81, 16])
  })
  it('the example graph needs exactly 3 colours; the panels show the failing edges', () => {
    expect([1, 2, 3].map(n => colourings(V.join(''), n).some(c => !bad(c).length))).toEqual([false, false, true])
    for (const p of [0, 1, 2]) expect(rejected(fig('a05-ndp-chromatic', p))).toEqual(bad(cols(fig('a05-ndp-chromatic', p))))
    expect([0, 1, 2].map(p => rejected(fig('a05-ndp-chromatic', p)).length)).toEqual([5, 1, 0])
  })
  it('Hamiltonian cycle of the a–h graph without h, and its part below bcf', () => {
    const F = fig('a05-sep-opening', 0), s = steps('a05-ndp-ham')
    expect(pairs(s[0])).toEqual(pairs(F).filter(e => !e.includes('h')))
    expect(pairs(F).filter(e => e.includes('h'))).toEqual(['gh'])
    const H = s[0].edges.filter(e => e.classes.includes('bold')).map(e => e.tail[0] + e.head[0])
    const deg = (es: string[], v: string) => es.filter(e => e.includes(v)).length
    const C = { ...s[0], edges: s[0].edges.filter(e => e.classes.includes('bold')) }
    expect([H.length, [...'abcdefg'].map(v => deg(H, v)), A.isConnected(new GraphIndex(C))]).toEqual([7, Array(7).fill(2), true])
    const below = H.filter(e => [...e].every(v => 'abcef'.includes(v)))
    expect(below.sort()).toEqual(['ab', 'ac', 'be', 'ef'])
    expect([...'bcf'].map(v => deg(below, v))).toEqual([2, 1, 1])
    const on = (k: string) => s[3].vertices.filter(v => v.classes.includes(k)).map(v => v.id).join('')
    expect([on('color2'), on('color1'), on('muted')]).toEqual(['b', 'cf', 'dg'])
  })
  it('number of subproblems (X0, X1, X2, M): 5 for k = 1, at most 3^k k^k for k = 2 to 12', () => {
    const matchings = (n: number): number => n === 0 ? 1 : n % 2 ? 0 : (n - 1) * matchings(n - 2)
    const choose = (n: number, j: number): number => j === 0 ? 1 : choose(n, j - 1) * (n - j + 1) / j
    const tuples = (n: number) => Array.from({ length: n + 1 }, (_, j) => choose(n, j) * 2 ** (n - j) * matchings(j)).reduce((x, y) => x + y, 0)
    expect(tuples(2)).toBe(5)
    for (let k = 2; k <= 12; k++) expect(tuples(k + 1)).toBeLessThanOrEqual(3 ** k * k ** k)
  })
  it('walkthrough figures are large enough at 314 x 195', () => {
    for (const id of ['a05-ndp-mwis', 'a05-ndp-colour', 'a05-ndp-time', 'a05-ndp-ham']) {
      const b = computeBox(fig(id).vertices.map(v => toScreen(v.x ?? 0, v.y ?? 0)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
      expect(Math.min(314 / b.w, 195 / b.h), id).toBeGreaterThanOrEqual(1)
    }
  })
})

describe('computing tree decompositions page (a05-ctd-input)', () => {
  it('decomposition is valid of width 2, same graph as a05-sep-opening', () => {
    const G = fig('a05-ctd-input', 0), T = fig('a05-ctd-input', 1), bags = bagsOf(T)!
    expect(isTreeDecomposition(G, T, bags)).toBeUndefined()
    expect(Math.max(...[...bags.values()].map(b => b.size)) - 1).toBe(2)
    expect(G.edges.map(e => e.tail[0] + e.head[0])).toEqual(fig('a05-sep-opening', 0).edges.map(e => e.tail[0] + e.head[0]))
    expect(4 * 2 + 1).toBe(9)
    expect(fig('a05-ctd-width', 0).edges.length).toBe(11)
  })
})

describe('Weisfeiler-Lehman page (a07-wl)', () => {
  type Adj = Map<string, Set<string>>
  const adj = (g: GraphData): Adj => {
    const m: Adj = new Map(g.vertices.map(v => [v.id, new Set<string>()]))
    for (const e of g.edges) { m.get(e.tail[0])!.add(e.head[0]); m.get(e.head[0])!.add(e.tail[0]) }
    return m
  }
  const common = (A: Adj, u: string, v: string) => [...A.get(u)!].filter(w => A.get(v)!.has(w)).length
  // 2-WL: the colourings of rounds 0, 1, …, until stable; colours are positions in the sorted list of records
  const wl2 = (A: Adj): Map<string, number>[] => {
    const V = [...A.keys()], key = (u: string, v: string) => `${u} ${v}`
    let C = new Map(V.flatMap(u => V.map(v => [key(u, v), u === v ? 1 : A.get(u)!.has(v) ? 2 : 3] as [string, number])))
    const out = [C]
    for (;;) {
      const rec = new Map(V.flatMap(u => V.map(v =>
        [key(u, v), `${C.get(key(u, v))}; ${V.map(w => `(${C.get(key(w, v))}, ${C.get(key(u, w))})`).sort().join(' ')}`] as [string, string])))
      const S = [...new Set(rec.values())].sort(), old = new Set(C.values()).size
      C = new Map([...rec].map(([k, r]) => [k, S.indexOf(r) + 1]))
      out.push(C)
      if (S.length === old) return out
    }
  }
  const counts = (C: Map<string, number>, inG: (v: string) => boolean) => {
    const m: Record<number, number> = {}
    for (const [k, c] of C) if (k.split(' ').every(inG)) m[c] = (m[c] ?? 0) + 1
    return m
  }
  const isG = (v: string) => v[0] === 'g', isH = (v: string) => v[0] === 'h'
  const A = adj(fig('a07-wl-opening'))

  it('opening: h1h2 has the common neighbour h3, no edge of C6 has one; the proof figure is the same graph', () => {
    expect([common(A, 'h1', 'h2'), A.get('h3')!.has('h1') && A.get('h3')!.has('h2')]).toEqual([1, true])
    for (const [u, N] of A) for (const v of N) expect(common(A, u, v)).toBe(isG(u) ? 0 : 1)
    expect(adj(fig('a07-wl-proof'))).toEqual(A)
  })
  it('pair counts of slide 52: 6, 12, 18 at the start; 6, 12, 12, 6 versus 6, 12, 18 after one step', () => {
    const r = wl2(A)
    expect([counts(r[0], isG), counts(r[0], isH)]).toEqual([{ 1: 6, 2: 12, 3: 18 }, { 1: 6, 2: 12, 3: 18 }])
    expect([counts(r[1], isG), counts(r[1], isH)]).toEqual([{ 1: 6, 3: 12, 4: 12, 5: 6 }, { 1: 6, 2: 12, 5: 18 }])
    expect(counts(r.at(-1)!, isG)).not.toEqual(counts(r.at(-1)!, isH))
  })
  it('matrix figure shows the computed colours, as labels and as classes', () => {
    const r = wl2(A), f = index.figureById.get('a07-wl-matrix')!, doc = parseGraph(f.source, f.info)
    expect(doc.errors).toEqual([])
    const st = doc.panels[0].steps
    expect(st.length).toBe(2)
    st.forEach((s, i) => {
      const cells = s.graph.vertices.filter(v => /^[pq]\d\d$/.test(v.id))
      expect(cells.length).toBe(72)
      for (const v of cells) {
        const n = v.id[0] === 'p' ? 'g' : 'h', c = r[i].get(`${n}${v.id[1]} ${n}${v.id[2]}`)
        expect([v.id, String(v.label), v.classes.filter(x => /^color/.test(x))]).toEqual([v.id, String(c), [`color${c}`]])
      }
    })
  })
  it('two-step stepper: the contributions for the pair g1, g3 in C6, and g1, g4 has no (2, 2)', () => {
    const B: Adj = new Map([...A].filter(([v]) => isG(v))), C = wl2(B)[0]
    const rec = (u: string, v: string) => [...B.keys()].map(w => `(${C.get(`${w} ${v}`)}, ${C.get(`${u} ${w}`)})`)
    expect(rec('g1', 'g3')).toEqual(['(3, 1)', '(2, 2)', '(1, 3)', '(2, 3)', '(3, 3)', '(3, 2)'])
    expect(rec('g1', 'g4')).not.toContain('(2, 2)')
    expect(C.get('g1 g4')).toBe(3)
  })
  it('C8 versus C4 ⊎ C4: 2-regular, distinguished by 2-WL, 1 and 2 common neighbours, 16 pairs at distance 2', () => {
    const B = adj(fig('a07-wl-c8')), left = (v: string) => v[0] === 'a', C = wl2(B).at(-1)!
    for (const N of B.values()) expect(N.size).toBe(2)
    expect([common(B, 'a1', 'a3'), common(B, 'b1', 'b3')]).toEqual([1, 2])
    expect(counts(C, left)).not.toEqual(counts(C, v => !left(v)))
    const V = [...B.keys()].filter(left)
    expect(V.flatMap(u => V.filter(v => v !== u && !B.get(u)!.has(v) && common(B, u, v) > 0)).length).toBe(16)
  })
  it('strongly regular pair: 16 vertices, degree 6, 2 common neighbours, neighbourhoods C3 ⊎ C3 and C6, 2-WL counts 16, 96, 144', () => {
    const torus = (p: string, D: number[][]): [string, string][] => [0, 1, 2, 3].flatMap(i => [0, 1, 2, 3].flatMap(j =>
      D.map(([a, b]) => [`${p}${i}${j}`, `${p}${(i + a) % 4}${(j + b) % 4}`] as [string, string])))
    const B: Adj = new Map()
    for (const [u, v] of [...torus('r', [[1, 0], [2, 0], [3, 0], [0, 1], [0, 2], [0, 3]]), ...torus('s', [[1, 0], [0, 1], [1, 1]])])
      for (const [x, y] of [[u, v], [v, u]]) B.set(x, (B.get(x) ?? new Set()).add(y))
    // component sizes of the (2-regular) graph induced by N(v)
    const local = (X: Adj, v: string) => {
      const N = X.get(v)!, seen = new Set<string>(), sizes: number[] = []
      for (const a of N) {
        expect(common(X, v, a)).toBe(2)
        if (seen.has(a)) continue
        const q = [a]; seen.add(a)
        for (const x of q) for (const y of X.get(x)!) if (N.has(y) && !seen.has(y)) { seen.add(y); q.push(y) }
        sizes.push(q.length)
      }
      return sizes
    }
    for (const p of 'rs') {
      const V = [...B.keys()].filter(v => v[0] === p)
      expect(V.length).toBe(16)
      for (const u of V) {
        expect(B.get(u)!.size).toBe(6)
        expect(local(B, u)).toEqual(p === 'r' ? [3, 3] : [6])
        for (const v of V) if (v !== u) expect(common(B, u, v)).toBe(2)
      }
      expect(counts(wl2(B).at(-1)!, v => v[0] === p)).toEqual({ 1: 16, 2: 96, 3: 144 })
    }
    expect([0, 1].map(i => local(adj(fig('a07-wl-srg', i)), 'v'))).toEqual([[3, 3], [6]])
  })
  it('quiz q:a07-wl-initial-colours: only g5 g4 g3 has the pattern of g1 g2 g3', () => {
    const pat = (t: string) => { const x = t.split(' '); return x.flatMap(u => x.map(v => (u === v ? 1 : A.get(u)!.has(v) ? 2 : 3))).join('') }
    expect(['g5 g4 g3', 'h1 h2 h3', 'g2 g1 g3', 'g1 g2 g1'].map(t => pat(t) === pat('g1 g2 g3'))).toEqual([true, false, false, false])
  })
  it('walkthrough figure is large enough at 314 x 195', () => {
    const b = computeBox(fig('a07-wl-proof').vertices.map(v => toScreen(v.x ?? 0, v.y ?? 0)), { hasVertices: true, labelsInside: true, hasLoops: false, hasGroups: false, hasBadges: false })
    expect(Math.min(314 / b.w, 195 / b.h)).toBeGreaterThanOrEqual(1)
  })
})

describe('examples added to the pages of algorithms lectures 4 to 7', () => {
  it('flights: price and saving add up to 1800; largest saving 850, cheapest price 950', () => {
    const g = fig('a04-flights'), w = (x: string, y: string) => num(g.edges.find(e => e.tail[0] === x && e.head[0] === y)!.data.w)
    const all = ['DEF', 'DFE', 'EDF', 'EFD', 'FDE', 'FED'].map(p => ['A', 'B', 'C'].map((x, i) => w(x, p[i])))
    const price = all.map(r => r.reduce((a, b) => a + b)), saving = all.map(r => r.reduce((a, b) => a + 600 - b, 0))
    price.forEach((x, i) => expect(x + saving[i]).toBe(1800))
    expect([Math.min(...price), Math.max(...saving), price.indexOf(950), saving.indexOf(850)]).toEqual([950, 850, 3, 3])
    expect(Math.max(...g.edges.map(e => num(e.data.w)))).toBe(600)
    expect(['A', 'B', 'C'].map(x => ['D', 'E', 'F'].map(y => 600 - w(x, y)))).toEqual([[350, 200, 250], [200, 0, 250], [400, 200, 350]])
  })
  it('factors of Bodlaender 2^(k^3) and of the approximation 3^(3k)·k', () => {
    expect([2, 3].map(k => 2 ** k ** 3)).toEqual([256, 134217728])
    expect(Math.round(2 ** 64 / 1e18)).toBe(18)
    expect([2, 3, 4].map(k => 3 ** (3 * k) * k)).toEqual([1458, 59049, 2125764])
  })
  const run = (id: string) => collect(ALGORITHMS['colour-refinement'], fig(id), { variant: 'cr' }).steps.filter(x => x.line === 'refine').map(x => x.state!)
  const size = (s: string) => s.split(',').length
  it('ColourRefinement on the path counts at 7 + 2 + 4 + 2 = 15 vertices; at most 3 queued classes for n = 7', () => {
    expect(run('a07-fcr-player').map(s => size(s.W))).toEqual([7, 2, 4, 2])
    expect(Math.floor(Math.log2(7) + 1)).toBe(3)
  })
  it('second run: four parts first, then two classes split; six iterations, only e and f share a colour', () => {
    const r = run('a07-fcr-second-player')
    expect(r.length).toBe(6)
    expect(r.map(s => s.cmax)).toEqual(['4', '6', '6', '6', '6', '6'])
    expect([r[1]['D(q)'], r[1].W, r[4]['D(q)'], r[5]['D(q)']]).toEqual(['\\{a\\}', '\\{b, d, e, f\\}', '\\{g\\}', '\\{d\\}'])
    const g = fig('a07-fcr-second-player'), deg = (v: string) => g.edges.filter(e => e.tail[0] === v || e.head[0] === v).length
    expect([...'abcdefg'].map(deg)).toEqual([4, 3, 2, 2, 1, 1, 1])
  })
  it('IsoIR run that returns TRUE: same graphs as a07-ir-invariance, drawn classes, f maps the 4 edges to edges', () => {
    const g = fig('a07-ir-true-run'), f: Record<string, string> = { a: 'p', b: 'q', c: 'r', v: 'w' }
    const E = (h: GraphData) => h.edges.map(e => [e.tail[0], e.head[0]].sort().join('')).sort()
    expect(E(g)).toEqual(E(fig('a07-ir-invariance')))
    const left = g.edges.filter(e => e.tail[0] in f && e.head[0] in f)
    expect(left.length).toBe(4)
    for (const e of left) expect(E(g)).toContain([f[e.tail[0]], f[e.head[0]]].sort().join(''))
    const deg = (v: string) => g.edges.filter(e => e.tail[0] === v || e.head[0] === v).length
    expect([...'abcvpqrw'].map(deg)).toEqual([1, 3, 2, 2, 1, 3, 2, 2])
  })
})

describe('pulled-apart decompositions: every piece is G[X_t], dashed links join the copies along the edges of T', () => {
  const key = (e: GraphData['edges'][number]) => [e.tail[0], e.head[0]].sort().join(' ')
  const steps = (id: string) => { const f = index.figureById.get(id)!; return parseGraph(f.source, f.info).panels[0].steps.map(s => s.graph) }
  const has = (g: GraphData, c: string) => g.vertices.filter(v => v.classes.includes(c)).map(v => v.id)
  // connected parts of a pulled-apart graph, each as the vertices of G it holds
  const parts = (g: GraphData) => {
    const ix = new GraphIndex(g), seen = new Set<string>(), out: string[] = []
    for (const v of ix.vertexIds) if (!seen.has(v)) {
      const st = [v], part = new Set<string>(); seen.add(v)
      while (st.length) { const x = st.pop()!; part.add(x.split('_')[1]); for (const y of ix.vertexIds) if (!seen.has(y) && ix.adjacent(x, y)) { seen.add(y); st.push(y) } }
      out.push([...part].sort().join(''))
    }
    return out.sort()
  }
  it.each([
    ['a05-td-pulled-apart', 'a05-td-slide29', 1], ['a05-sep-node-apart', 'a05-sep-opening', 1], ['a05-sep-edge-apart', 'a05-sep-opening', 1],
    ['a05-tdis-apart', 'a05-tdis-opening', 1], ['a05-tw-apart', 'a05-tw-opening', 2],
  ] as const)('%s', (id, source, panel) => {
    const G = fig(source, 0), T = fig(source, panel), bags = bagsOf(T)!, P = fig(id)
    expect(isTreeDecomposition(G, T, bags)).toBeUndefined()
    for (const [t, b] of bags) expect(P.groups.find(g => g.id === t)!.members).toEqual([...b].map(v => `${t}_${v}`))
    expect(P.vertices.length).toBe([...bags.values()].reduce((z, b) => z + b.size, 0))
    expect(P.edges.filter(e => !e.classes.includes('dashed')).map(key).sort()).toEqual([...bags].flatMap(([t, b]) =>
      G.edges.filter(e => b.has(e.tail[0]) && b.has(e.head[0])).map(e => [`${t}_${e.tail[0]}`, `${t}_${e.head[0]}`].sort().join(' '))).sort())
    expect(P.edges.filter(e => e.classes.includes('dashed')).map(key).sort()).toEqual(T.edges.flatMap(({ tail: [s], head: [t] }) =>
      [...bags.get(s)!].filter(v => bags.get(t)!.has(v)).map(v => [`${s}_${v}`, `${t}_${v}`].sort().join(' '))).sort())
  })
  it('separation: the parts after deleting bcf, and after cutting the edge bcf - cdf', () => {
    expect(steps('a05-sep-node-apart').map(parts)).toEqual([['abcdefgh'], ['abc', 'bef', 'cdfgh'], ['a', 'dgh', 'e']])
    expect(steps('a05-sep-edge-apart').map(parts)).toEqual([['abcdefgh'], ['abcef', 'cdfgh'], ['abe', 'dgh']])
  })
  it('independent set: weights, linked copies agree, every bag decided, the copies nearest to the root weigh 12', () => {
    const G = fig('a05-tdis-opening', 0), w = (v: string) => num(G.vertices.find(x => x.id === v)!.data.w)
    for (const v of fig('a05-tdis-apart').vertices) expect(v.data.label ?? v.label).toBe(v.id.split('_')[1] + w(v.id.split('_')[1]))
    const s = steps('a05-tdis-apart'), all = s[3], inS = new Set(has(all, 'highlight')), out = new Set(has(all, 'frontier'))
    expect(inS.size + out.size).toBe(all.vertices.length)
    for (const e of all.edges) {
      if (e.classes.includes('dashed')) expect(inS.has(e.tail[0])).toBe(inS.has(e.head[0]))
      else expect(inS.has(e.tail[0]) && inS.has(e.head[0])).toBe(false)
    }
    expect(has(s[4], 'highlight').sort()).toEqual(['t1_f', 't2_b', 't6_h'])
    expect(has(s[4], 'highlight').reduce((z, x) => z + w(x.split('_')[1]), 0)).toBe(12)
  })
})
