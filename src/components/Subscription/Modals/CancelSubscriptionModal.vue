<!-- Stopping a subscription (board 458, Main "cancel"): at the end of the
     period, or now. -->
<template>
  <BaseModal
    :visible="visible"
    role="alertdialog"
    :title="t('cancelSubscription.title', { plan: planName })"
    size="small"
    :is-loading="isConfirming"
    :close-on-overlay-click="!isConfirming"
    @close="$emit('close')"
  >
    <fieldset class="labinux-check-group">
      <legend class="labinux-cancel-legend">{{ t('cancelSubscription.when') }}</legend>
      <label class="labinux-choice">
        <input v-model="cancelImmediately" type="radio" name="cancel-when" :value="false" data-testid="cancel-at-period-end" />
        <span>
          <strong>{{ periodEnd ? t('cancelSubscription.atPeriodEndOn', { date: periodEnd }) : t('cancelSubscription.atPeriodEnd') }}</strong>
          <span class="labinux-choice-help">{{ t('cancelSubscription.atPeriodEndHelp') }}</span>
        </span>
      </label>
      <label class="labinux-choice">
        <input v-model="cancelImmediately" type="radio" name="cancel-when" :value="true" data-testid="cancel-now" />
        <span>
          <strong>{{ t('cancelSubscription.now') }}</strong>
          <span class="labinux-choice-help">{{ t('cancelSubscription.nowHelp') }}</span>
        </span>
      </label>
    </fieldset>

    <template #footer>
      <button type="button" class="labinux-btn" :disabled="isConfirming" @click="$emit('close')">
        {{ t('cancelSubscription.keep') }}
      </button>
      <button type="button" class="labinux-btn is-danger" :disabled="isConfirming" data-testid="cancel-confirm" @click="$emit('confirm', cancelImmediately)">
        {{ t('cancelSubscription.stop') }}
      </button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import BaseModal from '../../Modals/BaseModal.vue'
import { useTranslations } from '../../../composables/useTranslations'

const props = withDefaults(defineProps<{
  visible: boolean
  planName: string
  /** The end of the paid period, already formatted. */
  periodEnd?: string
  isConfirming?: boolean
}>(), { periodEnd: '', isConfirming: false })

defineEmits<{ close: [], confirm: [cancelImmediately: boolean] }>()

const { t } = useTranslations({
  en: {
    cancelSubscription: {
      title: 'Stop the {plan} plan?',
      when: 'When should the subscription stop?',
      atPeriodEnd: 'At the end of the period',
      atPeriodEndOn: 'At the end of the period, on {date}',
      atPeriodEndHelp: 'You keep everything until then and pay nothing afterwards.',
      now: 'Now',
      nowHelp: 'Your running machines stop at once. The remaining days are not refunded.',
      keep: 'Keep the subscription',
      stop: 'Stop the subscription'
    }
  },
  fr: {
    cancelSubscription: {
      title: 'Arrêter l\'offre {plan} ?',
      when: "Quand l'abonnement doit-il s'arrêter ?",
      atPeriodEnd: 'À la fin de la période',
      atPeriodEndOn: 'À la fin de la période, le {date}',
      atPeriodEndHelp: 'Vous gardez tout jusque-là et ne payez plus rien ensuite.',
      now: 'Maintenant',
      nowHelp: "Vos machines en cours s'arrêtent tout de suite. Les jours restants ne sont pas remboursés.",
      keep: "Garder l'abonnement",
      stop: "Arrêter l'abonnement"
    }
  }
})

const cancelImmediately = ref(false)
// Each opening starts on the gentle choice.
watch(() => props.visible, open => { if (open) cancelImmediately.value = false })
</script>

<style scoped>
.labinux-cancel-legend {
  color: var(--color-text-secondary);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-normal);
}

.labinux-check-group {
  gap: 8px;
}
</style>
