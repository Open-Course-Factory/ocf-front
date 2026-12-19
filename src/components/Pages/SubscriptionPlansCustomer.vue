<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */
-->

<template>
  <div class="wrapper">
    <div class="subscription-plans-page">
      <!-- Page Header -->
      <div class="page-header">
        <h1>
          <i class="fas fa-credit-card"></i>
          {{ t('subscriptionPlans.pageTitle') }}
        </h1>
        <p class="page-description">{{ t('plans.pageDescription') }}</p>
      </div>

      <!-- Loading State -->
      <div v-if="entityStore.isLoading" class="loading-container">
        <i class="fas fa-spinner fa-spin fa-2x"></i>
        <p>{{ t('loadingPlans', 'Loading subscription plans...') }}</p>
      </div>

      <!-- Error State -->
      <div v-else-if="entityStore.error" class="error-container">
        <i class="fas fa-exclamation-triangle fa-2x"></i>
        <p class="error-message">{{ entityStore.error }}</p>
        <button class="btn btn-primary" @click="loadPlans">
          <i class="fas fa-sync"></i>
          {{ t('plans.retry') }}
        </button>
      </div>

      <!-- Assigned user: simplified view (no pricing, no comparison) -->
      <div v-else-if="isAssignedUser" class="assigned-user-view">
        <div class="assigned-info-card">
          <i class="fas fa-building"></i>
          <div class="assigned-info-content">
            <h3>{{ t('plans.yourCurrentPlan') }}: {{ subscriptionsStore.currentSubscription?.plan_name || subscriptionsStore.currentSubscription?.subscription_plan?.name }}</h3>
            <p class="assigned-message">{{ t('plans.managedByOrg') }}</p>
          </div>
        </div>
      </div>

      <!-- Plans display -->
      <template v-else-if="filteredPlans.length > 0">
        <!-- Email verification gate: paid plans require a verified email -->
        <div v-if="!emailVerified" class="verify-email-banner">
          <i class="fas fa-envelope"></i>
          <span>{{ t('plans.verifyEmailToSubscribe') }}</span>
          <router-link
            :to="{ name: 'VerifyEmail' }"
            class="btn-verify-email"
            data-test="verify-email-hint"
          >
            {{ t('plans.verifyEmailCta') }}
          </router-link>
        </div>

        <!-- View toggle -->
        <div class="view-toggle">
          <button
            :class="['btn-toggle', { active: viewMode === 'grid' }]"
            @click="viewMode = 'grid'"
          >
            <i class="fas fa-th-large"></i>
            {{ t('plans.gridView') }}
          </button>
          <button
            :class="['btn-toggle', { active: viewMode === 'table' }]"
            @click="viewMode = 'table'"
          >
            <i class="fas fa-table"></i>
            {{ t('plans.comparePlans') }}
          </button>
        </div>

        <!-- Plans Grid - Compact Design -->
        <div v-if="viewMode === 'grid'" class="plans-grid-compact">
          <div
            v-for="plan in filteredPlans"
            :key="plan.id"
            :class="['plan-card-compact', { 'current-plan': isCurrentPlan(plan), 'coming-soon-plan': !plan.is_active }]"
          >
            <!-- Coming Soon Badge -->
            <div v-if="!plan.is_active" class="coming-soon-badge">
              <i class="fas fa-clock"></i>
              {{ t('plans.comingSoon') }}
              <AdminBadge v-if="isAdmin" icon-only />
            </div>

            <!-- Plan Header with Status -->
            <div class="plan-header-compact">
              <div class="plan-title-section">
                <h3 class="plan-name-compact">{{ plan.name }}</h3>
                <div v-if="isCurrentPlan(plan)" class="current-badge">
                  <i class="fas fa-check-circle"></i>
                  {{ t('plans.current') }}
                </div>
              </div>
              <div v-if="plan.is_active" class="plan-price-compact">
                <span class="price-amount-compact">{{ formatPrice(plan.price_amount, plan.currency) }}</span>
                <span class="billing-period-compact">/ {{ formatBillingInterval(plan.billing_interval) }}</span>
              </div>
            </div>

            <!-- Plan Content in Two Columns -->
            <div class="plan-content-compact">
              <!-- Left Column: capabilities generated from typed fields -->
              <div class="features-column">
                <div class="key-features">
                  <div
                    v-for="(bullet, idx) in derivePlanBullets(plan)"
                    :key="idx"
                    class="feature-item"
                    data-test="plan-bullet"
                    :title="idx === 0 ? t('pricingPlanCard.capacityTooltip') : undefined"
                  >
                    <i class="fas fa-check"></i>
                    <span>{{ bullet }}</span>
                  </div>
                </div>
              </div>

              <!-- Right Column: Action Button -->
              <div class="action-column">
                <button
                  v-if="!isCurrentPlan(plan)"
                  class="btn-compact"
                  :class="isCurrentPlan(plan) ? 'btn-current' : 'btn-subscribe-compact'"
                  @click="selectPlan(plan)"
                  :disabled="!plan.is_active || isSubscribing || (plan.price_amount > 0 && !emailVerified)"
                  :title="plan.price_amount > 0 && !emailVerified ? t('plans.verifyEmailToSubscribe') : ''"
                >
                  <i v-if="isSubscribing" class="fas fa-spinner fa-spin"></i>
                  <i v-else class="fas fa-shopping-cart"></i>
                  <span>{{ getPlanButtonText(plan) }}</span>
                </button>

                <div v-else class="current-plan-indicator">
                  <i class="fas fa-check-circle"></i>
                  <span>{{ t('plans.activePlan') }}</span>
                </div>
              </div>
            </div>

            <!-- Bulk Purchase Option -->
            <div v-if="hasBulkPurchaseFeature(plan)" class="bulk-purchase-section">
              <div class="bulk-header">
                <i class="fas fa-layer-group"></i>
                <span>{{ t('plans.volumePricing') }}</span>
              </div>
              <p class="bulk-description">
                {{ t('plans.volumeDescription') }}
              </p>
              <button
                class="btn-bulk-purchase"
                @click="navigateToBulkPurchase(plan.id)"
              >
                <i class="fas fa-shopping-cart"></i>
                {{ t('plans.viewBulkPricing') }}
              </button>
            </div>

            <!-- Description (if any) -->
            <div v-if="plan.description" class="plan-description-compact">
              {{ plan.description }}
            </div>
          </div>
        </div>

        <!-- Comparison Table View -->
        <div v-else class="comparison-table-wrapper">
          <table class="comparison-table">
            <thead>
              <tr>
                <th class="feature-col"></th>
                <th v-for="plan in filteredPlans" :key="plan.id" :class="{ 'current-plan-col': isCurrentPlan(plan) }">
                  <div class="table-plan-header">
                    <span class="table-plan-name">{{ plan.name }}</span>
                    <span v-if="plan.is_active" class="table-plan-price">{{ formatPrice(plan.price_amount, plan.currency) }}/{{ formatBillingInterval(plan.billing_interval) }}</span>
                    <span v-if="isCurrentPlan(plan)" class="table-current-badge">{{ t('plans.current') }}</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              <!-- Capacity (size-count language) -->
              <tr>
                <td class="feature-col" :title="t('pricingPlanCard.capacityTooltip')">{{ t('plans.capacity') }}</td>
                <td v-for="plan in filteredPlans" :key="plan.id" :class="{ 'current-plan-col': isCurrentPlan(plan) }">
                  {{ budgetCapacityText(plan) || '-' }}
                </td>
              </tr>
              <!-- Session Duration -->
              <tr>
                <td class="feature-col">{{ t('plans.sessionDuration') }}</td>
                <td v-for="plan in filteredPlans" :key="plan.id" :class="{ 'current-plan-col': isCurrentPlan(plan) }">
                  {{ plan.max_session_duration_minutes ? formatSessionDuration(plan.max_session_duration_minutes) : '-' }}
                </td>
              </tr>
              <!-- Storage -->
              <tr>
                <td class="feature-col">{{ t('plans.storage') }}</td>
                <td v-for="plan in filteredPlans" :key="plan.id" :class="{ 'current-plan-col': isCurrentPlan(plan) }">
                  {{ formatStorage(plan) }}
                </td>
              </tr>
              <!-- Network -->
              <tr>
                <td class="feature-col">{{ t('plans.networkAccess') }}</td>
                <td v-for="plan in filteredPlans" :key="plan.id" :class="{ 'current-plan-col': isCurrentPlan(plan) }">
                  <i
                    role="img"
                    :aria-label="plan.network_access_enabled ? t('common.yes') : t('common.no')"
                    :class="plan.network_access_enabled ? 'fas fa-check table-check' : 'fas fa-times table-cross'"
                  ></i>
                </td>
              </tr>
              <!-- Session Supervision (typed field) -->
              <tr data-test="compare-row-supervision">
                <td class="feature-col">{{ t('plans.sessionSupervision') }}</td>
                <td v-for="plan in filteredPlans" :key="plan.id" :class="{ 'current-plan-col': isCurrentPlan(plan) }">
                  <i
                    role="img"
                    :aria-label="plan.session_supervision_enabled ? t('common.yes') : t('common.no')"
                    :class="plan.session_supervision_enabled ? 'fas fa-check table-check' : 'fas fa-times table-cross'"
                  ></i>
                </td>
              </tr>

              <!-- Public port exposure (typed field) -->
              <tr data-test="compare-row-port-exposure">
                <td class="feature-col">{{ t('plans.portExposure') }}</td>
                <td v-for="plan in filteredPlans" :key="plan.id" :class="{ 'current-plan-col': isCurrentPlan(plan) }">
                  <i
                    role="img"
                    :aria-label="plan.port_exposure_enabled ? t('common.yes') : t('common.no')"
                    :class="plan.port_exposure_enabled ? 'fas fa-check table-check' : 'fas fa-times table-cross'"
                  ></i>
                </td>
              </tr>
              <!-- Command History (typed field) -->
              <tr data-test="compare-row-history">
                <td class="feature-col">{{ t('plans.commandHistory') }}</td>
                <td v-for="plan in filteredPlans" :key="plan.id" :class="{ 'current-plan-col': isCurrentPlan(plan) }">
                  <i
                    role="img"
                    :aria-label="(plan.command_history_retention_days ?? 0) > 0 ? t('common.yes') : t('common.no')"
                    :class="(plan.command_history_retention_days ?? 0) > 0 ? 'fas fa-check table-check' : 'fas fa-times table-cross'"
                  ></i>
                </td>
              </tr>
              <!-- Actions -->
              <tr>
                <td class="feature-col"></td>
                <td v-for="plan in filteredPlans" :key="plan.id" :class="{ 'current-plan-col': isCurrentPlan(plan) }">
                  <button
                    v-if="!isCurrentPlan(plan)"
                    class="btn-compact btn-subscribe-compact"
                    @click="selectPlan(plan)"
                    :disabled="!plan.is_active || isSubscribing || (plan.price_amount > 0 && !emailVerified)"
                    :title="plan.price_amount > 0 && !emailVerified ? t('plans.verifyEmailToSubscribe') : ''"
                  >
                    {{ getPlanButtonText(plan) }}
                  </button>
                  <span v-else class="table-current-label">{{ t('plans.activePlan') }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <!-- No Plans Available -->
      <div v-else class="no-plans-container">
        <i class="fas fa-inbox fa-3x"></i>
        <h3>{{ t('plans.noPlansTitle') }}</h3>
        <p>{{ t('plans.noPlansDescription') }}</p>
      </div>

      <!-- Coupon step for paid Subscribe: one screen before Stripe Checkout -->
      <BaseModal
        :visible="showCouponModal"
        :title="pendingPlan ? t('plans.checkout.subscribeTo', { plan: pendingPlan.name }) : ''"
        :title-icon="CreditCard"
        @close="cancelCheckout"
      >
        <!-- What is actually being bought. This used to live only on Stripe's
             page, two screens further on. -->
        <div v-if="pendingPlan" class="checkout-amount" data-test="checkout-amount">
          <span class="checkout-amount-value">
            {{ formatPrice(pendingPlan.price_amount, pendingPlan.currency) }}
          </span>
          <span class="checkout-amount-period">
            / {{ formatBillingInterval(pendingPlan.billing_interval) }}
          </span>
          <span class="checkout-amount-note">{{ t('plans.checkout.vatIncluded') }}</span>
        </div>
        <p v-if="pendingAllowReplace" class="checkout-replaces">
          {{ t('plans.checkout.replacesFreePlan') }}
        </p>

        <div class="coupon-form">
          <label for="couponCode">
            {{ t('plans.checkout.couponCode') }}
            <span class="coupon-optional">({{ t('plans.checkout.couponOptional') }})</span>
          </label>
          <input
            id="couponCode"
            v-model="couponCode"
            type="text"
            class="coupon-input"
            :placeholder="t('plans.checkout.couponPlaceholder')"
            data-test="coupon-input"
            @keyup.enter="confirmCheckout"
          />
        </div>

        <!-- The withdrawal waiver. A digital service that starts immediately can
             only keep the money if the buyer expressly asked for that start AND
             acknowledged losing the 14-day right (art. L221-25 / L221-28 13°).
             The terms say so; this is where the buyer actually says it. -->
        <div class="withdrawal-consent">
          <input
            id="withdrawalWaiver"
            v-model="withdrawalWaived"
            type="checkbox"
            data-test="withdrawal-waiver"
          />
          <label for="withdrawalWaiver">
            {{ t('plans.checkout.withdrawalWaiver') }}
            <router-link to="/terms" target="_blank">{{ t('plans.checkout.termsLink') }}</router-link>
          </label>
        </div>

        <template #footer>
          <button
            class="btn-compact btn-subscribe-compact"
            :disabled="isSubscribing || !withdrawalWaived"
            data-test="coupon-confirm"
            @click="confirmCheckout"
          >
            <i v-if="isSubscribing" class="fas fa-spinner fa-spin"></i>
            <i v-else class="fas fa-shopping-cart"></i>
            <span>{{ pendingPlan ? getPlanButtonText(pendingPlan) : '' }}</span>
          </button>
          <button class="btn-cancel-checkout" @click="cancelCheckout">
            {{ t('plans.checkout.cancel') }}
          </button>
        </template>
      </BaseModal>

      <!-- Plan-change confirmation: one reusable modal for both the free→paid and
           paid→paid branches (replaces the imperative showConfirm dialog). -->
      <BaseModal
        :visible="showPlanChangeModal"
        :title="t('plans.changePlan')"
        :title-icon="ArrowLeftRight"
        @close="resolvePlanChange(false)"
      >
        <div class="plan-change-confirm">
          <p>{{ t('subscriptions.changePlanWarning') }}</p>
          <p class="plan-change-proration">
            {{ t('subscriptions.prorationAlwaysInvoiceDesc') }}
          </p>
        </div>
        <template #footer>
          <button
            class="btn-compact btn-subscribe-compact"
            data-test="confirm-plan-change"
            @click="resolvePlanChange(true)"
          >
            <i class="fas fa-check"></i>
            <span>{{ t('plans.confirmChange') }}</span>
          </button>
          <button
            class="btn-cancel-checkout"
            data-test="cancel-plan-change"
            @click="resolvePlanChange(false)"
          >
            {{ t('plans.checkout.cancel') }}
          </button>
        </template>
      </BaseModal>

    </div>
  </div>
</template>

<script setup lang="ts">
import { ArrowLeftRight, CreditCard } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { useSubscriptionPlansStore } from '../../stores/subscriptionPlans'
import { useSubscriptionsStore } from '../../stores/subscriptions'
import { useCurrentUserStore } from '../../stores/currentUser'
import { useTranslations } from '../../composables/useTranslations'
import { usePlanFormatters } from '../../composables/usePlanFormatters'
import { useAdminViewMode } from '../../composables/useAdminViewMode'
import AdminBadge from '../Common/AdminBadge.vue'
import BaseModal from '../Modals/BaseModal.vue'
import router from '../../router/index'
import { useNotification } from '../../composables/useNotification'
import { formatBudgetAsSizes, CANONICAL_SIZE_CATALOG } from '../../utils/quotaFormatters'
import { isAssignedSubscription } from '../../utils/subscriptionHelpers'
import { pollUntil } from '../../utils/pollUntil'

const { formatBillingInterval, derivePlanBullets } = usePlanFormatters()

const { t } = useTranslations({
  en: {
    plans: {
      pageDescription: 'Choose the perfect plan for your needs',
      retry: 'Retry',
      comingSoon: 'Coming Soon',
      current: 'Current',
      activePlan: 'Active Plan',
      noPlansTitle: 'No subscription plans available',
      noPlansDescription: 'Please check back later or contact support.',
      subscribe: 'Subscribe',
      changePlan: 'Change Plan',
      confirmChange: 'Confirm change',
      month: 'month',
      year: 'year',
      oneHourMax: '1 hour max',
      hoursMax: '{hours} hours max',
      ephemeralOnly: 'Session data resets',
      storageGb: '{gb}GB storage',
      volumePricing: 'Volume Pricing Available',
      volumeDescription: 'Purchase multiple licenses and save with volume discounts. Perfect for classes and teams.',
      viewBulkPricing: 'View Bulk Pricing',
      cannotDowngradeTitle: 'Cannot Downgrade',
      startPersonalSub: 'Start Personal Subscription',
      switchToFreePlan: 'Switch to Free Plan',
      switchToFreeConfirm: 'To switch to the free plan, we need to cancel your current subscription.\n\nYour current subscription will be cancelled immediately and you\'ll be switched to the free plan.\n\nDo you want to continue?',
      switchedToFreeSuccess: 'Successfully switched to free plan!',
      freeActivationError: 'There was an issue activating the free plan. Please try again or contact support.',
      activationErrorTitle: 'Activation Error',
      upgradeFromFree: 'Upgrade from Free Plan',
      upgradeFromFreeConfirm: 'You\'re about to upgrade from the free plan to {plan}.\n\nYour free plan will be replaced when you complete checkout.\n\nDo you want to continue?',
      subscriptionErrorTitle: 'Subscription Error',
      gridView: 'Grid view',
      comparePlans: 'Compare plans',
      capacity: 'Capacity',
      sessionDuration: 'Session duration',
      storage: 'Storage',
      networkAccess: 'Network',
      sessionSupervision: 'Session supervision',
      portExposure: 'Public port exposure',
      commandHistory: 'Command history',
      managedByOrg: 'Your plan is managed by your organization',
      yourCurrentPlan: 'Your current plan',
      emailNotVerified: 'Please verify your email address before subscribing to a paid plan.',
      verifyEmailToSubscribe: 'Verify your email address to subscribe to a paid plan.',
      verifyEmailCta: 'Verify my email',
      checkout: {
        couponCode: 'Coupon Code',
        couponPlaceholder: 'Enter coupon code',
        subscribeTo: 'Subscribe to {plan}',
        cancel: 'Cancel',
        withdrawalWaiver: 'I ask for the service to start immediately and accept that I lose my 14-day right of withdrawal once it has been fully performed.',
        termsLink: 'Read the terms',
        vatIncluded: 'VAT included',
        replacesFreePlan: 'This replaces your current free plan.',
        couponOptional: 'optional',
      },
    },
    pricingPlanCard: {
      budgetCapacity: 'Includes up to {summary} simultaneous sessions',
      or: 'OR',
      capacityTooltip: 'Your plan\'s capacity, expressed as machine sizes you can spawn at once. Pick any combination that fits.',
      noSizeFits: 'No machine size fits this capacity',
    },
    common: {
      yes: 'Yes',
      no: 'No',
    },
  },
  fr: {
    plans: {
      pageDescription: 'Choisissez le plan parfait pour vos besoins',
      retry: 'Réessayer',
      comingSoon: 'Bientôt disponible',
      current: 'Actuel',
      activePlan: 'Plan actif',
      noPlansTitle: 'Aucun plan d\'abonnement disponible',
      noPlansDescription: 'Veuillez vérifier plus tard ou contacter le support.',
      subscribe: 'S\'abonner',
      changePlan: 'Changer de plan',
      confirmChange: 'Confirmer le changement',
      month: 'mois',
      year: 'an',
      oneHourMax: '1 heure max',
      hoursMax: '{hours} heures max',
      ephemeralOnly: 'Données réinitialisées',
      storageGb: '{gb} Go de stockage',
      volumePricing: 'Tarification en volume disponible',
      volumeDescription: 'Achetez plusieurs licences et économisez avec des remises en volume. Idéal pour les classes et les équipes.',
      viewBulkPricing: 'Voir les tarifs en volume',
      cannotDowngradeTitle: 'Impossible de rétrograder',
      startPersonalSub: 'Démarrer un abonnement personnel',
      switchToFreePlan: 'Passer au plan gratuit',
      switchToFreeConfirm: 'Pour passer au plan gratuit, nous devons annuler votre abonnement actuel.\n\nVotre abonnement actuel sera annulé immédiatement et vous serez basculé sur le plan gratuit.\n\nVoulez-vous continuer ?',
      switchedToFreeSuccess: 'Passage au plan gratuit réussi !',
      freeActivationError: 'Un problème est survenu lors de l\'activation du plan gratuit. Veuillez réessayer ou contacter le support.',
      activationErrorTitle: 'Erreur d\'activation',
      upgradeFromFree: 'Passer à un plan supérieur',
      upgradeFromFreeConfirm: 'Vous êtes sur le point de passer du plan gratuit à {plan}.\n\nVotre plan gratuit sera remplacé une fois le paiement effectué.\n\nVoulez-vous continuer ?',
      subscriptionErrorTitle: 'Erreur d\'abonnement',
      gridView: 'Vue grille',
      comparePlans: 'Comparer les plans',
      capacity: 'Capacité',
      sessionDuration: 'Durée de session',
      storage: 'Stockage',
      networkAccess: 'Réseau',
      sessionSupervision: 'Supervision des sessions',
      portExposure: 'Exposition publique de ports',
      commandHistory: 'Historique des commandes',
      managedByOrg: 'Votre plan est géré par votre organisation',
      yourCurrentPlan: 'Votre plan actuel',
      emailNotVerified: 'Veuillez vérifier votre adresse e-mail avant de souscrire à un plan payant.',
      verifyEmailToSubscribe: 'Vérifiez votre adresse e-mail pour souscrire à un plan payant.',
      verifyEmailCta: 'Vérifier mon e-mail',
      checkout: {
        couponCode: 'Code promo',
        couponPlaceholder: 'Entrez votre code promo',
        subscribeTo: 'S\'abonner à {plan}',
        cancel: 'Annuler',
        withdrawalWaiver: 'Je demande que le service commence immédiatement et j\'accepte de perdre mon droit de rétractation de 14 jours une fois celui-ci pleinement exécuté.',
        termsLink: 'Lire les conditions',
        vatIncluded: 'Prix TTC',
        replacesFreePlan: 'Cela remplace votre plan gratuit actuel.',
        couponOptional: 'facultatif',
      },
    },
    pricingPlanCard: {
      budgetCapacity: 'Comprend jusqu\'à {summary} sessions simultanées',
      or: 'OU',
      capacityTooltip: 'La capacité de votre forfait, exprimée en tailles de machines que vous pouvez lancer simultanément. Choisissez la combinaison qui vous convient.',
      noSizeFits: 'Aucune taille de machine ne tient dans cette capacité',
    },
    common: {
      yes: 'Oui',
      no: 'Non',
    },
  }
})
const { showSuccess, showError, showConfirm } = useNotification()
const { isAdmin } = useAdminViewMode()

// Stores
const entityStore = useSubscriptionPlansStore()
const subscriptionsStore = useSubscriptionsStore()
const currentUserStore = useCurrentUserStore()

// State
const isSubscribing = ref(false)
const hasCurrentSubscription = ref(false)
const viewMode = ref<'grid' | 'table'>('grid')

// Paid checkout goes straight to Stripe. We collect an optional coupon in a
// single in-app modal first; the plan + replace flag chosen at click time are
// stashed here until the user confirms (or cancels) in that modal.
const couponCode = ref('')
// Reset per purchase: consent to start immediately is given for THIS contract,
// so it must never carry over from a previous, abandoned checkout.
const withdrawalWaived = ref(false)
const showCouponModal = ref(false)
const pendingPlan = ref<any>(null)
const pendingAllowReplace = ref(false)

// Declarative confirmation for the paid→paid switch, the one case where the
// user is billed a proration immediately and Stripe never shows them a page.
// selectPlan awaits the promise and resumes on confirm or cancel.
// (Free→paid needs no such step: its checkout modal states the price itself.)
const showPlanChangeModal = ref(false)
let planChangeResolve: ((confirmed: boolean) => void) | null = null

// Paid plans require a verified email — the backend rejects checkout otherwise,
// so we gate the action (and the buttons) on the user's verification status.
const emailVerified = computed(() => currentUserStore.emailVerified)

// Check if user has an assigned (organization-managed) subscription
const isAssignedUser = computed(() => {
  return isAssignedSubscription(subscriptionsStore.currentSubscription)
})

// Computed
const filteredPlans = computed(() => {
  let plans = [...entityStore.entities].filter(p => entityStore.canViewPlan(p, isAdmin.value))

  // Sort to put current plan first
  return plans.sort((a, b) => {
    const aIsCurrent = isCurrentPlan(a)
    const bIsCurrent = isCurrentPlan(b)

    if (aIsCurrent && !bIsCurrent) return -1
    if (!aIsCurrent && bIsCurrent) return 1
    return 0 // Keep original order for non-current plans
  })
})

const currentPlanId = computed(() => {
  const subscription = subscriptionsStore.currentSubscription
  if (!subscription) return null

  // Backend now returns subscription_plan_id (corrected field name)
  const planId = subscription.subscription_plan_id ||
                 subscription.subscription_plan?.id

  return planId
})

const isCurrentPlan = (plan: any) => {
  const subscription = subscriptionsStore.currentSubscription
  if (!subscription) return false

  // Method 1: Direct plan ID comparison
  const planIdMatch = plan.id === currentPlanId.value

  // Method 2: Compare by plan name (fallback)
  const planNameMatch = subscription.plan_name === plan.name ||
                        subscription.subscription_plan?.name === plan.name

  return planIdMatch || planNameMatch
}

const getPlanButtonText = (plan: any) => {
  // Check if plan is inactive (coming soon)
  if (!plan.is_active) {
    return t('plans.comingSoon')
  }

  if (!hasCurrentSubscription.value) {
    return t('plans.subscribe')
  }

  const currentPlan = filteredPlans.value.find((p: any) => isCurrentPlan(p))
  if (!currentPlan) {
    return t('plans.changePlan')
  }

  // Compare prices to determine if it's an upgrade or downgrade
  if (plan.price_amount > currentPlan.price_amount) {
    return t('subscriptionPlans.upgrade')
  } else if (plan.price_amount < currentPlan.price_amount) {
    return t('subscriptionPlans.downgrade')
  } else {
    return t('plans.changePlan')
  }
}

// Format helper functions for new fields
function formatSessionDuration(minutes: number): string {
  const hours = minutes / 60
  return hours === 1 ? t('plans.oneHourMax') : t('plans.hoursMax', { hours })
}

function formatStorage(plan: any): string {
  if (!plan.data_persistence_enabled) {
    return t('plans.ephemeralOnly')
  }
  return t('plans.storageGb', { gb: plan.data_persistence_gb })
}

// Customer-facing capacity helper — renders size-count language for plans
// driven by max_cpu / max_memory_mb. See utils/quotaFormatters.formatBudgetAsSizes.
function budgetCapacityText(plan: any): string {
  if (!plan) return ''
  const summary = formatBudgetAsSizes(plan, CANONICAL_SIZE_CATALOG, t('pricingPlanCard.or'))
  if (!summary) return t('pricingPlanCard.noSizeFits')
  return t('pricingPlanCard.budgetCapacity', { summary })
}


// Methods
onMounted(async () => {
  await loadPlans()
  await checkCurrentSubscription()
})

async function loadPlans() {
  try {
    await entityStore.ensurePlansLoaded()
  } catch (error) {
    console.error('Error loading subscription plans:', error)
  }
}

async function checkCurrentSubscription() {
  try {
    await subscriptionsStore.getCurrentSubscription()
    await subscriptionsStore.getAllSubscriptions() // Load all subscriptions for stacking logic
    hasCurrentSubscription.value = subscriptionsStore.hasActiveSubscription()
  } catch (error) {
    // No current subscription is fine
    hasCurrentSubscription.value = false
  }
}

function formatPrice(amount: number, currency: string = 'EUR') {
  return entityStore.formatPrice(amount, currency)
}

function hasBulkPurchaseFeature(plan: any): boolean {
  // Any plan with tiered pricing supports bulk purchase
  return plan.use_tiered_pricing === true
}

function navigateToBulkPurchase(planId?: string) {
  if (planId) {
    router.push({
      name: 'BulkLicensePurchase',
      query: { planId }
    })
  } else {
    router.push({ name: 'BulkLicensePurchase' })
  }
}

async function selectPlan(plan: any) {
  if (!plan.is_active) return

  isSubscribing.value = true
  try {
    // If user has an active subscription
    if (hasCurrentSubscription.value) {
      const currentPlan = filteredPlans.value.find((p: any) => isCurrentPlan(p))
      const isCurrentlyOnFreePlan = currentPlan?.price_amount === 0
      const currentSubscription = subscriptionsStore.currentSubscription

      // Check if current subscription is assigned (gift)
      const isAssigned = isAssignedSubscription(currentSubscription)

      // Check if user has ever purchased a personal subscription
      const allSubs = subscriptionsStore.allSubscriptions || []
      const hasPersonalSubscription = allSubs.some(sub => sub.subscription_type === 'personal')

      // RULE: Cannot downgrade from assigned subscription
      // EXCEPTION: Can always access free trial if never purchased anything personal
      if (isAssigned) {
        const currentPriority = currentSubscription?.subscription_plan?.priority ?? 0
        const targetPriority = plan.priority ?? 0

        // Check if it's a downgrade (lower priority)
        const isDowngrade = targetPriority < currentPriority

        // Exception: Allow free trial if user never purchased anything personal
        const isFreeTrial = plan.price_amount === 0
        const canActivateFreeTrial = isFreeTrial && !hasPersonalSubscription

        if (isDowngrade && !canActivateFreeTrial) {
          showError(
            t('subscriptionPlans.cannotDowngradeFromAssigned'),
            t('plans.cannotDowngradeTitle')
          )
          isSubscribing.value = false
          return
        }

        // If user wants to upgrade from assigned subscription with a personal one
        if (!isDowngrade) {
          const message = t('subscriptionPlans.upgradeFromAssignedConfirm', { newPlan: plan.name })

          const confirmed = await showConfirm(
            message,
            t('plans.startPersonalSub')
          )

          if (!confirmed) {
            isSubscribing.value = false
            return
          }
        }
      }

      // Special case: downgrade to free plan requires cancellation first
      if (plan.price_amount === 0) {
        await switchToFreePlan(plan)
        return
      }

      // Special case: upgrading FROM free plan to paid plan
      // This is a new subscription, not an upgrade
      if (isCurrentlyOnFreePlan && plan.price_amount > 0) {
        // Paid plans require a verified email.
        if (!emailVerified.value) {
          showError(t('plans.emailNotVerified'), t('plans.subscriptionErrorTitle'))
          isSubscribing.value = false
          return
        }

        // No separate "are you sure?" step here: the checkout modal below names
        // the plan, shows the price and says the free plan is being replaced,
        // so a content-free confirmation ahead of it only adds a click.
        // Replace the existing free subscription (allowReplace=true) on checkout.
        openCouponModal(plan, true)
        return
      }

      // For paid-to-paid upgrades/downgrades: confirm the immediate proration
      // charge in the declarative modal before calling the upgrade endpoint.
      const confirmed = await confirmPlanChange()

      if (!confirmed) {
        isSubscribing.value = false
        return
      }

      // Call upgrade endpoint with immediate proration
      await subscriptionsStore.upgradePlan(plan.id, 'always_invoice')

      // Show success message
      showSuccess(t('subscriptions.planChangedSuccess'))

      // Reload current page to refresh subscription details
      await checkCurrentSubscription()
      await loadPlans()
    } else {
      // No active subscription
      await entityStore.selectPlan(plan.id)

      // For free plans (price_amount === 0), activate directly without Stripe checkout
      if (plan.price_amount === 0) {
        // Call checkout API which will activate the free plan immediately
        const successUrl = `${window.location.origin}/subscription-dashboard?success=true`
        const cancelUrl = `${window.location.origin}/subscription-plans`

        const response = await subscriptionsStore.createCheckoutSession(
          plan.id,
          successUrl,
          cancelUrl
        )

        // If it's a free plan, redirect to dashboard with success message
        if (response?.free_plan) {
          showSuccess(t('subscriptions.planChangedSuccess') || 'Free plan activated successfully!')
          router.push('/subscription-dashboard')
          return
        }
      }

      // Paid plans require a verified email.
      if (!emailVerified.value) {
        showError(t('plans.emailNotVerified'), t('plans.subscriptionErrorTitle'))
        isSubscribing.value = false
        return
      }

      // New paid subscription — collect an optional coupon, then go to Stripe.
      openCouponModal(plan, false)
    }
  } catch (error: any) {
    console.error('Error selecting plan:', error)
    // Show error from store (already formatted with translations)
    if (subscriptionsStore.error) {
      showError(subscriptionsStore.error, t('plans.subscriptionErrorTitle'))
    }
  } finally {
    isSubscribing.value = false
  }
}

// Downgrade an active paid subscription to the free plan. Cancellation is
// eventually consistent on the backend, so we must NOT activate the free plan
// on a fixed delay (the old setTimeout(1500) could fire while the paid sub was
// still active, leaving the user cancelled with no plan). Instead we poll until
// the subscription is reported inactive, then activate; if that state never
// arrives within the poll budget we surface an error and do NOT activate.
async function switchToFreePlan(plan: any) {
  const confirmed = await showConfirm(
    t('plans.switchToFreeConfirm'),
    t('plans.switchToFreePlan')
  )

  if (!confirmed) return

  // Cancel current subscription immediately
  await subscriptionsStore.cancelSubscription(
    subscriptionsStore.currentSubscription.id,
    true // cancel immediately
  )

  // Await a confirmed-cancelled state (bounded ~10s budget via pollUntil).
  const poll = await pollUntil(
    async () => {
      await subscriptionsStore.getCurrentSubscription()
      return subscriptionsStore.hasActiveSubscription()
    },
    (stillActive: boolean) => stillActive === false
  )

  if (!poll.matched) {
    // The cancellation never landed — do NOT activate a free plan on top of a
    // subscription the backend still considers active.
    showError(t('plans.freeActivationError'), t('plans.activationErrorTitle'))
    return
  }

  // Now activate the free plan
  const successUrl = `${window.location.origin}/subscription-dashboard?success=true`
  const cancelUrl = `${window.location.origin}/subscription-plans`

  const response = await subscriptionsStore.createCheckoutSession(
    plan.id,
    successUrl,
    cancelUrl
  )

  if (response?.free_plan) {
    showSuccess(t('plans.switchedToFreeSuccess'))
    // Reload to show the new free subscription
    await checkCurrentSubscription()
    await loadPlans()
  } else {
    // If no free_plan flag but no error, something went wrong
    console.error('Unexpected response:', response)
    showError(t('plans.freeActivationError'), t('plans.activationErrorTitle'))
  }
}

// Open the plan-change confirmation modal and resolve once the user confirms
// or cancels.
function confirmPlanChange(): Promise<boolean> {
  showPlanChangeModal.value = true
  return new Promise<boolean>(resolve => {
    planChangeResolve = resolve
  })
}

function resolvePlanChange(confirmed: boolean) {
  showPlanChangeModal.value = false
  const resolve = planChangeResolve
  planChangeResolve = null
  resolve?.(confirmed)
}

// Open the single-step coupon modal for a paid plan. `allowReplace` is true only
// when replacing an existing free subscription (the backend rejects a second
// active subscription otherwise).
function openCouponModal(plan: any, allowReplace: boolean) {
  pendingPlan.value = plan
  pendingAllowReplace.value = allowReplace
  couponCode.value = ''
  withdrawalWaived.value = false
  showCouponModal.value = true
}

function cancelCheckout() {
  showCouponModal.value = false
  withdrawalWaived.value = false
  pendingPlan.value = null
}

// Confirm the paid subscription: create the Stripe Checkout session (the store
// redirects to response.url on success). An empty coupon field is sent as
// undefined so no coupon_code key reaches the backend.
async function confirmCheckout() {
  const plan = pendingPlan.value
  if (!plan) return
  // Guards the Enter-key path too, which does not go through the disabled button.
  if (!withdrawalWaived.value) return

  isSubscribing.value = true
  try {
    const successUrl = `${window.location.origin}/checkout-success`
    // Carry the picked plan through so the canceled page can offer a Retry that
    // returns the user straight to this plan instead of the bare plans list.
    const cancelUrl = `${window.location.origin}/checkout-canceled?planId=${plan.id}`
    const coupon = couponCode.value.trim() || undefined

    await subscriptionsStore.createCheckoutSession(
      plan.id,
      successUrl,
      cancelUrl,
      coupon,
      pendingAllowReplace.value
    )
  } catch (error: any) {
    console.error('Error creating checkout session:', error)
    if (subscriptionsStore.error) {
      showError(subscriptionsStore.error, t('plans.subscriptionErrorTitle'))
    }
  } finally {
    isSubscribing.value = false
    showCouponModal.value = false
    pendingPlan.value = null
  }
}
</script>

<style scoped>
.subscription-plans-page {
  /* Direct child of a flex .wrapper: without an explicit width the page sizes
     itself to its content, so the plans grid never gets the full 1200px and
     wraps to two cards per row on wide screens. */
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--spacing-lg);
}

.page-header {
  text-align: center;
  margin-bottom: var(--spacing-2xl);
}

.page-header h1 {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-md);
  margin: 0 0 var(--spacing-md) 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-4xl);
}

.page-description {
  font-size: 1.2rem;
  color: var(--color-text-muted);
  margin: 0;
}

.loading-container,
.error-container,
.no-plans-container {
  text-align: center;
  padding: var(--spacing-3xl) var(--spacing-lg);
  color: var(--color-text-muted);
}

.error-message {
  color: var(--color-danger);
  margin: var(--spacing-lg) 0;
}

/* Compact Plans Grid */
.plans-grid-compact {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: var(--spacing-md);
  margin-bottom: var(--spacing-lg);
}

.plan-card-compact {
  background: var(--color-bg-primary);
  border: 1px solid var(--color-gray-200);
  border-radius: var(--border-radius-lg);
  padding: 0;
  position: relative;
  transition: all var(--transition-base);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

.plan-card-compact:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
}

.plan-card-compact.current-plan {
  border-color: var(--color-success);
  background: linear-gradient(135deg, var(--color-bg-primary) 0%, var(--color-success-bg) 100%);
  box-shadow: var(--shadow-lg);
}

.plan-card-compact.coming-soon-plan {
  opacity: 0.7;
  background: linear-gradient(135deg, var(--color-bg-tertiary) 0%, var(--color-bg-secondary) 100%);
  position: relative;
}

.plan-card-compact.coming-soon-plan:hover {
  transform: none;
  box-shadow: var(--shadow-sm);
}

/* Coming Soon Badge */
.coming-soon-badge {
  position: absolute;
  top: var(--spacing-md);
  right: var(--spacing-md);
  background: var(--color-warning);
  color: var(--color-white);
  padding: var(--spacing-xs) var(--spacing-md);
  border-radius: var(--border-radius-xl);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  z-index: 10;
  box-shadow: var(--shadow-sm);
}

/* Compact Header */
.plan-header-compact {
  padding: var(--spacing-md);
  border-bottom: 1px solid var(--color-border-light);
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: var(--color-gray-50);
}

.plan-title-section {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.plan-name-compact {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--color-text-primary);
}

.current-badge {
  background: var(--color-success);
  color: var(--color-white);
  padding: var(--spacing-xs) var(--spacing-sm);
  border-radius: var(--border-radius-xl);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
}

.plan-price-compact {
  text-align: right;
}

.price-amount-compact {
  font-size: 1.4rem;
  font-weight: bold;
  color: var(--color-success);
  display: block;
}

.billing-period-compact {
  font-size: 0.8rem;
  color: var(--color-text-muted);
}

/* Compact Content */
.plan-content-compact {
  padding: var(--spacing-md);
  display: grid;
  grid-template-columns: 1fr auto;
  gap: var(--spacing-md);
  align-items: center;
}

.features-column {
  min-width: 0;
}

.key-features {
  display: grid;
  gap: var(--spacing-xs);
}

.feature-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.feature-item i {
  width: 14px;
  color: var(--color-primary);
  font-size: var(--font-size-sm);
}

.action-column {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.btn-compact {
  padding: var(--spacing-sm) var(--spacing-md);
  border-radius: var(--border-radius-md);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  border: none;
  cursor: pointer;
  transition: all var(--transition-base);
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  min-width: 100px;
  justify-content: center;
}

.btn-subscribe-compact {
  background: var(--color-primary);
  color: var(--color-white);
}

.btn-subscribe-compact:hover:not(:disabled) {
  background: var(--color-primary-hover);
  transform: translateY(-1px);
}

.btn-subscribe-compact:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  background: var(--color-gray-600);
  color: var(--color-white);
}

.coming-soon-plan .btn-subscribe-compact:disabled {
  background: var(--color-gray-500);
}

.current-plan-indicator {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  color: var(--color-success);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
}

.plan-description-compact {
  padding: 0 var(--spacing-md) var(--spacing-md) var(--spacing-md);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  line-height: 1.4;
  border-top: 1px solid var(--color-border-light);
  background: var(--color-bg-secondary);
  margin-top: var(--spacing-sm);
}

/* Bulk Purchase Section */
.bulk-purchase-section {
  padding: var(--spacing-md);
  border-top: 1px solid var(--color-primary-light);
  background: linear-gradient(135deg, var(--color-primary-light) 0%, var(--color-info-bg) 100%);
  margin-top: var(--spacing-sm);
}

.bulk-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-primary);
  margin-bottom: var(--spacing-sm);
}

.bulk-header i {
  font-size: var(--font-size-md);
}

.bulk-description {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin: 0 0 var(--spacing-md) 0;
  line-height: 1.4;
}

.btn-bulk-purchase {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--color-primary);
  color: var(--color-white);
  border: none;
  border-radius: var(--border-radius-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
  transition: all var(--transition-base);
  width: 100%;
  justify-content: center;
}

.btn-bulk-purchase:hover {
  background: var(--color-primary-hover);
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}

.btn-bulk-purchase i {
  font-size: var(--font-size-base);
}

/* Assigned User View */
.assigned-user-view {
  max-width: 600px;
  margin: 0 auto;
}

.assigned-info-card {
  display: flex;
  align-items: center;
  gap: var(--spacing-lg);
  padding: var(--spacing-xl);
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  border-left: 4px solid var(--color-info);
}

.assigned-info-card > i {
  font-size: var(--font-size-3xl);
  color: var(--color-info);
}

.assigned-info-content h3 {
  margin: 0 0 var(--spacing-xs) 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-xl);
}

.assigned-message {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-base);
}

/* Email verification banner */
.verify-email-banner {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-md) var(--spacing-lg);
  margin-bottom: var(--spacing-lg);
  background: var(--color-warning-bg);
  border: 1px solid var(--color-warning);
  border-radius: var(--border-radius-md);
  color: var(--color-text-primary);
  font-size: var(--font-size-base);
}

.verify-email-banner > i {
  color: var(--color-warning);
  font-size: var(--font-size-lg);
}

.btn-verify-email {
  margin-left: auto;
  padding: var(--spacing-xs) var(--spacing-md);
  background: var(--color-primary);
  color: var(--color-white);
  border-radius: var(--border-radius-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  text-decoration: none;
  white-space: nowrap;
}

.btn-verify-email:hover {
  background: var(--color-primary-hover);
}

/* Coupon modal */
.coupon-form {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.coupon-form label {
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
}

.checkout-amount {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
  margin-bottom: var(--spacing-md);
}

.checkout-amount-value {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.checkout-amount-period {
  font-size: var(--font-size-base);
  color: var(--color-text-secondary);
}

.checkout-amount-note {
  margin-left: var(--spacing-sm);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.checkout-replaces {
  margin: 0 0 var(--spacing-md) 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.coupon-optional {
  font-weight: var(--font-weight-normal);
  color: var(--color-text-muted);
}

/* Checkbox and its label on one line, with the wrapped text aligned to the
   text rather than running back under the box. */
.withdrawal-consent {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-sm);
  margin-top: var(--spacing-md);
}

.withdrawal-consent input[type='checkbox'] {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  /* Optically centre the box on the first line of the label. */
  margin-top: 0.15em;
  cursor: pointer;
}

.withdrawal-consent label {
  margin: 0;
  font-size: var(--font-size-sm);
  line-height: var(--line-height-normal);
  color: var(--color-text-secondary);
  cursor: pointer;
}

.withdrawal-consent label a {
  color: var(--color-primary);
}

.coupon-input {
  padding: var(--spacing-sm) var(--spacing-md);
  border: 1px solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
  font-size: var(--font-size-base);
}

.btn-cancel-checkout {
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
  transition: all var(--transition-base);
}

.btn-cancel-checkout:hover {
  background: var(--color-bg-tertiary);
}

/* View Toggle */
.view-toggle {
  display: flex;
  justify-content: center;
  gap: var(--spacing-xs);
  margin-bottom: var(--spacing-lg);
}

.btn-toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
  transition: all var(--transition-base);
}

.btn-toggle:hover {
  background: var(--color-bg-tertiary);
}

.btn-toggle.active {
  background: var(--color-primary);
  color: var(--color-white);
  border-color: var(--color-primary);
}

/* Comparison Table */
.comparison-table-wrapper {
  overflow-x: auto;
  margin-bottom: var(--spacing-lg);
}

.comparison-table {
  width: 100%;
  border-collapse: collapse;
  background: var(--color-bg-primary);
  border-radius: var(--border-radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}

.comparison-table th,
.comparison-table td {
  padding: var(--spacing-sm) var(--spacing-md);
  text-align: center;
  border-bottom: 1px solid var(--color-border-light);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.comparison-table th {
  background: var(--color-gray-50);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  vertical-align: top;
}

.comparison-table .feature-col {
  text-align: left;
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  white-space: nowrap;
  min-width: 160px;
}

.comparison-table .current-plan-col {
  background: var(--color-success-bg);
}

.table-plan-header {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  align-items: center;
}

.table-plan-name {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
}

.table-plan-price {
  font-size: var(--font-size-sm);
  color: var(--color-success);
  font-weight: var(--font-weight-semibold);
}

.table-current-badge {
  font-size: var(--font-size-xs);
  background: var(--color-success);
  color: var(--color-white);
  padding: var(--spacing-xs) var(--spacing-sm);
  border-radius: var(--border-radius-xl);
}

.table-current-label {
  color: var(--color-success);
  font-weight: var(--font-weight-semibold);
  font-size: var(--font-size-sm);
}

.table-check {
  color: var(--color-success);
}

.table-cross {
  color: var(--color-gray-400);
}

/* Utilities */
.text-success { color: var(--color-success) !important; }
.text-info { color: var(--color-info) !important; }
.text-muted { color: var(--color-gray-600) !important; }

/* Responsive */
@media (max-width: 768px) {
  .subscription-plans-page {
    padding: var(--spacing-lg) var(--spacing-md);
  }

  .page-header h1 {
    font-size: var(--font-size-3xl);
    flex-direction: column;
    gap: var(--spacing-sm);
  }

  .plans-grid-compact {
    grid-template-columns: 1fr;
    gap: var(--spacing-sm);
  }

  .plan-content-compact {
    grid-template-columns: 1fr;
    gap: var(--spacing-sm);
  }

  .action-column {
    align-items: stretch;
  }

  .btn-compact {
    width: 100%;
  }

  .price-amount {
    font-size: var(--font-size-3xl);
  }
}
</style>