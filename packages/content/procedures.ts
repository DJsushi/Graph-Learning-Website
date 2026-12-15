// content/procedures.yaml: what each procedure called in pseudocode does, for the tooltips on procedure names (markdown.ts, ProcTip.vue).
import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'

export interface ProcInfo {
  description: string
  cost?: string
  ref: string           // the container id (or page path) that defines the procedure
}
export interface Procedure extends ProcInfo {
  name: string
  in?: Record<string, ProcInfo>   // algorithm container id -> the meaning of the name in that algorithm's pseudocode
}

export function loadProcedures(root: string): Procedure[] {
  const file = path.join(root, 'content', 'procedures.yaml')
  return fs.existsSync(file) ? (matter as any).engines.yaml.parse(fs.readFileSync(file, 'utf8')) ?? [] : []
}

/** The meaning of `name` in the pseudocode of algorithm container `alg`: its override there, else the default entry. */
export function lookupProcedure(procs: Procedure[], name: string, alg?: string): (ProcInfo & { name: string }) | undefined {
  const p = procs.find(x => x.name === name)
  if (!p) return undefined
  const o = alg ? p.in?.[alg] : undefined
  return o ? { name, ...o } : { name, description: p.description, cost: p.cost, ref: p.ref }
}

/** Names of the procedures called in pseudocode, as the tokeniser marks them (markdown.ts highlightPseudo; a test keeps the two in step):
 * a capitalised name of 3+ characters directly followed by "(", outside // comments. */
export function procedureCalls(code: string): string[] {
  return code.split('\n').flatMap(line => [...line.split('//')[0].matchAll(/(?<![\p{L}\p{N}_])([A-Z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)*)\(/gu)].map(m => m[1]).filter(n => n.length >= 3))
}
