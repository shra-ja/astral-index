<script setup lang="ts">
// Presentational: the chosen account, as a switcher while more than one is saved and
// as text otherwise. A screen may offer All accounts (`all`), chosen while `current`
// is null, which it only is with `all`, name the selector with its own `label`, and
// hold the choice (`disabled`). It passes on the account
// chosen in the switcher, or `all`.
import { computed } from 'vue'
import type { SavedAccount } from '../../commands'
import AccountChip from './AccountChip.vue'
import AccountSwitcher from './AccountSwitcher.vue'

const props = defineProps<{
  accounts: readonly SavedAccount[]
  current: { uid: string; server: string } | null
  all?: boolean
  label?: string
  disabled?: boolean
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
    :disabled
    @switch="emit('switch', $event)"
    @all="emit('all')"
  />
  <AccountChip v-else-if="shown" :uid="shown.uid" :server="shown.server" :label />
</template>
