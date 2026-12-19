<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The frame of the challenges' admin pages (schedule, subscribers, e-mails
 * sent, statistics): a title and what the page is for, then its error, its
 * loading, or the page. The pages' shared bits of text and tables are styled
 * here once: .ocf-challenge-admin-heading, -muted and -scroll.
 */
-->

<template>
  <div class="ocf-challenge-admin">
    <header class="ocf-challenge-admin-header">
      <h1>{{ title }}</h1>
      <p class="ocf-challenge-admin-muted">{{ subtitle }}</p>
    </header>

    <ErrorAlert v-if="error" :message="error" :dismissible="false" />
    <p v-else-if="loading" class="ocf-challenge-admin-loading"><Loader2 :size="16" class="ocf-spin" aria-hidden="true" /></p>
    <slot v-else />
  </div>
</template>

<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next'
import ErrorAlert from '../UI/ErrorAlert.vue'

defineProps<{ title: string; subtitle: string; error?: string; loading?: boolean }>()
</script>

<style scoped>
.ocf-challenge-admin {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
  padding: var(--spacing-lg);
}

.ocf-challenge-admin-loading {
  text-align: center;
  color: var(--color-text-muted);
}
</style>

<!-- Not scoped: the pages use these classes in their own templates, under this frame only. -->
<style>
.ocf-challenge-admin .ocf-challenge-admin-muted {
  margin: 0;
  color: var(--color-text-muted);
}

.ocf-challenge-admin .ocf-challenge-admin-heading {
  margin: var(--spacing-md) 0 var(--spacing-sm);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

/* A wide table scrolls on a narrow screen; the page does not. */
.ocf-challenge-admin .ocf-challenge-admin-scroll {
  overflow-x: auto;
}
</style>
