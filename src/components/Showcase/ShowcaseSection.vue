<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A section of a showcase page: its title and sub line, then its row of
 * posters, which scrolls sideways, or whatever else it holds.
 */
-->

<template>
  <section class="labinux-section">
    <div class="labinux-section-head">
      <h2 class="labinux-section-title">{{ title }}</h2>
      <span v-if="sub" class="labinux-section-sub">{{ sub }}</span>
    </div>
    <slot />
    <div v-if="$slots.posters" class="labinux-section-posters"><slot name="posters" /></div>
  </section>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ title: string, sub?: string }>(), { sub: '' })
</script>

<style scoped>
.labinux-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.labinux-section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 14px;
}

.labinux-section-title {
  margin: 0;
  font-size: var(--font-size-2xl);
  font-weight: 800;
  letter-spacing: -0.01em;
  color: var(--color-text-primary);
}

.labinux-section-sub {
  font-size: var(--font-size-base);
  color: var(--color-text-muted);
}

.labinux-section-posters {
  display: flex;
  gap: 16px;
  overflow-x: auto;
  padding: 6px 2px 14px;
}
</style>
