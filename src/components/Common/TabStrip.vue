<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Shared tab strip with WAI-ARIA tablist semantics and arrow-key navigation.
 *
 * Usage (v-model on a string key):
 *
 *   <TabStrip
 *     v-model="activeTab"
 *     :tabs="[{ key: 'general', label: 'General' }, ...]"
 *     :aria-label="'Scenario settings'"
 *   />
 *   <div v-if="activeTab === 'general'" :id="`panel-general`" role="tabpanel" aria-labelledby="tab-general">
 *     ...
 *   </div>
 *
 * Tab buttons render with id="tab-{key}" so panels can be associated via
 * aria-labelledby. Arrow Left/Right cycles through tabs, Home/End jumps to
 * the first/last. Focus follows the active tab.
 */
-->

<template>
  <div
    class="tab-strip"
    :class="{ 'tab-strip--window': variant === 'window' }"
    role="tablist"
    :aria-label="ariaLabel"
    @keydown="onKeydown"
  >
    <button
      v-for="tab in tabs"
      :key="tab.key"
      :id="`tab-${tab.key}`"
      type="button"
      class="tab-strip__btn"
      :class="{ active: modelValue === tab.key }"
      role="tab"
      :aria-selected="modelValue === tab.key"
      :aria-controls="`panel-${tab.key}`"
      :tabindex="modelValue === tab.key ? 0 : -1"
      :style="tab.color ? { '--tab-color': tab.color, '--tab-text-color': tab.textColor } : undefined"
      @click="emit('update:modelValue', tab.key)"
    >
      <component :is="tab.icon" v-if="tab.icon" :size="16" aria-hidden="true" />
      {{ tab.label }}
      <span v-if="tab.status" class="tab-strip__dot" :class="`is-${tab.status}`" :title="tab.statusLabel" aria-hidden="true"></span>
      <span v-if="tab.statusLabel" class="ocf-sr-only">{{ tab.statusLabel }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'

export interface TabDefinition {
  key: string
  label: string
  icon?: Component
  // The window variant: the tab's own colour (its icon's, then its label's), and a status dot.
  color?: string
  textColor?: string
  status?: 'on' | 'starting' | 'cut'
  statusLabel?: string
}

interface Props {
  tabs: TabDefinition[]
  modelValue: string
  ariaLabel?: string
  // 'window': tabs that join the panel under them, like a window's tabs.
  variant?: 'default' | 'window'
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'update:modelValue', key: string): void
}>()

function onKeydown(e: KeyboardEvent) {
  const keys = props.tabs.map(t => t.key)
  const i = keys.indexOf(props.modelValue)
  if (i === -1) return
  let next = i
  if (e.key === 'ArrowRight') next = (i + 1) % keys.length
  else if (e.key === 'ArrowLeft') next = (i - 1 + keys.length) % keys.length
  else if (e.key === 'Home') next = 0
  else if (e.key === 'End') next = keys.length - 1
  else return
  e.preventDefault()
  emit('update:modelValue', keys[next])
  // Focus the newly active tab on the next frame
  requestAnimationFrame(() => {
    const el = document.getElementById(`tab-${keys[next]}`) as HTMLElement | null
    el?.focus()
  })
}
</script>

<style scoped>
.tab-strip {
  display: flex;
  border-bottom: 2px solid var(--color-border);
  gap: 0;
}

.tab-strip__btn {
  padding: 0.5rem 1rem;
  border: none;
  background: none;
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s;
  border-bottom: 2px solid transparent;
  margin-bottom: -2px;
  font-family: inherit;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.tab-strip__btn:hover {
  color: var(--color-text-primary);
  background: var(--color-surface-hover);
}

.tab-strip__btn.active {
  color: var(--color-primary);
  border-bottom-color: var(--color-primary);
  font-weight: 600;
}

/* Window tabs: the active one joins the panel under it, like a window's tab. */
.tab-strip--window {
  border-bottom: none;
  gap: 2px;
}

.tab-strip--window .tab-strip__btn {
  margin-bottom: 0;
  border: var(--border-width-thin) solid transparent;
  border-bottom: none;
  border-radius: var(--border-radius-md) var(--border-radius-md) 0 0;
  color: var(--tab-text-color, var(--color-text-secondary));
  font-weight: 600;
}

.tab-strip--window .tab-strip__btn svg {
  color: var(--tab-color, inherit);
}

.tab-strip--window .tab-strip__btn.active {
  border-color: var(--color-border-light);
  background: var(--color-bg-primary);
  color: var(--tab-text-color, var(--color-text-primary));
  position: relative;
  z-index: 1;
  /* Covers the panel's top border under it: tab and panel are one shape. */
  margin-bottom: calc(-1 * var(--border-width-thin));
}

.tab-strip__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-success);
}

.tab-strip__dot.is-starting {
  background: var(--color-warning);
}

.tab-strip__dot.is-cut {
  background: var(--color-danger);
}

.tab-strip__btn:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}
</style>
