<!-- Plans (board 458, Plans): the catalogue's plans as cards or side by side,
     the contract plans as a card to contact us, and the dialogs that subscribe
     or switch. -->
<template>
  <PageFrame>
    <PageHeader :title="t('plans.pageTitle')" :promise="t('plans.promise')" :accent="t('plans.promiseAccent')" :intro="t('plans.pageDescription')">
      <SegmentedControl
        v-if="!isAssignedUser && filteredPlans.length > 0"
        v-model="viewMode"
        :label="t('plans.viewLabel')"
        :options="viewOptions"
        data-testid="plans-view"
      />
    </PageHeader>

    <p v-if="entityStore.isLoading" class="labinux-panel-intro">{{ t('plans.loading') }}</p>

    <div v-else-if="entityStore.error" class="labinux-notice is-danger" role="alert">
      <CircleAlert :size="20" aria-hidden="true" />
      <p>{{ entityStore.error }}</p>
      <button type="button" class="labinux-btn" @click="loadPlans">{{ t('plans.retry') }}</button>
    </div>

    <!-- A learner whose plan comes from an organization or a batch does not buy one. -->
    <section v-else-if="isAssignedUser" class="labinux-panel" data-testid="plans-assigned">
      <h2 class="labinux-panel-title">{{ t('plans.yourCurrentPlan', { plan: subscriptionsStore.currentSubscription?.plan_name || subscriptionsStore.currentSubscription?.subscription_plan?.name }) }}</h2>
      <p class="labinux-panel-intro">{{ t('plans.managedByOrg') }}</p>
    </section>

    <template v-else-if="filteredPlans.length > 0">
      <div v-if="!emailVerified" class="labinux-notice is-warning" role="status">
        <Mail :size="20" aria-hidden="true" />
        <p>{{ t('plans.verifyEmailToSubscribe') }}</p>
        <router-link :to="{ name: 'VerifyEmail' }" class="labinux-btn" data-test="verify-email-hint">{{ t('plans.verifyEmailCta') }}</router-link>
      </div>

      <template v-if="viewMode === 'grid'">
        <div class="labinux-plan-grid">
          <section
            v-for="plan in filteredPlans"
            :key="plan.id"
            class="labinux-plan-card"
            :class="{ 'is-current': isCurrentPlan(plan), 'is-highlighted': plan.id === highlightedPlanId }"
            :aria-labelledby="`plan-${plan.id}`"
            data-testid="plan-card"
            :data-plan="plan.name"
          >
            <div>
              <div class="labinux-plan-card-head">
                <h2 :id="`plan-${plan.id}`">{{ plan.name }}</h2>
                <span v-if="highlight && plan.id === highlightedPlanId" class="labinux-pill is-tag is-info" data-testid="plan-highlight-reason">{{ t(highlight.reason) }}</span>
                <span v-if="!plan.is_active" class="labinux-pill is-tag">{{ t('plans.comingSoon') }}</span>
                <AdminBadge v-if="!plan.is_active && isAdmin" icon-only />
                <span class="labinux-pill is-tag is-info" :class="{ 'is-hidden': !isCurrentPlan(plan) }">{{ t('plans.current') }}</span>
              </div>
              <p class="labinux-plan-card-sub">{{ plan.description }}</p>
            </div>
            <p class="labinux-plan-card-price">
              <span class="labinux-plan-card-amount">{{ plan.price_amount > 0 ? formatPrice(plan.price_amount, plan.currency) : t('plans.free') }}</span>
              <span v-if="plan.price_amount > 0" class="labinux-plan-card-per">{{ t('plans.per', { interval: formatBillingInterval(plan.billing_interval) }) }}</span>
            </p>
            <ul class="labinux-plan-card-bullets">
              <li v-for="(bullet, idx) in derivePlanBullets(plan)" :key="idx" data-test="plan-bullet" :title="idx === 0 ? t('pricingPlanCard.capacityTooltip') : undefined">
                <Check :size="16" :stroke-width="2.25" aria-hidden="true" />{{ bullet }}
              </li>
            </ul>
            <button
              type="button"
              class="labinux-btn"
              :class="{ 'is-primary': isUpgrade(plan) }"
              :disabled="isCurrentPlan(plan) || !plan.is_active || isSubscribing || (plan.price_amount > 0 && !emailVerified)"
              :title="plan.price_amount > 0 && !emailVerified ? t('plans.verifyEmailToSubscribe') : undefined"
              data-testid="plan-pick"
              @click="selectPlan(plan)"
            >
              {{ getPlanButtonText(plan) }}
            </button>
          </section>

          <!-- Contract plans (several trainers, exams, payment by transfer) are
               not in the catalogue: nothing in a plan marks them, so this card
               is fixed text. -->
          <section class="labinux-plan-card" aria-labelledby="plan-contract" data-testid="plan-card-contract">
            <div>
              <div class="labinux-plan-card-head"><h2 id="plan-contract">{{ t('plans.contract.name') }}</h2></div>
              <p class="labinux-plan-card-sub">{{ t('plans.contract.sub') }}</p>
            </div>
            <p class="labinux-plan-card-price"><span class="labinux-plan-card-amount">{{ t('plans.contract.price') }}</span></p>
            <ul class="labinux-plan-card-bullets">
              <li v-for="bullet in contractBullets" :key="bullet"><Check :size="16" :stroke-width="2.25" aria-hidden="true" />{{ bullet }}</li>
            </ul>
            <a :href="contactHref" class="labinux-btn" data-testid="plan-contact">{{ t('plans.contactUs') }}</a>
          </section>
        </div>

        <div class="labinux-panel labinux-plans-trainer">
          <p><strong>{{ t('plans.trainer.question') }}</strong> {{ t('plans.trainer.text') }}</p>
          <router-link v-if="canBuyPlaces" :to="{ path: '/account/places', query: { buy: '1' } }" class="labinux-btn" data-testid="plans-buy-places">
            {{ t('plans.trainer.buy') }}
          </router-link>
        </div>
      </template>

      <section v-else class="labinux-panel labinux-plans-compare" :aria-label="t('plans.comparePlans')">
        <table class="labinux-plans-table">
          <thead>
            <tr>
              <th scope="col"><span class="ocf-sr-only">{{ t('plans.compare.included') }}</span></th>
              <th v-for="plan in filteredPlans" :key="plan.id" scope="col" :class="{ 'is-current': isCurrentPlan(plan), 'is-highlighted': plan.id === highlightedPlanId }">
                <span class="labinux-plans-table-name">{{ plan.name }}</span>
                <span v-if="highlight && plan.id === highlightedPlanId" class="labinux-pill is-tag is-info" data-testid="plan-highlight-reason">{{ t(highlight.reason) }}</span>
                <span class="labinux-plans-table-price">{{ plan.price_amount > 0 ? `${formatPrice(plan.price_amount, plan.currency)} ${t('plans.per', { interval: formatBillingInterval(plan.billing_interval) })}` : t('plans.free') }}</span>
              </th>
              <th scope="col">
                <span class="labinux-plans-table-name">{{ t('plans.contract.name') }}</span>
                <span class="labinux-plans-table-price">{{ t('plans.contract.price') }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in compareRows" :key="row.key" :data-test="`compare-row-${row.key}`">
              <th scope="row">{{ row.label }}</th>
              <td v-for="plan in filteredPlans" :key="plan.id" :class="{ 'is-current': isCurrentPlan(plan), 'is-highlighted': plan.id === highlightedPlanId }">{{ row.value(plan) }}</td>
              <td>{{ t('plans.contract.fixed') }}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </template>

    <section v-else class="labinux-panel">
      <h2 class="labinux-panel-title">{{ t('plans.noPlansTitle') }}</h2>
      <p class="labinux-panel-intro">{{ t('plans.noPlansDescription') }}</p>
    </section>

    <!-- Subscribing to a paid plan: one screen before Stripe Checkout. -->
    <BaseModal
      :visible="showCouponModal"
      :title="pendingPlan ? t('plans.checkout.switchTo', { plan: pendingPlan.name }) : ''"
      size="small"
      @close="cancelCheckout"
    >
      <div class="labinux-form">
        <div v-if="pendingPlan" class="labinux-plans-summary" data-test="checkout-amount">
          <span>{{ t('plans.planName', { plan: pendingPlan.name }) }}</span>
          <strong>{{ t('plans.checkout.priceTtc', { price: formatPrice(pendingPlan.price_amount, pendingPlan.currency), interval: formatBillingInterval(pendingPlan.billing_interval) }) }}</strong>
        </div>
        <p class="labinux-plans-dialog-text">
          {{ pendingAllowReplace ? t('plans.checkout.replacesFreePlan', { plan: currentPlanName }) : t('plans.checkout.toStripe') }}
        </p>
        <div class="labinux-field">
          <label for="couponCode" class="labinux-field-label">{{ t('plans.checkout.couponCode') }}</label>
          <input id="couponCode" v-model="couponCode" type="text" class="labinux-input" data-test="coupon-input" @keyup.enter="confirmCheckout" />
        </div>
        <!-- The withdrawal waiver. A digital service that starts immediately can
             only keep the money if the buyer expressly asked for that start AND
             acknowledged losing the 14-day right (art. L221-25 / L221-28 13°).
             The terms say so; this is where the buyer actually says it. -->
        <label class="labinux-check labinux-plans-waiver">
          <input id="withdrawalWaiver" v-model="withdrawalWaived" type="checkbox" required data-test="withdrawal-waiver" />
          <span>
            {{ t('plans.checkout.withdrawalWaiver') }}
            <router-link to="/terms" target="_blank">{{ t('plans.checkout.termsLink') }}</router-link>
            <span class="labinux-required"> *</span>
          </span>
        </label>
      </div>
      <template #footer>
        <button type="button" class="labinux-btn" data-testid="checkout-cancel" @click="cancelCheckout">{{ t('plans.checkout.cancel') }}</button>
        <button type="button" class="labinux-btn is-primary" :disabled="isSubscribing || !withdrawalWaived" data-test="coupon-confirm" @click="confirmCheckout">
          {{ t('plans.checkout.toPayment') }}
        </button>
      </template>
    </BaseModal>

    <!-- Switching between two paid plans: billed at once, prorated, with no
         Stripe page to show the amount. -->
    <BaseModal
      :visible="showPlanChangeModal"
      :title="pendingChange ? t('plans.checkout.switchTo', { plan: pendingChange.name }) : t('plans.changePlan')"
      size="small"
      @close="resolvePlanChange(false)"
    >
      <div class="labinux-form">
        <div v-if="pendingChange" class="labinux-plans-summary">
          <span>{{ t('plans.planName', { plan: pendingChange.name }) }}</span>
          <strong>{{ t('plans.checkout.priceTtc', { price: formatPrice(pendingChange.price_amount, pendingChange.currency), interval: formatBillingInterval(pendingChange.billing_interval) }) }}</strong>
        </div>
        <p class="labinux-plans-dialog-text">{{ t('plans.checkout.proration') }}</p>
      </div>
      <template #footer>
        <button type="button" class="labinux-btn" data-test="cancel-plan-change" @click="resolvePlanChange(false)">{{ t('plans.checkout.cancel') }}</button>
        <button type="button" class="labinux-btn is-primary" data-test="confirm-plan-change" @click="resolvePlanChange(true)">{{ t('plans.changePlan') }}</button>
      </template>
    </BaseModal>
  </PageFrame>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { useSubscriptionPlansStore } from '../../stores/subscriptionPlans'
import { useSubscriptionsStore } from '../../stores/subscriptions'
import { useCurrentUserStore } from '../../stores/currentUser'
import { useTranslations } from '../../composables/useTranslations'
import { usePlanFormatters } from '../../composables/usePlanFormatters'
import { useAdminViewMode } from '../../composables/useAdminViewMode'
import { Check, CircleAlert, Mail } from 'lucide-vue-next'
import { useRoute } from 'vue-router'
import AdminBadge from '../Common/AdminBadge.vue'
import BaseModal from '../Modals/BaseModal.vue'
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import SegmentedControl from '../UI/SegmentedControl.vue'
import router from '../../router/index'
import { SUPPORT_EMAIL } from '../../config/contact'
import { useSeatPurchaseEligibility } from '../../composables/useSeatPurchaseEligibility'
import { useNotification } from '../../composables/useNotification'
import { formatBudgetAsSizes, CANONICAL_SIZE_CATALOG } from '../../utils/quotaFormatters'
import { formatMinutes } from '../../utils/formatters'
import { isAssignedSubscription, subscriptionState } from '../../utils/subscriptionHelpers'
import { pollUntil } from '../../utils/pollUntil'

const { formatBillingInterval, derivePlanBullets } = usePlanFormatters()

const { t, locale } = useTranslations({
  en: {
    plans: {
      highlight: { servers: 'To run this lab', classes: 'To run your classes', authoring: 'To write your labs' },
      pageTitle: 'Plans',
      promise: 'A plan for every need,',
      promiseAccent: 'from first steps to a whole school.',
      pageDescription: 'All prices include VAT. You can change plans at any time.',
      viewLabel: 'Display',
      cards: 'Cards',
      compareView: 'Compare',
      loading: 'Loading the plans…',
      retry: 'Retry',
      comingSoon: 'Coming soon',
      current: 'Your plan',
      currentPlan: 'Your current plan',
      switchTo: 'Switch to {plan}',
      free: 'Free',
      per: 'per {interval}',
      planName: '{plan} plan',
      contactUs: 'Contact us',
      contract: {
        name: 'Team or School',
        sub: 'Several trainers, exams, payment by bank transfer.',
        price: 'On quotation',
        fixed: 'Set with you',
        contract: 'A contract fitted to your organization',
        limits: 'Limits set with you',
        invoice: 'A yearly invoice, paid by bank transfer'
      },
      trainer: {
        question: 'Teaching a class?',
        text: 'With the Trainer plan, you buy places for your learners, by the day. The price per learner goes down with the number.',
        buy: 'Buy places'
      },
      comparePlans: 'Compare the plans',
      compare: {
        included: 'What is included',
        machines: 'Machines at the same time',
        duration: 'Length of a session',
        storage: 'Kept data',
        internet: 'Internet access',
        supervision: 'Session supervision',
        classes: 'Class management',
        labAuthoring: 'Writing your own labs',
        ports: 'Ports open to the public',
        history: 'Command history',
        yes: 'Yes',
        no: 'No',
        gb: '{gb} GB',
        days: '{days} days'
      },
      noPlansTitle: 'No plan available',
      noPlansDescription: 'Please check back later or contact support.',
      changePlan: 'Change plan',
      cannotDowngradeTitle: 'Cannot Downgrade',
      startPersonalSub: 'Start Personal Subscription',
      switchToFreePlan: 'Switch to Free Plan',
      switchToFreeConfirm: 'To switch to the free plan, we need to cancel your current subscription.\n\nYour current subscription will be cancelled immediately and you\'ll be switched to the free plan.\n\nDo you want to continue?',
      switchedToFreeSuccess: 'Successfully switched to free plan!',
      freeActivationError: 'There was an issue activating the free plan. Please try again or contact support.',
      activationErrorTitle: 'Activation Error',
      subscriptionErrorTitle: 'Subscription Error',
      settleFirst: 'Your last payment is overdue. Update your card on My subscription, then change plans.',
      managedByOrg: 'Your plan is managed by your organization.',
      yourCurrentPlan: 'Your current plan: {plan}',
      emailNotVerified: 'Please verify your email address before subscribing to a paid plan.',
      verifyEmailToSubscribe: 'Verify your email address to subscribe to a paid plan.',
      verifyEmailCta: 'Verify my email',
      checkout: {
        switchTo: 'Switch to the {plan} plan',
        priceTtc: '{price} incl. VAT per {interval}',
        replacesFreePlan: 'This plan replaces your {plan} plan. Payment then takes place on Stripe\'s secure page.',
        toStripe: 'Payment takes place on Stripe\'s secure page.',
        couponCode: 'Promo code, if you have one',
        withdrawalWaiver: 'I want to use the plan right away and therefore waive my 14-day right of withdrawal.',
        termsLink: 'Read the terms',
        cancel: 'Cancel',
        toPayment: 'Continue to payment',
        proration: 'The change is immediate. Today you only pay the difference for the days left in the current period, then the new price at each renewal.'
      }
    },
    pricingPlanCard: {
      or: 'OR',
      capacityTooltip: 'Your plan\'s capacity, expressed as machine sizes you can spawn at once. Pick any combination that fits.',
      noSizeFits: 'No machine size fits this capacity'
    }
  },
  fr: {
    plans: {
      highlight: { servers: 'Pour lancer ce lab', classes: 'Pour animer vos classes', authoring: 'Pour écrire vos labs' },
      pageTitle: 'Offres',
      promise: 'Une offre pour chaque besoin,',
      promiseAccent: 'de la découverte à l\'école.',
      pageDescription: 'Tous les prix sont TTC. Vous pouvez changer d\'offre à tout moment.',
      viewLabel: 'Affichage',
      cards: 'Cartes',
      compareView: 'Comparer',
      loading: 'Chargement des offres…',
      retry: 'Réessayer',
      comingSoon: 'Bientôt disponible',
      current: 'Votre offre',
      currentPlan: 'Votre offre actuelle',
      switchTo: 'Passer à {plan}',
      free: 'Gratuit',
      per: 'par {interval}',
      planName: 'Offre {plan}',
      contactUs: 'Nous contacter',
      contract: {
        name: 'Équipe ou École',
        sub: 'Pour plusieurs formateurs, avec des examens et un paiement par virement.',
        price: 'Sur devis',
        fixed: 'Prix fixé avec vous',
        contract: 'Un contrat adapté à votre organisation',
        limits: 'Des limites fixées avec vous',
        invoice: 'Une facture annuelle, payée par virement'
      },
      trainer: {
        question: 'Vous formez une classe ?',
        text: 'Avec l\'offre Formateur, vous achetez des places pour vos apprenants, au jour. Le prix par apprenant baisse avec le nombre.',
        buy: 'Acheter des places'
      },
      comparePlans: 'Comparer les offres',
      compare: {
        included: 'Ce qui est compris',
        machines: 'Machines en même temps',
        duration: "Durée d'une session",
        storage: 'Données conservées',
        internet: 'Accès à internet',
        supervision: 'Suivi des sessions',
        classes: 'Gestion de classes',
        labAuthoring: 'Écriture de vos propres labs',
        ports: 'Ports ouverts au public',
        history: 'Historique des commandes',
        yes: 'Oui',
        no: 'Non',
        gb: '{gb} Go',
        days: '{days} jours'
      },
      noPlansTitle: 'Aucune offre disponible',
      noPlansDescription: 'Revenez plus tard ou écrivez au support.',
      changePlan: 'Changer d\'offre',
      cannotDowngradeTitle: 'Impossible de rétrograder',
      startPersonalSub: 'Démarrer un abonnement personnel',
      switchToFreePlan: 'Passer à l\'offre gratuite',
      switchToFreeConfirm: 'Pour passer à l\'offre gratuite, nous devons annuler votre abonnement actuel.\n\nVotre abonnement actuel sera annulé immédiatement et vous serez basculé sur l\'offre gratuite.\n\nVoulez-vous continuer ?',
      switchedToFreeSuccess: 'Passage à l\'offre gratuite réussi !',
      freeActivationError: "Un problème est survenu lors de l'activation de l'offre gratuite. Veuillez réessayer ou contacter le support.",
      activationErrorTitle: "Erreur d'activation",
      subscriptionErrorTitle: "Erreur d'abonnement",
      settleFirst: 'Votre dernier paiement est en retard. Mettez à jour votre carte depuis Mon abonnement, puis changez d\'offre.',
      managedByOrg: 'Votre offre est gérée par votre organisation.',
      yourCurrentPlan: 'Votre offre actuelle : {plan}',
      emailNotVerified: 'Veuillez vérifier votre adresse e-mail avant de souscrire à une offre payante.',
      verifyEmailToSubscribe: 'Vérifiez votre adresse e-mail pour souscrire à une offre payante.',
      verifyEmailCta: 'Vérifier mon e-mail',
      checkout: {
        switchTo: 'Passer à l\'offre {plan}',
        priceTtc: '{price} TTC par {interval}',
        replacesFreePlan: 'Cette offre remplace votre offre {plan}. Le paiement se fait ensuite sur la page sécurisée de Stripe.',
        toStripe: 'Le paiement se fait sur la page sécurisée de Stripe.',
        couponCode: 'Code promo, si vous en avez un',
        withdrawalWaiver: 'Je veux utiliser l\'offre tout de suite et je renonce donc à mon droit de rétractation de 14 jours.',
        termsLink: 'Lire les conditions',
        cancel: 'Annuler',
        toPayment: 'Continuer vers le paiement',
        proration: "Le changement est immédiat. Aujourd'hui, vous payez seulement la différence pour les jours qui restent sur la période en cours, puis le nouveau prix à chaque renouvellement."
      }
    },
    pricingPlanCard: {
      or: 'OU',
      capacityTooltip: 'La capacité de votre forfait, exprimée en tailles de machines que vous pouvez lancer simultanément. Choisissez la combinaison qui vous convient.',
      noSizeFits: 'Aucune taille de machine ne tient dans cette capacité'
    }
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
const pendingChange = ref<any>(null)
let planChangeResolve: ((confirmed: boolean) => void) | null = null

// Paid plans require a verified email — the backend rejects checkout otherwise,
// so we gate the action (and the buttons) on the user's verification status.
const emailVerified = computed(() => currentUserStore.emailVerified)

// Check if user has an assigned (organization-managed) subscription
const isAssignedUser = computed(() => {
  return isAssignedSubscription(subscriptionsStore.currentSubscription)
})

// Computed
// In rank order (the plan's priority), as the board draws them: the current
// plan is outlined, not moved.
const filteredPlans = computed(() =>
  [...entityStore.entities]
    .filter(p => entityStore.canViewPlan(p, isAdmin.value))
    .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0))
)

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
  if (!plan.is_active) return t('plans.comingSoon')
  if (isCurrentPlan(plan)) return t('plans.currentPlan')
  return t('plans.switchTo', { plan: plan.name })
}

const currentPlan = computed(() => filteredPlans.value.find((p: any) => isCurrentPlan(p)))
const currentPlanName = computed(() => currentPlan.value?.name ?? '')

// A move up is the main action of its card; a move down is a plain button.
function isUpgrade(plan: any): boolean {
  return !isCurrentPlan(plan) && plan.price_amount > (currentPlan.value?.price_amount ?? 0)
}

const contactHref = `mailto:${SUPPORT_EMAIL}`
const contractBullets = computed(() => [t('plans.contract.contract'), t('plans.contract.limits'), t('plans.contract.invoice')])
const { canBuyPlaces } = useSeatPurchaseEligibility()

const viewOptions = computed(() => [
  { value: 'grid', label: t('plans.cards'), text: t('plans.cards') },
  { value: 'table', label: t('plans.compareView'), text: t('plans.compareView') }
])

const yesNo = (on: boolean | undefined) => on ? t('plans.compare.yes') : t('plans.compare.no')
const compareRows = computed(() => [
  { key: 'machines', label: t('plans.compare.machines'), value: (plan: any) => formatBudgetAsSizes(plan, CANONICAL_SIZE_CATALOG, t('pricingPlanCard.or')) || t('pricingPlanCard.noSizeFits') },
  { key: 'duration', label: t('plans.compare.duration'), value: (plan: any) => plan.max_session_duration_minutes ? formatMinutes(plan.max_session_duration_minutes, locale.value) : '-' },
  { key: 'storage', label: t('plans.compare.storage'), value: (plan: any) => plan.data_persistence_enabled ? t('plans.compare.gb', { gb: plan.data_persistence_gb }) : t('plans.compare.no') },
  { key: 'internet', label: t('plans.compare.internet'), value: (plan: any) => yesNo(plan.network_access_enabled) },
  { key: 'supervision', label: t('plans.compare.supervision'), value: (plan: any) => yesNo(plan.session_supervision_enabled) },
  { key: 'classes', label: t('plans.compare.classes'), value: (plan: any) => yesNo(plan.group_management_enabled) },
  { key: 'lab-authoring', label: t('plans.compare.labAuthoring'), value: (plan: any) => yesNo(plan.lab_authoring_enabled) },
  { key: 'port-exposure', label: t('plans.compare.ports'), value: (plan: any) => yesNo(plan.port_exposure_enabled) },
  { key: 'history', label: t('plans.compare.history'), value: (plan: any) => (plan.command_history_retention_days ?? 0) > 0 ? t('plans.compare.days', { days: plan.command_history_retention_days }) : t('plans.compare.no') }
])

// Methods
const route = useRoute()

// ?highlight=<need>, from a link that sends the person here for one thing:
// the cheapest plan they could take that has it, marked with why.
// servers: from a lab a free plan cannot run (useLabAvailability
// paidPlanAction); browser_only is ocf-core's LocalMachinesBrowserOnly, the
// one setting that never uses a server. classes: from what a trainer does.
// authoring: from the lab editor, closed to a plan without lab writing.
const HIGHLIGHTS: Record<string, { has: (plan: any) => boolean, reason: string }> = {
  servers: { has: plan => plan.local_machines !== 'browser_only', reason: 'plans.highlight.servers' },
  classes: { has: plan => plan.group_management_enabled === true, reason: 'plans.highlight.classes' },
  authoring: { has: plan => plan.lab_authoring_enabled === true, reason: 'plans.highlight.authoring' },
}
const highlight = computed(() => HIGHLIGHTS[String(route.query.highlight)] ?? null)
const highlightedPlanId = computed(() => {
  const need = highlight.value
  if (!need) return null
  const fitting = filteredPlans.value.filter((p: any) => p.is_active && !isCurrentPlan(p) && need.has(p))
  fitting.sort((a: any, b: any) => a.price_amount - b.price_amount)
  return fitting[0]?.id ?? null
})

onMounted(async () => {
  await loadPlans()
  await checkCurrentSubscription()
  // A link back to a plan (a canceled checkout, a resumed subscription) opens it.
  const asked = filteredPlans.value.find((p: any) => p.id === route.query.planId)
  if (asked && !isCurrentPlan(asked)) await selectPlan(asked)
  if (highlightedPlanId.value) {
    await nextTick()
    document.getElementById(`plan-${highlightedPlanId.value}`)?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  }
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

async function selectPlan(plan: any) {
  if (!plan.is_active) return
  // A switch bills at once, on the card whose payment just failed: settle first.
  if (['past-due', 'unpaid'].includes(subscriptionState(subscriptionsStore.currentSubscription))) {
    showError(t('plans.settleFirst'), t('plans.subscriptionErrorTitle'))
    return
  }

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
      pendingChange.value = plan
      const confirmed = await confirmPlanChange()
      pendingChange.value = null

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
        const successUrl = `${window.location.origin}/account/subscription`
        const cancelUrl = `${window.location.origin}/account/plans`

        const response = await subscriptionsStore.createCheckoutSession(
          plan.id,
          successUrl,
          cancelUrl
        )

        // If it's a free plan, redirect to dashboard with success message
        if (response?.free_plan) {
          showSuccess(t('subscriptions.planChangedSuccess') || 'Free plan activated successfully!')
          router.push('/account/subscription')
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
  const successUrl = `${window.location.origin}/account/subscription`
  const cancelUrl = `${window.location.origin}/account/plans`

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
    const successUrl = `${window.location.origin}/account/checkout/success?planId=${plan.id}`
    // Carry the picked plan through so the canceled page can offer a Retry that
    // returns the user straight to this plan instead of the bare plans list.
    const cancelUrl = `${window.location.origin}/account/checkout/canceled?planId=${plan.id}`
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
.labinux-plan-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 16px;
}

.labinux-plan-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 20px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
}

.labinux-plan-card.is-current {
  border: 2px solid var(--color-primary);
}

/* The plan a page sent the person here for, lit like the welcome page's billboard. */
.labinux-plan-card.is-highlighted {
  position: relative;
  border: 2px solid var(--color-primary);
  box-shadow: var(--shadow-billboard);
}

.labinux-plan-card.is-highlighted::before {
  content: '';
  position: absolute;
  top: 0;
  left: 16px;
  right: 16px;
  height: 4px;
  border-radius: 0 0 var(--border-radius-full) var(--border-radius-full);
  background: var(--gradient-brand);
}

.labinux-plan-card-head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 26px;
}

.labinux-plan-card-head h2 {
  margin: 0;
  color: var(--color-text-primary);
  font-size: 1.125rem;
  font-weight: var(--font-weight-bold);
}

/* The "your plan" tag keeps its room on every card, so the cards line up. */
.labinux-plan-card-head .is-hidden {
  visibility: hidden;
}

.labinux-plan-card-sub {
  min-height: 42px;
  margin: 4px 0 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-control);
}

.labinux-plan-card-price {
  margin: 0;
  color: var(--color-text-primary);
}

.labinux-plan-card-amount {
  font-size: 1.75rem;
  font-weight: var(--font-weight-bold);
}

.labinux-plan-card-per {
  margin-left: 0.3em;
  color: var(--color-text-muted);
  font-size: var(--font-size-control);
}

.labinux-plan-card-bullets {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.labinux-plan-card-bullets li {
  display: flex;
  gap: 8px;
  color: var(--color-text-primary);
  font-size: var(--font-size-control);
}

.labinux-plan-card-bullets svg {
  flex: none;
  margin-top: 3px;
  color: var(--color-success-text);
}

.labinux-plan-card .labinux-btn {
  text-decoration: none;
}

.labinux-plan-card .labinux-btn:disabled {
  border-color: transparent;
  background: var(--color-bg-tertiary);
  color: var(--color-text-muted);
  opacity: 1;
}

.labinux-plans-trainer {
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 16px;
  padding: 16px 20px;
}

.labinux-plans-trainer p {
  flex: 1 1 360px;
  margin: 0;
  color: var(--color-text-secondary);
}

.labinux-plans-trainer strong {
  color: var(--color-text-primary);
}

.labinux-plans-trainer .labinux-btn {
  text-decoration: none;
}

.labinux-plans-compare {
  padding: 0;
  overflow-x: auto;
}

.labinux-plans-table {
  width: 100%;
  min-width: 760px;
  border-collapse: separate;
  border-spacing: 0;
  font-size: var(--font-size-control);
}

.labinux-plans-table th,
.labinux-plans-table td {
  padding: 12px 16px;
  text-align: left;
  vertical-align: top;
}

.labinux-plans-table thead th {
  padding: 14px 16px;
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
}

.labinux-plans-table tbody th,
.labinux-plans-table tbody td {
  border-top: var(--border-width-thin) solid var(--color-bg-tertiary);
}

.labinux-plans-table tbody th {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.labinux-plans-table td {
  color: var(--color-text-secondary);
}

.labinux-plans-table .is-current {
  background: var(--color-primary-bg);
}

/* The marked plan's column, edged on both sides. */
.labinux-plans-table .is-highlighted {
  box-shadow: inset 2px 0 0 var(--color-primary), inset -2px 0 0 var(--color-primary);
}

.labinux-plans-table-name {
  display: block;
  color: var(--color-text-primary);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
}

.labinux-plans-table-price {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
}

.labinux-plans-summary {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.labinux-plans-dialog-text {
  margin: 0;
  color: var(--color-text-secondary);
}

.labinux-plans-waiver {
  align-items: flex-start;
  font-size: var(--font-size-control);
}

.labinux-plans-waiver input {
  margin-top: 2px;
}
</style>
