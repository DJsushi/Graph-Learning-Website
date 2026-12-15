<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { data } from '../../data/site.data'
import { loadProgress, progress } from '@gv/progress'
import DataTools from './DataTools.vue'

onMounted(loadProgress)
const solved = (ids: string[]) => ids.filter(id => progress.solved[id]).length
const total = computed(() => data.totals.exercises)
const totalSolved = computed(() => solved([...new Set(data.lessons.flatMap(l => l.exercises))]))
</script>

<template>
  <div class="ga-practice">
    <p class="ga-practice-total"><strong>{{ totalSolved }}</strong> of {{ total }} exercises and quick checks solved.</p>
    <div class="ga-practice-grid">
      <a v-for="l in data.lessons" :key="l.slug" class="ga-practice-card" :href="withBase(`/practice/${l.slug}`)">
        <span class="ga-practice-course">{{ l.course === 'theory' ? 'Theory' : 'Algorithms' }} {{ l.lecture }}</span>
        <span class="ga-practice-title">{{ l.title }}</span>
        <span class="ga-meter" role="progressbar" :aria-valuenow="solved(l.exercises)" :aria-valuemin="0" :aria-valuemax="l.exercises.length" :aria-label="`${l.title}: ${solved(l.exercises)} of ${l.exercises.length} solved`">
          <span class="ga-meter-fill" :style="{ width: `${l.exercises.length ? (100 * solved(l.exercises)) / l.exercises.length : 0}%` }" />
        </span>
        <span class="ga-practice-count">{{ solved(l.exercises) }} / {{ l.exercises.length }}</span>
      </a>
    </div>
    <DataTools />
  </div>
</template>
