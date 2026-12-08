<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A challenge level's name as a small badge: Découverte / Discovery, Expert.
 */
-->

<template>
  <span class="badge ocf-challenge-level-badge" :class="level === 'expert' ? 'badge-primary' : 'badge-secondary'" data-testid="challenge-level-badge">{{ t(`challengeLevelBadge.${level}`) }}</span>
</template>

<script setup lang="ts">
import { useTranslations } from '../../composables/useTranslations'
import type { ChallengeLevel } from '../../services/domain/challenges/publicChallengeService'

defineProps<{ level: ChallengeLevel }>()

const { t } = useTranslations({
  en: { challengeLevelBadge: { discovery: 'Discovery', expert: 'Expert' } },
  fr: { challengeLevelBadge: { discovery: 'Découverte', expert: 'Expert' } }
})
</script>

<style scoped>
/* The shared .badge, bold so it reads next to a challenge's number. */
.ocf-challenge-level-badge { font-weight: var(--font-weight-bold); }
</style>
