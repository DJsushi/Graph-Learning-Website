// Everything this browser keeps for the reader, as one file to carry to another browser: progress (reading history, study
// times behind the speed model, flashcards, exercises, exam date), settings, where reading stopped, and the playground graph.
// The mock-exam timer and the playground's panel sizes stay behind: they belong to one sitting and one screen.
import { importProgress, loadProgress, progress } from './progress'
import { KEY as READING, prunePlaces, type Place } from './reading'
import { applySettings, loadSettings, saveSettings, settings } from './settings'

const APP = 'graph-atlas-backup'
const VERSION = 1
const PLAYGROUND = 'graph-atlas-playground-v1' // STORE in Playground.vue

const get = (k: string) => { try { return window.localStorage.getItem(k) } catch { return null } }
const set = (k: string, v: string) => { try { window.localStorage.setItem(k, v) } catch { /* storage unavailable */ } }
const places = (now: number): Record<string, Place> => { try { return prunePlaces(JSON.parse(get(READING) ?? '{}'), now) } catch { return {} } }

export function exportBackup(now = Date.now()): string {
  loadProgress()
  loadSettings()
  return JSON.stringify({
    app: APP, version: VERSION, exported: new Date(now).toISOString(),
    progress, settings, reading: places(now), playground: get(PLAYGROUND) ?? '',
  }, null, 2)
}

/** Brings a backup into this browser. Progress and reading places are merged (the newer entry wins, nothing here is lost),
 *  settings come from the file, and the playground graph only when this browser has none. A progress file from the older
 *  "Export progress" button still imports. Throws on anything else. */
export function importBackup(text: string, now = Date.now()) {
  const o = JSON.parse(text)
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('not a backup file')
  if (o.app !== APP) return importProgress(text)
  if (o.version !== VERSION) throw new Error('backup from another version')
  importProgress(JSON.stringify(o.progress ?? {}))
  loadSettings()
  applySettings(o.settings)
  saveSettings()
  const mine = places(now)
  for (const [path, p] of Object.entries(prunePlaces(o.reading, now))) if (!(mine[path]?.t >= p.t)) mine[path] = p
  set(READING, JSON.stringify(prunePlaces(mine, now)))
  if (typeof o.playground === 'string' && o.playground && !get(PLAYGROUND)) set(PLAYGROUND, o.playground)
}
