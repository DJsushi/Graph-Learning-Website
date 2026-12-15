import { beforeEach, describe, expect, it } from 'vitest'

// a browser's localStorage, so the modules save and load as on the site
const store = new Map<string, string>()
;(globalThis as { window?: unknown }).window = {
  localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, String(v)) },
}
const { exportBackup, importBackup } = await import('@gv/backup')
const { progress, resetProgress, toggleDone, addStudyTime, markSolved } = await import('@gv/progress')
const { settings } = await import('@gv/settings')
const { getPlace, setPlace } = await import('@gv/reading')

const PLAY = 'graph-atlas-playground-v1'

describe('backup', () => {
  beforeEach(() => { resetProgress(); store.clear(); settings.animSpeed = 1; settings.recall = false })

  it('carries progress, settings, reading places and the playground to another browser', () => {
    toggleDone('theory/a')
    addStudyTime('theory/b', 120)
    settings.animSpeed = 1.5
    settings.recall = true
    setPlace('theory/b', { id: 'thm-x', offset: 40, label: 'Theorem' })
    store.set(PLAY, 'a -- b')
    const file = exportBackup()

    // the other browser has its own state
    resetProgress()
    store.clear()
    settings.animSpeed = 1
    settings.recall = false
    markSolved('ex-1')
    store.set(PLAY, 'x -- y')
    importBackup(file)

    expect(Object.keys(progress.done)).toEqual(['theory/a'])
    expect(progress.time['theory/b']).toBe(120)
    expect(progress.solved['ex-1']).toBeTruthy() // merged, not replaced
    expect(settings.animSpeed).toBe(1.5)
    expect(settings.recall).toBe(true)
    expect(JSON.parse(store.get('graph-atlas-settings-v1')!).recall).toBe(true)
    expect(getPlace('theory/b')?.id).toBe('thm-x')
    expect(store.get(PLAY)).toBe('x -- y') // this browser's graph is kept
    store.delete(PLAY)
    importBackup(file)
    expect(store.get(PLAY)).toBe('a -- b')
    expect(progress.time['theory/b']).toBe(120) // importing twice does not count time twice
  })

  it('imports a file from the older progress export and rejects other files', () => {
    importBackup(JSON.stringify({ done: { 'theory/a': 5 } }))
    expect(progress.done['theory/a']).toBe(5)
    expect(() => importBackup('[1]')).toThrow()
    expect(() => importBackup('not json')).toThrow()
    expect(() => importBackup(JSON.stringify({ app: 'graph-atlas-backup', version: 2 }))).toThrow()
  })

  it('ignores malformed settings and places', () => {
    importBackup(JSON.stringify({ app: 'graph-atlas-backup', version: 1, progress: {}, settings: { animSpeed: 'fast', recall: 3 }, reading: { p: { id: 1 } } }))
    expect(settings.animSpeed).toBe(1)
    expect(settings.recall).toBe(false)
    expect(getPlace('p')).toBeUndefined()
  })
})
