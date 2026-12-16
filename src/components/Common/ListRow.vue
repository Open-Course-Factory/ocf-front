<!--
  One item of a RowList: what leads it (a state, an icon), its name, what tells
  it apart, and its actions.
-->
<template>
  <div class="labinux-list-row" :class="{ 'is-lead-on-top': leadOnTop }">
    <span v-if="$slots.lead" class="labinux-list-row-lead"><slot name="lead" /></span>
    <div class="labinux-list-row-text">
      <slot name="title"><strong>{{ title }}</strong> <slot name="badges" /></slot>
      <p v-if="description">{{ description }}</p>
      <small v-if="details">{{ details }}</small>
      <slot name="extra" />
    </div>
    <div v-if="$slots.actions" class="labinux-list-row-actions"><slot name="actions" /></div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  description?: string
  details?: string
  /** On a small screen, what leads the row has a line of its own: for a word, not an icon. */
  leadOnTop?: boolean
}>()
</script>

<style scoped>
.labinux-list-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-sm) var(--spacing-md);
  min-height: 68px;
  padding: 12px var(--spacing-md);
}

.labinux-list-row + .labinux-list-row {
  border-top: var(--border-width-thin) solid var(--color-border-light);
}

.labinux-list-row-lead {
  flex: none;
}

.labinux-list-row-text {
  flex: 1 1 220px;
  min-width: 0;
}

.labinux-list-row-text strong {
  overflow-wrap: anywhere;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.labinux-list-row-text p {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.labinux-list-row-text small {
  display: block;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.labinux-list-row-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin-left: auto;
}

/* On a small screen each row is a card, its main action the widest. */
@media (max-width: 768px) {
  .labinux-list-row,
  .labinux-list-row + .labinux-list-row {
    background: var(--color-bg-primary);
    border: var(--border-width-thin) solid var(--color-border-light);
    border-radius: var(--border-radius-lg);
  }

  .labinux-list-row-text {
    flex: 1 1 0;
  }

  .is-lead-on-top .labinux-list-row-lead,
  .is-lead-on-top .labinux-list-row-text,
  .labinux-list-row-actions {
    flex: 1 1 100%;
  }

  .labinux-list-row-actions {
    flex-wrap: wrap;
    margin-left: 0;
  }

  .labinux-list-row-actions :deep(.btn:not(.btn-ghost):not(.btn-ghost-danger)) {
    flex: 1;
    justify-content: center;
    min-height: 44px;
  }
}
</style>
