// Perfect and maximum-weight matchings, following the MA015 slides (algorithms/04): PERFECTBIPARTITE,
// PERFECTBLOSSOM and HUNGARIAN, built from M-alternating trees with EXTEND, AUGMENT and CONTRACT.
import { GraphIndex, emptyGraph, num, type GraphData, type Id } from '../model'
import { bipartition } from '../analysis'
import { Recorder, fmt, vname, type AlgorithmDef, type Step } from './types'

/** Current graph: vertex ids and edge id -> current ends (loops dropped, arcs read as edges). */
interface Cur { V: Id[]; E: Map<Id, [Id, Id]> }

function initial(g: GraphData): Cur {
  const E = new Map<Id, [Id, Id]>()
  for (const e of g.edges) if (!e.hyper && e.tail[0] !== e.head[0]) E.set(e.id, [e.tail[0], e.head[0]])
  return { V: g.vertices.map(v => v.id), E }
}
const otherEnd = (c: Cur, e: Id, x: Id) => { const [a, b] = c.E.get(e)!; return a === x ? b : a }
function mate(c: Cur, M: Set<Id>, x: Id): Id | undefined {
  for (const e of M) { const [a, b] = c.E.get(e)!; if (a === x || b === x) return e }
}
const exposed = (c: Cur, M: Set<Id>) => c.V.filter(x => mate(c, M, x) === undefined)

/** M-alternating tree T with root r (04 p14): A(T) odd, B(T) even distance from r. */
class AltTree {
  parent = new Map<Id, { v: Id; e: Id }>()
  A = new Set<Id>()
  B: Set<Id>
  constructor(public r: Id) { this.B = new Set([r]) }
  has(x: Id) { return this.A.has(x) || this.B.has(x) }
  /** x, its parent, …, r */
  up(x: Id): Id[] { const vs = [x]; for (let p = this.parent.get(x); p; p = this.parent.get(p.v)) vs.push(p.v); return vs }
  edgesUp(x: Id): Id[] { return this.up(x).slice(0, -1).map(y => this.parent.get(y)!.e) }
}

/** EXTEND(vw): z with wz ∈ M; T ← T ∪ {vw, wz}; A(T) ∪= {w}, B(T) ∪= {z}. Returns z. */
function extend(c: Cur, M: Set<Id>, T: AltTree, v: Id, w: Id, e: Id): Id {
  const f = mate(c, M, w)!, z = otherEnd(c, f, w)
  T.parent.set(w, { v, e }); T.parent.set(z, { v: w, e: f })
  T.A.add(w); T.B.add(z)
  return z
}

/** AUGMENT(vw): P ← path r..v in T plus vw; M ← M △ E(P). Returns E(P). */
function augment(M: Set<Id>, T: AltTree, v: Id, e: Id): Id[] {
  const P = [...T.edgesUp(v).reverse(), e]
  for (const f of P) if (M.has(f)) M.delete(f); else M.add(f)
  return P
}

/** First edge vw (B(T) in insertion order, then edge order) with v ∈ B(T) and ok(w, e). */
function find(c: Cur, T: AltTree, ok: (w: Id, e: Id) => boolean): { v: Id; w: Id; e: Id } | undefined {
  for (const v of T.B) for (const [e, [a, b]] of c.E) {
    if (a !== v && b !== v) continue
    const w = a === v ? b : a
    if (ok(w, e)) return { v, w, e }
  }
}

const setStr = (xs: string[]) => (xs.length ? `\\{${xs.join(', ')}\\}` : '\\emptyset')

/** Base overlay: M (matched), tree edges outside M (tree, dashed), B(T) colour 1, A(T) colour 2. */
function draw(M: Set<Id>, T: AltTree | undefined): Recorder {
  const R = new Recorder()
  for (const e of M) R.addE(e, 'matched')
  if (T) {
    for (const { e } of T.parent.values()) if (!M.has(e)) R.addE(e, 'tree', 'dashed')
    for (const x of T.B) R.addV(x, 'color1')
    for (const x of T.A) R.addV(x, 'color2')
  }
  return R
}

function stateOf(M: Set<Id>, T: AltTree | undefined, en: (e: Id) => string, nm: (x: Id) => string): Record<string, string> {
  const s: Record<string, string> = { M: setStr([...M].map(en)) }
  if (T) { s.r = nm(T.r); s['A(T)'] = setStr([...T.A].map(nm)); s['B(T)'] = setStr([...T.B].map(nm)) }
  return s
}

/** Shared loop of PERFECTBIPARTITE and HUNGARIAN (lines 1–12 of both, 04 p18 and p49). */
function* bipartiteLoop(g: GraphData, c: Cur, M: Set<Id>, roots: Id[], usable: (e: Id) => boolean,
  draw2: (T: AltTree | undefined) => Recorder, extra: () => Record<string, string>, improve?: (T: AltTree) => Generator<Step, boolean, void>): Generator<Step, Set<Id> | undefined, void> {
  const nm = (x: Id) => vname(g, x)
  const en = (e: Id) => { const [a, b] = c.E.get(e)!; return nm(a) + nm(b) }
  const st = (T: AltTree | undefined) => ({ ...stateOf(M, T, en, nm), ...extra() })
  const pickRoot = () => roots.find(x => mate(c, M, x) === undefined)
  const done = (): Step => (exposed(c, M).length
    ? draw2(undefined).snap('The $M$-exposed vertices are all on one side: $G$ has no perfect matching.', { line: 'frustrated', state: st(undefined) })
    : draw2(undefined).snap('No vertex is $M$-exposed: $M$ is a perfect matching.', { line: 'perfect', state: st(undefined) }))
  let r = pickRoot()
  if (r === undefined) { const s = done(); yield s; return s.line === 'perfect' ? M : undefined }
  let T = new AltTree(r)
  yield draw2(T).snap(`Start with $M = \\emptyset$ and the tree $T = (\\{${nm(r)}\\}, \\emptyset)$ rooted at the $M$-exposed vertex $${nm(r)}$.`, { line: 'init', state: st(T) })
  for (;;) {
    const f = find(c, T, (w, e) => usable(e) && !T.has(w))
    if (!f) {
      if (improve && (yield* improve(T))) continue
      const R = draw2(T)
      yield R.snap(`No edge joins $B(T)$ to a vertex outside $T$: the tree $T$ is frustrated, so $G$ has no perfect matching.`, { line: 'frustrated', state: st(T) })
      return undefined
    }
    const { v, w, e } = f
    if (mate(c, M, w) === undefined) {
      const P = augment(M, T, v, e)
      const R = draw2(T)
      for (const x of P) R.addE(x, 'path')
      R.addE(e, 'current')
      yield R.snap(`$${nm(w)}$ is $M$-exposed: AUGMENT($${en(e)}$) flips the edges of the path from $${nm(r)}$ to $${nm(w)}$, so $|M| = ${M.size}$.`, { line: 'augment', state: st(T), action: { kind: 'edge', id: e } })
      r = pickRoot()
      if (r === undefined) { const s = done(); yield s; return s.line === 'perfect' ? M : undefined }
      T = new AltTree(r)
      yield draw2(T).snap(`$${nm(r)}$ is still $M$-exposed: start a new tree $T = (\\{${nm(r)}\\}, \\emptyset)$.`, { line: 'restart', state: st(T) })
    } else {
      const z = extend(c, M, T, v, w, e)
      const R = draw2(T)
      R.addE(e, 'current')
      yield R.snap(`$${nm(v)} \\in B(T)$ and $${nm(w)} \\notin V(T)$ is covered by $${en(mate(c, M, w)!)}$: EXTEND($${en(e)}$) adds $${nm(w)}$ to $A(T)$ and $${nm(z)}$ to $B(T)$.`, { line: 'extend', state: st(T), action: { kind: 'edge', id: e } })
    }
  }
}

/** PERFECTBIPARTITE(G) (04 p18). */
export const perfectBipartite: AlgorithmDef = {
  id: 'perfect-bipartite',
  name: 'Perfect matching in a bipartite graph',
  labels: ['init', 'augment', 'perfect', 'restart', 'extend', 'frustrated'],
  *run(g) {
    if (!bipartition(new GraphIndex(g))) throw new Error('perfect-bipartite: the graph is not bipartite')
    const c = initial(g)
    const M = new Set<Id>()
    const res = yield* bipartiteLoop(g, c, M, c.V, () => true, T => draw(M, T), () => ({}))
    return { matching: res }
  },
}

/** HUNGARIAN(G) (04 p49): max-weight perfect matching of a bipartite graph with weights c = `w` (default 0). */
export const hungarian: AlgorithmDef = {
  id: 'hungarian',
  name: 'Hungarian algorithm',
  labels: ['init', 'augment', 'perfect', 'restart', 'extend', 'improve'],
  *run(g) {
    const side = bipartition(new GraphIndex(g))
    if (!side) throw new Error('hungarian: the graph is not bipartite')
    const c = initial(g)
    const cost = new Map(g.edges.map(e => [e.id, num(e.data.w, 0)]))
    // side A is the side of the first vertex (labels 0), side B gets the largest incident weight (04 p46)
    const inA = (x: Id) => side.get(x) === side.get(c.V[0])
    const l = new Map<Id, number>()
    for (const x of c.V) l.set(x, inA(x) ? 0 : -Infinity)
    for (const [e, [a, b]] of c.E) for (const x of [a, b]) if (!inA(x)) l.set(x, Math.max(l.get(x)!, cost.get(e)!))
    for (const x of c.V) if (l.get(x) === -Infinity) l.set(x, 0)
    const tight = (e: Id) => { const [a, b] = c.E.get(e)!; return Math.abs(l.get(a)! + l.get(b)! - cost.get(e)!) < 1e-9 }
    const M = new Set<Id>()
    const drawH = (T: AltTree | undefined) => {
      const R = draw(M, T)
      for (const x of c.V) R.badge(x, fmt(l.get(x)!))
      for (const e of c.E.keys()) if (!tight(e)) R.addE(e, 'muted')
      return R
    }
    const nm = (x: Id) => vname(g, x)
    const extra = () => ({ 'c(M)': fmt([...M].reduce((z, e) => z + cost.get(e)!, 0)), '\\sum l(v)': fmt(c.V.reduce((z, x) => z + l.get(x)!, 0)) })
    function* improve(T: AltTree): Generator<Step, boolean, void> {
      let delta = Infinity, arg: Id | undefined
      for (const [e, [a, b]] of c.E) for (const [v, w] of [[a, b], [b, a]]) {
        if (!T.B.has(v) || T.A.has(w)) continue
        const s = l.get(v)! + l.get(w)! - cost.get(e)!
        if (s < delta) { delta = s; arg = e }
      }
      if (arg === undefined) return false
      for (const v of T.B) l.set(v, l.get(v)! - delta)
      for (const v of T.A) l.set(v, l.get(v)! + delta)
      const R = drawH(T)
      R.addE(arg, 'current')
      yield R.snap(`No edge of $G_l$ leaves $B(T)$ for a vertex outside $T$. Improve $l$: $\\delta = ${fmt(delta)}$, subtract it on $B(T)$, add it on $A(T)$; now $${nm(c.E.get(arg)![0])}${nm(c.E.get(arg)![1])} \\in E_l$.`, { line: 'improve', state: { ...stateOf(M, T, e => { const [a, b] = c.E.get(e)!; return nm(a) + nm(b) }, nm), '\\delta': fmt(delta), ...extra() }, action: { kind: 'edge', id: arg } })
      return true
    }
    const res = yield* bipartiteLoop(g, c, M, c.V.filter(x => !inA(x)), tight, drawH, extra, improve)
    return { matching: res, weight: res ? [...res].reduce((z, e) => z + cost.get(e)!, 0) : undefined, labels: l }
  },
}

interface Blossom { C: Id; before: Cur; cycle: Id[]; cycleEdges: Id[] }

/** PERFECTBLOSSOM(G, M) (04 p30): Edmonds' blossom algorithm. The initial M is the set of edges with class `matched`. */
export const perfectBlossom: AlgorithmDef = {
  id: 'perfect-blossom',
  name: "Edmonds' blossom algorithm",
  labels: ['init', 'augment', 'expand', 'perfect', 'restart', 'extend', 'contract', 'frustrated'],
  *run(g) {
    const init = initial(g)
    let c: Cur = { V: [...init.V], E: new Map(init.E) }
    const M = new Set(g.edges.filter(e => e.classes.includes('matched') && init.E.has(e.id)).map(e => e.id))
    if (new Set([...M].flatMap(e => init.E.get(e)!)).size !== 2 * M.size)
      throw new Error('perfect-blossom: the edges with class `matched` are not a matching')
    const pos = new Map(g.vertices.map(v => [v.id, v]))
    const members = new Map<Id, Id[]>()
    let blossoms: Blossom[] = []
    let count = 0
    const display = (): GraphData => {
      const d = emptyGraph('undirected')
      d.vertices = c.V.map(x => {
        const ms = members.get(x)
        if (!ms) { const v = pos.get(x)!; return { ...v, classes: [...v.classes], data: { ...v.data } } }
        const ps = ms.map(m => pos.get(m)!).filter(p => p.x !== undefined && p.y !== undefined)
        return {
          id: x, label: `$${x.replace(/^C(\d+)$/, 'C_{$1}')}$`, classes: [], data: {},
          ...(ps.length ? { x: ps.reduce((z, p) => z + p.x!, 0) / ps.length, y: ps.reduce((z, p) => z + p.y!, 0) / ps.length, pinned: true } : {}),
        }
      })
      d.edges = g.edges.filter(e => c.E.has(e.id)).map(e => {
        const [a, b] = c.E.get(e.id)!
        return { ...e, tail: [a], head: [b], directed: false, classes: e.classes.filter(k => k !== 'matched'), data: { ...e.data } }
      })
      return d
    }
    const nm = (x: Id) => (members.has(x) ? x.replace(/^C(\d+)$/, 'C_{$1}') : vname(g, x))
    const en = (e: Id) => { const [a, b] = init.E.get(e)!; return vname(g, a) + vname(g, b) }
    const snap = (R: Recorder, msg: string, line: string, T: AltTree | undefined, extra: Partial<Step> = {}) =>
      R.snap(msg, { line, graph: display(), state: stateOf(M, T, en, nm), ...extra })
    const pickRoot = () => exposed(c, M)[0]

    let r = pickRoot()
    if (r === undefined) { yield snap(draw(M, undefined), 'No vertex is $M$-exposed: $M$ is a perfect matching.', 'perfect', undefined); return { matching: M } }
    let T = new AltTree(r)
    yield snap(draw(M, T), `$G_{\\text{init}} \\leftarrow G$; start with the tree $T = (\\{${nm(r)}\\}, \\emptyset)$ rooted at the $M$-exposed vertex $${nm(r)}$.`, 'init', T)
    for (;;) {
      const f = find(c, T, w => !T.A.has(w))
      if (!f) {
        yield snap(draw(M, T), 'Every edge with an end in $B(T)$ has its other end in $A(T)$: $T$ is frustrated, and no element of $A(T)$ is a pseudovertex, so $G$ has no perfect matching (Lemma C).', 'frustrated', T)
        return { matching: undefined }
      }
      const { v, w, e } = f
      if (mate(c, M, w) === undefined && w !== T.r) {
        const P = augment(M, T, v, e)
        const R = draw(M, T)
        for (const x of P) R.addE(x, 'path')
        R.addE(e, 'current')
        yield snap(R, `$${nm(w)}$ is $M$-exposed: AUGMENT($${nm(v)}${nm(w)}$) flips the edges of the path from $${nm(T.r)}$ to $${nm(w)}$.`, 'augment', T)
        if (blossoms.length) {
          const merges = c.V.filter(x => members.has(x)).map(x => ({ from: members.get(x)!, to: x }))
          // undo the contractions from the last one: the M-edge at C fixes which cycle vertex is matched outside, the rest pair up along C
          for (const b of [...blossoms].reverse()) {
            const out = [...M].find(x => c.E.get(x)!.includes(b.C))
            c = b.before
            members.delete(b.C)
            const inside = out === undefined ? b.cycle[0] : c.E.get(out)!.find(x => b.cycle.includes(x))!
            const t = b.cycle.indexOf(inside), k = b.cycle.length
            for (let i = 1; i < k; i += 2) M.add(b.cycleEdges[(t + i) % k])
          }
          blossoms = []
          yield snap(draw(M, undefined), `Extend $M$ to $G_{\\text{init}}$: every contracted odd cycle $C$ is expanded and matched along $C$ except at the vertex already matched outside it. $G \\leftarrow G_{\\text{init}}$, $|M| = ${M.size}$.`, 'expand', undefined, { merges, split: true })
        }
        r = pickRoot()
        if (r === undefined) { yield snap(draw(M, undefined), 'No vertex is $M$-exposed: $M$ is a perfect matching.', 'perfect', undefined); return { matching: M } }
        T = new AltTree(r)
        yield snap(draw(M, T), `$${nm(r)}$ is still $M$-exposed: start a new tree $T = (\\{${nm(r)}\\}, \\emptyset)$.`, 'restart', T)
      } else if (!T.has(w)) {
        const z = extend(c, M, T, v, w, e)
        const R = draw(M, T)
        R.addE(e, 'current')
        yield snap(R, `$${nm(w)} \\notin V(T)$ is covered by $${nm(w)}${nm(z)} \\in M$: EXTEND($${nm(v)}${nm(w)}$) adds $${nm(w)}$ to $A(T)$ and $${nm(z)}$ to $B(T)$.`, 'extend', T)
      } else {
        // CONTRACT(vw): v, w ∈ B(T); C = tree path v..w plus vw, an odd cycle
        const vs = T.up(v), ws = T.up(w)
        const lca = vs.find(x => ws.includes(x))!
        const left = vs.slice(0, vs.indexOf(lca) + 1).reverse(), right = ws.slice(0, ws.indexOf(lca))
        const cycle = [...left, ...right]
        const cycleEdges = [...left.slice(1).map(x => T.parent.get(x)!.e), e, ...right.map(x => T.parent.get(x)!.e)]
        const R = draw(M, T)
        for (const x of cycle) R.addV(x, 'cycle')
        for (const x of cycleEdges) R.addE(x, 'cycle')
        yield snap(R, `$${nm(v)}$ and $${nm(w)}$ are both in $B(T)$: the tree path between them and $${nm(v)}${nm(w)}$ form an odd cycle $C$ of length ${cycle.length}.`, 'contract', T)
        const C = `C${++count}`
        const inC = new Set(cycle)
        blossoms.push({ C, before: c, cycle, cycleEdges })
        members.set(C, cycle.flatMap(x => members.get(x) ?? [x]))
        for (const x of [...M]) if (c.E.get(x)!.every(y => inC.has(y))) M.delete(x)
        const E = new Map<Id, [Id, Id]>()
        for (const [id, [a, b]] of c.E) if (!(inC.has(a) && inC.has(b))) E.set(id, [inC.has(a) ? C : a, inC.has(b) ? C : b])
        c = { V: [...c.V.filter(x => !inC.has(x)), C], E }
        // T ← T/C: C takes the place of the cycle, in B(T)
        const T2 = new AltTree(inC.has(T.r) ? C : T.r)
        for (const x of [...T.B, ...T.A]) {
          if (inC.has(x)) continue
          const p = T.parent.get(x)
          if (p) T2.parent.set(x, { v: inC.has(p.v) ? C : p.v, e: p.e })
          ;(T.A.has(x) ? T2.A : T2.B).add(x)
        }
        const lp = T.parent.get(lca)
        if (lp) T2.parent.set(C, lp)
        T2.B.add(C)
        T = T2
        yield snap(draw(M, T), `CONTRACT($${nm(v)}${nm(w)}$): $M \\leftarrow M \\setminus E(C)$, $G \\leftarrow G/C$, $T \\leftarrow T/C$; the pseudovertex $${nm(C)}$ is in $B(T)$.`, 'contract', T, { merges: [{ from: cycle, to: C }] })
      }
    }
  },
}
