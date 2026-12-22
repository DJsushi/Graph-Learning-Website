// The algorithm gallery (site/exam/algorithm-gallery.md) has one working player for every registered algorithm.
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseGraph, parseKV } from '../src/dsl/parser'
import { ALGORITHMS, collect } from '../src/algorithms'

const page = fs.readFileSync(path.resolve(__dirname, '../../../site/exam/algorithm-gallery.md'), 'utf8')
const players = [...page.matchAll(/```graph id=(\S+) widget=player\n([\s\S]*?)```/g)].map(m => ({ id: m[1], source: m[2] }))

describe('algorithm gallery', () => {
  it('has one player per registered algorithm', () => {
    const algos = players.map(p => /^algo:\s*(\S+)/m.exec(p.source)?.[1])
    expect([...algos].sort()).toEqual(Object.keys(ALGORITHMS).sort())
  })
  it.each(players)('$id parses and runs', ({ source }) => {
    const doc = parseGraph(source)
    expect(doc.errors).toEqual([])
    const { steps } = collect(ALGORITHMS[doc.directives.algo![0]], doc.panels[0].graph, parseKV(doc.directives.params?.[0] ?? ''))
    expect(steps.length).toBeGreaterThan(2)
  })
})
