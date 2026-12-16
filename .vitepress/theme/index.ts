import DefaultTheme from 'vitepress/theme-without-fonts'
import type { Theme } from 'vitepress'
import 'katex/dist/katex.min.css'
import './fonts.css'
import './custom.css'
import './print.css'
import './copy-link.css'
import GraphBlock from '@gv/GraphBlock.vue'
import QuizBlock from '@gv/QuizBlock.vue'
import MarkLink from '@gv/MarkLink.vue'
import Walkthrough from '@gv/Walkthrough.vue'
import WalkthroughStep from '@gv/WalkthroughStep.vue'
import LessonHeader from './LessonHeader.vue'
import SiteCredit from './SiteCredit.vue'
import BuildInfo from './BuildInfo.vue'
import LessonDone from './LessonDone.vue'
import SidebarMarks from './SidebarMarks.vue'
import RefPreview from './RefPreview.vue'
import ProcTip from './ProcTip.vue'
import ReadingAids from './ReadingAids.vue'
import ShortcutHelp from './ShortcutHelp.vue'
import PagerKeys from './PagerKeys.vue'
import NotFound from './NotFound.vue'
import { h } from 'vue'
import HomePage from './components/HomePage.vue'
import CourseIndex from './components/CourseIndex.vue'
import PracticeOverview from './components/PracticeOverview.vue'
import ExamRevision from './components/ExamRevision.vue'
import FlashcardDeck from './components/FlashcardDeck.vue'
import Flashcard from './components/Flashcard.vue'
import RandomDrills from './components/RandomDrills.vue'
import QuizSession from './components/QuizSession.vue'
import MockExam from './components/MockExam.vue'
import Playground from './components/Playground.vue'
import ReferenceSearch from './components/ReferenceSearch.vue'
import Settings from './components/Settings.vue'
import ProgressStats from './components/ProgressStats.vue'
import DataTools from './components/DataTools.vue'

export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, {
    'doc-before': () => h(LessonHeader),
    'doc-footer-before': () => [h(LessonDone, { footer: true }), h(SiteCredit), h(BuildInfo)],
    'sidebar-nav-after': () => h(SidebarMarks),
    'layout-bottom': () => [h(RefPreview), h(ProcTip), h(ReadingAids), h(ShortcutHelp), h(PagerKeys)],
    'not-found': () => h(NotFound),
  }),
  enhanceApp({ app }) {
    // copy-link buttons (markdown.ts) work on every page: one listener for the whole app
    if (typeof document !== 'undefined') document.addEventListener('click', e => {
      const btn = (e.target as HTMLElement).closest?.<HTMLButtonElement>('.ga-copy-link')
      if (!btn) return
      const flash = (t: string) => { btn.textContent = t; setTimeout(() => { btn.textContent = 'Link' }, 1500) }
      btn.setAttribute('aria-live', 'polite')
      if (!navigator.clipboard) { location.hash = btn.dataset.copy!; return flash('Link in address bar') }
      navigator.clipboard.writeText(`${location.origin}${location.pathname}#${btn.dataset.copy}`).then(() => flash('Copied'))
        .catch(() => { location.hash = btn.dataset.copy!; flash('Copy failed') })
    })
    app.component('GraphBlock', GraphBlock)
    app.component('QuizBlock', QuizBlock)
    app.component('MarkLink', MarkLink)
    app.component('Walkthrough', Walkthrough)
    app.component('WalkthroughStep', WalkthroughStep)
    for (const [name, c] of Object.entries({ HomePage, CourseIndex, PracticeOverview, ExamRevision, FlashcardDeck, Flashcard, RandomDrills, QuizSession, MockExam, Playground, ReferenceSearch, Settings, ProgressStats, DataTools })) app.component(name, c)
  },
} satisfies Theme
