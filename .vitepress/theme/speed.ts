// The reader's speed model (forecast.ts), shared by the lesson header and the progress page.
import { computed } from 'vue'
import { data } from '../data/site.data'
import { progress } from '@gv/progress'
import { fitSpeed, MIN_SAMPLES, pageRange } from '@gv/forecast'
import { formatMinutesRange } from '../../packages/content/reading'

/** Pages done with tracked time teach the speed, except pages opened before tracking began (their time is incomplete). */
export const studied = computed(() => data.pages
  .filter(p => progress.done[p.path] && progress.time[p.path] && !progress.untracked[p.path])
  .map(p => ({ parts: p.parts, seconds: progress.time[p.path] })))
export const speed = computed(() => fitSpeed(studied.value))
/** pages still to study before the estimates become the reader's own */
export const pagesNeeded = computed(() => Math.max(0, MIN_SAMPLES - speed.value.n))

/** "12–18 min" for the page at `path`, from the reader's speed; undefined while there is too little data or for a lecture page. */
export function personalTime(path: string): string | undefined {
  const p = data.pages.find(x => x.path === path)
  if (!p || pagesNeeded.value) return undefined
  const [lo, hi] = pageRange(p.parts, speed.value)
  return formatMinutesRange(lo / 60, hi / 60)
}

export const needText = (k: number) => `${k} more ${k === 1 ? 'page' : 'pages'}`
