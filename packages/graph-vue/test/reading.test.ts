import { describe, expect, it } from 'vitest'
import { anchorAt, isHelpKey, MAX_PLACES, PLACE_TTL_MS, prunePlaces, scrollFraction } from '@gv/reading'

describe('reading aids', () => {
  it('finds the last anchor at or above the reading line', () => {
    expect(anchorAt([], 100)).toBe(-1)
    expect(anchorAt([150, 300], 100)).toBe(-1)
    expect(anchorAt([-500, 100, 300], 100)).toBe(1)
    expect(anchorAt([-500, -200, -10], 100)).toBe(2)
  })
  it('clamps the scroll fraction and treats a page without scrolling as read', () => {
    expect(scrollFraction(0, 2000, 1000)).toBe(0)
    expect(scrollFraction(500, 2000, 1000)).toBe(0.5)
    expect(scrollFraction(1200, 2000, 1000)).toBe(1)
    expect(scrollFraction(-40, 2000, 1000)).toBe(0)
    expect(scrollFraction(0, 800, 1000)).toBe(1)
  })
  it('drops malformed and expired places and keeps the newest', () => {
    const now = 10 * PLACE_TTL_MS
    const p = (t: number) => ({ id: 'x', offset: 0, label: 'X', t })
    expect(prunePlaces({ a: p(now - 1), b: p(now - PLACE_TTL_MS), c: { id: 3 }, d: null }, now)).toEqual({ a: p(now - 1) })
    expect(prunePlaces([p(now)], now)).toEqual({})
    const many = Object.fromEntries(Array.from({ length: MAX_PLACES + 5 }, (_, i) => [`p${i}`, p(now - i)]))
    const kept = prunePlaces(many, now)
    expect(Object.keys(kept)).toHaveLength(MAX_PLACES)
    expect(kept.p0).toBeDefined()
    expect(kept[`p${MAX_PLACES}`]).toBeUndefined()
  })
  it('opens help on "?" only when the reader is not typing and no widget took the key', () => {
    type Ev = Parameters<typeof isHelpKey>[0]
    const at = (sel: string | null) => ({ closest: (s: string) => (sel && s.includes(sel) ? {} : null) }) as unknown as EventTarget
    const ev: Ev = { key: '?', ctrlKey: false, metaKey: false, altKey: false, defaultPrevented: false, target: at(null) }
    expect(isHelpKey(ev)).toBe(true)
    expect(isHelpKey({ ...ev, key: '/' })).toBe(false)
    expect(isHelpKey({ ...ev, ctrlKey: true })).toBe(false)
    expect(isHelpKey({ ...ev, defaultPrevented: true })).toBe(false)
    expect(isHelpKey({ ...ev, target: at('textarea') })).toBe(false)
    expect(isHelpKey({ ...ev, target: at('.ga-editor') })).toBe(false)
    expect(isHelpKey({ ...ev, target: null })).toBe(true)
  })
})
