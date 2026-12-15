// Estimated study time of a page, from its Markdown source (build time: the lesson header and the progress page).
// Not a skim: a student reading to understand. Formal text reads slower than prose, a proof slower still, a figure costs
// time per step, and an exercise or quiz costs the time to attempt it (its hints and solution are not read as prose).

/** words per minute by kind of text */
const WPM = { prose: 130, walkthrough: 100, statement: 70, proof: 60 }
const STATEMENTS = new Set(['definition', 'theorem', 'lemma', 'proposition', 'corollary', 'observation', 'claim', 'algorithm'])
/** seconds to look at a figure, by widget; a stepper adds STEP_S per step */
const FIGURE_S: Record<string, number> = { figure: 20, stepper: 15, player: 120, editable: 90, exercise: 240 }
const STEP_S = 8
/** seconds per line of pseudocode */
const PSEUDO_LINE_S = 8
/** minutes to attempt a text exercise, by difficulty (1 routine .. 3 hard), and a quiz */
const EXERCISE_MIN: Record<string, number> = { 1: 3, 2: 6, 3: 10 }
const EXERCISE_DEFAULT_MIN = 5
const QUIZ_MIN = 1.5

/** A formula reads like a few words, more for a longer one, never like its TeX. */
const mathWords = (tex: string, display: boolean) => (display ? Math.min(30, 6 + tex.length / 12) : Math.min(8, 1 + tex.length / 12))

function words(line: string): number {
  let n = 0
  const rest = line
    .replace(/\$\$(.+?)\$\$/g, (_, t: string) => { n += mathWords(t, true); return ' ' })
    .replace(/\$([^$\n]+)\$/g, (_, t: string) => { n += mathWords(t, false); return ' ' })
    .replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, ' $1 ')
    .replace(/\[\[[^\]]*\]\]/g, ' w ')
    .replace(/\{[^}]*\}/g, ' ')
  return n + rest.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length
}

/** Estimated study time in seconds. */
export function studySeconds(md: string): number {
  const lines = md.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/<!--[\s\S]*?-->/g, ' ').split('\n')
  let s = 0
  const stack: { colons: number; type: string }[] = []
  const inside = (t: string) => stack.some(c => c.type === t)
  let fence: { widget: string; steps: number; pseudo: boolean; counted: boolean } | undefined
  let display: string | undefined // a $$ … $$ block over several lines
  for (const line of lines) {
    // attempts are timed as a whole: nothing inside an exercise or a quiz is read as text
    const attempt = inside('exercise') || inside('quiz')
    if (fence) {
      if (/^```\s*$/.test(line)) {
        if (fence.counted) s += fence.pseudo ? 0 : (FIGURE_S[fence.widget] ?? FIGURE_S.figure) + (fence.widget === 'stepper' ? fence.steps * STEP_S : 0)
        fence = undefined
      } else if (fence.counted) {
        if (fence.pseudo) { if (line.trim()) s += PSEUDO_LINE_S }
        else if (/^step:/.test(line)) fence.steps++
        else if (/^caption:/.test(line)) s += (words(line.slice(8)) / WPM.prose) * 60
      }
      continue
    }
    const open = line.match(/^```(\w*)(.*)$/)
    if (open) {
      fence = { widget: open[2].match(/widget=(\w+)/)?.[1] ?? 'figure', steps: 0, pseudo: open[1] !== 'graph', counted: !attempt }
      continue
    }
    if (display !== undefined) {
      if (line.includes('$$')) { if (!attempt) s += (mathWords(display + line, true) / rate()) * 60; display = undefined }
      else display += line
      continue
    }
    const c = line.match(/^(:{3,})\s*(\w*)(.*)$/)
    if (c) {
      if (c[2]) {
        if (c[2] === 'exercise') s += (EXERCISE_MIN[c[3].match(/difficulty=(\d)/)?.[1] ?? ''] ?? EXERCISE_DEFAULT_MIN) * 60
        else if (c[2] === 'quiz') s += QUIZ_MIN * 60
        stack.push({ colons: c[1].length, type: c[2] })
        const title = c[3].match(/title="([^"]*)"/)?.[1]
        if (title && !attempt) s += (words(title) / WPM.statement) * 60
      } else {
        const i = stack.map(x => x.colons).lastIndexOf(c[1].length)
        if (i >= 0) stack.length = i
      }
      continue
    }
    if (attempt) continue
    if (/^\s*\$\$/.test(line) && !/\$\$.*\$\$/.test(line)) { display = line.replace('$$', ''); continue }
    s += (words(line) / rate()) * 60
  }
  return s

  function rate(): number {
    const types = stack.map(c => c.type)
    if (types.includes('proof')) return WPM.proof
    if (types.some(t => STATEMENTS.has(t))) return WPM.statement
    if (types.includes('walkthrough')) return WPM.walkthrough
    return WPM.prose
  }
}

export function readingMinutes(md: string): number {
  return Math.max(1, Math.round(studySeconds(md) / 60))
}

/** "45 min", "1 h 5 min", "3 h" */
export function formatMinutes(m: number): string {
  const h = Math.floor(m / 60), r = Math.round(m % 60)
  return h ? (r ? `${h} h ${r} min` : `${h} h`) : `${r} min`
}
