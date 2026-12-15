<div align="center">

# Graph Atlas

**Interactive study site for Graph Theory and MA015 Graph Algorithms at FI MUNI**

## 👉 [Open the site: graphs.gaens.dev](https://graphs.gaens.dev/) 👈

[Graph Theory](https://graphs.gaens.dev/theory/) ·
[Graph Algorithms](https://graphs.gaens.dev/algorithms/) ·
[Reference](https://graphs.gaens.dev/reference/) ·
[Practice](https://graphs.gaens.dev/practice/) ·
[Exam prep](https://graphs.gaens.dev/exam/) ·
[Playground](https://graphs.gaens.dev/playground)

</div>

---

Both courses are written out in full: every definition, every theorem with a complete proof, and a figure you can
step through or edit wherever a picture helps. The site follows the lectures *Graph Theory* (P. Hliněný) and
*MA015 Graph Algorithms* (Jan Obdržálek). It is an unofficial student resource, so any errors are ours, not the lecturers'.

## What you get

- **Concept pages.** One short page per idea. Each has its statements and proofs, step-by-step walkthroughs, algorithm
  players and exercises with instant checks.
- **Reference.** Every definition, theorem and algorithm in one searchable place, generated from the lessons.
- **Practice.** Exercises grouped by lesson, plus random drills that generate a new graph every time.
- **Exam prep.** Flashcards with spaced repetition, a mixed self-test, a mock exam timer and a cheat sheet.
- **Playground.** A full-screen graph editor with generators, layouts, live properties and every algorithm from the
  course. It imports and exports DSL, JSON, TikZ and adjacency matrices or lists, and has share links.
- **Your progress.** Pages done, study time and a personal finish-date forecast. It is all kept in your browser, and
  *Export my data* on the [progress page](https://graphs.gaens.dev/progress) carries it to another browser.

Press <kbd>Ctrl</kbd> <kbd>K</kbd> (or <kbd>/</kbd>) anywhere on the site to search, and <kbd>?</kbd> to list the
keyboard shortcuts.

## Run it locally

Requires Node.js 22 or later.

```sh
npm install
npm run dev        # http://localhost:5173/
```

| Command            | What it does                                                  |
| ------------------ | ------------------------------------------------------------- |
| `npm run dev`      | Dev server with hot reload                                    |
| `npm run check`    | Content validator + tests + type check (run before committing) |
| `npm test`         | Tests only (they also check the numbers claimed in lessons)    |
| `npm run validate` | Content validator only                                        |
| `npm run build`    | Validate, then build the static site into `.vitepress/dist`   |

Built with VitePress, Vue 3 and TypeScript.

## Contributing content

Lessons live in `content/` as Markdown, and that folder is the source of truth. Start with these documents:

- [`CONTENT_CONVENTIONS.md`](CONTENT_CONVENTIONS.md): how pages are written and where files go (§1).
- [`GRAPH_DSL.md`](GRAPH_DSL.md): the text format of the figures.
- [`ARCHITECTURE.md`](ARCHITECTURE.md): where things live in the code.
- [`RESTRUCTURE.md`](RESTRUCTURE.md): the plan for moving from one page per lecture to one page per concept.
- [`BACKLOG.md`](BACKLOG.md): known defects and missing features.

New algorithms, exercise checks and live properties go into the registries in `packages/graph-core/src/`.
Run `npm run check` before every commit.

## Deployment

Every push to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). The workflow tests,
type-checks, validates and builds the site, then publishes it to GitHub Pages at
[graphs.gaens.dev](https://graphs.gaens.dev/). The site is served from that custom domain, so it builds with `BASE=/`.
For a plain project site, set `BASE=/<repo-name>/`.

## Known limitations

- Some pages are still `status: draft`. They are written from the lecture notes and checked by tests where numbers
  are involved, but no human has proofread them yet.
- A few passages marked `SOURCE UNCLEAR` follow handwritten notes that are hard to read.
- PNG export may be blocked by some browsers for labels rendered with KaTeX. SVG export always works.
