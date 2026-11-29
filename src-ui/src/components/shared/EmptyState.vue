<script setup lang="ts">
// Presentational: what a screen shows while no history is saved, as a live status:
// its icon, heading and text. The caller supplies the action, such as a link to the
// Import screen.
import type { Component } from 'vue'
defineProps<{ icon: Component; title: string; text: string }>()
</script>

<template>
  <div class="empty" role="status" aria-live="polite" aria-atomic="true">
    <span class="empty-icon" aria-hidden="true">
      <component :is="icon" :size="28" :stroke-width="1.75" />
    </span>
    <h2>{{ title }}</h2>
    <p>{{ text }}</p>
    <slot />
  </div>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  width: 100%;
  max-width: 440px;
  text-align: center;
}
.empty-icon {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border: 1px solid var(--panel-rim);
  border-radius: 16px;
  background: var(--panel);
  color: var(--text-muted);
}
h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
}
p {
  margin: 0;
  color: var(--text-secondary);
  font-size: 15px;
  line-height: 1.55;
}
</style>
