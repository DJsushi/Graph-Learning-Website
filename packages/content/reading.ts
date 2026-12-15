// Estimated reading time of a lesson, from its Markdown source (build time, in transformPageData).

/** technical prose with formulas reads slower than the usual 230 words per minute */
const WPM = 180
/** an interactive figure (graph fence) costs this many seconds to look at or step through */
const FIGURE_S = 20
/** a display formula reads like this many words */
const DISPLAY_MATH_WORDS = 8

export function readingMinutes(md: string): number {
  let figures = 0
  const text = md
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    // figures: only the caption is read; the drawing costs a fixed time
    .replace(/^```graph[^\n]*\n([\s\S]*?)^```/gm, (_, body: string) => { figures++; return body.match(/^caption:(.*)$/m)?.[1] ?? ' ' })
    .replace(/\$\$[\s\S]*?\$\$/g, ` ${'w '.repeat(DISPLAY_MATH_WORDS)}`)
    .replace(/\$[^$\n]+\$/g, ' w ')
    .replace(/^:::.*$/gm, ' ')
    .replace(/\[\[[^\]]*\]\]/g, ' w ')
  const words = text.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length
  return Math.max(1, Math.round(words / WPM + (figures * FIGURE_S) / 60))
}
