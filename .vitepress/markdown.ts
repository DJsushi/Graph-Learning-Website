// Markdown-it plugins for the course content (CONTENT_CONVENTIONS.md).
import path from 'node:path'
import katex from 'katex'
import container from 'markdown-it-container'
import { tex } from '@mdit/plugin-tex'
import type { MarkdownRenderer as MarkdownIt } from 'vitepress'
import {
  loadContent, REF_PATTERN, parseContainerInfo, resolveTarget, parseMarkRef, anchorId, KIND_NAMES, CONTAINER_TYPES, STATEMENT_TYPES, sourceTag,
  type ContentIndex,
} from '../packages/content/index'
import { loadProcedures, lookupProcedure } from '../packages/content/procedures'
import { ALGORITHMS, pseudocodeId } from '../packages/graph-core/src/algorithms'
import { parseKV } from '../packages/graph-core/src/dsl/parser'
import { KATEX_MACROS } from '../packages/graph-vue/src/katexMacros'
import { BASE } from './base'

export const ROOT = path.resolve(__dirname, '..')

export { KATEX_MACROS }

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function renderTex(content: string, displayMode: boolean, where = ''): string {
  try {
    const html = katex.renderToString(content, { displayMode, macros: { ...KATEX_MACROS }, throwOnError: true, strict: 'ignore', output: 'htmlAndMathml' })
    return displayMode ? `<div class="ga-math-block" v-pre>${html}</div>` : `<span v-pre>${html}</span>`
  } catch (e) {
    throw new Error(`KaTeX error${where ? ` in ${where}` : ''}: ${(e as Error).message} in "${content}"`)
  }
}

/** Render text containing $math$ (titles, labels). Everything else is escaped. */
export function inlineMath(text: string, where = ''): string {
  return text.split(/(\$[^$]+\$)/g).map(part =>
    part.startsWith('$') && part.endsWith('$') && part.length > 1 ? renderTex(part.slice(1, -1), false, where) : escapeHtml(part),
  ).join('')
}

/** Class that tints a [[ref]] link in the colour of its target's kind (custom.css a.ga-ref-*). */
export function refKindClass(type?: string): string {
  return type === 'definition' ? ' ga-ref-def' : type === 'algorithm' ? ' ga-ref-alg' : type && STATEMENT_TYPES.has(type) ? ' ga-ref-thm' : ''
}

function b64(s: string): string {
  return Buffer.from(s, 'utf8').toString('base64')
}

// One index per page render (S1): loadContent re-reads every content directory on each call.
const perRender = new WeakMap<object, ContentIndex>()
function contentFor(env: any): ContentIndex {
  if (!env || typeof env !== 'object') return loadContent(ROOT)
  let ix = perRender.get(env)
  if (!ix) perRender.set(env, ix = loadContent(ROOT))
  return ix
}

/** Replace [[target]] by markdown links, for text that is rendered at runtime (graph block captions etc.). Mark links stay: rich.ts renders them. */
export function linkRefs(index: ContentIndex, text: string): string {
  return text.replace(new RegExp(REF_PATTERN, 'g'), (all, t: string, label?: string) => {
    if (parseMarkRef(t.trim())) return all
    const r = resolveTarget(index, t.trim())
    return r ? `[${label ?? r.label}](${r.href})` : `[[${t}]]`
  })
}

// One pass over the escaped code part, IDE-like (custom.css .ga-pseudo): a control keyword; a capitalised name of 3+ characters
// (procedure call, data-structure operation, constant); a literal; a single-letter variable with subscript and primes; an operator.
const NB = '(?<![\\p{L}\\p{N}_])', NA = "(?![\\p{L}\\p{N}_'])"
const PSEUDO_TOKENS = new RegExp([
  `${NB}(foreach|for|while|if|then|else|return|do|repeat|until|break|times|and|or|not|in)${NA}`,
  `${NB}([A-Z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)*)${NA}`,
  `${NB}(\\d+(?:\\.\\d+)?|true|false|nil|null)${NA}|(∞|∅)`,
  // "a" is the English article in prose lines, not a variable
  `${NB}((?!a${NA})\\p{L}(?:_(?:\\{[^}]*\\}|[\\p{L}\\p{N}]+))?'*)${NA}`,
  '(←|:=|∈|∉|∪|∩|⊆|⊂|≠|≤|≥|&lt;|&gt;|=|\\+|−|·|×|∖|→)',
].join('|'), 'gu')
// data-structure operations get their own colour, a dotted underline and a tooltip naming the structure
const DS_OPS: Record<string, string> = {
  'MAKE-SET': 'union–find', 'FIND-SET': 'union–find', 'FIND': 'union–find', 'UNION': 'union–find',
  'INIT': 'priority queue', 'INSERT': 'priority queue', 'EXTRACT-MIN': 'priority queue', 'DECREASE-KEY': 'priority queue', 'IS-EMPTY': 'priority queue',
}

/** What a procedure name links to and shows in its tooltip (ProcTip.vue). */
export type ProcTip = { description: string; cost?: string; href: string }
export type ProcLookup = (name: string) => ProcTip | undefined

/** Procedure tooltips for the pseudocode of algorithm container `alg` (content/procedures.yaml). */
export function procLookup(index: ContentIndex, alg?: string): ProcLookup {
  const procs = loadProcedures(ROOT)
  return name => {
    const p = lookupProcedure(procs, name, alg)
    const r = p && resolveTarget(index, p.ref)
    return p && r ? { description: p.description, cost: p.cost, href: BASE + r.href.slice(1) } : undefined
  }
}

export function highlightPseudo(html: string, proc?: ProcLookup): string {
  return html.replace(PSEUDO_TOKENS, (word, kw?: string, name?: string, lit?: string, sym?: string, v?: string, op?: string, at = 0) => {
    if (kw) return `<span class="ga-kw">${kw}</span>`
    if (lit || sym) return `<span class="ga-const">${word}</span>`
    if (v) return `<span class="ga-var">${v.replace(/_(?:\{([^}]*)\}|([\p{L}\p{N}]+))/u, (_, a, b) => `<sub>${a ?? b}</sub>`)}</span>`
    if (op) return `<span class="ga-op">${op}</span>`
    if (name!.length < 3) return `<span class="ga-var">${name}</span>`
    const call = html[at + name!.length] === '('
    const ds = call ? DS_OPS[name!] : undefined
    // data-proc: a stable hook for procedure tooltips; a registered procedure becomes a link to its definition with the tooltip text in data-*
    const tip = call ? proc?.(name!) : undefined
    if (tip) return `<a class="ga-proc${ds ? ' ga-ds' : ''}" data-proc="${name}" href="${escapeHtml(tip.href)}" data-tip="${escapeHtml(tip.description)}"${tip.cost ? ` data-cost="${escapeHtml(tip.cost)}"` : ''}>${name}</a>`
    if (ds) return `<span class="ga-proc ga-ds" data-proc="${name}" title="${ds} operation">${name}</span>`
    if (call) return `<span class="ga-proc" data-proc="${name}">${name}</span>`
    // an all-caps word that is not called: a constant or a named result (NOT GRAPHIC, MST)
    return /^[A-Z0-9-]+$/.test(name!) ? `<span class="ga-const">${name}</span>` : word
  })
}

export function renderPseudo(code: string, proc?: ProcLookup): string {
  const lines = code.replace(/\s+$/, '').split('\n').map(line => {
    let label = ''
    const m = /^(.*?)(\/\/.*?)?@([\w-]+)\s*$/.exec(line)
    let text = line
    if (m) {
      label = m[3]
      const comment = (m[2] ?? '').replace(/^\/\/\s*/, '').trim()
      text = m[1].replace(/\s+$/, '') + (comment ? `   // ${comment}` : '')
    }
    const [codePart, ...commentParts] = text.split('//')
    let html = highlightPseudo(escapeHtml(codePart), proc)
    if (commentParts.length) html += `<span class="ga-pseudo-comment">//${escapeHtml(commentParts.join('//'))}</span>`
    // the player marks the current line by replacing exactly `<span class="ga-line" data-label="…">` (PlayerWidget.vue)
    if (!label && !html.trim()) return '<span class="ga-line ga-blank"> </span>'
    return `<span class="ga-line"${label ? ` data-label="${label}"` : ''}>${html || ' '}</span>`
  })
  return `<pre class="ga-pseudo" v-pre><code>${lines.join('\n')}</code></pre>`
}

export function setupMarkdown(md: MarkdownIt) {
  // ---- math ----
  md.use(tex as any, {
    delimiters: 'dollars',
    render: (content: string, displayMode: boolean, env: any) => renderTex(content, displayMode, env?.relativePath),
  })

  // $$…$$ inside a line (the plugin only takes it on lines of its own): display-style math that stays in the paragraph
  md.inline.ruler.before('math_inline_dollar', 'ga_inline_display', (state, silent) => {
    const m = /^\$\$([^$\n]+)\$\$/.exec(state.src.slice(state.pos))
    if (!m) return false
    if (!silent) state.push('html_inline', '', 0).content = renderTex(`\\displaystyle ${m[1]}`, false, state.env?.relativePath)
    state.pos += m[0].length
    return true
  })

  // HTML comments (<!-- REVIEW: … -->) are notes for authors. At the start of a line one opens a raw HTML block, so the rest of
  // that line rendered unparsed and a comment line split its paragraph: drop them before parsing, with their line when alone on it.
  md.core.ruler.after('normalize', 'ga_comments', state => {
    // (?!-->) keeps a match inside one comment: a lazy [\s\S]*? would run on to the -->\n of a later one
    state.src = state.src.replace(/^[ \t]*<!--(?:(?!-->)[\s\S])*-->[ \t]*\n/gm, '').replace(/<!--[\s\S]*?-->/g, '')
  })

  // containers open at the current token (the container rules below push and pop)
  const opened: { type: string; id?: string }[] = []

  // ---- fences: graph and pseudo ----
  const fence = md.renderer.rules.fence!
  md.renderer.rules.fence = (tokens, idx, options, env, self) => {
    const token = tokens[idx]
    const info = token.info.trim()
    if (/^graph(\s|$)/.test(info)) {
      const index = contentFor(env)
      const kv: Record<string, string> = {}
      info.slice(5).replace(/([A-Za-z_][\w-]*)\s*=\s*("([^"]*)"|\S+)/g, (_, k, v, q) => (kv[k] = q ?? v, ''))
      const algo = /^algo:\s*(\S+)/m.exec(token.content)?.[1]
      const pseudoId = algo && ALGORITHMS[algo] ? pseudocodeId(ALGORITHMS[algo], parseKV(/^params:(.*)$/m.exec(token.content)?.[1] ?? '')) : undefined
      const pseudo = pseudoId ? index.pseudocode.get(pseudoId) : undefined
      const payload = {
        id: kv.id, info: kv, source: linkRefs(index, token.content),
        pseudocode: pseudo ? { id: pseudoId, html: renderPseudo(pseudo, procLookup(index, pseudoId)).replace(' v-pre', '') } : undefined,
      }
      const anchor = kv.id ? ` id="fig-${anchorId(kv.id)}"` : ''
      return `<div class="ga-figure-anchor"${anchor}><GraphBlock data="${b64(JSON.stringify(payload))}" /></div>\n`
    }
    // the tooltips follow the meaning of a procedure name in the enclosing algorithm
    if (/^pseudo(\s|$)/.test(info)) return renderPseudo(token.content, procLookup(contentFor(env), opened.findLast(o => o.type === 'algorithm')?.id))
    return fence(tokens, idx, options, env, self)
  }

  // ---- [[refs]] ----
  md.inline.ruler.before('link', 'ga_ref', (state, silent) => {
    const src = state.src.slice(state.pos)
    const m = new RegExp('^' + REF_PATTERN).exec(src)
    if (!m) return false
    if (!silent) {
      const index = contentFor(state.env)
      const mark = parseMarkRef(m[1].trim())
      const r = mark ? undefined : resolveTarget(index, m[1].trim())
      if (mark && m[2]) {
        // a mark link spotlights part of a figure (MarkLink.vue); the validator checks figure, mark and page
        const t = state.push('html_inline', '', 0)
        t.content = `<MarkLink fig="${escapeHtml(mark.fig)}" mark="${escapeHtml(mark.mark)}">${state.md.renderInline(m[2], state.env)}</MarkLink>`
      } else if (r) {
        const open = state.push('link_open', 'a', 1)
        open.attrs = [['href', r.href], ['class', `ga-ref${refKindClass(index.byId.get(m[1].trim())?.type)}`]]
        const t = state.push('html_inline', '', 0)
        // a custom label is Markdown (*B*(*T*), $k$); a default label is a title with $math$ only
        t.content = m[2] ? state.md.renderInline(m[2], state.env) : inlineMath(r.label)
        state.push('link_close', 'a', -1)
      } else {
        const t = state.push('html_inline', '', 0)
        t.content = `<span class="ga-ref-broken">[[${escapeHtml(m[1])}]]</span>`
      }
    }
    state.pos += m[0].length
    return true
  })

  // ---- containers ----
  for (const type of CONTAINER_TYPES) {
    // markdown-it-container's types target a different markdown-it version than VitePress bundles
    md.use(container as any, type, {
      validate: (params: string) => params.trim().split(/[\s{]/)[0] === type,
      render: (tokens: any[], idx: number, _o: any, env: any) => {
        const tok = tokens[idx]
        if (tok.nesting === 1) {
          opened.push({ type, id: parseContainerInfo(tok.info.trim().slice(type.length)).id })
          return openContainer(type, tok.info.trim().slice(type.length), env, tok)
        }
        opened.pop()
        return closeContainer(type, tok)
      },
    })
  }

  // ---- walkthroughs (CONTENT_CONVENTIONS.md §9) and proofs: source length and walkthrough, for proofOnConceptPage ----
  // A walkthrough with for= belongs to the next top-level proof of that statement (§8: walkthrough, then the proof).
  // The last walkthrough of that proof gets the "This proof uses" line.
  md.core.ruler.push('ga_proof_meta', state => {
    const src = state.src.split('\n')
    const waiting: { for: string; close: any }[] = []
    let wt: { open: any; steps: any[]; closes: any[] } | undefined
    let statement: string | undefined
    for (const t of state.tokens) {
      if (wt) {
        const inner = t.level === wt.open.level + 1
        if (inner && t.type === 'fence' && /^graph(\s|$)/.test(t.info.trim())) wt.open.meta.figure = true
        if (inner && t.type === 'container_step_open') wt.steps.push(t)
        if (inner && t.type === 'container_step_close') wt.closes.push(t)
        if (t.type === 'container_walkthrough_close' && t.level === wt.open.level) {
          const live = wt.open.meta.figure
          wt.steps.forEach((s, i) => (s.meta = { index: i, first: i === 0, live }))
          wt.closes.forEach((c, i) => (c.meta = { last: i === wt!.closes.length - 1, live }))
          t.meta = { figure: live }
          const f = wt.open.meta.for
          if (f) waiting.push({ for: f, close: t })
          wt = undefined
        }
        continue
      }
      const open = /^container_(\w+)_open$/.exec(t.type)?.[1]
      const info = () => parseContainerInfo(t.info.trim().slice(open!.length))
      if (open === 'walkthrough') { wt = { open: t, steps: [], closes: [] }; t.meta = { figure: false, for: info().attrs.for }; continue }
      if (open && t.level === 0 && STATEMENT_TYPES.has(open)) statement = info().id
      if (open === 'proof') {
        let walkthrough = false
        if (t.level === 0) {
          const proves = info().attrs.for ?? statement
          const mine = waiting.filter(w => w.for === proves)
          if (mine.length) {
            walkthrough = true
            for (const w of mine) waiting.splice(waiting.indexOf(w), 1)
            if (t.map) mine.at(-1)!.close.meta.uses = proofUses(contentFor(state.env), src.slice(t.map[0], t.map[1]).join('\n'), proves)
          }
        }
        t.meta = { lines: t.map ? t.map[1] - t.map[0] - 1 : 0, walkthrough }
      }
    }
  })

  // ---- quizzes: task-list choices and `answer:` lines ----
  md.core.ruler.push('ga_quiz', state => {
    const toks = state.tokens
    let quiz: any
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i]
      if (t.type === 'container_quiz_open') { quiz = t; quiz.meta = { answer: undefined, tolerance: undefined }; continue }
      if (t.type === 'container_quiz_close') { quiz = undefined; continue }
      if (!quiz) continue
      if (t.type === 'bullet_list_open') t.attrJoin('class', 'ga-choices')
      if (t.type === 'inline') {
        const m = /^\[( |x|X)\]\s+/.exec(t.content)
        if (m && toks[i - 2]?.type === 'list_item_open') {
          toks[i - 2].attrSet('data-correct', m[1] === ' ' ? 'false' : 'true')
          toks[i - 2].attrJoin('class', 'ga-choice')
          t.content = t.content.slice(m[0].length)
          // the choice is a flex box (custom.css): without its <p>, the spaces between words and math collapse ("so$G$has")
          if (toks[i - 1]?.type === 'paragraph_open') toks[i - 1].hidden = toks[i + 1].hidden = false
          const first = t.children?.[0]
          if (first?.type === 'text') first.content = first.content.replace(/^\[( |x|X)\]\s+/, '')
        }
        const a = /^answer:\s*(.+)$/m.exec(t.content)
        const tol = /^tolerance:\s*(.+)$/m.exec(t.content)
        if (a || tol) {
          if (a) quiz.meta.answer = a[1].trim()
          if (tol) quiz.meta.tolerance = tol[1].trim()
          t.children = []
          t.content = ''
          if (toks[i - 1]?.type === 'paragraph_open') toks[i - 1].hidden = true
          if (toks[i + 1]?.type === 'paragraph_close') toks[i + 1].hidden = true
        }
      }
    }
  })
}

/** Concept pages (CONTENT_CONVENTIONS.md §4.3): a proof of more than 10 source lines, or one with a walkthrough, renders closed. */
export function proofOnConceptPage(lines: number, walkthrough: boolean): { closed: boolean; summary: string } {
  return { closed: walkthrough || lines > 10, summary: walkthrough ? 'Compact proof' : 'Proof' }
}

/** The entries a proof links to ([[refs]]), except the statement it proves and claims it states itself: links for "This proof uses". */
export function proofUses(index: ContentIndex, proof: string, proves?: string): string[] {
  const own = new Set([...proof.matchAll(/\{[^}]*#([\w:.\-']+)/g)].map(m => m[1]))
  const ids = new Set([...proof.matchAll(new RegExp(REF_PATTERN, 'g'))].map(m => m[1].trim()))
  return [...ids].filter(id => id !== proves && !own.has(id) && index.byId.has(id)).map(id => {
    const r = resolveTarget(index, id)!
    return `<a class="ga-ref${refKindClass(index.byId.get(id)!.type)}" href="${BASE}${r.href.slice(1)}">${inlineMath(r.label)}</a>`
  })
}

function openContainer(type: string, rest: string, env: any, tok: any): string {
  // a walkthrough with a figure drives it from its steps (Walkthrough.vue); without one it is a numbered list
  if (type === 'walkthrough') return tok.meta?.figure ? '<Walkthrough>\n' : '<div class="ga-walkthrough ga-wt-plain">\n'
  if (type === 'step' && tok.meta) return `${tok.meta.first ? '<ol class="ga-wt-steps">' : ''}${tok.meta.live ? `<WalkthroughStep :index="${tok.meta.index}">` : '<li class="ga-wt-step">'}\n`
  const index = contentFor(env)
  const { id, attrs } = parseContainerInfo(rest)
  const where = env?.relativePath ?? ''
  const name = KIND_NAMES[type] ?? type
  const c = id ? index.byId.get(id) : undefined
  const title = attrs.title ? `<span class="ga-box-title">${inlineMath(attrs.title, where)}</span>` : ''
  const extra = attrs.extra === 'true' ? ' <span class="ga-badge" title="Not covered in the lectures; added for completeness">beyond the lectures</span>' : ''
  const anchor = id ? ` id="${anchorId(id)}"` : ''
  switch (type) {
    case 'proof': {
      const concept = env?.frontmatter?.chapter ? proofOnConceptPage(tok.meta?.lines ?? 0, !!tok.meta?.walkthrough) : undefined
      const t = attrs.title ? inlineMath(attrs.title, where) : concept?.summary ?? 'Proof'
      const closed = concept ? concept.closed : env?.frontmatter?.referencePage
      return `<details class="ga-proof"${closed ? '' : ' open'}><summary>${t}</summary><div class="ga-proof-body">\n`
    }
    case 'hint':
    case 'solution':
    case 'explanation':
      if (type === 'explanation') return `<div class="ga-quiz-explanation"><div class="ga-quiz-explanation-head">Explanation</div>\n`
      return `<details class="ga-reveal ga-${type}"><summary>${name}</summary><div>\n`
    case 'quiz': {
      const meta = tok.meta ?? {}
      const props = [`qid="${id ?? ''}"`]
      if (meta.answer !== undefined) props.push(`answer="${escapeHtml(meta.answer)}"`)
      if (meta.tolerance !== undefined) props.push(`tolerance="${escapeHtml(meta.tolerance)}"`)
      return `<QuizBlock ${props.join(' ')}>\n`
    }
    default: {
      const kindClass = STATEMENT_TYPES.has(type) && type !== 'claim' ? ' ga-statement' : ''
      const diff = attrs.difficulty ? ` <span class="ga-difficulty" title="difficulty ${attrs.difficulty} of 3">${'●'.repeat(Number(attrs.difficulty))}${'○'.repeat(3 - Number(attrs.difficulty))}</span>` : ''
      const back = env?.frontmatter?.referencePage && c ? ` <a class="ga-box-source" href="${BASE}${c.lesson.path}#${anchorId(id!)}">${c.lesson.kind === 'concept' ? c.lesson.title : `in lesson ${c.lesson.course === 'theory' ? 'T' : 'A'}${c.lesson.lecture}`}</a>` : ''
      const copy = id ? ` <button type="button" class="ga-copy-link" data-copy="${anchorId(id)}" aria-label="Copy link to this entry">Link</button>` : ''
      const dataId = id ? ` data-ref="${escapeHtml(id)}"` : ''
      // the page's main result: its first top-level theorem or algorithm (concept pages only; there is no content flag for it)
      const key = !!env?.frontmatter?.chapter && tok.level === 0 && (type === 'theorem' || type === 'algorithm') && !env.gaKeyDone
      if (key) env.gaKeyDone = true
      const cls = `ga-box ga-${type}${kindClass}${attrs.extra === 'true' ? ' ga-extra' : ''}${key ? ' ga-key' : ''}`
      const src = attrs.source && sourceTag(attrs.source)
      const srcTag = src ? ` <span class="ga-box-src" title="Where this is in the course material">${escapeHtml(src)}</span>` : ''
      const keyTag = key ? '<span class="ga-key-tag">Key result</span>' : ''
      const head = `<span class="ga-box-kind">${name}</span>${title ? ' · ' + title : ''}${keyTag}${srcTag}`
      // topic pages: the head is an h4 with the anchor, on one line, so the local search indexes each entry
      if (env?.frontmatter?.topicPage && c && !c.parentId && (kindClass || type === 'definition' || type === 'algorithm')) {
        const a = anchorId(id!)
        return `<div class="${cls}"${dataId}><div class="ga-box-head"><h4 id="${a}" tabindex="-1">${head} <a class="header-anchor" href="#${a}" aria-label="Permalink">&#8203;</a></h4>${diff}${extra}${back}${copy}</div><div class="ga-box-body">\n`
      }
      return `<div class="${cls}"${anchor}${dataId}><div class="ga-box-head">${head}${diff}${extra}${back}${copy}</div><div class="ga-box-body">\n`
    }
  }
}

function closeContainer(type: string, tok: any): string {
  if (type === 'walkthrough') {
    const uses = tok.meta?.uses?.length ? `<p class="ga-wt-uses">This proof uses: ${tok.meta.uses.join(', ')}</p>\n` : ''
    return `${tok.meta?.figure ? '</Walkthrough>' : '</div>'}\n${uses}`
  }
  if (type === 'step' && tok.meta) return `${tok.meta.live ? '</WalkthroughStep>' : '</li>'}${tok.meta.last ? '</ol>' : ''}\n`
  switch (type) {
    case 'proof': return '<span class="ga-qed" aria-label="end of proof">∎</span></div></details>\n'
    case 'hint': case 'solution': return '</div></details>\n'
    case 'explanation': return '</div>\n'
    case 'quiz': return '</QuizBlock>\n'
    default: return '</div></div>\n'
  }
}
