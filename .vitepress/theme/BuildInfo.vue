<script setup lang="ts">
// The commit the site is built from (config.mts), under doc pages with a sidebar: VitePress hides its footer, which has the line, there.
import { useSidebar } from 'vitepress/theme'
declare const __GA_BUILD__: string
const line = __GA_BUILD__
const { hasSidebar } = useSidebar()
</script>

<template>
  <p v-if="line && hasSidebar" class="ga-lesson-credit ga-build" v-html="line" />
</template>
