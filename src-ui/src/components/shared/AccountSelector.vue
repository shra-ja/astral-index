<script setup lang="ts">
// Presentational: the chosen account, as a switcher while more than one is saved and
// as text otherwise. A screen may offer All accounts (`all`), chosen while `current`
// is null, and name the selector with its own `label`. It passes on the account
// chosen in the switcher, or `all`.
import { computed } from 'vue'
import type { SavedAccount } from '../../commands'
import AccountChip from './AccountChip.vue'
import AccountSwitcher from './AccountSwitcher.vue'

const props = defineProps<{
  accounts: SavedAccount[]
  current: { uid: string; server: string } | null
  all?: boolean
  label?: string
}>()
const emit = defineEmits<{ switch: [account: SavedAccount]; all: [] }>()
// The account shown as text: the one chosen, or the only one All accounts covers.
const shown = computed(() => props.current ?? props.accounts[0])
</script>

<template>
  <AccountSwitcher
    v-if="accounts.length > 1"
    :accounts
    :current
    :all
    :label
    @switch="emit('switch', $event)"
    @all="emit('all')"
  />
  <AccountChip v-else-if="shown" :uid="shown.uid" :server="shown.server" :label />
</template>
