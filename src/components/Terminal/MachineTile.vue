<!-- One machine to choose from: a blank system or a ready-made one. -->
<template>
  <button type="button" class="labinux-machine-tile" :aria-pressed="selected">
    <span class="labinux-machine-tile-icon" aria-hidden="true">
      <i v-if="brand" :class="brand" :style="{ color }"></i>
      <component :is="icon" v-else :size="24" />
    </span>
    <span class="labinux-machine-tile-text">
      <strong>{{ title }}</strong>
      <span v-if="description" class="labinux-machine-tile-desc">{{ description }}</span>
      <span v-if="facts" class="labinux-machine-tile-facts">{{ facts }}</span>
    </span>
    <Lock v-if="refusal" class="labinux-machine-tile-lock" :size="16" role="img" :aria-label="refusal" />
    <ChevronRight class="labinux-machine-tile-go" :size="18" aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import { ChevronRight, Lock } from 'lucide-vue-next'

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
  /** Why this machine cannot start; '' when it can. */
  refusal?: string
}>()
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

.labinux-machine-tile-icon {
  flex: none;
  width: 32px;
  font-size: 24px;
  line-height: 1.2;
  text-align: center;
  color: var(--color-link);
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

.labinux-machine-tile-text strong {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

/* Two lines at most: the panel gives the whole description. */
.labinux-machine-tile-desc {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
}

.labinux-machine-tile-facts {
  margin-top: var(--spacing-xs);
  color: var(--color-text-muted);
}

.labinux-machine-tile-lock {
  flex: none;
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

  .labinux-machine-tile-facts {
    display: none;
  }

  .labinux-machine-tile-go {
    display: block;
    flex: none;
    color: var(--color-text-muted);
  }
}
</style>
