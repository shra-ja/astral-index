<script setup lang="ts">
// Presentational: what an export left out, under its heading: each account, or the
// rolls of one, with why.
defineProps<{ heading: string; items: readonly string[] }>()
</script>

<template>
  <div class="left-out">
    <p class="heading">{{ heading }}</p>
    <ul>
      <li v-for="item in items" :key="item">{{ item }}</li>
    </ul>
  </div>
</template>

<style scoped>
.left-out {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px;
  border: 1px solid var(--rim);
  border-radius: 10px;
  background: var(--sidebar-note);
}
.heading {
  margin: 0;
  color: var(--text-soft);
  font-size: 13px;
  font-weight: 500;
}
ul {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding-left: 18px;
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.45;
}
</style>
