<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The uppercase kicker on the brand gradient, above or beside a headline
 * ("DÉFI #6").
 */
-->

<template>
  <span class="ocf-brand-pill"><slot /></span>
</template>

<style scoped>
.ocf-brand-pill {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-sm);
  border-radius: var(--border-radius-full);
  background: var(--gradient-brand);
  color: var(--color-on-brand);
  font-weight: 800;
  white-space: nowrap;
  padding: 5px 11px;
  font-size: var(--font-size-xs);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
</style>
