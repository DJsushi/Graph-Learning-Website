// Navigation helpers with no DOM: prev/next lesson links, the `[` / `]` keys, local-search tokens and 404 suggestions.

export interface PagerLink { text: string; link: string }
export interface PagerItem { path: string; title: string; group: string }

/** Prev/next for `path` within `items` (in reading order). The group (chapter) is named when the link leaves the current one. */
export function pagerLinks(items: PagerItem[], path: string): { prev: PagerLink | false; next: PagerLink | false } | undefined {
  const i = items.findIndex(p => p.path === path)
  if (i < 0) return undefined
  const at = (j: number): PagerLink | false => {
    const p = items[j]
    if (!p) return false
    return { text: p.group !== items[i].group ? `${p.group} · ${p.title}` : p.title, link: `/${p.path}` }
  }
  return { prev: at(i - 1), next: at(i + 1) }
}

/** `[` and `]` go to the previous and next lesson, unless the reader is typing or a modifier is held. */
export function pagerKey(ev: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'defaultPrevented'> & { target: EventTarget | null }): 'prev' | 'next' | null {
  if (ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey) return null
  const a = ev.key === '[' ? 'prev' : ev.key === ']' ? 'next' : null
  const t = ev.target as { closest?: (s: string) => unknown } | null
  if (!a || t?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return null
  return a
}

/** Local-search tokens: the default ones plus each hyphenated compound written as one word, so "treewidth" finds "tree-width" and "fordfulkerson" finds "Ford–Fulkerson".
 *  VitePress sends this function to the browser as source text, so it must not use anything from outside its body. */
export function searchTokens(text: string): string[] {
  const words = text.split(/[\n\r\p{Z}\p{P}]+/u).filter(Boolean) // MiniSearch's default tokenizer
  const joined = text.split(/[\s,.;:()[\]{}"'!?/]+/).filter(w => /\p{L}[-–]\p{L}/u.test(w)).map(w => w.replace(/[-–]/g, ''))
  return [...words, ...joined]
}

/** Words of a missing URL, for the 404 page: "/theory/trees/leafs.html" -> "trees leafs". Lecture numbers and the course are dropped. */
export function queryFromPath(path: string): string {
  const parts = decodeURIComponent(path).replace(/\.html$/, '').split('/').filter(Boolean)
  return parts.filter(p => !['theory', 'algorithms', 'reference', 'practice', 'exam'].includes(p))
    .map(p => p.replace(/^\d+-/, '').replace(/[-_]+/g, ' ')).join(' ')
}

/** Up to `n` pages whose path or title shares the most words with the query; ties keep the given order. */
export function suggest<T extends { path: string; title: string }>(query: string, pages: T[], n = 5): T[] {
  const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 2)
  const q = words(query)
  if (!q.length) return []
  // words match when they differ only in their last two letters, so a misspelt "leafs" still meets "leaves"
  const hit = (a: string, b: string) => {
    let k = 0
    while (k < a.length && a[k] === b[k]) k++
    return k >= Math.max(3, Math.min(a.length, b.length) - 2)
  }
  return pages.map(p => ({ p, s: q.filter(w => words(`${p.path} ${p.title}`).some(x => hit(w, x))).length }))
    .filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, n).map(x => x.p)
}
