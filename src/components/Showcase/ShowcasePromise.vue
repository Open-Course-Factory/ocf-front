<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The promise at the top of a showcase page: one sentence, its end in the
 * accent colour, then a short sub line.
 */
-->

<template>
  <div class="labinux-promise">
    <h1 class="labinux-promise-title">{{ title }} <span class="labinux-promise-accent">{{ accent }}</span></h1>
    <p v-if="sub" class="labinux-promise-sub">{{ sub }}</p>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ title: string, accent: string, sub?: string }>(), { sub: '' })
</script>

<style scoped>
.labinux-promise {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.labinux-promise-title {
  margin: 0;
  font-size: var(--font-size-display-md);
  line-height: 1.05;
  font-weight: 800;
  letter-spacing: -0.025em;
  color: var(--color-text-primary);
  text-wrap: balance;
}

/* The promise on one line, its accent on the next: no word left alone. */
.labinux-promise-accent { display: block; color: var(--color-link); }

.labinux-promise-sub {
  max-width: 760px;
  margin: 0;
  font-size: var(--font-size-xl);
  line-height: 1.55;
  color: var(--color-text-muted);
}
</style>
