// Pseudocode HTML for every registered algorithm, for players outside the lessons (playground).
import path from 'node:path'
import { defineLoader } from 'vitepress'
import { loadContent } from '../../packages/content/index'
import { ALGORITHMS, pseudocodeId } from '../../packages/graph-core/src/algorithms'
import { procLookup, renderPseudo } from '../markdown'

declare const data: Record<string, string>
export { data }

export default defineLoader({
  watch: ['../../content/**/*.md', '../../content/procedures.yaml'],
  load() {
    const ix = loadContent(path.resolve(__dirname, '../..'))
    const out: Record<string, string> = {}
    for (const a of Object.values(ALGORITHMS)) {
      const code = ix.pseudocode.get(pseudocodeId(a))
      if (code) out[a.id] = renderPseudo(code, procLookup(ix, pseudocodeId(a))).replace(' v-pre', '')
    }
    return out
  },
})
