<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A dark block that carries a headline: the brand gradient as a disc in its
 * corner, light text. The consumer sets the padding and lays out the content;
 * the title, its accent and the text below take the classes styled here.
 */
-->

<template>
  <component :is="tag" class="ocf-billboard">
    <span class="ocf-billboard-disc" aria-hidden="true"></span>
    <slot />
  </component>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ tag?: string }>(), { tag: 'div' })
</script>

<style scoped>
.ocf-billboard {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  background: var(--color-billboard-bg);
  color: var(--color-billboard-text);
}

.ocf-billboard-disc {
  position: absolute;
  right: -80px;
  top: -90px;
  width: 240px;
  height: 240px;
  border-radius: var(--border-radius-full);
  background: var(--gradient-brand);
  opacity: 0.35;
}

/* Content sits above the disc. */
:slotted(*) {
  position: relative;
}

:slotted(.ocf-billboard-title) {
  margin: 0;
  color: var(--color-billboard-text);
  font-size: var(--font-size-3xl);
  line-height: 1.08;
  font-weight: 800;
  letter-spacing: -0.02em;
}

:slotted(.ocf-billboard-accent) {
  color: var(--color-billboard-accent);
}

:slotted(.ocf-billboard-text) {
  margin: 0;
  font-size: var(--font-size-base);
  line-height: 1.55;
  color: var(--color-billboard-muted);
}
</style>
