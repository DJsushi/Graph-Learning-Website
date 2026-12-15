// Validates content/: container ids, [[refs]], graph blocks (DSL parse), and registry names (algo/check/live).
// Exits with code 1 on errors. Run: npm run validate
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadContent, loadTopics, resolveTarget, sourceTag, parseMarkRef, REF_PATTERN } from '../packages/content/index'
import { markRefErrors } from '../packages/content/marks'
import { REFERENCE_KINDS } from '../packages/content/pages'
import { entryHashes, lockErrors } from '../packages/content/lock'
import { structureChecks } from '../packages/content/structure'
import { budgetChecks } from '../packages/content/budget'
import { loadProcedures, lookupProcedure, procedureCalls } from '../packages/content/procedures'
import { parseGraph, parseCall, parseKV } from '../packages/graph-core/src/dsl/parser'
import { ALGORITHMS, pseudocodeId } from '../packages/graph-core/src/algorithms'
import { PREDICATES } from '../packages/graph-core/src/predicates'
import { PROPERTIES } from '../packages/graph-core/src/properties'
import { positioned } from '../packages/graph-vue/src/positions'
import { toScreen } from '../packages/graph-vue/src/geometry'
import { computeBox } from '../packages/graph-vue/src/viewbox'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const index = loadContent(root)
const errors: string[] = []
const warnings: string[] = []
const lint: string[] = []
const where = (file: string, line?: number) => `${path.relative(root, file)}${line ? `:${line}` : ''}`

for (const p of index.problems) errors.push(`${p.lesson ? where(p.lesson.file, p.line) : ''} ${p.message}`)

// Entry lock: statements and proofs must keep their text (see scripts/lock-entries.ts).
const lockFile = path.join(root, 'content/entries.lock.json')
if (fs.existsSync(lockFile)) errors.push(...lockErrors(JSON.parse(fs.readFileSync(lockFile, 'utf8')), entryHashes(index)))
else errors.push('content/entries.lock.json is missing (node --import tsx scripts/lock-entries.ts)')

const structure = structureChecks(root, index, loadTopics(root))
errors.push(...structure.errors)
warnings.push(...structure.warnings)
const budget = budgetChecks(root, index)
errors.push(...budget.errors)
warnings.push(...budget.warnings)

for (const c of index.containers) {
  if (c.attrs.source && !sourceTag(c.attrs.source))
    errors.push(`${where(c.lesson.file, c.line)} source="${c.attrs.source}" should be "<theory|algorithms>/<document> p<page>", e.g. theory/2026-09-29 p1–2`)
}

// Procedure registry (content/procedures.yaml): every ref resolves; every procedure called in pseudocode has an entry.
const procedures = loadProcedures(root)
for (const p of procedures) {
  for (const [alg, info] of [['', p], ...Object.entries(p.in ?? {})] as const) {
    const at = `content/procedures.yaml ${p.name}${alg ? ` in ${alg}` : ''}:`
    if (!resolveTarget(index, info.ref)) errors.push(`${at} unknown ref ${info.ref}`)
    if (alg && index.byId.get(alg)?.type !== 'algorithm') errors.push(`${at} ${alg} is not an algorithm container`)
    if (!info.description || info.description.split(/\s+/).length > 20) errors.push(`${at} description must be one line of at most 20 words`)
  }
}
for (const [alg, code] of index.pseudocode) {
  for (const name of new Set(procedureCalls(code)))
    if (!lookupProcedure(procedures, name, alg)) warnings.push(`${where(index.byId.get(alg)!.lesson.file, index.byId.get(alg)!.line)} [${alg}] procedure ${name} has no entry in content/procedures.yaml`)
}

for (const r of index.refs) {
  if (!parseMarkRef(r.target) && !resolveTarget(index, r.target)) errors.push(`${where(r.lesson.file, r.line)} broken reference [[${r.target}]]`)
}

// A [[ that is not a whole ref (a stray ], a newline in the label) reaches the page as raw text; so does a heading {#id} (attrs are off).
// A ref may wrap onto the next line, so refs are cut out of the whole source (newlines kept for the line numbers).
for (const l of index.lessons) l.source.replace(new RegExp(REF_PATTERN, 'g'), r => r.replace(/[^\n]/g, ' ')).split('\n').forEach((line, i) => {
  if (/\[\[|\]\]/.test(line)) errors.push(`${where(l.file, i + 1)} [[ or ]] outside a whole [[ref]] renders as raw text`)
  if (/^#{1,6} .*\{#[\w-]+\}\s*$/.test(line)) errors.push(`${where(l.file, i + 1)} heading {#id} is not supported and renders as raw text`)
})

const resolveFigure = (id: string, panel?: number) => {
  const f = index.figureById.get(id)
  if (!f) return undefined
  return parseGraph(f.source, f.info).panels[(panel ?? 1) - 1]?.graph
}

const marksOf = (f: { source: string; info: Record<string, string> }) => {
  const names = new Set<string>()
  for (const p of parseGraph(f.source, f.info, { resolveFigure }).panels)
    for (const g of [p.graph, ...p.steps.map(s => s.graph)]) for (const n of Object.keys(g.marks)) names.add(n)
  return names
}
for (const e of markRefErrors(index, marksOf)) errors.push(`${where(e.lesson.file, e.line)} ${e.message}`)

const WIDGETS = new Set(['figure', 'player', 'editable', 'exercise', 'stepper'])
for (const f of index.figures) {
  const doc = parseGraph(f.source, f.info, { resolveFigure })
  const at = (line: number) => where(f.lesson.file, f.line + line)
  for (const e of doc.errors) errors.push(`${at(e.line)} [${f.id}] ${e.message}`)
  for (const w of doc.warnings) warnings.push(`${at(w.line)} [${f.id}] ${w.message}`)
  const widget = f.info.widget ?? 'figure'
  if (!WIDGETS.has(widget)) errors.push(`${where(f.lesson.file, f.line)} [${f.id}] unknown widget ${widget}`)
  if (!doc.directives.caption && widget !== 'exercise') warnings.push(`${where(f.lesson.file, f.line)} [${f.id}] no caption`)
  // natural size over ~1000x538 units shrinks below 26px circles / 14px labels at 1366x768 (see CONTENT_CONVENTIONS: figure size)
  if (widget === 'figure' || widget === 'stepper') {
    for (const [i, p] of doc.panels.entries()) {
      const g = positioned(p.graph)
      const b = computeBox(g.vertices.map(v => toScreen(v.x ?? 0, v.y ?? 0)), {
        hasVertices: g.vertices.length > 0, labelsInside: true, hasGroups: g.groups.length > 0, hasBadges: false,
        hasLoops: g.edges.some(e => !e.hyper && e.tail[0] === e.head[0]),
      })
      if (b.w > 1000 || b.h > 538) warnings.push(`${where(f.lesson.file, f.line)} [${f.id}] panel ${i + 1} is ${Math.round(b.w)}x${Math.round(b.h)} units: it will be drawn below the minimum size; split it or move vertices closer`)
    }
  }
  const algo = doc.directives.algo?.[0]
  if (algo && !ALGORITHMS[algo]) errors.push(`${where(f.lesson.file, f.line)} [${f.id}] unknown algorithm ${algo}`)
  if (algo && ALGORITHMS[algo]) {
    const code = index.pseudocode.get(pseudocodeId(ALGORITHMS[algo], parseKV(doc.directives.params?.[0] ?? '')))
    for (const label of ALGORITHMS[algo].labels ?? []) {
      if (code && !code.includes(`@${label}`)) errors.push(`${where(f.lesson.file, f.line)} [${f.id}] pseudocode of ${algo} lacks @${label}`)
    }
  }
  for (const c of doc.directives.check ?? []) {
    const { name } = parseCall(c)
    if (!PREDICATES[name]) errors.push(`${where(f.lesson.file, f.line)} [${f.id}] unknown predicate ${name}`)
  }
  for (const l of doc.directives.live ?? []) {
    for (const name of l.split(',').map(s => s.trim()).filter(Boolean))
      if (!PROPERTIES[name]) errors.push(`${where(f.lesson.file, f.line)} [${f.id}] unknown live property ${name}`)
  }
  if (widget === 'exercise' && !doc.directives.task) errors.push(`${where(f.lesson.file, f.line)} [${f.id}] exercise without task`)
}

for (const u of index.unclear) warnings.push(`${where(u.lesson.file, u.line)} SOURCE UNCLEAR: ${u.text}`)
for (const l of index.lessons) if (l.status === 'draft') warnings.push(`${where(l.file)} status: draft`)

// Lint: every reference entry has an attached intuition.
const refTypes = new Set(Object.values(REFERENCE_KINDS).flatMap(k => k.types))
const entries = index.containers.filter(c => refTypes.has(c.type) && c.id && !c.parentId)
const explained = new Set(index.containers.filter(c => c.type === 'intuition').map(c => c.forId))
for (const c of entries) if (!explained.has(c.id)) lint.push(`${where(c.lesson.file, c.line)} ${c.id} has no intuition`)

// Topic map: every reference entry in exactly one topic, no unknown ids.
const topicOf = new Map<string, string>()
const topicsFile = 'content/topics.yaml'
for (const t of loadTopics(root)) {
  for (const id of t.ids ?? []) {
    const c = index.byId.get(id)
    if (!c || !refTypes.has(c.type) || c.parentId) errors.push(`${topicsFile} [${t.slug}] ${id} is not a reference entry`)
    else if (topicOf.has(id)) errors.push(`${topicsFile} ${id} in topics ${topicOf.get(id)} and ${t.slug}`)
    else topicOf.set(id, t.slug)
  }
}
for (const c of entries) if (!topicOf.has(c.id!)) errors.push(`${where(c.lesson.file, c.line)} ${c.id} is in no topic of ${topicsFile}`)

// Lint: a defined term mentioned in another section (## heading) must be linked there to one of its definitions.
// Terms of definitions marked basic=true (graph, vertex, edge, ...) are exempt; cross-course links are added by hand.
const definedBy = new Map<string, Set<string>>()
for (const c of index.containers) {
  if (c.type !== 'definition' || !c.id || !c.attrs.defines) continue
  for (const t of c.attrs.defines.split(',').map(s => s.trim()))
    if (t && !/[_({\\]/.test(t) && c.attrs.basic !== 'true') definedBy.set(t, (definedBy.get(t) ?? new Set()).add(c.id))
}
const terms = [...definedBy.keys()].sort((a, b) => b.length - a.length)
const termRe = new Map(terms.map(t => {
  const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return [t, new RegExp(`(?<![\\w-])${esc}(?:s|es)?(?![\\w-])`, /[A-Z]/.test(t) ? 'g' : 'gi')]
}))
for (const l of index.lessons) {
  if (l.kind === 'concept') continue   // CONTENT_CONVENTIONS 10: too noisy on concept pages
  const lines = l.source.split('\n')
  const sections: { start: number; text: string[] }[] = [{ start: 1, text: [] }]
  let fence = false
  lines.forEach((line, i) => {
    if (/^\s*(`{3,}|~{3,})/.test(line)) { fence = !fence; sections.at(-1)!.text.push(''); return }
    if (/^## /.test(line) && !fence) { sections.push({ start: i + 1, text: [] }); return }
    sections.at(-1)!.text.push(fence || /^(:{3,})|^#/.test(line) ? '' : line)
  })
  const fm = sections[0]
  fm.text = fm.text.map(() => '')   // frontmatter and title
  const defsIn = (s: typeof sections[number]) => {
    const end = s.start + s.text.length
    return new Set(index.containers.filter(c => c.lesson === l && c.type === 'definition' && c.line >= s.start && c.line <= end).map(c => c.id))
  }
  for (const s of sections) {
    const own = defsIn(s)
    const linked = new Set(index.refs.filter(r => r.lesson === l && r.line >= s.start && r.line <= s.start + s.text.length).map(r => r.target))
    let text = s.text.join('\n')
      .replace(/<!--[\s\S]*?-->/g, ' ').replace(/\$\$[\s\S]*?\$\$|\$[^$\n]*\$/g, ' ')
      .replace(/\[\[[^\]]*\]\]|\[[^\]]*\]\([^)]*\)|`[^`\n]*`|<[^>\n]*>/g, ' ')
    for (const t of terms) {
      const ids = new Set([...definedBy.get(t)!].filter(id => index.byId.get(id)!.lesson.course === l.course))
      if (!ids.size) continue
      const re = termRe.get(t)!
      re.lastIndex = 0
      const m = re.exec(text)
      if (!m) continue
      if (![...ids].some(id => own.has(id) || linked.has(id))) {
        const line = s.start + text.slice(0, m.index).split('\n').length
        lint.push(`${where(l.file, line)} "${t}" not linked to [[${[...ids][0]}]] in this section`)
      }
      text = text.replace(re, m => ' '.repeat(m.length))
    }
  }
}

for (const w of warnings) console.warn(`warning: ${w}`)
for (const w of lint) console.warn(`lint: ${w}`)
for (const e of errors) console.error(`error: ${e}`)
console.log(`\n${index.lessons.length} lessons, ${index.containers.length} containers, ${index.figures.length} figures, ${index.refs.length} references: ${errors.length} errors, ${warnings.length} warnings, ${lint.length} lint warnings`)
if (errors.length) process.exit(1)
