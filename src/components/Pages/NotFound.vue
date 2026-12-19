<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The address leads nowhere: a typo, or a page that no longer exists.
 */
-->

<template>
  <main class="labinux-not-found">
    <InstanceBrand />
    <EmptyState
      :icon="Signpost"
      :title="t('notFound.title')"
      :description="t('notFound.description')"
      :action-text="t('notFound.home')"
      @action="router.push('/')"
    />
  </main>
</template>

<script setup lang="ts">
import { Signpost } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import { useTranslations } from '../../composables/useTranslations'
import EmptyState from '../Common/EmptyState.vue'
import InstanceBrand from '../Common/InstanceBrand.vue'

const router = useRouter()

const { t } = useTranslations({
  en: {
    notFound: {
      title: 'This page does not exist',
      description: 'The address may be mistyped, or the page may have moved.',
      home: 'Back to the home page'
    }
  },
  fr: {
    notFound: {
      title: "Cette page n'existe pas",
      description: "L'adresse contient peut-être une erreur, ou la page a été déplacée.",
      home: "Revenir à l'accueil"
    }
  }
})
</script>

<style scoped>
.labinux-not-found {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-lg);
  background: var(--color-bg-secondary);
}
</style>
