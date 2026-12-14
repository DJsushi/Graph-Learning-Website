import { describe, expect, it } from 'vitest'
import { stepAction } from '@gv/stepKeys'

const ev = (key: string, o: Record<string, unknown> = {}, closest = (_: string) => null as unknown) =>
  ({ key, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, defaultPrevented: false, target: { closest }, ...o }) as unknown as Parameters<typeof stepAction>[0]

describe('stepAction', () => {
  it('maps keys', () => {
    expect(stepAction(ev('ArrowRight'))).toBe('next')
    expect(stepAction(ev('ArrowLeft'))).toBe('prev')
    expect(stepAction(ev('Home'))).toBe('first')
    expect(stepAction(ev('End'))).toBe('last')
    expect(stepAction(ev(' '))).toBe('toggle')
    expect(stepAction(ev('a'))).toBeNull()
  })
  it('ignores modifiers and handled events', () => {
    expect(stepAction(ev('ArrowRight', { ctrlKey: true }))).toBeNull()
    expect(stepAction(ev('ArrowRight', { shiftKey: true }))).toBeNull()
    expect(stepAction(ev('ArrowRight', { defaultPrevented: true }))).toBeNull()
  })
  it('leaves typing and buttons alone', () => {
    expect(stepAction(ev('ArrowLeft', {}, () => ({})))).toBeNull()
    expect(stepAction(ev(' ', {}, () => ({})))).toBeNull()
    expect(stepAction(ev('ArrowLeft', {}, s => (s.includes('button') && !s.includes('input') ? {} : null)))).toBe('prev')
  })
})
