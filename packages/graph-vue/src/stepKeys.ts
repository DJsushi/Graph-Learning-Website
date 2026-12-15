// Pure key mapping for step players: which action a keydown means, or null to leave it alone.
export type StepAction = 'next' | 'prev' | 'first' | 'last' | 'toggle'

const KEYS: Record<string, StepAction> = { ArrowRight: 'next', ArrowLeft: 'prev', Home: 'first', End: 'last', ' ': 'toggle' }
// controls that already act on Space/arrows themselves
const OWN_KEYS = 'input, textarea, select, button, a, summary, [contenteditable]:not([contenteditable="false"])'

export function stepAction(ev: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey' | 'defaultPrevented'> & { target: EventTarget | null }): StepAction | null {
  if (ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return null
  const a = KEYS[ev.key]
  if (!a) return null
  const t = ev.target as { closest?: (s: string) => unknown } | null
  // buttons keep their own Space; arrows on a button are still ours
  if (t?.closest?.(a === 'toggle' ? OWN_KEYS : 'input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return null
  return a
}
