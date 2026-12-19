<template>
  <BaseModal
    :visible="visible"
    :title="presetUserName ? t('adminAssign.titleFor', { name: presetUserName }) : t('adminAssign.title')"
    :title-icon="UserPlus"
    size="medium"
    @close="$emit('close')"
  >
    <div class="assign-form">
      <div v-if="!presetUserId" class="form-group">
        <label for="assign-user-id">{{ t('adminAssign.userId') }} <span class="required-mark">*</span></label>
        <input
          id="assign-user-id"
          v-model="userId"
          type="text"
          class="form-control"
          :placeholder="t('adminAssign.userIdPlaceholder')"
        />
      </div>

      <div class="form-group">
        <label for="assign-plan">{{ t('adminAssign.plan') }}</label>
        <PlanSelect
          v-model="selectedPlanId"
          v-model:selected-name="selectedPlanName"
          select-id="assign-plan"
        />
      </div>

      <div class="form-group">
        <label for="assign-duration">{{ t('adminAssign.durationDays') }}</label>
        <input
          id="assign-duration"
          v-model.number="durationDays"
          type="number"
          class="form-control"
          min="1"
        />
        <div class="preset-buttons">
          <button class="btn-preset" :class="{ active: durationDays === 30 }" @click="durationDays = 30">30 {{ t('adminAssign.days') }}</button>
          <button class="btn-preset" :class="{ active: durationDays === 90 }" @click="durationDays = 90">90 {{ t('adminAssign.days') }}</button>
          <button class="btn-preset" :class="{ active: durationDays === 365 }" @click="durationDays = 365">365 {{ t('adminAssign.days') }}</button>
        </div>
      </div>

      <!-- Assign Confirmation -->
      <div v-if="showAssignConfirm" class="confirm-assign">
        <p class="confirm-text">
          {{ t('adminAssign.assignConfirmText') }}
        </p>
        <div class="confirm-summary">
          <div class="confirm-summary-row">
            <span class="confirm-label">{{ t('adminAssign.userId') }}:</span>
            <span class="confirm-value">{{ userId }}</span>
          </div>
          <div class="confirm-summary-row">
            <span class="confirm-label">{{ t('adminAssign.plan') }}:</span>
            <span class="confirm-value">{{ selectedPlanName }}</span>
          </div>
          <div class="confirm-summary-row">
            <span class="confirm-label">{{ t('adminAssign.durationDays') }}:</span>
            <span class="confirm-value">{{ durationDays }} {{ t('adminAssign.days') }}</span>
          </div>
        </div>
        <div class="confirm-actions">
          <button class="btn btn-secondary" :disabled="isAssigning" @click="showAssignConfirm = false">
            {{ t('adminAssign.goBack') }}
          </button>
          <button class="btn btn-primary" :disabled="isAssigning" @click="handleAssign">
            <component :is="isAssigning ? Loader2 : Check" :size="16" :class="{ 'ocf-spin': isAssigning }" aria-hidden="true" />
            {{ t('adminAssign.confirm') }}
          </button>
        </div>
      </div>

      <div v-if="errorMsg" class="alert alert-danger">
        <TriangleAlert :size="16" aria-hidden="true" />
        {{ errorMsg }}
      </div>

      <div v-if="successMsg" class="alert alert-success">
        <CircleCheck :size="16" aria-hidden="true" />
        {{ successMsg }}
      </div>
    </div>

    <template #footer>
      <button class="btn btn-secondary" @click="$emit('close')">
        <Ban :size="16" aria-hidden="true" />
        {{ t('adminAssign.cancel') }}
      </button>
      <button
        v-if="!showAssignConfirm"
        class="btn btn-primary"
        @click="showAssignConfirm = true"
        :disabled="isAssigning || !userId || !selectedPlanId"
      >
        <Check :size="16" aria-hidden="true" />
        {{ t('adminAssign.confirm') }}
      </button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { Ban, Check, CircleCheck, Loader2, TriangleAlert, UserPlus } from 'lucide-vue-next'
import { ref, watch } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { useSubscriptionPlansStore } from '../../stores/subscriptionPlans'
import { useSubscriptionsStore } from '../../stores/subscriptions'
import BaseModal from './BaseModal.vue'
import PlanSelect from '../Common/PlanSelect.vue'

const { t } = useTranslations({
  en: {
    adminAssign: {
      title: 'Assign Plan to User',
      titleFor: 'Assign a plan to {name}',
      userId: 'User ID',
      userIdPlaceholder: 'Enter user ID...',
      plan: 'Plan',
      durationDays: 'Duration (days)',
      days: 'days',
      cancel: 'Cancel',
      confirm: 'Assign Plan',
      goBack: 'Go Back',
      assignConfirmText: 'Labinux charges nothing for this plan. If this person already pays a subscription by card, that subscription keeps running: Labinux warns them on their subscription page, where they can stop it.',
      success: 'Plan assigned successfully',
      error: 'Failed to assign plan'
    }
  },
  fr: {
    adminAssign: {
      title: 'Attribuer un Plan à un Utilisateur',
      titleFor: 'Attribuer un plan à {name}',
      userId: 'ID Utilisateur',
      userIdPlaceholder: "Entrez l'ID utilisateur...",
      plan: 'Plan',
      durationDays: 'Durée (jours)',
      days: 'jours',
      cancel: 'Annuler',
      confirm: 'Attribuer le Plan',
      goBack: 'Retour',
      assignConfirmText: "Labinux ne facture rien pour ce plan. Si la personne paie déjà un abonnement par carte, cet abonnement continue\u00a0: Labinux l'en avertit sur sa page d'abonnement, où elle peut l'arrêter.",
      success: 'Plan attribué avec succès',
      error: "Échec de l'attribution du plan"
    }
  }
})

const props = defineProps<{
  visible: boolean
  planId: string | null
  /** Pre-fills and locks the user id field — set when opened from a known user's row (e.g. AdminUsers.vue). */
  presetUserId?: string | null
  /** Display-only label shown next to the locked user id field (e.g. the user's display name). */
  presetUserName?: string | null
}>()

const emit = defineEmits<{
  close: []
}>()

const plansStore = useSubscriptionPlansStore()
const subscriptionsStore = useSubscriptionsStore()

const userId = ref('')
const selectedPlanId = ref('')
const selectedPlanName = ref('')
const durationDays = ref(365)
const isAssigning = ref(false)
const showAssignConfirm = ref(false)
const errorMsg = ref('')
const successMsg = ref('')

async function handleAssign() {
  if (!userId.value || !selectedPlanId.value) return

  isAssigning.value = true
  errorMsg.value = ''
  successMsg.value = ''

  try {
    await subscriptionsStore.adminAssignPlan(userId.value, selectedPlanId.value, durationDays.value)
    successMsg.value = t('adminAssign.success')
    setTimeout(() => {
      emit('close')
    }, 1500)
  } catch (err: any) {
    errorMsg.value = err.response?.data?.error_message || err.message || t('adminAssign.error')
  } finally {
    isAssigning.value = false
  }
}

watch(() => props.visible, (newVal) => {
  if (newVal) {
    errorMsg.value = ''
    successMsg.value = ''
    showAssignConfirm.value = false
    userId.value = props.presetUserId || ''
    durationDays.value = 365
    // Clear so PlanSelect re-selects the first active plan; a provided
    // planId takes precedence.
    selectedPlanId.value = props.planId || ''
    plansStore.ensurePlansLoaded()
  }
})
</script>

<style scoped>
.assign-form {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.form-group label {
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
}

.required-mark {
  color: var(--color-danger);
  margin-left: var(--spacing-xs);
}

.preset-buttons {
  display: flex;
  gap: var(--spacing-sm);
  margin-top: var(--spacing-sm);
}

.btn-preset {
  padding: var(--spacing-xs) var(--spacing-md);
  border: 1px solid var(--color-border);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  cursor: pointer;
  font-size: var(--font-size-sm);
  transition: all var(--transition-fast);
}

.btn-preset:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.btn-preset.active {
  background: var(--color-primary);
  color: var(--color-white);
  border-color: var(--color-primary);
}

.confirm-assign {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  background: var(--color-warning-bg);
  border: 1px solid var(--color-warning-border);
  border-radius: var(--border-radius-md);
}

.confirm-assign .confirm-text {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-warning-text);
  font-weight: var(--font-weight-medium);
}

.confirm-summary {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  padding: var(--spacing-sm);
  background: var(--color-bg-primary);
  border-radius: var(--border-radius-sm);
}

.confirm-summary-row {
  display: flex;
  gap: var(--spacing-sm);
  font-size: var(--font-size-sm);
}

.confirm-label {
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-medium);
  white-space: nowrap;
}

.confirm-value {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.confirm-actions {
  display: flex;
  gap: var(--spacing-sm);
}

.alert {
  padding: var(--spacing-md);
  border-radius: var(--border-radius-md);
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  font-size: var(--font-size-base);
}

.alert-success {
  background-color: var(--color-success-bg);
  color: var(--color-success-text);
  border: 1px solid var(--color-success-border);
}

.alert-danger {
  background-color: var(--color-danger-bg);
  color: var(--color-danger-text);
  border: 1px solid var(--color-danger-border);
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--btn-padding-md);
  font-size: var(--font-size-base);
  font-weight: 500;
  cursor: pointer;
  border: 2px solid transparent;
  border-radius: var(--border-radius-md);
  transition: all var(--transition-fast);
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background-color: var(--color-primary);
  color: var(--color-white);
}

.btn-primary:hover:not(:disabled) {
  background-color: var(--color-primary-dark, var(--color-primary-hover));
}

.btn-secondary {
  background-color: var(--color-secondary, var(--color-gray-600));
  color: var(--color-white);
}

.btn-secondary:hover:not(:disabled) {
  background-color: var(--color-secondary-hover);
}
</style>
