// Reading aids: where the reader stopped on each lesson (localStorage), and the pure helpers behind
// the progress bar, the resume prompt and the "?" shortcut list. SSR-safe and failure-tolerant.

export const KEY = 'graph-atlas-reading-v1'
/** older places are forgotten: a reader who comes back after weeks usually starts over */
export const PLACE_TTL_MS = 30 * 24 * 3600 * 1000
/** at most this many pages are remembered */
export const MAX_PLACES = 60

/** where the reader stopped: an anchor id on the page, how far past it (px), its label, when */
export interface Place { id: string; offset: number; label: string; t: number }

const isPlace = (p: unknown): p is Place => {
  const o = p as Place
  return !!o && typeof o.id === 'string' && Number.isFinite(o.offset) && typeof o.label === 'string' && Number.isFinite(o.t)
}

/** Keep well-formed places that are not expired, newest first, at most MAX_PLACES. */
export function prunePlaces(o: unknown, now: number): Record<string, Place> {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return {}
  const ok = Object.entries(o).filter((e): e is [string, Place] => isPlace(e[1]) && now - e[1].t < PLACE_TTL_MS)
  return Object.fromEntries(ok.sort((a, b) => b[1].t - a[1].t).slice(0, MAX_PLACES))
}

function read(): Record<string, Place> {
  try { return prunePlaces(JSON.parse(window.localStorage.getItem(KEY) ?? '{}'), Date.now()) } catch { return {} }
}

export function getPlace(path: string): Place | undefined {
  if (typeof window === 'undefined') return undefined
  return read()[path]
}

/** null forgets the page (read to the end) */
export function setPlace(path: string, place: Omit<Place, 't'> | null) {
  if (typeof window === 'undefined') return
  const all = read()
  if (place) all[path] = { ...place, t: Date.now() }
  else delete all[path]
  try { window.localStorage.setItem(KEY, JSON.stringify(prunePlaces(all, Date.now()))) } catch { /* storage unavailable */ }
}

/** Index of the last anchor whose top is at or above `line` (tops in document order), or -1. */
export function anchorAt(tops: number[], line: number): number {
  let i = -1
  for (let k = 0; k < tops.length && tops[k] <= line; k++) i = k
  return i
}

/** How far through the page, 0..1. */
export function scrollFraction(scrollY: number, scrollHeight: number, viewport: number): number {
  const range = scrollHeight - viewport
  return range <= 0 ? 1 : Math.min(1, Math.max(0, scrollY / range))
}

const TYPING = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])'

/** "?" opens the site's shortcut list, unless the reader is typing or a widget (the graph editor) took the key. */
export function isHelpKey(ev: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'defaultPrevented'> & { target: EventTarget | null }): boolean {
  if (ev.key !== '?' || ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey) return false
  const t = ev.target as { closest?: (s: string) => unknown } | null
  return !t?.closest?.(`${TYPING}, .ga-editor`)
}
