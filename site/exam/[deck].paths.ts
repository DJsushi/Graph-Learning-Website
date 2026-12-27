import fs from 'node:fs'
import path from 'node:path'
import { loadContent } from '../../packages/content/index'
import { algorithmCardMarkdown, flashcardMarkdown, mixedQuizMarkdown } from '../../packages/content/pages'

const root = path.resolve(__dirname, '../..')

export default {
  watch: ['../../content/**/*.md', './algorithm-gallery.md'],
  paths() {
    const ix = loadContent(root)
    return [
      { params: { deck: 'flashcards' }, content: flashcardMarkdown(ix) },
      { params: { deck: 'self-test' }, content: mixedQuizMarkdown(ix) },
      { params: { deck: 'algorithm-cards' }, content: algorithmCardMarkdown(fs.readFileSync(path.join(root, 'site/exam/algorithm-gallery.md'), 'utf8')) },
    ]
  },
}
