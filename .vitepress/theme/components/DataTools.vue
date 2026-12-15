<script setup lang="ts">
// Export everything this browser keeps for the reader to a file, import it in another browser (backup.ts), or delete the progress.
import { ref } from 'vue'
import { dayKey, resetProgress } from '@gv/progress'
import { exportBackup, importBackup } from '@gv/backup'

const msg = ref('')
const confirmReset = ref(false)

function download() {
  const blob = new Blob([exportBackup()], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `graph-atlas-backup-${dayKey(Date.now())}.json`
  a.click()
  URL.revokeObjectURL(a.href)
  msg.value = 'Saved. Import this file in the other browser to carry on there.'
}
function upload(ev: Event) {
  const input = ev.target as HTMLInputElement
  const f = input.files?.[0]
  if (!f) return
  f.text().then(t => {
    try { importBackup(t); msg.value = 'Imported and merged with what this browser had.' }
    catch { msg.value = 'That file is not a Graph Atlas backup.' }
    input.value = '' // the same file can be chosen again
  })
}
</script>

<template>
  <div class="ga-practice-tools">
    <button type="button" class="ga-btn" title="Reading history, study times, flashcards, exercises, settings and the playground graph" @click="download">Export my data</button>
    <label class="ga-btn">Import data<input type="file" accept="application/json,.json" class="ga-sr-only" @change="upload" /></label>
    <button v-if="!confirmReset" type="button" class="ga-btn ga-btn-quiet" @click="confirmReset = true">Reset progress…</button>
    <template v-else>
      <span>Delete all saved progress?</span>
      <button type="button" class="ga-btn" @click="resetProgress(); confirmReset = false">Delete</button>
      <button type="button" class="ga-btn ga-btn-quiet" @click="confirmReset = false">Cancel</button>
    </template>
    <span role="status">{{ msg }}</span>
  </div>
</template>
