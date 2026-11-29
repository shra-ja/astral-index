<script setup lang="ts">
// The Export screen: a UIGF file of the saved history, of All accounts or one, and
// the standard it follows. Only a game with an adapter exports; another's card says
// it is coming soon and reads nothing. With nothing saved, it offers Import instead.
// Exporting and opening the standard never fetch anything themselves.
import { Download, FileUp } from '@lucide/vue'
import { computed, watch } from 'vue'
import { RouterLink } from 'vue-router'
import ExportCard from '../components/export/ExportCard.vue'
import StandardNote from '../components/export/StandardNote.vue'
import ScreenHeader from '../components/layout/ScreenHeader.vue'
import EmptyState from '../components/shared/EmptyState.vue'
import { useExport } from '../composables/useExport'
import { games, hasAdapter, terms, type Game } from '../format'

const props = defineProps<{ game: Game }>()
const available = computed(() => hasAdapter(props.game))
const {
  accounts,
  reading,
  empty,
  chosen,
  exporting,
  outcome,
  standardFailure,
  load,
  choose,
  chooseAll,
  exportFile,
  openStandard,
} = useExport()
// The accounts are read whenever the screen shows a game with an adapter, so
// switching to one on this screen reads its accounts; the read starts at once, so
// nothing shows before it ends.
watch(
  available,
  (now) => {
    if (now) void load()
  },
  { immediate: true },
)
</script>

<template>
  <main>
    <ScreenHeader title="Export" :game="games[game]" />
    <div v-if="available && empty" class="export empty">
      <EmptyState
        :icon="FileUp"
        :title="`No ${terms[game]} History to Export`"
        text="Import your history first, then export it here as a UIGF file."
      >
        <RouterLink class="button" :to="{ name: 'import', params: { game } }">
          <Download :size="16" />
          Go to Import
        </RouterLink>
      </EmptyState>
    </div>
    <div v-else-if="!reading" class="export">
      <div class="intro">
        <h2>Export {{ terms[game] }} History</h2>
        <p>Save your saved history as a file other trackers can read.</p>
      </div>
      <ExportCard
        :game="games[game]"
        :available
        :accounts
        :chosen
        :exporting
        :outcome
        @export="exportFile"
        @choose="choose"
        @all="chooseAll"
      />
      <StandardNote :failure="standardFailure" @open="openStandard" />
    </div>
  </main>
</template>

<style scoped>
.export {
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  gap: 24px;
  min-height: 0;
  padding: clamp(24px, 4vh, 40px) var(--content-pad);
  overflow-y: auto;
}
.export > :deep(.action-card) {
  max-width: 640px;
}
.empty {
  align-items: center;
  justify-content: center;
}
.intro {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}
.intro p {
  margin: 0;
  color: var(--text-secondary);
  font-size: 15px;
  line-height: 1.5;
}
</style>
