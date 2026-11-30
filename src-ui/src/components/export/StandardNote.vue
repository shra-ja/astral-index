<script setup lang="ts">
// Presentational: the note that exports follow UIGF v4.2, as UIGF's certification
// asks, with a button asking for the standard in the browser. The caller opens it
// and says when it couldn't, which a status region announces.
import { ExternalLink } from '@lucide/vue'
import StatusLine from '../shared/StatusLine.vue'

defineProps<{ failure: string | null }>()
const emit = defineEmits<{ open: [] }>()
</script>

<template>
  <div class="standard">
    <div class="line">
      <p>Exports follow UIGF v4.2, a shared format for gacha records.</p>
      <button
        type="button"
        class="link"
        aria-label="Read the standard, in your browser"
        @click="emit('open')"
      >
        Read the standard
        <ExternalLink :size="13" aria-hidden="true" />
      </button>
    </div>
    <div role="status">
      <StatusLine v-if="failure" tone="failed">{{ failure }}</StatusLine>
    </div>
  </div>
</template>

<style scoped>
.standard {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
  color: var(--text-muted);
  font-size: 13px;
}
p {
  margin: 0;
}
.link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  border: none;
  background: none;
  color: var(--accent);
  font: inherit;
  cursor: pointer;
}
.link:hover {
  text-decoration: underline;
}
</style>
