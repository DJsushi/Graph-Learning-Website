<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { parseKV, type GraphDoc } from '@core/dsl/parser'
import { ALGORITHMS, collect, type Step } from '@core/algorithms'
import type { GraphData } from '@core/model'
import GraphView from '../GraphView.vue'
import RichText from '../RichText.vue'
import StepControls from './StepControls.vue'
import { positioned, positionsOf } from '../positions'
import { useTweened } from '../useTweened'

// bare: the host shows the algorithm name itself (playground)
const props = defineProps<{ doc: GraphDoc; height: number | string; pseudocode?: string; graph?: GraphData; params?: Record<string, string>; algo?: string; bare?: boolean }>()

const algoId = computed(() => props.algo ?? props.doc.directives.algo?.[0] ?? '')
const def = computed(() => ALGORITHMS[algoId.value])
const params = computed(() => props.params ?? parseKV(props.doc.directives.params?.[0] ?? ''))
const show = computed(() => (props.doc.directives.show?.[0] ?? 'pseudocode state').split(/[\s,]+/))
// anonymous: no name and no step texts, for the "which algorithm?" cards
const anonymous = computed(() => show.value.includes('anonymous'))
const title = computed(() => (anonymous.value ? 'Algorithm' : def.value?.name))
const base = computed(() => positioned(props.graph ?? props.doc.panels[0].graph))

const run = computed<{ steps: Step[]; error?: string }>(() => {
  if (!def.value) return { steps: [], error: `Unknown algorithm "${algoId.value}".` }
  try { return { steps: collect(def.value, base.value, params.value).steps } }
  catch (e) { return { steps: [], error: (e as Error).message } }
})
const step = ref(0)
watch(run, () => { step.value = 0 })
const cur = computed(() => run.value.steps[step.value])

// positions for step graphs (construction, contraction) and side panels
const cache = new WeakMap<GraphData, GraphData>()
function place(g: GraphData): GraphData {
  let c = cache.get(g)
  if (!c) {
    // graphs built from scratch (no shared vertices) are laid out on the final step's graph for stability
    c = positioned(g, positionsOf(stable.value))
    cache.set(g, c)
  }
  return c
}
const stable = computed(() => {
  if (base.value.vertices.length) return base.value
  const last = [...run.value.steps].reverse().find(s => s.graph)?.graph
  return last ? positioned(last) : base.value
})
const shownGraph = computed(() => (cur.value?.graph ? place(cur.value.graph) : base.value))
// contraction steps slide their vertices together; stepping back plays them in reverse
const prev = ref(0)
watch(run, () => { prev.value = 0 })
watch(step, (_, old) => { prev.value = old }, { flush: 'sync' })
const { graph: tweened, fade, goo, ghost } = useTweened(() => {
  const i = step.value, steps = run.value.steps
  const g = shownGraph.value
  if (i === prev.value + 1 && steps[i]?.merges) return { graph: g, merges: steps[i].merges, reverse: steps[i].split }
  if (i === prev.value - 1 && steps[i + 1]?.merges) return { graph: g, merges: steps[i + 1].merges, reverse: !steps[i + 1].split }
  return { graph: g }
})
const panels = computed(() => (show.value.includes('residual') || !props.doc.directives.show ? cur.value?.panels ?? [] : []).map(p => ({ ...p, graph: place(p.graph) })))

const codeHtml = computed(() => {
  if (!props.pseudocode || !show.value.includes('pseudocode')) return ''
  const line = cur.value?.line
  return line ? props.pseudocode.replace(`<span class="ga-line" data-label="${line}">`, `<span class="ga-line ga-active" data-label="${line}">`) : props.pseudocode
})
// split TeX lists at ',\ ' so long queues and edge lists wrap
const mathList = (v: string) => v.split(/,\\ /).map(x => `$${x}$`).join(', ')
const stateEntries = computed(() => (show.value.includes('state') ? Object.entries(cur.value?.state ?? {}) : []))
</script>

<template>
  <div class="ga-player">
    <div v-if="run.error" class="ga-graph-error" role="alert">{{ run.error }}</div>
    <template v-else-if="cur">
      <div v-if="!bare && !anonymous" class="ga-player-head">
        <span class="ga-player-name">{{ def?.name }}</span>
      </div>
      <!-- with side panels (residual network) the graphs take the full width, side by side; code and state go below -->
      <div class="ga-player-body" :class="{ 'ga-has-side': (codeHtml || stateEntries.length) && !panels.length }">
        <div class="ga-player-main" :class="{ 'ga-player-graphs': panels.length }">
          <div class="ga-side-graph">
            <div v-if="panels.length" class="ga-pane-caption"><RichText :text="cur.title ?? 'network $G$'" /></div>
            <GraphView :graph="tweened" :fade="fade" :goo="goo" :ghost="ghost" animate :overlay="cur.overlay" :max-height="height" :aria-label="`${title}, step ${step + 1}`" />
          </div>
          <div v-for="(p, i) in panels" :key="i" class="ga-side-graph">
            <div class="ga-pane-caption"><RichText :text="p.title" /></div>
            <GraphView :graph="p.graph" :overlay="p.overlay" :max-height="height" :aria-label="p.title.replace(/\$/g, '')" />
          </div>
        </div>
        <div v-if="codeHtml || stateEntries.length" class="ga-player-side">
          <div v-if="codeHtml" class="ga-player-code" v-html="codeHtml" />
          <dl v-if="stateEntries.length" class="ga-state">
            <template v-for="[k, v] in stateEntries" :key="k">
              <dt>{{ k }}</dt>
              <dd><RichText :text="mathList(v)" /></dd>
            </template>
          </dl>
        </div>
      </div>
      <!-- every message sits hidden in the same grid cell, so the box is as tall as the longest and the controls stay put -->
      <div v-if="!anonymous" class="ga-step-message">
        <RichText v-for="t in new Set(run.steps.map(s => s.message))" :key="t" :text="t" class="ga-step-sizer" aria-hidden="true" />
        <div aria-live="polite"><RichText :text="cur.message" /></div>
      </div>
      <StepControls v-model="step" :count="run.steps.length" />
    </template>
  </div>
</template>
