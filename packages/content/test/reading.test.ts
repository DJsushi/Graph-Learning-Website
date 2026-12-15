import { describe, expect, it } from 'vitest'
import { readingMinutes, studyParts, studySeconds } from '../reading'

describe('readingMinutes', () => {
  it('is at least one minute', () => {
    expect(readingMinutes('')).toBe(1)
    expect(readingMinutes('---\ntitle: x\n---\nHi.')).toBe(1)
  })
  it('counts prose at 130 words per minute, ignoring front matter and comments', () => {
    const prose = 'word '.repeat(1300)
    expect(readingMinutes(`---\ntitle: ${'t '.repeat(5000)}\n---\n${prose}<!-- ${'c '.repeat(5000)} -->`)).toBe(10)
  })
  it('reads statements at 70 and proofs at 60 words per minute', () => {
    expect(studySeconds(`::: theorem\n${'w '.repeat(70)}\n:::`)).toBeCloseTo(60)
    expect(studySeconds(`::: proof\n${'w '.repeat(60)}\n:::`)).toBeCloseTo(60)
    expect(studySeconds(`:::: walkthrough\n::: step\n${'w '.repeat(100)}\n:::\n::::`)).toBeCloseTo(60)
  })
  it('reads only the caption of a figure and adds a time per figure and per stepper step', () => {
    expect(studySeconds('```graph id=f widget=figure\nintent: ' + 'x '.repeat(3000) + '\na -- b\n```\n')).toBe(20)
    expect(studySeconds('```graph id=f widget=stepper\na -- b\nstep: one\nstep: two\n```\n')).toBe(15 + 2 * 8)
    expect(studySeconds('```graph id=f widget=player\nalgo: bfs\n```\n')).toBe(120)
  })
  it('times an exercise or a quiz as an attempt, not by its text', () => {
    const ex = (d: number) => `:::: exercise {#exr:x title="" difficulty=${d}}\n${'w '.repeat(5000)}\n::: solution\n${'w '.repeat(5000)}\n:::\n::::`
    expect(studySeconds(ex(1))).toBe(180)
    expect(studySeconds(ex(3))).toBe(600)
    expect(studySeconds(`:::: quiz {#q:x}\n${'w '.repeat(5000)}\n- [x] a\n::: explanation\nb\n:::\n::::`)).toBe(90)
  })
  it('counts a formula as a few words, not as its TeX', () => {
    expect(readingMinutes(`$$${'\\sum_{i} '.repeat(2000)}$$`)).toBe(1)
    expect(readingMinutes(`$$\n${'\\sum_{i} '.repeat(2000)}\n$$`)).toBe(1)
  })
})

describe('studyParts', () => {
  it('splits the estimate by kind and sums to studySeconds', () => {
    const md = `Intro ${'w '.repeat(130)}\n::: theorem\n${'w '.repeat(70)}\n:::\n::: proof\n${'w '.repeat(60)}\n:::\n\`\`\`graph id=f widget=figure\na -- b\n\`\`\`\n:::: quiz {#q:x}\nq\n::::`
    const p = studyParts(md)
    expect(p.prose).toBeCloseTo(60.5, 0)
    expect(p.statement).toBeCloseTo(60)
    expect(studyParts(`::: definition\n${'w '.repeat(70)}\n:::`).definition).toBeCloseTo(60)
    expect(p.proof).toBeCloseTo(60)
    expect(p.figure).toBe(20)
    expect(p.exercise).toBe(90)
    expect(studySeconds(md)).toBeCloseTo(Object.values(p).reduce((a, b) => a + b, 0))
  })
})
