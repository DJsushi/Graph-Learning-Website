// Independent sets on trees and forests (MA015 lecture 5, slides 6–11).
import { GraphIndex, num, type GraphData, type Id } from '../model'
import { isAcyclic } from '../analysis'
import { parseLayout } from '../layout'
import { Recorder, fmt, vname, type AlgorithmDef } from './types'

const setText = (g: GraphData, S: Iterable<Id>) => {
  const a = [...S].map(v => vname(g, v))
  return a.length ? `\\{${a.join(',\\ ')}\\}` : '\\emptyset'
}

export const forestIndependentSet: AlgorithmDef = {
  id: 'forest-independent-set',
  name: 'Maximum independent set in a forest',
  labels: ['init', 'add', 'return'],
  *run(g) {
    const ix = new GraphIndex(g)
    if (!isAcyclic(ix)) throw new Error('forest-independent-set: the graph is not a forest')
    const R = new Recorder()
    const alive = new Set(ix.vertexIds)
    const S: Id[] = []
    const state = () => ({ S: setText(g, S) })
    yield R.snap('Start with $S = \\emptyset$ and the whole forest $F$.', { line: 'init', state: state() })
    while (alive.size) {
      const deg = (v: Id) => ix.neighbors(v).filter(w => alive.has(w)).length
      // an isolated vertex counts as a leaf without a parent
      const v = ix.vertexIds.find(x => alive.has(x) && deg(x) <= 1)!
      const u = ix.neighbors(v).find(w => alive.has(w))
      S.push(v)
      R.clearClass('current')
      R.addV(v, 'highlight', 'current')
      for (const x of u === undefined ? [v] : [v, u]) {
        alive.delete(x)
        if (x !== v) R.addV(x, 'muted')
        for (const e of ix.incident(x)) R.addE(e.id, 'muted')
      }
      yield R.snap(u === undefined
        ? `$${vname(g, v)}$ is isolated in $F$: add it to $S$ and delete it.`
        : `$${vname(g, v)}$ is a leaf with parent $${vname(g, u)}$: add $${vname(g, v)}$ to $S$, delete both from $F$.`,
      { line: 'add', state: state(), action: { kind: 'vertex', id: v } })
    }
    R.clearClass('current')
    yield R.snap(`$F$ is empty. $S$ is a maximum independent set of size $${S.length}$.`, { line: 'return', state: state() })
    return { set: S }
  },
}

/** Children lists and a post-order of a forest, rooted at `root` (if given) and then at the first unseen vertex. */
function rooted(ix: GraphIndex, root?: Id) {
  const children = new Map<Id, Id[]>(), order: Id[] = [], roots: Id[] = []
  const seen = new Set<Id>()
  const visit = (u: Id) => {
    seen.add(u)
    const cs = ix.neighbors(u).filter(w => !seen.has(w))
    cs.forEach(w => seen.add(w))
    children.set(u, cs)
    cs.forEach(visit)
    order.push(u)
  }
  for (const r of root && ix.hasVertex(root) ? [root, ...ix.vertexIds] : ix.vertexIds) if (!seen.has(r)) { roots.push(r); visit(r) }
  return { children, order, roots }
}

/** OPT_in / OPT_out per vertex and one maximum-weight independent set of a forest (weights from `w`, default 1). */
export function forestMwis(g: GraphData, root?: Id) {
  const ix = new GraphIndex(g)
  const w = (v: Id) => num(ix.vertex(v)!.data.w, 1)
  const { children, order, roots } = rooted(ix, root)
  const Min = new Map<Id, number>(), Mout = new Map<Id, number>()
  for (const u of order) {
    const cs = children.get(u)!
    Min.set(u, w(u) + cs.reduce((z, v) => z + Mout.get(v)!, 0))
    Mout.set(u, cs.reduce((z, v) => z + Math.max(Min.get(v)!, Mout.get(v)!), 0))
  }
  const set: Id[] = []
  const pick = (u: Id, parentIn: boolean) => {
    const inS = !parentIn && Min.get(u)! >= Mout.get(u)!
    if (inS) set.push(u)
    children.get(u)!.forEach(v => pick(v, inS))
  }
  roots.forEach(r => pick(r, false))
  const value = roots.reduce((z, r) => z + Math.max(Min.get(r)!, Mout.get(r)!), 0)
  return { value, set, Min, Mout, order, roots, children }
}

/** Maximum weight of an independent set (vertex weights `w`, default 1): DP on forests, branching otherwise. */
export function maxWeightIndependentSetValue(g: GraphData): number {
  const ix = new GraphIndex(g)
  if (isAcyclic(ix)) return forestMwis(g).value
  if (ix.n > 20) throw new Error('maximum-weight independent set: more than 20 vertices and not a forest')
  const w = (v: Id) => num(ix.vertex(v)!.data.w, 1)
  const best = (left: Id[]): number => {
    if (!left.length) return 0
    const [v, ...rest] = left
    const skip = best(rest)
    if (ix.adjacent(v, v)) return skip
    return Math.max(skip, w(v) + best(rest.filter(x => !ix.adjacent(v, x))))
  }
  return best(ix.vertexIds)
}

export const treeMwis: AlgorithmDef = {
  id: 'tree-mwis',
  name: 'Maximum-weight independent set in a tree',
  labels: ['leaf', 'inner', 'return'],
  params: ['root'],
  *run(g, params) {
    const ix = new GraphIndex(g)
    if (!isAcyclic(ix)) throw new Error('tree-mwis: the graph is not a forest')
    const root = params.root ?? parseLayout(g.meta.layout).opts.root ?? g.meta.treeRoot
    const r = forestMwis(g, root)
    const R = new Recorder()
    const badge = (u: Id) => `$\\mathrm{in}\\ ${fmt(r.Min.get(u)!)},\\ \\mathrm{out}\\ ${fmt(r.Mout.get(u)!)}$`
    for (const u of r.order) {
      const cs = r.children.get(u)!
      R.clearClass('current')
      R.addV(u, 'current')
      R.badge(u, badge(u))
      const w = fmt(num(ix.vertex(u)!.data.w, 1))
      const state = { [`M_{\\mathrm{in}}[${vname(g, u)}]`]: fmt(r.Min.get(u)!), [`M_{\\mathrm{out}}[${vname(g, u)}]`]: fmt(r.Mout.get(u)!) }
      if (!cs.length) yield R.snap(`$${vname(g, u)}$ is a leaf: $M_{\\mathrm{in}} = w = ${w}$, $M_{\\mathrm{out}} = 0$.`, { line: 'leaf', state, action: { kind: 'vertex', id: u } })
      else yield R.snap(`$${vname(g, u)}$: $M_{\\mathrm{in}} = ${w}$ plus $M_{\\mathrm{out}}$ of its children $= ${fmt(r.Min.get(u)!)}$; $M_{\\mathrm{out}}$ = sum of the better values of its children $= ${fmt(r.Mout.get(u)!)}$.`, { line: 'inner', state, action: { kind: 'vertex', id: u } })
      R.delV(u, 'current')
      R.addV(u, 'done')
    }
    R.clearClass('done')
    for (const v of r.set) R.addV(v, 'highlight')
    yield R.snap(`The answer is $\\max(M_{\\mathrm{in}}[r], M_{\\mathrm{out}}[r]) = ${fmt(r.value)}$; highlighted: an independent set of this weight.`, { line: 'return', state: { S: setText(g, r.set), 'w(S)': fmt(r.value) } })
    return { value: r.value, set: r.set }
  },
}
