// DFS (F19) and the actions that `task: simulate` asks the reader to reproduce (C15).
import { describe, expect, it } from 'vitest'
import { ALGORITHMS, collect, type Step } from '../src/algorithms'
import { parseGraph } from '../src/dsl/parser'
import type { GraphData } from '../src/model'

const parse = (src: string): GraphData => {
  const doc = parseGraph(src)
  expect(doc.errors).toEqual([])
  return doc.panels[0].graph
}
const actions = (steps: Step[]) => steps.filter(s => s.action).map(s => s.action!)
const edgeId = (g: GraphData, a: string, b: string) => g.edges.find(e => e.tail[0] === a && e.head[0] === b)!.id

describe('dfs', () => {
  it('directed: discovery/finish times and all four edge kinds', () => {
    // a->b->c, a->c forward, c->a back, d->c cross; d is reached by the restart
    const g = parse('type: directed\na -> b; b -> c; a -> c; c -> a; d -> c')
    const { steps, result } = collect(ALGORITHMS.dfs, g, { source: 'a' })
    const r = result as { disc: Map<string, number>; fin: Map<string, number>; kind: Map<string, string> }
    expect([...r.disc]).toEqual([['a', 1], ['b', 2], ['c', 3], ['d', 7]])
    expect([...r.fin]).toEqual([['c', 4], ['b', 5], ['a', 6], ['d', 8]])
    expect(r.kind.get(edgeId(g, 'a', 'b'))).toBe('tree')
    expect(r.kind.get(edgeId(g, 'b', 'c'))).toBe('tree')
    expect(r.kind.get(edgeId(g, 'c', 'a'))).toBe('back')
    expect(r.kind.get(edgeId(g, 'a', 'c'))).toBe('forward')
    expect(r.kind.get(edgeId(g, 'd', 'c'))).toBe('cross')
    for (const s of steps.slice(0, -1)) expect(ALGORITHMS.dfs.labels).toContain(s.line)
    expect(actions(steps).map(a => a.id)).toEqual(['a', 'b', 'c', 'd'])
    expect(steps.at(-1)!.overlay.vertexBadges).toEqual({ a: '1/6', b: '2/5', c: '3/4', d: '7/8' })
  })

  it('undirected: only tree and back edges, each classified once', () => {
    const g = parse('a -- b; b -- c; c -- a; c -- d')
    const r = collect(ALGORITHMS.dfs, g, {}).result as { kind: Map<string, string> }
    expect([...r.kind.values()].sort()).toEqual(['back', 'tree', 'tree', 'tree'])
  })
})

describe('simulate actions', () => {
  const NET = 'type: directed\ns -> a [c=3]; s -> b [c=2]; a -> b [c=1]; a -> t [c=2]; b -> t [c=3]'

  for (const algo of ['ford-fulkerson', 'edmonds-karp']) {
    it(`${algo}: one action per augmentation, the edges of the augmenting path`, () => {
      const g = parse(NET)
      const { steps, result } = collect(ALGORITHMS[algo], g, {})
      const acts = actions(steps)
      expect(acts.length).toBe(steps.filter(s => s.line === 'augment').length)
      for (const a of acts) {
        expect(a.kind).toBe('edge')
        const ids = a.ids!
        expect(ids[0]).toBe(g.edges.find(e => e.tail[0] === 's' && ids.includes(e.id))!.id)
      }
      expect((result as { value: number }).value).toBe(5)
    })
  }

  it('edmonds-karp picks the shortest paths first', () => {
    const g = parse(NET)
    const acts = actions(collect(ALGORITHMS['edmonds-karp'], g, {}).steps).map(a => a.ids!.length)
    expect(acts).toEqual([2, 2, 3])
  })

  it('stoer-wagner: each action is a vertex of the graph shown at that step', () => {
    const g = parse('a -- b [c=2]; b -- c [c=3]; c -- d [c=4]; d -- a [c=1]; a -- c [c=2]')
    const steps = collect(ALGORITHMS['stoer-wagner'], g, { start: 'a' }).steps
    const acts = steps.filter(s => s.action)
    expect(acts.length).toBe(3 + 2 + 1)
    for (const s of acts) expect(s.graph!.vertices.map(v => v.id)).toContain(s.action!.id)
  })

  it('hungarian: an edge per extend, augment and improve step', () => {
    const g = parse('a1 -- b1 [w=3]; a1 -- b2 [w=1]; a2 -- b1 [w=2]; a2 -- b2 [w=2]')
    const { steps, result } = collect(ALGORITHMS.hungarian, g, {})
    const acting = steps.filter(s => ['extend', 'augment', 'improve'].includes(s.line!))
    expect(acting.length).toBeGreaterThan(0)
    expect(actions(steps)).toEqual(acting.map(s => s.action))
    for (const a of actions(steps)) expect(g.edges.map(e => e.id)).toContain(a.id)
    expect((result as { weight: number }).weight).toBe(5)
  })
})
