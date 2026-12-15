// Estimated study time of a page, from its Markdown source (build time: the lesson header and the progress page).
// Not a skim: a student reading to understand. Formal text reads slower than prose, a proof slower still, a figure costs
// time per step, and an exercise or quiz costs the time to attempt it (its hints and solution are not read as prose).

/** words per minute by kind of text */
const WPM = { prose: 130, walkthrough: 100, definition: 70, statement: 70, proof: 60 }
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

/** Study time by kind of content: a figure's caption counts as figure, pseudocode as the text around it. */
export interface StudyParts { prose: number; walkthrough: number; definition: number; statement: number; proof: number; figure: number; exercise: number }
export const STUDY_KINDS = ['prose', 'walkthrough', 'definition', 'statement', 'proof', 'figure', 'exercise'] as const

/** Estimated study time in seconds. */
export function studySeconds(md: string): number {
  const p = studyParts(md)
  return STUDY_KINDS.reduce((s, k) => s + p[k], 0)
}

/** Estimated study time in seconds, by kind of content. */
export function studyParts(md: string): StudyParts {
  const lines = md.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/<!--[\s\S]*?-->/g, ' ').split('\n')
  const parts: StudyParts = { prose: 0, walkthrough: 0, definition: 0, statement: 0, proof: 0, figure: 0, exercise: 0 }
  const stack: { colons: number; type: string }[] = []
  const inside = (t: string) => stack.some(c => c.type === t)
  let fence: { widget: string; steps: number; pseudo: boolean; counted: boolean } | undefined
  let display: string | undefined // a $$ … $$ block over several lines
  for (const line of lines) {
    // attempts are timed as a whole: nothing inside an exercise or a quiz is read as text
    const attempt = inside('exercise') || inside('quiz')
    if (fence) {
      if (/^```\s*$/.test(line)) {
        if (fence.counted) parts.figure += fence.pseudo ? 0 : (FIGURE_S[fence.widget] ?? FIGURE_S.figure) + (fence.widget === 'stepper' ? fence.steps * STEP_S : 0)
        fence = undefined
      } else if (fence.counted) {
        if (fence.pseudo) { if (line.trim()) parts[kind()] += PSEUDO_LINE_S }
        else if (/^step:/.test(line)) fence.steps++
        else if (/^caption:/.test(line)) parts.figure +=(words(line.slice(8)) / WPM.prose) * 60
      }
      continue
    }
    const open = line.match(/^```(\w*)(.*)$/)
    if (open) {
      fence = { widget: open[2].match(/widget=(\w+)/)?.[1] ?? 'figure', steps: 0, pseudo: open[1] !== 'graph', counted: !attempt }
      continue
    }
    if (display !== undefined) {
      if (line.includes('$$')) { if (!attempt) parts[kind()] += (mathWords(display + line, true) / WPM[kind()]) * 60; display = undefined }
      else display += line
      continue
    }
    const c = line.match(/^(:{3,})\s*(\w*)(.*)$/)
    if (c) {
      if (c[2]) {
        if (c[2] === 'exercise') parts.exercise += (EXERCISE_MIN[c[3].match(/difficulty=(\d)/)?.[1] ?? ''] ?? EXERCISE_DEFAULT_MIN) * 60
        else if (c[2] === 'quiz') parts.exercise += QUIZ_MIN * 60
        stack.push({ colons: c[1].length, type: c[2] })
        const title = c[3].match(/title="([^"]*)"/)?.[1]
        if (title && !attempt) parts[c[2] === 'definition' ? 'definition' : 'statement'] += (words(title) / WPM.statement) * 60
      } else {
        const i = stack.map(x => x.colons).lastIndexOf(c[1].length)
        if (i >= 0) stack.length = i
      }
      continue
    }
    if (attempt) continue
    if (/^\s*\$\$/.test(line) && !/\$\$.*\$\$/.test(line)) { display = line.replace('$$', ''); continue }
    parts[kind()] += (words(line) / WPM[kind()]) * 60
  }
  return parts

  function kind(): keyof typeof WPM {
    const types = stack.map(c => c.type)
    if (types.includes('proof')) return 'proof'
    if (types.includes('definition')) return 'definition'
    if (types.some(t => STATEMENTS.has(t))) return 'statement'
    if (types.includes('walkthrough')) return 'walkthrough'
    return 'prose'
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

/** A range of minutes: "12–18 min", "1 h 10 min – 1 h 40 min", "21–28 h"; one value when both ends round the same. */
export function formatMinutesRange(lo: number, hi: number): string {
  const a = Math.max(1, Math.round(lo)), b = Math.max(a, Math.round(hi))
  if (b < 60) return a === b ? `${a} min` : `${a}–${b} min`
  if (b >= 120) {
    const h = Math.round(a / 60), H = Math.max(h, Math.round(b / 60))
    return h === H ? `${h} h` : `${h}–${H} h`
  }
  return a === b ? formatMinutes(a) : `${formatMinutes(a)} – ${formatMinutes(b)}`
}
