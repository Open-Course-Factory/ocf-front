<!-- One machine to choose from: a blank system or a ready-made one. Every
     tile of a kind has the same lines, empty or not, so the same size: a
     ready-made machine four, a blank system (compact) its name and one line. -->
<template>
  <button type="button" class="labinux-machine-tile" :class="{ 'is-available': available, 'is-locked': refusal, 'is-compact': compact }" :aria-pressed="selected" :title="compact ? refusal : undefined">
    <span class="labinux-machine-tile-icon" aria-hidden="true">
      <i v-if="brand" :class="brand" :style="color && { '--labinux-brand': color }"></i>
      <component :is="icon" v-else :size="24" />
    </span>
    <span class="labinux-machine-tile-text">
      <strong :title="title">{{ title }}</strong>
      <span class="labinux-machine-tile-desc" :title="description">{{ description }}</span>
      <template v-if="!compact">
        <span class="labinux-machine-tile-facts" :title="facts">{{ facts }}</span>
        <span class="labinux-machine-tile-status">
          <span v-if="available" class="labinux-pill is-success">{{ t('machineTile.available') }}</span>
          <template v-else-if="refusal">
            <Lock class="labinux-machine-tile-lock" :size="16" aria-hidden="true" />
            <span class="labinux-machine-tile-reason" :title="refusal">{{ refusal }}</span>
          </template>
        </span>
      </template>
    </span>
    <!-- A compact tile has no line for a reason: its group says it once. -->
    <Lock v-if="compact && refusal" class="labinux-machine-tile-lock" :size="16" aria-hidden="true" />
    <ChevronRight class="labinux-machine-tile-go" :size="18" aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import { ChevronRight, Lock } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'

defineProps<{
  title: string
  /** A ready-made machine's lucide icon. */
  icon?: Component
  /** A distribution's FontAwesome brand mark (lucide has no brand icons), drawn in `color`. */
  brand?: string
  color?: string
  description?: string
  facts?: string
  selected: boolean
  /** A blank system: its name and one line of description, nothing else. */
  compact?: boolean
  /** ocf-core would start it: the tile says so. */
  available?: boolean
  /** Why this machine cannot start, in words; '' when it can. */
  refusal?: string
}>()

const { t } = useTranslations({
  en: { machineTile: { available: 'Available' } },
  fr: { machineTile: { available: 'Disponible' } }
})
</script>

<style scoped>
.labinux-machine-tile {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
  min-height: 68px;
  padding: 12px 14px;
  border: 2px solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-primary);
  color: var(--color-text-secondary);
  text-align: left;
  cursor: pointer;
}

.labinux-machine-tile:hover {
  border-color: var(--color-border-medium);
}

.labinux-machine-tile:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.labinux-machine-tile[aria-pressed="true"] {
  border-color: var(--color-primary);
  background: var(--color-primary-bg);
}

/* The accent sits inside the border, so the selected border still shows. */
.labinux-machine-tile.is-available {
  box-shadow: inset 4px 0 0 var(--color-success);
}

/* Muted by colours, not by opacity: the reason must stay readable. */
.labinux-machine-tile.is-locked {
  background: var(--color-bg-tertiary);
}

.labinux-machine-tile.is-locked .labinux-machine-tile-icon,
.labinux-machine-tile.is-locked .labinux-machine-tile-text strong {
  color: var(--color-text-muted);
}


.labinux-machine-tile-icon {
  flex: none;
  width: 32px;
  font-size: 24px;
  line-height: 1.2;
  text-align: center;
  color: var(--color-link);
}

/* A brand colour as is on a light page, lightened on a dark one, where the
   dark ones (Debian, Alpine, AlmaLinux) would vanish. */
.labinux-machine-tile-icon i {
  color: var(--labinux-brand, var(--color-link));
}

[data-theme="dark"] .labinux-machine-tile-icon i {
  color: color-mix(in srgb, var(--labinux-brand, var(--color-link)) 55%, var(--color-text-primary));
}

/* The 24 px lucide icon in the 29 px line box of the brand mark. */
.labinux-machine-tile-icon svg {
  display: block;
  margin: 2px auto;
}

.labinux-machine-tile-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  font-size: var(--font-size-sm);
  line-height: 1.45;
}

/* One line each, cut short with an ellipsis, the tooltip holding the rest. */
.labinux-machine-tile-text strong,
.labinux-machine-tile-facts {
  min-height: 1.45em;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.labinux-machine-tile-text strong {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

/* Two lines, reserved even when empty: the panel gives the whole text. */
.labinux-machine-tile-desc,
.labinux-machine-tile-reason {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
}

.labinux-machine-tile-desc,
.labinux-machine-tile-status {
  min-height: calc(2 * 1.45em);
}

.labinux-machine-tile.is-compact .labinux-machine-tile-desc {
  display: block;
  min-height: 1.45em;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.labinux-machine-tile-facts {
  margin-top: var(--spacing-xs);
  color: var(--color-text-muted);
}

.labinux-machine-tile-status {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: var(--spacing-xs);
}

.labinux-machine-tile-reason {
  color: var(--color-text-primary);
}

.labinux-machine-tile-lock {
  flex: none;
  margin-top: 2px;
  color: var(--color-text-muted);
}

.labinux-machine-tile-go {
  display: none;
}

/* On a small screen the tiles are the rows of one list, and a row opens the
   machine's settings. */
@media (max-width: 1100px) {
  .labinux-machine-tile,
  .labinux-machine-tile[aria-pressed="true"] {
    align-items: center;
    border: 0;
    border-top: var(--border-width-thin) solid var(--color-border-light);
    border-radius: 0;
    background: transparent;
  }

  .labinux-machine-tile.is-locked {
    background: var(--color-bg-tertiary);
  }

  .labinux-machine-tile-facts {
    display: none;
  }

  /* Beside the name, wherever the row's chevron sits. */
  .labinux-machine-tile-icon {
    align-self: flex-start;
  }

  .labinux-machine-tile-go {
    display: block;
    flex: none;
    color: var(--color-text-muted);
  }
}
</style>
