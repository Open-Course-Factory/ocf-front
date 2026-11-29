<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The step's Verify button, in the panel's actions. What the check found is
 * shown with the step's text (ScenarioVerifyOutcome), not under the button.
 */
-->

<template>
  <button
    class="verify-btn"
    data-testid="scenario-verify-btn"
    :disabled="isVerifying || !isActive"
    @click="$emit('verify')"
  >
    <component :is="isVerifying ? Loader2 : CircleCheck" :size="16" :class="{ 'ocf-spin': isVerifying }" aria-hidden="true" />
    {{ isVerifying ? t('scenarioPanel.verifying') : t('scenarioPanel.verify') }}
  </button>
</template>

<script setup lang="ts">
import { CircleCheck, Loader2 } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'

defineProps<{ isActive: boolean; isVerifying: boolean }>()
defineEmits<{ verify: [] }>()

const { t } = useTranslations({
  en: { scenarioPanel: { verify: 'Verify', verifying: 'Verifying...' } },
  fr: { scenarioPanel: { verify: 'Vérifier', verifying: 'Vérification...' } }
})
</script>
