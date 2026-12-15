<script setup lang="ts">
// Hero background: a faint random planar graph that drifts; the mouse pushes vertices aside and runs
// breadth-first search from the nearest vertex, lighting the BFS tree by depth. Canvas 2D, client-only.
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvas = ref<HTMLCanvasElement>()
const MAX_DEPTH = 3
const LENS = 150         // cursor radius in CSS px
const PUSH = 22          // max displacement in CSS px

let stop = () => {}

onMounted(() => {
  const cv = canvas.value!
  const ctx = cv.getContext('2d')
  if (!ctx) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  let w = 0, h = 0, dpr = 1
  // vertices: anchor, drift phase, eased offset, highlight
  let ax: Float32Array, ay: Float32Array, ph: Float32Array, ox: Float32Array, oy: Float32Array, hv: Float32Array, px: Float32Array, py: Float32Array
  let eu: Int32Array, ev: Int32Array, he: Float32Array
  let adj: number[][] = []
  let depth: Int8Array
  let root = -1
  let mouse: { x: number, y: number } | null = null
  let colors = { ink: '#23262d', brand: '#2f5d8a', accent: '#b9510f', paper: '#fdfcfa', dark: false }

  const readColors = () => {
    const s = getComputedStyle(document.documentElement)
    const v = (n: string, d: string) => s.getPropertyValue(n).trim() || d
    colors = { ink: v('--gv-ink', colors.ink), brand: v('--vp-c-brand-1', colors.brand), accent: v('--gv-accent', colors.accent), paper: v('--vp-c-bg', colors.paper), dark: document.documentElement.classList.contains('dark') }
  }

  // segments ab and cd cross in their interiors
  const cross = (a: number, b: number, c: number, d: number) => {
    if (a === c || a === d || b === c || b === d) return false
    const o = (p: number, q: number, r: number) => Math.sign((ax[q] - ax[p]) * (ay[r] - ay[p]) - (ay[q] - ay[p]) * (ax[r] - ax[p]))
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0
  }

  const build = () => {
    const r = cv.getBoundingClientRect()
    w = r.width; h = r.height
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    // jittered grid gives an even, hand-placed look (no clumps)
    const n = Math.max(40, Math.min(120, Math.round(w * h / 13000)))
    const cell = Math.sqrt(w * h / n)
    const cols = Math.ceil(w / cell) + 1, rows = Math.ceil(h / cell) + 1
    const xs: number[] = [], ys: number[] = []
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      xs.push((i + 0.15 + 0.7 * Math.random()) * cell - cell / 2)
      ys.push((j + 0.15 + 0.7 * Math.random()) * cell - cell / 2)
    }
    const N = xs.length
    ax = Float32Array.from(xs); ay = Float32Array.from(ys)
    ph = Float32Array.from({ length: N }, () => Math.random() * Math.PI * 2)
    ox = new Float32Array(N); oy = new Float32Array(N); hv = new Float32Array(N); px = new Float32Array(N); py = new Float32Array(N)
    // candidates: 4 nearest neighbours; add shortest first unless it crosses an edge already taken (planar)
    const cand: [number, number, number][] = []
    for (let a = 0; a < N; a++) {
      const near: [number, number][] = []
      for (let b = 0; b < N; b++) if (b !== a) near.push([(ax[a] - ax[b]) ** 2 + (ay[a] - ay[b]) ** 2, b])
      near.sort((p, q) => p[0] - q[0])
      for (const [d, b] of near.slice(0, 4)) cand.push([d, Math.min(a, b), Math.max(a, b)])
    }
    cand.sort((p, q) => p[0] - q[0])
    const seen = new Set<number>(), U: number[] = [], V: number[] = []
    for (const [d, a, b] of cand) {
      const key = a * N + b
      if (seen.has(key) || d > (cell * 1.9) ** 2) continue
      seen.add(key)
      let ok = true
      for (let k = 0; k < U.length && ok; k++) if (cross(a, b, U[k], V[k])) ok = false
      // drop a few edges so it reads as a sparse drawing, not a mesh
      if (ok && Math.random() < 0.82) { U.push(a); V.push(b) }
    }
    eu = Int32Array.from(U); ev = Int32Array.from(V); he = new Float32Array(U.length)
    adj = Array.from({ length: N }, () => [])
    U.forEach((a, k) => { adj[a].push(V[k]); adj[V[k]].push(a) })
    depth = new Int8Array(N).fill(-1)
    root = -1
  }

  const bfs = (s: number) => {
    depth.fill(-1)
    if (s < 0) return
    depth[s] = 0
    const q = [s]
    for (let i = 0; i < q.length; i++) {
      const u = q[i]
      if (depth[u] >= MAX_DEPTH) continue
      for (const v of adj[u]) if (depth[v] < 0) { depth[v] = depth[u] + 1; q.push(v) }
    }
  }

  const step = (t: number, ease: number) => {
    const N = ax.length
    let best = -1, bd = (LENS * 0.8) ** 2
    for (let i = 0; i < N; i++) {
      let tx = 0, ty = 0
      const x0 = ax[i] + Math.sin(t * 0.00021 + ph[i]) * 7, y0 = ay[i] + Math.cos(t * 0.00017 + ph[i] * 1.3) * 7
      if (mouse) {
        const dx = x0 - mouse.x, dy = y0 - mouse.y, d2 = dx * dx + dy * dy
        if (d2 < bd) { bd = d2; best = i }
        if (d2 < LENS * LENS && d2 > 1) {
          const d = Math.sqrt(d2), f = (1 - d / LENS) ** 2 * PUSH
          tx = dx / d * f; ty = dy / d * f
        }
      }
      ox[i] += (tx - ox[i]) * ease; oy[i] += (ty - oy[i]) * ease
      px[i] = x0 + ox[i]; py[i] = y0 + oy[i]
    }
    if (best !== root) { root = best; bfs(root) }
    for (let i = 0; i < N; i++) {
      const target = depth[i] < 0 ? 0 : 1 - depth[i] / (MAX_DEPTH + 1)
      hv[i] += (target - hv[i]) * ease * 0.8
    }
    for (let k = 0; k < eu.length; k++) {
      const a = eu[k], b = ev[k]
      // tree edge: one endpoint is the parent layer of the other
      const on = depth[a] >= 0 && depth[b] >= 0 && Math.abs(depth[a] - depth[b]) === 1
      const target = on ? 1 - Math.min(depth[a], depth[b]) / (MAX_DEPTH + 1) : 0
      he[k] += (target - he[k]) * ease * 0.8
    }
  }

  const draw = () => {
    ctx.clearRect(0, 0, w, h)
    const base = colors.dark ? 0.13 : 0.1
    // all quiet edges in one path
    ctx.lineWidth = 1
    ctx.strokeStyle = colors.ink
    ctx.globalAlpha = base
    ctx.beginPath()
    for (let k = 0; k < eu.length; k++) { ctx.moveTo(px[eu[k]], py[eu[k]]); ctx.lineTo(px[ev[k]], py[ev[k]]) }
    ctx.stroke()
    // BFS tree edges on top
    ctx.strokeStyle = colors.brand
    ctx.lineWidth = 1.6
    for (let k = 0; k < eu.length; k++) {
      if (he[k] < 0.02) continue
      ctx.globalAlpha = he[k] * 0.6
      ctx.beginPath(); ctx.moveTo(px[eu[k]], py[eu[k]]); ctx.lineTo(px[ev[k]], py[ev[k]]); ctx.stroke()
    }
    // vertices: hollow, like the figures in the lessons
    ctx.fillStyle = colors.paper
    for (let i = 0; i < ax.length; i++) {
      const hi = hv[i], r = 2.2 + hi * 1.4
      ctx.globalAlpha = 1
      ctx.beginPath(); ctx.arc(px[i], py[i], r, 0, Math.PI * 2); ctx.fill()
      ctx.globalAlpha = base + 0.06 + hi * 0.6
      ctx.strokeStyle = i === root && hi > 0.5 ? colors.accent : hi > 0.02 ? colors.brand : colors.ink
      ctx.lineWidth = 1.1 + hi * 0.5
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }

  let raf = 0, visible = true, onScreen = true
  const loop = (t: number) => { step(t, 0.08); draw(); raf = requestAnimationFrame(loop) }
  const sync = () => {
    const run = !reduced && visible && onScreen
    if (run && !raf) raf = requestAnimationFrame(loop)
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0 }
  }
  const still = () => { step(0, 1); draw() }

  readColors(); build(); still()

  const ro = new ResizeObserver(() => { build(); if (reduced || !raf) still() })
  ro.observe(cv)
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync() })
  io.observe(cv)
  const mo = new MutationObserver(() => { readColors(); if (!raf) still() })
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  const onVis = () => { visible = !document.hidden; sync() }
  document.addEventListener('visibilitychange', onVis)
  // the canvas sits under the text (pointer-events: none), so listen on the window; mouse only, touch keeps the idle drift
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    const r = cv.getBoundingClientRect()
    const x = e.clientX - r.left, y = e.clientY - r.top
    mouse = x >= 0 && y >= 0 && x <= r.width && y <= r.height ? { x, y } : null
  }
  const onLeave = () => { mouse = null }
  if (!reduced) {
    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
  }
  sync()

  stop = () => {
    cancelAnimationFrame(raf); raf = 0
    ro.disconnect(); io.disconnect(); mo.disconnect()
    document.removeEventListener('visibilitychange', onVis)
    window.removeEventListener('pointermove', onMove)
    document.documentElement.removeEventListener('pointerleave', onLeave)
  }
})
onBeforeUnmount(() => stop())
</script>

<template>
  <canvas ref="canvas" class="home-field" aria-hidden="true" />
</template>

<style scoped>
.home-field { position: absolute; inset: 0; width: 100%; height: 100%; display: block; pointer-events: none; }
</style>
