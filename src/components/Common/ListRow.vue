<!--
  One item of a RowList: what leads it (a state, an icon), its name, what tells
  it apart, and its actions: one Button in `action`, always as wide and in the
  same place, and every other one as an .ocf-dropdown-item in `menu`. An accent
  (a colour or a gradient) draws a thin stripe at its start, in its padding.
-->
<template>
  <div class="labinux-list-row" :class="{ 'is-lead-on-top': leadOnTop, 'has-accent': accent }" :style="accent ? { '--row-accent': accent } : undefined">
    <span v-if="$slots.lead" class="labinux-list-row-lead"><slot name="lead" /></span>
    <div class="labinux-list-row-text">
      <slot name="title"><strong>{{ title }}</strong> <slot name="badges" /></slot>
      <p v-if="description">{{ description }}</p>
      <small v-if="details">{{ details }}</small>
      <slot name="extra" />
    </div>
    <div v-if="$slots.action || $slots.menu" class="labinux-list-row-actions">
      <slot name="action" />
      <!-- A row without a menu keeps its place, so the buttons stay in line. -->
      <span class="labinux-list-row-menu">
        <DropdownMenu v-if="$slots.menu" :trigger-label="t('listRow.more', { name: title })" :data-testid="menuTestid"><slot name="menu" /></DropdownMenu>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import DropdownMenu from './DropdownMenu.vue'
import { useTranslations } from '../../composables/useTranslations'

defineProps<{
  title: string
  description?: string
  details?: string
  /** On a small screen, what leads the row has a line of its own: for a word, not an icon. */
  leadOnTop?: boolean
  menuTestid?: string
  accent?: string
}>()

const { t } = useTranslations({
  en: { listRow: { more: 'More actions for {name}' } },
  fr: { listRow: { more: 'Autres actions pour {name}' } }
})
</script>

<style scoped>
.labinux-list-row {
  display: flex;
  flex-wrap: wrap;
  /* Centred on the first 44px, so nothing moves when a row unfolds. */
  align-items: flex-start;
  gap: var(--spacing-sm) var(--spacing-md);
  min-height: 68px;
  padding: 12px var(--spacing-md);
}

.labinux-list-row.has-accent {
  position: relative;
}

/* Absolute, so the row keeps its size with or without it. */
.labinux-list-row.has-accent::before {
  content: '';
  position: absolute;
  top: 12px;
  bottom: 12px;
  left: 0;
  width: 4px;
  border-radius: 0 var(--border-radius-full) var(--border-radius-full) 0;
  background: var(--row-accent);
}

.labinux-list-row + .labinux-list-row {
  border-top: var(--border-width-thin) solid var(--color-border-light);
}

.labinux-list-row-lead {
  flex: none;
  display: flex;
  align-items: center;
  min-height: 44px;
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

.labinux-list-row-actions :deep(.btn) {
  width: 190px;
  min-height: 44px;
  padding-inline: var(--spacing-sm);
}

.labinux-list-row-menu {
  flex: none;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
}

.labinux-list-row-menu :deep(.btn-icon) {
  min-width: 44px;
  min-height: 44px;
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

  .is-lead-on-top .labinux-list-row-lead {
    min-height: 0;
  }

  .labinux-list-row-actions {
    margin-left: 0;
  }

  /* No line of buttons to keep straight there. */
  .labinux-list-row-menu:empty {
    display: none;
  }

  .labinux-list-row-actions :deep(.btn) {
    flex: 1;
    width: auto;
  }
}
</style>
