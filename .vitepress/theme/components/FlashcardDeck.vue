<script setup lang="ts">
import { computed, onMounted, provide, reactive, ref } from 'vue'
import { cardState, endOfDay, loadProgress, progress, rateCard, schedule, type Grade } from '@gv/progress'

interface Card { id: string; course: string; extra: boolean; order: number }
// shuffle: new cards in random order (where the order would give the answer away); set after mount, so the server render matches
const props = defineProps<{ reveal?: string; shuffle?: boolean }>()
const cards = reactive<Card[]>([])
const course = ref<'all' | 'theory' | 'algorithms'>('all')
const includeExtra = ref(true)
const revealed = ref(false)
const pos = ref(0)
const mounted = ref(false)

const now = ref(0)
const saved = (id: string) => (mounted.value && progress.cards[id] ? cardState(progress.cards[id]) : undefined)
// due reviews first (oldest first), then new cards in course order, then the rest ahead of schedule
const rank = (c: Card): [number, number] => {
  const s = saved(c.id)
  return !s ? [1, c.order] : s.due <= endOfDay(now.value) ? [0, s.due] : [2, s.due]
}
const queue = computed(() => cards
  .filter(c => (course.value === 'all' || c.course === course.value) && (includeExtra.value || !c.extra))
  .map(c => ({ c, r: rank(c) }))
  .sort((a, b) => a.r[0] - b.r[0] || a.r[1] - b.r[1]).map(x => x.c))
const current = computed(() => queue.value[Math.min(pos.value, queue.value.length - 1)])
const counts = computed(() => {
  const n = { due: 0, fresh: 0, known: 0 }
  for (const c of queue.value) {
    const s = saved(c.id)
    if (!s) n.fresh++
    else if (s.due <= endOfDay(now.value)) n.due++
    if (s && s.box >= 3) n.known++
  }
  return n
})
const GRADES: { g: Grade; name: string; key: string }[] = [
  { g: 1, name: 'Again', key: '1' }, { g: 2, name: 'Hard', key: '2' }, { g: 3, name: 'Good', key: '3' }, { g: 4, name: 'Easy', key: '4' },
]
// what each button would do, shown on it like a promise: "in 3 d"
const after = (g: Grade) => {
  const id = current.value?.id
  const d = schedule(id ? progress.cards[id] : undefined, g, now.value).ivl ?? 0
  return d === 0 ? 'today' : `in ${d} d`
}

provide('deck', {
  register(c: Omit<Card, 'order'>) { if (!cards.some(x => x.id === c.id)) cards.push({ ...c, order: cards.length }) },
  currentId: computed(() => current.value?.id),
  revealed,
})

onMounted(() => {
  loadProgress(); now.value = Date.now(); mounted.value = true
  if (props.shuffle) for (const c of cards) c.order = Math.random()
})

function rate(g: Grade) {
  if (!current.value) return
  const id = current.value.id
  now.value = Date.now()
  rateCard(id, g, now.value)
  revealed.value = false
  // the queue re-sorts; move on to the first card that is not the one just rated
  pos.value = queue.value[0]?.id === id && queue.value.length > 1 ? 1 : 0
}
function skip() { revealed.value = false; pos.value = (pos.value + 1) % Math.max(1, queue.value.length) }
function onKey(ev: KeyboardEvent) {
  if (ev.target instanceof HTMLSelectElement || ev.target instanceof HTMLInputElement) return
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return
  if ((ev.key === ' ' || ev.key === 'Enter') && !revealed.value && !(ev.target instanceof HTMLButtonElement || ev.target instanceof HTMLAnchorElement)) { ev.preventDefault(); revealed.value = true }
  else if (revealed.value && /^[1-4]$/.test(ev.key)) rate(Number(ev.key) as Grade)
  // the first version used A (again) and K (knew it)
  else if (revealed.value && ev.key === 'k') rate(3)
  else if (revealed.value && ev.key === 'a') rate(1)
}
</script>

<template>
  <div class="ga-deck" tabindex="0" @keydown="onKey">
    <div class="ga-deck-bar">
      <label>Course
        <select v-model="course" @change="pos = 0; revealed = false">
          <option value="all">Both courses</option>
          <option value="theory">Graph Theory</option>
          <option value="algorithms">Graph Algorithms</option>
        </select>
      </label>
      <label class="ga-check"><input v-model="includeExtra" type="checkbox" @change="pos = 0" /> Include material beyond the lectures</label>
      <span class="ga-deck-stats" aria-live="polite">{{ counts.due }} due today · {{ counts.fresh }} new · {{ counts.known }} of {{ queue.length }} known</span>
    </div>
    <p v-if="mounted && current && !counts.due && !counts.fresh" class="ga-deck-done">All caught up: no card is due today. The cards below are ahead of schedule.</p>
    <div class="ga-deck-cards"><slot /></div>
    <div class="ga-deck-actions">
      <button v-if="!revealed" type="button" class="ga-btn ga-btn-primary" aria-keyshortcuts="Space" @click="revealed = true">{{ reveal ?? 'Show statement' }} <kbd>Space</kbd></button>
      <template v-else>
        <button v-for="b in GRADES" :key="b.g" type="button" class="ga-btn" :class="{ 'ga-btn-primary': b.g === 3 }" :aria-keyshortcuts="b.key" @click="rate(b.g)">
          {{ b.name }} <span class="ga-deck-after">{{ after(b.g) }}</span> <kbd>{{ b.key }}</kbd>
        </button>
      </template>
      <button type="button" class="ga-btn ga-btn-quiet" @click="skip">Skip</button>
    </div>
  </div>
</template>

<style scoped>
.ga-deck-done { margin: 0 0 0.8rem; color: var(--vp-c-text-2); font-size: 0.9rem; }
.ga-deck-after { font-size: 0.78em; color: var(--vp-c-text-2); }
.ga-btn-primary .ga-deck-after { color: inherit; opacity: 0.8; }
</style>
