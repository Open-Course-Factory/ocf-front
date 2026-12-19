<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */
-->

<template>
  <div class="nav-menu-shell" :class="{ collapsed: isMenuCollapsed }">
    <header v-if="showHeader" class="menu-header">
      <h1>
        <a @click="$emit('back')" class="back-link" style="cursor: pointer;">
          <ArrowLeft :size="20" aria-hidden="true" />
          <span class="menu-text">{{ headerTitle }}</span>
        </a>
      </h1>
    </header>
    <nav class="menu-nav">
      <p v-if="title && !isMenuCollapsed" class="labinux-nav-title" data-testid="nav-title">{{ title }}</p>
      <slot></slot>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next'

withDefaults(defineProps<{
  isMenuCollapsed?: boolean
  headerTitle?: string
  showHeader?: boolean
  /** The area's name under the way back: "Mon compte", an organisation's name. */
  title?: string
}>(), {
  isMenuCollapsed: false,
  headerTitle: '',
  showHeader: true,
  title: ''
})

defineEmits<{
  back: []
}>()
</script>

<style scoped>
.nav-menu-shell {
  background-color: var(--color-gray-800);
  color: var(--color-border-light);
  height: 100%;
  padding: var(--spacing-lg);
  animation: fadeIn 0.5s ease-in-out;
  transition: width var(--transition-slow) ease;
  overflow: hidden;
}

.nav-menu-shell.collapsed {
  width: 80px;
}

/* Header */
.menu-header {
  margin-bottom: 30px;
}

.menu-header h1 {
  margin: 0;
}

.menu-header h1 a {
  font-size: 1.5rem;
  color: var(--color-border-light);
  text-decoration: none;
  display: flex;
  align-items: center;
  gap: 15px;
  transition: color var(--transition-slow);
}

.menu-header h1 a:hover {
  color: var(--color-white);
}

/* Header in collapsed mode */
.nav-menu-shell.collapsed .menu-header {
  margin-bottom: 0;
}

.nav-menu-shell.collapsed .menu-header h1 a {
  flex-direction: column;
  align-items: center;
  gap: 5px;
}

/* Nav area */
.menu-nav {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.menu-nav :deep(ul) {
  list-style-type: none;
  padding: 0;
  margin: 0;
}

.labinux-nav-title {
  margin: 8px 12px 4px;
  color: var(--color-text-primary);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
}

/* Hide menu-text in collapsed mode — only in headers, not in popup submenus */
.nav-menu-shell.collapsed .menu-text,
.nav-menu-shell.collapsed :deep(.category-header .menu-text) {
  opacity: 0;
  width: 0;
  height: 0;
}

/* Fade-in animation */
@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>
