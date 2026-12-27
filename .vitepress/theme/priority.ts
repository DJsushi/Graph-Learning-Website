// Names of the exam priorities of concept pages (frontmatter `priority`).
// Not in site.data.ts: a data loader gives the browser only its `data`.
import type { Priority } from '../data/site.data'

export const PRIORITY_NAMES: Record<Priority, string> = { must: 'Must know', should: 'Should know', nice: 'Nice to know' }
