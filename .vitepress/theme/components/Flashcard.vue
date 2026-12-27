<script setup lang="ts">
import { computed, inject, type ComputedRef, type Ref } from 'vue'
import { withBase } from 'vitepress'
import RichText from '@gv/RichText.vue'
import { cardState, progress } from '@gv/progress'

const props = defineProps<{ id: string; course: string; label: string; title?: string; href: string; extra?: boolean | string; hint?: string; linkText?: string }>()
const deck = inject<{ register: (c: { id: string; course: string; extra: boolean }) => void; currentId: ComputedRef<string | undefined>; revealed: Ref<boolean> }>('deck')!
const isExtra = props.extra === '' || props.extra === true || props.extra === 'true'
deck.register({ id: props.id, course: props.course, extra: isExtra })
const active = computed(() => deck.currentId.value === props.id)
const saved = computed(() => progress.cards[props.id] && cardState(progress.cards[props.id]))
const box = computed(() => saved.value?.box ?? 0)
const when = computed(() => saved.value ? `Next review ${new Date(saved.value.due).toLocaleDateString()}; ${box.value} of 4 learned` : 'New card')
</script>

<template>
  <article v-show="active" class="ga-card" :aria-hidden="!active">
    <header class="ga-card-front">
      <span class="ga-card-label" :data-kind="label">{{ label }}</span>
      <span v-if="title" class="ga-card-title"><RichText :text="title" /></span>
      <span class="ga-card-box" :title="when" role="img" :aria-label="when">{{ '●'.repeat(box) }}{{ '○'.repeat(4 - box) }}</span>
    </header>
    <div v-if="$slots.front" class="ga-card-question"><slot name="front" /></div>
    <div v-show="deck.revealed.value" class="ga-card-back">
      <slot />
      <a class="ga-card-link" :href="withBase(href)">{{ linkText ?? 'Open in the lesson' }}</a>
    </div>
    <p v-show="!deck.revealed.value" class="ga-card-hint">{{ hint ?? 'Try to state it from memory first.' }}</p>
  </article>
</template>
