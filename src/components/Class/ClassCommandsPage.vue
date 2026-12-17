<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Every command typed in the class's machines: to find out what happened in one
 * of them, not to follow the class day to day. Opened from "Bilan".
 */
-->

<template>
  <div class="labinux-commands">
    <h2>{{ t('classCommands.title') }}</h2>
    <p>{{ t('classCommands.about') }}</p>
    <GroupCommandHistory :group-id="groupId" />
  </div>
</template>

<script setup lang="ts">
import { useClassContext } from '../../composables/useClassContext'
import { useTranslations } from '../../composables/useTranslations'
import GroupCommandHistory from '../Groups/GroupCommandHistory.vue'

const { groupId } = useClassContext()
const { t } = useTranslations({
  en: { classCommands: { title: 'The commands typed', about: 'Every command typed in this class\'s machines, to find out what happened in one of them.' } },
  fr: { classCommands: { title: 'Les commandes tapées', about: 'Toutes les commandes tapées dans les machines de la classe, pour comprendre ce qui s\'est passé dans l\'une d\'elles.' } }
})
</script>

<style scoped>
.labinux-commands h2 {
  margin: 0 0 4px;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.labinux-commands p {
  margin: 0 0 var(--spacing-md);
  font-size: var(--font-size-control);
  color: var(--color-text-muted);
}
</style>
