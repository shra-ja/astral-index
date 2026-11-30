<script setup lang="ts">
// Presentational: a screen's or step's title and what it is for. A step that appears
// may name its section by the heading (`id`) and focus it as it appears
// (`autofocus`), so it is announced.
import { onMounted, useTemplateRef } from 'vue'

const props = defineProps<{ title: string; text: string; id?: string; autofocus?: boolean }>()
const heading = useTemplateRef('heading')
onMounted(() => {
  if (props.autofocus) heading.value!.focus()
})
</script>

<template>
  <div class="intro">
    <h2 :id ref="heading" :tabindex="autofocus ? -1 : undefined">{{ title }}</h2>
    <p>{{ text }}</p>
  </div>
</template>

<style scoped>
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
/* Text may name a file, so long words break rather than overflow. */
p {
  margin: 0;
  color: var(--text-secondary);
  font-size: 15px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
</style>
