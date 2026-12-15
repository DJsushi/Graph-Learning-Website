// Names of the exam priorities of algorithms pages (frontmatter `priority`), for the course index and the progress page.
// Not in site.data.ts: a data loader gives the browser only its `data`.
import type { Priority } from '../data/site.data'

export const PRIORITY_NAMES: Record<Priority, string> = { must: 'Must know', should: 'Should know', nice: 'Nice to know' }
