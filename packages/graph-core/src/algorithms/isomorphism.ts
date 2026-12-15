// Lecture a07 (graph isomorphism): FindCentre, AHU rooted-tree isomorphism, colour refinement.
import { GraphIndex, type GraphData, type Id } from '../model'
import { isAcyclic, isConnected, components } from '../analysis'
import { Recorder, vname, type AlgorithmDef } from './types'

const set = (g: GraphData, vs: Iterable<Id>) => { const a = [...vs]; return a.length ? `\\{${a.map(v => vname(g, v)).join(', ')}\\}` : '\\emptyset' }

/** FindCentre (slide 25): remove all leaves per round while more than two vertices remain. */
export const findCentre: AlgorithmDef = {
  id: 'find-centre',
  name: 'Finding the centre of a tree',
  labels: ['remove', 'return'],
  *run(g) {
    const ix = new GraphIndex(g)
    if (!ix.n || !isConnected(ix) || !isAcyclic(ix)) throw new Error('find-centre: the graph must be a tree')
    const R = new Recorder()
    const alive = new Set(ix.vertexIds)
    const left = () => ({ 'V(T)': set(g, alive) })
    for (let round = 1; alive.size > 2; round++) {
      const leaves = [...alive].filter(v => ix.neighbors(v).filter(w => alive.has(w)).length === 1)
      for (const v of leaves) R.addV(v, 'current')
      yield R.snap(`Round ${round}: the leaves are $${set(g, leaves)}$.`, { line: 'remove', state: left() })
      for (const v of leaves) {
        alive.delete(v)
        R.delV(v, 'current')
        R.addV(v, 'muted')
        for (const e of ix.incident(v)) R.addE(e.id, 'muted')
      }
      yield R.snap(`Remove them; $${alive.size}$ vertices remain.`, { line: 'remove', state: left() })
    }
    for (const v of alive) R.addV(v, 'highlight')
    yield R.snap(`At most two vertices remain: the centre is $${set(g, alive)}$.`, { line: 'return', state: left() })
    return { centre: [...alive] }
  },
}

/** AHU (slide 18) on both trees at once: one graph whose two components are rooted at r1 and r2. */
export const ahu: AlgorithmDef = {
  id: 'ahu',
  name: 'Aho–Hopcroft–Ullman rooted tree isomorphism',
  params: ['r1', 'r2'],
  *run(g, params) {
    const ix = new GraphIndex(g)
    const roots = [params.r1, params.r2]
    if (roots.some(r => !r || !ix.hasVertex(r))) throw new Error('ahu: params r1 and r2 must be vertices')
    const comps = components(ix)
    const comp = roots.map(r => comps.find(c => c.includes(r))!)
    if (comps.length !== 2 || comp[0] === comp[1] || !isAcyclic(ix)) throw new Error('ahu: the graph must be two trees, r1 in one and r2 in the other')
    // levels and children by BFS from each root
    const level = new Map<Id, number>(), children = new Map<Id, Id[]>()
    const byLevel: Id[][][] = [[], []]
    roots.forEach((r, t) => {
      level.set(r, 0)
      const q = [r]
      while (q.length) {
        const u = q.shift()!
        ;(byLevel[t][level.get(u)!] ??= []).push(u)
        children.set(u, [])
        for (const w of ix.neighbors(u)) if (!level.has(w)) { level.set(w, level.get(u)! + 1); children.get(u)!.push(w); q.push(w) }
      }
    })
    const R = new Recorder()
    const num = new Map<Id, number>()
    const fmtT = (t: number[]) => `(${t.join(',')})`
    const h = Math.max(byLevel[0].length, byLevel[1].length) - 1
    for (let i = h; i >= 0; i--) {
      const L = [byLevel[0][i] ?? [], byLevel[1][i] ?? []]
      const tuple = new Map<Id, number[]>()
      for (const v of L.flat()) {
        const ch = children.get(v)!
        if (ch.length) tuple.set(v, ch.map(c => num.get(c)!).sort((a, b) => a - b))
        R.addV(v, 'current')
        R.badge(v, ch.length ? fmtT(tuple.get(v)!) : '0')
      }
      const S = L.map(vs => vs.filter(v => tuple.has(v)).map(v => tuple.get(v)!).sort(cmpTuple).map(fmtT))
      const state = { level: String(i), S1: `\\text{${S[0].join(' ') || '()'}}`, S2: `\\text{${S[1].join(' ') || '()'}}` }
      yield R.snap(`Level $${i}$: leaves get $0$, every other vertex the sorted tuple of its children's numbers.`, { state })
      if (S[0].join() !== S[1].join()) {
        yield R.snap(`The sorted sequences $S_1$ and $S_2$ differ on level $${i}$: the trees are **not isomorphic**.`, { state: { ...state, result: '\\text{not isomorphic}' } })
        return { isomorphic: false }
      }
      const distinct = [...new Set(S[0])]
      for (const v of L.flat()) {
        num.set(v, tuple.has(v) ? distinct.indexOf(fmtT(tuple.get(v)!)) + 1 : 0)
        R.badge(v, String(num.get(v)))
        R.delV(v, 'current')
        R.addV(v, 'done')
      }
      yield R.snap(`$S_1 = S_2$: replace the $k$-th distinct tuple by $k$.`, { state })
    }
    const iso = num.get(roots[0]) === num.get(roots[1])
    for (const r of roots) R.addV(r, 'highlight')
    yield R.snap(`The roots have the numbers $${num.get(roots[0])}$ and $${num.get(roots[1])}$: the trees are **${iso ? '' : 'not '}isomorphic**.`, { state: { result: `\\text{${iso ? '' : 'not '}isomorphic}` } })
    return { isomorphic: iso }
  },
}

function cmpTuple(a: number[], b: number[]) {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i]
  return a.length - b.length
}

const COLORS = ['color1', 'color2', 'color3', 'color4', 'color5', 'color6', 'color7', 'color8']

/**
 * Colour refinement (slides 33–45). variant = naive (NaiveColourRefinement), cr1 (ColourRefinement1),
 * cr2 (ColourRefinement2), cr (ColourRefinement, default). Pseudocode `alg:colour-refinement-<variant>`,
 * `alg:colour-refinement` for cr. Split classes are numbered in the order of their first vertex, which
 * reproduces the tables of gitables.pdf.
 */
export const colourRefinement: AlgorithmDef = {
  id: 'colour-refinement',
  name: 'Colour refinement',
  pseudocode: p => (p.variant && p.variant !== 'cr' ? `alg:colour-refinement-${p.variant}` : 'alg:colour-refinement'),
  labels: ['init', 'refine', 'stable'],
  params: ['variant'],
  *run(g, params) {
    const variant = params.variant ?? 'cr'
    if (!['naive', 'cr1', 'cr2', 'cr'].includes(variant)) throw new Error(`colour-refinement: unknown variant "${variant}"`)
    const ix = new GraphIndex(g)
    const V = ix.vertexIds
    const N = new Map(V.map(v => [v, ix.neighbors(v)]))
    const C = new Map<Id, number>(V.map(v => [v, 1]))
    const R = new Recorder()
    const paint = () => {
      const max = Math.max(0, ...C.values())
      for (const v of V) {
        R.delV(v, ...COLORS)
        R.addV(v, COLORS[(C.get(v)! - 1) % 8])
        R.badge(v, max > 8 ? String(C.get(v)) : undefined)
      }
    }
    paint()

    if (variant === 'naive') {
      let last = 0, round = 0
      const state = () => ({ round: String(round), last: String(last), 'max(C)': String(Math.max(0, ...C.values())) })
      yield R.snap('All vertices get colour $1$.', { line: 'init', state: state() })
      while (last < Math.max(0, ...C.values())) {
        round++
        last = Math.max(...C.values())
        const sig = new Map(V.map(v => [v, [C.get(v)!, ...N.get(v)!.map(w => C.get(w)!).sort((a, b) => a - b)]]))
        const S = [...new Map([...sig.values()].map(t => [t.join(), t])).values()].sort(cmpTuple).map(t => t.join())
        for (const v of V) C.set(v, S.indexOf(sig.get(v)!.join()) + 1)
        paint()
        yield R.snap(`Round ${round}: $C'(v) = (C(v), \\{\\{C(w) \\mid w \\in N(v)\\}\\})$; the new colour of $v$ is the position of $C'(v)$ in the sorted list of these pairs.`, { line: 'refine', state: state() })
      }
      yield R.snap(`No new colour appeared: the colouring is stable.`, { line: 'stable', state: state() })
      return { colouring: C }
    }

    const D = new Map<number, Id[]>([[1, [...V]]])
    let cmax = 1
    const Q: number[] = [1]
    const base = () => ({ Q: `(${Q.join(', ')})`, cmax: String(cmax) }) as Record<string, string>
    yield R.snap('All vertices get colour $1$; the queue holds colour $1$.', { line: 'init', state: base() })
    while (Q.length) {
      const q = Q.shift()!
      const Dq = D.get(q) ?? []
      const inDq = new Set(Dq)
      const d = new Map(V.map(v => [v, N.get(v)!.filter(w => inDq.has(w)).length]))
      const W = variant === 'cr' ? V.filter(v => d.get(v)! > 0) : V
      R.clearClass('frontier')
      for (const v of Dq) R.addV(v, 'frontier')
      const info: Record<string, string> = { q: String(q), 'D(q)': set(g, Dq) }
      if (variant === 'cr') info.W = set(g, W)
      yield R.snap(`Take colour $${q}$ from the queue and count for every vertex $v$ its neighbours of colour $${q}$: $d(v) = |N(v) \\cap D(${q})|$.`, { line: 'dequeue', state: { ...base(), ...info } })
      const top = cmax
      const split: string[] = []
      for (let c = 1; c <= top; c++) {
        const cls = D.get(c) ?? []
        if (!cls.length) continue
        // subclasses by d, in the order of their first vertex; for cr, Y(0) = the vertices outside W
        const parts = new Map<number, Id[]>()
        if (variant === 'cr') parts.set(0, [])
        for (const v of cls) { const k = variant === 'cr' && !d.get(v) ? 0 : d.get(v)! + 1; (parts.get(k) ?? parts.set(k, []).get(k)!).push(v) }
        const Y = [...parts.values()].filter(p => p.length)
        if (Y.length < 2) continue
        // cr1 recolours every subclass; cr2 and cr keep c for the first largest one (Y(0) comes first)
        let keep = -1
        if (variant !== 'cr1') { keep = 0; Y.forEach((p, i) => { if (p.length > Y[keep].length) keep = i }) }
        Y.forEach((p, i) => {
          if (i === keep) { D.set(c, p); return }
          D.set(++cmax, p)
          for (const v of p) C.set(v, cmax)
          Q.push(cmax)
        })
        if (keep < 0) D.set(c, [])
        split.push(`$${c}$`)
      }
      paint()
      const msg = split.length ? `Refine colour${split.length > 1 ? 's' : ''} ${split.join(', ')}.` : 'No colour class splits.'
      yield R.snap(msg, { line: 'refine', state: { ...base(), ...info } })
    }
    R.clearClass('frontier')
    yield R.snap('The queue is empty: the colouring is stable.', { line: 'stable', state: base() })
    return { colouring: C }
  },
}
