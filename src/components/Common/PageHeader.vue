<!-- The top of a page: its title, and beside it what the page offers first (a button, a short fact).
     The intro slot takes an intro that holds a link. -->
<template>
  <header class="labinux-page-header">
    <div class="labinux-page-header-text">
      <h1>{{ title }}</h1>
      <p v-if="intro || $slots.intro"><slot name="intro">{{ intro }}</slot></p>
    </div>
    <slot />
  </header>
</template>

<script setup lang="ts">
defineProps<{ title: string, intro?: string }>()
</script>

<style scoped>
.labinux-page-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-sm) var(--spacing-lg);
}

.labinux-page-header-text {
  flex: 1 1 240px;
}

.labinux-page-header h1 {
  margin: 0;
  font-size: var(--font-size-2xl);
  color: var(--color-text-primary);
}

.labinux-page-header p {
  margin: var(--spacing-xs) 0 0;
  font-size: var(--font-size-control);
  color: var(--color-text-muted);
}
</style>
