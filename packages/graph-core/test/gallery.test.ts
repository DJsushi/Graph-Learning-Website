// The algorithm gallery (site/exam/algorithm-gallery.md) has one working player for every registered algorithm,
// and the "which algorithm?" deck built from it has one anonymous card for each.
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseGraph, parseKV } from '../src/dsl/parser'
import { ALGORITHMS, collect } from '../src/algorithms'
import { algorithmCardMarkdown } from '../../content/pages'

const page = fs.readFileSync(path.resolve(__dirname, '../../../site/exam/algorithm-gallery.md'), 'utf8')
const players = (md: string) => [...md.matchAll(/```graph id=(\S+) widget=player\n([\s\S]*?)```/g)].map(m => ({ id: m[1], source: m[2] }))
const algoOf = (source: string) => /^algo:\s*(\S+)/m.exec(source)?.[1]

describe('algorithm gallery', () => {
  it('has one player per registered algorithm', () => {
    expect(players(page).map(p => algoOf(p.source)).sort()).toEqual(Object.keys(ALGORITHMS).sort())
  })
  it.each(players(page))('$id parses and runs', ({ source }) => {
    const doc = parseGraph(source)
    expect(doc.errors).toEqual([])
    const { steps } = collect(ALGORITHMS[doc.directives.algo![0]], doc.panels[0].graph, parseKV(doc.directives.params?.[0] ?? ''))
    expect(steps.length).toBeGreaterThan(2)
  })
})

describe('which-algorithm cards', () => {
  const md = algorithmCardMarkdown(page)
  const cards = [...md.matchAll(/<Flashcard id="algo-card:([^"]+)"[\s\S]*?<\/Flashcard>/g)]
  it('has one card per registered algorithm', () => {
    expect(cards.map(c => c[1]).sort()).toEqual(Object.keys(ALGORITHMS).sort())
  })
  it.each(cards.map(c => ({ algo: c[1], card: c[0] })))('$algo: the front hides the name and the back gives it', ({ algo, card }) => {
    const [front] = players(card)
    expect(algoOf(front.source)).toBe(algo)
    const doc = parseGraph(front.source)
    expect(doc.errors).toEqual([])
    expect(doc.directives.show![0].split(' ')).toContain('anonymous')
    expect(card.split('</template>')[1]).toMatch(/\*\*.+\*\*/)
  })
})
