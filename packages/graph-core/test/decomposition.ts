// Test-only checks of tree decompositions (MA015 lecture 5, slides 32–34 and 43).
import { GraphIndex, ends, type GraphData, type Id } from '../src/model'
import * as A from '../src/analysis'

export type Bags = Map<Id, Set<Id>>

/** Bags from the `bag` attribute of the nodes of T (`bag="a b c"`); undefined if some node has none. */
export function bagsOf(T: GraphData): Bags | undefined {
  if (!T.vertices.length || T.vertices.some(t => t.data.bag === undefined)) return undefined
  return new Map(T.vertices.map(t => [t.id, new Set(String(t.data.bag).split(/[\s,]+/).filter(Boolean))]))
}

export const width = (bags: Bags) => Math.max(...[...bags.values()].map(b => b.size)) - 1

/** undefined if (T, bags) is a tree decomposition of G, else the first violated condition. */
export function isTreeDecomposition(G: GraphData, T: GraphData, bags: Bags): string | undefined {
  const tx = new GraphIndex(T)
  if (!A.isConnected(tx) || !A.isAcyclic(tx)) return 'T is not a tree'
  for (const [t, b] of bags) for (const v of b) if (!G.vertices.some(x => x.id === v)) return `bag of ${t} has ${v}, not a vertex of G`
  for (const v of G.vertices) {
    const nodes = tx.vertexIds.filter(t => bags.get(t)!.has(v.id))
    if (!nodes.length) return `node coverage: ${v.id} is in no bag`
    // tree property: the nodes whose bags contain v induce a connected subtree
    const seen = new Set([nodes[0]]), st = [nodes[0]]
    while (st.length) for (const w of tx.neighbors(st.pop()!)) if (!seen.has(w) && bags.get(w)!.has(v.id)) { seen.add(w); st.push(w) }
    if (seen.size !== nodes.length) return `tree property: the nodes containing ${v.id} are not connected`
  }
  for (const e of G.edges) {
    const [u, v] = ends(e)
    if (![...bags.values()].some(b => b.has(u) && b.has(v))) return `edge coverage: no bag contains ${u}${v}`
  }
  return undefined
}

/** undefined if the decomposition rooted at `root` is nice (slide 43), else the first offending node. */
export function isNice(T: GraphData, bags: Bags, root: Id): string | undefined {
  const tx = new GraphIndex(T)
  const sub = (a: Set<Id>, b: Set<Id>) => [...a].every(x => b.has(x))
  const seen = new Set([root]), st = [root]
  while (st.length) {
    const t = st.pop()!
    const cs = tx.neighbors(t).filter(c => !seen.has(c))
    cs.forEach(c => { seen.add(c); st.push(c) })
    const X = bags.get(t)!, Y = cs.map(c => bags.get(c)!)
    const ok = cs.length === 0 ? X.size === 1
      : cs.length === 1 ? Math.abs(X.size - Y[0].size) === 1 && (sub(X, Y[0]) || sub(Y[0], X))
      : cs.length === 2 && Y.every(b => b.size === X.size && sub(b, X))
    if (!ok) return `node ${t} is not a leaf, introduce, forget or join node`
  }
  return undefined
}
