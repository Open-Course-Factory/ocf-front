<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The promise at the top of a showcase page: one sentence, its end in the
 * accent colour, then a short sub line. A page of the application names
 * itself in the kicker, its heading, and says a compact promise under it.
 */
-->

<template>
  <div class="labinux-promise" :class="{ 'labinux-promise--compact': size === 'compact' }">
    <h1 v-if="kicker" class="labinux-kicker labinux-promise-kicker">{{ kicker }}</h1>
    <component :is="kicker ? 'p' : 'h1'" class="labinux-promise-title">{{ title }} <span class="labinux-promise-accent">{{ accent }}</span></component>
    <p v-if="sub" class="labinux-promise-sub">{{ sub }}</p>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
  title: string
  accent: string
  sub?: string
  /** The page's name, its heading: the promise then reads as a line under it. */
  kicker?: string
  /** Compact: the size of a working page's header, not of the welcome page. */
  size?: 'regular' | 'compact'
}>(), { sub: '', kicker: '', size: 'regular' })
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

.labinux-promise-kicker {
  align-self: flex-start;
  margin: 0;
}

.labinux-promise--compact {
  gap: 10px;
}

.labinux-promise--compact .labinux-promise-title {
  font-size: var(--font-size-3xl);
  line-height: 1.15;
}

/* Compact: one sentence that wraps where it must, not two lines. */
.labinux-promise--compact .labinux-promise-accent {
  display: inline;
}
</style>
