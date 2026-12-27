import { defineConfig, type DefaultTheme } from 'vitepress'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { loadContent, loadTopics, courseChapters, lectureLessons, COURSE_NAMES, type Course } from '../packages/content/index'
import { setupMarkdown, ROOT } from './markdown'
import { readingMinutes } from '../packages/content/reading'
import { topicSections } from './search'
import { pagerLinks, searchTokens, type PagerItem } from '../packages/content/nav'

import { BASE } from './base'
import { PRIORITY_NAMES } from './theme/priority'
import type { Priority } from './data/site.data'

const base = BASE
const index = loadContent(ROOT)
const topics = loadTopics(ROOT)

/** Everything the sidebars are built from. The sidebar is fixed when the config loads (S8), so the dev server restarts when this changes. */
const navKey = (ix: ReturnType<typeof loadContent>, tp: ReturnType<typeof loadTopics>) => JSON.stringify([
  tp.map(t => [t.slug, t.course, t.title]),
  (['theory', 'algorithms'] as Course[]).map(c => [
    courseChapters(ix, tp, c).map(ch => [ch.topic.slug, ch.pages.map(p => [p.path, p.title, p.frontmatter.priority])]),
    lectureLessons(ix, c).map(l => [l.path, l.slug, l.lecture, l.title]),
  ]),
])
const currentNavKey = navKey(index, topics)

/** The exam priority after a page title in the sidebar (VitePress renders item texts as HTML). */
const priorityBadge = (k?: Priority) => (k ? ` <span class="ga-prio is-${k}" title="${PRIORITY_NAMES[k]} for the exam">${k}</span>` : '')

function courseSidebar(course: Course): DefaultTheme.SidebarItem[] {
  return [
    { text: COURSE_NAMES[course], link: `/${course}/` },
    ...courseChapters(index, topics, course).map(({ topic, pages }) => ({
      // collapsed by default; VitePress opens the group that holds the current page
      text: topic.title, collapsed: true,
      items: pages.map(p => ({ text: p.title + priorityBadge(p.frontmatter.priority), link: `/${p.path}` })),
    })),
    {
      text: 'Lectures', collapsed: true,
      items: lectureLessons(index, course).map(l => ({ text: `${l.lecture}. ${l.title}`, link: `/${l.path}` })),
    },
    {
      text: 'More',
      items: [
        { text: 'Reference', link: '/reference/' },
        { text: `Practice`, link: `/practice/` },
      ],
    },
  ]
}

// Previous/next in reading order within one course: concept pages by chapter, lecture pages by number. Neither runs into the other.
const pager = new Map<string, ReturnType<typeof pagerLinks>>()
for (const c of ['theory', 'algorithms'] as Course[]) {
  const concept: PagerItem[] = courseChapters(index, topics, c).flatMap(({ topic, pages }) => pages.map(p => ({ path: p.path, title: p.title, group: topic.title })))
  const lectures: PagerItem[] = lectureLessons(index, c).map(l => ({ path: l.path, title: `Lecture ${l.lecture}. ${l.title}`, group: 'Lectures' }))
  for (const list of [concept, lectures]) for (const p of list) pager.set(p.path, pagerLinks(list, p.path))
}

/** "Built from abc1234, 15 Dec 2026, 19:40 CET" (the commit the site is built from, linked, and its commit time), or '' outside a git checkout. */
function buildLine(): string {
  try {
    const [sha, iso] = execFileSync('git', ['log', '-1', '--format=%H%n%cI'], { cwd: ROOT, encoding: 'utf8' }).trim().split('\n')
    // formatted here, in one zone, so the server-rendered page and the browser show the same text
    const when = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
    return `Built from <a href="https://github.com/DJsushi/Graph-Learning-Website/commit/${sha}"><code>${sha.slice(0, 7)}</code></a>, <time datetime="${iso}">${when} (Prague time)</time>`
  } catch { return '' }
}
const BUILD_LINE = buildLine()

export default defineConfig({
  title: 'Graph Atlas',
  description: 'Graph theory and graph algorithms: full courses, a reference of every definition and theorem, practice, and an interactive graph playground.',
  lang: 'en-GB',
  base,
  cleanUrls: true,
  lastUpdated: false,
  srcExclude: [
    'README.md', 'ARCHITECTURE.md', 'BACKLOG.md', 'RESTRUCTURE.md', 'GRAPH_DSL.md', 'CONTENT_CONVENTIONS.md', 'CLAUDE.md',
    '.claude/**',
    'resources/**', 'packages/**', 'scripts/**', 'node_modules/**',
  ],
  // concept pages are short: no right-hand outline
  transformPageData(page, { siteConfig }) {
    if (page.frontmatter.chapter) page.frontmatter.aside = false
    const pn = pager.get(page.relativePath.replace(/\.md$/, ''))
    if (pn) { page.frontmatter.prev ??= pn.prev; page.frontmatter.next ??= pn.next }
    // lesson header shows "~N min to study"
    if (page.frontmatter.course && (page.frontmatter.chapter || page.frontmatter.lecture)) {
      try { page.frontmatter.readingTime = readingMinutes(fs.readFileSync(path.join(siteConfig.srcDir, page.filePath), 'utf8')) } catch { /* no estimate */ }
    }
  },
  rewrites: {
    'content/:course/:page': ':course/:page',
    'content/:course/:chapter/:page': ':course/:chapter/:page',
    'site/:page': ':page',
    'site/:dir/:page': ':dir/:page',
  },
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${base}favicon.svg` }],
    ['meta', { name: 'theme-color', content: '#fdfcfa' }],
    ['meta', { name: 'theme-color', media: '(prefers-color-scheme: dark)', content: '#15171b' }],
    ['link', { rel: 'preload', href: `${base}fonts/source-serif-4-400-600-latin.woff2`, as: 'font', type: 'font/woff2', crossorigin: '' }],
  ],
  markdown: {
    // container attributes {#id title=…} are parsed by our own plugin, not markdown-it-attrs
    attrs: { disable: true },
    config: md => setupMarkdown(md),
    headers: { level: [2, 3] },
  },
  themeConfig: {
    logo: { src: '/favicon.svg', alt: '' },
    nav: [
      { text: 'Theory', link: '/theory/', activeMatch: '^/theory/' },
      { text: 'Algorithms', link: '/algorithms/', activeMatch: '^/algorithms/' },
      { text: 'Reference', link: '/reference/', activeMatch: '^/reference/' },
      { text: 'Practice', link: '/practice/', activeMatch: '^/practice/' },
      { text: 'Exam prep', link: '/exam/', activeMatch: '^/exam/' },
      { text: 'Playground', link: '/playground', activeMatch: '^/playground' },
      { text: 'Progress', link: '/progress', activeMatch: '^/progress' },
      { text: 'Settings', link: '/settings', activeMatch: '^/settings' },
    ],
    sidebar: {
      '/theory/': courseSidebar('theory'),
      '/algorithms/': courseSidebar('algorithms'),
      '/reference/': [
        {
          text: 'Reference',
          items: [{ text: 'Overview', link: '/reference/' }],
        },
        { text: 'Topics', items: topics.map(t => ({ text: t.title, link: `/reference/${t.slug}` })) },
        {
          text: 'Lists',
          items: [
            { text: 'Definitions', link: '/reference/definitions' },
            { text: 'Theorems and lemmas', link: '/reference/theorems' },
            { text: 'Algorithms', link: '/reference/algorithms' },
          ],
        },
      ],
      '/exam/': [
        { text: 'Exam prep', items: [{ text: 'Overview', link: '/exam/' }, { text: 'Flashcards', link: '/exam/flashcards' }, { text: 'Mixed self-test', link: '/exam/self-test' }, { text: 'Midterm cheat sheet', link: '/exam/cheat-sheet' }, { text: 'MA015 exam prep', link: '/exam/ma015' }, { text: 'Algorithm gallery', link: '/exam/algorithm-gallery' }, { text: 'Which algorithm?', link: '/exam/algorithm-cards' }] },
      ],
      '/practice/': [
        { text: 'Practice', items: [{ text: 'Overview', link: '/practice/' }, { text: 'Random drills', link: '/practice/drills' }] },
        ...(['theory', 'algorithms'] as Course[]).map(c => ({
          text: COURSE_NAMES[c],
          items: lectureLessons(index, c)
            .map(l => ({ text: `${l.lecture}. ${l.title}`, link: `/practice/${l.slug}` })),
        })),
      ],
    },
    outline: { level: [2, 3], label: 'On this page' },
    search: {
      provider: 'local',
      options: {
        // concept and lecture pages have no h1 (the title is in the page header), so VitePress would drop their text before the first heading and show no breadcrumb: give them a title heading
        _render: async (src: string, env: any, md: any) => {
          const html: string = md.render(src, env)
          const fm = env.frontmatter
          if (fm?.search === false) return ''
          return fm?.course && (fm.chapter || fm.lecture) ? `<h1 id="page">${md.utils.escapeHtml(fm.title)}<a class="header-anchor" href="#"></a></h1>${html}` : html
        },
        miniSearch: {
          _splitIntoSections: (file, html) => (html ? undefined : topicSections(file)) as any,
          // "treewidth" also finds "tree-width"; runs in the browser too, as source text (see searchTokens)
          options: { tokenize: searchTokens },
          // headings (entry names: "Definition · Planar graph", "AUGMENT") outrank body text; a near-miss spelling counts for less than an exact word
          searchOptions: { boost: { title: 8, text: 1, titles: 2 }, weights: { fuzzy: 0.2, prefix: 0.3 } },
        },
      },
    },
    footer: {
      message: 'Unofficial student resource based on the lectures <em>Graph Theory</em> (P. Hliněný) and <em>MA015 Graph Algorithms</em> (Jan Obdržálek), Faculty of Informatics, Masaryk University.',
      copyright: `Errors are ours, not the lecturers'.${BUILD_LINE ? `<br>${BUILD_LINE}` : ''}`,
    },
    docFooter: { prev: 'Previous <kbd class="ga-key" aria-hidden="true">[</kbd>', next: 'Next <kbd class="ga-key" aria-hidden="true">]</kbd>' },
  },
  vite: {
    // the footer line for pages with a sidebar, where VitePress hides its own footer (BuildInfo.vue)
    define: { __GA_BUILD__: JSON.stringify(BUILD_LINE) },
    plugins: [{
      name: 'ga-restart-on-new-pages',
      configureServer(server) {
        const config = path.join(ROOT, '.vitepress/config.mts')
        const check = (file: string) => {
          if (!/[\\/]content[\\/].*\.(md|ya?ml)$/.test(file)) return
          try {
            if (navKey(loadContent(ROOT), loadTopics(ROOT)) !== currentNavKey) fs.utimesSync(config, new Date(), new Date())   // VitePress restarts when the config file changes
          } catch { /* a half-saved file: the next save checks again */ }
        }
        for (const ev of ['add', 'unlink', 'change']) server.watcher.on(ev, check)
      },
    }],
    resolve: {
      alias: {
        '@core': path.join(ROOT, 'packages/graph-core/src'),
        '@gv': path.join(ROOT, 'packages/graph-vue/src'),
        '@content': path.join(ROOT, 'packages/content'),
      },
    },
    server: { fs: { allow: [ROOT] } },
  },
})
