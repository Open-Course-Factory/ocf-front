<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A titled part of a page whose title folds it: the labs of a course, in a
 * class or on a learner's page. Its content is a RowList.
 */
-->

<template>
  <section class="labinux-fold" :aria-label="title">
    <div class="labinux-fold-head">
      <div>
        <h3 v-if="!untitled">
          <button type="button" :aria-expanded="!folded" data-testid="fold-section" @click="emit('toggle')">
            <ChevronDown :size="18" aria-hidden="true" />{{ title }}
          </button>
          <slot name="badge" />
        </h3>
        <small v-if="meta">{{ meta }}</small>
      </div>
      <slot name="actions" />
    </div>
    <slot v-if="!folded || untitled" />
  </section>
</template>

<script setup lang="ts">
import { ChevronDown } from 'lucide-vue-next'

defineProps<{
  title: string
  meta?: string
  folded: boolean
  /** The only part of its page: no heading, so nothing to fold it with. */
  untitled?: boolean
}>()
const emit = defineEmits<{ toggle: [] }>()
</script>

<style scoped>
/* The title and its list read as one frame. */
.labinux-fold {
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-primary);
}

.labinux-fold-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-xs) var(--spacing-md);
  padding: 10px var(--spacing-md);
}

.labinux-fold-head > div {
  flex: 1 1 240px;
}

.labinux-fold h3 {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin: 0;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.labinux-fold h3 button {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  min-height: 32px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.labinux-fold h3 svg {
  flex: none;
  color: var(--color-text-muted);
}

.labinux-fold h3 button[aria-expanded="false"] svg {
  transform: rotate(-90deg);
}

.labinux-fold h3 button:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.labinux-fold-head small {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.labinux-fold :deep(.labinux-row-list) {
  border: 0;
  border-top: var(--border-width-thin) solid var(--color-border-light);
  border-radius: 0 0 var(--border-radius-lg) var(--border-radius-lg);
}

/* Each lab is its own card there: no frame around them. */
@media (max-width: 768px) {
  .labinux-fold {
    border: 0;
    background: none;
  }

  .labinux-fold-head {
    padding-inline: 0;
  }

  .labinux-fold :deep(.labinux-row-list) {
    border: 0;
  }
}
</style>
