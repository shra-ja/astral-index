<script setup lang="ts">
// Presentational: the UIGF File card. It offers the saved accounts to export, All
// accounts among them, and asks for the export with an event; the caller exports
// and reports how it went, which a status region announces. A game without export
// says it is coming soon, as Import's sources do.
import { FileUp } from '@lucide/vue'
import type { SavedAccount } from '../../commands'
import type { ExportOutcome } from '../../composables/useExport'
import AccountSelector from '../shared/AccountSelector.vue'
import ActionCard from '../shared/ActionCard.vue'
import StatusLine from '../shared/StatusLine.vue'
import LeftOut from './LeftOut.vue'

// `accounts` is null until read, or when they couldn't be, which leaves no selector.
defineProps<{
  game: string
  available: boolean
  accounts: readonly SavedAccount[] | null
  chosen: { uid: string; server: string } | null
  exporting: boolean
  outcome: ExportOutcome | null
}>()
const emit = defineEmits<{ export: []; choose: [account: SavedAccount]; all: [] }>()
</script>

<template>
  <ActionCard
    id="export-title"
    title="UIGF File"
    text="A UIGF v4.2 JSON file with each account’s rolls, which other UIGF tools can import."
    :points="[
      'IDs and times exactly as saved, in the server’s time',
      'Rolls saved without a banner ID are left out, as UIGF requires one',
      'Written on this device; nothing is sent anywhere',
    ]"
    accent
    :icon="FileUp"
  >
    <div v-if="available && accounts?.length" class="choice">
      <span>Account to export</span>
      <AccountSelector
        :accounts
        :current="chosen"
        all
        label="Account to export"
        :disabled="exporting"
        @switch="emit('choose', $event)"
        @all="emit('all')"
      />
    </div>
    <template #actions>
      <button type="button" :disabled="!available || exporting" @click="emit('export')">
        {{ exporting ? 'Exporting…' : 'Export UIGF file…' }}
      </button>
    </template>
    <template #status>
      <p v-if="!available" class="soon">Export for {{ game }} is coming soon.</p>
      <template v-else-if="outcome?.kind === 'saved'">
        <StatusLine tone="done"
          >Saved <span class="name">{{ outcome.name }}</span
          >, with {{ outcome.summary }}.</StatusLine
        >
        <LeftOut v-if="outcome.leftOut.length" heading="Left out:" :items="outcome.leftOut" />
      </template>
      <LeftOut
        v-else-if="outcome?.kind === 'nothing'"
        heading="Nothing to export, so no file was saved. Left out:"
        :items="outcome.leftOut"
      />
      <StatusLine v-else-if="outcome?.kind === 'failed'" tone="failed">{{
        outcome.message
      }}</StatusLine>
    </template>
  </ActionCard>
</template>

<style scoped>
.choice {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}
.choice > span {
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 500;
}
/* The menu opens below the selector, from its left edge, inside the card. */
.choice :deep(.menu) {
  right: auto;
  left: 0;
}
.name {
  color: var(--text-soft);
  overflow-wrap: anywhere;
}
.soon {
  margin: 0;
  color: var(--text-muted);
  font-size: 13px;
}
</style>
