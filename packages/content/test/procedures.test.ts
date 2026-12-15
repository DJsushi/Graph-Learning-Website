import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect, it } from 'vitest'
import { loadContent } from '../index'
import { loadProcedures, lookupProcedure, procedureCalls, type Procedure } from '../procedures'
import { renderPseudo } from '../../../.vitepress/markdown'

const procs: Procedure[] = [
  { name: 'AUGMENT', description: 'flows', ref: 'alg:augment', in: { 'alg:matching-augment': { description: 'matchings', cost: 'O(n)', ref: 'alg:matching-augment' } } },
  { name: 'CONTRACT', description: 'karger', cost: 'O(n²)', ref: 'alg:karger', in: { 'alg:fast-mincut': { description: 'to t vertices', ref: 'alg:fast-mincut' } } },
]

it('picks the meaning of a procedure name by the algorithm whose pseudocode calls it', () => {
  expect(lookupProcedure(procs, 'AUGMENT')).toEqual({ name: 'AUGMENT', description: 'flows', cost: undefined, ref: 'alg:augment' })
  expect(lookupProcedure(procs, 'AUGMENT', 'alg:ford-fulkerson')?.ref).toBe('alg:augment')
  expect(lookupProcedure(procs, 'AUGMENT', 'alg:matching-augment')).toEqual({ name: 'AUGMENT', description: 'matchings', cost: 'O(n)', ref: 'alg:matching-augment' })
  // an override replaces the whole entry: the default cost does not leak into it
  expect(lookupProcedure(procs, 'CONTRACT', 'alg:fast-mincut')?.cost).toBeUndefined()
  expect(lookupProcedure(procs, 'UNKNOWN')).toBeUndefined()
})

it('loads content/procedures.yaml, and nothing when it is missing', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'procs-'))
  expect(loadProcedures(root)).toEqual([])
  fs.mkdirSync(path.join(root, 'content'))
  fs.writeFileSync(path.join(root, 'content/procedures.yaml'), '- name: EXTEND\n  description: Grows the tree.\n  cost: O(1)\n  ref: alg:extend\n  in:\n    alg:x:\n      description: Other.\n      ref: alg:y\n')
  expect(loadProcedures(root)).toEqual([{ name: 'EXTEND', description: 'Grows the tree.', cost: 'O(1)', ref: 'alg:extend', in: { 'alg:x': { description: 'Other.', ref: 'alg:y' } } }])
})

it('finds the same procedure calls as the pseudocode tokeniser, in every algorithm of the content', () => {
  const ix = loadContent(process.cwd())
  expect(procedureCalls('f ← AUGMENT(f, c, P)  // not CALLED(x)\nFIND(x); ab(y); max(a)')).toEqual(['AUGMENT', 'FIND'])
  for (const code of ix.pseudocode.values())
    expect(procedureCalls(code)).toEqual([...renderPseudo(code).matchAll(/data-proc="([^"]+)"/g)].map(m => m[1]))
})

it('renders a registered procedure as a link to its definition with the tooltip text', () => {
  const html = renderPseudo('foreach v do MAKE-SET(v)\nf ← AUGMENT(f, c, P)', name => (name === 'AUGMENT' ? { description: 'Pushes "b".', cost: 'O(n)', href: '/x#alg-augment' } : undefined))
  expect(html).toContain('<a class="ga-proc" data-proc="AUGMENT" href="/x#alg-augment" data-tip="Pushes &quot;b&quot;." data-cost="O(n)">AUGMENT</a>')
  expect(html).toContain('<span class="ga-proc ga-ds" data-proc="MAKE-SET" title="union–find operation">MAKE-SET</span>')
})
