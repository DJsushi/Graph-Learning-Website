import { expect, it, vi } from 'vitest'
import { createMarkdownRenderer } from 'vitepress'
import * as content from '../index'
import { setupMarkdown, proofOnConceptPage, renderPseudo } from '../../../.vitepress/markdown'

vi.mock('../index', async importOriginal => {
  const real = await importOriginal<typeof import('../index')>()
  return { ...real, loadContent: vi.fn(real.loadContent) }
})

it('loads the content index once per page render, however many refs, figures and containers', async () => {
  const md = await createMarkdownRenderer(process.cwd(), { attrs: { disable: true }, config: m => setupMarkdown(m) })
  const load = vi.mocked(content.loadContent)
  load.mockClear()
  const html = md.render([
    'See [[def:graph]] and [[def:degree]].',
    '',
    '::: definition {#def:graph}',
    'Text with [[lem:handshake]].',
    ':::',
    '',
    '```graph id=a01-example-graph',
    'caption: [[def:graph]]',
    '```',
  ].join('\n'), { frontmatter: { course: 'theory' } })
  expect(html).toContain('class="ga-ref ga-ref-def">Definition')
  expect(load).toHaveBeenCalledTimes(1)
  md.render('[[def:graph]]', {})
  expect(load).toHaveBeenCalledTimes(2)
}, 30_000)

it('heads a box with kind, title and the source tag, without a number', async () => {
  const md = await createMarkdownRenderer(process.cwd(), { attrs: { disable: true }, config: m => setupMarkdown(m) })
  const html = md.render(['::: theorem {#thm:x title="Cut property" source="algorithms/01 p5"}', 'Text.', ':::'].join('\n'), { frontmatter: { course: 'theory' } })
  expect(html).toContain('<span class="ga-box-kind">Theorem</span> · <span class="ga-box-title">Cut property</span>')
  expect(html).toContain('Slides 01, p. 5')
  expect(html).not.toMatch(/Theorem [TA]?\d/)
}, 30_000)

it('closes long proofs on concept pages and keeps short ones open', async () => {
  const md = await createMarkdownRenderer(process.cwd(), { attrs: { disable: true }, config: m => setupMarkdown(m) })
  const proof = (n: number) => ['::: theorem {#thm:x}', 'T.', ':::', '', '::: proof', ...Array.from({ length: n }, (_, i) => `Line ${i}.`), ':::'].join('\n')
  const concept = { frontmatter: { chapter: 'trees' } }
  expect(md.render(proof(10), concept)).toContain('<details class="ga-proof" open><summary>Proof</summary>')
  expect(md.render(proof(11), concept)).toContain('<details class="ga-proof"><summary>Proof</summary>')
  // lecture pages keep today's behaviour
  expect(md.render(proof(11), { frontmatter: { lecture: 1 } })).toContain('<details class="ga-proof" open>')
}, 30_000)

it('names a proof with a walkthrough "Compact proof" and closes it', () => {
  expect(proofOnConceptPage(3, true)).toEqual({ closed: true, summary: 'Compact proof' })
  expect(proofOnConceptPage(3, false)).toEqual({ closed: false, summary: 'Proof' })
})

it('renders [[fig:id#mark|text]] as a MarkLink and leaves it out when the text is missing', async () => {
  const md = await createMarkdownRenderer(process.cwd(), { attrs: { disable: true }, config: m => setupMarkdown(m) })
  const html = md.render('See [[fig:a01-x#S|the $k$ edges]].', {})
  expect(html).toContain('<MarkLink fig="a01-x" mark="S">')
  expect(html).toContain('</MarkLink>')
  expect(md.render('See [[fig:a01-x#S]].', {})).toContain('ga-ref-broken')
}, 30_000)

it('renders a walkthrough with a figure as steps that drive it, and closes the proof it explains', async () => {
  const md = await createMarkdownRenderer(process.cwd(), { attrs: { disable: true }, config: m => setupMarkdown(m) })
  const page = (wtFor: string) => [
    '::: theorem {#thm:x}', 'T.', ':::', '',
    `:::: walkthrough {for=${wtFor}}`, '```graph id=a01-wt widget=stepper', 'a -- b', 'step: One.', 'step: Two.', '```', '',
    '::: step', 'First [[fig:a01-wt#S|the set]].', ':::', '', '::: step', 'Second.', ':::', '::::', '',
    '::: proof', 'By [[lem:handshake]] and [[thm:x]].', ':::',
  ].join('\n')
  const html = md.render(page('thm:x'), { frontmatter: { chapter: 'trees' } })
  expect(html).toContain('<Walkthrough>')
  expect(html).toMatch(/<ol class="ga-wt-steps"><WalkthroughStep :index="0">[\s\S]*<\/WalkthroughStep>\s*<WalkthroughStep :index="1">[\s\S]*<\/WalkthroughStep><\/ol>\s*<\/Walkthrough>/)
  expect(html).toContain('<details class="ga-proof"><summary>Compact proof</summary>')
  expect(html).toMatch(/<p class="ga-wt-uses">This proof uses: <a class="ga-ref ga-ref-thm" href="\/[^"]+">Lemma[^<]*<\/a><\/p>/)
  // a walkthrough for another statement leaves the proof alone
  const other = md.render(page('thm:y'), { frontmatter: { chapter: 'trees' } })
  expect(other).toContain('<details class="ga-proof" open><summary>Proof</summary>')
  expect(other).not.toContain('This proof uses')
}, 30_000)

it('renders a walkthrough without a figure as a numbered list', async () => {
  const md = await createMarkdownRenderer(process.cwd(), { attrs: { disable: true }, config: m => setupMarkdown(m) })
  const html = md.render([':::: walkthrough', '::: step', 'One.', ':::', '::: step', 'Two.', ':::', '::::'].join('\n'), {})
  expect(html).toMatch(/<div class="ga-walkthrough ga-wt-plain">\s*<ol class="ga-wt-steps"><li class="ga-wt-step">[\s\S]*<\/li>\s*<li class="ga-wt-step">[\s\S]*<\/li><\/ol>\s*<\/div>/)
  expect(html).not.toContain('Walkthrough')
}, 30_000)

it('typesets pseudocode like an IDE: keywords, procedures, data-structure operations, variables, literals, operators, comments', () => {
  const html = renderPseudo([
    'foreach v ∈ V(G) do MAKE-SET(v)   // @makeset',
    '',
    'if T < 3: return NOT GRAPHIC      // a note',
    'f ← AUGMENT(f, c, P)',
    "M ← ∞; G' ← G_st; return (v_{n−1}, v_n)",
    'find a vertex of minimal capacity',
  ].join('\n'))
  expect(html).toContain('<span class="ga-line" data-label="makeset"><span class="ga-kw">foreach</span> <span class="ga-var">v</span> <span class="ga-op">∈</span> <span class="ga-var">V</span>(<span class="ga-var">G</span>) <span class="ga-kw">do</span> ')
  expect(html).toContain('<span class="ga-proc ga-ds" data-proc="MAKE-SET" title="union–find operation">MAKE-SET</span>(<span class="ga-var">v</span>)')
  expect(html).toContain('<span class="ga-line ga-blank"> </span>')
  expect(html).toContain('<span class="ga-op">&lt;</span> <span class="ga-const">3</span>: <span class="ga-kw">return</span> <span class="ga-const">NOT</span> <span class="ga-const">GRAPHIC</span>')
  expect(html).toContain('<span class="ga-pseudo-comment">// a note</span>')
  expect(html).toContain('<span class="ga-proc" data-proc="AUGMENT">AUGMENT</span>(<span class="ga-var">f</span>, <span class="ga-var">c</span>, <span class="ga-var">P</span>)')
  expect(html).toContain('<span class="ga-const">∞</span>; <span class="ga-var">G\'</span> <span class="ga-op">←</span> <span class="ga-var">G<sub>st</sub></span>')
  expect(html).toContain('(<span class="ga-var">v<sub>n−1</sub></span>, <span class="ga-var">v<sub>n</sub></span>)')
  // prose words stay plain, the article "a" is not a variable
  expect(html).toContain('<span class="ga-line">find a vertex of minimal capacity</span>')
})

it('tints ref links by kind and marks the first top-level theorem or algorithm of a concept page as the key result', async () => {
  const md = await createMarkdownRenderer(process.cwd(), { attrs: { disable: true }, config: m => setupMarkdown(m) })
  const refs = md.render('[[def:graph]] [[lem:handshake]]', {})
  expect(refs).toContain('class="ga-ref ga-ref-def"')
  expect(refs).toContain('class="ga-ref ga-ref-thm"')
  const src = ['::: lemma {#lem:a}', 'A.', ':::', '', '::: theorem {#thm:b}', 'B.', ':::', '', '::: theorem {#thm:c}', 'C.', ':::'].join('\n')
  const html = md.render(src, { frontmatter: { course: 'theory', chapter: 'x' } })
  expect(html.match(/ga-key-tag/g)).toHaveLength(1)
  expect(html).toMatch(/class="ga-box ga-theorem ga-statement ga-key" id="thm-b"/)
  expect(md.render(src, { frontmatter: { course: 'theory', lecture: 1 } })).not.toContain('ga-key')
}, 30_000)

it('gives a pseudo fence the procedure tooltips of its enclosing algorithm', async () => {
  const md = await createMarkdownRenderer(process.cwd(), { attrs: { disable: true }, config: m => setupMarkdown(m) })
  const fence = ['```pseudo', 'AUGMENT(vw)', '```']
  const matching = md.render(['::: algorithm {#alg:matching-augment}', ...fence, ':::'].join('\n'), {})
  expect(matching).toMatch(/<a class="ga-proc" data-proc="AUGMENT" href="\/algorithms\/matchings\/alternating-trees#alg-matching-augment" data-tip="Swaps M[^"]*" data-cost="O\(n\)">/)
  const flows = md.render(fence.join('\n'), {})
  expect(flows).toContain('href="/algorithms/flows/augmenting-paths#alg-augment"')
}, 30_000)

it('renders the label of a link as Markdown, and a label may hold ] inside math', async () => {
  const md = await createMarkdownRenderer(process.cwd(), { attrs: { disable: true }, config: m => setupMarkdown(m) })
  const html = md.render('In [[fig:a01-x#B|*B*(*T*)]] and [[fig:a01-x#AX|$G[A \\cup X]$]] and [[def:graph|a *graph*]].', {})
  expect(html).toContain('<MarkLink fig="a01-x" mark="B"><em>B</em>(<em>T</em>)</MarkLink>')
  expect(html).toContain('<MarkLink fig="a01-x" mark="AX"><span v-pre><span class="katex">')
  expect(html).toContain('>a <em>graph</em></a>')
  expect(html).not.toMatch(/\[\[|\]\]|\*/)
}, 30_000)

it('keeps mark links in graph source for the runtime renderer', async () => {
  const md = await createMarkdownRenderer(process.cwd(), { attrs: { disable: true }, config: m => setupMarkdown(m) })
  const html = md.render(['```graph id=a01-x', 'caption: Fills of [[fig:a01-x#A|A(T)]], see [[def:graph]].', 'a -- b', '```'].join('\n'), {})
  const source = JSON.parse(Buffer.from(/data="([^"]+)"/.exec(html)![1], 'base64').toString()).source
  expect(source).toContain('[[fig:a01-x#A|A(T)]]')
  expect(source).toMatch(/see \[Definition[^\]]*\]\(\//)
}, 30_000)

it('drops HTML comments, so text after one on its line is still Markdown and a paragraph stays whole', async () => {
  const md = await createMarkdownRenderer(process.cwd(), { attrs: { disable: true }, config: m => setupMarkdown(m) })
  const html = md.render(['First line', '<!-- REVIEW: a -->', '<!-- REVIEW: b --> runs in $n$, *fast*.', 'Kept. <!-- c -->', 'Last.'].join('\n'), {})
  expect(html).toContain('Kept.')
  expect(html).not.toContain('REVIEW')
  expect(html).not.toContain('$')
  expect(html).toContain('<em>fast</em>')
  expect(html.match(/<p>/g)).toHaveLength(1)
}, 30_000)

it('typesets $$…$$ inside a line as display-style math in the paragraph', async () => {
  const md = await createMarkdownRenderer(process.cwd(), { attrs: { disable: true }, config: m => setupMarkdown(m) })
  const html = md.render('Adding up gives $$l \\le m.$$ As $t$ is reachable.', {})
  expect(html).not.toContain('$')
  expect(html).toMatch(/^<p>Adding up gives <span v-pre><span class="katex">/)
}, 30_000)

it('wraps the text of a quiz choice in a paragraph, so spaces around math survive the flex layout', async () => {
  const md = await createMarkdownRenderer(process.cwd(), { attrs: { disable: true }, config: m => setupMarkdown(m) })
  const html = md.render(['::: quiz {#q:x}', 'Which?', '', '- [x] so $G$ has none', '- [ ] other', ':::'].join('\n'), {})
  expect(html).toMatch(/<li data-correct="true" class="ga-choice">\n<p>so <span v-pre>/)
}, 30_000)
