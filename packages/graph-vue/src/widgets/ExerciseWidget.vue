<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { parseCall, parseKV, type GraphDoc } from '@core/dsl/parser'
import { cloneGraph, resolveRef, type GraphData, type Id } from '@core/model'
import { PREDICATES } from '@core/predicates'
import { ALGORITHMS, collect, emptyOverlay, type Overlay } from '@core/algorithms'
import GraphView from '../GraphView.vue'
import EditableGraph from '../EditableGraph.vue'
import RichText from '../RichText.vue'
import { positioned, positionsOf } from '../positions'
import { loadProgress, markAttempted, markSolved, progress } from '../progress'

const props = defineProps<{ doc: GraphDoc; height: number | string; figId: string }>()
const d = computed(() => props.doc.directives)
const task = computed(() => d.value.task?.[0] ?? 'select-edges')
const original = computed(() => positioned(props.doc.panels[0].graph))
const graph = ref<GraphData>(cloneGraph(original.value))
watch(original, g => { graph.value = cloneGraph(g) })

const selection = ref<{ vertices: Id[]; edges: Id[] }>({ vertices: [], edges: [] })
const selectable = computed(() => (task.value === 'select-vertices' || task.value === 'color-vertices' ? 'vertices' : task.value === 'select-edges' ? 'edges' : task.value === 'select-elements' ? 'both' : 'none'))
const feedback = ref<{ ok: boolean; text: string } | null>(null)
const hintsShown = ref(0)
const solutionShown = ref(false)
const answer = ref('')
const solved = ref(false)

onMounted(() => { loadProgress(); solved.value = !!progress.solved[props.figId] })

// color-vertices: a click cycles a vertex through color1..colorN and back to uncoloured.
const palette = computed(() => Math.min(8, Math.max(1, Number(d.value.colors?.[0] ?? 3) || 3)))
function cycleColor(id: Id) {
  const v = graph.value.vertices.find(x => x.id === id)
  if (!v) return
  const cur = v.classes.find(c => /^color[1-8]$/.test(c))
  const next = cur ? Number(cur.slice(5)) + 1 : 1
  v.classes = v.classes.filter(c => c !== cur)
  if (next <= palette.value) v.classes.push(`color${next}`)
  feedback.value = null
}

function toggle(kind: 'vertex' | 'edge', id: Id) {
  if (task.value === 'simulate') return simulateClick(kind, id)
  if (task.value === 'color-vertices') return kind === 'vertex' ? cycleColor(id) : undefined
  const list = kind === 'vertex' ? selection.value.vertices : selection.value.edges
  const i = list.indexOf(id)
  if (i >= 0) list.splice(i, 1)
  else list.push(id)
  feedback.value = null
}

function check() {
  markAttempted(props.figId)
  if (task.value === 'answer') {
    const want = (d.value.answer?.[0] ?? '').trim()
    const tol = Number(d.value.tolerance?.[0] ?? 1e-9)
    const got = answer.value.trim()
    const ok = isFinite(Number(want)) && got !== '' ? Math.abs(Number(got) - Number(want)) <= tol : got.toLowerCase() === want.toLowerCase()
    return finish(ok, ok ? 'Correct!' : 'Not quite. Try again, or use a hint.')
  }
  const sel = { vertices: new Set(selection.value.vertices), edges: new Set(selection.value.edges) }
  for (const c of d.value.check ?? []) {
    const { name, args } = parseCall(c)
    const pred = PREDICATES[name]
    if (!pred) return finish(false, `Unknown check "${name}".`)
    const r = pred({ graph: graph.value, original: original.value, selection: sel, args })
    if (!r.ok) return finish(false, r.feedback ?? 'Not correct yet.')
  }
  finish(true, 'Correct!')
}
function finish(ok: boolean, text: string) {
  feedback.value = { ok, text }
  if (ok) { solved.value = true; markSolved(props.figId) }
}
function clearSel() {
  if (task.value === 'color-vertices') graph.value = cloneGraph(original.value)
  selection.value = { vertices: [], edges: [] }
  feedback.value = null
}

// ---- simulate: reproduce the algorithm's actions ----
const simSteps = computed(() => {
  if (task.value !== 'simulate') return null
  const def = ALGORITHMS[d.value.algo?.[0] ?? '']
  return def ? collect(def, original.value, parseKV(d.value.params?.[0] ?? '')).steps : null
})
const sim = computed(() => simSteps.value?.map((s, i) => ({ s, i })).filter(x => x.s.action) ?? null)
const simDone = ref(0)
/** Graph and overlay the reader acts on: the last reproduced step; after a contraction (a new step graph), the step just before the next action; nothing at the start. */
const simView = computed<{ graph?: GraphData; overlay: Overlay }>(() => {
  if (!sim.value || !simSteps.value) return { overlay: emptyOverlay() }
  const done = simDone.value ? sim.value[simDone.value - 1] : undefined
  const next = sim.value[simDone.value]
  const g = (next ?? done)?.s.graph
  const overlay = !done ? emptyOverlay() : done.s.graph === g ? done.s.overlay : simSteps.value[next.i - 1].overlay
  return { graph: g ? positioned(g, positionsOf(original.value)) : undefined, overlay }
})
function simulateClick(kind: 'vertex' | 'edge', id: Id) {
  if (!sim.value || simDone.value >= sim.value.length) return
  const next = sim.value[simDone.value].s.action!
  const want = next.ids ?? [next.id]
  const picked = kind === 'vertex' ? selection.value.vertices : selection.value.edges
  if (picked.includes(id)) return
  if (next.kind === kind && want.includes(id)) {
    picked.push(id)
    if (picked.length < want.length) { feedback.value = { ok: true, text: `Correct, go on (${picked.length} of ${want.length} in this step).` }; return }
    selection.value = { vertices: [], edges: [] }
    simDone.value++
    feedback.value = simDone.value === sim.value.length ? { ok: true, text: 'Correct! You have reproduced the whole run.' } : { ok: true, text: `Correct (${simDone.value} of ${sim.value.length}).` }
    if (simDone.value === sim.value.length) { solved.value = true; markSolved(props.figId) }
  } else {
    markAttempted(props.figId)
    feedback.value = { ok: false, text: 'That is not the next step of the algorithm.' }
  }
}
function simReset() { simDone.value = 0; selection.value = { vertices: [], edges: [] }; feedback.value = null }

const revealed = computed<GraphData>(() => {
  if (!solutionShown.value || !d.value.reveal) return graph.value
  const g = cloneGraph(graph.value)
  for (const r of d.value.reveal.join(' ').split(/\s+/).filter(Boolean)) {
    const res = resolveRef(g, r)
    const el = res?.kind === 'vertex' ? g.vertices.find(v => v.id === res.id) : res?.kind === 'edge' ? g.edges.find(e => e.id === res.id) : undefined
    if (el) el.classes = el.classes.filter(c => c !== 'hidden').concat('highlight')
  }
  return g
})
const hints = computed(() => d.value.hint ?? [])
</script>

<template>
  <div class="ga-exercise" :class="{ 'ga-solved': solved }">
    <div class="ga-exercise-head">
      <span class="ga-exercise-kind">Exercise</span>
      <span v-if="solved" class="ga-solved-badge">Solved</span>
    </div>
    <div v-if="d.prompt" class="ga-prompt"><RichText :text="d.prompt[0]" /></div>

    <EditableGraph v-if="task === 'build'" v-model="graph" :original="original" :height="height" compact />
    <GraphView v-else :graph="simView.graph ?? revealed" :overlay="task === 'simulate' ? simView.overlay : undefined" :selection="selection"
      :selectable="task === 'simulate' ? (sim?.[0]?.s.action?.kind === 'vertex' ? 'vertices' : 'edges') : selectable"
      :max-height="height" :aria-label="d.prompt?.[0]?.replace(/\$/g, '') ?? 'Exercise graph'" @toggle="toggle" />

    <div class="ga-exercise-actions">
      <template v-if="task === 'answer'">
        <label class="ga-answer">
          <span>Your answer</span>
          <input v-model="answer" type="text" inputmode="decimal" autocomplete="off" @keydown.enter="check" />
        </label>
        <button type="button" class="ga-btn ga-btn-primary" @click="check">Check</button>
      </template>
      <template v-else-if="task === 'simulate'">
        <span class="ga-sim-progress">{{ simDone }} / {{ sim?.length ?? 0 }} steps</span>
        <button type="button" class="ga-btn" @click="simReset">Start over</button>
      </template>
      <template v-else>
        <button type="button" class="ga-btn ga-btn-primary" @click="check">Check</button>
        <button v-if="task !== 'build'" type="button" class="ga-btn" @click="clearSel">{{ task === 'color-vertices' ? 'Clear colours' : 'Clear selection' }}</button>
      </template>
      <button v-if="hintsShown < hints.length" type="button" class="ga-btn" @click="hintsShown++">{{ hintsShown ? 'Another hint' : 'Hint' }}</button>
      <button v-if="d.solution && !solutionShown" type="button" class="ga-btn ga-btn-quiet" @click="solutionShown = true">Show solution</button>
    </div>
    <p v-if="feedback" class="ga-feedback" :class="feedback.ok ? 'ga-ok' : 'ga-no'" role="status">
      <RichText :text="feedback.text" />
    </p>
    <ol v-if="hintsShown" class="ga-hints">
      <li v-for="(h, i) in hints.slice(0, hintsShown)" :key="i"><RichText :text="h" /></li>
    </ol>
    <div v-if="solutionShown && d.solution" class="ga-solution-text">
      <strong>Solution.</strong> <RichText :text="d.solution[0]" />
    </div>
  </div>
</template>
