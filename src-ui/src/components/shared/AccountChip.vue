<script setup lang="ts">
// Presentational: the chosen account, as text, while it is the only saved account;
// with more, the account selector shows the account switcher instead. `label` names
// it before the account, as "Account" unless the screen gives its own.
import { spokenAccount } from '../../format'
import AccountName from './AccountName.vue'

const { label = 'Account' } = defineProps<{ uid: string; server: string; label?: string }>()
</script>

<template>
  <div class="account" role="group" :aria-label="`${label}: ${spokenAccount({ uid, server })}`">
    <AccountName :uid :server />
  </div>
</template>

<style scoped>
.account {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 40px;
  padding: 0 14px;
  border: 1px solid var(--rim);
  border-radius: 8px;
  background: var(--panel);
}
</style>
