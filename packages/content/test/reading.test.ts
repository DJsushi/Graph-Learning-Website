import { describe, expect, it } from 'vitest'
import { readingMinutes } from '../reading'

describe('readingMinutes', () => {
  it('is at least one minute', () => {
    expect(readingMinutes('')).toBe(1)
    expect(readingMinutes('---\ntitle: x\n---\nHi.')).toBe(1)
  })
  it('counts prose at 180 words per minute, ignoring front matter and comments', () => {
    const prose = 'word '.repeat(900)
    expect(readingMinutes(`---\ntitle: ${'t '.repeat(5000)}\n---\n${prose}<!-- ${'c '.repeat(5000)} -->`)).toBe(5)
  })
  it('reads only the caption of a figure and adds a fixed time per figure', () => {
    const fig = '```graph id=f widget=figure\ncaption: two words\nintent: ' + 'x '.repeat(3000) + '\na -- b\n```\n'
    // 6 figures: 2 min of looking, 12 caption words
    expect(readingMinutes(fig.repeat(6))).toBe(2)
  })
  it('counts a formula as a few words, not as its TeX', () => {
    expect(readingMinutes(`$$${'\\sum_{i} '.repeat(2000)}$$`)).toBe(1)
  })
})
