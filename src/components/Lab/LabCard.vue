<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The card of a lab page, as the design boards draw it: a header line (an
 * icon, a title, then whatever the card reports about itself), a padded body,
 * and an optional footer inside the card. The terminal card of a class lab and
 * of a challenge is this card.
 */
-->

<template>
  <section class="ocf-lab-card" :aria-label="label">
    <!-- Bare: the page shows the title and the tools elsewhere (a lab run's bar). -->
    <header class="ocf-lab-card-header" :class="{ 'is-bare': bare }">
      <span v-if="!bare" class="ocf-lab-card-title" :title="title">
        <component :is="icon" v-if="icon" :size="20" aria-hidden="true" />
        <span class="ocf-lab-card-title-text">{{ title }}</span>
      </span>
      <slot name="header" />
    </header>
    <div class="ocf-lab-card-body"><slot /></div>
    <slot name="footer" />
  </section>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
defineProps<{ title: string; icon?: Component; label?: string; bare?: boolean }>()
</script>

<style scoped>
.ocf-lab-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-xs);
}

.ocf-lab-card-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
  padding: 10px 16px;
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
  font-size: var(--font-size-sm);
}

.ocf-lab-card-header.is-bare {
  display: none;
}

.ocf-lab-card-title {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-sm);
  min-width: 0;
  max-width: 100%;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.ocf-lab-card-title svg {
  font-size: 18px;
}

.ocf-lab-card-title-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ocf-lab-card-body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 12px;
}
</style>
