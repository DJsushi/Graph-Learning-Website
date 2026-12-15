// Active study time: a lesson tab counts only while it is visible, focused and the reader moved, scrolled, clicked or typed
// in the last IDLE_MS. A page left open while the reader is away counts nothing. Feeds progress.time (forecast.ts).

/** no input for this long and the reader is away */
export const IDLE_MS = 90_000
export const TICK_MS = 5_000
const INPUTS = ['scroll', 'wheel', 'mousemove', 'pointerdown', 'keydown', 'touchstart'] as const

export interface ActivityState { visible: boolean; focused: boolean; sinceInput: number }

export const isActive = (s: ActivityState) => s.visible && s.focused && s.sinceInput < IDLE_MS

/** Milliseconds a tick may add: never more than one tick, so a suspended laptop or a throttled tab adds no hours. */
export const tickCredit = (elapsed: number) => Math.max(0, Math.min(TICK_MS, elapsed))

/** Calls `onActive(seconds)` after each active tick. Returns the stop function. Browser only. */
export function trackActivity(onActive: (seconds: number) => void): () => void {
  let lastInput = Date.now(), lastTick = lastInput
  const input = () => { lastInput = Date.now() }
  for (const e of INPUTS) window.addEventListener(e, input, { passive: true, capture: true })
  const id = window.setInterval(() => {
    const now = Date.now(), credit = tickCredit(now - lastTick)
    lastTick = now
    if (credit && isActive({ visible: document.visibilityState === 'visible', focused: document.hasFocus(), sinceInput: now - lastInput })) onActive(credit / 1000)
  }, TICK_MS)
  return () => {
    window.clearInterval(id)
    for (const e of INPUTS) window.removeEventListener(e, input, { capture: true })
  }
}
