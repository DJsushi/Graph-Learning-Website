import { describe, expect, it } from 'vitest'
import { pagerKey, pagerLinks, queryFromPath, searchTokens, suggest } from '../nav'

describe('pagerLinks', () => {
  const items = [
    { path: 'theory/a/x', title: 'X', group: 'A' },
    { path: 'theory/a/y', title: 'Y', group: 'A' },
    { path: 'theory/b/z', title: 'Z', group: 'B' },
  ]
  it('links neighbours and names the chapter only when it changes', () => {
    expect(pagerLinks(items, 'theory/a/y')).toEqual({ prev: { text: 'X', link: '/theory/a/x' }, next: { text: 'B · Z', link: '/theory/b/z' } })
  })
  it('stops at both ends and ignores unknown pages', () => {
    expect(pagerLinks(items, 'theory/a/x')?.prev).toBe(false)
    expect(pagerLinks(items, 'theory/b/z')?.next).toBe(false)
    expect(pagerLinks(items, 'nope')).toBeUndefined()
  })
})

describe('pagerKey', () => {
  const ev = (key: string, o: Partial<{ ctrlKey: boolean; inInput: boolean }> = {}) => ({
    key, ctrlKey: !!o.ctrlKey, metaKey: false, altKey: false, defaultPrevented: false,
    target: { closest: (s: string) => (o.inInput && s.includes('input') ? {} : null) } as unknown as EventTarget,
  })
  it('maps brackets', () => {
    expect(pagerKey(ev('['))).toBe('prev')
    expect(pagerKey(ev(']'))).toBe('next')
    expect(pagerKey(ev('a'))).toBeNull()
  })
  it('leaves typing and shortcuts alone', () => {
    expect(pagerKey(ev(']', { inInput: true }))).toBeNull()
    expect(pagerKey(ev(']', { ctrlKey: true }))).toBeNull()
  })
})

describe('searchTokens', () => {
  it('adds joined compounds', () => {
    expect(searchTokens('The tree-width of G')).toEqual(['The', 'tree', 'width', 'of', 'G', 'treewidth'])
    expect(searchTokens('Ford–Fulkerson (1955).')).toContain('FordFulkerson')
  })
  it('works from its source text alone, as VitePress ships it to the browser', () => {
    const shipped = new Function(`return ${searchTokens.toString()}`)() as typeof searchTokens
    expect(shipped('The tree-width of G')).toEqual(searchTokens('The tree-width of G'))
  })
})

describe('404 suggestions', () => {
  it('turns a path into words', () => {
    expect(queryFromPath('/theory/trees/leafs.html')).toBe('trees leafs')
    expect(queryFromPath('/algorithms/02-maximum-flow')).toBe('maximum flow')
  })
  it('ranks pages by shared words, with misspellings', () => {
    const pages = [{ path: 'theory/trees/trees', title: 'Trees' }, { path: 'theory/trees/leaves', title: 'Leaves of a tree' }, { path: 'x/flows', title: 'Flows' }]
    expect(suggest('trees leafs', pages).map(p => p.title)).toEqual(['Leaves of a tree', 'Trees'])
    expect(suggest('', pages)).toEqual([])
  })
})
