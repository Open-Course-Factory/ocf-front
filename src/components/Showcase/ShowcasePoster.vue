<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A poster of the showcase pages: coloured art with a tag and a title, then a
 * foot that says what a click does. With a destination the whole poster is the
 * link; without one, its foot holds the button, never a button inside a link.
 */
-->

<template>
  <component :is="to ? 'router-link' : 'article'" :to="to" class="labinux-poster" :class="{ 'labinux-poster--link': to, 'labinux-poster--compact': size === 'compact' }">
    <span class="labinux-poster-art" :style="artStyle">
      <Terminal :size="16" class="labinux-poster-motif" aria-hidden="true" />
      <span class="labinux-poster-tag">{{ tag }}</span>
      <span class="labinux-poster-title">{{ title }}</span>
    </span>
    <span class="labinux-poster-foot">
      <slot name="foot" />
      <slot name="cta"><span v-if="cta" class="labinux-poster-cta">{{ cta }} ›</span></slot>
    </span>
  </component>
</template>

<script setup lang="ts">
import { Terminal } from 'lucide-vue-next'
import { computed } from 'vue'
import { posterPalette } from './posterPalette'

const props = withDefaults(defineProps<{
  /** What picks its colours: a challenge's number, a lab's id. */
  seed: number | string
  tag: string
  title: string
  to?: string
  cta?: string
  /** Compact: about half the room, for a page that lists many. */
  size?: 'regular' | 'compact'
}>(), { to: undefined, cta: '', size: 'regular' })

const artStyle = computed(() => {
  const palette = posterPalette(props.seed)
  return { '--poster-bg': palette.bg, '--poster-motif': palette.motif, '--poster-fg': palette.fg }
})
</script>

<style scoped>
.labinux-poster {
  flex: 0 0 280px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-xl);
  box-shadow: var(--shadow-xs);
  text-decoration: none;
}

.labinux-poster--link:hover { text-decoration: none; border-color: var(--color-border-medium); }

.labinux-poster-art {
  position: relative;
  height: 170px;
  overflow: hidden;
  background: var(--poster-bg);
}

.labinux-poster-motif {
  position: absolute;
  right: -20px;
  top: -10px;
  /* A lucide icon takes its size from the box's font-size. */
  width: 1em;
  height: 1em;
  font-size: 150px;
  color: var(--poster-motif);
  opacity: 0.6;
}

.labinux-poster-tag {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 4px 10px;
  border-radius: var(--border-radius-pill);
  background: #ffffff;
  color: #0f172a;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
}

.labinux-poster-title {
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: 14px;
  font-size: 22px;
  line-height: 1.15;
  font-weight: 800;
  text-wrap: balance;
  letter-spacing: -0.01em;
  color: var(--poster-fg);
}

.labinux-poster-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  font-size: var(--font-size-control);
}

.labinux-poster-cta { font-weight: var(--font-weight-bold); color: var(--color-link); white-space: nowrap; }

.labinux-poster--compact {
  flex-basis: 200px;
}

.labinux-poster--compact .labinux-poster-art {
  height: 104px;
}

.labinux-poster--compact .labinux-poster-motif {
  right: -14px;
  top: -6px;
  font-size: 96px;
}

.labinux-poster--compact .labinux-poster-tag {
  top: 8px;
  left: 8px;
  padding: 2px 8px;
}

.labinux-poster--compact .labinux-poster-title {
  left: 12px;
  right: 12px;
  bottom: 10px;
  font-size: var(--font-size-lg);
}

/* Too narrow for a note and its call to action side by side: one under the other. */
.labinux-poster--compact .labinux-poster-foot {
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
  padding: 8px 12px 10px;
  font-size: var(--font-size-sm);
}

.labinux-poster--compact .labinux-poster-cta {
  align-self: flex-end;
}
</style>
